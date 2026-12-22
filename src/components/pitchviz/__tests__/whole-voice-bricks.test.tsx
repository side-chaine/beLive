// Z5 · fullscreen «весь трек»: voice-кирпичи не рисуются при wholeSurface=true.
// Различаем по op-логу: кирпичи = roundRect с заливкой цвета дорожки (NOTE_ALPHA),
// контур = lineTo/stroke. wholeSurface включает measure-проход вместо paintNotes.
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PitchCanvas } from '../PitchCanvas'
import type { Frame, PitchVizData, VoiceFrame } from '../contract'

interface Op { op: string; args: unknown[]; stroke: unknown; fill: unknown }

const STYLE_PROPS = new Set([
  'strokeStyle', 'fillStyle', 'lineWidth', 'font', 'globalAlpha',
  'lineCap', 'lineJoin', 'textAlign', 'textBaseline',
])

function makeFakeCtx(ops: Op[]): CanvasRenderingContext2D {
  const target: Record<string | symbol, unknown> = {}
  return new Proxy(target, {
    get: (t, prop) => {
      if (prop === 'canvas') return { width: 800, height: 240 }
      if (typeof prop !== 'string') return Reflect.get(t, prop)
      if (STYLE_PROPS.has(prop)) return t[prop]
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop: () => undefined })
      }
      if (prop === 'createPattern') return () => null
      if (prop === 'measureText') return () => ({ width: 0 })
      if (prop === 'getLineDash') return () => []
      if (prop === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
      return (...args: unknown[]) => {
        ops.push({ op: prop, args, stroke: target.strokeStyle, fill: target.fillStyle })
        return undefined
      }
    },
    set: (t, prop, value) => { t[prop] = value; return true },
  }) as unknown as CanvasRenderingContext2D
}

const SR = 48000
const VOICE = '#FFB020'
const REF = '#60A5FA'

const refFrame = (i: number): Frame => ({
  tContent: i * 1000, f0Cents: 6000, source: 'ref', unconfirmed: false,
  conf: 0.9, depth: null, rms: 0.2, octUp: false, kStar: null,
  vetoReason: null, creak: false, residue: false,
})

const voiceFrame = (i: number): VoiceFrame => ({
  tContent: i * 4800, f0Cents: 6000, conf: 0.9, octUp: false,
  kStar: null, vetoReason: null, rms: 0.2,
})

const payload = (): PitchVizData => ({
  meta: {
    contract: 'v1', stemSha: 'whole-bricks', analyzerSha: 'whole-bricks', sr: SR,
    hopSamples: 1000, frameSamples: 2000, confFloor: 0.12, unitsSha: 'whole-bricks',
    seamClock: 'tContent', lagFrames: 0,
    draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
  },
  ref: Array.from({ length: 145 }, (_, i) => refFrame(i)),
  voice: Array.from({ length: 21 }, (_, i) => voiceFrame(i)),
  seams: [], units: null,
})

let ops: Op[] = []
let rafQueue: FrameRequestCallback[] = []

beforeEach(() => {
  ops = []
  rafQueue = []
  const fakeCtx = makeFakeCtx(ops)

  const canvasProto = Object.getPrototypeOf(document.createElement('canvas')) as HTMLCanvasElement
  vi.spyOn(canvasProto as unknown as { getContext: (contextId: string) => CanvasRenderingContext2D | null }, 'getContext').mockImplementation(() => fakeCtx)

  ;globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 800, height: 240, top: 0, left: 0, right: 800, bottom: 240, x: 0, y: 0,
    toJSON() { return this },
  } as DOMRect)

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockReturnValue({
      matches: false, media: '', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }),
  })

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    rafQueue.push(cb)
    return rafQueue.length
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

async function flushFrames(n = 3): Promise<void> {
  for (let i = 0; i < n; i++) {
    const cbs = rafQueue
    rafQueue = []
    await act(async () => { cbs.forEach((cb) => cb(performance.now())) })
  }
}

const brickFills = (fill: string): Op[] =>
  ops.filter((o) => o.op === 'roundRect' && o.fill === fill)

describe('Z5 · wholeSurface отключает voice-кирпичи', () => {
  it('без wholeSurface voice-кирпичи рисуются', async () => {
    render(
      <PitchCanvas level="line" data={payload()} getNow={() => 0} getDur={() => 10} />,
    )
    await flushFrames(3)
    expect(brickFills(VOICE).length).toBeGreaterThan(0)
  })

  it('wholeSurface=true → voice-кирпичи только учитываются (measure), ref-кирпичи остаются', async () => {
    render(
      <PitchCanvas level="line" data={payload()} getNow={() => 0} getDur={() => 10} wholeSurface />,
    )
    await flushFrames(3)
    expect(brickFills(VOICE)).toHaveLength(0)
    expect(brickFills(REF).length).toBeGreaterThan(0)
  })
})
