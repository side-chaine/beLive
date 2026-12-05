// 702 · R4.2 · CENTER ARCH/B classifier v1. Render-only, pure.
// Value-runs inside voiced areas (never islands between nulls). Lmax=8 from
// 702 measurements on real payloads: BTH 165/170 and Crawling 243/246 <= 8.
export interface OctRow { midi: number | null; octFolded?: boolean }
export interface OctConfig { W: number; G: number; Lmax: number; dtSec: number; glissMinStPerSec: number }
export const OCT_CONFIG_DEFAULT: OctConfig = {
  W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5,
}

const median = (xs: number[]): number => {
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}


// localMain uses BEFORE context only: a centred window would absorb a long
// stable octave move into the median and hide TRUE_MOVE (CENTER52 W1/W2).
function localMain(rows: readonly OctRow[], i: number, cfg: OctConfig): number | null {
  const vals: number[] = []
  let miss = 0
  for (let k = i - 1; k >= Math.max(0, i - cfg.W); k--) {
    const m = rows[k].midi
    if (m === null) {
      miss++
      if (miss > cfg.G) { break }
      continue
    }
    vals.push(m)
  }
  return vals.length > 0 ? median(vals) : null
}

function neighbourPitch(rows: readonly OctRow[], i: number, dir: -1 | 1, cfg: OctConfig): number | null {
  let miss = 0
  for (let k = i + dir; k >= 0 && k < rows.length; k += dir) {
    const m = rows[k].midi
    if (m === null) {
      miss++
      if (miss > cfg.G) { return null }
      continue
    }
    return m
  }
  return null
}

// R4.2 W1: slopes in semitones per SECOND, not per frame. dtSec is pinned in cfg.
const slopeStPerSec = (rows: readonly OctRow[], a: number, b: number, dtSec: number): number => {
  if (b <= a || dtSec <= 0) { return 0 }
  const first = rows[a].midi, last = rows[b - 1].midi
  if (first === null || last === null) { return 0 }
  return ((last - first) / (b - a)) / dtSec
}

interface RunInfo { i0: number; i1: number; med: number }
function runAfter(rows: readonly OctRow[], from: number, cfg: OctConfig): RunInfo | null {
  let i = from, miss = 0
  while (i < rows.length && rows[i].midi === null) {
    miss++; if (miss > cfg.G) { return null }
    i++
  }
  if (i >= rows.length) { return null }
  const i0 = i
  const base = rows[i].midi as number
  while (i + 1 < rows.length && rows[i + 1].midi !== null
    && Math.abs((rows[i + 1].midi as number) - base) <= 1) { i++ }
  return { i0, i1: i, med: median(rows.slice(i0, i + 1).map((r) => r.midi as number)) }
}

export interface OctClassifyResult {
  rows: OctRow[]
  folds: number
  fragments: { i0: number; i1: number; kind: 'SHORT_GLITCH' | 'TRUE_MOVE' | 'INTERVAL' }[]
}

export function classifyOctFragments<T extends OctRow>(
  input: readonly T[], cfg: OctConfig = OCT_CONFIG_DEFAULT,
): { rows: T[]; folds: number; fragments: OctClassifyResult['fragments'] } {
  // Центр_72 · Правка C: two passes. `src` is the immutable input view used by
  // EVERY classification decision; `rows` is the output and is mutated only
  // after the whole scan. Previously the first fold rewrote `rows` in place,
  // so a following wave was classified against already-folded neighbours.
  const src = input.map((r) => ({ ...r }))
  const rows = input.map((r) => ({ ...r }))
  const fragments: OctClassifyResult['fragments'] = []
  const intervalStarts = new Set<number>()
  const foldPlan: Array<{ i0: number; i1: number; before: number }> = []
  let i = 0
  while (i < src.length) {
    if (src[i].midi === null) { i++; continue }
    const main = localMain(src, i, cfg)
    const m = src[i].midi as number
    if (main === null || Math.abs(m - main) < 11.5 || Math.abs(m - main) > 12.5) { i++; continue }
    // Maximal nearly-constant candidate run.
    let j = i
    while (j + 1 < src.length && src[j + 1].midi !== null
      && Math.abs((src[j + 1].midi as number) - m) <= 1) { j++ }
    const runLen = j - i + 1
    const runMed = median(src.slice(i, j + 1).map((r) => r.midi as number))
    if (Math.abs(runMed - main) < 11.5 || Math.abs(runMed - main) > 12.5) { i = j + 1; continue }
    const before = neighbourPitch(src, i, -1, cfg)
    const after = neighbourPitch(src, j, 1, cfg)
    const slopePre = slopeStPerSec(src, Math.max(0, i - 4), i, cfg.dtSec)
    const slopeRun = slopeStPerSec(src, i, j + 1, cfg.dtSec)
    // W1: contract form in st/sec — fold only when the run is NOT a glissando continuation.
    const glissandoContinuation = Math.abs(slopePre) > cfg.glissMinStPerSec
      && Math.abs(slopeRun - slopePre) <= 3 * Math.max(Math.abs(slopePre), cfg.glissMinStPerSec)
    // W2: repeated/returning ±12 candidates between stable regions are INTERVAL, never folds.
    const r1 = runAfter(src, j + 1, cfg)
    const r2 = r1 ? runAfter(src, r1.i1 + 1, cfg) : null
    const secondCandidate = r2 && Math.abs(r2.med - main) >= 11.5
      && Math.abs(r2.med - main) <= 12.5 && (r2.i1 - r2.i0 + 1) <= cfg.Lmax
    // Центр_72 · Правка C: mark the WHOLE returning family. The original
    // marked only i and r2.i0, leaving the intervening r1 run foldable —
    // that is exactly the second wave of a two-wave seesaw.
    if (secondCandidate && r1) { intervalStarts.add(i); intervalStarts.add(r1.i0); intervalStarts.add(r2.i0) }
    const isInterval = intervalStarts.has(i)
    const neighboursAgree = before !== null && after !== null && Math.abs(before - after) <= 1
    const short = runLen <= cfg.Lmax && !glissandoContinuation && neighboursAgree && !isInterval
    fragments.push({ i0: i, i1: j, kind: isInterval ? 'INTERVAL' : short ? 'SHORT_GLITCH' : 'TRUE_MOVE' })
    if (short && before !== null) {foldPlan.push({ i0: i, i1: j, before })}
    i = j + 1
  }
  let folds = 0
  for (const f of foldPlan) {
    for (let k = f.i0; k <= f.i1; k++) {
      rows[k].midi = f.before
      rows[k].octFolded = true
      folds++
    }
  }
  return { rows, folds, fragments }
}
