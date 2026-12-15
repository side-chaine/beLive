import { describe, expect, it } from 'vitest'

type OctClass = 'match' | 'octave' | 'other' | 'absent'

interface OctPair {
  refId: string
  base: OctClass
  cand: OctClass
  refCoverage: number
  onRefGrid: boolean
}

interface Oct2Options {
  minCoverage: number
  requireGrid: boolean
}

interface Oct2Report {
  baseAligned: number
  pinned: number
  quarantined: number
  offGrid: number
  dropped: number
  coverageGained: number
  baseMatch: number
  baseOctave: number
  candOctave: number
  fixed: number
  broken: number
  lost: number
  retained: number
  gained: number
  notRemoved: number
  octaveLost: number
  octaveFromOther: number
  oct2Base: number
  oct2Cand: number
}

interface Oct2GuardInput {
  rep: Oct2Report
  baseAligned: number
  candAligned: number
  minFixed: number
  claim: 'improved' | 'neutral' | 'worse'
}

function makePairs(
  n: number,
  base: OctClass,
  cand: OctClass,
  refCoverage = 1,
  onRefGrid = true,
): OctPair[] {
  return Array.from({ length: n }, (_, i) => ({
    refId: `${base}-${cand}-${i}`,
    base,
    cand,
    refCoverage,
    onRefGrid,
  }))
}

function oct2(pairs: readonly OctPair[], opts: Oct2Options, folds: number): Oct2Report {
  const r: Oct2Report = {
    baseAligned: 0, pinned: 0, quarantined: 0, offGrid: 0, dropped: 0, coverageGained: 0,
    baseMatch: 0, baseOctave: 0, candOctave: 0, fixed: 0, broken: 0, lost: 0,
    retained: 0, gained: 0, notRemoved: 0, octaveLost: 0, octaveFromOther: 0,
    oct2Base: 0, oct2Cand: 0,
  }
  void folds
  for (const p of pairs) {
    if (p.base === 'absent') {
      if (p.cand !== 'absent') r.coverageGained += 1
      continue
    }
    r.baseAligned += 1
    if (p.cand === 'absent') r.dropped += 1
    if (opts.requireGrid && !p.onRefGrid) {
      r.offGrid += 1
      continue
    }
    if (!(p.refCoverage >= opts.minCoverage)) {
      r.quarantined += 1
      continue
    }
    r.pinned += 1
    if (p.base === 'match') r.baseMatch += 1
    if (p.base === 'octave') r.baseOctave += 1
    if (p.cand === 'octave') r.candOctave += 1
    if (p.base === 'octave' && p.cand === 'match') r.fixed += 1
    if (p.base === 'octave' && p.cand === 'octave') r.notRemoved += 1
    if (p.base === 'octave' && (p.cand === 'other' || p.cand === 'absent')) r.octaveLost += 1
    if (p.base === 'other' && p.cand === 'octave') r.octaveFromOther += 1
    if (p.base === 'match' && p.cand === 'octave') r.broken += 1
    if (p.base === 'match' && p.cand !== 'match') r.lost += 1
    if (p.base === 'match' && p.cand === 'match') r.retained += 1
    if (p.base !== 'match' && p.cand === 'match') r.gained += 1
  }
  r.oct2Base = r.pinned > 0 ? r.baseOctave / r.pinned : 0
  r.oct2Cand = r.pinned > 0 ? r.candOctave / r.pinned : 0
  return r
}

function oct2Guard(i: Oct2GuardInput): { ok: boolean; violations: string[] } {
  const r = i.rep
  const v: string[] = []
  if (r.pinned + r.quarantined + r.offGrid !== r.baseAligned) v.push('pin-split')
  if (r.baseAligned !== i.baseAligned) v.push('baseAligned-mismatch')
  if (i.candAligned !== r.baseAligned - r.dropped + r.coverageGained) v.push('candAligned-identity')
  if (r.retained + r.lost !== r.baseMatch) v.push('match-conservation')
  if (r.fixed + r.notRemoved + r.octaveLost !== r.baseOctave) v.push('base-octave-conservation')
  if (r.notRemoved + r.broken + r.octaveFromOther !== r.candOctave) v.push('cand-octave-conservation')
  if (i.claim === 'improved') {
    if (r.fixed < i.minFixed) v.push('fixed<8')
    if (r.broken !== 0) v.push('broken!=0')
    if (r.lost !== 0) v.push('lost!=0')
    if (r.octaveLost !== 0) v.push('octaveLost!=0')
    if (r.dropped !== 0) v.push('dropped!=0')
    if (!(r.oct2Cand < r.oct2Base)) v.push('oct2-not-lower')
  }
  return { ok: v.length === 0, violations: v }
}

const FUNDAMENTAL_2119: OctPair[] = [
  ...makePairs(156, 'match', 'match'),
  ...makePairs(6, 'match', 'octave'),
  ...makePairs(2, 'match', 'other'),
  ...makePairs(2, 'match', 'absent'),
  ...makePairs(6, 'octave', 'match'),
  ...makePairs(9, 'octave', 'octave'),
  ...makePairs(3, 'other', 'octave'),
  ...makePairs(3, 'other', 'match'),
  ...makePairs(17, 'other', 'other'),
  ...makePairs(12, 'absent', 'match'),
  ...makePairs(52, 'absent', 'absent'),
]

describe('oct2 guard · test-only metric', () => {
  it('reproduces the fundamental-2119 fixture and rejects the improvement claim', () => {
    const rep = oct2(FUNDAMENTAL_2119, { minCoverage: 0.5, requireGrid: false }, 0)
    expect(rep.baseAligned).toBe(204)
    expect(rep.pinned).toBe(204)
    expect(rep.baseOctave).toBe(15)
    expect(rep.candOctave).toBe(18)
    expect(rep.fixed).toBe(6)
    expect(rep.broken).toBe(6)
    expect(rep.lost).toBe(10)
    expect(rep.dropped).toBe(2)
    expect(rep.coverageGained).toBe(12)
    expect(rep.oct2Base).toBeCloseTo(15 / 204, 9)
    expect(rep.oct2Cand).toBeCloseTo(18 / 204, 9)

    const guard = oct2Guard({
      rep,
      baseAligned: 204,
      candAligned: 214,
      minFixed: 8,
      claim: 'improved',
    })
    expect(guard.ok).toBe(false)
    expect(guard.violations).toEqual([
      'fixed<8', 'broken!=0', 'lost!=0', 'dropped!=0', 'oct2-not-lower',
    ])
  })

  it('keeps conservation invariants on the real denominator', () => {
    const rep = oct2(FUNDAMENTAL_2119, { minCoverage: 0.5, requireGrid: false }, 0)
    expect(rep.retained + rep.lost).toBe(rep.baseMatch)
    expect(rep.fixed + rep.notRemoved + rep.octaveLost).toBe(rep.baseOctave)
    expect(rep.notRemoved + rep.broken + rep.octaveFromOther).toBe(rep.candOctave)
    expect(rep.pinned + rep.quarantined + rep.offGrid).toBe(rep.baseAligned)
  })

  it('quarantines low coverage separately instead of silently moving the denominator', () => {
    const pairs: OctPair[] = [
      ...makePairs(148, 'match', 'match'),
      ...makePairs(21, 'match', 'match', 0.07),
      ...makePairs(12, 'octave', 'octave'),
      ...makePairs(23, 'other', 'other'),
    ]
    const rep = oct2(pairs, { minCoverage: 0.5, requireGrid: false }, 0)
    expect(rep.baseAligned).toBe(204)
    expect(rep.quarantined).toBe(21)
    expect(rep.pinned).toBe(183)
    expect(rep.baseOctave).toBe(12)
    expect(rep.oct2Base).toBeCloseTo(12 / 183, 9)
  })

  it('does not drop off-grid pairs when requireGrid is false', () => {
    const pairs = makePairs(1, 'octave', 'match', 1, false)
    const off = oct2(pairs, { minCoverage: 0.5, requireGrid: false }, 0)
    const on = oct2(pairs, { minCoverage: 0.5, requireGrid: true }, 0)
    expect(off.pinned).toBe(1)
    expect(off.offGrid).toBe(0)
    expect(on.pinned).toBe(0)
    expect(on.offGrid).toBe(1)
  })

  it('kills the naive green counter when notes are dropped', () => {
    const pairs: OctPair[] = [
      ...makePairs(160, 'match', 'match'),
      ...makePairs(16, 'octave', 'octave'),
      ...makePairs(28, 'other', 'other'),
      ...makePairs(6, 'octave', 'absent'),
    ]
    const rep = oct2(pairs, { minCoverage: 0.5, requireGrid: false }, 0)
    const guard = oct2Guard({
      rep,
      baseAligned: 204,
      candAligned: 198,
      minFixed: 8,
      claim: 'improved',
    })
    expect(guard.ok).toBe(false)
    expect(guard.violations).toContain('octaveLost!=0')
    expect(guard.violations).toContain('dropped!=0')
  })
})
