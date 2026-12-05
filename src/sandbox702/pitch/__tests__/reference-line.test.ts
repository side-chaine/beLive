import { describe, expect, it } from 'vitest'
import bthPayload from '../../../../public/Json/bth-pitchviz-v1.json'
import crawlingPayload from '../../../../public/Json/crawling-pitchviz-v1.json'
import {
  filterReferenceContour,
  refFramesToPoints,
  REFERENCE_CANON,
  type ReferencePoint,
} from '../reference-line'

type PayloadLike = {
  meta: { sr: number; clockMap: { tContent0: number } }
  ref: Array<{ tContent: number; f0Cents: number | null; conf: number }>
}

type Mutation =
  | 'vibrato'
  | 'true_octave'
  | 'harmonic'
  | 'sibilant'
  | 'breath'
  | 'reverb'
  | 'octave_sustain'
  | 'octave_leap_return'
  | 'wide_melody'

type Line = ReturnType<typeof filterReferenceContour>['line']

function pointsOf(payload: unknown): ReferencePoint[] {
  const p = payload as PayloadLike
  return refFramesToPoints(p.ref, p.meta.sr, p.meta.clockMap.tContent0)
}

function rangeOf(line: Line): number {
  const values = line.flatMap((p) => (p.gap ? [] : [p.c]))
  return values.length ? Math.max(...values) - Math.min(...values) : 0
}

function plateauOf(line: Line, lo: number, hi: number): number {
  const values = line.flatMap((p) => (!p.gap && p.frame >= lo && p.frame < hi ? [p.c] : []))
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN
}

function synth(kind: Mutation, n = 240): ReferencePoint[] {
  const hop = 1024 / 44100
  const out: ReferencePoint[] = []
  for (let i = 0; i < n; i += 1) {
    let c = 6000 + 170 * Math.sin(2 * Math.PI * 5 * i * hop)
    if (kind === 'true_octave' && i >= 100 && i < 120) c += 1200
    if (kind === 'harmonic' && i === 100) c += 1200
    if (kind === 'sibilant' && i === 100) c += 1900
    if (kind === 'sibilant' && i === 101) c -= 1700
    if (kind === 'breath' && i >= 100 && i < 110) c = 3200 + 240 * Math.sin(i)
    if (kind === 'reverb' && i >= 100 && i < 125) c = 6000 - 12 * (i - 100)
    if (kind === 'octave_sustain' && i >= 100 && i < 180) c += 1200
    if (kind === 'octave_leap_return' && i >= 100 && i < 107) c += 1200
    if (kind === 'wide_melody' && i >= 60 && i < 100) c += 800
    if (kind === 'wide_melody' && i >= 140 && i < 180) c -= 700
    out.push({ t: i * hop, c, conf: 0.9 })
  }
  return out
}

describe('reference-line CANON · real payloads', () => {
  it('locks the non-cascading numbers from the brief core', () => {
    expect(REFERENCE_CANON).toMatchObject({ mode: 'med7', width: 7, avg: 3, unwrap: false })

    const cases: Array<[unknown, number, number, number]> = [
      [bthPayload, 563, 42, 33],
      [crawlingPayload, 902, 109, 56],
    ]
    for (const [payload, raw, med5, med7] of cases) {
      const pts = pointsOf(payload)
      const run = (mode: 'raw' | 'med5' | 'med7' | 'unwrap' | 'smart', jumpCents = 600) =>
        filterReferenceContour(pts, { mode, jumpCents, gapMs: 200 })

      expect(run('raw').stats.jumpsBefore).toBe(raw)
      expect(run('raw').stats.jumpsAfter).toBe(raw === 563 ? 525 : 882)
      expect(run('med5').stats.jumpsAfter).toBe(med5)
      expect(run('med7').stats.jumpsAfter).toBe(med7)
      expect(run('med5', 700).stats.jumpsAfter).toBe(payload === bthPayload ? 19 : 74)
      expect(run('med7', 700).stats.jumpsAfter).toBe(payload === bthPayload ? 16 : 37)
      expect(run('unwrap').stats.jumpsAfter).toBe(0)
      expect(run('smart').stats.jumpsAfter).toBe(0)
    }
  })

  it('keeps Hampel as a marker only — line values are never replaced', () => {
    const pts = synth('harmonic')
    const marked = filterReferenceContour(pts, { mode: 'smart', markerThresholdCents: 180 })
    const unmarked = filterReferenceContour(pts, { mode: 'smart', markerThresholdCents: 100000 })

    expect(marked.line.map((p) => (p.gap ? null : p.c)))
      .toEqual(unmarked.line.map((p) => (p.gap ? null : p.c)))
  })

  it('accepts brief aliases, keeps gaps and does not mutate input', () => {
    const pts = pointsOf(bthPayload).slice(0, 200)
    const frozen = pts.map((p) => ({ ...p }))
    const a = filterReferenceContour(pts, { mode: 'median5' })
    const b = filterReferenceContour(pts, { mode: 'med5', jumpCents: 600, gapMs: 200 })
    const c = filterReferenceContour(pts, { mode: 'hybrid' })
    const d = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(a.stats.jumpsAfter).toBe(b.stats.jumpsAfter)
    expect(c.stats.jumpsAfter).toBe(d.stats.jumpsAfter)
    expect(pts).toEqual(frozen)

    const gapped = filterReferenceContour(
      [
        { t: 0, c: 6000, conf: 0.9 },
        { t: 0.05, c: 6100, conf: 0.9 },
        { t: 0.5, c: 6200, conf: 0.9 },
      ],
      { mode: 'med7', gapMs: 200 },
    )
    expect(gapped.line.filter((p) => p.gap)).toHaveLength(1)
  })
})

describe('Q10 + 51 mutation bench', () => {
  it('keeps vibrato and removes one-frame spikes', () => {
    const vib = filterReferenceContour(synth('vibrato'), { mode: 'med7', jumpCents: 600, gapMs: 200 })
    expect(vib.stats.jumpsAfter).toBe(0)
    expect(rangeOf(vib.line)).toBeGreaterThan(150)
    expect(rangeOf(vib.line)).toBeLessThan(260)

    for (const kind of ['harmonic', 'sibilant'] as const) {
      const res = filterReferenceContour(synth(kind), { mode: 'smart', jumpCents: 600, gapMs: 200 })
      expect(res.stats.jumpsAfter).toBe(0)
      expect(rangeOf(res.line)).toBeLessThan(300)
    }
  })

  it('handles breath and reverb without inventing jumps', () => {
    const breath = synth('breath')
    expect(filterReferenceContour(breath, { mode: 'med5', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(6)
    expect(filterReferenceContour(breath, { mode: 'med7', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(6)
    expect(filterReferenceContour(breath, { mode: 'smart', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(0)

    const reverb = filterReferenceContour(synth('reverb'), { mode: 'med7', jumpCents: 600, gapMs: 200 })
    expect(reverb.stats.jumpsAfter).toBe(0)
    expect(rangeOf(reverb.line)).toBeLessThan(500)
  })

  it('KNOWN-FAIL: unwrap/smart collapse a real sustained octave', () => {
    const pts = synth('octave_sustain')
    const med7 = filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 })
    const unwrap = filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 })
    const smart = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(plateauOf(med7.line, 120, 170) - plateauOf(med7.line, 20, 40)).toBeCloseTo(1200, -1)
    expect(Math.abs(plateauOf(unwrap.line, 120, 170) - plateauOf(unwrap.line, 20, 40))).toBeLessThan(100)
    expect(Math.abs(plateauOf(smart.line, 120, 170) - plateauOf(smart.line, 20, 40))).toBeLessThan(100)
  })

  it('KNOWN-FAIL: unwrap/smart collapse a short octave trill', () => {
    const pts = synth('octave_leap_return')
    const med7 = filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 })
    const unwrap = filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 })
    const smart = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(plateauOf(med7.line, 101, 106) - plateauOf(med7.line, 20, 40)).toBeGreaterThan(1000)
    expect(plateauOf(unwrap.line, 101, 106) - plateauOf(unwrap.line, 20, 40)).toBeLessThan(100)
    expect(plateauOf(smart.line, 101, 106) - plateauOf(smart.line, 20, 40)).toBeLessThan(100)
  })

  it('KNOWN-FAIL: unwrap/smart invert wide non-octave intervals', () => {
    const pts = synth('wide_melody')
    const results = [
      filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 }),
      filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 }),
      filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 }),
    ]

    for (const [idx, res] of results.entries()) {
      const base = plateauOf(res.line, 20, 40)
      const up = plateauOf(res.line, 70, 95) - base
      const down = plateauOf(res.line, 150, 175) - base
      if (idx === 0) {
        expect(up, 'med7 first plateau').toBeGreaterThan(600)
        expect(down, 'med7 second plateau').toBeLessThan(-500)
      } else {
        expect(up, `mode ${idx} first plateau`).toBeLessThan(0)
        expect(down, `mode ${idx} second plateau`).toBeGreaterThan(0)
      }
    }
  })
})
