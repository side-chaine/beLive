// PitchLine · Ф8. Pure hop-cost table. No WAV, no engine, no detector run, no verdict.
// The input frames are treated as the hop A grid; hop B is only interpolated in time.
import { buildContour } from './buildContour'
import type { Frame, Params } from './contract'
import { metrics } from './metrics'

export const HOP_MS_A = 23.2199
export const HOP_MS_B = 11.60995

const MS_PER_SEC = 1000
// Floating-point guard only. Not a musical or cost threshold.
const FRAME_COUNT_EPSILON = 1e-9

export interface HopCostInput {
  hopMsA: number
  hopMsB: number
  costMsPerFrame: number
  bytesPerFrame: number
  params: Params
}

export interface HopCostRow {
  hopMs: number
  frameCount: number
  durationSec: number
  costMs: number
  memoryBytes: number
  inflectionsPerPhrase: number
}

export interface HopCostTable {
  hopA: HopCostRow
  hopB: HopCostRow
  frameRatio: number
}

function hopParams(hopMs: number, params: Params): Params {
  const hopSamples = Math.max(1, Math.round(hopMs / MS_PER_SEC * params.sampleRateHz))
  return { ...params, hopSamples }
}

/** ceil without an off-by-one from binary floating point. */
function frameCountFromDuration(durationMs: number, hopMs: number): number {
  return Math.max(0, Math.ceil(durationMs / hopMs - FRAME_COUNT_EPSILON))
}

function lerp(a: number, b: number, weight: number): number {
  return a + (b - a) * weight
}

function lerpNullable(
  a: number | null | undefined,
  b: number | null | undefined,
  weight: number,
): number | null {
  if (a === null || a === undefined || b === null || b === undefined) return null
  return lerp(a, b, weight)
}

/**
 * Deterministic time interpolation of existing frames. No detector, no audio:
 * numeric fields are lerped, categorical fields come from the nearest frame.
 */
function resampleFrames(
  frames: readonly Frame[],
  frameCountB: number,
  input: HopCostInput,
): Frame[] {
  if (frames.length === 0) return []

  return Array.from({ length: frameCountB }, (_, index) => {
    const tMs = index * input.hopMsB
    const position = tMs / input.hopMsA
    const lowerIndex = Math.min(frames.length - 1, Math.max(0, Math.floor(position)))
    const upperIndex = Math.min(frames.length - 1, lowerIndex + 1)
    const lower = frames[lowerIndex]!
    const upper = frames[upperIndex] ?? lower
    const weight = upperIndex === lowerIndex ? 0 : position - lowerIndex
    const nearest = weight >= 0.5 ? upper : lower
    const tSec = tMs / MS_PER_SEC

    return {
      ...nearest,
      tContent: tSec * input.params.sampleRateHz,
      f0Cents: lerpNullable(lower.f0Cents, upper.f0Cents, weight),
      conf: lerp(lower.conf, upper.conf, weight),
      depth: lerpNullable(lower.depth, upper.depth, weight),
      rms: lerp(lower.rms, upper.rms, weight),
    }
  })
}

function inflectionsOf(frames: readonly Frame[], hopMs: number, params: Params): number {
  return metrics(buildContour(frames, hopParams(hopMs, params))).inflectionsPerPhrase
}

/** Table only: costs, memory and metrics at two hop resolutions. No product verdict. */
export function hopCost(frames: readonly Frame[], input: HopCostInput): HopCostTable {
  if (!(input.hopMsA > 0) || !(input.hopMsB > 0)) {
    throw new RangeError('hopMsA and hopMsB must be positive')
  }
  if (!(input.costMsPerFrame >= 0) || !(input.bytesPerFrame >= 0)) {
    throw new RangeError('costMsPerFrame and bytesPerFrame must be non-negative')
  }

  const durationMs = frames.length * input.hopMsA
  const frameCountA = frames.length
  const frameCountB = frameCountFromDuration(durationMs, input.hopMsB)
  const framesB = resampleFrames(frames, frameCountB, input)

  const row = (hopMs: number, frameCount: number, sourceFrames: readonly Frame[]): HopCostRow => ({
    hopMs,
    frameCount,
    durationSec: durationMs / MS_PER_SEC,
    costMs: frameCount * input.costMsPerFrame,
    memoryBytes: frameCount * input.bytesPerFrame,
    inflectionsPerPhrase: inflectionsOf(sourceFrames, hopMs, input.params),
  })

  return {
    hopA: row(input.hopMsA, frameCountA, frames),
    hopB: row(input.hopMsB, frameCountB, framesB),
    frameRatio: frameCountA === 0
      ? (frameCountB === 0 ? 1 : 0)
      : frameCountB / frameCountA,
  }
}
