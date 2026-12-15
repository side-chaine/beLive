// pitch/derive-theta.ts · θ выводится или отказывает. Ранжир детерминированный.
export interface ThetaRow {
  theta: number
  matched: number
  octResidual: number
  fixed: number
  broken: number
  /** matched_after − matched_before по каждому стему; без него вывода нет. */
  perStemDelta: readonly number[] | null
}
export interface ThetaChoice { theta: number; plateau: number[]; matched: number; octResidual: number; ratio: number }
export type ThetaRefusal = 'empty-grid' | 'no-per-stem' | 'stem-drop' | 'empty-plateau' | 'no-positive-ratio'

const PLATEAU_MATCHED_KEEP = 0.99   // ≥99 % максимума matched
const PLATEAU_OCT_SLACK = 1.15      // ≤115 % минимума остатка

export function deriveTheta(
  rows: readonly ThetaRow[],
  stems = 9,
): { choice: ThetaChoice | null; refusal: ThetaRefusal | null } {
  const fail = (r: ThetaRefusal) => ({ choice: null, refusal: r })
  if (rows.length === 0) return fail('empty-grid')
  for (const r of rows) {
    if (r.perStemDelta === null || r.perStemDelta.length !== stems) return fail('no-per-stem')
    if (r.perStemDelta.some((d) => d < 0)) return fail('stem-drop')
  }
  const mx = Math.max(...rows.map((r) => r.matched))
  const mn = Math.min(...rows.map((r) => r.octResidual))
  const plate = rows.filter((r) => r.matched >= PLATEAU_MATCHED_KEEP * mx && r.octResidual <= PLATEAU_OCT_SLACK * mn)
  if (plate.length === 0) return fail('empty-plateau')
  const rank = plate.slice().sort((a, b) =>
    b.matched - a.matched || a.octResidual - b.octResidual || a.broken - b.broken ||
    (b.fixed / Math.max(1, b.broken)) - (a.fixed / Math.max(1, a.broken)) || a.theta - b.theta)
  const w = rank[0] as ThetaRow
  const ratio = w.broken > 0 ? w.fixed / w.broken : Infinity
  if (!(ratio > 1)) return fail('no-positive-ratio')
  return {
    choice: { theta: w.theta, plateau: plate.map((r) => r.theta).sort((a, b) => a - b),
              matched: w.matched, octResidual: w.octResidual, ratio },
    refusal: null,
  }
}
