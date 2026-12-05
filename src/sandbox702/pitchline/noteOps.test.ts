import { describe, expect, it } from 'vitest'
import type { Contour, ContourPoint, NoteSpan } from './contract'
import { applyNoteOps, type NoteOp } from './noteOps'

function note(
  id: string,
  t0: number,
  t1: number,
  pitchCents: number,
  targetMidi: number,
  pointIndexStart: number,
  pointIndexEndExclusive: number,
): NoteSpan {
  return { noteId: id, tStartSec: t0, tEndSec: t1, pointIndexStart, pointIndexEndExclusive, pitchCents, targetMidi }
}

const point = (i: number): ContourPoint => ({
  tSec: i * 0.05, cents: 5700, conf: 0.9, voiced: true,
})

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

describe('Ф5 gates', () => {
  it('1. 100 seeded ops leave points, segments and every pitchCents byte-identical', () => {
    const contour: Contour = {
      points: Array.from({ length: 21 }, (_, i) => point(i)),
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 21 }],
      notes: [note('n000000', 0, 1, 5700, 57, 0, 21)],
    }
    const frozen: Contour = Object.freeze({
      points: Object.freeze(contour.points.map((p) => Object.freeze({ ...p }))),
      segments: Object.freeze(contour.segments.map((s) => Object.freeze({ ...s }))),
      notes: Object.freeze(contour.notes.map((n) => Object.freeze({ ...n }))),
    })
    const originalPitches = frozen.notes.map((n) => n.pitchCents)
    const random = seeded(2905)
    let current = frozen.notes as readonly NoteSpan[]

    for (let i = 0; i < 100; i += 1) {
      const index = Math.floor(random() * current.length)
      const kind = Math.floor(random() * 4)
      const tSec = random() * 1.2
      const op: NoteOp = kind === 0
        ? { kind: 'moveBoundary', noteIndex: index, side: random() < 0.5 ? 'start' : 'end', tSec }
        : kind === 1
          ? { kind: 'splitAt', noteIndex: index, tSec }
          : kind === 2
            ? { kind: 'merge', noteIndex: index }
            : { kind: 'setTarget', noteIndex: index, targetMidi: Math.floor(random() * 140) - 6 }
      current = applyNoteOps(current, [op])
    }

    const after: Contour = { ...frozen, notes: current }
    expect(JSON.stringify(after.points)).toBe(JSON.stringify(frozen.points))
    expect(JSON.stringify(after.segments)).toBe(JSON.stringify(frozen.segments))
    expect(after.notes.every((n) => originalPitches.includes(n.pitchCents))).toBe(true)
    expect(after.notes.every((n) => n.tStartSec < n.tEndSec)).toBe(true)
    expect(new Set(after.notes.map((n) => n.noteId)).size).toBe(after.notes.length)
    expect(JSON.stringify(frozen.notes)).toBe(JSON.stringify(contour.notes))
  })

  it('2. splitAt creates two notes with copied pitch and a shared index boundary', () => {
    const notes = [note('n000000', 0, 1, 5700, 57, 0, 21)]
    const out = applyNoteOps(notes, [{ kind: 'splitAt', noteIndex: 0, tSec: 0.4 }])
    expect(out).toHaveLength(2)
    expect(out[0]?.tEndSec).toBeCloseTo(0.4, 12)
    expect(out[1]?.tStartSec).toBeCloseTo(0.4, 12)
    expect(out[0]?.pointIndexEndExclusive).toBe(out[1]?.pointIndexStart)
    expect(out.map((n) => n.pitchCents)).toEqual([5700, 5700])
    expect(out[1]?.noteId).not.toBe(out[0]?.noteId)
  })

  it('3. merge keeps the left pitch and target byte-for-byte', () => {
    const notes = [
      note('n000000', 0, 0.5, 5700, 57, 0, 10),
      note('n000001', 0.5, 1, 5900, 59, 10, 21),
    ]
    const out = applyNoteOps(notes, [{ kind: 'merge', noteIndex: 0 }])
    expect(out).toHaveLength(1)
    expect(out[0]).toEqual({
      noteId: 'n000000', tStartSec: 0, tEndSec: 1, pointIndexStart: 0,
      pointIndexEndExclusive: 21, pitchCents: 5700, targetMidi: 57,
    })
  })

  it('4. moveBoundary changes only the requested boundary', () => {
    const original = note('n000000', 0, 1, 5700, 57, 0, 21)
    const out = applyNoteOps([original], [
      { kind: 'moveBoundary', noteIndex: 0, side: 'start', tSec: 0.25 },
      { kind: 'moveBoundary', noteIndex: 0, side: 'end', tSec: 0.75 },
    ])
    expect(out[0]).toEqual({ ...original, tStartSec: 0.25, tEndSec: 0.75 })
  })

  it('5. setTarget clamps MIDI and leaves pitch untouched', () => {
    const original = note('n000000', 0, 1, 5700, 57, 0, 21)
    const out = applyNoteOps([original], [
      { kind: 'setTarget', noteIndex: 0, targetMidi: 200 },
      { kind: 'setTarget', noteIndex: 0, targetMidi: -5 },
    ])
    expect(out[0]).toEqual({ ...original, targetMidi: 0 })
  })

  it('6. frozen input, empty ops and repeated ops are deterministic', () => {
    const notes = Object.freeze([
      Object.freeze(note('n000000', 0, 0.5, 5700, 57, 0, 10)),
      Object.freeze(note('n000001', 0.5, 1, 5900, 59, 10, 21)),
    ])
    const before = JSON.stringify(notes)
    expect(JSON.stringify(applyNoteOps(notes, []))).toBe(before)
    const ops: NoteOp[] = [
      { kind: 'splitAt', noteIndex: 0, tSec: 0.25 },
      { kind: 'setTarget', noteIndex: 1, targetMidi: 64 },
      { kind: 'merge', noteIndex: 0 },
    ]
    expect(JSON.stringify(applyNoteOps(notes, ops))).toBe(JSON.stringify(applyNoteOps(notes, ops)))
    expect(JSON.stringify(notes)).toBe(before)
    expect(applyNoteOps(notes, [{ kind: 'merge', noteIndex: 99 }])).toHaveLength(2)
  })
})
