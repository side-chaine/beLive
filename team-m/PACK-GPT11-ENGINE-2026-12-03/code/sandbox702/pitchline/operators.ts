// PitchLine · Ф4. Three independent line operators. No rendering, no shared slider.
// Only ContourPoint.cents of voiced points is ever changed; segments and notes are
// returned untouched, so the raw line can always be rebuilt with buildContour.
import type { Contour, ContourPoint } from './contract'
import { metrics } from './metrics'

export interface DriftParams {
  /** Total trend window, ms. 0 = no-op. */
  windowMs: number
}

export interface ModulationParams {
  /** Vibrato depth multiplier, 0..1. 1 = no-op. */
  depthScale: number
}

export interface TransitionParams {
  /** Pull into the note target at the note start, ms. 0 = no-op. */
  transitionMs: number
}

const MS_PER_SEC = 1000
const AVERAGE_HALF_WIDTH = 1
/** A vibrato period is about 200 ms; a longer window keeps its centre honest. */
const MODULATION_TREND_MS = 500

function median(values: readonly number[]): number {
  const sorted = values.slice().sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

function hopSecOf(points: readonly ContourPoint[]): number {
  for (let i = 1; i < points.length; i += 1) {
    const current = points[i]
    const previous = points[i - 1]
    if (current === undefined || previous === undefined) continue
    const step = current.tSec - previous.tSec
    if (step > 0) return step
  }
  return 0
}

function cloneContour(contour: Contour): Contour {
  return {
    points: contour.points.map((point) => ({ ...point })),
    segments: contour.segments,
    notes: contour.notes,
  }
}

/** med(window) then avg3, per contiguous voiced run. */
function trend(cents: readonly number[], windowMs: number, hopSec: number): number[] {
  const frames = Math.max(1, Math.round((windowMs / MS_PER_SEC) / hopSec))
  const half = Math.max(0, Math.floor(frames / 2))
  const smoothed = cents.map((_, i) =>
    median(cents.slice(Math.max(0, i - half), Math.min(cents.length, i + half + 1))),
  )
  return smoothed.map((_, i) => {
    const lo = Math.max(0, i - AVERAGE_HALF_WIDTH)
    const hi = Math.min(smoothed.length, i + AVERAGE_HALF_WIDTH + 1)
    let sum = 0
    for (let k = lo; k < hi; k += 1) sum += smoothed[k] ?? 0
    return sum / (hi - lo)
  })
}

function voicedIndicesIn(contour: Contour, start: number, endExclusive: number): number[] {
  const indices: number[] = []
  for (let i = start; i < endExclusive; i += 1) {
    const point = contour.points[i]
    if (point !== undefined && point.voiced && point.cents !== null) indices.push(i)
  }
  return indices
}

/** Remove slow drift inside each segment while keeping the segment's starting pitch. */
export function drift(contour: Contour, params: DriftParams): Contour {
  const out = cloneContour(contour)
  const hopSec = hopSecOf(contour.points)
  if (!(params.windowMs > 0) || !(hopSec > 0)) return out

  for (const segment of contour.segments) {
    const indices = voicedIndicesIn(contour, segment.pointIndexStart, segment.pointIndexEndExclusive)
    if (indices.length === 0) continue
    const cents = indices.map((i) => contour.points[i]?.cents ?? 0)
    const base = trend(cents, params.windowMs, hopSec)
    const anchor = base[0] ?? 0
    indices.forEach((index, i) => {
      const raw = contour.points[index]?.cents
      if (raw === null || raw === undefined) return
      const point = out.points[index]
      if (point !== undefined) point.cents = raw - (base[i] ?? 0) + anchor
    })
  }
  return out
}

/** Scale vibrato depth around its own centre; the median pitch does not move. */
export function modulation(contour: Contour, params: ModulationParams): Contour {
  const out = cloneContour(contour)
  const hopSec = hopSecOf(contour.points)
  if (!(params.depthScale >= 0 && params.depthScale < 1) || !(hopSec > 0)) return out

  for (const segment of contour.segments) {
    const indices = voicedIndicesIn(contour, segment.pointIndexStart, segment.pointIndexEndExclusive)
    if (indices.length === 0) continue
    const cents = indices.map((i) => contour.points[i]?.cents ?? 0)
    const base = trend(cents, MODULATION_TREND_MS, hopSec)
    const scaled = cents.map((raw, i) => (base[i] ?? 0) + (raw - (base[i] ?? 0)) * params.depthScale)
    // Explicit median restoration: "centre does not move" is a gate, not an estimate.
    const centreShift = median(cents) - median(scaled)
    indices.forEach((index, i) => {
      const point = out.points[index]
      if (point !== undefined) point.cents = (scaled[i] ?? 0) + centreShift
    })
  }
  return out
}

/** Pull the first transitionMs of each note toward its target, linearly. */
export function transition(contour: Contour, params: TransitionParams): Contour {
  const out = cloneContour(contour)
  if (!(params.transitionMs > 0)) return out
  const windowSec = params.transitionMs / MS_PER_SEC

  for (const note of contour.notes) {
    const indices = voicedIndicesIn(contour, note.pointIndexStart, note.pointIndexEndExclusive)
    const targetCents = note.targetMidi * 100
    for (const index of indices) {
      const point = contour.points[index]
      if (point === undefined || point.cents === null) continue
      const offsetSec = point.tSec - note.tStartSec
      if (offsetSec < 0 || offsetSec >= windowSec) continue
      const weight = 1 - offsetSec / windowSec
      const updated = out.points[index]
      if (updated !== undefined) updated.cents = point.cents + (targetCents - point.cents) * weight
    }
  }
  return out
}

/** Convenience for tests and adapters that want before/after numbers, not a verdict. */
export function operatorMetrics(contours: readonly Contour[]): ReturnType<typeof metrics>[] {
  return contours.map((contour) => metrics(contour))
}
