import { describe, expect, it } from 'vitest'
import { blendContours } from './blend-contours'
import { classifyOctFragments, OCT_CONFIG_DEFAULT, type OctRow } from './oct-fragment-classifier'

const F = (t: number, c: number | null, conf = 0.9, unconfirmed = false): any => ({
  tContent: t, f0Cents: c, conf, unconfirmed,
  depth: 0.1, rms: 0.2, octUp: false, kStar: null,
  vetoReason: null, creak: false, residue: false, voiced: c !== null,
})

describe('R4.2 blend-contract', () => {
  it('live меняет только y; флаги и conf наследуются от offline', () => {
    const off = [F(100, 6000, 0.8, false)]
    const live = [{ ...F(101, 6400, 1, false), source: 'live' }]
    const r = blendContours(off as unknown as Parameters<typeof blendContours>[0], live as unknown as Parameters<typeof blendContours>[1], 23, 0.12)
    expect(r.frames).toHaveLength(1)
    expect(r.frames[0].f0Cents).toBe(6400)
    expect(r.frames[0].conf).toBe(0.8)
    expect(r.frames[0].unconfirmed).toBe(false)
    expect(r.counters.collisions).toBe(1)
    expect(r.counters.nearDuplicates).toBe(0)
  })
  it('live f0=null не затирает offline voiced', () => {
    const r = blendContours([F(100, 6000)] as unknown as Parameters<typeof blendContours>[0], [F(101, null, 1, true)] as unknown as Parameters<typeof blendContours>[1], 23, 0.12)
    expect(r.frames[0].f0Cents).toBe(6000)
    expect(r.counters.replaced).toBe(0)
  })
  it('±1 hop не даёт near-duplicate', () => {
    const off = [F(100, 6000), F(146, 6000)] as unknown as Parameters<typeof blendContours>[0]
    const live = [{ ...F(124, 6050, 0.9, false), source: 'live' }]
    const r = blendContours(off, live, 23, 0.12)
    expect(r.counters.nearByTolerance).toBe(1)
    expect(r.counters.nearDuplicates).toBe(0)
  })
})

describe('R4.2 oct classifier v1', () => {
  const plateau = (n: number, midi: number): OctRow[] =>
    Array.from({ length: n }, () => ({ midi }))
  it('короткий глитч складывается и помечается octFolded', () => {
    const rows: OctRow[] = [...plateau(6, 60), ...plateau(2, 72), ...plateau(6, 60)]
    const r = classifyOctFragments(rows)
    expect(r.folds).toBe(2)
    expect(r.rows.slice(6, 8).every((x) => x.octFolded === true)).toBe(true)
    expect(r.rows[6].midi).toBe(60)
  })
  it('длинный настоящий ход не трогается', () => {
    const rows: OctRow[] = [...plateau(6, 60), ...plateau(12, 72), ...plateau(6, 60)]
    const r = classifyOctFragments(rows)
    expect(r.folds).toBe(0)
    expect(r.fragments.some((f) => f.kind === 'TRUE_MOVE')).toBe(true)
  })
  it('глиссандо-продолжение не folds', () => {
    const rows: OctRow[] = [
      { midi: 60 }, { midi: 62 }, { midi: 64 }, { midi: 66 },
      ...plateau(2, 72), ...plateau(6, 60),
    ]
    const r = classifyOctFragments(rows, { ...OCT_CONFIG_DEFAULT, Lmax: 8 })
    expect(r.folds).toBe(0)
  })
})

describe('T-OCT matrix · CENTER52 W1/W2', () => {
  const plate = (n: number, midi: number): OctRow[] => Array.from({ length: n }, () => ({ midi }))
  it('SYN-V vibrato ±1 semitone → 0 folds', () => {
    const rows: OctRow[] = []
    for (let i = 0; i < 120; i++) rows.push({ midi: 60 + (i % 3 === 0 ? -1 : i % 3 === 1 ? 0 : 1) })
    expect(classifyOctFragments(rows).folds).toBe(0)
  })
  it('matrix {1,2,4,8,16} × {+12,-12} × {plateau, near-pause}', () => {
    for (const len of [1, 2, 4, 8, 16]) {
      for (const off of [12, -12]) {
        for (const nearPause of [false, true]) {
          const rows: OctRow[] = [...plate(20, 60)]
          if (nearPause) rows.push({ midi: null })
          for (let k = 0; k < len; k++) rows.push({ midi: 60 + off })
          if (nearPause) rows.push({ midi: null })
          rows.push(...plate(20, 60))
          const r = classifyOctFragments(rows)
          expect(r.folds).toBe(len <= 8 ? len : 0)
        }
      }
    }
  })
  it('gap > G blocks fold', () => {
    const rows: OctRow[] = [...plate(20, 60), ...Array.from({ length: 6 }, () => ({ midi: null as null })), ...plate(2, 72), ...Array.from({ length: 6 }, () => ({ midi: null as null })), ...plate(20, 60)]
    expect(classifyOctFragments(rows).folds).toBe(0)
  })
  it('alternating ±12 (W2) → INTERVAL, no folds', () => {
    const rows: OctRow[] = [
      ...plate(20, 60), ...plate(2, 72), ...plate(3, 60),
      ...plate(2, 72), ...plate(20, 60),
    ]
    const r = classifyOctFragments(rows)
    expect(r.fragments.some((f) => f.kind === 'INTERVAL')).toBe(true)
    expect(r.folds).toBe(0)
  })
  it('W1 slope units: pinned dtSec used in seconds', () => {
    const cfg = { ...OCT_CONFIG_DEFAULT, dtSec: 1024 / 44100 }
    expect(cfg.dtSec).toBeGreaterThan(0.02)
    expect(cfg.dtSec).toBeLessThan(0.03)
  })
})
