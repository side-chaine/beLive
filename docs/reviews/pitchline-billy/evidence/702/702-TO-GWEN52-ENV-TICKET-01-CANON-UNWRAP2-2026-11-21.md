# 702 → Гвен_52 · ENV-БИЛЕТ · СЛОТ 1/2 · КАНОН + UNWRAP2 · 2026-11-21

Порядок: materialize по маркерам, сверка SHA, только потом прогон. Второй слот — принтер + тест.

| файл | SHA256 target |
|---|---|
| `src/sandbox702/pitch/reference-line.ts` | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` |
| `src/sandbox702/pitch/unwrap2-2026-11-21.ts` | `0cd32428abcabfd38bb33b05c65761c8a8610ebef02b2a80f4c852e13ec8011e` |

Если SHA не сошёлся — стоп, запроси base64-повтор. Не подгоняй текст под хеш.

**Ответы на твои QUESTIONS:**
1. Порядок подтверждён: канон → unwrap2 → принтер → тест. Разбил на два слота, чтобы не уйти во вложение.
2. `702-FIX-1` — правка ожидания, не CORRECTION архитектуры. Вправе выпустить свою CORRECTION тем же текстом.
3. У меня vitest **4.1.6**; API стандартный (`describe/it/expect`), версионных фич нет. На 5.1.1 жду те же 15/16 и 16/16.
4. Подтверждаю: это **Гвен_52**, бустер-контур **702/52**, не GWEN5-2118 из pitch-контура 902/702. Пакеты не пересекутся.

=== FILE: src/sandbox702/pitch/reference-line.ts ===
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
=== END FILE: src/sandbox702/pitch/reference-line.ts ===

=== FILE: src/sandbox702/pitch/unwrap2-2026-11-21.ts ===
/**
 * Гвен_52 · 2026-11-21 · SCRATCH, не продукт.
 * unwrap v2: сегментный доказательный гейт + враппер над каноном med7nc@1.
 * Канон НЕ форкается: filterReferenceContour импортируется read-only,
 * стадии median/avg не переписываются (каскадный класс невозможен).
 *
 * Теорема о защите (сюит File 4 §2): conf ≡ 0.9 ⇒ conf-dip ложен всюду;
 * все устойчивые экскурсии ≥ 7 кадров = 162.54 мс > 140 мс ⇒ fast-return ложен;
 * ⇒ accepted = 0 на всех 9 мутациях ⇒ линия unwrap2 ≡ линия med7 (freeze по построению).
 *
 * Границы (CORRECTIONS К1/К3/К4/К5 пакета 52):
 *  - окно возврата — ВО ВРЕМЕНИ ≤ 140 мс включительно (+FP-страж 1e-6 мс), не в кадрах;
 *  - сегментация гейта режет ТОЛЬКО по уровню |dc| > 600¢; гэпы живут в gap-слое канона;
 *    одинаковый уровень через гэп = один сегмент (иначе фабрикация прыжка, К4);
 *  - проход 2 — ПРОВЕРКА: accepted₂ ≠ ∅ ⇒ unstable, вывод = проход 1 (К3, анти-каскад);
 *  - улики статичны: conf не сдвигается разворотом;
 *  - smart2 = canon med7 + маркерный Hampel поверх выхода (canon 'smart' НЕ вызывается:
 *    иначе v1-EMA поверх гейта = двойной разворот).
 */
import { countJumps, filterReferenceContour, REFERENCE_CANON } from './reference-line'
import type {
  ReferenceFilterResult,
  ReferenceLinePoint,
  ReferencePoint,
  ReferenceSamplePoint,
  RejectedOutlier,
} from './reference-line'

export interface Unwrap2Options {
  epsilonCents: number
  returnWindowMs: number
  dipDelta: number
  dipFloorAbs: number
  dipBaselineFrames: number
  dipOnsetFrames: number
  jumpCutCents: number
}

/** δ_rel=0.30 ∧ onset<0.45 — [ГИПОТЕЗА до калибровки 702], см. ANSWERS Q-G2. */
export const UNWRAP2_DEFAULTS: Unwrap2Options = {
  epsilonCents: 50,
  returnWindowMs: 140,
  dipDelta: 0.30,
  dipFloorAbs: 0.45,
  dipBaselineFrames: 5,
  dipOnsetFrames: 3,
  jumpCutCents: 600,
}

const FP_EPS_MS = 1e-6

export type Unwrap2Evidence = 'fast-return' | 'conf-dip' | 'none'

export interface Unwrap2Decision {
  pass: 1 | 2
  i0: number
  i1: number
  t0: number
  t1: number
  dCents: number
  k: number
  residualCents: number
  evidence: Unwrap2Evidence
  verdict: 'accepted' | 'protected'
  shiftCents: number
}

export interface Unwrap2PassStats {
  candidates: number
  accepted: number
  protected: number
}

export interface Unwrap2Marker {
  i0: number
  i1: number
  t0: number
  t1: number
  reason: string
}

export interface Unwrap2Diagnostics {
  passes: [Unwrap2PassStats, Unwrap2PassStats]
  decisions: Unwrap2Decision[]
  unstable: boolean
  markers: Unwrap2Marker[]
  rawJumpsBefore: number
}

/** Element-median канона: sorted[floor(n/2)], чётные окна — верхний центральный. */
function elementMedian(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

interface Seg { i0: number; i1: number }

/** Сегментация ГЕЙТА: только уровневые скачки. Гэпы НЕ режут (К4). */
function segmentByLevel(pts: readonly ReferencePoint[], cut: number): Seg[] {
  const segs: Seg[] = []
  let start = 0
  for (let i = 1; i < pts.length; i += 1) {
    if (Math.abs(pts[i].c - pts[i - 1].c) > cut) {
      segs.push({ i0: start, i1: i })
      start = i
    }
  }
  if (pts.length > 0) segs.push({ i0: start, i1: pts.length })
  return segs
}

function levelOf(pts: readonly ReferencePoint[], s: Seg): number {
  return elementMedian(pts.slice(s.i0, s.i1).map((p) => p.c))
}

function gatePass(
  pts: readonly ReferencePoint[],
  o: Unwrap2Options,
  pass: 1 | 2,
): Unwrap2Decision[] {
  const segs = segmentByLevel(pts, o.jumpCutCents)
  const out: Unwrap2Decision[] = []
  for (let j = 1; j < segs.length; j += 1) {
    const A = segs[j - 1]
    const B = segs[j]
    const la = levelOf(pts, A)
    const lb = levelOf(pts, B)
    const d = lb - la
    const k = Math.round(d / 1200)
    if (k === 0) continue
    const residual = Math.abs(d - 1200 * k)
    if (residual > o.epsilonCents) continue // не октавная форма — не кандидат
    // Кандидат: форма есть. Дальше — улики (необходимость ≠ достаточность, Q-G1).
    let evidence: Unwrap2Evidence = 'none'
    const C = j + 1 < segs.length ? segs[j + 1] : null
    if (C) {
      const lc = levelOf(pts, C)
      const excursionMs = (pts[C.i0].t - pts[B.i0].t) * 1000
      if (Math.abs(lc - la) <= o.epsilonCents && excursionMs <= o.returnWindowMs + FP_EPS_MS) {
        evidence = 'fast-return'
      }
    }
    if (evidence === 'none') {
      const base = elementMedian(
        pts.slice(Math.max(0, B.i0 - o.dipBaselineFrames), B.i0).map((p) => p.conf),
      )
      const onset = elementMedian(
        pts.slice(B.i0, Math.min(B.i1, B.i0 + o.dipOnsetFrames)).map((p) => p.conf),
      )
      if (base - onset >= o.dipDelta && onset < o.dipFloorAbs) evidence = 'conf-dip'
    }
    const verdict = evidence === 'none' ? 'protected' : 'accepted'
    out.push({
      pass,
      i0: B.i0,
      i1: B.i1,
      t0: pts[B.i0].t,
      t1: pts[B.i1 - 1].t,
      dCents: d,
      k,
      residualCents: residual,
      evidence,
      verdict,
      shiftCents: verdict === 'accepted' ? -1200 * k : 0,
    })
  }
  return out
}

function statsOf(decisions: readonly Unwrap2Decision[]): Unwrap2PassStats {
  return {
    candidates: decisions.length,
    accepted: decisions.filter((d) => d.verdict === 'accepted').length,
    protected: decisions.filter((d) => d.verdict === 'protected').length,
  }
}

/** Чистый гейт: копия входа, batch-проход 1, проверочный проход 2 (не применяется). */
export function gateUnwrap2(
  input: readonly ReferencePoint[],
  opts?: Partial<Unwrap2Options>,
): { points: ReferencePoint[]; diagnostics: Unwrap2Diagnostics } {
  const o: Unwrap2Options = { ...UNWRAP2_DEFAULTS, ...opts }
  const work: ReferencePoint[] = input.map((p) => ({ ...p }))
  const p1 = gatePass(work, o, 1)
  for (const d of p1) {
    if (d.verdict !== 'accepted') continue
    for (let i = d.i0; i < d.i1; i += 1) work[i].c += d.shiftCents
  }
  const p2 = gatePass(work, o, 2)
  const unstable = p2.some((d) => d.verdict === 'accepted')
  const before: ReferenceSamplePoint[] = input.map((p, i) => ({ ...p, gap: false, frame: i }))
  const markers: Unwrap2Marker[] = p1
    .filter((d) => d.verdict === 'protected')
    .map((d) => ({ i0: d.i0, i1: d.i1, t0: d.t0, t1: d.t1, reason: 'protected: octave form without evidence' }))
  return {
    points: work,
    diagnostics: {
      passes: [statsOf(p1), statsOf(p2)],
      decisions: [...p1, ...p2],
      unstable,
      markers,
      rawJumpsBefore: countJumps(before, o.jumpCutCents),
    },
  }
}

export type Unwrap2Mode = 'unwrap2' | 'smart2'

export interface Unwrap2FilterOptions {
  mode: Unwrap2Mode
  jumpCents?: number
  gapMs?: number
  markerThresholdCents?: number
  unwrap2?: Partial<Unwrap2Options>
}

export type Unwrap2FilterResult = ReferenceFilterResult & { unwrap2: Unwrap2Diagnostics }

/**
 * Враппер: гейт → canon med7 (значения) → для smart2 маркерный Hampel поверх выхода.
 * Freeze med-чисел: канон вызывается как есть; мед-режимы канона враппер не трогаем.
 * rejected[].c = ИСХОДНОЕ (до гейта) значение входа — маркер cites детектор, не правку.
 */
export function filterReferenceContourUnwrap2(
  input: readonly ReferencePoint[],
  options: Unwrap2FilterOptions,
): Unwrap2FilterResult {
  const g = gateUnwrap2(input, options.unwrap2)
  const res = filterReferenceContour(g.points, {
    mode: 'med7',
    jumpCents: options.jumpCents,
    gapMs: options.gapMs,
    markerThresholdCents: options.markerThresholdCents,
  })
  if (options.mode !== 'smart2') {
    return { ...res, unwrap2: g.diagnostics }
  }
  const threshold = Math.max(1, options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents)
  const samples = res.line.filter((p): p is ReferenceSamplePoint => !p.gap)
  const rejected: RejectedOutlier[] = []
  for (let i = 1; i < samples.length - 1; i += 1) {
    const lo = Math.max(0, i - 4)
    const hi = Math.min(samples.length, i + 5)
    const m = elementMedian(samples.slice(lo, hi).map((p) => p.c))
    if (Math.abs(samples[i].c - m) > threshold) {
      rejected.push({ t: samples[i].t, c: input[samples[i].frame].c })
    }
  }
  return {
    ...res,
    rejected,
    stats: { ...res.stats, rejected: rejected.length, markerThresholdCents: threshold },
    unwrap2: g.diagnostics,
  }
}
=== END FILE: src/sandbox702/pitch/unwrap2-2026-11-21.ts ===

