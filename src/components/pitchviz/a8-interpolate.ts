// 702 · R4.3 witness-bounded interpolation. Render-only A/B (?a8interp=1).
// Заполняет ступеньки офлайн-контура, который пришёл как midi*100 (100¢ grid).
// НЕ меняет данные, coverage, partition и счётчики — только копии кадров для paint().
// Candidate принимается только если он лежит в объединении ячеек измеренных кадров,
// то есть не превращается в дорисовку cross-note.

import type { Frame } from './contract'

export interface InterpOptions {
  /** радиус в кадрах; 2 кадра ≈ ±46 ms при dt 0.023197 s */
  radius?: number
  /** не интерполировать через скачок больше этого числа центов */
  maxStepCents?: number
}

export interface InterpStats {
  frames: number
  voiced: number
  interpolated: number
  rejectedByWitness: number
  rejectedByStep: number
}

type Cell = readonly [number, number]

const cellOf = (v: number): Cell => [v - 50, v + 50]

const inUnion = (value: number, cells: readonly Cell[]): boolean => {
  if (cells.length === 0) return false
  const sorted = [...cells].sort((a, b) => a[0] - b[0])
  let lo = sorted[0][0]
  let hi = sorted[0][1]
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i][0] <= hi + 1e-9) {
      hi = Math.max(hi, sorted[i][1])
    } else {
      if (value >= lo - 1e-9 && value <= hi + 1e-9) return true
      lo = sorted[i][0]
      hi = sorted[i][1]
    }
  }
  return value >= lo - 1e-9 && value <= hi + 1e-9
}

export function interpolateQuantizedFrames(
  frames: readonly Frame[],
  options: InterpOptions = {},
): { frames: Frame[]; stats: InterpStats } {
  const radius = Math.max(1, Math.round(options.radius ?? 2))
  const maxStep = Math.max(50, options.maxStepCents ?? 150)
  const stats: InterpStats = {
    frames: frames.length,
    voiced: 0,
    interpolated: 0,
    rejectedByWitness: 0,
    rejectedByStep: 0,
  }

  const out = frames.map((f, i) => {
    const center = f.f0Cents
    if (center === null || !Number.isFinite(center)) return f
    stats.voiced += 1

    let sum = 0
    let weightSum = 0
    const cells: Cell[] = []
    let stepRejected = 0

    for (let k = -radius; k <= radius; k += 1) {
      const j = i + k
      if (j < 0 || j >= frames.length) continue
      const v = frames[j].f0Cents
      if (v === null || !Number.isFinite(v)) continue
      if (Math.abs(v - center) > maxStep) { stepRejected += 1; continue }
      const weight = radius + 1 - Math.abs(k)
      sum += v * weight
      weightSum += weight
      cells.push(cellOf(v))
    }

    if (stepRejected > 0) stats.rejectedByStep += 1
    if (weightSum === 0) return f

    const candidate = sum / weightSum
    if (!inUnion(candidate, cells)) { stats.rejectedByWitness += 1; return f }
    if (Math.abs(candidate - center) < 1e-9) return f

    stats.interpolated += 1
    return { ...f, f0Cents: candidate }
  })

  return { frames: out, stats }
}
