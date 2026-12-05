// PitchLine · Ф7. Table-only note matcher. No verdict, no product conclusion.
// One-to-one greedy by time; ordered by start, then id (synthetic id for theirs).
import type { NoteSpan } from './contract'

export interface TheirNote {
  t0: number
  t1: number
  midi: number
  cents: number
}

export interface MatchRow {
  oursNoteId: string
  theirsId: string
  startDeltaMs: number
  endDeltaMs: number
  centsError: number
}

export interface MatchTable {
  matched: number
  oursOnly: number
  theirsOnly: number
  /** ours.length / theirs.length. Degenerate: empty/empty = 1; only ours = 0. */
  noteCountRatio: number
  /** matched / theirs.length. Degenerate: theirs.length = 0 -> 1. */
  matchRate: number
  startMedianMs: number
  startP95AbsMs: number
  endMedianMs: number
  endP95AbsMs: number
  centsMedian: number
  centsP95Abs: number
  rows: readonly MatchRow[]
}

const MS_PER_SEC = 1000
const P95 = 0.95

function median(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

/** Nearest-rank: ceil(0.95*n)-1 on the ascending absolute values. */
function p95Abs(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = values.map(Math.abs).sort((a, b) => a - b)
  const rank = Math.max(0, Math.min(sorted.length - 1, Math.ceil(P95 * sorted.length) - 1))
  return sorted[rank] ?? 0
}

function overlaps(ours: NoteSpan, theirs: TheirNote): boolean {
  return ours.tStartSec < theirs.t1 && theirs.t0 < ours.tEndSec
}

/**
 * Greedy one-to-one pass. When the heads do not overlap, the one with the
 * earlier start is dropped; ties go to ours so the order stays deterministic.
 */
export function matchNotes(
  ours: readonly NoteSpan[],
  theirs: readonly TheirNote[],
): MatchTable {
  const orderedOurs = ours
    .map((note, index) => ({ note, index }))
    .sort((a, b) =>
      a.note.tStartSec - b.note.tStartSec
      || a.note.noteId.localeCompare(b.note.noteId)
      || a.index - b.index,
    )
    .map((entry) => entry.note)

  const orderedTheirs = theirs
    .map((note, index) => ({ note, id: `t${String(index).padStart(6, '0')}`, index }))
    .sort((a, b) =>
      a.note.t0 - b.note.t0
      || a.id.localeCompare(b.id)
      || a.index - b.index,
    )

  const rows: MatchRow[] = []
  let i = 0
  let j = 0

  while (i < orderedOurs.length && j < orderedTheirs.length) {
    const currentOurs = orderedOurs[i]!
    const currentTheirs = orderedTheirs[j]!
    if (overlaps(currentOurs, currentTheirs.note)) {
      rows.push({
        oursNoteId: currentOurs.noteId,
        theirsId: currentTheirs.id,
        startDeltaMs: (currentOurs.tStartSec - currentTheirs.note.t0) * MS_PER_SEC,
        endDeltaMs: (currentOurs.tEndSec - currentTheirs.note.t1) * MS_PER_SEC,
        centsError: currentOurs.pitchCents - (currentTheirs.note.midi * 100 + currentTheirs.note.cents),
      })
      i += 1
      j += 1
      continue
    }
    if (currentOurs.tStartSec <= currentTheirs.note.t0) i += 1
    else j += 1
  }

  const startDeltas = rows.map((row) => row.startDeltaMs)
  const endDeltas = rows.map((row) => row.endDeltaMs)
  const centsErrors = rows.map((row) => row.centsError)

  return {
    matched: rows.length,
    oursOnly: orderedOurs.length - rows.length,
    theirsOnly: orderedTheirs.length - rows.length,
    noteCountRatio: theirs.length === 0
      ? (ours.length === 0 ? 1 : 0)
      : ours.length / theirs.length,
    matchRate: theirs.length === 0 ? 1 : rows.length / theirs.length,
    startMedianMs: median(startDeltas),
    startP95AbsMs: p95Abs(startDeltas),
    endMedianMs: median(endDeltas),
    endP95AbsMs: p95Abs(endDeltas),
    centsMedian: median(centsErrors),
    centsP95Abs: p95Abs(centsErrors),
    rows,
  }
}
