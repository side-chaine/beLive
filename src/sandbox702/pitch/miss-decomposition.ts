/**
 * 702 · 01.12 · разложение бакета «мимо» (Gwen_iss_2, раунд 6).
 *
 * Зачем. «836 мимо» выглядит как ошибка детектора, но C1 — one-to-one аллокация,
 * поэтому часть бакета задана арифметикой, а не сигналом:
 *
 *     paired ≤ min(refTotal, ourTotal)   ⇒   miss ≥ max(0, refTotal − ourTotal)
 *
 * На Crawling 409 эталонных нот против 282 наших блобов: минимум 127 «мимо»
 * не снимет никакой DSP. Смотреть в детектор до разделения — искать не там.
 *
 * Что делает модуль. Добавляет РЯДОМ с каноном (не меняя его) колонку `covered`
 * в смысле many-to-one и раскладывает `miss` на пять структурных бакетов:
 *
 *     covered   = #{ ref : ∃ наша нота с overlap ≥ need(ref) }
 *     uncovered = refTotal − covered          ← единственный бакет «звук не найден»
 *     consumed  = covered − paired            ← нашли, но ноту забрал другой ref
 *     miss      = uncovered + consumed        (тождество, см. ниже)
 *
 * ⚠️ Тождество `miss = uncovered + consumed` выполняется АЛГЕБРАИЧЕСКИ при любом
 * входе — это не проверка, а следствие определений. Реальная проверка одна:
 * `covered ≥ paired`. Её и надо гонять как гейт; тождество печатать как контроль
 * арифметики, не как приёмку.
 *
 * ⚠️ `covered` — many-to-one, поэтому одна длинная нота может «накрыть» десяток
 * коротких ref, и `uncovered` станет оптимистичным. Поэтому рядом публикуется
 * `coverPitchMatchShare`: доля covering-пар с |Δmidi| ≤ 1. Если она низкая,
 * перекрытие есть, а высоты нет, и колонка врёт.
 *
 * Ни одного нового порога: разделение идёт по `need(ref)` (канон C1) и по наличию
 * кадра с высотой (структура). `rmsMax`/`depthMin` публикуются для деления
 * `no-pitch` на VAD и апериодичность — существующими константами движка.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface Span { t0: number; t1: number; midi: number }
export interface FrameLike { timeSec: number; midi: number | null; rms?: number; depth?: number }

/** Канон C1, дословно: 25 % длины, но не больше 30 мс, пол 20 мс. */
export const c1Need = (lenSec: number): number => Math.min(0.25 * Math.max(0.02, lenSec), 0.03)

const overlapOf = (a: { t0: number; t1: number }, b: { t0: number; t1: number }): number =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

export type MissKind =
  | 'consumed'
  | 'short-overlap'
  | 'dropped-by-segmentation'
  | 'no-pitch'
  | 'silent'

export interface MissRow {
  refIndex: number
  refMidi: number
  refLenSec: number
  kind: MissKind
  need: number
  maxOverlap: number
  bestOurIndex: number
  framesInWindow: number
  voicedFrames: number
  voicedShare: number
  rmsMax: number | null
  depthMin: number | null
}

export interface MissReport {
  refTotal: number
  ourTotal: number
  paired: number
  miss: number
  covered: number
  uncovered: number
  consumed: number
  /** max(0, refTotal − ourTotal): нижняя граница miss, которую DSP не снимает. */
  forcedFloor: number
  buckets: Record<MissKind, number>
  rows: MissRow[]
  /** доля covering-пар с |Δmidi| ≤ 1 — защита от «накрыл, а высоты нет» */
  coverPitchMatchShare: number
  coverFracP10: number | null
  coverFracMed: number | null
  /** covered ≥ paired — единственная содержательная проверка структуры */
  structureHolds: boolean
}

export function decomposeMiss(
  refs: readonly Span[],
  ours: readonly Span[],
  frames: readonly FrameLike[] = [],
): MissReport {
  // Аллокация канона C1: все допустимые пары по убыванию перекрытия, one-to-one.
  const cand: Array<{ ri: number; oi: number; ov: number }> = []
  for (let ri = 0; ri < refs.length; ri++) {
    const need = c1Need(refs[ri].t1 - refs[ri].t0)
    for (let oi = 0; oi < ours.length; oi++) {
      const ov = overlapOf(refs[ri], ours[oi])
      if (ov >= need) {cand.push({ ri, oi, ov })}
    }
  }
  cand.sort((a, b) => b.ov - a.ov || a.ri - b.ri || a.oi - b.oi)
  const usedR = new Set<number>()
  const usedO = new Set<number>()
  for (const c of cand) {
    if (usedR.has(c.ri) || usedO.has(c.oi)) {continue}
    usedR.add(c.ri)
    usedO.add(c.oi)
  }

  const buckets: Record<MissKind, number> = {
    consumed: 0, 'short-overlap': 0, 'dropped-by-segmentation': 0, 'no-pitch': 0, silent: 0,
  }
  const rows: MissRow[] = []
  const coverFracs: number[] = []
  let covered = 0
  let coverPairs = 0
  let coverPitchOk = 0

  for (let ri = 0; ri < refs.length; ri++) {
    const R = refs[ri]
    const len = Math.max(1e-9, R.t1 - R.t0)
    const need = c1Need(R.t1 - R.t0)
    let maxOv = 0
    let bestOi = -1
    for (let oi = 0; oi < ours.length; oi++) {
      const ov = overlapOf(R, ours[oi])
      if (ov >= need) {
        coverFracs.push(ov / len)
        coverPairs++
        if (Math.abs(ours[oi].midi - R.midi) <= 1) {coverPitchOk++}
      }
      if (ov > maxOv) {maxOv = ov; bestOi = oi}
    }
    const isCovered = maxOv >= need
    if (isCovered) {covered++}
    if (usedR.has(ri)) {continue}

    let nFrames = 0
    let nVoiced = 0
    let rmsMax: number | null = null
    let depthMin: number | null = null
    for (const f of frames) {
      if (f.timeSec < R.t0 || f.timeSec >= R.t1) {continue}
      nFrames++
      if (f.midi !== null) {nVoiced++}
      if (typeof f.rms === 'number') {rmsMax = rmsMax === null ? f.rms : Math.max(rmsMax, f.rms)}
      if (typeof f.depth === 'number') {depthMin = depthMin === null ? f.depth : Math.min(depthMin, f.depth)}
    }

    let kind: MissKind
    if (isCovered) {kind = 'consumed'}
    else if (maxOv > 0) {kind = 'short-overlap'}
    else if (nFrames === 0) {kind = 'silent'}
    else if (nVoiced > 0) {kind = 'dropped-by-segmentation'}
    else {kind = 'no-pitch'}
    buckets[kind]++

    rows.push({
      refIndex: ri, refMidi: R.midi, refLenSec: len, kind,
      need, maxOverlap: maxOv, bestOurIndex: bestOi,
      framesInWindow: nFrames, voicedFrames: nVoiced,
      voicedShare: nFrames > 0 ? nVoiced / nFrames : 0,
      rmsMax, depthMin,
    })
  }

  const paired = usedR.size
  const miss = refs.length - paired
  const uncovered = refs.length - covered
  const s = coverFracs.slice().sort((a, b) => a - b)
  const q = (p: number): number | null =>
    (s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))] : null)

  return {
    refTotal: refs.length,
    ourTotal: ours.length,
    paired,
    miss,
    covered,
    uncovered,
    consumed: covered - paired,
    forcedFloor: Math.max(0, refs.length - ours.length),
    buckets,
    rows,
    coverPitchMatchShare: coverPairs > 0 ? coverPitchOk / coverPairs : 1,
    coverFracP10: q(0.1),
    coverFracMed: q(0.5),
    structureHolds: covered >= paired,
  }
}
