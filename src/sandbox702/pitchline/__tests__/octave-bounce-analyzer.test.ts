import { describe, expect, it } from 'vitest'
import { analyzeOctaveBounces, buildBounceExport, BOUNCE_PARAMS } from '../octave-bounce-analyzer'
import type { Contour, ContourPoint } from '../contract'

const HOP = 1024 / 48000

function pt(i: number, midi: number | null): ContourPoint {
  return { tSec: i * HOP, cents: midi === null ? null : midi * 100, conf: 1, voiced: midi !== null }
}

function contour(points: ContourPoint[]): Contour {
  return { points, segments: [], notes: [] }
}

describe('octave-bounce-analyzer (sandbox)', () => {
  it('detects a short 6-frame octave-down bounce (canonical VJ-core)', () => {
    const pts: ContourPoint[] = []
    let i = 0
    for (; i < 40; i += 1) pts.push(pt(i, 50))
    for (; i < 46; i += 1) pts.push(pt(i, 38))
    for (; i < 86; i += 1) pts.push(pt(i, 50))
    const a = analyzeOctaveBounces(contour(pts))
    expect(a.events).toHaveLength(1)
    const e = a.events[0]!
    expect(e.direction).toBe('down')
    expect(e.frames).toBe(6)
    expect(e.source).toBe('frame')
    expect(e.tStart).toBeCloseTo(40 * HOP, 6)
    expect(e.durationMs).toBeCloseTo(6 * HOP * 1000, 3)
    expect(e.deltaSemitones).toBeCloseTo(-12, 6)
    expect(e.pcDelta).toBe(0)
    expect(e.id).toBe('E1')
    expect(e.seriesId).toBe('S1')
  })

  it('groups nearby bounces into a series and separates distant ones', () => {
    const pts: ContourPoint[] = []
    let i = 0
    const add = (n: number, midi: number): void => { for (let k = 0; k < n; k += 1) pts.push(pt(i++, midi)) }
    add(40, 50)
    add(6, 38)      // bounce 1 at ~0.85 s
    add(20, 50)     // gap ~0.43 s -> same series
    add(6, 38)      // bounce 2 at ~1.4 s
    add(140, 50)    // gap ~3 s -> new series
    add(6, 38)      // bounce 3
    add(40, 50)
    const a = analyzeOctaveBounces(contour(pts))
    expect(a.events.length).toBe(3)
    expect(a.events.map((e) => e.seriesId)).toEqual(['S1', 'S1', 'S2'])
    expect(a.series.map((s) => s.count)).toEqual([2, 1])
  })

  it('ignores a long octave move (run > Lmax)', () => {
    const pts: ContourPoint[] = []
    let i = 0
    for (; i < 40; i += 1) pts.push(pt(i, 50))
    for (; i < 60; i += 1) pts.push(pt(i, 38))
    for (; i < 100; i += 1) pts.push(pt(i, 50))
    const a = analyzeOctaveBounces(contour(pts))
    expect(a.events).toHaveLength(0)
  })

  it('ignores a small non-octave dip', () => {
    const pts: ContourPoint[] = []
    let i = 0
    for (; i < 40; i += 1) pts.push(pt(i, 50))
    for (; i < 46; i += 1) pts.push(pt(i, 43))
    for (; i < 86; i += 1) pts.push(pt(i, 50))
    expect(analyzeOctaveBounces(contour(pts)).events).toHaveLength(0)
  })

  it('export carries ms, duration, series and frozen params', () => {
    const pts: ContourPoint[] = []
    let i = 0
    for (; i < 40; i += 1) pts.push(pt(i, 50))
    for (; i < 46; i += 1) pts.push(pt(i, 38))
    for (; i < 86; i += 1) pts.push(pt(i, 50))
    const a = analyzeOctaveBounces(contour(pts))
    const exp = buildBounceExport(a, { trackId: 't1', algorithmVersion: 'f1-v2-test', optionsKey: 'k' }) as Record<string, unknown>
    expect(exp.schema).toBe('pitchline-bounces-v1')
    expect(exp.params).toEqual(BOUNCE_PARAMS)
    const ev = (exp.events as Array<Record<string, unknown>>)[0]!
    expect(ev.tStart).toBeCloseTo(0.853, 3)
    expect(ev.durationMs).toBeCloseTo(128, 0)
    expect(ev.series).toBe('S1')
  })
})
