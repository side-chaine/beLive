// pitch/card-params.ts · R3 · пять параметров карточки.
//
// ПРОИСХОЖДЕНИЕ: собрано 007 из двух сообщений Гвен_исс_3 (03.12.2026):
//   P2–P5 — из пакета R3 «пять параметров» (дословно);
//   P1     — из правки 702 того же дня (клок единиц из clockMap, гейт перекрытия фраз).
// Единственное, что удалено — старая версия P1 (она целиком заменена правкой).
// Это реконструкция для чтения и ревью: в репозитории beLive файла нет.
//
// Компилируется (tsc --noEmit, strict) против копии contract.ts.
// Формулы проверены 007 на каноническом BTH-дампе: см. docs/GWEN3-R3-FIVE-PARAMS
// и docs/GWEN3-R3-P1-CLOCK-FIX.
//
// Чистый модуль: без DOM, без сторов, без Date.now. Импортирует только ./contract.
// hit-signal.ts НЕ импортируется и НЕ меняется: форма вердикта объявлена структурно,
// поля совпадают с HitVerdict поле-в-поле. R2-канон 35.8/50 и depth >= 0.5 не трогаем.
import type { Frame, Meta, Units } from './contract'

export type CardZone = 'in' | 'above' | 'below' | 'unclear'
export type CardReason =
  | 'ok' | 'pending' | 'gap' | 'no-pitch' | 'no-target' | 'not-ref'
  | 'unconfirmed' | 'veto' | 'low-conf' | 'creak' | 'aperiodic' | 'octave' | 'no-window'

/** Структурная копия вердикта R2. Префикс среза сюда попадать не должен: только последний элемент. */
export interface CardVerdict {
  zone: CardZone
  reason: CardReason
  devCents: number | null
  statCents: number | null
  n: number
}

export interface CardSample { frame: Frame; targetCents: number | null }

export interface CardInput {
  samples: readonly CardSample[]
  /** verdicts produkta = layerOn; kontrol = layerOff. Smeshivat nelzya. */
  verdicts: readonly CardVerdict[]
  meta: Meta
}

/** Квантиль как в run-populations: floor(p*(n-1)), без интерполяции. */
const q = (xs: readonly number[], p: number): number => {
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))] as number
}

const hopSecOf = (m: Meta): number | null => {
  const h = m.hopSamples / m.sr
  return Number.isFinite(h) && h > 0 ? h : null
}

const judged = (v: CardVerdict): boolean => v.reason === 'ok'
const addressed = (s: CardSample): boolean =>
  s.frame.f0Cents !== null && s.targetCents !== null

/** Знаменатели. voiced & !judged — ПЕРЕСЕЧЕНИЕ, а не вычитание двух линеек. */
export interface Rulers {
  addressed: number
  judged: number
  voiced: number | null
  voicedNotJudged: number | null
  heldNotJudged: number
}

export function rulers(inp: CardInput): Rulers {
  let addr = 0, j = 0, vo = 0, vnj = 0, held = 0, voKnown = true
  for (let i = 0; i < inp.samples.length; i += 1) {
    const s = inp.samples[i] as CardSample
    const v = inp.verdicts[i] as CardVerdict | undefined
    if (v === undefined) continue
    if (addressed(s)) addr += 1
    if (judged(v)) j += 1
    if (s.frame.voiced === undefined) voKnown = false
    else if (s.frame.voiced) { vo += 1; if (!judged(v)) vnj += 1 }
    if (!addressed(s) && v.zone !== 'unclear') held += 1
  }
  return {
    addressed: addr, judged: j,
    voiced: voKnown ? vo : null,
    voicedNotJudged: voKnown ? vnj : null,
    heldNotJudged: held,
  }
}

/**
 * P3 · первый параметр. Кадры удержания не мостим: у них reason === 'gap'.
 *
 * 03.12 (ревью GPT-11, §3.3): гейт `minJudged` — та же конвенция `run-populations`, что у P2/P5.
 * Без него доля выдаётся с одного кадра: трек с 3 judged-кадрами читался бы как «качество пения».
 * На каноническом корпусе порог не срабатывает (минимум judged 1 237), числа не меняются.
 */
export const MIN_JUDGED = 30

export interface TimeInZone { inSec: number; judgedSec: number; share: number | null }

export function timeInZone(inp: CardInput, minJudged = MIN_JUDGED): TimeInZone | null {
  const h = hopSecOf(inp.meta)
  if (h === null) return null
  let j = 0, inn = 0
  for (const v of inp.verdicts) {
    if (!judged(v)) continue
    j += 1
    if (v.zone === 'in') inn += 1
  }
  if (j < minJudged) return null
  return { inSec: inn * h, judgedSec: j * h, share: inn / j }
}

/** P2 · амплитуда по знаку. statCents, не devCents: число объясняет тот же вердикт. */
export interface Amplitude { n: number; p50Cents: number; p90Cents: number }

export function amplitude(
  inp: CardInput,
  minN = 30,
): { above: Amplitude | null; below: Amplitude | null } {
  const bucket = (zn: CardZone): Amplitude | null => {
    const xs: number[] = []
    for (const v of inp.verdicts) {
      if (!judged(v) || v.zone !== zn || v.statCents === null) continue
      xs.push(Math.abs(v.statCents))
    }
    if (xs.length < minN) return null
    return { n: xs.length, p50Cents: q(xs, 0.5), p90Cents: q(xs, 0.9) }
  }
  return { above: bucket('above'), below: bucket('below') }
}

/** P1 · точность по фразам. Кадры переводятся в клок единиц через ClockMap, не руками. */
export interface PhraseAccuracy {
  phraseIndex: number
  tStartSec: number
  tEndSec: number
  judged: number
  inShare: number | null
}

export interface PhraseReport {
  phrases: PhraseAccuracy[]
  /** знаменатель продукта: reason === 'ok' по всему входу */
  judgedTotal: number
  /** сумма по фразам; ≤ judgedTotal — структурный гейт, не тождество */
  judgedSum: number
  /** судимые кадры вне покрытия фраз — называется, не прячется */
  uncoveredJudged: number
  partitionHolds: boolean
}

/**
 * Клок единиц. ClockMap несёт СВОЙ sr: у живого транспорта там 1000
 * (миллисекунды), и делить на meta.sr в этом случае нельзя — фразы уедут.
 * Источник числителя и знаменателя обязан быть один.
 */
function unitClock(meta: Meta): { sr: number; t0: number; off: number; transport: boolean } | null {
  const transport = meta.unitsClock === 'transport'
  const cm = meta.clockMap
  if (transport && cm === undefined) return null
  const sr = transport && cm !== undefined ? cm.sr : meta.sr
  if (!Number.isFinite(sr) || sr <= 0) return null
  const t0 = transport && cm !== undefined ? cm.tContent0 : 0
  const off = transport && cm !== undefined ? cm.offsetSec : 0
  if (!Number.isFinite(t0) || !Number.isFinite(off)) return null
  return { sr, t0, off, transport }
}

/** Полуоткрытые [t0,t1): соприкосновение законно, перекрытие — нет. */
function spansValid(phrases: readonly (readonly [number, number])[]): boolean {
  for (const s of phrases) {
    if (!Number.isFinite(s[0]) || !Number.isFinite(s[1]) || s[1] <= s[0]) return false
  }
  const ord = phrases.slice().sort((a, b) => a[0] - b[0])
  for (let k = 1; k < ord.length; k += 1) {
    if ((ord[k] as readonly [number, number])[0] < (ord[k - 1] as readonly [number, number])[1]) return false
  }
  return true
}

export function phraseAccuracy(
  inp: CardInput,
  units: Units | null,
  minJudged = 30,
): PhraseReport | null {
  if (units === null || units.phrases.length === 0) return null
  if (inp.meta.unitsSha === null || inp.meta.unitsSha !== inp.meta.analyzerSha) return null
  const ck = unitClock(inp.meta)
  if (ck === null) return null
  if (!spansValid(units.phrases)) return null

  const times: number[] = []
  const isOk: boolean[] = []
  const isIn: boolean[] = []
  let judgedTotal = 0
  for (let i = 0; i < inp.samples.length; i += 1) {
    const v = inp.verdicts[i] as CardVerdict | undefined
    const ok = v !== undefined && v.reason === 'ok'
    const tc = (inp.samples[i] as CardSample).frame.tContent
    times.push(ck.transport ? (tc - ck.t0) / ck.sr + ck.off : tc / ck.sr)
    isOk.push(ok)
    isIn.push(ok && (v as CardVerdict).zone === 'in')
    if (ok) judgedTotal += 1
  }

  const phrases: PhraseAccuracy[] = []
  let judgedSum = 0
  let covered = 0
  for (let k = 0; k < units.phrases.length; k += 1) {
    const span = units.phrases[k] as [number, number]
    let j = 0, inn = 0
    for (let i = 0; i < times.length; i += 1) {
      if (!isOk[i]) continue
      const t = times[i] as number
      if (t < span[0] || t >= span[1]) continue
      j += 1
      if (isIn[i]) inn += 1
    }
    judgedSum += j
    phrases.push({
      phraseIndex: k, tStartSec: span[0], tEndSec: span[1],
      judged: j, inShare: j >= minJudged ? inn / j : null,
    })
  }
  for (let i = 0; i < times.length; i += 1) {
    if (!isOk[i]) continue
    const t = times[i] as number
    for (const s of units.phrases) if (t >= s[0] && t < s[1]) { covered += 1; break }
  }
  return {
    phrases, judgedTotal, judgedSum,
    uncoveredJudged: judgedTotal - covered,
    partitionHolds: judgedSum <= judgedTotal,
  }
}

/**
 * P4 · классы паттерна. Три порога ЗАНЯТЫ у R2, а не выведены для движения:
 * anchorCents = 50 (статическая граница зоны), windowFrames = 7, confirmFrames = 2.
 * Поэтому P4 — диагностика, не заголовок карточки.
 */
export interface PatternClass {
  frames: number
  seconds: number | null
  share: number | null
  denominator: 'addressed' | 'judged' | 'boundaries'
  denominatorValue: number
}

export function patternClasses(
  inp: CardInput,
  borrow: { windowFrames: number; confirmFrames: number; anchorCents: number },
): { octave: PatternClass; glide: PatternClass; underHold: PatternClass; rhythm: PatternClass } | null {
  const h = hopSecOf(inp.meta)
  const r = rulers(inp)
  const W = borrow.windowFrames
  const mk = (n: number, den: number, kind: PatternClass['denominator']): PatternClass => ({
    frames: n,
    seconds: h === null ? null : n * h,
    share: den > 0 ? n / den : null,
    denominator: kind,
    denominatorValue: den,
  })
  let oct = 0, gl = 0
  for (let i = 0; i < inp.verdicts.length; i += 1) {
    const v = inp.verdicts[i] as CardVerdict
    if (v.reason === 'octave') oct += 1
    if (!judged(v) || v.statCents === null) continue
    const p = i - (W - 1)
    if (p < 0) continue
    const pv = inp.verdicts[p] as CardVerdict
    const a = inp.samples[i] as CardSample, b = inp.samples[p] as CardSample
    if (!judged(pv) || pv.statCents === null) continue
    if (a.targetCents !== b.targetCents) continue
    if (Math.abs(v.statCents - pv.statCents) > borrow.anchorCents) gl += 1
  }
  let deficit = 0, boundaries = 0, late = 0
  let i = 0
  while (i < inp.samples.length) {
    const s = inp.samples[i] as CardSample
    if (!addressed(s)) { i += 1; continue }
    let j = i
    while (j + 1 < inp.samples.length) {
      const nx = inp.samples[j + 1] as CardSample
      if (!addressed(nx) || nx.targetCents !== s.targetCents) break
      j += 1
    }
    const span = j - i + 1
    let best = 0, cur = 0, firstOk = -1
    for (let k = i; k <= j; k += 1) {
      const v = inp.verdicts[k] as CardVerdict | undefined
      if (v !== undefined && judged(v)) {
        cur += 1
        if (cur > best) best = cur
        if (firstOk < 0) firstOk = k
      } else cur = 0
    }
    if (firstOk >= 0) {
      boundaries += 1
      const d = span - best
      if (h !== null && d * h > W * h) deficit += d
      if (firstOk - i > borrow.confirmFrames) late += 1
    }
    i = j + 1
  }
  return {
    octave: mk(oct, r.addressed, 'addressed'),
    glide: mk(gl, r.judged, 'judged'),
    underHold: mk(deficit, r.judged, 'judged'),
    rhythm: mk(late, boundaries, 'boundaries'),
  }
}

/** P5 · устойчивость. Страты и полы — из run-populations, не новые. */
export interface StabilityStratum {
  stratum: '10-14' | '15-19' | '20-29' | '30+'
  runs: number
  p50SpreadCents: number | null
}

const stratumOf = (n: number): StabilityStratum['stratum'] =>
  n < 15 ? '10-14' : n < 20 ? '15-19' : n < 30 ? '20-29' : '30+'

export function stability(inp: CardInput, minRuns = 30, minRunFrames = 10): StabilityStratum[] {
  const acc: Record<StabilityStratum['stratum'], number[]> =
    { '10-14': [], '15-19': [], '20-29': [], '30+': [] }
  let i = 0
  while (i < inp.verdicts.length) {
    const v = inp.verdicts[i] as CardVerdict
    if (!judged(v) || v.statCents === null) { i += 1; continue }
    const t = (inp.samples[i] as CardSample).targetCents
    let j = i
    while (j + 1 < inp.verdicts.length) {
      const nv = inp.verdicts[j + 1] as CardVerdict
      const ns = inp.samples[j + 1] as CardSample
      if (!judged(nv) || nv.statCents === null || ns.targetCents !== t) break
      j += 1
    }
    const n = j - i + 1
    if (n >= minRunFrames) {
      const xs: number[] = []
      for (let k = i; k <= j; k += 1) xs.push((inp.verdicts[k] as CardVerdict).statCents as number)
      acc[stratumOf(n)].push(q(xs, 0.9) - q(xs, 0.1))
    }
    i = j + 1
  }
  return (['10-14', '15-19', '20-29', '30+'] as const).map((s) => ({
    stratum: s,
    runs: acc[s].length,
    p50SpreadCents: acc[s].length >= minRuns ? q(acc[s], 0.5) : null,
  }))
}
