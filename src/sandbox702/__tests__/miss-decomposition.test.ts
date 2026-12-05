import { describe, expect, it } from 'vitest'
import { decomposeMiss, c1Need, type Span } from '../pitch/miss-decomposition'

const N = (t0: number, t1: number, midi: number): Span => ({ t0, t1, midi })

describe('арифметика раунда 6 воспроизводится', () => {
  const off = { exact: 1053, below: 18, above: 130, other: 62, miss: 836, ref: 2099 }

  it('инвариант суммы классов', () => {
    expect(off.exact + off.below + off.above + off.other + off.miss).toBe(off.ref)
  })

  it('exactRecall = 1053/2099 и он НИЖЕ округлённого 0.5017 — гейт литералом провалит базу', () => {
    const r = off.exact / off.ref
    expect(r).toBeCloseTo(0.5016674607, 9)
    expect(r).toBeLessThan(0.5017)
    expect(r).toBeGreaterThanOrEqual(1053 / 2099)
  })

  it('пол miss задан арифметикой аллокации: 409 ref против 282 наших = 127', () => {
    const rep = decomposeMiss(
      Array.from({ length: 409 }, (_, i) => N(i * 0.5, i * 0.5 + 0.23, 60)),
      Array.from({ length: 282 }, (_, i) => N(i * 0.5, i * 0.5 + 0.23, 60)),
    )
    expect(rep.forcedFloor).toBe(127)
    expect(rep.miss).toBeGreaterThanOrEqual(127)
    expect(rep.structureHolds).toBe(true)
  })

  it('когда наших нот больше эталонных, пола нет — все «мимо» содержательные', () => {
    const rep = decomposeMiss(
      Array.from({ length: 100 }, (_, i) => N(i * 0.5, i * 0.5 + 0.23, 60)),
      Array.from({ length: 150 }, (_, i) => N(i * 0.5, i * 0.5 + 0.23, 60)),
    )
    expect(rep.forcedFloor).toBe(0)
  })
})

describe('слияние и дробление наказываются по-разному', () => {
  it('легато: covered 3, paired 1, miss 2, uncovered 0 — звук найден весь', () => {
    const refs = [N(0, 0.1, 60), N(0.1, 0.2, 62), N(0.2, 0.3, 64)]
    const ours = [N(0, 0.3, 60)]
    const r = decomposeMiss(refs, ours)
    expect(r.covered).toBe(3)
    expect(r.paired).toBe(1)
    expect(r.miss).toBe(2)
    expect(r.uncovered).toBe(0)
    expect(r.buckets.consumed).toBe(2)
  })

  it('дробление: miss 0, лишние наши ноты — не бакет miss', () => {
    const refs = [N(0, 0.3, 60)]
    const ours = [N(0, 0.09, 60), N(0.1, 0.19, 60), N(0.2, 0.3, 60)]
    const r = decomposeMiss(refs, ours)
    expect(r.miss).toBe(0)
    expect(r.ourTotal - r.paired).toBe(2)
    expect(r.uncovered).toBe(0)
  })

  it('легато ловит враньё many-to-one: перекрытие есть, высота другая', () => {
    const refs = [N(0, 0.1, 60), N(0.1, 0.2, 72)]
    const ours = [N(0, 0.2, 60)]
    const r = decomposeMiss(refs, ours)
    expect(r.covered).toBe(2)
    expect(r.coverPitchMatchShare).toBeCloseTo(0.5, 6)
  })
})

describe('бакеты структурны и не требуют порогов', () => {
  const ref = [N(1.0, 1.2, 60)]

  it('silent: кадров нет', () => {
    expect(decomposeMiss(ref, [], []).buckets.silent).toBe(1)
  })

  it('no-pitch: кадры есть, высоты нет — публикуются rmsMax и depthMin', () => {
    const frames = [{ timeSec: 1.05, midi: null, rms: 0.004, depth: 1 }]
    const r = decomposeMiss(ref, [], frames)
    expect(r.buckets['no-pitch']).toBe(1)
    expect(r.rows[0].rmsMax).toBeCloseTo(0.004, 9)
  })

  it('dropped-by-segmentation: высота найдена, ноты нет', () => {
    const frames = [{ timeSec: 1.05, midi: 60, rms: 0.08, depth: 0.05 }]
    expect(decomposeMiss(ref, [], frames).buckets['dropped-by-segmentation']).toBe(1)
  })

  it('short-overlap: нота есть, но короче need', () => {
    const need = c1Need(0.2)
    const ours = [N(1.0, 1.0 + need / 2, 60)]
    expect(decomposeMiss(ref, ours).buckets['short-overlap']).toBe(1)
  })

  it('вход не мутируется, два прогона идентичны', () => {
    const refs = [N(0, 0.1, 60), N(0.1, 0.2, 62)]
    const ours = [N(0, 0.2, 60)]
    const snap = JSON.stringify({ refs, ours })
    const a = decomposeMiss(refs, ours)
    const b = decomposeMiss(refs, ours)
    expect(JSON.stringify({ refs, ours })).toBe(snap)
    expect(a.buckets).toEqual(b.buckets)
    expect(a.rows).toEqual(b.rows)
  })
})
