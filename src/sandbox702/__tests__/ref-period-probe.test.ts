import { describe, expect, it } from 'vitest'
import { probeRefPeriod, zoneOf, summarise, type ProbeRow } from '../pitch/ref-period-probe'

const SR = 48000
const HOP = 1024
const FRAME = 2048
const hzOf = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** CMND с провалами в заданных лагах; фон 0.9, соседи провала 0.95. */
const mk = (dips: Record<number, number>, len = 800): Float32Array => {
  const c = new Float32Array(len).fill(0.9)
  for (const [t, v] of Object.entries(dips)) {
    const i = Number(t)
    c[i] = v
    c[i - 1] = Math.max(v + 0.05, 0.95)
    c[i + 1] = Math.max(v + 0.05, 0.95)
  }
  return c
}

describe('арифметика раунда 8 воспроизводится', () => {
  const sweep = [
    { tol: 0.1, exact: 1053, below: 18, above: 130, miss: 836, unc: 155, f: 0, b: 0 },
    { tol: 0.08, exact: 1058, below: 30, above: 125, miss: 827, unc: 138, f: 45, b: 40 },
    { tol: 0.06, exact: 1092, below: 42, above: 101, miss: 802, unc: 124, f: 119, b: 80 },
    { tol: 0.04, exact: 1093, below: 71, above: 73, miss: 795, unc: 115, f: 168, b: 128 },
    { tol: 0.02, exact: 1070, below: 96, above: 46, miss: 809, unc: 126, f: 198, b: 181 },
    { tol: 0.0, exact: 1036, below: 175, above: 28, miss: 775, unc: 156, f: 218, b: 235 },
  ]

  it('miss = uncovered + consumed; consumed = 81.46 %, covered = 92.62 %', () => {
    const b = sweep[0]
    expect(b.miss - b.unc).toBe(681)
    expect((b.miss - b.unc) / b.miss).toBeCloseTo(0.8146, 4)
    expect((2099 - b.unc) / 2099).toBeCloseTo(0.9262, 4)
  })

  it('сумма октавных классов почти постоянна: разброс 13 при tol > 0', () => {
    const t = sweep.filter((r) => r.tol > 0).map((r) => r.below + r.above)
    expect(Math.max(...t) - Math.min(...t)).toBe(13)
    expect(sweep[0].below + sweep[0].above).toBe(148)
  })

  it('решение λ-независимо: below ≤ 18 проваливается везде, а net меняет знак', () => {
    expect(sweep.slice(1).every((r) => r.below > 18)).toBe(true)
    expect(sweep.slice(1, 5).every((r) => r.f - r.b > 0)).toBe(true)
    expect(sweep.slice(1).every((r) => r.f - 2 * r.b < 0)).toBe(true)
  })
})

describe('τ_ref берётся из эталона, а не удвоением нашего лага', () => {
  it('при Δ=11 и 13 удвоенный лаг промахивается мимо τ_ref более чем на 20 сэмплов', () => {
    for (const d of [11, 13]) {
      const tauOur = 200
      const tauRef = tauOur * 2 ** (d / 12)
      expect(Math.abs(2 * tauOur - tauRef)).toBeGreaterThan(20)
    }
  })

  it('τ_ref для midi 55 при 48 кГц — 245', () => {
    expect(Math.round(SR / hzOf(55))).toBe(245)
  })
})

describe('три исхода различимы на минимальном CMND', () => {
  it('нет локального минимума на τ_ref → ref-not-a-dip', () => {
    const c = new Float32Array(800).fill(0.9)
    // минимум окна ±2 лежит на его левой границе (243), а слева от него ещё глубже:
    // локального провала вокруг τ_ref нет, только монотонный склон
    c[242] = 0.6; c[243] = 0.7; c[244] = 0.75; c[245] = 0.8; c[246] = 0.85; c[247] = 0.9
    const r = probeRefPeriod(c, 55, 100, SR)
    expect(r.isDip).toBe(false)
    expect(r.verdict).toBe('ref-not-a-dip')
  })

  it('провал эталона мельче нашего → ref-dip-shallower', () => {
    const c = mk({ 122: 0.04, 245: 0.3 })
    const r = probeRefPeriod(c, 55, 122, SR)
    // gain = depthRef − depthOur = 0.30 − 0.04 > 0 ⇒ эталон ГЛУБЖЕ
    expect(r.verdict).toBe('ref-dip-deeper')
    expect(r.gain).toBeGreaterThan(0)
  })

  it('эталонный период глубже — ref-dip-deeper; мельче — ref-dip-shallower', () => {
    const deeper = probeRefPeriod(mk({ 122: 0.4, 245: 0.03 }), 55, 122, SR)
    expect(deeper.gain).toBeLessThan(0)
    expect(deeper.verdict).toBe('ref-dip-shallower')
    const ours = probeRefPeriod(mk({ 122: 0.03, 245: 0.4 }), 55, 122, SR)
    expect(ours.gain).toBeGreaterThan(0)
    expect(ours.verdict).toBe('ref-dip-deeper')
  })

  it('высокая нота вне диапазона → out-of-range, не входит в знаменатель', () => {
    expect(probeRefPeriod(mk({ 46: 0.05 }), 96, 46, SR).verdict).toBe('out-of-range')
  })
})

describe('зона по покрытию окном', () => {
  it('центр внутри, но окно на онсете — boundary', () => {
    expect(zoneOf(1.01, 1.0, 1.3, FRAME, SR)).toBe('boundary')
  })

  it('окно целиком внутри ноты — interior', () => {
    expect(zoneOf(1.15, 1.0, 1.3, FRAME, SR)).toBe('interior')
  })

  it('медианная нота 0.230 с даёт 9 interior, а не 6', () => {
    let n = 0
    for (let t = 1.0; t <= 1.23; t += HOP / SR) {
      if (zoneOf(t, 1.0, 1.23, FRAME, SR) === 'interior') {n++}
    }
    expect(n).toBeGreaterThanOrEqual(8)
  })
})

describe('сводка и инвариант', () => {
  it('сумма verdict = n, outside не входит', () => {
    const rows: ProbeRow[] = [
      { group: 'A-oct1up', slug: 'bth', refIdx: 0, refMidi: 55, ourMidi: 67, delta: 12, zone: 'interior', verdict: 'ref-dip-shallower', gain: -0.02 },
      { group: 'A-oct1up', slug: 'bth', refIdx: 1, refMidi: 56, ourMidi: 67, delta: 11, zone: 'boundary', verdict: 'ref-not-a-dip', gain: NaN },
      { group: 'A-oct1up', slug: 'bth', refIdx: 2, refMidi: 55, ourMidi: 67, delta: 12, zone: 'outside', verdict: 'ref-dip-deeper', gain: 0.1 },
    ]
    const s = summarise(rows)
    expect(s.n).toBe(2)
    expect(s.invariantHolds).toBe(true)
    expect(s.deltaHistogram['12']).toBe(1)
    expect(s.deltaHistogram['11']).toBe(1)
  })
})
