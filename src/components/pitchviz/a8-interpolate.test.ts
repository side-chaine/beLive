import { describe, expect, it } from 'vitest'
import { interpolateQuantizedFrames } from './a8-interpolate'
import type { Frame } from './contract'

const frames = (vals: readonly (number | null)[]): Frame[] => vals.map((v, i) => ({
  tContent: i * 23,
  f0Cents: v,
  conf: v === null ? 0 : 1,
  rms: 0.1,
  source: 'ref',
  analyzed: v !== null,
  voiced: v !== null,
  unconfirmed: false,
}) as Frame)

describe('A8 witness-bounded interpolation · render-only', () => {
  it('сглаживает соседние полутоны внутри объединения ячеек', () => {
    const src = frames([6000, 6000, 6100, 6100, 6000])
    const { frames: out, stats } = interpolateQuantizedFrames(src)
    expect(stats.voiced).toBe(5)
    expect(stats.interpolated).toBeGreaterThan(0)
    for (const f of out) {
      if (f.f0Cents === null) continue
      expect(f.f0Cents).toBeGreaterThanOrEqual(5950 - 1e-9)
      expect(f.f0Cents).toBeLessThanOrEqual(6150 + 1e-9)
    }
  })

  it('не дорисовывает cross-note 60/62', () => {
    const src = frames([6000, 6000, 6200, 6200, 6000])
    const { frames: out, stats } = interpolateQuantizedFrames(src)
    expect(out[2].f0Cents).toBe(6200)
    expect(stats.rejectedByStep).toBeGreaterThan(0)
  })

  it('ровный контур не трогает', () => {
    const src = frames([6000, 6000, 6000, 6000, 6000])
    const { frames: out, stats } = interpolateQuantizedFrames(src)
    expect(stats.interpolated).toBe(0)
    expect(out.map(f => f.f0Cents)).toEqual(src.map(f => f.f0Cents))
  })
})
