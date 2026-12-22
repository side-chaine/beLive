import { describe, expect, it } from 'vitest'
import {
  evaluateSweep, medianRegime, medianEventBound, precisionBar,
  requiredOperatingPoint, type SweepPoint,
} from '../pitch/decision-gate'

/* Числа — опубликованный свип раунда 5 (1630 кадров: 408 верных / 1222 ложных).
 * Новый замер не нужен: критерий проверяется на тех же данных, что и признак. */
const POP = { correct: 408, false: 1222 }
const SWEEP: SweepPoint[] = [
  { delta: 0.002, allowedCorrect: 301, allowedFalse: 843 },
  { delta: 0.005, allowedCorrect: 289, allowedFalse: 818 },
  { delta: 0.008, allowedCorrect: 278, allowedFalse: 796 },
  { delta: 0.010, allowedCorrect: 273, allowedFalse: 786 },
  { delta: 0.015, allowedCorrect: 259, allowedFalse: 740 },
  { delta: 0.020, allowedCorrect: 249, allowedFalse: 704 },
  { delta: 0.030, allowedCorrect: 226, allowedFalse: 593 },
  { delta: 0.050, allowedCorrect: 165, allowedFalse: 349 },
]

describe('планка из pre-registration', () => {
  it('λ=2.0 даёт 2/3, а не 0.50', () => {
    expect(precisionBar(2.0)).toBeCloseTo(0.6667, 4)
    expect(precisionBar(1.0)).toBeCloseTo(0.5, 6)
  })

  it('требуемая точка ROC выводится, а не назначается', () => {
    const r = requiredOperatingPoint(POP, 2.0, 0.5)
    expect(r.allowedCorrect).toBeCloseTo(204, 6)
    expect(r.allowedFalseMax).toBeCloseTo(102, 6)
    expect(r.fprMax).toBeCloseTo(0.0835, 4)
  })
})

describe('свип gain раунда 5 воспроизводится', () => {
  const g = evaluateSweep(POP, SWEEP)

  it('p0 и точность при δ=0.010 совпадают с отчётом', () => {
    expect(g.p0).toBeCloseTo(0.2503, 4)
    const p = g.points.find((x) => x.delta === 0.010)!
    expect(p.precision).toBeCloseTo(0.2578, 4)
    expect(p.lift).toBeCloseTo(1.03, 3)
    expect(p.coverage).toBeCloseTo(0.669, 3)
  })

  it('ни одна точка не проходит планку', () => {
    expect(g.points.some((p) => p.pass)).toBe(false)
    expect(Math.max(...g.points.map((p) => p.precision))).toBeCloseTo(0.321, 4)
  })
})

describe('пре-проверка агрегатора убивает медиану до прогона', () => {
  it('семь из восьми δ структурно мертвы для медианы', () => {
    const dead = SWEEP.filter((p) => medianRegime(p, POP) !== 'separable')
    expect(dead).toHaveLength(7)
    expect(SWEEP.filter((p) => medianRegime(p, POP) === 'separable').map((p) => p.delta)).toEqual([0.03])
  })

  it('δ=0.010 — both-pass: медиана не поможет ни при какой длине события', () => {
    expect(medianRegime(SWEEP[3], POP)).toBe('both-pass')
    expect(medianEventBound(SWEEP[3], POP, 1001)).toBeNull()
  })

  it('δ=0.050 — both-block: медиана блокирует оба класса', () => {
    expect(medianRegime(SWEEP[7], POP)).toBe('both-block')
    expect(medianEventBound(SWEEP[7], POP, 11)).toBeNull()
  })

  it('оптимистичная граница на медианной ноте 11 кадров ниже планки', () => {
    const b = medianEventBound(SWEEP[6], POP, 11)!
    expect(b.precision).toBeCloseTo(0.3182, 3)
    expect(b.coverage).toBeCloseTo(0.6432, 3)
    expect(b.precision).toBeLessThan(precisionBar(2.0))
  })

  it('даже 161 кадр (3.4 с) не достаёт планку', () => {
    expect(medianEventBound(SWEEP[6], POP, 161)!.precision).toBeCloseTo(0.4633, 3)
  })
})
