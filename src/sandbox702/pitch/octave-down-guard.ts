/**
 * 702 · 25.12 · симметричный предохранитель «октава/двенадцатая ВВЕРХ».
 *
 * Диагноз на BTH (Breaking the Habit, вокальный стем): в Бридже 142–148 с
 * детектор устойчиво сидит на 2-й гармонике (A5 ~ 8140 ц вместо A4 ~ 6950 ц),
 * реже — на 3-й (A5 ~ 8140 ц вместо D4 ~ 6200 ц). Причина в сигнале: основной
 * тон H1 ослаблен, H2 доминирует; CMND-провал на τ/2 (период H2) не хуже, чем
 * на τ (истинный период), и правило «первый провал в допуске» выбирает H2.
 * `preferHarmonicOctave` в detectFrameMidi это не ловит: E(1.5·f) считается
 * точно по частоте и промахивается мимо слегка расстроенного пика H3.
 *
 * Здесь — независимое спектральное доказательство на Ханн-окне:
 *   если выбранная частота f на самом деле является k-й гармоникой нижней ноты
 *   g = f/k, то в сигнале есть гармоники g, НЕ входящие в ряд f:
 *     k=2 (октава):   g=0.5f (H1), 3g=1.5f (H3), 5g=2.5f (H5)
 *     k=3 (двенадцатая): g=f/3, 2g=2f/3, 4g=4f/3, 5g=5f/3
 *   У истинного высокого тона (настоящая A5) этих частот НЕТ — они лежат
 *   между его гармониками (проверено на Crawling: 1055 кадров настоящих
 *   высоких нот не зажигают правило).
 *
 * Два условия вместе (иначе шумовые пики над очень низким полом дают ложные
 * срабатывания на нормальных нотах):
 *   1) prominence пика над локальным полом (Гёрцель на ±70/±95 ц) >= порога;
 *   2) энергия пика относительно доминирующей гармоники кадра (max(E(f),E(2f)))
 *      >= порога — гармоника нижней ноты должна быть реально слышна, а не -60 дБ.
 *
 * Пороги выведены на BTH (реальные кадры) и проверены на Crawling (настоящие
 * высокие ноты). Модуль НИКУДА не подключён: по протоколу правка F1-пути
 * (upcoming-notes / f1-source) требует отдельного OWNER GO. Чистая функция,
 * вход не мутирует, DOM/состояния нет.
 */
import { goertzel, hannCopy } from "./octave-evidence"

export interface OctaveDownRow {
  timeSec: number
  midi: number | null
  midiF?: number
}

export interface OctaveDownResult<T extends OctaveDownRow> {
  rows: T[]
  /** сколько кадров опущено (k=2 + k=3) */
  folded: number
  foldedK2: number
  foldedK3: number
}

export interface OctaveDownOptions {
  /** prominence пика H3 (1.5f) над локальным полом для k=2 */
  k2Prom?: number
  /** минимальная энергия пика H3 относительно max(E(f), E(2f)) для k=2 */
  k2Rel?: number
  /** prominence пика H4 (4f/3) для k=3 */
  k3Prom4?: number
  /** prominence пика H5 (5f/3) для k=3 (второй свидетель той же нижней ноты) */
  k3Prom5?: number
  /** минимальная энергия пика H4 относительно max(E(f), E(2f)) для k=3 */
  k3Rel4?: number
}

export const OCTAVE_DOWN_DEFAULTS = {
  k2Prom: 8,
  k2Rel: 0.0005,
  k3Prom4: 20,
  k3Prom5: 10,
  k3Rel4: 0.005,
} as const

/** Полуширина поиска пика вокруг ожидаемой гармоники, центы (плюс-минус ~50 ц). */
export const PEAK_TOL_CENTS = 50.4
/** Шаг сканирования внутри окна поиска, центы. */
export const PEAK_STEP_CENTS = 4.2
const FLOOR_OFFSETS_CENTS = [-95, -70, 70, 95] as const
const CENTS = (c: number): number => Math.pow(2, c / 1200)
const F0_MIN = 60
const F0_MAX = 1200

function peakPower(win: Float32Array, sampleRate: number, hz: number): number {
  let best = 0
  const steps = Math.round(PEAK_TOL_CENTS / PEAK_STEP_CENTS)
  for (let k = -steps; k <= steps; k += 1) {
    const p = goertzel(win, sampleRate, hz * CENTS(k * PEAK_STEP_CENTS))
    if (p > best) { best = p }
  }
  return best
}

function prominence(win: Float32Array, sampleRate: number, hz: number): { pk: number; prom: number } {
  const pk = peakPower(win, sampleRate, hz)
  const fl = FLOOR_OFFSETS_CENTS.map((c) => goertzel(win, sampleRate, hz * CENTS(c))).sort((a, b) => a - b)
  const floor = ((fl[1] as number) + (fl[2] as number)) / 2
  return { pk, prom: pk / Math.max(floor, 1e-12) }
}

export interface HarmonicLockEvidence {
  /** 0 — не трогаем; 2 — опустить на октаву; 3 — опустить на двенадцатую */
  fold: 0 | 2 | 3
  pr15: number
  r15: number
  pr43: number
  r43: number
  pr53: number
}

/** Решение по одному кадру: выбранная частота f — гармоника более низкой ноты? */
export function detectHarmonicLock(
  frame: Float32Array,
  sampleRate: number,
  f: number,
  opts: OctaveDownOptions = {},
): HarmonicLockEvidence {
  const cfg = { ...OCTAVE_DOWN_DEFAULTS, ...opts }
  const empty: HarmonicLockEvidence = { fold: 0, pr15: 0, r15: 0, pr43: 0, r43: 0, pr53: 0 }
  if (!(f >= F0_MIN) || f > F0_MAX || frame.length < 256 || !(sampleRate > 0)) { return empty }
  const win = hannCopy(frame)
  const e1 = peakPower(win, sampleRate, f)
  const e2 = peakPower(win, sampleRate, 2 * f)
  const mx = Math.max(e1, e2, 1e-12)
  const h15 = prominence(win, sampleRate, 1.5 * f)
  const h43 = prominence(win, sampleRate, (4 * f) / 3)
  const h53 = prominence(win, sampleRate, (5 * f) / 3)
  const r15 = h15.pk / mx
  const r43 = h43.pk / mx
  const k2 = h15.prom >= cfg.k2Prom && r15 >= cfg.k2Rel
  const k3 = h43.prom >= cfg.k3Prom4 && h53.prom >= cfg.k3Prom5 && r43 >= cfg.k3Rel4
  const score2 = k2 ? r15 * Math.min(h15.prom, 100) : 0
  const score3 = k3 ? r43 * Math.min(h43.prom, 100) : 0
  const fold: 0 | 2 | 3 = k3 && (!k2 || score3 > score2) ? 3 : k2 ? 2 : 0
  return { fold, pr15: h15.prom, r15, pr43: h43.prom, r43, pr53: h53.prom }
}

/**
 * Пост-слой кадров: опускает высоту кадров, где выбранная частота — H2/H3
 * нижней ноты. Ставить ДО stabilizeFrames (как subharmonicLift/evidencePass).
 */
export function applyOctaveDownGuard<T extends OctaveDownRow>(
  rows: readonly T[],
  pcm: Float32Array,
  sampleRate: number,
  frameSize = 2048,
  opts: OctaveDownOptions = {},
): OctaveDownResult<T> {
  const out: T[] = []
  let folded = 0
  let foldedK2 = 0
  let foldedK3 = 0
  for (const row of rows) {
    const midiF = row.midiF
    if (row.midi === null || row.midi === undefined || typeof midiF !== "number") {
      out.push({ ...row })
      continue
    }
    const off = Math.max(0, Math.min(pcm.length - frameSize, Math.round(row.timeSec * sampleRate - frameSize / 2)))
    const frame = pcm.subarray(off, off + frameSize)
    if (frame.length < frameSize) { out.push({ ...row }); continue }
    const f = 440 * Math.pow(2, (midiF - 69) / 12)
    const ev = detectHarmonicLock(frame, sampleRate, f, opts)
    if (ev.fold === 0) { out.push({ ...row }); continue }
    const shift = ev.fold === 3 ? Math.log2(3) * 12 : 12
    const nf = midiF - shift
    out.push({ ...row, midiF: nf, midi: Math.round(nf) } as T)
    folded += 1
    if (ev.fold === 3) { foldedK3 += 1 } else { foldedK2 += 1 }
  }
  return { rows: out, folded, foldedK2, foldedK3 }
}
