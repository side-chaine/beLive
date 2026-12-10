import { describe, expect, it } from 'vitest'
import type { NoteSpan } from './contract'
import {
  appendEdit,
  applyEdits,
  emptyEditSet,
  isEmpty,
  redo,
  undo,
  type EditDelta,
  type EditSet,
} from './editSet'

function note(id: string, t0: number, t1: number, pitchCents: number, targetMidi: number): NoteSpan {
  return { noteId: id, tStartSec: t0, tEndSec: t1, pointIndexStart: 0, pointIndexEndExclusive: 10, pitchCents, targetMidi }
}

function delta(id: string, op: EditDelta['op'], noteId: string, payload: EditDelta['payload']): EditDelta {
  return { id, op, noteId, payload }
}

const original = Object.freeze([
  Object.freeze(note('n000000', 0, 0.4, 5700, 57)),
  Object.freeze(note('n000001', 0.4, 0.8, 5900, 59)),
  Object.freeze(note('n000002', 0.8, 1.2, 6100, 61)),
])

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

describe('Ф6 gates', () => {
  it('1. empty set is a byte-identical no-op on frozen notes', () => {
    const before = JSON.stringify(original)
    const set = emptyEditSet()
    const result = applyEdits(original, set)
    expect(isEmpty(set)).toBe(true)
    expect(result).toBe(original)
    expect(JSON.stringify(result)).toBe(before)
    expect(JSON.stringify(original)).toBe(before)
  })

  it('2. cursor supports append, undo, redo and drops the redo tail', () => {
    let set: EditSet = emptyEditSet()
    set = appendEdit(set, delta('e000000', 'moveBoundary', 'n000000', { side: 'end', tSec: 0.35 }))
    set = appendEdit(set, delta('e000001', 'setTarget', 'n000001', { targetMidi: 64 }))
    set = appendEdit(set, delta('e000002', 'merge', 'n000000', {}))
    expect(set.cursor).toBe(3)
    expect(set.deltas).toHaveLength(3)

    set = undo(set)
    expect(set.cursor).toBe(2)
    expect(applyEdits(original, set)).toHaveLength(3)

    set = redo(set)
    expect(set.cursor).toBe(3)
    expect(applyEdits(original, set)).toHaveLength(2)

    set = undo(set)
    set = appendEdit(set, delta('e000002b', 'setTarget', 'n000002', { targetMidi: 60 }))
    expect(set.cursor).toBe(3)
    expect(set.deltas).toHaveLength(3)
    expect(set.deltas[2]?.id).toBe('e000002b')
  })

  it('3. operations resolve by noteId, not by array index', () => {
    let set: EditSet = emptyEditSet()
    set = appendEdit(set, delta('e000000', 'splitAt', 'n000000', { tSec: 0.2 }))
    set = appendEdit(set, delta('e000001', 'setTarget', 'n000001', { targetMidi: 64 }))
    const out = applyEdits(original, set)
    const byId = new Map(out.map((n) => [n.noteId, n]))
    expect(out).toHaveLength(4)
    expect(byId.get('n000001')?.targetMidi).toBe(64)
    expect(byId.get('n000003')?.targetMidi).toBe(57)
    expect(byId.get('n000003')?.pitchCents).toBe(5700)
  })

  it('4. 100 seeded ops give identical ids and pitches after apply/undo/redo', () => {
    const random = seeded(2906)
    let set: EditSet = emptyEditSet()
    let current: readonly NoteSpan[] = original

    for (let i = 0; i < 100; i += 1) {
      const index = Math.floor(random() * current.length)
      const target = current[index]
      if (target === undefined) continue
      const kind = Math.floor(random() * 4)
      const tSec = random() * 1.4
      const op: EditDelta['op'] = kind === 0
        ? 'moveBoundary'
        : kind === 1
          ? 'splitAt'
          : kind === 2
            ? 'merge'
            : 'setTarget'
      const payload: EditDelta['payload'] = op === 'moveBoundary'
        ? { side: random() < 0.5 ? 'start' : 'end', tSec }
        : op === 'splitAt'
          ? { tSec }
          : op === 'setTarget'
            ? { targetMidi: Math.floor(random() * 140) - 6 }
            : {}
      set = appendEdit(set, delta(`e${String(i).padStart(6, '0')}`, op, target.noteId, payload))
      current = applyEdits(original, set)
    }

    const replayed = applyEdits(original, set)
    expect(JSON.stringify(replayed)).toBe(JSON.stringify(current))
    expect(replayed.map((n) => n.noteId)).toEqual(current.map((n) => n.noteId))
    expect(replayed.map((n) => n.pitchCents)).toEqual(current.map((n) => n.pitchCents))
    expect(replayed.every((n) => original.some((o) => o.pitchCents === n.pitchCents))).toBe(true)

    let undone = set
    for (let i = 0; i < 100; i += 1) undone = undo(undone)
    expect(JSON.stringify(applyEdits(original, undone))).toBe(JSON.stringify(original))
    let redone = undone
    for (let i = 0; i < 100; i += 1) redone = redo(redone)
    expect(JSON.stringify(applyEdits(original, redone))).toBe(JSON.stringify(current))
    expect(JSON.stringify(original)).toBe(JSON.stringify(original))
  })

  it('5. frozen input and invalid deltas stay no-op and deterministic', () => {
    const frozenSet = Object.freeze({
      deltas: Object.freeze([
        Object.freeze(delta('e000000', 'moveBoundary', 'n099999', { side: 'start', tSec: 0.1 })),
        Object.freeze(delta('e000001', 'splitAt', 'n000000', { tSec: Number.NaN })),
      ]),
      cursor: 2,
    }) as EditSet
    const before = JSON.stringify(original)
    expect(JSON.stringify(applyEdits(original, frozenSet))).toBe(before)
    expect(JSON.stringify(applyEdits(original, frozenSet))).toBe(JSON.stringify(applyEdits(original, frozenSet)))
    expect(JSON.stringify(original)).toBe(before)
    expect(undo(emptyEditSet())).toBe(emptyEditSet())
    expect(redo(emptyEditSet())).toBe(emptyEditSet())
  })

  it('6. the set stores only deltas and a cursor', () => {
    const set = appendEdit(emptyEditSet(), delta('e000000', 'setTarget', 'n000000', { targetMidi: 64 }))
    expect(Object.keys(set).sort()).toEqual(['cursor', 'deltas'])
    expect(Object.keys(set.deltas[0]!).sort()).toEqual(['id', 'noteId', 'op', 'payload'])
    expect(set.cursor).toBe(1)
    expect(set.deltas).toHaveLength(1)
  })
})
