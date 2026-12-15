/**
 * 702 · 01.12 · гранулярность аллокации и разреза прогона (Gwen_iss_2, раунд 9).
 *
 * Зачем. 681 `consumed` — не один дефект. Это Upper bound того, что можно вернуть,
 * НЕ трогая сегментацию: greedy C1 не есть максимальное паросочетание на том же
 * графе допустимости. `allocGap` отделяет «аллокация съела пары» от «сегментация
 * не создала ноты». Пока не измерено, любое правило разреза — гадание.
 *
 * Второго акустического признака здесь нет: rms уже в контракте кадра, граф
 * допустимости уже построен в decomposeMiss. C1 не меняется — greedy остаётся
 * каноном, maxPairs — диагностика рядом, как covered/uncovered/consumed.
 *
 * ⚠️ Замена `invariantHolds`: тождество `miss = uncovered + consumed` верно при
 * любом входе по определению и ничего не проверяет. Реальная проверка структуры —
 * `pairedGreedy ≤ pairedMax`, `allocGap ≥ 0`, `covered ≥ pairedGreedy`.
 *
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface Span { t0: number; t1: number; midi: number }
export interface GFrame { timeSec: number; midi: number | null; rms?: number }

/** Канон C1, дословно. */
export const c1Need = (lenSec: number): number => Math.min(0.25 * Math.max(0.02, lenSec), 0.03)

const overlapOf = (a: Span, b: Span): number =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

export function admissibility(refs: readonly Span[], ours: readonly Span[]): number[][] {
  return refs.map((R) => {
    const need = c1Need(R.t1 - R.t0)
    const row: number[] = []
    for (let j = 0; j < ours.length; j++) {if (overlapOf(R, ours[j]) >= need) {row.push(j)}}
    return row
  })
}

/** C1: все допустимые пары по убыванию перекрытия, one-to-one. */
export function greedyPairs(refs: readonly Span[], ours: readonly Span[]): Array<[number, number]> {
  const cand: Array<{ r: number; o: number; ov: number }> = []
  refs.forEach((R, r) => {
    const need = c1Need(R.t1 - R.t0)
    ours.forEach((O, o) => {
      const ov = overlapOf(R, O)
      if (ov >= need) {cand.push({ r, o, ov })}
    })
  })
  cand.sort((a, b) => b.ov - a.ov || a.r - b.r || a.o - b.o)
  const usedR = new Set<number>()
  const usedO = new Set<number>()
  const pairs: Array<[number, number]> = []
  for (const c of cand) {
    if (usedR.has(c.r) || usedO.has(c.o)) {continue}
    usedR.add(c.r)
    usedO.add(c.o)
    pairs.push([c.r, c.o])
  }
  return pairs
}

/**
 * Максимальное паросочетание (Kuhn) на ТОМ ЖЕ графе допустимости.
 * Диагностика: allocGap = maxPairs.count − greedyPairs.length — верхняя граница
 * того, что вернётся без изменения сегментации.
 */
export function maxPairs(refs: readonly Span[], ours: readonly Span[]): {
  count: number; pairs: Array<[number, number]>
} {
  const adj = admissibility(refs, ours)
  const matchO = new Int32Array(ours.length).fill(-1)
  const seen = new Uint8Array(ours.length)
  const augment = (r: number): boolean => {
    for (const o of adj[r]) {
      if (seen[o]) {continue}
      seen[o] = 1
      if (matchO[o] === -1 || augment(matchO[o])) {matchO[o] = r; return true}
    }
    return false
  }
  let count = 0
  for (let r = 0; r < refs.length; r++) {
    seen.fill(0)
    if (augment(r)) {count++}
  }
  const pairs: Array<[number, number]> = []
  for (let o = 0; o < ours.length; o++) {if (matchO[o] !== -1) {pairs.push([matchO[o], o])}}
  pairs.sort((a, b) => a[0] - b[0])
  return { count, pairs }
}

const q = (xs: readonly number[], p: number): number => {
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}

/**
 * Порог глубины провала ВЫВОДИТСЯ, не назначается.
 * popP — прогоны, накрывающие ровно одну ref-ноту; popC — накрывающие ≥ 2.
 * `null` при отсутствии зазора: правило не внедряется, красивое число не выдаётся.
 */
export function deriveDipDepth(
  popP: readonly number[],
  popC: readonly number[],
): { depthMax: number; q90C: number; q10P: number; gap: number; nP: number; nC: number } | null {
  if (popP.length < 30 || popC.length < 30) {return null}
  const q90C = q(popC, 0.9)
  const q10P = q(popP, 0.1)
  if (!(q90C < q10P) || !(q90C > 0)) {return null}
  return {
    depthMax: Math.sqrt(q90C * q10P), q90C, q10P, gap: q10P / q90C,
    nP: popP.length, nC: popC.length,
  }
}

export interface SplitCandidate {
  atFrame: number
  timeSec: number
  depth: number
  leftFrames: number
  rightFrames: number
}

/**
 * Кандидаты разреза прогона одной высоты. Константы из движка:
 * minFrames = ceil(minLenSec/dt), минимум на каждую сторону, cap = floor(n/minFrames) − 1.
 */
export function dipSplitCandidates(
  run: readonly GFrame[],
  depthMax: number,
  minLenSec = 0.1,
  dtSec = 1024 / 48000,
): SplitCandidate[] {
  const minFrames = Math.max(1, Math.ceil(minLenSec / dtSec))
  const n = run.length
  const cap = Math.floor(n / minFrames) - 1
  if (cap <= 0 || !(depthMax > 0) || !(dtSec > 0)) {return []}
  const rs = run.map((f) => (typeof f.rms === 'number' ? f.rms : NaN))
  if (rs.some((v) => !Number.isFinite(v))) {return []}
  const med = q(rs, 0.5)
  if (!(med > 0)) {return []}
  const cands: SplitCandidate[] = []
  for (let i = minFrames; i <= n - minFrames; i++) {
    const local = rs.slice(Math.max(0, i - 2), Math.min(n, i + 3))
    if (rs[i] > Math.min(...local)) {continue}
    const depth = rs[i] / med
    if (!(depth < depthMax)) {continue}
    cands.push({ atFrame: i, timeSec: run[i].timeSec, depth, leftFrames: i, rightFrames: n - i })
  }
  cands.sort((a, b) => a.depth - b.depth)
  const taken: SplitCandidate[] = []
  for (const c of cands) {
    if (taken.length >= cap) {break}
    const okLeft = c.atFrame >= minFrames && c.atFrame <= n - minFrames
    const okSep = taken.every((t) => Math.abs(t.atFrame - c.atFrame) >= minFrames)
    if (okLeft && okSep) {taken.push(c)}
  }
  return taken.sort((a, b) => a.atFrame - b.atFrame)
}

export interface GranularityReport {
  refTotal: number
  ourTotal: number
  /** ourTotal − refTotal: знак решает, разрезать или нет */
  balance: number
  pairedGreedy: number
  pairedMax: number
  allocGap: number
  covered: number
  uncovered: number
  consumed: number
  forcedFloor: number
  structureHolds: boolean
}

export function granularityReport(refs: readonly Span[], ours: readonly Span[]): GranularityReport {
  const g = greedyPairs(refs, ours).length
  const m = maxPairs(refs, ours).count
  let covered = 0
  for (const R of refs) {
    const need = c1Need(R.t1 - R.t0)
    if (ours.some((O) => overlapOf(R, O) >= need)) {covered++}
  }
  const uncovered = refs.length - covered
  const consumed = covered - g
  return {
    refTotal: refs.length,
    ourTotal: ours.length,
    balance: ours.length - refs.length,
    pairedGreedy: g,
    pairedMax: m,
    allocGap: m - g,
    covered,
    uncovered,
    consumed,
    forcedFloor: Math.max(0, refs.length - ours.length),
    // Содержательная проверка, а не тождество:
    structureHolds: g <= m && m - g >= 0 && covered >= g,
  }
}
