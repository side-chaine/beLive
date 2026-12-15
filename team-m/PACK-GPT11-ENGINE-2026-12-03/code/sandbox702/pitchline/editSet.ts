// PitchLine · Ф6. Sparse edit log over applyNoteOps. Only deltas are stored:
// no snapshots, no derived notes, no cursor-free mutation. Note identity is by
// noteId, never by array index.
import { applyNoteOps, type BoundarySide, type NoteOp } from './noteOps'
import type { NoteSpan } from './contract'

export type EditOpKind = 'moveBoundary' | 'splitAt' | 'merge' | 'setTarget'

export interface EditPayload {
  side?: BoundarySide
  tSec?: number
  targetMidi?: number
}

export interface EditDelta {
  id: string
  op: EditOpKind
  noteId: string
  payload: EditPayload
}

export interface EditSet {
  deltas: readonly EditDelta[]
  /** Number of leading deltas currently applied. */
  cursor: number
}

export const EMPTY_EDIT_SET: EditSet = Object.freeze({
  deltas: Object.freeze([]),
  cursor: 0,
})

export function emptyEditSet(): EditSet {
  return EMPTY_EDIT_SET
}

export function isEmpty(set: EditSet): boolean {
  return set.cursor === 0 || set.deltas.length === 0
}

/** Append after the cursor, dropping the redo tail. The input is never mutated. */
export function appendEdit(set: EditSet, delta: EditDelta): EditSet {
  return Object.freeze({
    deltas: Object.freeze([...set.deltas.slice(0, set.cursor), delta]),
    cursor: set.cursor + 1,
  })
}

export function undo(set: EditSet): EditSet {
  return set.cursor === 0 ? set : Object.freeze({ deltas: set.deltas, cursor: set.cursor - 1 })
}

export function redo(set: EditSet): EditSet {
  return set.cursor >= set.deltas.length
    ? set
    : Object.freeze({ deltas: set.deltas, cursor: set.cursor + 1 })
}

function toNoteOp(delta: EditDelta, index: number): NoteOp | null {
  if (delta.op === 'moveBoundary') {
    const side = delta.payload.side
    const tSec = delta.payload.tSec
    if ((side !== 'start' && side !== 'end') || typeof tSec !== 'number' || !Number.isFinite(tSec)) return null
    return { kind: 'moveBoundary', noteIndex: index, side, tSec }
  }
  if (delta.op === 'splitAt') {
    const tSec = delta.payload.tSec
    if (typeof tSec !== 'number' || !Number.isFinite(tSec)) return null
    return { kind: 'splitAt', noteIndex: index, tSec }
  }
  if (delta.op === 'merge') {
    return { kind: 'merge', noteIndex: index }
  }
  if (delta.op === 'setTarget') {
    const targetMidi = delta.payload.targetMidi
    if (typeof targetMidi !== 'number' || !Number.isFinite(targetMidi)) return null
    return { kind: 'setTarget', noteIndex: index, targetMidi }
  }
  return null
}

/** Apply exactly the first `cursor` deltas to the original notes. */
export function applyEdits(notes: readonly NoteSpan[], set: EditSet): readonly NoteSpan[] {
  let current = notes
  const limit = Math.min(Math.max(0, set.cursor), set.deltas.length)

  for (let i = 0; i < limit; i += 1) {
    const delta = set.deltas[i]
    if (delta === undefined) continue
    const index = current.findIndex((note) => note.noteId === delta.noteId)
    if (index < 0) continue
    const op = toNoteOp(delta, index)
    if (op === null) continue
    current = applyNoteOps(current, [op])
  }

  return current
}
