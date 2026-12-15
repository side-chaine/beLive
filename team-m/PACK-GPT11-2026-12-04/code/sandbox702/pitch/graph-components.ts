/**
 * 702 · 01.12 · регион = компонента связности графа допустимости (Gwen_iss_2, раунд 10).
 *
 * Заменяет выдуманное окно ±2 с: компонента определена самим отношением перекрытия,
 * не содержит параметра и не может быть подогнана под результат.
 *
 * Отвечает на вопрос, который баланс по треку не различает: в регионе, где наши
 * ноты свободны, нужно ПЕРЕСТАНОВИТЬ границы; где свободных нет — РЕЗАТЬ.
 * points-of-authority показывает первый случай: consumedFloor = 0 при consumed = 85.
 *
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */
import { admissibility, maxPairs, type Span } from './granularity'

export interface ComponentRow {
  id: number
  refs: number
  ours: number
  matched: number
  /** refs − matched: эталонов в регионе не спарено */
  deficiency: number
  /** ours − matched: свободных наших нот в регионе */
  spare: number
  verdict: 'split' | 're-time' | 'clean'
}

export interface GraphComponentsResult {
  components: ComponentRow[]
  splitNeeded: number
  reTimeable: number
  isolatedOurs: number
}

export function graphComponents(refs: readonly Span[], ours: readonly Span[]): GraphComponentsResult {
  const adj = admissibility(refs, ours)
  const total = refs.length + ours.length
  const parent = new Int32Array(total)
  for (let i = 0; i < total; i++) {parent[i] = i}
  const find = (x: number): number => {
    while (parent[x] !== x) {parent[x] = parent[parent[x]]; x = parent[x]}
    return x
  }
  const uni = (a: number, b: number): void => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) {parent[rb] = ra}
  }
  for (let r = 0; r < refs.length; r++) {
    for (const o of adj[r]) {uni(r, refs.length + o)}
  }

  const matched = maxPairs(refs, ours).pairs
  const mBy = new Map<number, number>()
  for (const [r] of matched) {
    const k = find(r)
    mBy.set(k, (mBy.get(k) ?? 0) + 1)
  }

  const R = new Map<number, number>()
  const O = new Map<number, number>()
  for (let r = 0; r < refs.length; r++) {
    const k = find(r)
    R.set(k, (R.get(k) ?? 0) + 1)
  }
  let isolatedOurs = 0
  for (let o = 0; o < ours.length; o++) {
    const k = find(refs.length + o)
    if (adj.every((row) => !row.includes(o))) {isolatedOurs++; continue}
    O.set(k, (O.get(k) ?? 0) + 1)
  }

  const components: ComponentRow[] = []
  let id = 0
  let splitNeeded = 0
  let reTimeable = 0
  for (const [k, rc] of R) {
    const oc = O.get(k) ?? 0
    const mc = mBy.get(k) ?? 0
    const deficiency = rc - mc
    const spare = oc - mc
    const verdict: ComponentRow['verdict'] =
      deficiency === 0 ? 'clean' : spare > 0 ? 're-time' : 'split'
    if (verdict === 'split') {splitNeeded += deficiency}
    if (verdict === 're-time') {reTimeable += Math.min(deficiency, spare)}
    components.push({ id: id++, refs: rc, ours: oc, matched: mc, deficiency, spare, verdict })
  }
  components.sort((a, b) => b.deficiency - a.deficiency || a.id - b.id)
  return { components, splitNeeded, reTimeable, isolatedOurs }
}
