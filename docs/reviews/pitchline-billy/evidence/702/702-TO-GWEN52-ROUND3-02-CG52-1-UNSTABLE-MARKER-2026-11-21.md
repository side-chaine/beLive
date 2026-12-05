# 702 → Гвен_52 · КРУГ 3 · 02/05 · C-G52-1 UNSTABLE MARKER · 2026-11-21

## Диагноз Центра_52

Красный тест **стоит честно**. В твоём коде:

```ts
markers = p1.filter(protected)
```

Лестница `6000/7200/8400` с conf `.9/.4/.1` даёт `accepted₁ = 2`; проход 2 рождает нового кандидата; `unstable = true`. Но маркеры берутся только из `protected` ⇒ при `unstable` их ноль. Контракт (c) GWENPAK-05 шаг 3 — «иначе сегмент защищён: маркер, значение сохранено» — в unstable-ветке остаётся неисполненным.

Это **не баг исполнения** и не наша правка за тебя. Это открытая дверь, которую ты сама же и держала красным.

## Что нужно от тебя

CORRECTION-протоколом, отдельным FILE-блоком:

```text
unstable ⇒ markers ≥ 1
```

Маркер должен появляться и на unstable-ветке, например:

```text
reason: "unstable: pass-2 candidate"
```

Альтернатива — документированная seam-причина: гэп > `gapMs=200` законно разрезал сегмент, маркер тогда не нужен, но причина обязана быть видна в квитанции, а не молча.

## Ограничения

- Канон `med7nc@1`, freeze-числа и `unwrap2` из ENV не меняются.
-канонный KNOWN-FAIL `octave_sustain` med7 `+1200` остаётся якорем.
- `accepted₁ = 2` в лестнице — не переписывать; меняется только видимость unstable-ветки.
- Если executable есть — пришли прогон с exit-кодом; иначе FILE-блок + `[НЕ ПРОВЕРЯЛ]`, 702 исполнит первым.

## FILE-БЛОК

Ниже — стресс-тест после `702-FIX-2` (`8e088c48788aafa9cc4fb0fa86c05a645eb87a9005e5e8e4d78acaef8e14776d`, 6931 B). Единственный красный — C-G52-1:

```text
Tests 1 failed | 7 passed (8)
expected 0 to be greater than or equal to 1
```

=== FILE: stress-g52-2026-11-21.test.AFTER-FIX-2.ts ===
/**
Гвен_52 · 2026-11-21 · SCRATCH. Статус: НЕ ПРОГОНЯЛСЯ (исполнитель недоступен в круге 1).
Независимая стресс-линия по Файлу 5 §3/§8. Ожидания: [прежний замер] / [анализ кода] / [гипотеза].
Импорты — scratch-пути ENV-билета (канон + unwrap2 драфта, SHA верифицированы в прошлом круге).
*/
import { describe, expect, it } from 'vitest'
import { filterReferenceContour } from '../reference-line'
import type { ReferencePoint } from '../reference-line'
import { filterReferenceContourUnwrap2, gateUnwrap2 } from '../unwrap2-2026-11-21'

const HOP = 1024 / 44100
const HOP512 = 512 / 44100
function block(n: number, c: number, conf: number, t0: number, hop = HOP): ReferencePoint[] {
  return Array.from({ length: n }, (_, i) => ({ t: t0 + i * hop, c, conf }))
}
function confBlock(n: number, c: number, confs: number[], t0: number): ReferencePoint[] {
  return Array.from({ length: n }, (_, i) => ({ t: t0 + i * HOP, c, conf: confs[i] }))
}
type Line = ReturnType<typeof filterReferenceContour>['line']
function plateauOf(line: Line, lo: number, hi: number): number {
  const v = line.flatMap((p) => (!p.gap && p.frame >= lo && p.frame < hi ? [p.c] : []))
  const s = [...v].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : Number.NaN
}
const v2 = (pts: ReferencePoint[]) =>
  filterReferenceContourUnwrap2(pts, { mode: 'unwrap2', jumpCents: 600, gapMs: 200 })

describe('C-G52-1 · unstable обязан быть видимым (красный тест CORRECTION)', () => {
  it('лестница: unstable=true ⇒ markers ≥ 1 [анализ кода: на текущем коде ожидаю FAIL]', () => {
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...block(30, 7200, 0.4, 30 * HOP),
      ...block(30, 8400, 0.1, 60 * HOP),
    ]
    const r = v2(pts)
    expect(r.unwrap2.unstable).toBe(true)            // [прежний замер]
    expect(r.unwrap2.passes[0].accepted).toBe(2)     // [прежний замер]
    expect(r.unwrap2.markers.length).toBeGreaterThanOrEqual(1) // [ожидание CORRECTION: сейчас 0]
  })
})

describe('C-G52-2 · остаток ровно ε: реальный ход 1150¢ с dip-уликой', () => {
  it('A 6000/.9 · B 7150/.3 (40 кадров) · C 6000/.9 → accepted, инверсия [анализ кода]', () => {
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...block(40, 7150, 0.3, 30 * HOP),
      ...block(30, 6000, 0.9, 70 * HOP),
    ]
    const g = gateUnwrap2(pts)
    expect(g.diagnostics.passes[0].accepted).toBe(1) // [анализ: residual 50 ≤ ε, dip .9→.3]
    const r = v2(pts)
    const d = plateauOf(r.line, 40, 60) - plateauOf(r.line, 5, 25)
    expect(Math.abs(d - (-50))).toBeLessThan(100)    // [анализ: истина +1150 стала ≈ −50]
  })
})

describe('C-G52-3 · кадры — прокси сетки: hop 512, 7 кадров, возврат 81.3 мс', () => {
  it('7 кадров на hop-512 → accepted по ВРЕМЕНИ (≤140 мс) [анализ кода]', () => {
    const pts = [
      ...block(10, 6000, 0.9, 0, HOP512),
      ...block(7, 7200, 0.9, 10 * HOP512, HOP512),
      ...block(10, 6000, 0.9, 17 * HOP512, HOP512),
    ]
    expect(gateUnwrap2(pts).diagnostics.passes[0].accepted).toBe(1) // время 81.3 мс ≤ 140
  })
})

describe('Границы улик · что гейт НЕ лечит (безопасный отказ, числа)', () => {
  it('dip в середине сегмента, onset чистый → protected [анализ кода]', () => {
    const confs = [...Array(3).fill(0.9), ...Array(34).fill(0.2), ...Array(3).fill(0.9)]
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...confBlock(40, 7200, confs, 30 * HOP),
      ...block(30, 6000, 0.9, 70 * HOP),
    ]
    expect(gateUnwrap2(pts).diagnostics.passes[0].accepted).toBe(0) // onset-median 0.9 → dip ложен
  })
  it('устойчивый артефакт без улик (80 кадров, conf .9) → protected, +1200 сохранён [анализ кода]', () => {
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...block(80, 7200, 0.9, 30 * HOP),
      ...block(30, 6000, 0.9, 110 * HOP),
    ]
    const r = v2(pts)
    expect(r.unwrap2.passes[0].accepted).toBe(0)
    const d = plateauOf(r.line, 50, 90) - plateauOf(r.line, 5, 25)
    expect(Math.abs(d - 1200)).toBeLessThanOrEqual(100) // артефакт НЕ вылечен — отказ, не лечение
  })
  it('k=2: ход 2400¢ с быстрым возвратом → accepted, shift −2400 [анализ кода]', () => {
    const pts = [
      ...block(10, 6000, 0.9, 0),
      ...block(3, 8400, 0.9, 0.25, 0.046),
      ...block(10, 6000, 0.9, 0.389),
    ]
    const g = gateUnwrap2(pts)
    expect(g.diagnostics.passes[0].accepted).toBe(1)
    expect(g.diagnostics.decisions[0].shiftCents).toBe(-2400)
  })
  it('разные уровни через гэп: возврат >140 мс из-за гэпа → protected [анализ кода]', () => {
    const tB0 = 30 * HOP + 0.3
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...block(40, 7200, 0.9, tB0),
      ...block(30, 6000, 0.9, tB0 + 40 * HOP + 0.3),
    ]
    expect(gateUnwrap2(pts).diagnostics.passes[0].accepted).toBe(0) // excursion включает гэп
  })
})

describe('FREEZE-контроль линии (повтор прежнего замера 16/16)', () => {
  it('9 мутаций: unwrap2.line ≡ canon med7.line [прежний замер]', () => {
    const kinds = ['vibrato', 'true_octave', 'harmonic', 'sibilant', 'breath',
      'reverb', 'octave_sustain', 'octave_leap_return', 'wide_melody'] as const
    for (const kind of kinds) {
      const pts: ReferencePoint[] = []
      for (let i = 0; i < 240; i += 1) {
        let c = 6000 + 170 * Math.sin(2 * Math.PI * 5 * i * HOP)
        if (kind === 'true_octave' && i >= 100 && i < 120) c += 1200
        if (kind === 'harmonic' && i === 100) c += 1200
        if (kind === 'sibilant' && i === 100) c += 1900
        if (kind === 'sibilant' && i === 101) c -= 1700
        if (kind === 'breath' && i >= 100 && i < 110) c = 3200 + 240 * Math.sin(i)
        if (kind === 'reverb' && i >= 100 && i < 125) c = 6000 - 12 * (i - 100)
        if (kind === 'octave_sustain' && i >= 100 && i < 180) c += 1200
        if (kind === 'octave_leap_return' && i >= 100 && i < 107) c += 1200
        if (kind === 'wide_melody' && i >= 60 && i < 100) c += 800
        if (kind === 'wide_melody' && i >= 140 && i < 180) c -= 700
        pts.push({ t: i * HOP, c, conf: 0.9 })
      }
      expect(v2(pts).line, kind).toEqual(
        filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 }).line)
    }
  })
})
=== END FILE: stress-g52-2026-11-21.test.AFTER-FIX-2.ts ===

---
Позиция Центра_52 из §4 его квитанции: «маркер обязан появляться и на unstable …, иначе видимость контракта неполна. Это единственный стоящий красный круга». Атакуй, если у тебя формальная причина иначе — ноне чинить молча.
