/**
 * 702 · 01.12 · гейт спуска по кривизне спектра (гипотеза Gwen_iss_2, раунд 3, Q1).
 *
 * Задача, которую модуль решает: отличить «основной тон физически съеден»
 * (скрим: спуск обязателен) от «основной тон есть, но слаб» (живое пение: спуск
 * в 75 % случаев уводит от эталона). Два предыдущих признака это не смогли:
 *   residue  — делит E(f0) на уровень ДРУГОЙ частоты, поэтому зависит от громкости
 *              голоса (4.4 % на придыхании против 2.8 % на скриме — пересекаются);
 *   odd(g)   — делит на медиану шести проб, отстоящих на ±1.25…2.25 БИНА; на низком
 *              регистре гармоники стоят в 4 бинах, пробы попадают внутрь лепестков
 *              соседей, пол задирается у обоих классов (замер: 33.43 против 16.54).
 *
 * Здесь знаменатель — среднее двух точек на расстоянии Δ = max(0.15·h, 2.5 бина),
 * то есть расстояние задаётся в ДОЛЯХ h, а не в бинах. Локально линейный фон
 * (юбки утечки, широкополосный шум) такая вторая разность вычитает тождественно,
 * и остаётся форма спектра в точке: у реальной гармоники локальный максимум,
 * у фона — ничего.
 *
 * Механизм структурный, а не статистический:
 *   пик выбран ВЕРНО   → 1.5·f0 лежит между гармониками, пробы ±Δ попадают
 *                        на соседние гармоники → знаменатель большой → curv < 1;
 *   пик на октаву ВЫШЕ → 1.5·f0 это реальная 3-я гармоника истины, пробы
 *                        попадают в промежутки → curv ≫ 1.
 *
 * Контракт окна (урок раунда 2, где я поймался на двойном Ханне):
 * функции с суффиксом `Hann` ждут ОКОННУЮ копию и окна не накладывают;
 * функции без суффикса принимают СЫРОЙ кадр и окно накладывают сами.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет,
 * по умолчанию ничего не включает — потребитель только `detectFrameMidi` за флагом.
 */
import { goertzel, hannCopy } from './octave-evidence'

/** Расстояние проб в долях h — музыкальная величина, не зависит от бина. */
export const CURV_DELTA_FRAC = 0.15
/** Пол расстояния в бинах: чтобы выйти из главного лепестка Ханна. */
export const CURV_DELTA_BINS = 2.5
/** Минимальное расстояние, при котором пробы вообще осмысленны. */
export const CURV_PROBE_MIN_BINS = 1.5
/** Нижний кандидат обязан стоять не ниже 4 бинов от DC — иначе проба упирается в юбку. */
export const CURV_MIN_BINS = 4.0

/**
 * СПРАВОЧНЫЙ порог Гвен с её моделей (зазор 56.8×). Рабочий выводится на наших
 * кадрах: 408 «верный спуск» против 1222 «ложный». В прод идёт только выведенный.
 */
export const KAPPA_REF = 6.33

/**
 * Вторая разность по УЖЕ оконной копии: E(h) против среднего двух соседей.
 * `null` — воздержание (пробы не разместить в полосе), а не «ноль».
 */
export function curvatureHann(win: Float32Array, sampleRate: number, hz: number): number | null {
  if (!(sampleRate > 0) || win.length < 256 || !(hz > 0)) {return null;}
  const bin = sampleRate / win.length
  let d = Math.max(CURV_DELTA_FRAC * hz, CURV_DELTA_BINS * bin)
  // Сжимаем расстояние, если левая проба ушла бы ниже двух бинов.
  if (hz - d < 2 * bin) {d = hz - 2 * bin;}
  if (d < CURV_PROBE_MIN_BINS * bin) {return null;}
  const side = (goertzel(win, sampleRate, hz - d) + goertzel(win, sampleRate, hz + d)) / 2
  return goertzel(win, sampleRate, hz) / Math.max(side, 1e-12)
}

/** Вторая разность по СЫРОМУ кадру: окно накладывается здесь, ровно один раз. */
export function curvature(frame: Float32Array, sampleRate: number, hz: number): number | null {
  return curvatureHann(hannCopy(frame), sampleRate, hz)
}

export interface DescentEvidence {
  allow: boolean
  /** min(c3, c1) — решает вердикт; null, если пробы не разместить */
  score: number | null
  /** curv(1.5·f0) — 3-я гармоника нижней гипотезы */
  c3: number | null
  /** curv(0.5·f0) — 1-я гармоника нижней гипотезы; убивает квинтовое дублирование */
  c1: number | null
  reason: string
}

/**
 * Спуск f0 → f0/2 разрешён, только если ОБЕ нечётные кратные нижней гипотезы —
 * реальные пики. Одна проба c3 ломается на дублировании квинтой выше
 * (реальный второй голос даёт 1818 → ложный спуск), вторая проба c1 это убивает.
 */
export function descentByCurvatureHann(
  win: Float32Array,
  sampleRate: number,
  f0: number,
  kappa: number = KAPPA_REF,
): DescentEvidence {
  const none = (reason: string): DescentEvidence =>
    ({ allow: false, score: null, c3: null, c1: null, reason })
  if (!(sampleRate > 0) || !(f0 > 0) || win.length < 256) {return none('bad-input')}
  // Несущая охрана, не косметика: без неё зазор падает с 56.8× до 3.8× на низах.
  if (f0 / 2 < CURV_MIN_BINS * (sampleRate / win.length)) {return none('lower-candidate-too-low')}
  const c3 = curvatureHann(win, sampleRate, 1.5 * f0)
  const c1 = curvatureHann(win, sampleRate, 0.5 * f0)
  if (c3 === null || c1 === null) {return none('probes-out-of-band')}
  const score = Math.min(c3, c1)
  return {
    allow: score >= kappa,
    score,
    c3,
    c1,
    reason: score >= kappa ? 'lower-odd-partials-are-peaks' : 'lower-odd-partials-are-background',
  }
}

/** То же по СЫРОМУ кадру. */
export function descentByCurvature(
  frame: Float32Array,
  sampleRate: number,
  f0: number,
  kappa: number = KAPPA_REF,
): DescentEvidence {
  return descentByCurvatureHann(hannCopy(frame), sampleRate, f0, kappa)
}
