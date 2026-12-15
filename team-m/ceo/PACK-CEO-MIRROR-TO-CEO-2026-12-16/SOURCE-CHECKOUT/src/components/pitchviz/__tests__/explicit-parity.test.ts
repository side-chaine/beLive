import { describe, expect, it } from 'vitest'
import { surfaceModels } from '../../RehearsalRail'
import type { PitchVizData } from '../contract'

const model = (tag: string): PitchVizData => ({
  meta: { contract: 'v1', stemSha: tag, analyzerSha: tag, sr: 44100, hopSamples: 1024, frameSamples: 2048, confFloor: 0.5, unitsSha: null, seamClock: 'tContent', lagFrames: 0, draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 } },
  ref: [], voice: [], seams: [], units: null,
})

describe('T4.3 explicit parity', () => {
  it('compact and fullscreen receive the SAME resolved reference object', () => {
    const payload = { data: model('P'), plaques: [] }
    const m = surfaceModels({ explicit: true, explicitPayload: payload, live: model('L') })
    expect(m.compact.explicitPayload).toBe(m.fullscreen.explicitPayload)
    expect(m.compact.explicitPayload).toBe(payload)
  })
  it('switching surfaces cannot trigger a second load (same object identity)', () => {
    const payload = { data: model('P'), plaques: [] }
    const a = surfaceModels({ explicit: true, explicitPayload: payload, live: null })
    const b = surfaceModels({ explicit: true, explicitPayload: payload, live: null })
    expect(a.fullscreen.explicitPayload).toBe(b.compact.explicitPayload)
  })
  it('explicit source change gives both surfaces the new model', () => {
    const p1 = { data: model('P1'), plaques: [] }
    const p2 = { data: model('P2'), plaques: [] }
    const m1 = surfaceModels({ explicit: true, explicitPayload: p1, live: null })
    const m2 = surfaceModels({ explicit: true, explicitPayload: p2, live: null })
    expect(m1.compact.explicitPayload).toBe(p1)
    expect(m2.fullscreen.explicitPayload).toBe(p2)
    expect(m1.fullscreen.explicitPayload).not.toBe(m2.fullscreen.explicitPayload)
  })
  it('without explicit, both fall back to the live model and no explicit payload leaks', () => {
    const live = model('L')
    const m = surfaceModels({ explicit: false, explicitPayload: { data: model('X'), plaques: [] }, live })
    expect(m.compact.explicitPayload).toBeUndefined()
    expect(m.fullscreen.explicitPayload).toBeUndefined()
    expect(m.compact.data).toBe(live)
    expect(m.fullscreen.data).toBe(live)
  })
  it('explicit with null payload hides live data on BOTH surfaces', () => {
    const live = model('L')
    const m = surfaceModels({ explicit: true, explicitPayload: null, live })
    expect(m.compact.data).toBeUndefined()
    expect(m.fullscreen.data).toBeUndefined()
    expect(m.compact.explicitPayload).toBeNull()
    expect(m.fullscreen.explicitPayload).toBeNull()
  })
  it('explicit with loaded payload gives both surfaces the same payload and no live data', () => {
    const payload = { data: model('P'), plaques: [] }
    const m = surfaceModels({ explicit: true, explicitPayload: payload, live: model('L') })
    expect(m.compact.explicitPayload).toBe(payload)
    expect(m.fullscreen.explicitPayload).toBe(payload)
    expect(m.compact.data).toBeUndefined()
    expect(m.fullscreen.data).toBeUndefined()
  })
  it('without explicit both surfaces get the same live model and no explicit leak', () => {
    const live = model('L')
    const m = surfaceModels({ explicit: false, explicitPayload: { data: model('X'), plaques: [] }, live })
    expect(m.compact.data).toBe(live)
    expect(m.fullscreen.data).toBe(live)
    expect(m.compact.explicitPayload).toBeUndefined()
    expect(m.fullscreen.explicitPayload).toBeUndefined()
  })
})
