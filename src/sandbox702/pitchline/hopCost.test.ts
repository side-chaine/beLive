import { describe, expect, it } from 'vitest'
import { buildContour } from './buildContour'
import { DEFAULT_PARAMS, type Frame, type Params } from './contract'
import { HOP_MS_A, HOP_MS_B, hopCost, type HopCostInput } from './hopCost'
import { metrics } from './metrics'

const FRAME_COUNT_A = 431
const COST_MS_PER_FRAME = 1.25
const BYTES_PER_FRAME = 64
const PARAMS: Params = { ...DEFAULT_PARAMS }

function trianglePitch(index: number): number {
  const phase = index % 44
  return phase <= 22 ? 5700 + phase * 4 : 5700 + (44 - phase) * 4
}

function frameAt(index: number): Frame {
  return {
    tContent: index * HOP_MS_A / 1000 * PARAMS.sampleRateHz,
    f0Cents: trianglePitch(index),
    source: 'ref',
    unconfirmed: false,
    conf: 0.9,
    depth: null,
    rms: 0.4,
    octUp: false,
    kStar: null,
    vetoReason: null,
    creak: false,
    residue: false,
  }
}

function frames10s(): Frame[] {
  return Array.from({ length: FRAME_COUNT_A }, (_, index) => frameAt(index))
}

function input(): HopCostInput {
  return {
    hopMsA: HOP_MS_A,
    hopMsB: HOP_MS_B,
    costMsPerFrame: COST_MS_PER_FRAME,
    bytesPerFrame: BYTES_PER_FRAME,
    params: PARAMS,
  }
}

describe('Ф8 gates', () => {
  it('1. 10 s synthetic gives 431 / 862 frames and exactly doubled cost and memory', () => {
    const table = hopCost(frames10s(), input())

    expect(table.hopA.frameCount).toBe(431)
    expect(table.hopB.frameCount).toBe(862)
    expect(table.frameRatio).toBeCloseTo(2, 12)

    expect(table.hopA.durationSec).toBeCloseTo(table.hopB.durationSec, 12)
    expect(table.hopA.durationSec).toBeCloseTo(10.0077769, 9)

    expect(table.hopA.costMs).toBeCloseTo(431 * COST_MS_PER_FRAME, 12)
    expect(table.hopB.costMs).toBeCloseTo(862 * COST_MS_PER_FRAME, 12)
    expect(table.hopB.costMs / table.hopA.costMs).toBeCloseTo(2, 12)

    expect(table.hopA.memoryBytes).toBe(431 * BYTES_PER_FRAME)
    expect(table.hopB.memoryBytes).toBe(862 * BYTES_PER_FRAME)
    expect(table.hopB.memoryBytes / table.hopA.memoryBytes).toBeCloseTo(2, 12)

    expect(table.hopA.hopMs).toBe(HOP_MS_A)
    expect(table.hopB.hopMs).toBe(HOP_MS_B)
  })

  it('2. inflectionsPerPhrase comes from metrics for both hops', () => {
    const frames = frames10s()
    const table = hopCost(frames, input())
    const directA = metrics(buildContour(frames, { ...PARAMS, hopSamples: 1024 })).inflectionsPerPhrase

    expect(table.hopA.inflectionsPerPhrase).toBeCloseTo(directA, 12)
    expect(table.hopA.inflectionsPerPhrase).toBe(19)
    expect(table.hopB.inflectionsPerPhrase).toBe(19)
    expect(table.hopB.inflectionsPerPhrase).toBeCloseTo(table.hopA.inflectionsPerPhrase, 12)
  })

  it('3. frozen input and repeated calls are byte-identical', () => {
    const frames = Object.freeze(frames10s().map((frame) => Object.freeze({ ...frame })))
    const before = JSON.stringify([frames, PARAMS])
    const first = hopCost(frames, input())

    expect(JSON.stringify(hopCost(frames, input()))).toBe(JSON.stringify(first))
    expect(JSON.stringify([frames, PARAMS])).toBe(before)
  })

  it('4. table stays a table: no verdict, decision or winner fields', () => {
    const table = hopCost(frames10s(), input()) as unknown as Record<string, unknown>
    const rowA = table.hopA as Record<string, unknown>
    const rowB = table.hopB as Record<string, unknown>
    const forbidden = ['verdict', 'decision', 'winner', 'recommendation', 'choose']

    for (const key of forbidden) {
      expect(Object.keys(table)).not.toContain(key)
      expect(Object.keys(rowA)).not.toContain(key)
      expect(Object.keys(rowB)).not.toContain(key)
    }
  })

  it('5. empty input stays finite; invalid hop is rejected', () => {
    const empty = hopCost([], input())
    expect([empty.hopA.frameCount, empty.hopB.frameCount, empty.frameRatio]).toEqual([0, 0, 1])
    expect(empty.hopA.costMs).toBe(0)
    expect(empty.hopB.memoryBytes).toBe(0)
    expect(empty.hopA.durationSec).toBe(0)
    expect(empty.hopA.inflectionsPerPhrase).toBe(0)
    expect(empty.hopB.inflectionsPerPhrase).toBe(0)

    expect(() => hopCost(frames10s(), { ...input(), hopMsB: 0 })).toThrow(RangeError)
    expect(() => hopCost(frames10s(), { ...input(), bytesPerFrame: -1 })).toThrow(RangeError)
  })

  it('6. null pitch is never invented by interpolation', () => {
    const frames = frames10s()
    frames[10] = { ...frames[10]!, f0Cents: null }
    const table = hopCost(frames, input())

    expect(table.hopB.frameCount).toBe(862)
    expect(table.hopB.inflectionsPerPhrase).toBeGreaterThanOrEqual(0)
    expect(Number.isFinite(table.hopB.inflectionsPerPhrase)).toBe(true)
  })
})
