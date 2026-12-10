/**
 * 702 · 01.12 · критерий приёмки решения, а не признак (Gwen_iss_2, раунд 5).
 *
 * Зачем модуль существует. Пять раундов подряд гипотеза умирала не потому, что
 * её плохо проверили, а потому, что критерий приёмки был слабее гипотезы:
 *   раунд 2 — «exactRecall не падает» (слишком мягко, гейт проходит случайность);
 *   раунд 3 — `net = снято_ложных − снято_верных > 0` (при дисбалансе 1222:408
 *             выполняется у ЛЮБОГО гейта: случайный на 50 % даёт +407);
 *   раунд 4 — точность 0.50 (планка прибыльности при λ=2.0 равна 0.6667).
 *
 * Здесь зафиксировано правильное: планка из pre-registration, точка ROC числами,
 * и ПРЕ-ПРОВЕРКА агрегатора — она убивает агрегатор до прогона, по одному свипу.
 *
 * Ключевое наблюдение: `median(признак) ≥ δ` ⇔ строго больше половины кадров выше δ.
 * Значит исход медианы задаётся не разбросом, а тем, по какую сторону от 0.5 лежат
 * ДОЛИ кадров выше δ в каждом классе. Если обе доли > 0.5 — медиана пропускает оба
 * класса при любой длине события, и точность равна базовой при любом n.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface SweepPoint { delta: number; allowedCorrect: number; allowedFalse: number }
export interface Population { correct: number; false: number }
export type MedianRegime = 'both-pass' | 'both-block' | 'separable'

/** λ = 2.0 из pre-registration: спуск стоит 1 при попадании и λ при промахе. */
export const LAMBDA_PREREG = 2.0

/** Планка прибыльности решения: p·1 − (1−p)·λ > 0 ⇔ p > λ/(1+λ). */
export const precisionBar = (lambda: number = LAMBDA_PREREG): number => lambda / (1 + lambda)

export interface GatePoint {
  delta: number
  precision: number
  lift: number
  coverage: number
  tpr: number
  fpr: number
  pass: boolean
  medianRegime: MedianRegime
}

/**
 * Режим медианы порогового признака.
 * both-pass  → медиана пропускает оба класса при любом n, precision ≈ p0;
 * both-block → медиана блокирует оба при любом n, coverage → 0;
 * separable  → единственный режим, где агрегация вообще может помочь.
 */
export function medianRegime(p: SweepPoint, pop: Population): MedianRegime {
  const rc = p.allowedCorrect / Math.max(1, pop.correct)
  const rf = p.allowedFalse / Math.max(1, pop.false)
  if (rc > 0.5 && rf > 0.5) {return 'both-pass'}
  if (rc <= 0.5 && rf <= 0.5) {return 'both-block'}
  return 'separable'
}

/** Точка ROC, которую обязан достичь гейт: TPR ≥ minCoverage при FPR ≤ fprMax. */
export function requiredOperatingPoint(
  pop: Population,
  lambda: number = LAMBDA_PREREG,
  minCoverage = 0.5,
): { tprMin: number; fprMax: number; allowedCorrect: number; allowedFalseMax: number } {
  const bar = precisionBar(lambda)
  const ac = minCoverage * pop.correct
  const af = ac * (1 - bar) / bar
  return {
    tprMin: minCoverage,
    fprMax: af / Math.max(1, pop.false),
    allowedCorrect: ac,
    allowedFalseMax: af,
  }
}

export function evaluateSweep(
  pop: Population,
  sweep: readonly SweepPoint[],
  opts: { lambda?: number; minCoverage?: number } = {},
): { p0: number; bar: number; required: ReturnType<typeof requiredOperatingPoint>; points: GatePoint[] } {
  const lambda = opts.lambda ?? LAMBDA_PREREG
  const minCoverage = opts.minCoverage ?? 0.5
  const bar = precisionBar(lambda)
  const p0 = pop.correct / Math.max(1, pop.correct + pop.false)
  const points = sweep.map((p) => {
    const allowed = p.allowedCorrect + p.allowedFalse
    const precision = allowed > 0 ? p.allowedCorrect / allowed : 0
    const coverage = p.allowedCorrect / Math.max(1, pop.correct)
    return {
      delta: p.delta,
      precision,
      lift: p0 > 0 ? precision / p0 : 0,
      coverage,
      tpr: coverage,
      fpr: p.allowedFalse / Math.max(1, pop.false),
      pass: precision >= bar && coverage >= minCoverage,
      medianRegime: medianRegime(p, pop),
    }
  })
  return { p0, bar, required: requiredOperatingPoint(pop, lambda, minCoverage), points }
}

/**
 * Верхняя граница для медианы по событию: кадры i.i.d. — лучший возможный случай.
 * P(большинство выше δ) = P(Bin(n,p) > n/2). Коррелированный джиттер делает хуже.
 * `null`, если режим не separable: тогда агрегатор мёртв при любой длине события.
 */
export function medianEventBound(
  p: SweepPoint,
  pop: Population,
  nFrames: number,
): { precision: number; coverage: number } | null {
  if (medianRegime(p, pop) !== 'separable') {return null}
  const n = Math.max(1, Math.floor(nFrames))
  const maj = (rate: number): number => {
    const k = Math.floor(n / 2) + 1
    let s = 0
    for (let i = k; i <= n; i++) {
      let lg = 0
      for (let j = 0; j < i; j++) {lg += Math.log(n - j) - Math.log(j + 1)}
      s += Math.exp(lg + i * Math.log(rate) + (n - i) * Math.log(1 - rate))
    }
    return Math.min(1, s)
  }
  const a = maj(p.allowedCorrect / Math.max(1, pop.correct))
  const b = maj(p.allowedFalse / Math.max(1, pop.false))
  const num = a * pop.correct
  const den = num + b * pop.false
  return { precision: den > 0 ? num / den : 0, coverage: a }
}
