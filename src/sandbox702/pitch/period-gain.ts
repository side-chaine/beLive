/**
 * 702 · 01.12 · гейт спуска по выигрышу периода (Gwen_iss_2, раунд 4, приоритет 1).
 *
 * Почему этот признак, а не три предыдущих. Декомпозиция 1630 кадров показала: метка
 * «спуск верен» определяется СОСТОЯНИЕМ ИСТОЧНИКА, а не целью. 308 из 308 верных
 * спусков — «пик взят октавой выше», 1191 из 1222 ложных — «пик уже был верен».
 * В обоих случаях цель (1.5·f0, 0.5·f0) выглядит одинаково, поэтому residue, odd
 * и curv не могли различить их в принципе: они мерили цель.
 *
 * Здесь измеряется источник: если пик взят октавой выше, то провал CMND на удвоенном
 * лаге СТРОГО глубже провала на выбранном; если пик уже верен, 2τ — кратное истинного
 * периода, и глубина та же. Ни одного спектрального зонда: только уже посчитанный CMND.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

/**
 * δ — требуемый выигрыш. Справочное значение Гвен с синтетики (n=125/75, 5 уровней
 * шума): sqrt(p99_верен 0.0061 · p10_выше 0.0191) = 0.0108 → 0.010.
 * ⚠️ НЕ окончательный порог: на нашей популяции он пересчитывается по ТОЧНОСТИ,
 * а не по зазору крайних (правило раунда 3).
 */
export const DELTA_GAIN = 0.01

const F0_MIN = 60

export interface PeriodGain {
  k: number
  tauLong: number
  cmndPick: number
  cmndLong: number
  /** cmnd[τ_pick] − cmnd[τ_long]; положительный = длинный лаг строго лучше */
  gain: number
  allow: boolean
  reason: string
}

/**
 * `evalLag` из `detectFrameMidi`, дословно: минимум CMND в ±2 вокруг round(lag).
 * Скопирован намеренно, чтобы замер шёл по той же арифметике, что и движок.
 */
export function evalLagAt(
  cmnd: Float32Array,
  lag: number,
  tauMin: number,
  tauMax: number,
): number | null {
  const h = Math.round(lag)
  if (h <= tauMin + 1 || h >= tauMax) {return null;}
  let hm = h
  for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) {
    if (cmnd[t] < cmnd[hm]) {hm = t;}
  }
  return Number.isFinite(cmnd[hm]) ? hm : null
}

/**
 * Выигрыш от перехода на лаг `k·τ`. `k=2` — октава вниз, `k=3` — дуодецима (−19 ст),
 * `k=5` — −28 ст. Требуется УЛУЧШЕНИЕ, а не допуск ухудшения: в `consider` движка
 * стоит `d ≤ cmnd[τ] + 0.15`, и именно этот допуск пропускал ложные спуски.
 */
export function periodGain(
  cmnd: Float32Array,
  tauPick: number,
  sampleRate: number,
  k = 2,
  delta: number = DELTA_GAIN,
): PeriodGain {
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050))
  const tauMax = Math.min(Math.floor(sampleRate / 65), cmnd.length - 2)
  const base: PeriodGain = {
    k, tauLong: -1, cmndPick: cmnd[tauPick] ?? 1, cmndLong: 1, gain: 0, allow: false, reason: '',
  }
  if (!(tauPick > 0) || !(sampleRate > 0)) {return { ...base, reason: 'bad-input' }}
  if (sampleRate / (tauPick * k) < F0_MIN) {return { ...base, reason: 'lower-candidate-too-low' }}
  const h = evalLagAt(cmnd, tauPick * k, tauMin, tauMax)
  if (h === null) {return { ...base, reason: 'long-lag-out-of-range' }}
  const cp = cmnd[tauPick]
  const cl = cmnd[h]
  const gain = cp - cl
  const allow = gain >= delta
  return {
    k, tauLong: h, cmndPick: cp, cmndLong: cl, gain, allow,
    reason: allow ? 'longer-period-strictly-better' : 'no-strict-improvement',
  }
}

/**
 * Спуск на лучший из разрешённых множителей. Возвращает null, если ни один не дал
 * выигрыша — то есть кадр остаётся на выбранной высоте (безопасное поведение).
 */
export function descentByPeriodGain(
  cmnd: Float32Array,
  tauPick: number,
  sampleRate: number,
  ks: readonly number[] = [2],
  delta: number = DELTA_GAIN,
): { k: number; semitones: number; gain: number } | null {
  let best: { k: number; semitones: number; gain: number } | null = null
  for (const k of ks) {
    const g = periodGain(cmnd, tauPick, sampleRate, k, delta)
    if (!g.allow) {continue;}
    if (!best || g.gain > best.gain) {best = { k, semitones: -12 * Math.log2(k), gain: g.gain }}
  }
  return best
}
