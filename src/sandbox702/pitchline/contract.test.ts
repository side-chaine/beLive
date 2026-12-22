import { describe, expect, it } from 'vitest'
import * as contract from './contract'
import {
  DEFAULT_PARAMS,
  type Contour,
  type ContourPoint,
  type ContourSegment,
  type EditSet,
  type Frame,
  type NoteSpan,
  type Params,
} from './contract'

const HOP_SEC = DEFAULT_PARAMS.hopSamples / DEFAULT_PARAMS.sampleRateHz

const roundTrip = (value: unknown): string => JSON.stringify(JSON.parse(JSON.stringify(value)))

const fullFrame: Frame = {
  tContent: 1024,
  f0Cents: 5700,
  source: 'ref',
  unconfirmed: false,
  conf: 0.9,
  depth: 0.8,
  rms: 0.4,
  octUp: false,
  kStar: 0,
  vetoReason: null,
  creak: false,
  residue: false,
  voiced: true,
  acoustic: 'voiced',
}

// Compile-time exhaustiveness: adding/removing/renaming a Params field breaks this literal.
const everyParam: Params = {
  sampleRateHz: 0,
  hopSamples: 0,
  confFloor: 0,
  lineConfFloor: 0,
  jumpCents: 0,
  confirmFrames: 0,
  gapBreakMs: 0,
  minNoteMs: 0,
  windowMs: 0,
  depthScale: 0,
  transitionMs: 0,
}
void everyParam

const points: readonly ContourPoint[] = [
  { tSec: 0, cents: 5700, conf: 0.91, voiced: true },
  { tSec: HOP_SEC, cents: 5704, conf: 0.88, voiced: true },
  { tSec: 2 * HOP_SEC, cents: null, conf: 0.1, voiced: false },
  { tSec: 3 * HOP_SEC, cents: 5712, conf: 0.2, voiced: false },
]
const segments: readonly ContourSegment[] = [{ pointIndexStart: 0, pointIndexEndExclusive: 2 }]
const notes: readonly NoteSpan[] = [{
  noteId: 'n000000',
  tStartSec: 0,
  tEndSec: 2 * HOP_SEC,
  pointIndexStart: 0,
  pointIndexEndExclusive: 2,
  pitchCents: 5702,
  targetMidi: 57,
}]
const contour: Contour = { points, segments, notes }
const emptyContour: Contour = { points: [], segments: [], notes: [] }

describe('contract.ts contains types and DEFAULT_PARAMS only', () => {
  it('exports exactly one runtime value', () => {
    expect(Object.keys(contract).sort()).toEqual(['DEFAULT_PARAMS'])
  })
})

describe('Frame', () => {
  it('keeps every field name of the input contract', () => {
    expect(Object.keys(fullFrame).sort()).toEqual([
      'acoustic', 'conf', 'creak', 'depth', 'f0Cents', 'kStar', 'octUp', 'residue',
      'rms', 'source', 'tContent', 'unconfirmed', 'vetoReason', 'voiced',
    ])
  })
})

describe('Params and DEFAULT_PARAMS', () => {
  it('declares every required field', () => {
    expect(Object.keys(DEFAULT_PARAMS)).toEqual([
      'sampleRateHz', 'hopSamples', 'confFloor', 'lineConfFloor', 'jumpCents',
      'confirmFrames', 'gapBreakMs', 'minNoteMs', 'windowMs', 'depthScale', 'transitionMs',
    ])
    for (const value of Object.values(DEFAULT_PARAMS)) {
      expect(Number.isFinite(value)).toBe(true)
    }
  })

  it('derives the measured time constants from the hop', () => {
    const hopMs = (1024 / 44100) * 1000
    expect(DEFAULT_PARAMS.sampleRateHz).toBe(44100)
    expect(DEFAULT_PARAMS.hopSamples).toBe(1024)
    expect(DEFAULT_PARAMS.gapBreakMs).toBeCloseTo(1.5 * hopMs, 12)
    expect(DEFAULT_PARAMS.minNoteMs).toBeCloseTo(6 * hopMs, 12)
    expect(DEFAULT_PARAMS.windowMs).toBeCloseTo(7 * hopMs, 12)
  })

  it('keeps the fixed detector thresholds', () => {
    expect(DEFAULT_PARAMS.confFloor).toBe(0.12)
    expect(DEFAULT_PARAMS.lineConfFloor).toBe(0.5)
    expect(DEFAULT_PARAMS.jumpCents).toBe(300)
    expect(DEFAULT_PARAMS.confirmFrames).toBe(2)
    expect(DEFAULT_PARAMS.depthScale).toBe(1)
    expect(DEFAULT_PARAMS.transitionMs).toBe(0)
  })
})

describe('EditSet', () => {
  it('serializes an empty set as exactly {}', () => {
    const empty: EditSet = {}
    expect(JSON.stringify(empty)).toBe('{}')
    expect(JSON.parse(JSON.stringify(empty))).toEqual({})
  })

  it('writes no key for an absent edit field', () => {
    const edits: EditSet = { n000000: { targetMidi: 69 } }
    expect(JSON.parse(JSON.stringify(edits))).toEqual({ n000000: { targetMidi: 69 } })
  })

  it('round-trips all three edit kinds byte for byte', () => {
    const edits: EditSet = {
      n000000: { targetMidi: 69 },
      n000001: { centsOffset: -12.5, curve: [{ tSec: 0, cents: 0 }, { tSec: 0.25, cents: -50 }] },
      n000002: { targetMidi: 64, centsOffset: 3, curve: [{ tSec: 0, cents: 3 }] },
    }
    expect(roundTrip(edits)).toBe(JSON.stringify(edits))
    expect(JSON.parse(roundTrip(edits))).toEqual(edits)
  })
})

describe('Contour', () => {
  it('round-trips an empty contour byte for byte', () => {
    expect(roundTrip(emptyContour)).toBe(JSON.stringify(emptyContour))
    expect(roundTrip(emptyContour)).toBe('{"points":[],"segments":[],"notes":[]}')
  })

  it('round-trips points, segments and notes byte for byte', () => {
    expect(roundTrip(contour)).toBe(JSON.stringify(contour))
    expect(JSON.parse(roundTrip(contour))).toEqual(contour)
  })

  it('keeps a null cent value as null after the round trip', () => {
    const back = JSON.parse(roundTrip(contour)) as Contour
    expect(back.points[2]?.cents).toBeNull()
    expect(back.points[2]?.voiced).toBe(false)
  })
})
