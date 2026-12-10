import { describe, expect, it } from 'vitest'
import type { NoteSpan } from './contract'
import { matchNotes, type TheirNote } from './matchNotes'

function note(id: string, t0: number, t1: number, pitchCents: number): NoteSpan {
  return {
    noteId: id, tStartSec: t0, tEndSec: t1,
    pointIndexStart: 0, pointIndexEndExclusive: 1,
    pitchCents, targetMidi: Math.round(pitchCents / 100),
  }
}

function pair(count: number): { ours: NoteSpan[]; theirs: TheirNote[] } {
  const theirs: TheirNote[] = Array.from({ length: count }, (_, i) => {
    const t0 = i * 0.5
    return { t0, t1: t0 + 0.3, midi: 57 + (i % 5), cents: 0 }
  })
  const ours = theirs.map((entry, i) => note(
    `n${String(i).padStart(6, '0')}`,
    entry.t0 + 0.007,
    entry.t1 - 0.005,
    entry.midi * 100 + 12,
  ))
  return { ours, theirs }
}

describe('Ф7 gates', () => {
  it('1. ten notes with +7 ms / −5 ms / +12 ¢ shifts', () => {
    const { ours, theirs } = pair(10)
    const table = matchNotes(ours, theirs)
    expect(table.matched).toBe(10)
    expect(table.oursOnly).toBe(0)
    expect(table.theirsOnly).toBe(0)
    expect(table.noteCountRatio).toBe(1)
    expect(table.matchRate).toBe(1)
    expect(table.startMedianMs).toBeCloseTo(7, 9)
    expect(table.endMedianMs).toBeCloseTo(-5, 9)
    expect(table.centsMedian).toBeCloseTo(12, 9)
    expect(table.startP95AbsMs).toBeCloseTo(7, 9)
    expect(table.endP95AbsMs).toBeCloseTo(5, 9)
    expect(table.centsP95Abs).toBeCloseTo(12, 9)
  })

  it('2. one missing and one extra note give 9 / 1 / 1, noteCountRatio 1.0, matchRate 0.9', () => {
    const { ours, theirs } = pair(10)
    const table = matchNotes(ours.slice(0, 9).concat([note('n999999', 5.5, 5.8, 5900)]), theirs)
    expect(table.matched).toBe(9)
    expect(table.oursOnly).toBe(1)
    expect(table.theirsOnly).toBe(1)
    expect(table.noteCountRatio).toBeCloseTo(1, 12)
    expect(table.matchRate).toBeCloseTo(0.9, 12)
  })

  it('3. equal starts tie-break by noteId', () => {
    const ours = [note('n000010', 0, 0.4, 5700), note('n000002', 0, 0.4, 5900)]
    const theirs: TheirNote[] = [
      { t0: 0, t1: 0.4, midi: 57, cents: 0 },
      { t0: 0, t1: 0.4, midi: 59, cents: 0 },
    ]
    expect(matchNotes(ours, theirs).rows.map((row) => row.oursNoteId)).toEqual(['n000002', 'n000010'])
  })

  it('4. greedy matching is one-to-one in both directions', () => {
    const long = [note('n000000', 0, 1, 5700)]
    const short: TheirNote[] = [
      { t0: 0, t1: 0.4, midi: 57, cents: 0 },
      { t0: 0.5, t1: 0.9, midi: 57, cents: 0 },
    ]
    const first = matchNotes(long, short)
    expect([first.matched, first.oursOnly, first.theirsOnly]).toEqual([1, 0, 1])

    const second = matchNotes([
      note('n000000', 0, 0.4, 5700),
      note('n000001', 0.5, 0.9, 5700),
    ], [{ t0: 0, t1: 1, midi: 57, cents: 0 }])
    expect([second.matched, second.oursOnly, second.theirsOnly]).toEqual([1, 1, 0])
  })

  it('5. frozen input and repeated calls are deterministic', () => {
    const { ours, theirs } = pair(10)
    const frozenOurs = Object.freeze(ours.map((n) => Object.freeze({ ...n })))
    const frozenTheirs = Object.freeze(theirs.map((n) => Object.freeze({ ...n })))
    const before = JSON.stringify([frozenOurs, frozenTheirs])
    const first = matchNotes(frozenOurs, frozenTheirs)
    expect(JSON.stringify(matchNotes(frozenOurs, frozenTheirs))).toBe(JSON.stringify(first))
    expect(JSON.stringify([frozenOurs, frozenTheirs])).toBe(before)
    expect(Object.keys(first).sort()).not.toContain('verdict')
  })

  it('6. empty and degenerate inputs stay finite', () => {
    const empty = matchNotes([], [])
    expect([empty.matched, empty.oursOnly, empty.theirsOnly, empty.noteCountRatio, empty.matchRate])
      .toEqual([0, 0, 0, 1, 1])
    for (const value of [
      empty.startMedianMs, empty.startP95AbsMs, empty.endMedianMs,
      empty.endP95AbsMs, empty.centsMedian, empty.centsP95Abs,
    ]) expect(Number.isFinite(value)).toBe(true)

    const onlyOurs = matchNotes([note('n000000', 0, 1, 5700)], [])
    expect([onlyOurs.matched, onlyOurs.oursOnly, onlyOurs.theirsOnly, onlyOurs.noteCountRatio, onlyOurs.matchRate])
      .toEqual([0, 1, 0, 0, 1])

    const onlyTheirs = matchNotes([], [{ t0: 0, t1: 0.4, midi: 57, cents: 0 }])
    expect([onlyTheirs.matched, onlyTheirs.oursOnly, onlyTheirs.theirsOnly, onlyTheirs.noteCountRatio, onlyTheirs.matchRate])
      .toEqual([0, 0, 1, 0, 0])
  })
})
