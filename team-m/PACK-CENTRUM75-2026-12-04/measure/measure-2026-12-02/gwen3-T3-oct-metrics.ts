// T3 · остаток октав по спаренным нотам C1 + гейт приёмки. Без DOM, без состояния.
// Знаменатель — paired (one-to-one аллокация C1), не refTotal и не кадры.

export const OCT1_MIN = 11
export const OCT1_MAX = 13
/** ±1 полутон вокруг 24 — та же конструкция, что 11…13 вокруг 12. Замера ±24 в пакете нет. */
export const OCT2_MIN = 23
export const OCT2_MAX = 25

export interface OctPair { refMidi: number; ourMidi: number }

export interface OctMetric {
  paired: number
  exact: number
  oct1Up: number
  oct1Down: number
  oct2Up: number
  oct2Down: number
  oct1: number
  oct2: number
  octResidual: number
  /** null при paired === 0 — не ноль. */
  octResidualShare: number | null
  /** Контроль арифметики, НЕ приёмка: тождество выполняется алгебраически. */
  identityHolds: boolean
}

export function octMetric(pairs: readonly OctPair[]): OctMetric {
  let exact = 0, o1u = 0, o1d = 0, o2u = 0, o2d = 0, other = 0
  for (const p of pairs) {
    if (!Number.isFinite(p.refMidi) || !Number.isFinite(p.ourMidi)) { other++; continue }
    const d = Math.round(p.ourMidi - p.refMidi)
    const a = Math.abs(d)
    if (a <= 1) exact++
    else if (a >= OCT1_MIN && a <= OCT1_MAX) { if (d > 0) o1u++; else o1d++ }
    else if (a >= OCT2_MIN && a <= OCT2_MAX) { if (d > 0) o2u++; else o2d++ }
    else other++
  }
  const oct1 = o1u + o1d
  const oct2 = o2u + o2d
  const paired = pairs.length
  return {
    paired, exact, oct1Up: o1u, oct1Down: o1d, oct2Up: o2u, oct2Down: o2d,
    oct1, oct2, octResidual: oct1 + oct2,
    octResidualShare: paired > 0 ? (oct1 + oct2) / paired : null,
    identityHolds: exact + oct1 + oct2 + other === paired,
  }
}

export interface StemRun {
  stemId: string
  refTotal: number
  ourTotal: number
  paired: number
  matchedBefore: number
  matchedAfter: number
  octBefore: OctMetric
  octAfter: OctMetric
  foldsBefore: number
  foldsAfter: number
  fixed: number
  broken: number
  /** кадров, получивших подъём повторно; обязано быть 0. */
  doubleLift: number
}

export interface OctGuard {
  pass: boolean
  fails: string[]
  fixed: number
  broken: number
  ratio: number | null
  foldsDeltaMax: number | null
}

export const FOLDS_MAX = 0.10               // планка документа 01 §4
export const RATIO_MIN = 9867 / 1654        // 5.965538… нижний край плато (θ=0.02), не 6.0
export const STEMS_EXPECTED = 9

/** Гейт по КАЖДОМУ стему: агрегат прячет просадку одного трека. */
export function octGuard(
  runs: readonly StemRun[],
  opts: { foldsMax?: number; ratioMin?: number; stems?: number } = {},
): OctGuard {
  const foldsMax = opts.foldsMax ?? FOLDS_MAX
  const ratioMin = opts.ratioMin ?? RATIO_MIN
  const stems = opts.stems ?? STEMS_EXPECTED
  const fails: string[] = []
  if (runs.length !== stems) fails.push(`corpus:${runs.length}/${stems}`)
  let fixed = 0, broken = 0, foldsDeltaMax: number | null = null
  for (const r of runs) {
    if (r.matchedAfter < r.matchedBefore) fails.push(`matched-down:${r.stemId}`)
    if (r.octAfter.octResidual > r.octBefore.octResidual) fails.push(`octResidual-up:${r.stemId}`)
    if (r.octAfter.oct2 > r.octBefore.oct2) fails.push(`oct2-up:${r.stemId}`)
    if (r.doubleLift !== 0) fails.push(`double-lift:${r.stemId}:${r.doubleLift}`)
    if (r.paired > Math.min(r.refTotal, r.ourTotal)) fails.push(`paired-bound:${r.stemId}`)
    const fd = r.foldsBefore > 0 ? (r.foldsAfter - r.foldsBefore) / r.foldsBefore : 0
    foldsDeltaMax = foldsDeltaMax === null ? fd : Math.max(foldsDeltaMax, fd)
    if (fd > foldsMax) fails.push(`folds:${r.stemId}:${fd.toFixed(6)}`)
    fixed += r.fixed
    broken += r.broken
  }
  const ratio = broken > 0 ? fixed / broken : null
  if (fixed <= broken) fails.push('fixed<=broken')
  if (ratio !== null && ratio < ratioMin) fails.push(`ratio:${ratio.toFixed(6)}<${ratioMin.toFixed(6)}`)
  return { pass: fails.length === 0, fails, fixed, broken, ratio, foldsDeltaMax }
}
