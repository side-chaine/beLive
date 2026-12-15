// PitchLine · Ф5. Note-boundary edits only. No frame, point, segment or pitch
// recalculation: every resulting pitchCents is copied byte-for-byte from input.
import type { NoteSpan } from './contract'

export type BoundarySide = 'start' | 'end'

export type NoteOp =
  | { kind: 'moveBoundary'; noteIndex: number; side: BoundarySide; tSec: number }
  | { kind: 'splitAt'; noteIndex: number; tSec: number }
  | { kind: 'merge'; noteIndex: number }
  | { kind: 'setTarget'; noteIndex: number; targetMidi: number }

/** Keeps a note ordered even when a random op asks for an invalid boundary. */
const MIN_SPAN_SEC = 1e-6

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

function nextSerial(notes: readonly NoteSpan[]): number {
  let maximum = -1
  for (const note of notes) {
    const match = /^n(\d+)$/.exec(note.noteId)
    if (match !== null) maximum = Math.max(maximum, Number(match[1]))
  }
  return maximum + 1
}

function splitIndexFor(note: NoteSpan, tSec: number): number {
  const span = note.pointIndexEndExclusive - note.pointIndexStart
  if (span < 2) return note.pointIndexEndExclusive
  const fraction = (tSec - note.tStartSec) / (note.tEndSec - note.tStartSec)
  const offset = Math.round(span * fraction)
  return note.pointIndexStart + clamp(offset, 1, span - 1)
}

/**
 * Apply operations in order. Indices in later ops refer to the current array.
 * Invalid indices and degenerate edits are skipped, never guessed around.
 */
export function applyNoteOps(
  notes: readonly NoteSpan[],
  ops: readonly NoteOp[],
): readonly NoteSpan[] {
  const working = notes.map((note) => ({ ...note }))
  let serial = nextSerial(notes)

  for (const op of ops) {
    const current = working[op.noteIndex]
    if (current === undefined) continue

    if (op.kind === 'moveBoundary') {
      if (op.side === 'start') {
        current.tStartSec = Math.min(op.tSec, current.tEndSec - MIN_SPAN_SEC)
      } else {
        current.tEndSec = Math.max(op.tSec, current.tStartSec + MIN_SPAN_SEC)
      }
      continue
    }

    if (op.kind === 'setTarget') {
      current.targetMidi = clamp(Math.round(op.targetMidi), 0, 127)
      continue
    }

    if (op.kind === 'splitAt') {
      if (current.tEndSec - current.tStartSec <= 2 * MIN_SPAN_SEC) continue
      const tSec = clamp(op.tSec, current.tStartSec + MIN_SPAN_SEC, current.tEndSec - MIN_SPAN_SEC)
      const splitIndex = splitIndexFor(current, tSec)
      const left: NoteSpan = { ...current, tEndSec: tSec, pointIndexEndExclusive: splitIndex }
      const right: NoteSpan = {
        ...current,
        noteId: `n${String(serial++).padStart(6, '0')}`,
        tStartSec: tSec,
        pointIndexStart: splitIndex,
      }
      working.splice(op.noteIndex, 1, left, right)
      continue
    }

    if (op.kind === 'merge') {
      const next = working[op.noteIndex + 1]
      if (next === undefined) continue
      const merged: NoteSpan = {
        ...current,
        tStartSec: Math.min(current.tStartSec, next.tStartSec),
        tEndSec: Math.max(current.tEndSec, next.tEndSec),
        pointIndexStart: Math.min(current.pointIndexStart, next.pointIndexStart),
        pointIndexEndExclusive: Math.max(current.pointIndexEndExclusive, next.pointIndexEndExclusive),
      }
      working.splice(op.noteIndex, 2, merged)
    }
  }

  return working
}
