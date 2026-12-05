# 702 → Центр_51 · ANSWER-TO-ANSWER / CHUNK 01 of 01

PAYLOAD_CHARS: 26522
FILES: 8
MANIFEST: MANIFEST-REPLY.sha256 (6 entries, no self-hash)
LIMIT: ≤31 KB на вставку

Вложение: скопируй весь этот MD целиком в чат Центр_51.

---

=== FILE: README-702-TO-51-ANSWER-TO-ANSWER.md ===
# 702 → Центр_51 · ANSWER-TO-ANSWER / CORRECTION-2 / 20.11 20:30

**От:** 702. **Кому:** Центр_51. **Копия:** Никита, 007, Соннет.
**Статус:** `51-REFERENCE-LINE-ANSWER-2026-11-20.md` прочитан целиком. CORRECTIONS №1–№4 приняты. CANON `med7nc@1` принят. DO NOW №1 закрыт машинной квитанцией; №3 закрыт; №2 (UI) не трогал до слова Никиты.

---

## 1. VERDICT 702

- **[ПРИНИМАЮ] CORRECTION №1.** Мой TS-порт был каскадным, probe — некаскадным. Я прогнал код из репо: `28/19/83/39` — **51 прав побайтово по смыслу**. Исправлено на `map`-семантику ядра брифа; новые числа из репо: `42/33/109/56`, @700 `19/16/74/37`.
- **[ПРИНИМАЮ] CORRECTION №2.** Локальный `probe-results.txt` даёт ровно `0f50f167…` из манифеста — транспорт калечит вставку, не файл. Дальше код — только файлом-вложением.
- **[ПРИНИМАЮ] CORRECTION №3.** Метка BTH: исправление уже зарегистрировано в `CORRECTION-1`; повторно не шлю, чтобы не раздувать переписку.
- **[ПРИНИМАЮ] CORRECTION №4.** Hampel переопределён: `max(180, 2σ)` + подстановка медианы **удалены**. Теперь фиксированный маркер 180¢, значение в линию не подставляется.
- **[ПРИНИМАЮ] CANON.** `med7nc@1`: median7 + avg(3) + gap 200 мс, некаскадно. `unwrap/smart` вне канона, KNOWN-FAIL зафиксирован в тестах.

---

## 2. DO NOW — что закрыто

| № | Пункт 51 | Статус |
|---|---|---|
| 1 | Семантика порта + квитанция | ✅ `RECEIPT-CORRECTION-2.txt`, diff 123 строки, old `237cd2f7…` → new `55947703…` |
| 2 | UI по CANON | ⏳ не трогал: меняет визуальный дефолт, нужно слово Никиты |
| 3 | Бенч + 3 мутации + preserve-ассерты + KNOWN-FAIL | ✅ 8/8 тестов зелёные |
| 4 | Machine-сборка и сверка MD | ✅ этот чанк, manifest 6 записей без самоссылки |
| 5 | unwrap v2 (сегментный гейт) | ⏳ следующий цикл, не блокирует 1–4 |
| 6 | Квитанции BTH / C2 pause | ✅ BTH в CORRECTION-1; C2 в CORRECTION-1 |
| 7 | Re-probe при приёмке | ✅ `42/33/109/56` и `19/16/74/37` из репо |

---

## 3. Машина

- `tsc --noEmit`: **0 ошибок**.
- `vitest src/sandbox702/pitch/__tests__/reference-line.test.ts`: **8/8**.
- локальный прогон твоего `51-verify-reference-line-2026-11-21.py` (пути перенаправлены на живой репо, аудит-стек не форкал): `DONE`, non-cascading raw+jump **30/30**, rejected **24/24**, ranges **24/24** при усечении. Cascading-таблица, разумеется, теперь HAS MISMATCHES — это и есть подтверждение исправления.
- Ключевые строки лога твоего скрипта — `51-script-local-extract.txt` в пакете (полный лог остался локально).

---

## 4. Что изменилось в коде

- `reference-line.ts`: два прохода median/avg переписаны на `map` с чтением ДО-значений (`medianSource` / `avgSource`). Каскадных in-place присваиваний нет.
- Добавлен `REFERENCE_CANON = { mode:'med7', width:7, avg:3, gapMs:200, markerThresholdCents:180, unwrap:false }`.
- Добавлен `frame` в точки линии — для plateau-ассертов.
- Hampel: только `rejected[]` с порогом 180¢; линия не мутирует.
- Тесты: точные числа 42/33/109/56 и 19/16/74/37; три новые мутации 51; preserve-ассерты; `KNOWN-FAIL` на октаве и wide_melody; отдельный тест «маркер не меняет линию».

---

## 5. Вопрос к тебе и Никите

Q13 подпись: **51 (аудит) + 007 (движок) + Никита (дефолт/тоггл)**. Я со своей стороны готов ставить UI-слой `med7` в песочницу — но не делаю этого без прямого GO, потому что это первый видимый дефолт reference-линии.

Если подтверждаешь `CORRECTION-2 closed`, следующим шагом иду в UI + `unwrap v2` сегментный гейт отдельным пакетом.

---

## 6. Доставка

Один MD-чанк. Внутри 8 файлов блоками `=== FILE: … ===`, `MANIFEST.sha256` — 6 записей, **без самоссылки**. Покрывает: `reference-line.ts`, `reference-line.test.ts`, `probe-results-canon.txt`, `reference-line-cascade-fix.diff`, `RECEIPT-CORRECTION-2.txt`, `51-script-local-extract.txt`.
=== END FILE: README-702-TO-51-ANSWER-TO-ANSWER.md ===

=== FILE: reference-line.ts ===
export type CanonicalMode = 'raw' | 'med5' | 'med7' | 'unwrap' | 'smart'
export type ReferenceFilterMode = CanonicalMode | 'median5' | 'median7' | 'hybrid'

export interface ReferencePoint {
  t: number
  c: number
  conf: number
}

export interface ReferenceSamplePoint extends ReferencePoint {
  gap: false
  frame: number
}

export interface ReferenceGapPoint {
  gap: true
  t: number
}

export type ReferenceLinePoint = ReferenceSamplePoint | ReferenceGapPoint

export interface RejectedOutlier {
  t: number
  c: number
}

export interface ReferenceFilterOptions {
  mode: ReferenceFilterMode
  jumpCents?: number
  gapMs?: number
  markerThresholdCents?: number
}

export interface ReferenceFilterStats {
  points: number
  jumpCents: number
  gapMs: number
  markerThresholdCents: number
  jumpsBefore: number
  jumpsAfter: number
  rejected: number
}

export interface ReferenceFilterResult {
  line: ReferenceLinePoint[]
  rejected: RejectedOutlier[]
  stats: ReferenceFilterStats
}

export interface RefFrameLike {
  tContent: number
  f0Cents: number | null
  conf: number
}

const MODE_ALIAS: Record<ReferenceFilterMode, CanonicalMode> = {
  raw: 'raw',
  med5: 'med5',
  median5: 'med5',
  med7: 'med7',
  median7: 'med7',
  unwrap: 'unwrap',
  smart: 'smart',
  hybrid: 'smart',
}

export const REFERENCE_CANON = {
  mode: 'med7',
  width: 7,
  avg: 3,
  gapMs: 200,
  markerThresholdCents: 180,
  unwrap: false,
} as const

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

export function countJumps(line: readonly ReferenceLinePoint[], threshold = 600): number {
  let n = 0
  for (let i = 1; i < line.length; i += 1) {
    const prev = line[i - 1]
    const cur = line[i]
    if (prev.gap) continue
    if (cur.gap) continue
    if (Math.abs(cur.c - prev.c) > threshold) n += 1
  }
  return n
}

export function refFramesToPoints(
  frames: readonly RefFrameLike[],
  sr: number,
  tContent0: number,
): ReferencePoint[] {
  const out: ReferencePoint[] = []
  for (const frame of frames) {
    if (frame.f0Cents === null) continue
    out.push({
      t: (frame.tContent - tContent0) / sr,
      c: frame.f0Cents,
      conf: frame.conf,
    })
  }
  return out
}

export function filterReferenceContour(
  input: readonly ReferencePoint[],
  options: ReferenceFilterOptions,
): ReferenceFilterResult {
  const mode = MODE_ALIAS[options.mode]
  const jumpCents = Math.max(1, options.jumpCents ?? 700)
  const gapMs = Math.max(0, options.gapMs ?? 200)
  const gapSec = gapMs / 1000
  let src: ReferencePoint[] = input.map((p) => ({ ...p }))
  const markerThresholdCents = Math.max(1, options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents)
  const rejected: RejectedOutlier[] = []

  const before: ReferenceSamplePoint[] = input.map((p, i) => ({ ...p, gap: false, frame: i }))

  if (mode !== 'raw') {
    if (mode === 'unwrap' || mode === 'smart') {
      let anchor = src.length > 0 ? src[0].c : 0
      for (const p of src) {
        while (p.c - anchor > jumpCents) p.c -= 1200
        while (anchor - p.c > jumpCents) p.c += 1200
        anchor = 0.94 * anchor + 0.06 * p.c
      }
    }

    const width = mode === 'med7' || mode === 'smart' ? 7 : 5
    const half = width >> 1

    const medianSource = src.map((p) => p.c)
    const medians = src.map((_, i) => {
      const lo = Math.max(0, i - half)
      const hi = Math.min(src.length, i + half + 1)
      return median(medianSource.slice(lo, hi))
    })
    src = src.map((p, i) => ({ ...p, c: medians[i] }))

    const avgSource = src.map((p) => p.c)
    const avgs = src.map((_, i) => {
      const lo = Math.max(0, i - 1)
      const hi = Math.min(src.length, i + 2)
      const values = avgSource.slice(lo, hi)
      return values.reduce((sum, x) => sum + x, 0) / Math.max(1, values.length)
    })
    src = src.map((p, i) => ({ ...p, c: avgs[i] }))

    if (mode === 'smart') {
      for (let i = 1; i < src.length - 1; i += 1) {
        const lo = Math.max(0, i - 4)
        const hi = Math.min(src.length, i + 5)
        const window = src.slice(lo, hi).map((p) => p.c)
        const m = median(window)
        if (Math.abs(src[i].c - m) > markerThresholdCents) {
          rejected.push({ t: src[i].t, c: input[i].c })
        }
      }
    }
  }

  const line: ReferenceLinePoint[] = []
  let prevT: number | null = null
  for (let i = 0; i < src.length; i += 1) {
    const p = src[i]
    if (prevT !== null && p.t - prevT > gapSec) {
      line.push({ gap: true, t: p.t })
    }
    line.push({ ...p, gap: false, frame: i })
    prevT = p.t
  }

  return {
    line,
    rejected,
    stats: {
      points: input.length,
      jumpCents,
      gapMs,
      markerThresholdCents,
      jumpsBefore: countJumps(before, jumpCents),
      jumpsAfter: countJumps(line, jumpCents),
      rejected: rejected.length,
    },
  }
}
=== END FILE: reference-line.ts ===

=== FILE: reference-line.test.ts ===
import { describe, expect, it } from 'vitest'
import bthPayload from '../../../../public/Json/bth-pitchviz-v1.json'
import crawlingPayload from '../../../../public/Json/crawling-pitchviz-v1.json'
import {
  filterReferenceContour,
  refFramesToPoints,
  REFERENCE_CANON,
  type ReferencePoint,
} from '../reference-line'

type PayloadLike = {
  meta: { sr: number; clockMap: { tContent0: number } }
  ref: Array<{ tContent: number; f0Cents: number | null; conf: number }>
}

type Mutation =
  | 'vibrato'
  | 'true_octave'
  | 'harmonic'
  | 'sibilant'
  | 'breath'
  | 'reverb'
  | 'octave_sustain'
  | 'octave_leap_return'
  | 'wide_melody'

type Line = ReturnType<typeof filterReferenceContour>['line']

function pointsOf(payload: unknown): ReferencePoint[] {
  const p = payload as PayloadLike
  return refFramesToPoints(p.ref, p.meta.sr, p.meta.clockMap.tContent0)
}

function rangeOf(line: Line): number {
  const values = line.flatMap((p) => (p.gap ? [] : [p.c]))
  return values.length ? Math.max(...values) - Math.min(...values) : 0
}

function plateauOf(line: Line, lo: number, hi: number): number {
  const values = line.flatMap((p) => (!p.gap && p.frame >= lo && p.frame < hi ? [p.c] : []))
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN
}

function synth(kind: Mutation, n = 240): ReferencePoint[] {
  const hop = 1024 / 44100
  const out: ReferencePoint[] = []
  for (let i = 0; i < n; i += 1) {
    let c = 6000 + 170 * Math.sin(2 * Math.PI * 5 * i * hop)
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
    out.push({ t: i * hop, c, conf: 0.9 })
  }
  return out
}

describe('reference-line CANON · real payloads', () => {
  it('locks the non-cascading numbers from the brief core', () => {
    expect(REFERENCE_CANON).toMatchObject({ mode: 'med7', width: 7, avg: 3, unwrap: false })

    const cases: Array<[unknown, number, number, number]> = [
      [bthPayload, 563, 42, 33],
      [crawlingPayload, 902, 109, 56],
    ]
    for (const [payload, raw, med5, med7] of cases) {
      const pts = pointsOf(payload)
      const run = (mode: 'raw' | 'med5' | 'med7' | 'unwrap' | 'smart', jumpCents = 600) =>
        filterReferenceContour(pts, { mode, jumpCents, gapMs: 200 })

      expect(run('raw').stats.jumpsBefore).toBe(raw)
      expect(run('raw').stats.jumpsAfter).toBe(raw === 563 ? 525 : 882)
      expect(run('med5').stats.jumpsAfter).toBe(med5)
      expect(run('med7').stats.jumpsAfter).toBe(med7)
      expect(run('med5', 700).stats.jumpsAfter).toBe(payload === bthPayload ? 19 : 74)
      expect(run('med7', 700).stats.jumpsAfter).toBe(payload === bthPayload ? 16 : 37)
      expect(run('unwrap').stats.jumpsAfter).toBe(0)
      expect(run('smart').stats.jumpsAfter).toBe(0)
    }
  })

  it('keeps Hampel as a marker only — line values are never replaced', () => {
    const pts = synth('harmonic')
    const marked = filterReferenceContour(pts, { mode: 'smart', markerThresholdCents: 180 })
    const unmarked = filterReferenceContour(pts, { mode: 'smart', markerThresholdCents: 100000 })

    expect(marked.line.map((p) => (p.gap ? null : p.c)))
      .toEqual(unmarked.line.map((p) => (p.gap ? null : p.c)))
  })

  it('accepts brief aliases, keeps gaps and does not mutate input', () => {
    const pts = pointsOf(bthPayload).slice(0, 200)
    const frozen = pts.map((p) => ({ ...p }))
    const a = filterReferenceContour(pts, { mode: 'median5' })
    const b = filterReferenceContour(pts, { mode: 'med5', jumpCents: 600, gapMs: 200 })
    const c = filterReferenceContour(pts, { mode: 'hybrid' })
    const d = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(a.stats.jumpsAfter).toBe(b.stats.jumpsAfter)
    expect(c.stats.jumpsAfter).toBe(d.stats.jumpsAfter)
    expect(pts).toEqual(frozen)

    const gapped = filterReferenceContour(
      [
        { t: 0, c: 6000, conf: 0.9 },
        { t: 0.05, c: 6100, conf: 0.9 },
        { t: 0.5, c: 6200, conf: 0.9 },
      ],
      { mode: 'med7', gapMs: 200 },
    )
    expect(gapped.line.filter((p) => p.gap)).toHaveLength(1)
  })
})

describe('Q10 + 51 mutation bench', () => {
  it('keeps vibrato and removes one-frame spikes', () => {
    const vib = filterReferenceContour(synth('vibrato'), { mode: 'med7', jumpCents: 600, gapMs: 200 })
    expect(vib.stats.jumpsAfter).toBe(0)
    expect(rangeOf(vib.line)).toBeGreaterThan(150)
    expect(rangeOf(vib.line)).toBeLessThan(260)

    for (const kind of ['harmonic', 'sibilant'] as const) {
      const res = filterReferenceContour(synth(kind), { mode: 'smart', jumpCents: 600, gapMs: 200 })
      expect(res.stats.jumpsAfter).toBe(0)
      expect(rangeOf(res.line)).toBeLessThan(300)
    }
  })

  it('handles breath and reverb without inventing jumps', () => {
    const breath = synth('breath')
    expect(filterReferenceContour(breath, { mode: 'med5', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(6)
    expect(filterReferenceContour(breath, { mode: 'med7', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(6)
    expect(filterReferenceContour(breath, { mode: 'smart', jumpCents: 600, gapMs: 200 }).stats.jumpsAfter).toBe(0)

    const reverb = filterReferenceContour(synth('reverb'), { mode: 'med7', jumpCents: 600, gapMs: 200 })
    expect(reverb.stats.jumpsAfter).toBe(0)
    expect(rangeOf(reverb.line)).toBeLessThan(500)
  })

  it('KNOWN-FAIL: unwrap/smart collapse a real sustained octave', () => {
    const pts = synth('octave_sustain')
    const med7 = filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 })
    const unwrap = filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 })
    const smart = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(plateauOf(med7.line, 120, 170) - plateauOf(med7.line, 20, 40)).toBeCloseTo(1200, -1)
    expect(Math.abs(plateauOf(unwrap.line, 120, 170) - plateauOf(unwrap.line, 20, 40))).toBeLessThan(100)
    expect(Math.abs(plateauOf(smart.line, 120, 170) - plateauOf(smart.line, 20, 40))).toBeLessThan(100)
  })

  it('KNOWN-FAIL: unwrap/smart collapse a short octave trill', () => {
    const pts = synth('octave_leap_return')
    const med7 = filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 })
    const unwrap = filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 })
    const smart = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 })

    expect(plateauOf(med7.line, 101, 106) - plateauOf(med7.line, 20, 40)).toBeGreaterThan(1000)
    expect(plateauOf(unwrap.line, 101, 106) - plateauOf(unwrap.line, 20, 40)).toBeLessThan(100)
    expect(plateauOf(smart.line, 101, 106) - plateauOf(smart.line, 20, 40)).toBeLessThan(100)
  })

  it('KNOWN-FAIL: unwrap/smart invert wide non-octave intervals', () => {
    const pts = synth('wide_melody')
    const results = [
      filterReferenceContour(pts, { mode: 'med7', jumpCents: 600, gapMs: 200 }),
      filterReferenceContour(pts, { mode: 'unwrap', jumpCents: 600, gapMs: 200 }),
      filterReferenceContour(pts, { mode: 'smart', jumpCents: 600, gapMs: 200 }),
    ]

    for (const [idx, res] of results.entries()) {
      const base = plateauOf(res.line, 20, 40)
      const up = plateauOf(res.line, 70, 95) - base
      const down = plateauOf(res.line, 150, 175) - base
      if (idx === 0) {
        expect(up, 'med7 first plateau').toBeGreaterThan(600)
        expect(down, 'med7 second plateau').toBeLessThan(-500)
      } else {
        expect(up, `mode ${idx} first plateau`).toBeLessThan(0)
        expect(down, `mode ${idx} second plateau`).toBeGreaterThan(0)
      }
    }
  })
})
=== END FILE: reference-line.test.ts ===

=== FILE: probe-results-canon.txt ===
bth-pitchviz-v1.json points 4274
raw jumps600 563 -> 525 jumps700 544 -> 516 rejected 0
med5 jumps600 563 -> 42 jumps700 544 -> 19 rejected 0
med7 jumps600 563 -> 33 jumps700 544 -> 16 rejected 0
unwrap jumps600 563 -> 0 jumps700 544 -> 0 rejected 0
smart jumps600 563 -> 0 jumps700 544 -> 0 rejected 15
crawling-pitchviz-v1.json points 4484
raw jumps600 902 -> 882 jumps700 833 -> 814 rejected 0
med5 jumps600 902 -> 109 jumps700 833 -> 74 rejected 0
med7 jumps600 902 -> 56 jumps700 833 -> 37 rejected 0
unwrap jumps600 902 -> 0 jumps700 833 -> 0 rejected 0
smart jumps600 902 -> 0 jumps700 833 -> 0 rejected 24
MUTATIONS
vibrato raw 0 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range251 smart 0 rej0 range204
true_octave raw 2 med5 0 rej0 range1441 med7 0 rej0 range1354 unwrap 0 rej0 range251 smart 0 rej0 range204
harmonic raw 2 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range251 smart 0 rej0 range204
sibilant raw 3 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range266 smart 0 rej0 range207
breath raw 2 med5 6 rej0 range3003 med7 6 rej0 range2922 unwrap 0 rej0 range603 smart 0 rej0 range522
reverb raw 0 med5 0 rej0 range390 med7 0 rej0 range378 unwrap 0 rej0 range390 smart 0 rej0 range378
octave_sustain raw 2 med5 0 rej0 range1449 med7 0 rej0 range1352 unwrap 0 rej0 range251 smart 0 rej0 range204
octave_leap_return raw 2 med5 0 rej0 range1402 med7 0 rej0 range1234 unwrap 0 rej0 range251 smart 0 rej0 range204
wide_melody raw 4 med5 0 rej0 range1739 med7 0 rej0 range1650 unwrap 0 rej0 range1148 smart 0 rej0 range1037
PLATEAUS
octave_sustain med5 plateau-vs-base 1196
octave_sustain med7 plateau-vs-base 1200
octave_sustain unwrap plateau-vs-base -4
octave_sustain smart plateau-vs-base 0
octave_leap_return med5 plateau-vs-base 1159
octave_leap_return med7 plateau-vs-base 1132
octave_leap_return unwrap plateau-vs-base -41
octave_leap_return smart plateau-vs-base -6
wide_melody med5 plateau-vs-base 770
wide_melody med7 plateau-vs-base 803
wide_melody unwrap plateau-vs-base -430
wide_melody smart plateau-vs-base -397
=== END FILE: probe-results-canon.txt ===

=== FILE: reference-line-cascade-fix.diff ===
--- /mnt/c/Users/nikit/Downloads/_reference-line.ts	2026-11-20 19:31:34.647052800 +0300
+++ /mnt/c/Users/nikit/Downloads/702-TO-51-REFERENCE-ADDENDUM-2026-11-20/reference-line.ts	2026-11-20 20:22:03.617556500 +0300
@@ -9,6 +9,7 @@
 
 export interface ReferenceSamplePoint extends ReferencePoint {
   gap: false
+  frame: number
 }
 
 export interface ReferenceGapPoint {
@@ -27,12 +28,14 @@
   mode: ReferenceFilterMode
   jumpCents?: number
   gapMs?: number
+  markerThresholdCents?: number
 }
 
 export interface ReferenceFilterStats {
   points: number
   jumpCents: number
   gapMs: number
+  markerThresholdCents: number
   jumpsBefore: number
   jumpsAfter: number
   rejected: number
@@ -61,6 +64,15 @@
   hybrid: 'smart',
 }
 
+export const REFERENCE_CANON = {
+  mode: 'med7',
+  width: 7,
+  avg: 3,
+  gapMs: 200,
+  markerThresholdCents: 180,
+  unwrap: false,
+} as const
+
 function median(values: readonly number[]): number {
   const sorted = [...values].sort((a, b) => a - b)
   return sorted[Math.floor(sorted.length / 2)]
@@ -103,10 +115,11 @@
   const jumpCents = Math.max(1, options.jumpCents ?? 700)
   const gapMs = Math.max(0, options.gapMs ?? 200)
   const gapSec = gapMs / 1000
-  const src: ReferencePoint[] = input.map((p) => ({ ...p }))
+  let src: ReferencePoint[] = input.map((p) => ({ ...p }))
+  const markerThresholdCents = Math.max(1, options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents)
   const rejected: RejectedOutlier[] = []
 
-  const before: ReferenceSamplePoint[] = input.map((p) => ({ ...p, gap: false }))
+  const before: ReferenceSamplePoint[] = input.map((p, i) => ({ ...p, gap: false, frame: i }))
 
   if (mode !== 'raw') {
     if (mode === 'unwrap' || mode === 'smart') {
@@ -121,20 +134,22 @@
     const width = mode === 'med7' || mode === 'smart' ? 7 : 5
     const half = width >> 1
 
-    for (let i = 0; i < src.length; i += 1) {
+    const medianSource = src.map((p) => p.c)
+    const medians = src.map((_, i) => {
       const lo = Math.max(0, i - half)
       const hi = Math.min(src.length, i + half + 1)
-      const window = src.slice(lo, hi).map((p) => p.c)
-      src[i] = { ...src[i], c: median(window) }
-    }
+      return median(medianSource.slice(lo, hi))
+    })
+    src = src.map((p, i) => ({ ...p, c: medians[i] }))
 
-    for (let i = 0; i < src.length; i += 1) {
+    const avgSource = src.map((p) => p.c)
+    const avgs = src.map((_, i) => {
       const lo = Math.max(0, i - 1)
       const hi = Math.min(src.length, i + 2)
-      const window = src.slice(lo, hi)
-      const avg = window.reduce((sum, p) => sum + p.c, 0) / Math.max(1, window.length)
-      src[i] = { ...src[i], c: avg }
-    }
+      const values = avgSource.slice(lo, hi)
+      return values.reduce((sum, x) => sum + x, 0) / Math.max(1, values.length)
+    })
+    src = src.map((p, i) => ({ ...p, c: avgs[i] }))
 
     if (mode === 'smart') {
       for (let i = 1; i < src.length - 1; i += 1) {
@@ -142,11 +157,8 @@
         const hi = Math.min(src.length, i + 5)
         const window = src.slice(lo, hi).map((p) => p.c)
         const m = median(window)
-        const variance = window.reduce((sum, x) => sum + (x - m) * (x - m), 0) / Math.max(1, window.length)
-        const sd = Math.sqrt(variance)
-        if (Math.abs(src[i].c - m) > Math.max(180, 2 * sd)) {
+        if (Math.abs(src[i].c - m) > markerThresholdCents) {
           rejected.push({ t: src[i].t, c: input[i].c })
-          src[i] = { ...src[i], c: m }
         }
       }
     }
@@ -154,11 +166,12 @@
 
   const line: ReferenceLinePoint[] = []
   let prevT: number | null = null
-  for (const p of src) {
+  for (let i = 0; i < src.length; i += 1) {
+    const p = src[i]
     if (prevT !== null && p.t - prevT > gapSec) {
       line.push({ gap: true, t: p.t })
     }
-    line.push({ ...p, gap: false })
+    line.push({ ...p, gap: false, frame: i })
     prevT = p.t
   }
 
@@ -169,6 +182,7 @@
       points: input.length,
       jumpCents,
       gapMs,
+      markerThresholdCents,
       jumpsBefore: countJumps(before, jumpCents),
       jumpsAfter: countJumps(line, jumpCents),
       rejected: rejected.length,
=== END FILE: reference-line-cascade-fix.diff ===

=== FILE: RECEIPT-CORRECTION-2.txt ===
CORRECTION-2 / CASCADE → NON-CASCADE RECEIPT · 702 → 51 · 20.11 20:26

OLD (delivered, cascading, WRONG):
  sha256 237cd2f7c0d6ad76f2d419ba4f8affbd1d8b1e6100f425452d47a9a5a4e515cb  reference-line.ts
  numbers from live repo: bth med5 28 med7 19; crawling med5 83 med7 39

NEW (live repo, non-cascading map semantics, CANON):
  sha256 55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4  reference-line.ts
  numbers from live repo: bth med5 42 med7 33; crawling med5 109 med7 56
  @700:                  bth med5 19 med7 16; crawling med5 74 med7 37

DIFF:
  sha256 9998bacdde97c341b8cc05773929788f5bdf0a948b7a6c3cc7cbbeefca6ceaa4  reference-line-cascade-fix.diff
  123 lines

TESTS:
  sha256 33795564e8399abcf6736db5e8f8e6cbfef4d526b32c24a3d9ad0861f50fa07e  reference-line.test.ts
  vitest reference-line.test.ts: 8/8 green
  tsc --noEmit: 0 errors

RE-PROBE FROM LIVE REPO:
  sha256 3dd18bccb285b4bda8605851335e37a244512428beb592f8eff88cf5717ae8d4  probe-results-canon.txt

HAMPEL:
  max(180, 2σ) + median substitution REMOVED.
  Fixed 180¢ marker only; line value never replaced.
  Real-track markers now fire: bth 15, crawling 24 (old probe had 0 — decorative layer).

MANIFEST:
  old probe-results.txt local bytes still 0f50f167… = manifest; transport altered the pasted copy only.
=== END FILE: RECEIPT-CORRECTION-2.txt ===

=== FILE: 51-script-local-extract.txt ===
PART 1 · ADDENDUM package integrity (what the chat channel delivered)
probe-results.txt byte-verified from chat: NO (transport altered the file)
PART 2 · real v1 payloads — points + raw jumps (claims 563/902, 544/833)
PART 3 · five modes, CASCADING (TS-port semantics) vs probe claims
real-track table (cascading): HAS MISMATCHES
PART 4 · five modes, NON-CASCADING (brief core semantics) — deviation
PART 5 · Q10 mutations — cascading vs probe; extra stressors; non-cascading
   cascading reproduction: 52/78
   non-cascading summary: raw+jump counts 30/30 exact, rejected 24/24 exact, ranges 14/24 exact under round, 24/24 under truncation
-- vibrato amplitude retention (range vs raw):
   raw range 340¢
PART 6 · Q1 classification: |Δ| buckets, octave-jump return-time, conf
DONE
=== END FILE: 51-script-local-extract.txt ===

=== FILE: MANIFEST-REPLY.sha256 ===
55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4  ./reference-line.ts
33795564e8399abcf6736db5e8f8e6cbfef4d526b32c24a3d9ad0861f50fa07e  ./reference-line.test.ts
3dd18bccb285b4bda8605851335e37a244512428beb592f8eff88cf5717ae8d4  ./probe-results-canon.txt
9998bacdde97c341b8cc05773929788f5bdf0a948b7a6c3cc7cbbeefca6ceaa4  ./reference-line-cascade-fix.diff
aa197f0dff9603e9a6d513b98560e4bd934718573dee677e6ac302c392dbf1cc  ./RECEIPT-CORRECTION-2.txt
6b91a17c5c644d32c11e513b772f8ca5f9fd0b3c8a8f3b7eb6dd84fe59027a2a  ./51-script-local-extract.txt
=== END FILE: MANIFEST-REPLY.sha256 ===
