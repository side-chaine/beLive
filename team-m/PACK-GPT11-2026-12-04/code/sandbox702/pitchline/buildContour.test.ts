import { describe, expect, it } from 'vitest'
import { buildContour } from './buildContour'
import { DEFAULT_PARAMS, type Frame, type Params } from './contract'

const HOP_MS = (DEFAULT_PARAMS.hopSamples / DEFAULT_PARAMS.sampleRateHz) * 1000

function frame(index: number, cents: number | null, conf = 0.9): Frame {
  return {
    tContent: index * DEFAULT_PARAMS.hopSamples,
    f0Cents: cents,
    source: 'ref',
    unconfirmed: false,
    conf,
    depth: null,
    rms: 0.1,
    octUp: false,
    kStar: 0,
    vetoReason: null,
    creak: false,
    residue: false,
  }
}

function run(count: number, cents: number | null, startIndex = 0, conf = 0.9): Frame[] {
  return Array.from({ length: count }, (_, i) => frame(startIndex + i, cents, conf))
}

function freezeAll(frames: readonly Frame[]): readonly Frame[] {
  return Object.freeze(frames.map((item) => Object.freeze({ ...item })))
}

async function sha256(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// Case 1: a 4-hop (92.9 ms) unvoiced hole, well past gapBreakMs = 34.83 ms.
const gapFrames = [
  ...run(8, 5700),
  ...run(3, null, 8, 0.1),
  ...run(8, 5700, 11),
]
// Case 2: +300 cents held for 8 frames, so confirmFrames = 2 confirms the jump.
const jumpFrames = [...run(8, 5700), ...run(8, 6000, 8)]
// Case 3: one +400 cent spike, then an immediate return to the original pitch.
const spikeFrames = [...run(8, 5700), frame(8, 6100), ...run(8, 5700, 9)]
// Case 4: +18 cents per frame; every step is below jumpCents = 300.
const glissandoFrames = Array.from({ length: 12 }, (_, i) => frame(i, 5700 + i * 18))
// Case 5: no pitch anywhere.
const silenceFrames = Array.from({ length: 10 }, (_, i) => frame(i, null, 0.1))

describe('lineConfFloor', () => {
  it('conf 0.30 with pitch stays unvoiced', () => {
    const contour = buildContour([frame(0, 5700, 0.3)], DEFAULT_PARAMS)
    expect(contour.points[0]?.cents).toBe(5700)
    expect(contour.points[0]?.voiced).toBe(false)
  })

  it('conf 0.60 with pitch becomes voiced', () => {
    const contour = buildContour([frame(0, 5700, 0.6)], DEFAULT_PARAMS)
    expect(contour.points[0]?.voiced).toBe(true)
  })
})

describe('buildContour · five synthetic cases', () => {
  it('1. разрыв: a hole longer than gapBreakMs splits the line and the note', () => {
    const contour = buildContour(freezeAll(gapFrames), DEFAULT_PARAMS)
    expect(contour.points).toHaveLength(19)
    expect(contour.segments).toEqual([
      { pointIndexStart: 0, pointIndexEndExclusive: 8 },
      { pointIndexStart: 11, pointIndexEndExclusive: 19 },
    ])
    expect(contour.notes).toHaveLength(2)
    expect(contour.notes[0]?.noteId).toBe('n000000')
    expect(contour.notes[1]?.noteId).toBe('n000011')
    expect(contour.notes[0]?.targetMidi).toBe(57)
  })

  it('2. скачок: a confirmed jump splits into two notes', () => {
    const contour = buildContour(jumpFrames, DEFAULT_PARAMS)
    expect(contour.segments).toHaveLength(2)
    expect(contour.segments[0]?.pointIndexEndExclusive).toBe(8)
    expect(contour.segments[1]?.pointIndexStart).toBe(8)
    expect(contour.notes).toHaveLength(2)
    expect(contour.notes[1]?.pitchCents).toBe(6000)
    expect(contour.notes[1]?.targetMidi).toBe(60)
  })

  it('3. спайк с возвратом: one unconfirmed spike does not split and does not move the anchor', () => {
    const contour = buildContour(spikeFrames, DEFAULT_PARAMS)
    expect(contour.segments).toEqual([{ pointIndexStart: 0, pointIndexEndExclusive: 17 }])
    expect(contour.notes).toHaveLength(1)
    expect(contour.notes[0]?.pitchCents).toBe(5700)
    expect(contour.points[8]?.cents).toBe(6100)
  })

  it('4. глиссандо: a slow glide stays one line and one note', () => {
    const contour = buildContour(glissandoFrames, DEFAULT_PARAMS)
    expect(contour.segments).toEqual([{ pointIndexStart: 0, pointIndexEndExclusive: 12 }])
    expect(contour.notes).toHaveLength(1)
    expect(contour.points[0]?.cents).toBe(5700)
    expect(contour.points[11]?.cents).toBe(5898)
  })

  it('5. тишина: no voiced points, no segments, no notes', () => {
    const contour = buildContour(silenceFrames, DEFAULT_PARAMS)
    expect(contour.points).toHaveLength(10)
    expect(contour.points.every((point) => !point.voiced)).toBe(true)
    expect(contour.segments).toEqual([])
    expect(contour.notes).toEqual([])
  })
})

describe('explicit parameters', () => {
  it('gapBreakMs bridges a hole when widened', () => {
    const params: Params = { ...DEFAULT_PARAMS, gapBreakMs: HOP_MS * 5 }
    expect(buildContour(gapFrames, params).segments).toHaveLength(1)
  })

  it('jumpCents suppresses a jump when widened', () => {
    const params: Params = { ...DEFAULT_PARAMS, jumpCents: 500 }
    expect(buildContour(jumpFrames, params).segments).toHaveLength(1)
  })

  it('minNoteMs filters notes but keeps the drawn segments', () => {
    const params: Params = { ...DEFAULT_PARAMS, minNoteMs: 300 }
    const contour = buildContour(gapFrames, params)
    expect(contour.segments).toHaveLength(2)
    expect(contour.notes).toHaveLength(0)
  })
})

describe('purity and determinism', () => {
  it('accepts frozen input and leaves it unchanged', () => {
    const frames = freezeAll(gapFrames)
    const params: Params = Object.freeze({ ...DEFAULT_PARAMS })
    const before = JSON.stringify(frames)
    const contour = buildContour(frames, params)
    expect(JSON.stringify(frames)).toBe(before)
    expect(contour.points).toHaveLength(frames.length)
  })

  it('returns one SHA across three runs', async () => {
    const frames = freezeAll(spikeFrames)
    const hashes = await Promise.all(
      [0, 1, 2].map(() => sha256(buildContour(frames, DEFAULT_PARAMS))),
    )
    expect(new Set(hashes).size).toBe(1)
    expect(hashes[0]).toBe('eb46c0c22a91f13a6b8e1564f0280563992236ab08100e29b6d01b5df793c23b')
  })
})
