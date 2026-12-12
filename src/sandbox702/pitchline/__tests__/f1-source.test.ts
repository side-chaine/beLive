import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildF1Source, clearF1Source, ensureF1Source, f1Params, f1SampleClock, f1SourceKey } from '../f1-source'
import type { F1Row } from '../f1-source'
import { variantContourParams } from '../ab-variant'

// X→Y→X на уровне контура: детерминированный ряд (10 кадров midi 60, 10 кадров midi 62).
// Остальные экспорты upcoming-notes остаются реальными через orig().
const hoisted = vi.hoisted(() => {
  const hopSec = 1024 / 48000
  const rows = [
    ...Array.from({ length: 10 }, (_, i) => ({ timeSec: i * hopSec, midi: 60, midiF: 60, depth: 0.1, amb: 0, rms: 0.2 })),
    ...Array.from({ length: 10 }, (_, i) => ({ timeSec: (10 + i) * hopSec, midi: 62, midiF: 62, depth: 0.1, amb: 0, rms: 0.2 })),
  ]
  return { rows }
})

vi.mock('../../upcoming-notes', async (orig) => ({
  ...(await orig()),
  decodeVocals: vi.fn(async () => ({ pcm: new Float32Array(48000), sampleRate: 48000 })),
  analyzeVocalsFrames: vi.fn(async () => hoisted.rows),
}))

const row = (timeSec: number, midiF: number, depth = 0.1): F1Row => ({
  timeSec,
  midi: Math.round(midiF),
  midiF,
  depth,
  amb: 0,
  rms: 0.2,
})

const identity = (sampleRateHz: number, hopSamples: number, generation = 1) => ({
  trackId: 't1',
  url: 'blob:test',
  optionsKey: 'k',
  sampleRateHz,
  hopSamples,
  frameSize: 2048,
  generation,
})

describe('MP-F1-01 source / timebase', () => {
  it('uses real sample clock at 48k', () => {
    expect(f1SampleClock(20, 48000)).toBe(960000)
    expect(f1SampleClock(20, 44100)).toBe(882000)
  })

  it('derives params from measured hop, 48k and 44.1k', () => {
    const p48 = f1Params(48000, 1024)
    expect(p48.hopSamples / p48.sampleRateHz).toBeCloseTo(1024 / 48000, 9)
    expect(p48.gapBreakMs).toBeCloseTo((1024 / 48000) * 1000 * 1.5, 6)
    const p44 = f1Params(44100, 1024)
    expect(p44.hopSamples / p44.sampleRateHz).toBeCloseTo(1024 / 44100, 9)
  })

  it('keeps fractional pitch and vibrato from midiF', () => {
    const src = buildF1Source([row(0, 60.12), row(0.021333, 60.37), row(0.042667, 60.12)], identity(48000, 1024))
    expect(src.frames[0]?.f0Cents).toBeCloseTo(6012, 6)
    expect(src.frames[1]?.f0Cents).toBeCloseTo(6037, 6)
  })

  it('keeps no-pitch gaps as null cents', () => {
    const src = buildF1Source([row(0, 60), { timeSec: 0.021333, midi: null, depth: 1, amb: 0 }, row(0.042667, 62)], identity(48000, 1024))
    expect(src.frames[1]?.f0Cents).toBeNull()
    expect(src.frames[1]?.vetoReason).toBe('no-ref')
  })

  it('last note tail equals one hop, not one second', () => {
    const rows = Array.from({ length: 40 }, (_, i) => row(i * (1024 / 48000), 60, 0.1))
    const src = buildF1Source(rows, identity(48000, 1024))
    const last = src.contour.notes[src.contour.notes.length - 1]
    const lastPoint = src.contour.points[src.contour.points.length - 1]
    expect(last).toBeDefined()
    expect(lastPoint).toBeDefined()
    expect(last!.tEndSec - lastPoint!.tSec).toBeCloseTo(1024 / 48000, 9)
  })

  it('segments are authoritative and are not re-split', () => {
    const rows = [...Array.from({ length: 20 }, (_, i) => row(i * (1024 / 48000), 60)),
      ...Array.from({ length: 20 }, (_, i) => row((20 + i) * (1024 / 48000), 72))]
    const src = buildF1Source(rows, identity(48000, 1024))
    expect(src.contour.segments.length).toBeGreaterThanOrEqual(1)
    expect(src.contour.notes.length).toBeGreaterThanOrEqual(1)
  })

  it('Y contour params are byte-compatible with the control params', () => {
    const base = f1Params(48000, 1024)
    expect(variantContourParams(base, 'Y')).toEqual(base)
  })

  it('X tightens jump, gap and note minimum from the runtime hop', () => {
    const x48 = variantContourParams(f1Params(48000, 1024), 'X')
    expect(x48.jumpCents).toBe(70)
    expect(x48.gapBreakMs).toBeCloseTo((1024 / 48000) * 1000 * 2, 6)
    expect(x48.minNoteMs).toBeCloseTo((1024 / 48000) * 1000 * 6, 6)
    const x44 = variantContourParams(f1Params(44100, 1024), 'X')
    expect(x44.gapBreakMs).toBeCloseTo((1024 / 44100) * 1000 * 2, 6)
    expect(x44.minNoteMs).toBeCloseTo((1024 / 44100) * 1000 * 6, 6)
  })

  it('X splits a 100-cent step that Y keeps as one note', () => {
    const hopSec = 1024 / 48000
    const rows = [
      ...Array.from({ length: 10 }, (_, i) => row(i * hopSec, 57)),
      ...Array.from({ length: 10 }, (_, i) => row((10 + i) * hopSec, 58)),
    ]
    const id = identity(48000, 1024)
    const y = buildF1Source(rows, id, variantContourParams(f1Params(48000, 1024), 'Y'))
    const x = buildF1Source(rows, id, variantContourParams(f1Params(48000, 1024), 'X'))
    expect(y.contour.notes).toHaveLength(1)
    expect(x.contour.notes).toHaveLength(2)
  })

  it('cache key is stable X -> Y -> X and differs X vs Y', () => {
    const base = { trackId: 't1', generation: 1, url: 'blob:test', optionsKey: 'k' }
    const xBefore = f1SourceKey({ ...base, abVariant: 'X' })
    const y = f1SourceKey({ ...base, abVariant: 'Y' })
    const xAfter = f1SourceKey({ ...base, abVariant: 'X' })
    expect(xAfter).toBe(xBefore)
    expect(xBefore).not.toBe(y)
  })
})

describe('ensureF1Source · контур X → Y → X', () => {
  afterEach(() => {
    window.history.pushState({}, '', '/')
    clearF1Source()
  })

  it('контур стабилен X → Y → X, Y отличается, optionsKey не зависит от варианта', async () => {
    clearF1Source()
    const args = { url: 'blob:t', trackId: 't', generation: 1 }

    window.history.pushState({}, '', '/?variant=X')
    const x1 = await ensureF1Source(args)
    window.history.pushState({}, '', '/?variant=Y')
    const y = await ensureF1Source(args)
    window.history.pushState({}, '', '/?variant=X')
    const x2 = await ensureF1Source(args)

    expect(x2?.contour).toEqual(x1?.contour)
    expect(y?.contour).not.toEqual(x1?.contour)
    expect(y?.identity.optionsKey).toBe(x1?.identity.optionsKey)
  })
})
