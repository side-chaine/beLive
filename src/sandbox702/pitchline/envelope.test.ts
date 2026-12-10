import { describe, expect, it } from 'vitest'
import type { Frame } from './contract'
import { envelope, envelopeColumnSec, type EnvelopeScale } from './envelope'

const SAMPLE_RATE_HZ = 44100
const HOP_SAMPLES = 1024

function frame(index: number, rms: number): Frame {
  return {
    tContent: index * HOP_SAMPLES,
    f0Cents: 5700,
    source: 'ref',
    unconfirmed: false,
    conf: 0.9,
    depth: null,
    rms,
    octUp: false,
    kStar: 0,
    vetoReason: null,
    creak: false,
    residue: false,
  }
}

function at(timeSec: number, rms: number): Frame {
  return { ...frame(0, rms), tContent: Math.round(timeSec * SAMPLE_RATE_HZ) }
}

function run(scale: EnvelopeScale = 'linear') {
  return (frames: readonly Frame[], range: readonly [number, number], width: number) =>
    envelope(frames, range, width, SAMPLE_RATE_HZ, scale)
}

describe('Ф3 gates', () => {
  it('1. every column with frames is filled; output is two Float32Array(width)', () => {
    const frames = Array.from({ length: 50 }, (_, i) => frame(i, 0.5))
    const framesFrozen = Object.freeze(frames.map((item) => Object.freeze({ ...item })))
    const result = run()(framesFrozen, [0, 1], 10)
    expect(result.min).toBeInstanceOf(Float32Array)
    expect(result.max).toBeInstanceOf(Float32Array)
    expect(result.min).toHaveLength(10)
    expect(result.max).toHaveLength(10)
    for (let i = 0; i < 10; i += 1) {
      expect(result.min[i]).toBeCloseTo(0.5, 6)
      expect(result.max[i]).toBeCloseTo(0.5, 6)
    }
  })

  it('2. an empty column is exactly 0/0', () => {
    const frames = [at(0.05, 0.8), at(0.55, 0.8)]
    const result = run()(frames, [0, 1], 10)
    expect(result.min[0]).toBeCloseTo(0.8, 6)
    expect(result.max[0]).toBeCloseTo(0.8, 6)
    expect(result.min[5]).toBeCloseTo(0.8, 6)
    expect(result.max[5]).toBeCloseTo(0.8, 6)
    for (const column of [1, 2, 3, 4, 6, 7, 8, 9]) {
      expect([result.min[column], result.max[column]]).toEqual([0, 0])
    }
  })

  it('3. peak-hold keeps min and max, never an average', () => {
    const frames = [at(0.01, 0.1), at(0.02, 0.9), at(0.03, 0.2)]
    const result = run()(frames, [0, 0.1], 1)
    expect(result.min[0]).toBeCloseTo(0.1, 6)
    expect(result.max[0]).toBeCloseTo(0.9, 6)
    expect(result.max[0]).not.toBeCloseTo((0.1 + 0.9 + 0.2) / 3, 6)
  })

  it('4. a one-frame spike survives 30 s compressed into 200 px', () => {
    const durationSec = 30
    const width = 200
    const frames: Frame[] = []
    for (let i = 0; i * HOP_SAMPLES < durationSec * SAMPLE_RATE_HZ; i += 1) {
      frames.push(frame(i, 0.1))
    }
    const spike = frame(Math.floor((15 * SAMPLE_RATE_HZ) / HOP_SAMPLES), 1)
    frames[Math.floor((15 * SAMPLE_RATE_HZ) / HOP_SAMPLES)] = spike

    const result = run()(frames, [0, durationSec], width)
    const columnSec = envelopeColumnSec([0, durationSec], width)
    const spikeColumn = Math.floor((spike.tContent / SAMPLE_RATE_HZ) / columnSec)
    expect(result.max[spikeColumn]).toBeCloseTo(1, 6)
    for (let i = 0; i < width; i += 1) {
      if (i === spikeColumn) continue
      expect(result.max[i]!).toBeLessThanOrEqual(0.100001)
    }
    expect(result.max[spikeColumn]! - Math.max(...Array.from(result.max).filter((_, i) => i !== spikeColumn)))
      .toBeGreaterThan(0.8)
  })

  it('5. linear, sqrt and log scales map rms monotonically to 0..1', () => {
    const frames = [at(0.01, 0.25)]
    const range: [number, number] = [0, 0.1]
    expect(run('linear')(frames, range, 1).max[0]).toBeCloseTo(0.25, 6)
    expect(run('sqrt')(frames, range, 1).max[0]).toBeCloseTo(0.5, 6)
    expect(run('log')(frames, range, 1).max[0]).toBeCloseTo(Math.log2(1.25), 6)
    for (const scale of ['linear', 'sqrt', 'log'] as const) {
      const result = run(scale)(frames, range, 1)
      expect(result.min[0]).toBeCloseTo(result.max[0]!, 6)
      expect(result.max[0]!).toBeGreaterThanOrEqual(0)
      expect(result.max[0]!).toBeLessThanOrEqual(1)
    }
  })

  it('6. 30 s of frames costs under 2 ms', () => {
    const frames: Frame[] = []
    for (let i = 0; i * HOP_SAMPLES < 30 * SAMPLE_RATE_HZ; i += 1) {
      frames.push(frame(i, 0.1 + (i % 7) * 0.01))
    }
    const range: [number, number] = [0, 30]
    const times: number[] = []
    for (let pass = 0; pass < 5; pass += 1) {
      const started = performance.now()
      envelope(frames, range, 200, SAMPLE_RATE_HZ, 'linear')
      times.push(performance.now() - started)
    }
    expect(Math.min(...times)).toBeLessThan(2)
  })
})
