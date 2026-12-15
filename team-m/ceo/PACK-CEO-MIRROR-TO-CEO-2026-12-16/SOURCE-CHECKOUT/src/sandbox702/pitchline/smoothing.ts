import { diagnosticValue } from './dev-diagnostics'

export type SmoothMode = 'median3' | 'despike'

const DESPIKE_WINDOW_RADIUS = 3
const DESPIKE_TOL_CENTS = 150

/** DEV-only comparison switch. Product default is despike. */
export function readSmoothMode(dev: boolean, params: URLSearchParams | null): SmoothMode {
  const raw = diagnosticValue(dev, params, 'smooth')
  return raw === 'median3' || raw === 'despike' ? raw : 'despike'
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] as number
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
}

/**
 * Render-only smoothing for one voiced frame inside a note.
 * median3 = legacy behavior, kept for DEV A/B.
 * despike = replace only a frame that deviates from the 7-frame median by >150 cents.
 */
export function smoothCents(
  cs: readonly number[],
  i: number,
  anchorCents: number,
  mode: SmoothMode,
): number {
  const b = cs[i] as number
  if (mode === 'median3') {
    const a = i > 0 ? (cs[i - 1] as number) : anchorCents
    const c = i + 1 < cs.length ? (cs[i + 1] as number) : anchorCents
    return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
  }

  const windowValues: number[] = []
  for (let k = -DESPIKE_WINDOW_RADIUS; k <= DESPIKE_WINDOW_RADIUS; k += 1) {
    const j = i + k
    windowValues.push(j >= 0 && j < cs.length ? (cs[j] as number) : anchorCents)
  }
  const med = median(windowValues)
  return Math.abs(b - med) > DESPIKE_TOL_CENTS ? med : b
}
