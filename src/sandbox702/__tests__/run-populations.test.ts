import { describe, expect, it } from 'vitest'
import { rmsShort, deriveDipDepth, runPopulations, c1Need, type Span } from '../pitch/run-populations'
import { graphComponents } from '../pitch/graph-components'

const N = (t0: number, t1: number, midi = 60): Span => ({ t0, t1, midi })
const SR = 48000
const HOP = 1024
const DT = HOP / SR

describe('арифметика раунда 10 воспроизводится', () => {
  const T = [
    { ref: 388, our: 268, g: 234, m: 240, cov: 366 },
    { ref: 409, our: 324, g: 243, m: 247, cov: 377 },
    { ref: 361, our: 292, g: 208, m: 212, cov: 344 },
    { ref: 372, our: 357, g: 244, m: 249, cov: 329 },
    { ref: 569, our: 427, g: 334, m: 337, cov: 528 },
  ]

  it('consumedFloor = 304, ourSpare = 383, allocGap = 22', () => {
    expect(T.reduce((s, t) => s + Math.max(0, t.cov - t.our), 0)).toBe(304)
    expect(T.reduce((s, t) => s + (t.our - t.m), 0)).toBe(383)
    expect(T.reduce((s, t) => s + (t.m - t.g), 0)).toBe(22)
    expect(T.reduce((s, t) => s + (t.cov - t.g), 0)).toBe(681)
    expect(T.reduce((s, t) => s + (t.ref - t.cov), 0)).toBe(155)
  })

  it('на points-of-authority consumedFloor = 0 при consumed = 85', () => {
    const p = T[3]
    expect(Math.max(0, p.cov - p.our)).toBe(0)
    expect(p.cov - p.g).toBe(85)
  })

  it('канон C1 не изменился', () => {
    expect(c1Need(0.2)).toBeCloseTo(0.03, 9)
    expect(c1Need(0.08)).toBeCloseTo(0.02, 9)
  })
})

describe('rms на окне hop, а не на окне детектора', () => {
  it('провал 20 мс: 2048 даёт 0.729, 1024 даёт 0.250', () => {
    const frac = (w: number) => Math.sqrt(1 - Math.min(20, w / SR * 1000) / (w / SR * 1000))
    expect(frac(2048)).toBeCloseTo(0.729, 3)
    expect(frac(1024)).toBeCloseTo(0.25, 3)
  })

  it('rmsShort считает ровно на своём окне', () => {
    const pcm = new Float32Array(4096).fill(0.5)
    for (let i = 1024; i < 2048; i++) {pcm[i] = 0}
    expect(rmsShort(pcm, 1024, 1024)).toBe(0)
    expect(rmsShort(pcm, 0, 2048)).toBeCloseTo(Math.sqrt(0.5 * 0.25), 6)
  })

  it('вне диапазона → NaN, не ноль', () => {
    expect(Number.isNaN(rmsShort(new Float32Array(100), 50, 100))).toBe(true)
  })
})

describe('deriveDipDepth: q90C == 0 — лучший случай, а не отказ', () => {
  it('идеальное разделение принимается, depthMax = q10P/2', () => {
    const P = Array.from({ length: 60 }, () => 0.7)
    const C = Array.from({ length: 60 }, () => 0)
    const d = deriveDipDepth(P, C)!
    expect(d).not.toBeNull()
    expect(d.perfect).toBe(true)
    expect(d.depthMax).toBeCloseTo(0.35, 6)
    expect(d.gap).toBe(Infinity)
  })

  it('нет зазора → null', () => {
    const a = Array.from({ length: 60 }, (_, i) => 0.3 + i * 0.005)
    expect(deriveDipDepth(a, a)).toBeNull()
  })

  it('мало наблюдений → null', () => {
    expect(deriveDipDepth([0.8], [0.1])).toBeNull()
  })
})

describe('компонента решает: разрез или перестановка', () => {
  it('легато: 3 ref, 1 наша нота → split, deficiency 2', () => {
    const refs = [N(0, 0.1), N(0.1, 0.2), N(0.2, 0.3)]
    const ours = [N(0, 0.3)]
    const g = graphComponents(refs, ours)
    expect(g.splitNeeded).toBe(2)
    expect(g.components[0].verdict).toBe('split')
  })

  it('свободная нота в том же регионе → re-time, не split', () => {
    const refs = [N(0, 0.5), N(0.5, 0.6, 62)]
    const ours = [N(0.1, 0.58), N(0, 0.14)]
    const g = graphComponents(refs, ours)
    expect(g.splitNeeded).toBe(0)
    expect(g.components[0].deficiency).toBe(0)
  })

  it('изолированная наша нота считается отдельно', () => {
    const refs = [N(0, 0.1)]
    const ours = [N(0, 0.1), N(5, 5.2)]
    const g = graphComponents(refs, ours)
    expect(g.isolatedOurs).toBe(1)
    expect(g.components[0].spare).toBe(0)
  })
})

describe('прогоны одной высоты: короткие и тихие отбрасываются', () => {
  it('прогон короче 10 кадров не попадает в популяцию', () => {
    const pcm = new Float32Array(30000).fill(0.2)
    const refs = [N(0, 0.2)]
    const ours = [N(0, 0.1)]
    const frames = Array.from({ length: 5 }, (_, i) => ({ timeSec: i * DT, midi: 60 }))
    const r = runPopulations(refs, ours, frames, pcm, new Set([0]))
    expect(r.rows).toHaveLength(0)
    expect(r.droppedShort).toBe(1)
    expect(r.depthMax).toBeNull()
  })

  it('низкий SNR помечается и исключается, счётчик публикуется', () => {
    const pcm = new Float32Array(40000).fill(0.001)
    const refs = [N(0, 0.3)]
    const ours = [N(0, 0.3)]
    const frames = Array.from({ length: 14 }, (_, i) => ({ timeSec: i * DT, midi: 60 }))
    const r = runPopulations(refs, ours, frames, pcm, new Set([0]))
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0].lowSnr).toBe(true)
    expect(r.droppedLowSnr).toBe(1)
    expect(r.popP).toHaveLength(0)
  })
})
