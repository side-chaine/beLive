import { describe, expect, it } from 'vitest'
import { toPresentation } from '../useLivePitchFeed'
import type { Frame, Source, VoiceFrame } from '../contract'

function frame(tContent: number, source: Source): Frame {
  return {
    tContent, f0Cents: source === 'none' ? null : 6900, source, unconfirmed: false,
    conf: 0.5, depth: null, rms: 0.1, octUp: false, kStar: null,
    vetoReason: null, creak: false, residue: false,
  }
}

function voice(tContent: number): VoiceFrame {
  return {
    tContent, f0Cents: 7000, conf: 0.6, octUp: false, kStar: null,
    vetoReason: null, rms: 0.2,
  }
}

const times = (frames: readonly { tContent: number }[]): number[] => frames.map((f) => f.tContent)

describe('toPresentation', () => {
  it('moves blind ref frames into voice, keeping ref order', () => {
    const ref = [frame(1, 'blind'), frame(2, 'ref'), frame(3, 'blind')]
    const res = toPresentation(ref, [])
    expect(times(res.ref)).toEqual([2])
    expect(times(res.voice)).toEqual([1, 3])
  })

  it('merges with existing bridge voice by tContent', () => {
    const ref = [frame(1, 'blind'), frame(3, 'blind')]
    const res = toPresentation(ref, [voice(2.5)])
    expect(times(res.voice)).toEqual([1, 2.5, 3])
  })

  it('returns the same arrays when there is no blind ref', () => {
    const ref = [frame(1, 'ref'), frame(2, 'none')]
    const existing = [voice(3)]
    const res = toPresentation(ref, existing)
    expect(res.ref).toBe(ref)
    expect(res.voice).toBe(existing)
  })

  it('does not mutate the input ref', () => {
    const ref = [frame(1, 'blind'), frame(2, 'ref')]
    toPresentation(ref, [])
    expect(ref).toHaveLength(2)
    expect(ref.some((f) => f.source === 'blind')).toBe(true)
  })

  it('keeps non-blind sources untouched', () => {
    const ref = [frame(1, 'ref'), frame(2, 'none'), frame(3, 'blind')]
    const res = toPresentation(ref, [])
    expect(res.ref.map((f) => f.source)).toEqual(['ref', 'none'])
    expect(times(res.ref)).toEqual([1, 2])
  })
})
