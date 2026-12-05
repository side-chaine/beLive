// PitchLine · Ф3. Loudness envelope only: peak-hold per pixel column, no drawing.
// The only import is our own contract. One pass over frames, one pass over columns.
import type { Frame } from './contract'

export type EnvelopeScale = 'linear' | 'sqrt' | 'log'

export interface Envelope {
  /** Lower peak-hold per column, 0 for an empty column. */
  min: Float32Array
  /** Upper peak-hold per column, 0 for an empty column. */
  max: Float32Array
}

function mapValue(rms: number, scale: EnvelopeScale): number {
  const bounded = Math.min(1, Math.max(0, rms))
  if (scale === 'sqrt') return Math.sqrt(bounded)
  if (scale === 'log') return Math.log2(1 + bounded)
  return bounded
}

/**
 * Aggregate frame.rms into pxWidth columns over tRangeSec.
 * tContent is a sample clock: tSec = tContent / sampleRateHz.
 * Empty columns stay 0/0; columns with frames never do.
 */
export function envelope(
  frames: readonly Frame[],
  tRangeSec: readonly [number, number],
  pxWidth: number,
  sampleRateHz: number,
  scale: EnvelopeScale,
): Envelope {
  const width = Math.max(0, Math.floor(pxWidth))
  const result: Envelope = {
    min: new Float32Array(width),
    max: new Float32Array(width),
  }
  const [fromSec, toSec] = tRangeSec
  if (width === 0 || !(toSec > fromSec) || !(sampleRateHz > 0)) return result

  const durationSec = toSec - fromSec
  const columnsSec = durationSec / width
  const lower = new Float32Array(width).fill(Number.POSITIVE_INFINITY)
  const upper = new Float32Array(width).fill(Number.NEGATIVE_INFINITY)

  for (const frame of frames) {
    const tSec = frame.tContent / sampleRateHz
    if (tSec < fromSec || tSec >= toSec) continue
    const column = Math.floor((tSec - fromSec) / columnsSec)
    if (column < 0 || column >= width) continue

    const value = mapValue(frame.rms, scale)
    if (value < lower[column]!) lower[column] = value
    if (value > upper[column]!) upper[column] = value
  }

  for (let i = 0; i < width; i += 1) {
    if (!Number.isFinite(lower[i]!)) continue
    result.min[i] = lower[i]!
    result.max[i] = upper[i]!
  }

  return result
}

/** Seconds per pixel column, exposed so adapters can align exactly the same grid. */
export function envelopeColumnSec(
  tRangeSec: readonly [number, number],
  pxWidth: number,
): number {
  const [fromSec, toSec] = tRangeSec
  const width = Math.max(0, Math.floor(pxWidth))
  return width === 0 || !(toSec > fromSec) ? 0 : (toSec - fromSec) / width
}
