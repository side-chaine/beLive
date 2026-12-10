/**
 * 702 · 01.12 · популяции прогонов одной высоты (Gwen_iss_2, раунд 10).
 *
 * Две правки против раунда 9, обе из измерения:
 *  (1) rms считается на окне hopSize, а не frameSize. Окно детектора 2048 = 42.67 мс
 *      ослабляет провал 20 мс до 0.729; окно hop 1024 = 21.33 мс — до 0.250.
 *      Кадр 2048 нужен CMND; для rms он не нужен и вреден.
 *  (2) `q90C == 0` — не вырождение, а ИДЕАЛЬНОЕ разделение (≥90 % прогонов popC
 *      имеют полностью тихий кадр). Старая проверка его отбрасывала.
 *
 * Стратификация обязательна: min/median падает с длиной прогона даже без провалов
 * (замер: +0.026…+0.043 от n=10 к n=30), а popC по построению длиннее popP.
 * depthMax = минимум по валидным стратам; если ни одной — null, правило не включаем.
 *
 * Ни одной новой константы: rmsWindow = hopSize, страты по minLenSec.
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface Span { t0: number; t1: number; midi: number }
export interface RFrame { timeSec: number; midi: number | null }

export const c1Need = (lenSec: number): number => Math.min(0.25 * Math.max(0.02, lenSec), 0.03)

const overlapOf = (a: Span, b: Span): number =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

/** RMS на окне winSamples; вне диапазона NaN, а не ноль. */
export function rmsShort(pcm: Float32Array, off: number, winSamples: number): number {
  if (off < 0 || winSamples <= 0 || off + winSamples > pcm.length) {return NaN}
  let s = 0
  for (let i = off; i < off + winSamples; i++) {s += pcm[i] * pcm[i]}
  return Math.sqrt(s / winSamples)
}

const q = (xs: readonly number[], p: number): number => {
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}

export interface DipDerivation {
  depthMax: number
  q90C: number
  q10P: number
  gap: number
  nP: number
  nC: number
  perfect: boolean
}

/** Порог ВЫВОДИТСЯ или отказывает. q90C == 0 — лучший случай, не вырождение. */
export function deriveDipDepth(popP: readonly number[], popC: readonly number[]): DipDerivation | null {
  if (popP.length < 30 || popC.length < 30) {return null}
  const P = popP.filter(Number.isFinite)
  const C = popC.filter(Number.isFinite)
  if (P.length < 30 || C.length < 30) {return null}
  const q90C = q(C, 0.9)
  const q10P = q(P, 0.1)
  if (!(q90C < q10P) || !(q10P > 0)) {return null}
  const perfect = q90C === 0
  return {
    depthMax: perfect ? q10P / 2 : Math.sqrt(q90C * q10P),
    q90C,
    q10P,
    gap: perfect ? Infinity : q10P / q90C,
    nP: P.length,
    nC: C.length,
    perfect,
  }
}

export interface RunRow {
  ourIndex: number
  nFrames: number
  m: number
  medianRms: number
  refsCovered: number
  paired: boolean
  lowSnr: boolean
  stratum: string
}

const stratumOf = (n: number): string =>
  (n < 15 ? '10-14' : n < 20 ? '15-19' : n < 30 ? '20-29' : '30+')

export interface PopulationOptions {
  hopSamples?: number
  frameSize?: number
  sampleRate?: number
  /** прогоны с median(rms) ниже snrFactor·minRms исключаются из обеих популяций */
  snrFactor?: number
  minRms?: number
}

export interface PopulationResult {
  rows: RunRow[]
  popP: number[]
  popC: number[]
  byStratum: Record<string, DipDerivation | null>
  depthMax: number | null
  droppedLowSnr: number
  droppedShort: number
  stratumCounts: Record<string, { p: number; c: number }>
}

/**
 * Проход по прогонам одной высоты. popP — нота спарена ровно с одним ref;
 * popC — нота накрывает ≥2 ref. Страты по длине, n < 30 не участвуют в выводе.
 */
export function runPopulations(
  refs: readonly Span[],
  ours: readonly Span[],
  frames: readonly RFrame[],
  pcm: Float32Array,
  pairedOur: ReadonlySet<number>,
  opts: PopulationOptions = {},
): PopulationResult {
  const hop = opts.hopSamples ?? 1024
  const frameSize = opts.frameSize ?? 2048
  const sr = opts.sampleRate ?? 48000
  const minRms = opts.minRms ?? 0.012
  const snr = (opts.snrFactor ?? 2) * minRms
  const rows: RunRow[] = []
  let droppedLowSnr = 0
  let droppedShort = 0

  for (let oi = 0; oi < ours.length; oi++) {
    const O = ours[oi]
    const idx: number[] = []
    for (let k = 0; k < frames.length; k++) {
      const f = frames[k]
      if (f.midi !== null && f.timeSec >= O.t0 && f.timeSec <= O.t1) {idx.push(k)}
    }
    if (idx.length < 10) {droppedShort++; continue}
    const vals: number[] = []
    for (const k of idx) {
      const off = Math.round(frames[k].timeSec * sr - frameSize / 2)
      const v = rmsShort(pcm, off, hop)
      if (Number.isFinite(v)) {vals.push(v)}
    }
    if (vals.length < 10) {droppedShort++; continue}
    const med = q(vals, 0.5)
    let refsCovered = 0
    for (const R of refs) {if (overlapOf(R, O) >= c1Need(R.t1 - R.t0)) {refsCovered++}}
    const lowSnr = !(med > snr)
    rows.push({
      ourIndex: oi,
      nFrames: vals.length,
      m: med > 0 ? Math.min(...vals) / med : NaN,
      medianRms: med,
      refsCovered,
      paired: pairedOur.has(oi),
      lowSnr,
      stratum: stratumOf(vals.length),
    })
    if (lowSnr) {droppedLowSnr++}
  }

  const usable = rows.filter((r) => !r.lowSnr && Number.isFinite(r.m))
  const popP = usable.filter((r) => r.paired && r.refsCovered === 1).map((r) => r.m)
  const popC = usable.filter((r) => r.refsCovered >= 2).map((r) => r.m)
  const byStratum: Record<string, DipDerivation | null> = {}
  const stratumCounts: Record<string, { p: number; c: number }> = {}
  for (const s of ['10-14', '15-19', '20-29', '30+']) {
    const P = usable.filter((r) => r.stratum === s && r.paired && r.refsCovered === 1).map((r) => r.m)
    const C = usable.filter((r) => r.stratum === s && r.refsCovered >= 2).map((r) => r.m)
    stratumCounts[s] = { p: P.length, c: C.length }
    byStratum[s] = deriveDipDepth(P, C)
  }
  const valid = Object.values(byStratum).filter((d): d is DipDerivation => d !== null)
  return {
    rows, popP, popC, byStratum, stratumCounts,
    depthMax: valid.length ? Math.min(...valid.map((d) => d.depthMax)) : null,
    droppedLowSnr,
    droppedShort,
  }
}
