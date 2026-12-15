/**
 * 702 · 01.12 · пробник эталонного периода (Gwen_iss_2, раунд 8).
 *
 * Ключевое отличие от замера раунда 8: τ_ref выводится ИЗ ЭТАЛОНА, а не как
 * 2·τ_our. При |Δ| = 11 или 13 удвоенный наш лаг промахивается мимо τ_ref
 * на 5.95 % / 5.61 % (22–48 сэмплов при τ=200…400), а поиск идёт в ±2 —
 * то есть раунд 8 измерял не тот лаг для 37 из 80 пар.
 *
 * Вопрос, который решает модуль: у эталонной высоты есть акустический период?
 * Три исхода ведут к разным продуктам:
 *   ref-not-a-dip     — у эталона периода нет ⇒ метка перцептивная, движок не трогаем;
 *   ref-dip-shallower — оба периода реальны, наш доминирует ⇒ вопрос веса доминанты;
 *   ref-dip-deeper    — ошибка выбора периода ⇒ лечим движок, но не допуском.
 *
 * Ни одного нового порога: ±2 — evalLag движка, hzOf — движка, depthOur — octDebug.
 * Контроль B обязателен: без него «у 67.5 % наш глубже» не отличимо от
 * «у нас всегда глубже, потому что мы выбираем минимум».
 *
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

const hzOf = (m: number): number => 440 * Math.pow(2, (m - 69) / 12)

export type RefVerdict =
  | 'ref-not-a-dip'
  | 'ref-dip-shallower'
  | 'ref-dip-deeper'
  | 'ref-dip-equal'
  | 'out-of-range'

export interface RefProbe {
  verdict: RefVerdict
  tauRef: number
  hRef: number
  isDip: boolean
  depthRef: number
  depthOur: number
  /** depthRef − depthOur: > 0 ⇒ эталонный период глубже */
  gain: number
}

/**
 * Поиск минимума CMND в окне ±span вокруг τ_ref из эталона.
 * `out-of-range` — не «ноль» и не «не совпал»: кадр уходит из знаменателя,
 * а его счётчик публикуется отдельно, иначе высокие ноты исчезнут молча.
 */
export function probeRefPeriod(
  cmnd: Float32Array,
  refMidi: number,
  tauOur: number,
  sampleRate: number,
  span = 2,
): RefProbe {
  const none: RefProbe = {
    verdict: 'out-of-range', tauRef: -1, hRef: -1, isDip: false,
    depthRef: NaN, depthOur: NaN, gain: NaN,
  }
  if (!(sampleRate > 0) || !(tauOur > 0) || cmnd.length < 8) {return none}
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050))
  const tauMax = Math.min(Math.floor(sampleRate / 65), cmnd.length - 2)
  const tauRef = Math.round(sampleRate / hzOf(refMidi))
  if (tauRef <= tauMin + 1 || tauRef >= tauMax) {return { ...none, tauRef }}
  const depthOur = cmnd[tauOur]
  if (!Number.isFinite(depthOur)) {return { ...none, tauRef }}

  let hRef = tauRef
  for (let t = Math.max(tauMin + 1, tauRef - span); t <= Math.min(tauMax - 1, tauRef + span); t++) {
    if (cmnd[t] < cmnd[hRef]) {hRef = t}
  }
  /* 01.12 · Гвен_исс_2, раунд 9: `<=` с обеих сторон считало провалом плоский
   * участок CMND (FLOOR_0 = 1e-4, Float32) — систематический источник `equal`.
   * Требуем строгость хотя бы с одной стороны: локальный минимум, а не плато. */
  const isDip = cmnd[hRef] <= cmnd[hRef - 1] && cmnd[hRef] <= cmnd[hRef + 1]
    && (cmnd[hRef] < cmnd[hRef - 1] || cmnd[hRef] < cmnd[hRef + 1])
  const depthRef = cmnd[hRef]
  const gain = depthRef - depthOur
  const verdict: RefVerdict = !isDip
    ? 'ref-not-a-dip'
    : gain > 0 ? 'ref-dip-deeper'
      : gain < 0 ? 'ref-dip-shallower'
        : 'ref-dip-equal'
  return { verdict, tauRef, hRef, isDip, depthRef, depthOur, gain }
}

export type Zone = 'interior' | 'boundary' | 'outside'

/**
 * Зона по ПОКРЫТИЮ ОКНОМ, не по центру кадра. Окно 42.67 мс при шаге 21.33 мс:
 * кадр с центром в 21 мс внутри ноты всё ещё накрывает онсет. Разрез по центру
 * выбрасывает 40 % кадров медианной ноты (0.230 с = 10.8 кадра) и всё равно
 * оставляет загрязнённые; разрез по покрытию оставляет 90 % и даёт чистоту.
 */
export function zoneOf(
  timeSec: number,
  refT0: number,
  refT1: number,
  frameSize: number,
  sampleRate: number,
): Zone {
  const half = frameSize / 2 / sampleRate
  const a = timeSec - half
  const b = timeSec + half
  if (b <= refT0 || a >= refT1) {return 'outside'}
  return a >= refT0 && b <= refT1 ? 'interior' : 'boundary'
}

export interface ProbeRow {
  group: 'A-oct1up' | 'B-exact' | 'C-below'
  slug: string
  refIdx: number
  refMidi: number
  ourMidi: number
  delta: number
  zone: Zone
  verdict: RefVerdict
  gain: number
}

export interface ProbeSummary {
  n: number
  counts: Record<RefVerdict, number>
  shares: Record<RefVerdict, number>
  deltaHistogram: Record<string, number>
  invariantHolds: boolean
}

/** `outside` не входит в знаменатель; `out-of-range` считается, но публикуется отдельно. */
export function summarise(rows: readonly ProbeRow[]): ProbeSummary {
  const counts: Record<RefVerdict, number> = {
    'ref-not-a-dip': 0,
    'ref-dip-shallower': 0,
    'ref-dip-deeper': 0,
    'ref-dip-equal': 0,
    'out-of-range': 0,
  }
  const deltaHistogram: Record<string, number> = {}
  let n = 0
  for (const r of rows) {
    if (r.zone === 'outside') {continue}
    counts[r.verdict]++
    if (r.verdict !== 'out-of-range') {
      n++
      const k = String(r.delta)
      deltaHistogram[k] = (deltaHistogram[k] ?? 0) + 1
    }
  }
  const shares = {} as Record<RefVerdict, number>
  for (const k of Object.keys(counts) as RefVerdict[]) {shares[k] = n > 0 ? counts[k] / n : 0}
  const summed = (Object.keys(counts) as RefVerdict[])
    .filter((k) => k !== 'out-of-range')
    .reduce((s, k) => s + counts[k], 0)
  return { n, counts, shares, deltaHistogram, invariantHolds: summed === n }
}
