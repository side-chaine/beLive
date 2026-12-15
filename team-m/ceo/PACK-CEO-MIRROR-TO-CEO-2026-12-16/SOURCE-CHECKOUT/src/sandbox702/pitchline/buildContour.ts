// PitchLine · Ф1. Pure line builder. The only import is our own contract.
// Frame is never mutated: tContent is read, f0Cents is copied raw into the point.
import {
  type Contour,
  type ContourPoint,
  type ContourSegment,
  type Frame,
  type NoteSpan,
  type Params,
} from './contract'

const MS_PER_SEC = 1000
const NOTE_ID_WIDTH = 6
// Floating-point guard only. Not a musical threshold.
const ROUNDING_TOLERANCE_MS = 1e-9

function median(values: readonly number[]): number {
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

function noteId(pointIndex: number): string {
  return `n${String(pointIndex).padStart(NOTE_ID_WIDTH, '0')}`
}

function nearestMidi(cents: number): number {
  const midi = Math.round(cents / 100)
  return Math.min(127, Math.max(0, midi))
}

function endSec(
  points: readonly ContourPoint[],
  pointIndexEndExclusive: number,
  hopSec: number,
): number {
  const next = points[pointIndexEndExclusive]
  if (next !== undefined) return next.tSec
  const segmentLast = points[pointIndexEndExclusive - 1]
  return segmentLast === undefined ? 0 : segmentLast.tSec + hopSec
}

/** A jump is real only when the new pitch survives confirmFrames-1 more voiced points. */
function confirmsJump(
  points: readonly ContourPoint[],
  voicedIndices: readonly number[],
  position: number,
  params: Params,
): boolean {
  const needed = params.confirmFrames - 1
  if (needed <= 0) return true

  const firstIndex = voicedIndices[position]
  if (firstIndex === undefined) return false
  const firstCents = points[firstIndex]?.cents
  if (firstCents === null || firstCents === undefined) return false

  const maxGapSec = params.gapBreakMs / MS_PER_SEC
  let previousIndex = firstIndex
  let confirmed = 0

  for (let i = position + 1; i < voicedIndices.length && confirmed < needed; i += 1) {
    const index = voicedIndices[i]
    if (index === undefined) break
    const point = points[index]
    const previous = points[previousIndex]
    if (point === undefined || previous === undefined || point.cents === null) break
    if (point.tSec - previous.tSec > maxGapSec) return false
    if (Math.abs(point.cents - firstCents) >= params.jumpCents) return false
    confirmed += 1
    previousIndex = index
  }

  return confirmed === needed
}

/**
 * Build the line as an object: one point per frame, voiced runs as segments,
 * and confirmed runs long enough to be notes. No detector logic, no octave logic.
 */
export function buildContour(frames: readonly Frame[], params: Params): Contour {
  const points: ContourPoint[] = frames.map((frame) => ({
    tSec: frame.tContent / params.sampleRateHz,
    cents: frame.f0Cents,
    conf: frame.conf,
    voiced: frame.f0Cents !== null && frame.conf >= params.lineConfFloor,
  }))

  if (points.length === 0) return { points, segments: [], notes: [] }

  const voicedIndices: number[] = []
  for (let i = 0; i < points.length; i += 1) {
    if (points[i]?.voiced) voicedIndices.push(i)
  }
  if (voicedIndices.length === 0) return { points, segments: [], notes: [] }

  const maxGapSec = params.gapBreakMs / MS_PER_SEC
  const segments: ContourSegment[] = []
  let runStart = voicedIndices[0] ?? 0
  let lastVoiced = runStart
  let anchorCents = points[runStart]?.cents ?? 0

  const closeRun = (pointIndexEndExclusive: number): void => {
    if (pointIndexEndExclusive > runStart) {
      segments.push({ pointIndexStart: runStart, pointIndexEndExclusive })
    }
  }

  for (let pos = 1; pos < voicedIndices.length; pos += 1) {
    const index = voicedIndices[pos] ?? 0
    const point = points[index]
    const previous = points[lastVoiced]
    if (point === undefined || previous === undefined || point.cents === null) continue

    if (point.tSec - previous.tSec > maxGapSec) {
      closeRun(lastVoiced + 1)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    const isJump = Math.abs(point.cents - anchorCents) >= params.jumpCents
    if (isJump && confirmsJump(points, voicedIndices, pos, params)) {
      closeRun(index)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    lastVoiced = index
    // An unconfirmed spike joins the run but does not move its pitch anchor.
    if (!isJump) anchorCents = point.cents
  }

  closeRun(lastVoiced + 1)

  const hopSec = params.hopSamples / params.sampleRateHz
  const notes: NoteSpan[] = []
  for (const segment of segments) {
    const tStartSec = points[segment.pointIndexStart]?.tSec ?? 0
    const tEndSec = endSec(points, segment.pointIndexEndExclusive, hopSec)
    const durationMs = (tEndSec - tStartSec) * MS_PER_SEC
    if (durationMs + ROUNDING_TOLERANCE_MS < params.minNoteMs) continue

    const cents: number[] = []
    for (let i = segment.pointIndexStart; i < segment.pointIndexEndExclusive; i += 1) {
      const point = points[i]
      if (point !== undefined && point.voiced && point.cents !== null) cents.push(point.cents)
    }
    if (cents.length === 0) continue

    const pitchCents = median(cents)
    notes.push({
      noteId: noteId(segment.pointIndexStart),
      tStartSec,
      tEndSec,
      pointIndexStart: segment.pointIndexStart,
      pointIndexEndExclusive: segment.pointIndexEndExclusive,
      pitchCents,
      targetMidi: nearestMidi(pitchCents),
    })
  }

  return { points, segments, notes }
}
