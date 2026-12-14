import { describe, expect, it } from 'vitest'
import { f1OwnView } from '../PitchCanvas'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'

const identity = {
  trackId: 't1', url: 'blob:x', optionsKey: 'k',
  sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1,
}

const input = (points: { tSec: number; cents: number | null; voiced: boolean }[]): F1ReferenceInput => ({
  contour: {
    points: points.map((p) => ({ ...p, conf: 1 })),
    segments: [],
    notes: [],
  },
  identity,
})

describe('f1OwnView', () => {
  it('empty contour falls back to a default view', () => {
    expect(f1OwnView(input([]))).toEqual({ w0: 0, w1: 1, lo: 0, hi: 1200 })
  })

  it('spans the contour time and pads cents by 100', () => {
    const points = [2, 2.5, 3, 3.5, 4].map((tSec, i) => ({ tSec, cents: 6000 + i * 50, voiced: true }))
    expect(f1OwnView(input(points))).toEqual({ w0: 2, w1: 4, lo: 5900, hi: 6300 })
  })

  it('single point still gets a one-second window', () => {
    const v = f1OwnView(input([{ tSec: 5, cents: 4400, voiced: true }]))
    expect(v.w0).toBe(5)
    expect(v.w1).toBe(6)
  })
})
