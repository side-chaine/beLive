// src/sandbox702/pitch/card-params.ts · R3 · пять параметров карточки.
// Чистый модуль: без DOM, без сторов, без Date.now. Импортирует только контракт витрины.
// hit-signal.ts НЕ импортируется здесь: вердикты приходят входом, вызов — в card-source.ts.
// R2 заморожен: 35.8 / 50, depth >= 0.5, hitAt только последний элемент среза.
import type { Frame, Meta, Units } from '../../components/pitchviz/contract'

export type CardZone = 'in' | 'above' | 'below' | 'unclear'
export type CardReason =
  | 'ok' | 'pending' | 'gap' | 'no-pitch' | 'no-target' | 'not-ref'
  | 'unconfirmed' | 'veto' | 'low-conf' | 'creak' | 'aperiodic' | 'octave' | 'no-window'

/** Структурная копия HitVerdict, поле-в-поле. Префикс среза сюда попадать не должен. */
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
  /** produkt = layerOn; kontrol = layerOff. Smeshivat nelzya. */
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
/** Единственный знаменатель попадания. zone !== 'unclear' запрещён: +164 кадра на BTH. */
const judged = (v: CardVerdict): boolean => v.reason === 'ok'
const addressed = (s: CardSample): boolean => s.frame.f0Cents !== null && s.targetCents !== null

export interface Rulers {
  addressed: number
  judged: number
  voiced: number | null
  /** ПЕРЕСЕЧЕНИЕ, не voiced − judged: включение judged ⊆ voiced не доказано. */
  voicedNotJudged: number | null
  heldNotJudged: number
}
export function rulers(inp: CardInput): Rulers {
  let addr = 0, j = 0, vo = 0, vnj = 0, held = 0, known = true
  for (let i = 0; i < inp.samples.length; i += 1) {
    const s = inp.samples[i] as CardSample
    const v = inp.verdicts[i] as CardVerdict | undefined
    if (v === undefined) continue
    if (addressed(s)) addr += 1
    if (judged(v)) j += 1
    if (s.frame.voiced === undefined) known = false
    else if (s.frame.voiced) { vo += 1; if (!judged(v)) vnj += 1 }
    if (!addressed(s) && v.zone !== 'unclear') held += 1
  }
  return { addressed: addr, judged: j, voiced: known ? vo : null,
           voicedNotJudged: known ? vnj : null, heldNotJudged: held }
}

/**
 * P3 · первый параметр. Удержание не мостим: у кадра разрыва reason === 'gap'.
 * Гейт judged >= minJudged (30 — та же конвенция run-populations, что у P2/P5):
 * один судимый кадр иначе даёт «100 %», и это дыра, а не измерение.
 */
export interface TimeInZone { inSec: number; judgedSec: number; share: number | null }
export function timeInZone(inp: CardInput, minJudged = 30): TimeInZone | null {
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
export function amplitude(inp: CardInput, minN = 30): { above: Amplitude | null; below: Amplitude | null } {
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

export interface PhraseAccuracy {
  phraseIndex: number; tStartSec: number; tEndSec: number
  judged: number; inShare: number | null
}
export interface PhraseReport {
  phrases: PhraseAccuracy[]; judgedTotal: number; judgedSum: number
  uncoveredJudged: number; partitionHolds: boolean
}
/**
 * Клок единиц. ClockMap несёт СВОЙ sr: у живого транспорта там 1000 (мс).
 * Делить на meta.sr в этом случае нельзя — фразы уедут в 48 раз.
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
function spansValid(ph: readonly (readonly [number, number])[]): boolean {
  for (const s of ph) if (!Number.isFinite(s[0]) || !Number.isFinite(s[1]) || s[1] <= s[0]) return false
  const ord = ph.slice().sort((a, b) => a[0] - b[0])
  for (let k = 1; k < ord.length; k += 1) {
    if ((ord[k] as readonly [number, number])[0] < (ord[k - 1] as readonly [number, number])[1]) return false
  }
  return true
}
/** P1 · точность по фразам. Кадры переводятся в клок единиц, не наоборот. */
export function phraseAccuracy(inp: CardInput, units: Units | null, minJudged = 30): PhraseReport | null {
  if (units === null || units.phrases.length === 0) return null
  if (inp.meta.unitsSha === null || inp.meta.unitsSha !== inp.meta.analyzerSha) return null
  const ck = unitClock(inp.meta)
  if (ck === null) return null
  if (!spansValid(units.phrases)) return null
  const times: number[] = [], isOk: boolean[] = [], isIn: boolean[] = []
  let total = 0
  for (let i = 0; i < inp.samples.length; i += 1) {
    const v = inp.verdicts[i] as CardVerdict | undefined
    const ok = v !== undefined && judged(v)
    const tc = (inp.samples[i] as CardSample).frame.tContent
    times.push(ck.transport ? (tc - ck.t0) / ck.sr + ck.off : tc / ck.sr)
    isOk.push(ok); isIn.push(ok && (v as CardVerdict).zone === 'in')
    if (ok) total += 1
  }
  const phrases: PhraseAccuracy[] = []
  let sum = 0, covered = 0
  for (let k = 0; k < units.phrases.length; k += 1) {
    const sp = units.phrases[k] as [number, number]
    let j = 0, inn = 0
    for (let i = 0; i < times.length; i += 1) {
      if (!isOk[i]) continue
      const t = times[i] as number
      if (t < sp[0] || t >= sp[1]) continue
      j += 1; if (isIn[i]) inn += 1
    }
    sum += j
    phrases.push({ phraseIndex: k, tStartSec: sp[0], tEndSec: sp[1],
                   judged: j, inShare: j >= minJudged ? inn / j : null })
  }
  for (let i = 0; i < times.length; i += 1) {
    if (!isOk[i]) continue
    const t = times[i] as number
    for (const s of units.phrases) if (t >= s[0] && t < s[1]) { covered += 1; break }
  }
  return { phrases, judgedTotal: total, judgedSum: sum,
           uncoveredJudged: total - covered, partitionHolds: sum <= total }
}

export interface PatternClass {
  frames: number; seconds: number | null; share: number | null
  denominator: 'addressed' | 'judged' | 'boundaries'; denominatorValue: number
}
/**
 * P4 · классы. Три порога ЗАНЯТЫ у R2, а не выведены для движения:
 * anchor 50 — статическая граница зоны, window 7, confirm 2. Поэтому диагностика.
 */
export function patternClasses(
  inp: CardInput,
  borrow: { windowFrames: number; confirmFrames: number; anchorCents: number },
): { octave: PatternClass; glide: PatternClass; underHold: PatternClass; rhythm: PatternClass } {
  const h = hopSecOf(inp.meta), r = rulers(inp), W = borrow.windowFrames
  const mk = (n: number, den: number, kind: PatternClass['denominator']): PatternClass => ({
    frames: n, seconds: h === null ? null : n * h, share: den > 0 ? n / den : null,
    denominator: kind, denominatorValue: den,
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
    if (!judged(pv) || pv.statCents === null || a.targetCents !== b.targetCents) continue
    if (Math.abs(v.statCents - pv.statCents) > borrow.anchorCents) gl += 1
  }
  let deficit = 0, boundaries = 0, late = 0, i = 0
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
    let best = 0, cur = 0, first = -1
    for (let k = i; k <= j; k += 1) {
      const v = inp.verdicts[k] as CardVerdict | undefined
      if (v !== undefined && judged(v)) { cur += 1; if (cur > best) best = cur; if (first < 0) first = k }
      else cur = 0
    }
    if (first >= 0) {
      boundaries += 1
      const dd = span - best
      if (h !== null && dd * h > W * h) deficit += dd
      if (first - i > borrow.confirmFrames) late += 1
    }
    i = j + 1
  }
  return { octave: mk(oct, r.addressed, 'addressed'), glide: mk(gl, r.judged, 'judged'),
           underHold: mk(deficit, r.judged, 'judged'), rhythm: mk(late, boundaries, 'boundaries') }
}

export interface StabilityStratum {
  stratum: '10-14' | '15-19' | '20-29' | '30+'
  runs: number; p50SpreadCents: number | null
}
const stratumOf = (n: number): StabilityStratum['stratum'] =>
  n < 15 ? '10-14' : n < 20 ? '15-19' : n < 30 ? '20-29' : '30+'
/** P5 · устойчивость. Страты и полы из run-populations. Одной цифры по треку нет. */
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
    stratum: s, runs: acc[s].length,
    p50SpreadCents: acc[s].length >= minRuns ? q(acc[s], 0.5) : null,
  }))
}
