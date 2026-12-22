import { describe, expect, it } from 'vitest'
import { createSessionViewport, unionRanges } from '../session-viewport'

const base = {
  nowSec: 0,
  tMax: 100,
  level: 'line' as const,
  referenceRange: null as [number, number] | null,
  voiceRange: null as [number, number] | null,
  dtSec: 0.016,
}

describe('session-viewport · T4.1', () => {
  it('whole mode returns the full track window', () => {
    const vp = createSessionViewport()
    vp.requestMode('whole', 'line')
    vp.tick({ ...base, tMax: 10, referenceRange: [5000, 5100] })
    const w = vp.getWindow()
    expect(w).not.toBeNull()
    expect(w!.w0).toBeCloseTo(-0.3, 6)
    expect(w!.w1).toBeCloseTo(10.3, 6)
  })

  it('practice mode anchors now at 40%', () => {
    const vp = createSessionViewport()
    vp.requestMode('practice', 'line')
    vp.tick({ ...base, nowSec: 5, tMax: 100, referenceRange: [5000, 5100] })
    const w = vp.getWindow()!
    expect(w.w0).toBeCloseTo(5 - 8 * 0.4, 6)
    expect(w.w1).toBeCloseTo(5 - 8 * 0.4 + 8, 6)
  })

  it('both layers unavailable gives null window', () => {
    const vp = createSessionViewport()
    vp.tick({ ...base, referenceRange: null, voiceRange: null })
    expect(vp.getWindow()).toBeNull()
    expect(vp.getTarget()).toBeNull()
  })

  it('voice-only fallback does not keep old reference vertical', () => {
    const vp = createSessionViewport()
    vp.tick({ ...base, referenceRange: [6000, 6200], voiceRange: null })
    expect(vp.getTarget()!.lo).toBe(6000)
    expect(vp.getTarget()!.hi).toBe(6200)
    vp.tick({ ...base, referenceRange: null, voiceRange: [5000, 5100] })
    const t = vp.getTarget()!
    expect(t.lo).toBe(5000)
    expect(t.hi).toBe(5200)
    // старое эталонное окно (~6000) не удержано: view тянется к голосу
    expect(vp.getWindow()!.lo).toBeLessThan(6000)
  })

  it('presentation emptiness governs availability, not legacy ref', () => {
    // policy-level: viewport получает referenceRange=null, voiceRange=[...] →
    // окно строится по voice; legacy ref с blind сюда НЕ передаётся
    const vp = createSessionViewport()
    vp.tick({ ...base, referenceRange: null, voiceRange: [5000, 5100] })
    expect(vp.getWindow()).not.toBeNull()
    expect(vp.getTarget()!.lo).toBe(5000)
  })

  it('setSurface does not reset the window', () => {
    const vp = createSessionViewport()
    vp.tick({ ...base, nowSec: 5, referenceRange: [5000, 5100] })
    const before = vp.getWindow()
    vp.setSurface('wholeSong')
    vp.tick({ ...base, nowSec: 5, referenceRange: [5000, 5100], dtSec: 0 })
    expect(vp.getWindow()).toEqual(before)
  })

  it('reset clears state', () => {
    const vp = createSessionViewport()
    vp.tick({ ...base, nowSec: 5, referenceRange: [5000, 5100] })
    expect(vp.getWindow()).not.toBeNull()
    vp.reset()
    expect(vp.getWindow()).toBeNull()
    expect(vp.getTarget()).toBeNull()
  })

  it('focusAt positions t at 40% and holds across ticks', () => {
    const vp = createSessionViewport()
    vp.requestMode('practice', 'line')
    vp.focusAt(10)
    vp.tick({ ...base, nowSec: 100, referenceRange: [5000, 5100] })
    const w1 = vp.getWindow()!
    expect(w1.w0).toBeCloseTo(10 - 8 * 0.4, 6)
    vp.tick({ ...base, nowSec: 120, referenceRange: [5000, 5100] })
    expect(vp.getWindow()!.w0).toBeCloseTo(w1.w0, 6)
  })

  it('pin survives setSurface and requestMode', () => {
    const vp = createSessionViewport()
    vp.focusAt(10); vp.setSurface('wholeSong'); vp.requestMode('practice', 'line')
    expect(vp.isPinned()).toBe(true)
  })

  it('clearPin resumes follow', () => {
    const vp = createSessionViewport()
    vp.requestMode('practice', 'line'); vp.focusAt(10)
    vp.tick({ ...base, nowSec: 100, referenceRange: [5000, 5100] })
    vp.clearPin()
    vp.tick({ ...base, nowSec: 5, referenceRange: [5000, 5100], dtSec: 1 })
    expect(vp.getWindow()!.w0).toBeCloseTo(5 - 8 * 0.4, 1)
  })

  it('reset clears pin', () => {
    const vp = createSessionViewport()
    vp.focusAt(10); vp.reset()
    expect(vp.isPinned()).toBe(false)
  })

  it('whole mode keeps the whole window even with pin', () => {
    const vp = createSessionViewport()
    vp.requestMode('whole', 'line'); vp.focusAt(10)
    vp.tick({ ...base, tMax: 50, referenceRange: [5000, 5100] })
    expect(vp.getWindow()!.w0).toBeCloseTo(-0.3, 6)
    expect(vp.getWindow()!.w1).toBeCloseTo(50.3, 6)
  })

  it('focusAt in whole mode becomes effective after switching to practice', () => {
    const vp = createSessionViewport()
    vp.requestMode('whole', 'line')
    vp.tick({ ...base, tMax: 50, referenceRange: [5000, 5100] })
    vp.focusAt(10)
    vp.requestMode('practice', 'line')
    vp.tick({ ...base, nowSec: 100, tMax: 50, referenceRange: [5000, 5100] })
    expect(vp.isPinned()).toBe(true)
    expect(vp.getWindow()!.w0).toBeCloseTo(10 - 8 * 0.4, 6)
    expect(vp.getWindow()!.w1).toBeCloseTo(10 - 8 * 0.4 + 8, 6)
  })

  it('C-05: unionRanges merges all displayed sources', () => {
    expect(unionRanges([0, 100], null, [50, 200])).toEqual([0, 200])
    expect(unionRanges(null, null)).toBeNull()
    expect(unionRanges([10, 20])).toEqual([10, 20])
  })
})
