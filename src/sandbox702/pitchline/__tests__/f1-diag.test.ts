import { describe, expect, it } from 'vitest'
import type { Contour } from '../contract'
import { f1Diag, f1DiagOnce, resetF1DiagOnce } from '../f1-diag'

function mk(cents: number[], durMs = 200): Contour {
  const points = cents.map((c, i) => ({
    tSec: i * 0.021333, cents: c, conf: 0.9, voiced: true,
  }))
  const notes = cents.map((c, i) => ({
    noteId: `n${i}`,
    tStartSec: i * 0.3,
    tEndSec: i * 0.3 + durMs / 1000,
    pointIndexStart: i,
    pointIndexEndExclusive: i + 1,
    pitchCents: c,
  }))
  return { points, segments: [], notes } as unknown as Contour
}

describe('f1Diag', () => {
  it('empty contour gives zeros', () => {
    const r = f1Diag({ points: [], segments: [], notes: [] } as unknown as Contour)
    expect(r.notes).toBe(0)
    expect(r.octaveOutliers).toBe(0)
    expect(r.maxGapSec).toBe(0)
  })

  it('detects a single octave outlier upward', () => {
    const c = [6000, 6000, 6000, 6000, 6000, 6000, 6000, 7200, 6000, 6000, 6000, 6000, 6000, 6000, 6000]
    const r = f1Diag(mk(c))
    expect(r.octaveOutliers).toBe(1)
    expect(r.octaveUp).toBe(1)
    expect(r.octaveDown).toBe(0)
  })

  it('counts micro notes under 120 ms', () => {
    const r = f1Diag(mk([6000, 6000, 6000, 6000, 6000, 6000, 6000], 100))
    expect(r.microNotes).toBe(7)
  })

  it('once gate reports again after explicit track reset', () => {
    const c = mk([6000, 6000])
    resetF1DiagOnce()
    expect(f1DiagOnce(c)).not.toBeNull()
    expect(f1DiagOnce(c)).toBeNull()
    resetF1DiagOnce()
    expect(f1DiagOnce(c)).not.toBeNull()
  })
})
