// C-04 · Real split / Temporal Safety.
// OWNER product decision (2026-12-14 19:25): одна область по умолчанию (blue Reference +
// orange user), split — явный диагностический режим (?pvizSplit) в своей полосе и шкале.
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PitchCanvas, voicePanelModel } from '../PitchCanvas'
import type { Frame, PitchVizData, PresentationMode, VoiceFrame } from '../contract'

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

const refFrame = (i: number): Frame => ({
  tContent: i * 1000, f0Cents: 6000, source: 'ref', unconfirmed: false,
  conf: 0.9, depth: null, rms: 0.2, octUp: false, kStar: null,
  vetoReason: null, creak: false, residue: false,
})
const voiceFrame = (i: number): VoiceFrame => ({
  tContent: i * 1000, f0Cents: 7000, conf: 0.9, octUp: false, kStar: null,
  vetoReason: null, rms: 0.2,
})

// ref 0…3 c (i=0…144), voice 2…3 c (i=96…144).
// Сдвиг voice внутрь ref-диапазона (а не после него) нужен shared-пути: общая X-функция
// обязана накрывать voice ref-диапазоном, иначе containment недостижим по геометрии.
const payload = (): PitchVizData => ({
  meta: {
    contract: 'v1', stemSha: 'split-temporal', analyzerSha: 'split-temporal', sr: SR,
    hopSamples: 1000, frameSamples: 2000, confFloor: 0.12, unitsSha: 'split-temporal',
    seamClock: 'tContent', lagFrames: 0,
    draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
  },
  ref: Array.from({ length: 145 }, (_, i) => refFrame(i)),
  voice: Array.from({ length: 49 }, (_, k) => voiceFrame(k + 96)),
  seams: [], units: null,
})

// Атрибуция по типу операции: у линий цвет живёт в stroke, у точек/плашек — в fill.
// Проверка «stroke ИЛИ fill» ловила бы залипший fillStyle от предыдущей отрисовки
// (курсор наследовал синий fill вокала) и приписывала чужую геометрию.
const painted = (x: Op, color: string): boolean =>
  x.op === 'moveTo' || x.op === 'lineTo' ? x.stroke === color
    : x.op === 'arc' || x.op === 'fillRect' ? x.fill === color
      : false
const ys = (o: Op[], color: string): number[] => o.filter((x) => painted(x, color) && (x.op === 'moveTo' || x.op === 'lineTo' || x.op === 'arc' || x.op === 'fillRect'))
  .flatMap((x) => x.op === 'fillRect' ? [x.args[1] as number, (x.args[1] as number) + (x.args[3] as number)] : [x.args[1] as number])
const xs = (o: Op[], color: string): number[] => o.filter((x) => painted(x, color) && (x.op === 'moveTo' || x.op === 'lineTo' || x.op === 'arc'))
  .map((x) => x.args[0] as number)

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

async function collect(mode?: PresentationMode, now = 1): Promise<Op[]> {
  ops.length = 0
  rafQueue = []
  const r = render(
    <PitchCanvas level="line" data={payload()} presentationMode={mode} getNow={() => now} getDur={() => 10} />,
  )
  await flushFrames(3)
  const out = ops.slice()
  r.unmount()
  return out
}

describe('C-04 · split / temporal safety', () => {
  it('1. split keeps reference and voice in separate diagnostic bands', async () => {
    const o = await collect('split')
    const refYs = ys(o, '#60A5FA')
    const voiceYs = ys(o, '#FFB020')
    expect(refYs.length).toBeGreaterThan(0)
    expect(voiceYs.length).toBeGreaterThan(0)
    expect(refYs.every((y) => y <= 120)).toBe(true)
    expect(voiceYs.every((y) => y >= 120)).toBe(true)
  })

  it('2. split gives voice its own time scale (not the shared overlay)', async () => {
    const split = await collect('split')
    const splitX = xs(split, '#FFB020')
    expect(Math.max(...splitX) - Math.min(...splitX)).toBeGreaterThan(700)
    const shared = await collect('shared', 3.2)
    const sharedX = xs(shared, '#FFB020')
    expect(Math.max(...sharedX) - Math.min(...sharedX)).toBeLessThan(200)
  })

  it('3. split draws no comparative labels', async () => {
    const o = await collect('split')
    const labels = o.filter((x) => x.op === 'fillText').map((x) => String(x.args[0]))
    expect(labels.some((s) => /Δ|delta|разниц|совпаден|сравн|ближе|дальше|точнее/i.test(s))).toBe(false)
  })

  it('4. split cursor does not span both bands', async () => {
    const o = await collect('split')
    const cursor = o.filter((x) => x.stroke === 'rgba(255,255,255,.45)' && x.op === 'lineTo')
    expect(cursor.length).toBeGreaterThan(0)
    expect(cursor.every((x) => (x.args[1] as number) <= 120)).toBe(true)
  })

  it('5. shared remains the single overlay path', async () => {
    const o = await collect('shared', 3.2)
    const refX = xs(o, '#60A5FA')
    const voiceX = xs(o, '#FFB020')
    expect(refX.length).toBeGreaterThan(0)
    expect(voiceX.length).toBeGreaterThan(0)
    const min = Math.min(...refX)
    const max = Math.max(...refX)
    expect(voiceX.every((x) => x >= min && x <= max)).toBe(true)
    expect(Math.max(...voiceX) - Math.min(...voiceX)).toBeLessThan(200)
  })

  it('6. default both-ready draws one area (no lower band)', async () => {
    const o = await collect(undefined, 3.2)
    const voiceYs = ys(o, '#FFB020')
    expect(voiceYs.length).toBeGreaterThan(0)
    expect(voiceYs.some((y) => y < 120)).toBe(true)
  })

  it('7. Reference is drawn on both sides of the playhead', async () => {
    const o = await collect('shared')
    const refX = xs(o, '#60A5FA')
    expect(Math.min(...refX)).toBeLessThan(320)
    expect(Math.max(...refX)).toBeGreaterThan(320)
  })

  it('8. shared shows voice history behind the playhead and hides future voice; split keeps all', async () => {
    // now=3.2 → голос (2..3 c) позади плейхэда → история видна (вся, до края окна)
    const past = await collect('shared', 3.2)
    expect(xs(past, '#FFB020').length).toBeGreaterThan(0)
    // now=1.5 → голос впереди плейхэда → не рисуем
    const future = await collect('shared', 1.5)
    expect(xs(future, '#FFB020').length).toBe(0)
    // split по-прежнему показывает voice независимо от playhead
    const split = await collect('split', 1.5)
    expect(xs(split, '#FFB020').length).toBeGreaterThan(0)
  })

  it('6. voice panel is independent of the reference view', () => {
    const m = voicePanelModel({
      frames: [
        { tContent: 2 * SR, f0Cents: 7000 },
        { tContent: 2.5 * SR, f0Cents: 7000 },
        { tContent: 3 * SR, f0Cents: 7000 },
      ],
      sr: SR,
      fallback: { w0: 0, w1: 8, lo: 5000, hi: 7000 },
    })
    expect(m.w0).toBeCloseTo(2, 6)
    expect(m.w1).toBeCloseTo(3, 6)
    expect(m.lo).not.toBe(5000)
    expect(m.hi).not.toBe(7000)
  })

  it('7. voice panel falls back and keeps a minimum span', () => {
    const fallback = { w0: 1, w1: 5, lo: 5000, hi: 7000 }
    expect(voicePanelModel({ frames: [], sr: SR, fallback })).toEqual(fallback)
    const one = voicePanelModel({ frames: [{ tContent: SR, f0Cents: 7000 }], sr: SR, fallback })
    expect(one.w1 - one.w0).toBeGreaterThanOrEqual(0.5)
  })
})
