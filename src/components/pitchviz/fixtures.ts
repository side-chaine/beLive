// Пич_Визуал · фикстура ТОЛЬКО для проверки формы (STEP3-3 §8), по явному флагу.
// Не подменяет живой источник: бейдж «фикстура · проверка формы».
import type { SegFrame } from './notes'
export function makeFixture(): { ref: SegFrame[]; voice: SegFrame[]; tMax: number } {
  const ref: SegFrame[] = []
  const voice: SegFrame[] = []
  const mel = [64, 64, 66, 64, 61, 61, 63, 64, 66, 68, 66, 64, 61, 59, 61, 64]
  let t = 1.0
  mel.forEach((m, i) => {
    const dur = 0.22 + (i % 4) * 0.14
    for (let x = t; x < t + dur; x += 0.0232) {
      const vib = Math.sin((x - t) * 31) * 28
      // спайк строго в СЕРЕДИНЕ ноты: на стыке гард октавы не может его опознать
      // (первый кадр ноты не с чем сравнить), и в кадре рождалась ложная точка
      const spike = i === 5 && Math.abs(x - (t + dur / 2)) < 0.012 ? 1200 : 0
      ref.push({ t: +x.toFixed(4), cents: m * 100 + vib + spike, conf: 0.9, source: 'ref', unconfirmed: false })
      voice.push({
        t: +x.toFixed(4),
        cents: (i >= 8 && i <= 11 ? m - 12 : m) * 100 + vib * 0.8,
        conf: 0.85, source: 'ref', unconfirmed: false,
      })
    }
    t += dur
    const gap = i % 5 === 4 ? 0.42 : i % 3 === 2 ? 0.09 : 0.02
    if (gap > 0.15) {
      for (let x = t; x < t + gap; x += 0.0232) {
        ref.push({ t: +x.toFixed(4), cents: null, conf: 0, source: 'none' })
      }
    }
    t += gap
  })
  for (let x = t; x < t + 1.2; x += 0.0232) {
    ref.push({ t: +x.toFixed(4), cents: null, conf: 0, source: 'none' })
  }
  return { ref, voice, tMax: t + 1.2 }
}
