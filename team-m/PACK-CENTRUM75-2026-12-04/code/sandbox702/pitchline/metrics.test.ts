import { describe, expect, it } from 'vitest'
import { BTH_NOTE_TIMES } from './bth-probe-fixture'
import {
  bandCountAt,
  metrics,
  octaveOutlierShare,
  type QualityMetrics,
} from './metrics'
import type { Contour, ContourPoint, NoteSpan } from './contract'

const HOP_SEC = 1024 / 44100

function point(index: number, cents: number | null, tSec = index * HOP_SEC): ContourPoint {
  return { tSec, cents, conf: 0.9, voiced: cents !== null }
}

function fromPitches(pitches: readonly (number | null)[], tScale = 1): Contour {
  const points = pitches.map((cents, i) => point(i, cents, i * HOP_SEC * tScale))
  const voiced: number[] = []
  points.forEach((p, i) => { if (p.voiced) voiced.push(i) })
  const segments = voiced.length === 0 ? [] : [{
    pointIndexStart: voiced[0] ?? 0,
    pointIndexEndExclusive: (voiced[voiced.length - 1] ?? -1) + 1,
  }]
  return { points, segments, notes: [] }
}

/** Deterministic xorshift-style PRNG. Math.random is never used. */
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

function seededNoise(seed: number, count: number, amplitude: number): number[] {
  const random = seeded(seed)
  return Array.from({ length: count }, () => (random() < 0.5 ? -amplitude : amplitude))
}

function note(
  id: string,
  t0: number,
  t1: number,
  pitchCents: number,
  pointIndexStart = 0,
  pointIndexEndExclusive = 0,
): NoteSpan {
  return {
    noteId: id,
    tStartSec: t0,
    tEndSec: t1,
    pointIndexStart,
    pointIndexEndExclusive,
    pitchCents,
    targetMidi: Math.round(pitchCents / 100),
  }
}

describe('Ф2 gates', () => {
  it('1. seeded ±20 ¢ noise raises jitter at least 3×', () => {
    const flat = metrics(fromPitches(Array.from({ length: 100 }, () => 5700)))
    const soft = metrics(fromPitches(
      seededNoise(20261129, 100, 5).map((delta) => 5700 + delta),
    ))
    const noisy = metrics(fromPitches(
      seededNoise(20261129, 100, 20).map((delta) => 5700 + delta),
    ))

    expect(flat.jitterCentsPerSec).toBe(0)
    expect(noisy.jitterCentsPerSec).toBeGreaterThan(0)
    expect(noisy.jitterCentsPerSec).toBeGreaterThanOrEqual(flat.jitterCentsPerSec * 3)
    expect(noisy.jitterCentsPerSec / soft.jitterCentsPerSec).toBeGreaterThanOrEqual(3)
  })

  it('2. doubled hop keeps breaksPerSec and jitterCentsPerSec at the same level', () => {
    const finePitches = Array.from({ length: 100 }, (_, i) =>
      i === 49 || i === 50 ? null : 5700 + i * 2,
    )
    const fine: Contour = {
      points: finePitches.map((cents, i) => point(i, cents, i * HOP_SEC)),
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 49 }, { pointIndexStart: 51, pointIndexEndExclusive: 100 }],
      notes: [],
    }
    const coarsePitches = finePitches.filter((_, i) => i % 2 === 0)
    const coarse: Contour = {
      points: coarsePitches.map((cents, i) => point(i, cents, i * 2 * HOP_SEC)),
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 25 }, { pointIndexStart: 26, pointIndexEndExclusive: 50 }],
      notes: [],
    }

    const a = metrics(fine)
    const b = metrics(coarse)
    const breaksDrift = Math.abs(b.breaksPerSec - a.breaksPerSec) / a.breaksPerSec
    const jitterDrift = Math.abs(b.jitterCentsPerSec - a.jitterCentsPerSec) / a.jitterCentsPerSec
    expect(breaksDrift).toBeLessThanOrEqual(0.05)
    expect(jitterDrift).toBeLessThanOrEqual(0.05)
  })

  it('3. empty contour gives four finite zeroes', () => {
    const empty: Contour = { points: [], segments: [], notes: [] }
    const result = metrics(empty)
    expect(result).toEqual({
      jitterCentsPerSec: 0,
      breaksPerSec: 0,
      jumpShare: 0,
      inflectionsPerPhrase: 0,
    })
    for (const value of Object.values(result as QualityMetrics)) {
      expect(Number.isFinite(value)).toBe(true)
    }
  })

  it('4. two segments over 10 s give breaksPerSec = 0.1', () => {
    const contour: Contour = {
      points: [point(0, 5700, 0), point(1, 5700, 5), point(2, 5700, 10)],
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 1 }, { pointIndexStart: 1, pointIndexEndExclusive: 3 }],
      notes: [],
    }
    expect(metrics(contour).breaksPerSec).toBeCloseTo(0.1, 12)
  })

  it('5. 100 flat points give jitter = 0 and jumpShare = 0', () => {
    const result = metrics(fromPitches(Array.from({ length: 100 }, () => 5700)))
    expect(result.jitterCentsPerSec).toBe(0)
    expect(result.jumpShare).toBe(0)
  })

  it('6. octaveOutlierShare = 10/374 = 2.67 % on the BTH probe', () => {
    const bth: Contour = {
      points: [],
      segments: [],
      notes: BTH_NOTE_TIMES.map(([t0, t1, pitchCents], i) => note(`b${i}`, t0, t1, pitchCents)),
    }
    const share = octaveOutlierShare(bth)
    expect(share * 374).toBeCloseTo(10, 10)
    expect(share * 100).toBeCloseTo(2.6737967914438503, 10)
  })

  it('7. bandCountAt = 2 for two pitch bands around 0.3 s', () => {
    const contour: Contour = {
      points: [],
      segments: [],
      notes: [
        note('a', 0.28, 0.32, 5700),
        note('b', 0.28, 0.32, 6900),
        note('c', 0.29, 0.33, 5750),
      ],
    }
    expect(bandCountAt(contour, 0.3)).toBe(2)
  })

  it('7b. sequential register changes are one active band, not polyphony', () => {
    const notes: NoteSpan[] = Array.from({ length: 16 }, (_, i) => {
      const start = 0.24 + i * 0.0075
      return note(`s${i}`, start, start + 0.007, i % 2 === 0 ? 5700 : 6900)
    })
    const contour: Contour = { points: [], segments: [], notes }
    expect(bandCountAt(contour, 0.3)).toBe(1)
  })

  it('7c. default gapCents = 250 merges close pitches, splits a 300 ¢ gap', () => {
    const close: Contour = { points: [], segments: [], notes: [
      note('a', 0.28, 0.32, 5700), note('b', 0.28, 0.32, 5800),
    ] }
    const wide: Contour = { points: [], segments: [], notes: [
      note('a', 0.28, 0.32, 5700), note('b', 0.28, 0.32, 6000),
    ] }
    expect(bandCountAt(close, 0.3)).toBe(1)
    expect(bandCountAt(wide, 0.3)).toBe(2)
  })

  it('7d. V2b compares neighbouring sorted pitches, not the cluster anchor', () => {
    const chain: Contour = { points: [], segments: [], notes: [
      note('a', 0.28, 0.32, 5700), note('b', 0.28, 0.32, 5900), note('c', 0.28, 0.32, 6100),
    ] }
    const split: Contour = { points: [], segments: [], notes: [
      note('a', 0.28, 0.32, 5700), note('b', 0.28, 0.32, 6000), note('c', 0.28, 0.32, 6200),
    ] }
    expect(bandCountAt(chain, 0.3)).toBe(1)
    expect(bandCountAt(split, 0.3)).toBe(2)
  })
})

describe('inflectionsPerPhrase', () => {
  it('counts sign changes only inside notes', () => {
    const points = [
      point(0, 5700), point(1, 5710), point(2, 5700),
      point(3, 5710), point(4, 5700),
    ]
    const notes: NoteSpan[] = [{ ...note('n000000', 0, 4 * HOP_SEC, 5705, 0, 5) }]
    const contour: Contour = { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 5 }], notes }
    expect(metrics(contour).inflectionsPerPhrase).toBe(3)
  })

  it('ignores a one-point note', () => {
    const contour: Contour = {
      points: [point(0, 5700)],
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 1 }],
      notes: [note('n000000', 0, HOP_SEC, 5700, 0, 1)],
    }
    expect(metrics(contour).inflectionsPerPhrase).toBe(0)
  })
})
