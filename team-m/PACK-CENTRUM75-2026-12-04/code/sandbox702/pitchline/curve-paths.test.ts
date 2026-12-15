// Железный тест гейта 702 по проволокам: 2 group + out-of-scale точка +
// разрывы внутри group. Полилинии не перетекают между group никогда.
import { describe, expect, it } from 'vitest'
import { buildCurvePolylines } from './curve-paths'

describe('buildCurvePolylines (гейт 702: connector-дефект)', () => {
  const g1 = [
    { t: 25.0, c: 5900, med: 5900 },
    { t: 25.02, c: 5920, med: 5900 },
    { t: 25.04, c: 5880, med: 5900 },
  ]
  const g2 = [
    { t: 25.2, c: 5200, med: 5200 },
    { t: 25.22, c: 5180, med: 5200 },
  ]

  it('две group → две полилинии: ни одна точка не перетекает между group', () => {
    const lines = buildCurvePolylines([g1, g2], 5000, 6200)
    expect(lines).toHaveLength(2)
    expect(lines[0]).toHaveLength(3)
    expect(lines[1]).toHaveLength(2)
  })

  it('out-of-scale точка отбрасывается (вне [lo, hi])', () => {
    const g = [
      { t: 25.0, c: 5900, med: 5900 },
      { t: 25.02, c: 7000, med: 5900 },
      { t: 25.04, c: 5910, med: 5900 },
    ]
    const lines = buildCurvePolylines([g], 5800, 6000)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toHaveLength(2)
    expect(lines[0]![1]!.c).toBe(5910)
  })

  it('разрыв внутри group >0.05 с режет полилинию', () => {
    const g = [
      { t: 25.0, c: 5900, med: 5900 },
      { t: 25.02, c: 5910, med: 5900 },
      { t: 25.3, c: 5920, med: 5900 },
    ]
    const lines = buildCurvePolylines([g], 5800, 6000)
    expect(lines).toHaveLength(2)
  })

  it('скачок >250 ¢ внутри group режет полилинию (ступень между регистрами)', () => {
    const g = [
      { t: 25.0, c: 5900, med: 5900 },
      { t: 25.02, c: 5900, med: 5900 },
      { t: 25.04, c: 5500, med: 5900 },
      { t: 25.06, c: 5500, med: 5900 },
    ]
    const lines = buildCurvePolylines([g], 5400, 6000)
    expect(lines).toHaveLength(2)
  })

  it('октавный призрак вне ±600 ¢ от медианы — не рисуется вовсе', () => {
    const g = [
      { t: 25.0, c: 5900, med: 5900 },
      { t: 25.02, c: 4700, med: 5900 },
      { t: 25.04, c: 5900, med: 5900 },
    ]
    const lines = buildCurvePolylines([g], 5800, 6000)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toHaveLength(2)
  })

  it('пустые group не дают полилиний', () => {
    expect(buildCurvePolylines([], 5000, 6200)).toHaveLength(0)
    expect(buildCurvePolylines([[{ t: 25.0, c: 7000, med: 5900 }]], 5800, 6000)).toHaveLength(0)
  })
})
