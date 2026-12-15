import { describe, expect, it } from 'vitest'
import {
  curvatureHann, descentByCurvature, descentByCurvatureHann, CURV_MIN_BINS, KAPPA_REF,
} from '../pitch/spectral-curvature'
import { hannCopy } from '../pitch/octave-evidence'

const SR = 48000
const N = 2048

function tone(parts: Array<[number, number]>, sec = 0.5): Float32Array {
  const out = new Float32Array(Math.floor(SR * sec))
  for (const [f, a] of parts) {
    for (let i = 0; i < out.length; i++) out[i] += a * Math.sin((2 * Math.PI * f * i) / SR)
  }
  return out.subarray(0, N)
}

/** Скрим: основная съедена, 2-я гармоника доминирует (Crawling 94.9–96.2 с). */
const SCREAM: Array<[number, number]> = [
  [370, Math.sqrt(0.0089)], [740, Math.sqrt(6.47)], [1110, Math.sqrt(0.18)],
]

describe('curvature: вторая разность вместо отношения энергий', () => {
  it('контракт окна: Hann-версия и сырая версия дают одно число', () => {
    const frame = tone(SCREAM)
    const a = descentByCurvature(frame, SR, 740)
    const b = descentByCurvatureHann(hannCopy(frame), SR, 740)
    expect(a.score).toBeCloseTo(b.score as number, 6)
  })

  it('скрим: спуск разрешён — обе нечётные кратные нижней гипотезы реальны', () => {
    const ev = descentByCurvature(tone(SCREAM), SR, 740)
    expect(ev.allow).toBe(true)
    expect(ev.reason).toBe('lower-odd-partials-are-peaks')
    expect(ev.score as number).toBeGreaterThan(KAPPA_REF)
  })

  it('квинтовое дублирование вторым голосом: спуск запрещён (kill-тест одной пробы)', () => {
    // Реальная нота + квинта выше: curv(1.5f0) обманывается, curv(0.5f0) — нет.
    const quint = tone([[196, 0.6], [392, 0.5], [588, 0.3], [784, 0.25], [294, 0.55], [882, 0.2]])
    const ev = descentByCurvature(quint, SR, 196)
    expect(ev.allow).toBe(false)
    expect(ev.reason).toBe('lower-odd-partials-are-background')
  })

  it('низкий регистр: воздержание, а не спуск с другим порогом', () => {
    const low = tone([[82.4, 0.8], [164.8, 1.0], [247.2, 0.4], [329.6, 0.2]])
    const ev = descentByCurvature(low, SR, 164.8)
    expect(ev.allow).toBe(false)
    expect(ev.reason).toBe('lower-candidate-too-low')
    // Граница охраны: f0/2 ниже 4 бинов ⇒ воздержание.
    expect(82.4).toBeLessThan(CURV_MIN_BINS * (SR / N))
  })

  it('воздержание не выдаётся за ноль: score === null у отсечённых', () => {
    const low = tone([[82.4, 0.8], [164.8, 1.0]])
    expect(curvatureHann(hannCopy(low), SR, 1.5 * 164.8)).not.toBeNull()
    expect(descentByCurvature(low, SR, 164.8).score).toBeNull()
  })
})
