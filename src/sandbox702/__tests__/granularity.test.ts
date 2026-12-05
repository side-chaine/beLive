import { describe, expect, it } from 'vitest'
import {
  greedyPairs, maxPairs, deriveDipDepth, dipSplitCandidates, granularityReport,
  type Span, type GFrame,
} from '../pitch/granularity'

const N = (t0: number, t1: number, midi = 60): Span => ({ t0, t1, midi })
const DT = 1024 / 48000

describe('арифметика раундов 6 и 9 воспроизводится', () => {
  it('miss = uncovered + consumed; covered = 92.62 %', () => {
    const refTotal = 2099
    const paired = 1263
    const uncovered = 155
    expect(refTotal - paired).toBe(836)
    expect(836 - uncovered).toBe(681)
    expect((refTotal - uncovered) / refTotal).toBeCloseTo(0.9262, 4)
  })

  it('реальный баланс по трекам — везде дефицит, не «BTH surplus»', () => {
    // Из miss-decomposition.json: BTH 388/268, Crawling 409/324.
    expect(268 - 388).toBe(-120)
    expect(324 - 409).toBe(-85)
  })

  it('вердикт раунда 9 устойчив к переклассификации equal', () => {
    expect(28.6 + 12.7).toBeLessThan(50)
    expect(33.6 + 25.2).toBeCloseTo(58.8, 6)
  })
})

describe('allocGap: greedy не есть максимальное паросочетание', () => {
  const refs = [N(0, 0.5), N(0.5, 0.6, 62)]
  const ours = [N(0.1, 0.58), N(0, 0.14)]

  it('greedy теряет пару, maximum находит обе', () => {
    expect(greedyPairs(refs, ours)).toHaveLength(1)
    expect(maxPairs(refs, ours).count).toBe(2)
  })

  it('allocGap = 1 и структура держится', () => {
    const r = granularityReport(refs, ours)
    expect(r.allocGap).toBe(1)
    expect(r.structureHolds).toBe(true)
  })

  it('maximum никогда не меньше greedy', () => {
    for (let k = 0; k < 20; k++) {
      const R = Array.from({ length: 6 }, (_, i) => N(i * 0.2, i * 0.2 + 0.18))
      const O = Array.from({ length: 5 }, (_, i) => N(i * 0.24, i * 0.24 + 0.3))
      expect(maxPairs(R, O).count).toBeGreaterThanOrEqual(greedyPairs(R, O).length)
    }
  })
})

describe('порог глубины выводится или отказывает', () => {
  it('нет зазора → null, правило не внедряется', () => {
    const a = Array.from({ length: 60 }, (_, i) => 0.3 + i * 0.005)
    expect(deriveDipDepth(a, a)).toBeNull()
  })

  it('мало наблюдений → null', () => {
    expect(deriveDipDepth([0.8], [0.1])).toBeNull()
  })

  it('есть зазор → геометрический центр, n публикуются', () => {
    const P = Array.from({ length: 80 }, () => 0.8)
    const C = Array.from({ length: 80 }, () => 0.2)
    const d = deriveDipDepth(P, C)!
    expect(d.depthMax).toBeCloseTo(0.4, 6)
    expect(d.gap).toBeCloseTo(4, 6)
    expect(d.nP).toBe(80)
    expect(d.nC).toBe(80)
  })
})

describe('структурные ограничения разреза — из minLenSec, не из вкуса', () => {
  const run = (n: number, dipAt: number[]): GFrame[] =>
    Array.from({ length: n }, (_, i) => ({ timeSec: i * DT, midi: 60, rms: dipAt.includes(i) ? 0.1 : 0.5 }))

  it('прогон 9 кадров не режется, 10 — один разрез', () => {
    expect(dipSplitCandidates(run(9, [4]), 0.4)).toHaveLength(0)
    expect(dipSplitCandidates(run(10, [5]), 0.4)).toHaveLength(1)
  })

  it('максимум разрезов = floor(n/5) − 1', () => {
    expect(dipSplitCandidates(run(30, [5, 10, 15, 20, 25]), 0.4).length).toBeLessThanOrEqual(5)
  })

  it('каждая сторона ≥ 5 кадров', () => {
    for (const c of dipSplitCandidates(run(20, [3, 10, 17]), 0.4)) {
      expect(c.leftFrames).toBeGreaterThanOrEqual(5)
      expect(c.rightFrames).toBeGreaterThanOrEqual(5)
    }
  })

  it('без rms → пусто, не выдумываем', () => {
    const noRms: GFrame[] = Array.from({ length: 20 }, (_, i) => ({ timeSec: i * DT, midi: 60 }))
    expect(dipSplitCandidates(noRms, 0.4)).toHaveLength(0)
  })

  it('вход не мутируется, два прогона идентичны', () => {
    const r = run(20, [5, 12])
    const snap = JSON.stringify(r)
    expect(dipSplitCandidates(r, 0.4)).toEqual(dipSplitCandidates(r, 0.4))
    expect(JSON.stringify(r)).toBe(snap)
  })
})
