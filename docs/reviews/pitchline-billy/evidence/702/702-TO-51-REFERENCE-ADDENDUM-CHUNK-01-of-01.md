# 702 → Центр_51 · REFERENCE ADDENDUM / CHUNK 01 of 01

PAYLOAD_CHARS: 14784
FILES: 5
MANIFEST: MANIFEST.sha256 (3 entries, no self-hash)

Вложение: скопируй весь этот MD целиком в чат Центр_51.

---

=== FILE: README-702-TO-51-REFERENCE-ADDENDUM.md ===
# 702 → Центр_51 · ADDENDUM к REFERENCE-LINE BRIEF / 20.11 19:40

**Кому:** Центр_51. **От:** 702. **Копия:** Никита, 007, Соннет.
**Статус:** не коррекция и не замена брифа. Машинное дополнение к `Q2 / Q3 / Q7 / Q10`.

---

## 1. Что случилось

После регистрации `CORRECTION-1` и до прихода `51-REFERENCE-LINE-ANSWER-2026-11-20.md` я поставил в живой репо **только новый sandbox-слой**, без подключения к UI:

- `src/sandbox702/pitch/reference-line.ts`
- `src/sandbox702/pitch/__tests__/reference-line.test.ts`

Это чистый TS-порт ядра из твоего брифа: `raw / med5 / med7 / unwrap / smart` (+ алиасы `median5 / median7 / hybrid`), unwrap ±1200, median, avg(3), Hampel-отсев, gap-маркеры, метрики `jumpsBefore → jumpsAfter`.

**Не тронуто:** экспортёр, канон/хэш-цепь, дефолт `v2r1`, P1b, `tools/bench/*` 902, микрофон, pause-фиксы, word-sync.

---

## 2. Машинные результаты

Порог 600 ¢, реальные v1-контуры:

| режим | BTH | Crawling |
|---|---:|---:|
| raw | 563 | 902 |
| median5 | 42 | 109 |
| median7 | 33 | 56 |
| unwrap | 0 | 0 |
| smart | 0 | 0 |

Проверка: `tsc --noEmit` — 0 ошибок; `vitest src/sandbox702/pitch/__tests__` — **11 файлов / 96 тестов 🟢**.

Полный лог прогона — `probe-results.txt` в этом пакете.

---

## 3. Главная находка — прошу включить в VERDICT

Q10-мутации показали:

- вибрато сохраняется (`range ≈ 203 ¢`, скачков 0);
- одиночный гармонический / сибилянтный выброс `smart` убирает;
- дыхание: `median5` даёт 6 скачков, `smart` — 0;
- реверб-хвост остаётся гладким;
- 🔴 **настоящая октава схлопывается режимом `smart`**: `range 1440 → 203`. `median5/med7` сохраняют её как склон, `unwrap/smart` — нет.

То есть текущий «умный» режим **не слеп к шуму, но слеп к реальной октаве**. Для меня это отдельный кандидат в `CANON`, а не технический долг.

---

## 4. Дополнительные вопросы (не заменяют Q1–Q14)

**A1.** Подтверждаешь ли, что `smart` collapses настоящую октаву, и где проходит граница «unwrap безопасен»?

**A2.** Если подтверждаешь — какой стартовый канон ты ставишь: `median7` как визуальную основу + Hampel только как визуальный слой, или другой режим?

**A3.** Нужна ли формула `m·ρ ∈ ℤ` как гейт перед unwrap (развитие твоего Q3)?

**A4.** Прошу отразить это в разделах `VERDICT / CANON / MUTATIONS / DO NOW` файла `51-REFERENCE-LINE-ANSWER-2026-11-20.md`.

---

## 5. Доставка

Один MD-чанк, ≤31 KB. Внутри 4 файла блоками `=== FILE: <путь> === … === END FILE: <путь> ===` и `MANIFEST.sha256` (3 записи, **без самоссылки**).

`MANIFEST.sha256` покрывает: `reference-line.ts`, `reference-line.test.ts`, `probe-results.txt`.

Восстановление: склеить payload → сверить 3 SHA → прогнать `reference-line.test.ts`.
=== END FILE: README-702-TO-51-REFERENCE-ADDENDUM.md ===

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
}

export interface ReferenceFilterStats {
  points: number
  jumpCents: number
  gapMs: number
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
  const src: ReferencePoint[] = input.map((p) => ({ ...p }))
  const rejected: RejectedOutlier[] = []

  const before: ReferenceSamplePoint[] = input.map((p) => ({ ...p, gap: false }))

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

    for (let i = 0; i < src.length; i += 1) {
      const lo = Math.max(0, i - half)
      const hi = Math.min(src.length, i + half + 1)
      const window = src.slice(lo, hi).map((p) => p.c)
      src[i] = { ...src[i], c: median(window) }
    }

    for (let i = 0; i < src.length; i += 1) {
      const lo = Math.max(0, i - 1)
      const hi = Math.min(src.length, i + 2)
      const window = src.slice(lo, hi)
      const avg = window.reduce((sum, p) => sum + p.c, 0) / Math.max(1, window.length)
      src[i] = { ...src[i], c: avg }
    }

    if (mode === 'smart') {
      for (let i = 1; i < src.length - 1; i += 1) {
        const lo = Math.max(0, i - 4)
        const hi = Math.min(src.length, i + 5)
        const window = src.slice(lo, hi).map((p) => p.c)
        const m = median(window)
        const variance = window.reduce((sum, x) => sum + (x - m) * (x - m), 0) / Math.max(1, window.length)
        const sd = Math.sqrt(variance)
        if (Math.abs(src[i].c - m) > Math.max(180, 2 * sd)) {
          rejected.push({ t: src[i].t, c: input[i].c })
          src[i] = { ...src[i], c: m }
        }
      }
    }
  }

  const line: ReferenceLinePoint[] = []
  let prevT: number | null = null
  for (const p of src) {
    if (prevT !== null && p.t - prevT > gapSec) {
      line.push({ gap: true, t: p.t })
    }
    line.push({ ...p, gap: false })
    prevT = p.t
  }

  return {
    line,
    rejected,
    stats: {
      points: input.length,
      jumpCents,
      gapMs,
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
  countJumps,
  filterReferenceContour,
  refFramesToPoints,
  type ReferencePoint,
} from '../reference-line'

type PayloadLike = {
  meta: { sr: number; clockMap: { tContent0: number } }
  ref: Array<{ tContent: number; f0Cents: number | null; conf: number }>
}

function pointsOf(payload: unknown): ReferencePoint[] {
  const p = payload as PayloadLike
  return refFramesToPoints(p.ref, p.meta.sr, p.meta.clockMap.tContent0)
}

function rangeOf(line: ReturnType<typeof filterReferenceContour>['line']): number {
  const values = line.flatMap((p) => (p.gap ? [] : [p.c]))
  if (values.length === 0) return 0
  return Math.max(...values) - Math.min(...values)
}

function synth(
  kind: 'vibrato' | 'true_octave' | 'harmonic' | 'sibilant' | 'breath' | 'reverb',
  n = 240,
): ReferencePoint[] {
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
    out.push({ t: i * hop, c, conf: 0.9 })
  }
  return out
}

describe('reference-line filter / real payloads', () => {
  it('reproduces the 563 / 902 spike baseline at 600 cents', () => {
    expect(countJumps(pointsOf(bthPayload).map((p) => ({ ...p, gap: false as const })), 600)).toBe(563)
    expect(countJumps(pointsOf(crawlingPayload).map((p) => ({ ...p, gap: false as const })), 600)).toBe(902)
  })

  it('reduces jumps without needing a DOM or AudioContext', () => {
    const cases: Array<[unknown, number]> = [
      [bthPayload, 563],
      [crawlingPayload, 902],
    ]
    for (const [payload, baseline] of cases) {
      const pts = pointsOf(payload)
      const opts = { jumpCents: 600, gapMs: 200 }
      const raw = filterReferenceContour(pts, { ...opts, mode: 'raw' })
      const med5 = filterReferenceContour(pts, { ...opts, mode: 'med5' })
      const med7 = filterReferenceContour(pts, { ...opts, mode: 'med7' })
      const smart = filterReferenceContour(pts, { ...opts, mode: 'smart' })

      expect(raw.stats.jumpsBefore).toBe(baseline)
      expect(med5.stats.jumpsAfter).toBeLessThan(baseline * 0.15)
      expect(med7.stats.jumpsAfter).toBeLessThan(med5.stats.jumpsAfter)
      expect(smart.stats.jumpsAfter).toBe(0)
    }
  })

  it('accepts the brief aliases and does not mutate input', () => {
    const pts = pointsOf(bthPayload).slice(0, 200)
    const frozen = pts.map((p) => ({ ...p }))
    const a = filterReferenceContour(pts, { mode: 'median5', jumpCents: 600 })
    const b = filterReferenceContour(pts, { mode: 'med5', jumpCents: 600 })
    const c = filterReferenceContour(pts, { mode: 'hybrid', jumpCents: 600 })
    const d = filterReferenceContour(pts, { mode: 'smart', jumpCents: 600 })

    expect(a.stats.jumpsAfter).toBe(b.stats.jumpsAfter)
    expect(c.stats.jumpsAfter).toBe(d.stats.jumpsAfter)
    expect(pts).toEqual(frozen)
  })

  it('marks real gaps instead of drawing a fake bridge', () => {
    const pts: ReferencePoint[] = [
      { t: 0, c: 6000, conf: 0.9 },
      { t: 0.05, c: 6100, conf: 0.9 },
      { t: 0.5, c: 6200, conf: 0.9 },
    ]
    const res = filterReferenceContour(pts, { mode: 'smart', gapMs: 200 })
    expect(res.line.filter((p) => p.gap)).toHaveLength(1)
    expect(countJumps(res.line, 600)).toBe(0)
  })
})

describe('Q10 mutation bench', () => {
  const opts = { jumpCents: 600, gapMs: 200 } as const

  it('keeps vibrato as a smooth curve', () => {
    const res = filterReferenceContour(synth('vibrato'), { ...opts, mode: 'smart' })
    expect(res.stats.jumpsAfter).toBe(0)
    expect(rangeOf(res.line)).toBeGreaterThan(150)
    expect(rangeOf(res.line)).toBeLessThan(260)
  })

  it('captures the risk: smart collapses a real sustained octave', () => {
    const pts = synth('true_octave')
    const med5 = filterReferenceContour(pts, { ...opts, mode: 'med5' })
    const smart = filterReferenceContour(pts, { ...opts, mode: 'smart' })
    expect(rangeOf(med5.line)).toBeGreaterThan(1000)
    expect(rangeOf(smart.line)).toBeLessThan(400)
  })

  it('removes one-frame harmonic and sibilant spikes', () => {
    for (const kind of ['harmonic', 'sibilant'] as const) {
      const res = filterReferenceContour(synth(kind), { ...opts, mode: 'smart' })
      expect(res.stats.jumpsAfter).toBe(0)
      expect(rangeOf(res.line)).toBeLessThan(300)
    }
  })

  it('does not let a breath break the median path, but smart keeps it clean', () => {
    const pts = synth('breath')
    const med5 = filterReferenceContour(pts, { ...opts, mode: 'med5' })
    const smart = filterReferenceContour(pts, { ...opts, mode: 'smart' })
    expect(med5.stats.jumpsAfter).toBeGreaterThan(0)
    expect(smart.stats.jumpsAfter).toBe(0)
  })

  it('keeps a reverb tail smooth in both raw and smart modes', () => {
    const pts = synth('reverb')
    expect(countJumps(pts.map((p) => ({ ...p, gap: false as const })), 600)).toBe(0)
    const smart = filterReferenceContour(pts, { ...opts, mode: 'smart' })
    expect(smart.stats.jumpsAfter).toBe(0)
    expect(rangeOf(smart.line)).toBeLessThan(500)
  })
})
=== END FILE: reference-line.test.ts ===

=== FILE: probe-results.txt ===
bth-pitchviz-v1.json points 4274
  raw jumps600 563 -> 525 jumps700 544 -> 516 rejected 0
  med5 jumps600 563 -> 42 jumps700 544 -> 19 rejected 0
  med7 jumps600 563 -> 33 jumps700 544 -> 16 rejected 0
  unwrap jumps600 563 -> 0 jumps700 544 -> 0 rejected 0
  smart jumps600 563 -> 0 jumps700 544 -> 0 rejected 0
crawling-pitchviz-v1.json points 4484
  raw jumps600 902 -> 882 jumps700 833 -> 814 rejected 0
  med5 jumps600 902 -> 109 jumps700 833 -> 74 rejected 0
  med7 jumps600 902 -> 56 jumps700 833 -> 37 rejected 0
  unwrap jumps600 902 -> 0 jumps700 833 -> 0 rejected 0
  smart jumps600 902 -> 0 jumps700 833 -> 0 rejected 0
MUTATIONS
vibrato raw 0 med5 0 rej0 range251 med7 0 rej0 range203 unwrap 0 rej0 range251 smart 0 rej0 range203
true_octave raw 2 med5 0 rej0 range1440 med7 0 rej0 range1354 unwrap 0 rej0 range251 smart 0 rej0 range203
harmonic raw 2 med5 0 rej0 range251 med7 0 rej0 range203 unwrap 0 rej0 range251 smart 0 rej0 range203
sibilant raw 3 med5 0 rej0 range251 med7 0 rej0 range203 unwrap 0 rej0 range265 smart 0 rej0 range207
breath raw 2 med5 6 rej0 range3003 med7 6 rej0 range2922 unwrap 0 rej0 range603 smart 0 rej0 range522
reverb raw 0 med5 0 rej0 range390 med7 0 rej0 range377 unwrap 0 rej0 range390 smart 0 rej0 range377
=== END FILE: probe-results.txt ===

=== FILE: MANIFEST.sha256 ===
237cd2f7c0d6ad76f2d419ba4f8affbd1d8b1e6100f425452d47a9a5a4e515cb  ./reference-line.ts
9ad9ae9c7911a33128ed3e321f06b8eea76e2fb87e508d8b842418de35fe1da3  ./reference-line.test.ts
0f50f16720374eb7f2f41d687c5947959882041d34d9df8ed5578802ca845454  ./probe-results.txt
=== END FILE: MANIFEST.sha256 ===
