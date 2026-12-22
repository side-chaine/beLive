import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PitchCanvas } from '../PitchCanvas'
import type { Frame, PitchVizData, Plaque } from '../contract'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'
import { sessionPitchModel } from '../../RehearsalRail'

// C-01 closure: сквозной путь «владелец сессии» (RehearsalRail) → Canvas.
// Модель собирается реальной sessionPitchModel, props не подставляются руками.

interface Op { op: string; args: unknown[] }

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
      return (...args: unknown[]) => { ops.push({ op: prop, args }); return undefined }
    },
    set: (t, prop, value) => { t[prop] = value; return true },
  }) as unknown as CanvasRenderingContext2D
}

const SR = 48000
const HOP = 1000

function refFrame(tContent: number): Frame {
  return {
    tContent, f0Cents: 6000, source: 'ref', unconfirmed: false,
    conf: 0.9, depth: null, rms: 0.2, octUp: false, kStar: null,
    vetoReason: null, creak: false, residue: false,
  }
}

// 97 кадров через 1000 сэмплов: 0…96000 → 0…2 c ровно, один непрерывный run.
function payload(): { data: PitchVizData; plaques: Plaque[] } {
  return {
    data: {
      meta: {
        contract: 'v1', stemSha: 'integration', analyzerSha: 'integration', sr: SR,
        hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.12, unitsSha: 'integration',
        seamClock: 'tContent', lagFrames: 0,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
      },
      ref: Array.from({ length: 97 }, (_, i) => refFrame(i * HOP)),
      voice: [], seams: [], units: null,
    },
    plaques: [],
  }
}

// Отдельная высота (6100¢) и времена не на сетке payload: если такая геометрия
// появилась в op-логе, её нарисовал именно F1-контур, а не explicit ref.
function f1Reference(): F1ReferenceInput {
  return {
    identity: {
      trackId: 'T', url: 'blob:T', optionsKey: 'k', sampleRateHz: SR,
      hopSamples: HOP, frameSize: 2048, generation: 1,
    },
    contour: {
      points: [
        { tSec: 0.3, cents: 6100, conf: 0.9, voiced: true },
        { tSec: 0.9, cents: 6100, conf: 0.9, voiced: true },
        { tSec: 1.5, cents: 6100, conf: 0.9, voiced: true },
      ],
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 3 }],
      notes: [{
        noteId: 'n1', tStartSec: 0.3, tEndSec: 1.5,
        pointIndexStart: 0, pointIndexEndExclusive: 3,
        pitchCents: 6100, targetMidi: 85,
      }],
    },
  }
}

function lineXs(ops: Op[], y: number, tol = 0.01): number[] {
  return ops
    .filter((o) => (o.op === 'moveTo' || o.op === 'lineTo')
      && typeof o.args[1] === 'number' && Math.abs((o.args[1] as number) - y) <= tol)
    .map((o) => o.args[0] as number)
}

const near = (xs: number[], x: number): boolean => xs.some((v) => Math.abs(v - x) < 0.5)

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

function model(input: {
  explicit: boolean
  explicitPayload: { data: PitchVizData; plaques: Plaque[] } | null
  explicitLoad: 'idle' | 'loading' | 'error'
  live: PitchVizData | null
  f1Reference: F1ReferenceInput | null
  f1Error: string | null
}) {
  return sessionPitchModel({ ...input, temporalCompatibility: 'PROVISIONAL' })
}

async function renderModel(m: ReturnType<typeof model>): Promise<void> {
  render(
    <PitchCanvas
      level="line"
      explicitPayload={m.compact.explicitPayload}
      data={m.compact.data}
      f1Reference={m.compact.f1Reference}
      presentationMode={m.compact.presentationMode}
      getNow={() => 0}
      getDur={() => 10}
    />,
  )
  await flushFrames(3)
}

describe('C-01 · rail-to-canvas arbitration', () => {
  it('1. explicit ready + F1 ready + live null → F1 скрыт, explicit нарисован', async () => {
    const m = model({
      explicit: true, explicitPayload: payload(), explicitLoad: 'idle',
      live: null, f1Reference: f1Reference(), f1Error: null,
    })
    expect(m.compact.f1Reference).toBeNull()
    await renderModel(m)

    const explicitXs = lineXs(ops, 120) // Y(6000¢) при диапазоне 5800…6200
    expect(near(explicitXs, 320)).toBe(true)
    expect(near(explicitXs, 420)).toBe(true)
    expect(near(explicitXs, 520)).toBe(true)

    const f1Xs = lineXs(ops, 63) // Y(6100¢)
    expect(near(f1Xs, 350)).toBe(false)
    expect(near(f1Xs, 410)).toBe(false)
    expect(near(f1Xs, 470)).toBe(false)
  })

  it('2. explicit loading + F1 ready → ни explicit, ни F1 линий нет', async () => {
    const m = model({
      explicit: true, explicitPayload: null, explicitLoad: 'loading',
      live: null, f1Reference: f1Reference(), f1Error: null,
    })
    expect(m.compact.f1Reference).toBeNull()
    await renderModel(m)

    expect(lineXs(ops, 120)).toHaveLength(0)
    expect(lineXs(ops, 63)).toHaveLength(0)
  })

  it('3. explicit error + F1 ready → F1 терминально скрыт', async () => {
    const m = model({
      explicit: true, explicitPayload: null, explicitLoad: 'error',
      live: null, f1Reference: f1Reference(), f1Error: null,
    })
    expect(m.compact.f1Reference).toBeNull()
    await renderModel(m)

    const f1Xs = lineXs(ops, 63)
    expect(near(f1Xs, 350)).toBe(false)
    expect(near(f1Xs, 410)).toBe(false)
    expect(near(f1Xs, 470)).toBe(false)
  })

  it('4. explicit не выбран + F1 ready → F1 честно нарисован', async () => {
    const m = model({
      explicit: false, explicitPayload: null, explicitLoad: 'idle',
      live: payload().data, f1Reference: f1Reference(), f1Error: null,
    })
    expect(m.compact.f1Reference).not.toBeNull()
    await renderModel(m)

    const f1Xs = lineXs(ops, 63) // своя высота и свои времена
    expect(near(f1Xs, 350)).toBe(true)
    expect(near(f1Xs, 410)).toBe(true)
    expect(near(f1Xs, 470)).toBe(true)
  })

  it('5. parity владельца: compact и fullscreen собираются из одного источника', () => {
    const m = model({
      explicit: false, explicitPayload: payload(), explicitLoad: 'idle',
      live: payload().data, f1Reference: f1Reference(), f1Error: null,
    })
    expect(m.compact.explicitPayload).toBe(m.fullscreen.explicitPayload)
    expect(m.compact.f1Reference).toBe(m.fullscreen.f1Reference)
    expect(m.compact.f1Error).toBe(m.fullscreen.f1Error)
    expect(m.compact.presentationMode).toBe(m.fullscreen.presentationMode)
  })
})
