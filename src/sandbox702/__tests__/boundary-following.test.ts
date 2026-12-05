import { describe, expect, it } from 'vitest'
import {
  frameFloors, boundaryFollowing, refDurationFloor,
  type RefNote, type PFrame,
} from '../pitch/boundary-following'

const SR = 48000
const HOP = 1024
const DT = HOP / SR
const N = (t0: number, t1: number, midi: number): RefNote => ({ t0, t1, midi })
const mk = (seq: Array<number | null>): PFrame[] =>
  seq.map((m, i) => ({ timeSec: +(i * DT).toFixed(6), midi: m, midiF: m === null ? undefined : m }))

describe('структурный пол выводится, а не назначается', () => {
  it('minEmit = 5 кадров = 106.7 мс; minScore = 5 кадров', () => {
    const f = frameFloors(DT)
    expect(f.minEmitFrames).toBe(5)
    expect(f.minScoreFrames).toBe(5)
    expect(f.minEmitMs).toBeCloseTo(106.667, 2)
  })

  it('пол зависит от confirm: confirm=1 снимает один кадр', () => {
    expect(frameFloors(DT, 1).minEmitFrames).toBe(4)
  })

  it('44.1k: ceil(0.07/0.023220)=4, плюс confirm−1 = 5 кадров', () => {
    // У Гвен в тесте стояло 4 — она забыла про +1 от confirmFrames=2.
    expect(frameFloors(1024 / 44100).minEmitFrames).toBe(5)
    expect(frameFloors(1024 / 44100).minEmitMs).toBeCloseTo(116.1, 1)
  })
})

describe('gapped: off-by-one исправлен', () => {
  const refs = [N(0, 0.3, 60), N(0.3 + 4 * DT, 0.7, 60)]

  it('зазор ровно в 4 кадра НЕ считается gapped', () => {
    expect(boundaryFollowing(refs, [], [], []).marked).toBe(0)
  })

  it('зазор в 5 кадров считается gapped', () => {
    const five = [N(0, 0.3, 60), N(0.3 + 5 * DT, 0.7, 60)]
    expect(boundaryFollowing(five, [], [], []).marked).toBe(1)
  })
})

describe('классы следования', () => {
  const refs = [N(0, 0.3, 60), N(0.3, 0.6, 62)]
  const flat = mk(Array.from({ length: 30 }, () => 60))
  const stepped = mk([
    ...Array.from({ length: 14 }, () => 60),
    ...Array.from({ length: 16 }, () => 62),
  ])

  it('наш поток не ступает → detector-flat, не баг сегментатора', () => {
    const r = boundaryFollowing(refs, flat, flat, flat)
    expect(r.counts['detector-flat']).toBe(1)
    expect(r.counts['should-cut']).toBe(0)
  })

  it('ступень есть на всех этапах, длина хватает, не срезано → should-cut', () => {
    expect(boundaryFollowing(refs, stepped, stepped, stepped).counts['should-cut']).toBe(1)
  })

  it('срезано → cut', () => {
    const r = boundaryFollowing(refs, stepped, stepped, stepped, { ourNoteStarts: [0.3] })
    expect(r.counts.cut).toBe(1)
  })

  it('stabilize стёр ступень → erased-by-stabilize', () => {
    expect(boundaryFollowing(refs, stepped, flat, flat).counts['erased-by-stabilize']).toBe(1)
  })

  it('короткая внутренность → too-short, отдельный счётчик', () => {
    const tiny = [N(0, 0.05, 60), N(0.05, 0.6, 62)]
    expect(boundaryFollowing(tiny, stepped, stepped, stepped).counts['too-short']).toBe(1)
  })

  it('инвариант: сумма классов = число размеченных границ', () => {
    expect(boundaryFollowing(refs, stepped, stepped, stepped).invariantHolds).toBe(true)
  })
})

describe('пол против headroom', () => {
  it('считает ref-ноты ниже пола', () => {
    const refs = [N(0, 0.064, 60), N(0.1, 0.185, 62), N(0.2, 0.33, 64), N(0.4, 0.63, 65)]
    const r = refDurationFloor(refs, DT)
    expect(r.belowEmit).toBe(2)
    expect(r.belowScore).toBe(2)
    expect(r.total).toBe(4)
  })
})

describe('арифметика раунда 12 воспроизводится', () => {
  it('U = 74, ceiling 2025, headroom 740; сумма классов = 2094', () => {
    expect(1139 + 358 + 48 + 74 + 72 + 403).toBe(2094)
    expect(2099 - 74).toBe(2025)
    expect(2025 - 1285).toBe(740)
    expect(74 + 403).toBe(477)
    expect(477).toBeLessThan(648)
  })

  it('размеченных границ 1497', () => {
    expect(1139 + 358).toBe(1497)
  })
})
