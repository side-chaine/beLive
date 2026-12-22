import { describe, expect, it } from 'vitest'
import { buildF1Source } from '../../../sandbox702/pitchline/f1-source'
import type { F1Row } from '../../../sandbox702/pitchline/f1-source'
import { toF1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'

const rows: F1Row[] = Array.from({ length: 30 }, (_, i) => ({
  timeSec: i * (1024 / 48000),
  midi: 60,
  midiF: 60.1,
  depth: 0.1,
  amb: 0,
  rms: 0.2,
}))

const identity = {
  trackId: 't1', url: 'blob:x', optionsKey: 'k',
  sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1,
}

describe('MP-F1-02 F1ReferenceInput', () => {
  it('carries contour and identity only', () => {
    const input = toF1ReferenceInput(buildF1Source(rows, identity))
    expect(input.contour.points.length).toBe(rows.length)
    expect(input.identity.sampleRateHz).toBe(48000)
    expect(input).not.toHaveProperty('frames')
  })

  it('keeps authoritative segments', () => {
    const input = toF1ReferenceInput(buildF1Source(rows, identity))
    expect(input.contour.segments.length).toBeGreaterThan(0)
    for (const s of input.contour.segments) {
      expect(s.pointIndexEndExclusive).toBeGreaterThan(s.pointIndexStart)
    }
  })
})
