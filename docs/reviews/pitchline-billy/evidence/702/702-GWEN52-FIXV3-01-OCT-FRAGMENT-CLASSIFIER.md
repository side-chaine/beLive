# Slot 01 — classifier and canonical real folds

Read-only snapshot for fixing the draft to a patch. Do not edit these files in your reply; use them to prove no double count against accepted 152/182 fragments.

=== FILE: oct-fragment-classifier.ts ===
```ts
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
  const rows = input.map((r) => ({ ...r }))
  const fragments: OctClassifyResult['fragments'] = []
  const intervalStarts = new Set<number>()
  let folds = 0
  let i = 0
  while (i < rows.length) {
    if (rows[i].midi === null) { i++; continue }
    const main = localMain(rows, i, cfg)
    const m = rows[i].midi as number
    if (main === null || Math.abs(m - main) < 11.5 || Math.abs(m - main) > 12.5) { i++; continue }
    // Maximal nearly-constant candidate run.
    let j = i
    while (j + 1 < rows.length && rows[j + 1].midi !== null
      && Math.abs((rows[j + 1].midi as number) - m) <= 1) { j++ }
    const runLen = j - i + 1
    const runMed = median(rows.slice(i, j + 1).map((r) => r.midi as number))
    if (Math.abs(runMed - main) < 11.5 || Math.abs(runMed - main) > 12.5) { i = j + 1; continue }
    const before = neighbourPitch(rows, i, -1, cfg)
    const after = neighbourPitch(rows, j, 1, cfg)
    const slopePre = slopeStPerSec(rows, Math.max(0, i - 4), i, cfg.dtSec)
    const slopeRun = slopeStPerSec(rows, i, j + 1, cfg.dtSec)
    // W1: contract form in st/sec — fold only when the run is NOT a glissando continuation.
    const glissandoContinuation = Math.abs(slopePre) > cfg.glissMinStPerSec
      && Math.abs(slopeRun - slopePre) <= 3 * Math.max(Math.abs(slopePre), cfg.glissMinStPerSec)
    // W2: repeated/returning ±12 candidates between stable regions are INTERVAL, never folds.
    const r1 = runAfter(rows, j + 1, cfg)
    const r2 = r1 ? runAfter(rows, r1.i1 + 1, cfg) : null
    const secondCandidate = r2 && Math.abs(r2.med - main) >= 11.5
      && Math.abs(r2.med - main) <= 12.5 && (r2.i1 - r2.i0 + 1) <= cfg.Lmax
    if (secondCandidate && r1) { intervalStarts.add(i); intervalStarts.add(r2.i0) }
    const isInterval = intervalStarts.has(i)
    const neighboursAgree = before !== null && after !== null && Math.abs(before - after) <= 1
    const short = runLen <= cfg.Lmax && !glissandoContinuation && neighboursAgree && !isInterval
    fragments.push({ i0: i, i1: j, kind: isInterval ? 'INTERVAL' : short ? 'SHORT_GLITCH' : 'TRUE_MOVE' })
    if (short && before !== null) {
      for (let k = i; k <= j; k++) { rows[k].midi = before; rows[k].octFolded = true; folds++ }
    }
    i = j + 1
  }
  return { rows, folds, fragments }
}
```
=== END FILE: oct-fragment-classifier.ts ===

SHA256 `d8f474ce9de2d75539a480a6124e080efaf72013214fadb32204a6b57be5a334` · bytes `5236`.

=== FILE: OCT-REAL-FOLDS-2026-11-23.json ===
```json
{
  "bth": {
    "dtSec": 0.023197,
    "folds": 61,
    "fragments": 152,
    "kinds": {
      "TRUE_MOVE": 61,
      "SHORT_GLITCH": 32,
      "INTERVAL": 59
    }
  },
  "crawling": {
    "dtSec": 0.023197,
    "folds": 43,
    "fragments": 182,
    "kinds": {
      "SHORT_GLITCH": 26,
      "TRUE_MOVE": 70,
      "INTERVAL": 86
    }
  }
}
```
=== END FILE: OCT-REAL-FOLDS-2026-11-23.json ===

SHA256 `879a8e2c7433917b0f5c8e44faa70c72c5fe5573a83118cfbb62d32b11921acf` · bytes `346`.
