// PitchLine · Ф2. Four line metrics + two gate helpers.
// Measures only: no verdict, no detector logic, no imports beyond ./contract.
import type { Contour, NoteSpan } from './contract'

export interface QualityMetrics {
  jitterCentsPerSec: number
  breaksPerSec: number
  jumpShare: number
  inflectionsPerPhrase: number
}

export const JUMP_SHARE_CENTS = 50
export const OCTAVE_WINDOW_MS = 2500
export const OCTAVE_LIMIT_CENTS = 600
export const BAND_WINDOW_SEC = 0.15
export const BAND_GAP_CENTS = 250

const MS_PER_SEC = 1000

/** Uniform-grid hop in seconds. For buildContour output this is hopSamples/sampleRateHz. */
function hopSecOf(points: Contour['points']): number {
  for (let i = 1; i < points.length; i += 1) {
    const current = points[i]
    const previous = points[i - 1]
    if (current === undefined || previous === undefined) continue
    const step = current.tSec - previous.tSec
    if (step > 0) return step
  }
  return 0
}

/** Consecutive voiced points inside one segment; unvoiced bridges are skipped. */
function internalDeltas(contour: Contour): number[] {
  const deltas: number[] = []
  for (const segment of contour.segments) {
    let previous: number | null = null
    for (let i = segment.pointIndexStart; i < segment.pointIndexEndExclusive; i += 1) {
      const point = contour.points[i]
      if (point === undefined || !point.voiced || point.cents === null) continue
      if (previous !== null) deltas.push(point.cents - previous)
      previous = point.cents
    }
  }
  return deltas
}

function noteInflections(contour: Contour, note: NoteSpan): number {
  let previousSign = 0
  let previousCents: number | null = null
  let inflections = 0

  for (let i = note.pointIndexStart; i < note.pointIndexEndExclusive; i += 1) {
    const point = contour.points[i]
    if (point === undefined || !point.voiced || point.cents === null) continue
    if (previousCents !== null) {
      const delta = point.cents - previousCents
      const sign = delta > 0 ? 1 : delta < 0 ? -1 : 0
      if (sign !== 0) {
        if (previousSign !== 0 && sign !== previousSign) inflections += 1
        previousSign = sign
      }
    }
    previousCents = point.cents
  }

  return inflections
}

export function metrics(contour: Contour): QualityMetrics {
  const voicedCount = contour.points.filter((point) => point.voiced).length
  const voicedSec = voicedCount * hopSecOf(contour.points)
  const first = contour.points[0]
  const last = contour.points[contour.points.length - 1]
  const spanSec = first === undefined || last === undefined ? 0 : Math.max(0, last.tSec - first.tSec)

  const deltas = internalDeltas(contour)
  const absoluteSum = deltas.reduce((sum, delta) => sum + Math.abs(delta), 0)
  const jumps = deltas.filter((delta) => Math.abs(delta) > JUMP_SHARE_CENTS).length

  const totalInflections = contour.notes.reduce(
    (sum, note) => sum + noteInflections(contour, note),
    0,
  )

  return {
    jitterCentsPerSec: voicedSec > 0 ? absoluteSum / voicedSec : 0,
    breaksPerSec: spanSec > 0 && contour.segments.length > 0
      ? (contour.segments.length - 1) / spanSec
      : 0,
    jumpShare: deltas.length > 0 ? jumps / deltas.length : 0,
    inflectionsPerPhrase: contour.notes.length > 0 ? totalInflections / contour.notes.length : 0,
  }
}

/**
 * Share of notes whose nearest time-compatible pitch neighbour is farther than
 * limitCents. Time compatibility: interval overlap > -windowMs.
 */
export function octaveOutlierShare(
  contour: Contour,
  windowMs: number = OCTAVE_WINDOW_MS,
  limitCents: number = OCTAVE_LIMIT_CENTS,
): number {
  const notes = contour.notes
  if (notes.length === 0) return 0

  const windowSec = windowMs / MS_PER_SEC
  let outliers = 0

  for (let i = 0; i < notes.length; i += 1) {
    const note = notes[i]
    if (note === undefined) continue
    let nearest: number | null = null

    for (let j = 0; j < notes.length; j += 1) {
      if (i === j) continue
      const other = notes[j]
      if (other === undefined) continue
      const overlap = Math.min(note.tEndSec, other.tEndSec) - Math.max(note.tStartSec, other.tStartSec)
      if (overlap <= -windowSec) continue
      const distance = Math.abs(note.pitchCents - other.pitchCents)
      if (nearest === null || distance < nearest) nearest = distance
    }

    if (nearest === null || nearest > limitCents) outliers += 1
  }

  return outliers / notes.length
}

/** Bands among notes active at one instant. Half-open [tStartSec, tEndSec) keeps sequential notes separate. */
function bandsAtInstant(notes: readonly NoteSpan[], atSec: number, gapCents: number): number {
  const pitches: number[] = []
  for (const note of notes) {
    if (note.tStartSec <= atSec && atSec < note.tEndSec) pitches.push(note.pitchCents)
  }
  if (pitches.length === 0) return 0

  const sorted = pitches.slice().sort((a, b) => a - b)
  let bands = 1
  let previous = sorted[0] ?? 0

  for (let i = 1; i < sorted.length; i += 1) {
    const pitch = sorted[i]
    if (pitch === undefined) continue
    if (pitch - previous > gapCents) bands += 1
    previous = pitch
  }

  return bands
}

/** Maximum number of simultaneous pitch bands inside tSec ± windowSec/2. */
export function bandCountAt(
  contour: Contour,
  tSec: number,
  windowSec: number = BAND_WINDOW_SEC,
  gapCents: number = BAND_GAP_CENTS,
): number {
  const fromSec = tSec - windowSec / 2
  const toSec = tSec + windowSec / 2
  const instants: number[] = [fromSec]

  for (const note of contour.notes) {
    if (note.tEndSec < fromSec || note.tStartSec > toSec) continue
    const start = Math.max(fromSec, note.tStartSec)
    if (start <= toSec) instants.push(start)
  }

  let maximum = 0
  for (const instant of instants) {
    maximum = Math.max(maximum, bandsAtInstant(contour.notes, instant, gapCents))
  }
  return maximum
}
