// VB8 Ш1 · octave consistency (sandbox flag ?oct=1).
//
// Measured on the accepted payloads (public/Json/{bth,crawling}-pitchviz-v1.json,
// contour-export@2026-11-17 · yin-cmnd): 10.9 / 14.0 % of voiced transitions jump
// >=1100 c, and every frame that sits off its local median does so by an integer
// number of octaves. The detector does not confuse the note, it locks onto the
// wrong harmonic number.
//
// Shape of the error (solid frames, local median +-41):
//   BTH      620 off-median frames in 228 runs: 111 runs of 1 frame, 70 of 2-3,
//            38 of 4-9, 8 of 10-20, 1 of 21.  Median run 2 frames.
//   CRAWLING 942 off-median frames in 406 runs: 210 of 1 frame, 131 of 2-3,
//            51 of 4-9, 13 of 10-20, 1 of 21.  Median run 1 frame.
//
// So the visible artefact is a jump-and-return inside ~100 ms. Longer excursions
// are ambiguous: a 21-frame run in BTH is as steady as MAD 4.5 c and another as
// jittery as MAD 80 c, so steadiness does not separate a real high note from a
// harmonic lock. Without audio we cannot tell them apart, therefore we only
// remove short excursions and leave the long ones untouched and counted.
//
// What this module does, and all it does: for a run of frames sitting a whole
// number of octaves away from the local median, if the run is short, subtract
// that integer number of octaves. It never pulls a frame towards the median by a
// non-octave interval, never reorders, never drops frames, never mutates input.
// The canon (reference-line.ts) and the FROZEN detector are not involved.
import type { Frame } from './contract'

export interface OctaveOptions {
  /** half-window of the local median, in solid frames */
  halfWindow?: number
  /** maximal excursion length (frames) treated as a jump-and-return artefact */
  shortRun?: number
  /**
   * Opt-in second tier for long excursions: fold them only when they are jittery
   * (MAD above this many cents). Measured effect: BTH off-median 7.57 -> 4.14 %,
   * Crawling 8.48 -> 3.29 %. Default Infinity = long excursions are kept, because
   * a steady long excursion is indistinguishable from a real high note without audio.
   */
  longRunSpread?: number
  /** frames below this confidence never take part */
  confFloor?: number
}

export interface OctaveStats {
  /** frames that took part: ref, voiced, confident, not residue/creak/veto/deep */
  solid: number
  /** off-median frames before the transform */
  offMedianBefore: number
  /** off-median frames after the transform (long excursions stay) */
  offMedianAfter: number
  /** all octave excursions found */
  runs: number
  /** excursions folded back */
  foldedRuns: number
  foldedFrames: number
  /** excursions left alone because they are too long to be an artefact */
  keptRuns: number
  keptFrames: number
  /** long excursions folded by the opt-in `longRunSpread` tier */
  longFoldedRuns: number
  longFoldedFrames: number
  /** whole octaves removed, keyed by magnitude (1, 2, ...) */
  byOctaves: Record<string, number>
}

export interface OctaveResult {
  frames: Frame[]
  stats: OctaveStats
}

/** Defaults follow the measured run distribution, not taste. */
export const OCTAVE_DEFAULTS = {
  halfWindow: 41,
  /** 5 frames ~ 116 ms at hop 1024 / 44.1 k; catches 54 % BTH / 72 % Crawling */
  shortRun: 5,
  confFloor: 0.12,
} as const

const median = (a: readonly number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[s.length >> 1] : 0
}

/** Same eligibility as A8, except `octUp`: those frames are exactly what we fix. */
function isSolid(f: Frame, confFloor: number): boolean {
  return f.source === 'ref'
    && f.f0Cents !== null
    && !f.unconfirmed
    && f.conf >= confFloor
    && !f.residue
    && !f.creak
    && f.vetoReason === null
    && !(f.depth !== null && f.depth >= 0.5)
}

const emptyStats = (): OctaveStats => ({
  solid: 0,
  offMedianBefore: 0,
  offMedianAfter: 0,
  runs: 0,
  foldedRuns: 0,
  foldedFrames: 0,
  keptRuns: 0,
  keptFrames: 0,
  longFoldedRuns: 0,
  longFoldedFrames: 0,
  byOctaves: {},
})

const mad = (a: readonly number[]): number => {
  const m = median(a)
  return median(a.map((x) => Math.abs(x - m)))
}

/** Local median over a truncated +-halfWindow window of the solid sequence. */
function localMedian(cs: readonly number[], halfWindow: number): number[] {
  const out: number[] = []
  for (let i = 0; i < cs.length; i++) {
    const lo = Math.max(0, i - halfWindow)
    const hi = Math.min(cs.length, i + halfWindow + 1)
    out.push(median(cs.slice(lo, hi)))
  }
  return out
}

/** Octave distance of every solid frame from its local median: c = m + k * 1200. */
export function octaveOffsets(
  frames: readonly Frame[],
  opts: OctaveOptions = {},
): { offsets: number[]; medianCents: number[]; solidIndex: number[] } {
  const halfWindow = Math.max(1, Math.round(opts.halfWindow ?? OCTAVE_DEFAULTS.halfWindow))
  const confFloor = Number.isFinite(opts.confFloor) ? (opts.confFloor as number) : OCTAVE_DEFAULTS.confFloor
  const solidIndex: number[] = []
  for (let i = 0; i < frames.length; i++) if (isSolid(frames[i], confFloor)) solidIndex.push(i)
  const cs = solidIndex.map((i) => frames[i].f0Cents as number)
  const medianCents = localMedian(cs, halfWindow)
  const offsets = cs.map((c, i) => Math.round((c - medianCents[i]) / 1200))
  return { offsets, medianCents, solidIndex }
}

/**
 * Render/analysis-only octave cleanup. Input frames are never mutated: only the
 * frames whose `f0Cents` changed are copied, everything else is passed through.
 */
export function applyOctaveConsistency(
  frames: readonly Frame[],
  opts: OctaveOptions = {},
): OctaveResult {
  const stats = emptyStats()
  if (frames.length === 0) return { frames: [], stats }

  const shortRun = Math.max(1, Math.round(opts.shortRun ?? OCTAVE_DEFAULTS.shortRun))
  const longRunSpread = Number.isFinite(opts.longRunSpread)
    ? (opts.longRunSpread as number)
    : Number.POSITIVE_INFINITY
  const { offsets, medianCents, solidIndex } = octaveOffsets(frames, opts)
  const cs = solidIndex.map((i) => frames[i].f0Cents as number)
  const changed = new Map<number, number>()

  stats.solid = cs.length
  for (const k of offsets) if (k !== 0) stats.offMedianBefore++

  let i = 0
  while (i < offsets.length) {
    if (offsets[i] === 0) { i++; continue }
    const k = offsets[i]
    let j = i
    while (j < offsets.length && offsets[j] === k) j++
    const len = j - i
    const short = len <= shortRun
    const jittery = !short && longRunSpread !== Number.POSITIVE_INFINITY
      && mad(cs.slice(i, j)) > longRunSpread
    stats.runs++
    if (short || jittery) {
      if (short) { stats.foldedRuns++; stats.foldedFrames += len } else { stats.longFoldedRuns++; stats.longFoldedFrames += len }
      stats.byOctaves[String(Math.abs(k))] = (stats.byOctaves[String(Math.abs(k))] ?? 0) + len
      for (let x = i; x < j; x++) changed.set(solidIndex[x], cs[x] - k * 1200)
    } else {
      stats.keptRuns++
      stats.keptFrames += len
    }
    i = j
  }

  // Off-median after: same median (raw register), corrected cents where folded.
  for (let x = 0; x < offsets.length; x++) {
    if (offsets[x] === 0) continue
    const idx = solidIndex[x]
    const c = changed.has(idx) ? (changed.get(idx) as number) : cs[x]
    if (Math.round((c - medianCents[x]) / 1200) !== 0) stats.offMedianAfter++
  }

  if (changed.size === 0) return { frames: [...frames], stats }
  const res = [...frames]
  for (const [idx, cents] of changed) res[idx] = { ...frames[idx], f0Cents: cents }
  return { frames: res, stats }
}

/** Compact state for the sandbox probe; no UI prose, same idea as a8Probe. */
export function octaveProbe(stats: OctaveStats) {
  const gate = stats.offMedianBefore === 0
    ? 'no-op'
    : stats.foldedFrames > 0 ? 'active' : 'kept-long'
  return { ...stats, gate }
}
