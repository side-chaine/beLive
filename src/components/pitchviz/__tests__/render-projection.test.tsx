// RenderProjection-v1.1 · T01–T17 (T11 — spec-level verify-v11-phase.mjs, не product-тест).
// Локальный fake ctx: белый список методов, op-log со снимком стилей, своя матрица на canvas,
// реальный стек save/restore, канонизация градиентов, diagnostic reads отдельно от op-log.
// src/test/setup.ts не меняется: getContext подменяется spy в beforeEach этого файла.
import { StrictMode, type ComponentProps } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PitchCanvas, f1OwnView } from '../PitchCanvas'
import type { RenderProjection } from '../render-projection'
import type { Frame, PitchVizData, Plaque } from '../contract'
import type { F1Identity, F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'

// ─────────────────────────────────────────────────────────────────────────────
// §0 · Fake ctx
// ─────────────────────────────────────────────────────────────────────────────
interface Matrix { a: number; b: number; c: number; d: number; e: number; f: number }
interface FakeGradient {
  type: 'linear' | 'radial'
  args: number[]
  stops: [number, string][]
  addColorStop(offset: number, color: string): void
}
interface CtxSnapshot {
  strokeStyle: unknown; fillStyle: unknown; lineWidth: number; lineCap: string
  lineJoin: string; lineDash: number[]; globalAlpha: number
}
interface Op { op: string; args: unknown[]; state: CtxSnapshot }
interface DiagReads {
  getTransform: number; getLineDash: number; measureText: number
  canvasWidth: number; canvasHeight: number; getImageData: number
}
interface FakeCtx {
  ctx: CanvasRenderingContext2D
  el: HTMLCanvasElement
  ops: Op[]
  diag: DiagReads
  matrix: () => Matrix
  clearLog: () => void
  clearDiag: () => void
}

const STYLE_DEFAULTS: Record<string, unknown> = {
  strokeStyle: '#000000', fillStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
  globalAlpha: 1, font: '10px sans-serif', textBaseline: 'alphabetic', textAlign: 'start',
  lineDashOffset: 0, miterLimit: 10, globalCompositeOperation: 'source-over',
  shadowOffsetX: 0, shadowOffsetY: 0, shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)',
  imageSmoothingEnabled: true, imageSmoothingQuality: 'low', filter: 'none', direction: 'inherit',
}

/** Canonical form for op-log: градиент → {type, args, stops}, остальное как есть. */
function canon(value: unknown): unknown {
  if (value && typeof value === 'object' && 'type' in value && 'stops' in value) {
    const g = value as FakeGradient
    return { type: g.type, args: [...g.args], stops: g.stops.map((s) => [...s] as [number, string]) }
  }
  return value
}

function multiply(m: Matrix, n: Matrix): Matrix {
  return {
    a: m.a * n.a + m.c * n.b,
    b: m.b * n.a + m.d * n.b,
    c: m.a * n.c + m.c * n.d,
    d: m.b * n.c + m.d * n.d,
    e: m.a * n.e + m.c * n.f + m.e,
    f: m.b * n.e + m.d * n.f + m.f,
  }
}

function createFakeCtx(el: HTMLCanvasElement): FakeCtx {
  const ops: Op[] = []
  const diag: DiagReads = { getTransform: 0, getLineDash: 0, measureText: 0, canvasWidth: 0, canvasHeight: 0, getImageData: 0 }
  let matrix: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
  let dash: number[] = []
  let clip: string[] = []
  let styles: Record<string, unknown> = { ...STYLE_DEFAULTS }
  const stack: { matrix: Matrix; dash: number[]; clip: string[]; styles: Record<string, unknown> }[] = []

  const snapshot = (): CtxSnapshot => ({
    strokeStyle: canon(styles.strokeStyle), fillStyle: canon(styles.fillStyle),
    lineWidth: styles.lineWidth as number, lineCap: styles.lineCap as string,
    lineJoin: styles.lineJoin as string, lineDash: [...dash],
    globalAlpha: styles.globalAlpha as number,
  })
  const log = (op: string, args: unknown[] = []): void => { ops.push({ op, args: args.map(canon), state: snapshot() }) }

  const methods: Record<string, (...args: any[]) => unknown> = {
    clearRect: (...a) => log('clearRect', a),
    fillRect: (...a) => log('fillRect', a),
    strokeRect: (...a) => log('strokeRect', a),
    fillText: (...a) => log('fillText', a),
    beginPath: () => log('beginPath'),
    closePath: () => log('closePath'),
    moveTo: (...a) => log('moveTo', a),
    lineTo: (...a) => log('lineTo', a),
    quadraticCurveTo: (...a) => log('quadraticCurveTo', a),
    bezierCurveTo: (...a) => log('bezierCurveTo', a),
    arc: (...a) => log('arc', a),
    stroke: () => log('stroke'),
    fill: () => log('fill'),
    clip: (...a) => { log('clip', a); clip.push('clip') },
    setLineDash: (segments: number[]) => { log('setLineDash', [segments]); dash = [...segments] },
    save: () => {
      log('save')
      stack.push({ matrix: { ...matrix }, dash: [...dash], clip: [...clip], styles: { ...styles } })
    },
    restore: () => {
      log('restore')
      const s = stack.pop()
      if (!s) return
      matrix = s.matrix; dash = s.dash; clip = s.clip; styles = s.styles
    },
    setTransform: (...a: unknown[]) => {
      log('setTransform', a)
      matrix = a.length === 6
        ? { a: a[0] as number, b: a[1] as number, c: a[2] as number, d: a[3] as number, e: a[4] as number, f: a[5] as number }
        : { ...(a[0] as Matrix) }
    },
    transform: (...a: number[]) => {
      log('transform', a)
      matrix = multiply(matrix, { a: a[0] as number, b: a[1] as number, c: a[2] as number, d: a[3] as number, e: a[4] as number, f: a[5] as number })
    },
    scale: (sx: number, sy: number) => { log('scale', [sx, sy]); matrix = multiply(matrix, { a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 }) },
    translate: (tx: number, ty: number) => { log('translate', [tx, ty]); matrix = multiply(matrix, { a: 1, b: 0, c: 0, d: 1, e: tx, f: ty }) },
    rotate: (angle: number) => {
      log('rotate', [angle])
      matrix = multiply(matrix, { a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: 0, f: 0 })
    },
    resetTransform: () => { log('resetTransform'); matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
    createLinearGradient: (...a: number[]): FakeGradient => ({
      type: 'linear', args: a, stops: [],
      addColorStop(offset: number, color: string) { this.stops.push([offset, color]) },
    }),
    createRadialGradient: (...a: number[]): FakeGradient => ({
      type: 'radial', args: a, stops: [],
      addColorStop(offset: number, color: string) { this.stops.push([offset, color]) },
    }),
    createPattern: () => null,
    // Документированные стабы: не влияют на геометрию/видимость.
    measureText: (s: string) => { diag.measureText += 1; return { width: String(s).length } },
    getLineDash: () => { diag.getLineDash += 1; return [...dash] },
    getTransform: () => { diag.getTransform += 1; return { ...matrix } },
    getImageData: () => { diag.getImageData += 1; return { data: new Uint8ClampedArray(4), width: 1, height: 1 } },
  }

  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get(_t, prop) {
      if (prop === 'canvas') return el
      if (typeof prop === 'string' && prop in styles) return styles[prop]
      if (typeof prop === 'string' && prop in methods) return methods[prop]
      throw new Error(`fake-ctx: неизвестное чтение ${String(prop)}`)
    },
    set(_t, prop, value) {
      if (typeof prop === 'string' && prop in styles) {
        styles[prop] = value
        ops.push({ op: `set:${prop}`, args: [canon(value)], state: snapshot() })
        return true
      }
      throw new Error(`fake-ctx: неизвестная запись ${String(prop)}`)
    },
  }) as unknown as CanvasRenderingContext2D

  // ctx.canvas === реальный элемент; чтения width/height считаются как diagnostic reads.
  let backingW = el.width
  let backingH = el.height
  Object.defineProperty(el, 'width', {
    configurable: true,
    get() { diag.canvasWidth += 1; return backingW },
    set(v: number) { backingW = v },
  })
  Object.defineProperty(el, 'height', {
    configurable: true,
    get() { diag.canvasHeight += 1; return backingH },
    set(v: number) { backingH = v },
  })

  return {
    ctx, el, ops, diag,
    matrix: () => ({ ...matrix }),
    clearLog: () => { ops.length = 0 },
    clearDiag: () => { for (const k of Object.keys(diag) as (keyof DiagReads)[]) diag[k] = 0 },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// §1 · Harness
// ─────────────────────────────────────────────────────────────────────────────
const fakes = new WeakMap<HTMLCanvasElement, FakeCtx>()
let rafQueue: FrameRequestCallback[] = []
let hostRect = { width: 800, height: 240 }

function setSearch(search: string): void {
  window.history.replaceState({}, '', search ? `/?${search}` : '/')
}

function setS702(on: boolean): void {
  if (on) document.documentElement.dataset.s702 = 'on'
  else delete document.documentElement.dataset.s702
}

function fakeOf(el: HTMLCanvasElement): FakeCtx {
  const f = fakes.get(el)
  if (!f) throw new Error('fake ctx не создан для canvas')
  return f
}

function installMocks(): void {
  const canvasProto = Object.getPrototypeOf(document.createElement('canvas')) as HTMLCanvasElement
  vi.spyOn(canvasProto, 'getContext').mockImplementation(function (this: HTMLCanvasElement, type: string) {
    if (type !== '2d') return null
    let fake = fakes.get(this)
    if (!fake) { fake = createFakeCtx(this); fakes.set(this, fake) }
    return fake.ctx
  } as unknown as HTMLCanvasElement['getContext'])

  ;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe(): void { /* noop */ }
    unobserve(): void { /* noop */ }
    disconnect(): void { /* noop */ }
  }

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
    width: hostRect.width, height: hostRect.height,
    top: 0, left: 0, right: hostRect.width, bottom: hostRect.height, x: 0, y: 0,
    toJSON() { return this },
  }) as DOMRect)

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockReturnValue({
      matches: false, media: '', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }),
  })

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
    rafQueue.push(cb)
    return rafQueue.length
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
}

async function flushFrames(n = 1): Promise<void> {
  for (let i = 0; i < n; i++) {
    const cbs = rafQueue
    rafQueue = []
    await act(async () => { cbs.forEach((cb) => cb(performance.now())) })
  }
}

type CanvasProps = ComponentProps<typeof PitchCanvas>

async function mountCanvas(overrides: Partial<CanvasProps> = {}): Promise<{ result: ReturnType<typeof render>; fake: FakeCtx }> {
  const result = render(<PitchCanvas level="line" {...overrides} />)
  const el = result.container.querySelector('canvas') as HTMLCanvasElement
  return { result, fake: fakeOf(el) }
}

function projectionMap(): Record<string, RenderProjection> | undefined {
  return (window as unknown as { __pvizRenderProjection?: Record<string, RenderProjection> }).__pvizRenderProjection
}

function onlyRecord(): RenderProjection {
  const map = projectionMap()
  if (!map) throw new Error('window.__pvizRenderProjection отсутствует')
  const keys = Object.keys(map)
  if (keys.length !== 1) throw new Error(`ожидалась одна запись, есть ${keys.length}`)
  return map[keys[0] as string] as RenderProjection
}

beforeEach(() => {
  rafQueue = []
  hostRect = { width: 800, height: 240 }
  window.devicePixelRatio = 1
  setSearch('')
  setS702(false)
  delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
  installMocks()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  setSearch('')
  setS702(false)
  window.devicePixelRatio = 1
})

// ─────────────────────────────────────────────────────────────────────────────
// §2 · Fixtures
// ─────────────────────────────────────────────────────────────────────────────
const SR = 48000
const HOP = 1000

const BASE_IDENTITY: F1Identity = {
  trackId: 'track-1', url: 'blob:track-1', optionsKey: 'opt|48000|2048|1024',
  sampleRateHz: SR, hopSamples: 1024, frameSize: 2048, generation: 7,
}

interface PtSpec { t: number; cents: number | null; conf?: number; voiced?: boolean }
interface NoteSpec { start: number; endEx: number; pitch?: number; id?: string }

function f1Input(
  pts: PtSpec[],
  notes: NoteSpec[],
  opts: { segments?: { start: number; endEx: number }[]; identity?: Partial<F1Identity> } = {},
): F1ReferenceInput {
  const points = pts.map((p) => ({
    tSec: p.t, cents: p.cents, conf: p.conf ?? 0.9, voiced: p.voiced ?? p.cents !== null,
  }))
  const noteSpans = notes.map((n, i) => {
    const valid = points.slice(n.start, n.endEx)
      .filter((p) => p.cents !== null && p.voiced).map((p) => p.cents as number)
    const pitch = n.pitch ?? (valid.length ? valid[Math.floor(valid.length / 2)] as number : 6000)
    const startT = points[n.start]?.tSec ?? 0
    const lastT = points[Math.min(points.length - 1, n.endEx - 1)]?.tSec ?? startT
    return {
      noteId: n.id ?? `note-${i}`,
      tStartSec: startT,
      tEndSec: points[n.endEx]?.tSec ?? lastT + 0.02,
      pointIndexStart: n.start,
      pointIndexEndExclusive: n.endEx,
      pitchCents: pitch,
      targetMidi: Math.round(pitch / 100),
    }
  })
  const segments = (opts.segments ?? [{ start: 0, endEx: pts.length }])
    .map((s) => ({ pointIndexStart: s.start, pointIndexEndExclusive: s.endEx }))
  return {
    contour: { points, segments, notes: noteSpans },
    identity: { ...BASE_IDENTITY, ...opts.identity },
  }
}

function refFrame(tContent: number, cents: number | null): Frame {
  return {
    tContent, f0Cents: cents, source: 'ref', unconfirmed: false, conf: 0.9,
    depth: null, rms: 0.2, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  }
}

function payload(frames: Frame[], voice: Frame[] = []): { data: PitchVizData; plaques: Plaque[] } {
  return {
    data: {
      meta: {
        contract: 'v1', stemSha: 'proj-test', analyzerSha: 'proj-test', sr: SR,
        hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.12, unitsSha: 'proj-test',
        seamClock: 'tContent', lagFrames: 0,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
      },
      ref: frames, voice, seams: [], units: null,
    },
    plaques: [],
  }
}

/** Обычный payload: ref-кадры 0..2 c, высоты 5900/6100 (вертикаль [5700, 6300]). */
function basePayload(): { data: PitchVizData; plaques: Plaque[] } {
  const frames: Frame[] = []
  for (let i = 0; i < 97; i++) frames.push(refFrame(i * HOP, i % 2 === 0 ? 5900 : 6100))
  return payload(frames)
}

// ─────────────────────────────────────────────────────────────────────────────
// §3 · Op-log / record checkers
// ─────────────────────────────────────────────────────────────────────────────
interface Vertex { op: string; x: number; y: number }
interface StrokeBlock { vertices: Vertex[] }

/** Блоки beginPath…stroke; filter получает stroke-op (стиль на момент вызова). */
function strokeBlocks(ops: Op[], filter?: (stroke: Op) => boolean): StrokeBlock[] {
  const blocks: StrokeBlock[] = []
  let current: StrokeBlock | null = null
  for (const o of ops) {
    if (o.op === 'beginPath') current = { vertices: [] }
    else if ((o.op === 'moveTo' || o.op === 'lineTo') && current) {
      current.vertices.push({ op: o.op, x: o.args[0] as number, y: o.args[1] as number })
    } else if (o.op === 'stroke' && current) {
      if (!filter || filter(o)) blocks.push(current)
      current = null
    }
  }
  return blocks
}

/** Стиль F1 note-полилинии: #60A5FA / lineWidth 2.4 (не C.ref-путь и не сетка). */
function isF1Stroke(o: Op): boolean {
  return o.state.strokeStyle === '#60A5FA' && o.state.lineWidth === 2.4
}

/** T02-проверка: EMITTED_VERTEX 1:1 с фактическими moveTo/lineTo; порядок путей. */
function t02Problems(record: RenderProjection, ops: Op[]): string[] {
  const problems: string[] = []
  const blocks = strokeBlocks(ops, isF1Stroke)
  const stroked = record.paths.filter((p) => p.pathStatus === 'STROKED')
  if (blocks.length !== stroked.length) {
    problems.push(`beginPath/stroke блоков ${blocks.length} ≠ STROKED путей ${stroked.length}`)
  }
  stroked.forEach((path, i) => {
    const emitted = path.points.filter((pt) => pt.projectionStatus === 'EMITTED_VERTEX')
    const block = blocks[i]
    if (!block) { problems.push(`путь ${path.pathId}: нет op-log блока`); return }
    if (block.vertices.length !== emitted.length) {
      problems.push(`путь ${path.pathId}: вершин ${block.vertices.length} ≠ EMITTED ${emitted.length}`)
    }
    emitted.forEach((pt, j) => {
      const vert = block.vertices[j]
      const expectedOp = j === 0 ? 'moveTo' : 'lineTo'
      if (!vert) { problems.push(`путь ${path.pathId}: нет вершины ${j}`); return }
      if (vert.op !== expectedOp) problems.push(`путь ${path.pathId} вершина ${j}: ${vert.op} ≠ ${expectedOp}`)
      if (vert.x !== pt.xPx || vert.y !== pt.yPx) {
        problems.push(`путь ${path.pathId} вершина ${j}: xPx/yPx ${pt.xPx}/${pt.yPx} ≠ moveTo/lineTo ${vert.x}/${vert.y}`)
      }
    })
  })
  return problems
}

function expectT02Clean(record: RenderProjection, ops: Op[]): void {
  const problems = t02Problems(record, ops)
  if (problems.length) throw new Error(problems.join('; '))
}

/** Canon без instance/sequence-полей: сравнение прогонов и детерминизма. */
function canonRecord(r: RenderProjection): unknown {
  const { canvasId: _c, seq: _s, ...rest } = r
  return JSON.parse(JSON.stringify({
    ...rest,
    paths: r.paths.map((p) => ({ ...p, pathId: `path:${p.noteIndex}`, seq: 0 })),
  }))
}

/** Простая независимая union-длина диапазонов для ожиданий в тесте. */
function unionLen(ranges: [number, number][]): number {
  const covered = new Set<number>()
  for (const [a, b] of ranges) for (let i = a; i < b; i++) covered.add(i)
  return covered.size
}

function djb2(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0
  return h.toString(16)
}

// ─────────────────────────────────────────────────────────────────────────────
// T01–T17
// ─────────────────────────────────────────────────────────────────────────────
describe('RenderProjection-v1.1 · T01–T17', () => {
  // T11 (synthetic phase) — spec-level: c6join-v11-2026-12-19/verify-v11-phase.mjs, не product-тест.

  it('T01 flag off/on: drawing op-log идентичен; diagnostic reads отдельно; окно без ключа при off', async () => {
    const sixNote = (): F1ReferenceInput => f1Input(
      [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((t, i) => ({ t, cents: [6000, 6000, 6600, 6000, 6000, 6000][i] as number })),
      [{ start: 0, endEx: 6, pitch: 6000 }],
    )
    const measure = async (on: boolean): Promise<{ ops: Op[]; diag: DiagReads; record?: RenderProjection }> => {
      setSearch(on ? 'renderProj=1' : '')
      const { result, fake } = await mountCanvas({ f1Reference: sixNote() })
      await flushFrames(1)
      fake.clearLog()
      fake.clearDiag()
      fireEvent.pointerMove(result.container.firstChild as Element, { clientX: 100, clientY: 50 })
      await flushFrames(1)
      const out = {
        ops: JSON.parse(JSON.stringify(fake.ops)) as Op[],
        diag: { ...fake.diag },
        record: on ? onlyRecord() : projectionMap()?.['no-key-expected'],
      }
      result.unmount()
      setSearch('')
      return out
    }
    const off = await measure(false)
    const on = await measure(true)

    // flag off: окна нет, 0 новых window-ключей RenderProjection
    expect(projectionMap()).toBeUndefined()
    expect(Object.keys(window).filter((k) => /RenderProjection/.test(k))).toEqual([])
    // drawing/state-changing op-log off == on (diagnostic reads в op-log не входят)
    expect(on.ops).toEqual(off.ops)
    // diagnostic reads: OFF 0; ON ≤1 getTransform и чтения ctx.canvas.width/height на paint
    expect(off.diag.getTransform).toBe(0)
    expect(on.diag.getTransform).toBe(1)
    expect(on.diag.canvasWidth).toBe(1)
    expect(on.diag.canvasHeight).toBe(1)
    // узкий claim: mount-time константы (флаг, canvasId-строка, замыкание unmount-эффекта,
    // lifecycle-обновление); «абсолютный ноль аллокаций» не заявляется.
    expect(on.record?.paintStatus).toBe('PAINTED')
  })

  it('T02 EMITTED_VERTEX factual 1:1 + изоляция own-view от C.ref', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [
        { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6000 },
        { t: 0.4, cents: 6300 }, { t: 0.5, cents: 6000 },
        { t: 0.6, cents: 6000 }, { t: 0.7, cents: 6000 },
        { t: 0.8, cents: 6000 },
      ],
      [{ start: 0, endEx: 2, pitch: 6000 }, { start: 2, endEx: 7, pitch: 6000 }],
    )
    // Основной прогон: own-view без payload (p=null, f1Reference задан).
    const { fake } = await mountCanvas({ f1Reference: f1, presentationMode: 'shared' })
    await flushFrames(1)
    const record = onlyRecord()
    const ops = fake.ops

    // Изоляция фикстуры от C.ref: own-view возвращается до legacy paint (:1579),
    // в кадре нет arc/fill, и все stroke со стилем #60A5FA/2.4 принадлежат F1-путям.
    expect(ops.some((o) => o.op === 'arc' || o.op === 'fill')).toBe(false)
    const stroked = record.paths.filter((p) => p.pathStatus === 'STROKED')
    const refStyled = ops.filter((o) => o.op === 'stroke'
      && o.state.strokeStyle === '#60A5FA' && o.state.lineWidth === 2.4)
    expect(refStyled.length).toBe(stroked.length)

    expect(record.viewportIdentity?.viewKind).toBe('ownF1')
    expect(record.paths.every((p) => p.pathStatus === 'STROKED')).toBe(true)
    expectT02Clean(record, ops)

    // Плашки отдельно: fillRect rgba(96,165,250,0.13) по одной на ноту в кадре.
    const plaques = ops.filter((o) => o.op === 'fillRect' && o.state.fillStyle === 'rgba(96,165,250,0.13)')
    expect(plaques.length).toBe(record.paths.length)
    // culled/1-валидная не дают beginPath/stroke
    expect(ops.filter((o) => o.op === 'beginPath').length).toBe(stroked.length)
    expect(ops.filter((o) => o.op === 'stroke').length).toBe(stroked.length)
  })

  it('T03 literal smooth/clamp: despike, clamp, median3, NaN-precondition без JSON-null', async () => {
    // despike: спайк >150¢ от медианы окна заменяется медианой.
    setSearch('renderProj=1')
    const despike = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6600 }, { t: 0.4, cents: 6000 }],
      [{ start: 0, endEx: 4, pitch: 6000 }],
    )
    const r1 = await mountCanvas({ f1Reference: despike })
    await flushFrames(1)
    const rec1 = onlyRecord()
    const pts1 = rec1.paths[0]?.points ?? []
    expect(pts1.map((p) => p.inputCents)).toEqual([6000, 6000, 6600, 6000])
    expect(pts1.map((p) => p.smoothedCents)).toEqual([6000, 6000, 6000, 6000])
    expect(pts1.map((p) => p.smoothingApplied)).toEqual([false, false, true, false])
    expect(rec1.viewportIdentity?.smoothMode).toBe('despike')
    r1.result.unmount()

    // clamp: коридор ±jumpCents вокруг pitchCents ноты (10 кадров 1400, нота 1000).
    const clampPts = Array.from({ length: 10 }, (_, i) => ({ t: 0.1 + i * 0.01, cents: 1400 }))
    const clamp = f1Input(clampPts, [{ start: 0, endEx: 10, pitch: 1000 }])
    const r2 = await mountCanvas({ f1Reference: clamp })
    await flushFrames(1)
    const pts2 = onlyRecord().paths[0]?.points ?? []
    expect(pts2.map((p) => p.smoothedCents)).toEqual(clampPts.map(() => 1400))
    expect(pts2.map((p) => p.outputCents)).toEqual(clampPts.map(() => 1300))
    expect(pts2.map((p) => p.clamped)).toEqual(clampPts.map(() => true))
    expect(pts2.map((p) => p.smoothingApplied)).toEqual(clampPts.map(() => false))
    r2.result.unmount()

    // median3: literально по формуле max(min(a,b), min(max(a,b), c)).
    setSearch('renderProj=1&smooth=median3')
    const med = f1Input(
      [{ t: 0.1, cents: 100 }, { t: 0.2, cents: 300 }, { t: 0.3, cents: 200 }],
      [{ start: 0, endEx: 3, pitch: 200 }],
    )
    const r3 = await mountCanvas({ f1Reference: med })
    await flushFrames(1)
    const rec3 = onlyRecord()
    expect(rec3.viewportIdentity?.smoothMode).toBe('median3')
    expect((rec3.paths[0]?.points ?? []).map((p) => p.smoothedCents)).toEqual([200, 200, 200])
    r3.result.unmount()

    // NaN: нарушение precondition → точка не эмитится и не превращается в JSON-null
    // «как будто число»: явный EXCLUDED_INVALID, inputCents null, никакого NaN в op-log.
    // Payload держит view/вертикаль, чтобы NaN не отравил f1OwnView (precondition-кейс).
    setSearch('renderProj=1')
    const nan = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: Number.NaN }, { t: 0.3, cents: 6000 }],
      [{ start: 0, endEx: 3, pitch: 6000 }],
    )
    const r4 = await mountCanvas({
      explicitPayload: basePayload(), f1Reference: nan,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const rec4 = onlyRecord()
    const nanPt = rec4.paths[0]?.points.find((p) => p.sourcePointIndex === 1)
    expect(nanPt?.projectionStatus).toBe('EXCLUDED_INVALID')
    expect(nanPt?.inputCents).toBeNull()
    expect(nanPt?.smoothedCents).toBeNull()
    const emitted4 = rec4.paths[0]?.points.filter((p) => p.projectionStatus === 'EMITTED_VERTEX') ?? []
    expect(emitted4.length).toBe(2)
    expect(emitted4.every((p) => typeof p.xPx === 'number' && typeof p.yPx === 'number'
      && Number.isFinite(p.xPx) && Number.isFinite(p.yPx))).toBe(true)
    expect(r4.fake.ops.every((o) => o.args.every((a) => typeof a !== 'number' || Number.isFinite(a)))).toBe(true)
  })

  it('T04 статусы/skipped/invalid-in-culled/coverage + негативные precondition-кейсы', async () => {
    setSearch('renderProj=1')
    const pts: PtSpec[] = [
      { t: 0.1, cents: null }, { t: 0.2, cents: 6000, voiced: false },
      { t: 100, cents: 6000 }, { t: 0.4, cents: null },
      { t: 100, cents: 6000 }, { t: 100.1, cents: 6100 }, { t: 0.6, cents: 6000, voiced: false },
      { t: 0.7, cents: 6000 }, { t: 0.8, cents: 6000 }, { t: 0.9, cents: 6000 },
      { t: 1.0, cents: 6000 }, { t: 1.1, cents: 6000 },
    ]
    const f1 = f1Input(pts, [
      { start: 0, endEx: 2 },  // NO_VALID_POINTS
      { start: 2, endEx: 4 },  // 1 valid + вне viewport → FEWER (не CULLED)
      { start: 4, endEx: 7 },  // cull: valid → OUTSIDE_VIEW, invalid → EXCLUDED_INVALID
      { start: 7, endEx: 10 }, // STROKED
      { start: 10, endEx: 12 }, // NOTE_WITHOUT_SEGMENT (segments ниже не покрывают)
    ], { segments: [{ start: 0, endEx: 10 }] })
    await mountCanvas({
      explicitPayload: basePayload(), f1Reference: f1,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const record = onlyRecord()
    expect(record.paintStatus).toBe('PAINTED')
    expect(record.paths.length).toBe(5)
    expect(record.paths.map((p) => p.skipped)).toEqual([
      'NO_VALID_POINTS', 'FEWER_THAN_2_VALID_POINTS', 'CULLED_VIEW', null, null,
    ])
    // <2 раньше cull: 1 валидная вне viewport → EXCLUDED_SKIPPED_PATH, не CULLED_VIEW.
    const n1 = record.paths[1] as RenderProjection['paths'][number]
    expect(n1.points.filter((p) => p.projectionStatus === 'EXCLUDED_SKIPPED_PATH').length).toBe(1)
    // invalid-in-culled: invalid остаётся EXCLUDED_INVALID (приоритет), valid → OUTSIDE_VIEW.
    const n2 = record.paths[2] as RenderProjection['paths'][number]
    expect(n2.points.map((p) => p.projectionStatus)).toEqual(['OUTSIDE_VIEW', 'OUTSIDE_VIEW', 'EXCLUDED_INVALID'])
    expect(n2.points[2]?.inputCents).toBe(6000)
    // sourcePointIndex сохранён у всех исключённых, порядок исходный.
    for (const path of record.paths) {
      expect(path.points.every((p) => Number.isInteger(p.sourcePointIndex))).toBe(true)
      const idx = path.points.map((p) => p.sourcePointIndex)
      expect([...idx].sort((a, b) => a - b)).toEqual(idx)
    }
    // coverage-инварианты.
    const cov = record.coverage
    expect(cov.notesTotal).toBe(record.paths.length)
    expect(cov.notesStroked + cov.notesSkipped).toBe(cov.notesTotal)
    expect(cov.pointsTotal).toBe(12)
    const invalidUnique = new Set<number>()
    for (const path of record.paths) for (const p of path.points) if (p.projectionStatus === 'EXCLUDED_INVALID') invalidUnique.add(p.sourcePointIndex)
    expect(cov.excludedInvalidPoints).toBe(invalidUnique.size)
    expect(cov.excludedNoNotePoints).toBe(12 - unionLen([[0, 2], [2, 4], [4, 7], [7, 10], [10, 12]]))
    expect(cov.excludedNoNotePoints).toBeLessThanOrEqual(cov.pointsTotal)
    // null-таблица.
    for (const path of record.paths) {
      for (const p of path.points) {
        if (p.projectionStatus === 'EMITTED_VERTEX') {
          expect(Number.isFinite(p.xPx)).toBe(true)
          expect(p.yPx as number).toBeGreaterThanOrEqual(2)
          expect(p.yPx as number).toBeLessThanOrEqual(240 - 2)
        } else {
          expect(p.xPx).toBeNull()
          expect(p.yPx).toBeNull()
          expect(p.smoothedCents).toBeNull()
          expect(p.outputCents).toBeNull()
          expect(p.smoothingApplied).toBe(false)
          expect(p.clamped).toBe(false)
        }
      }
    }
    // NOTE_WITHOUT_SEGMENT: painter не смотрит на segments — путь есть, join-класс не выводится.
    expect(record.paths[4]?.pathStatus).toBe('STROKED')

    // Негатив: points=[] при note [0,2) — без падения, NO_VALID_POINTS, coverage
    // остаётся неотрицательным счётчиком (precondition нарушен).
    cleanup()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const empty = f1Input([], [{ start: 0, endEx: 2 }])
    await mountCanvas({ f1Reference: empty })
    await flushFrames(1)
    const recEmpty = onlyRecord()
    expect(recEmpty.paths[0]?.skipped).toBe('NO_VALID_POINTS')
    expect(recEmpty.paths[0]?.points.map((p) => p.projectionStatus)).toEqual(['EXCLUDED_INVALID', 'EXCLUDED_INVALID'])
    expect(recEmpty.coverage.pointsTotal).toBe(0)
    expect(recEmpty.coverage.excludedNoNotePoints).toBe(0)

    // Негатив bounds: note [10,14) при 12 точках → indices 12/13 вне контура честно
    // записаны EXCLUDED_INVALID с sourcePointIndex; coverage не отрицателен.
    cleanup()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const bounds = f1Input(
      Array.from({ length: 12 }, (_, i) => ({ t: i * 0.01, cents: 6000 })),
      [{ start: 10, endEx: 14 }],
    )
    await mountCanvas({ f1Reference: bounds })
    await flushFrames(1)
    const recBounds = onlyRecord()
    const outOfRange = recBounds.paths[0]?.points.filter((p) => p.sourcePointIndex >= 12) ?? []
    expect(outOfRange.map((p) => p.sourcePointIndex)).toEqual([12, 13])
    expect(outOfRange.every((p) => p.projectionStatus === 'EXCLUDED_INVALID' && p.inputCents === null)).toBe(true)
    expect(recBounds.coverage.excludedNoNotePoints).toBeGreaterThanOrEqual(0)
    expect(recBounds.coverage.excludedNoNotePoints).toBeLessThanOrEqual(recBounds.coverage.pointsTotal)
  })

  it('T05 DPR/viewport/transform/pre-transform + cull CSS + paint naming', async () => {
    setSearch('renderProj=1')
    window.devicePixelRatio = 2
    const f1 = f1Input(
      [{ t: 0.125, cents: 6000 }, { t: 0.2, cents: 6000 }],
      [{ start: 0, endEx: 2, pitch: 6000 }],
    )
    const { fake } = await mountCanvas({
      explicitPayload: basePayload(), f1Reference: f1,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    let record = onlyRecord()
    let vi = record.viewportIdentity
    if (!vi) throw new Error('viewportIdentity отсутствует')
    // W,H — painter-аргументы; backing — ctx.canvas.width/height.
    expect(vi.canvas).toEqual({ paintWidthPx: 800, paintHeightPx: 240, widthDevicePx: 1600, heightDevicePx: 480 })
    // dpr_eff = device/paint ≠ device/host.
    expect(vi.canvas.widthDevicePx / vi.canvas.paintWidthPx).toBe(2)
    expect(vi.transform).toEqual({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 })
    // xMap/yMap точные.
    expect(vi.xMap.scalePxPerSec).toBeCloseTo(800 / (vi.view.w1 - vi.view.w0), 12)
    expect(vi.xMap.offsetPx).toBeCloseTo(-vi.view.w0 * vi.xMap.scalePxPerSec, 12)
    expect(vi.yMap.scalePxPerCent).toBeCloseTo(-(240 - 12) / (vi.view.hi - vi.view.lo), 12)
    expect(vi.yMap.offsetPx).toBeCloseTo(240 - 6 - vi.yMap.scalePxPerCent * vi.view.lo, 12)
    // xPx == аргумент moveTo до transform (a=2): transformed вдвое больше.
    const first = record.paths[0]?.points.find((p) => p.projectionStatus === 'EMITTED_VERTEX')
    expect(first?.xPx).toBe(100) // t=0.125 при forceWindow [0,1], W=800
    const transformed = vi.transform.a * (first?.xPx as number) + vi.transform.e
    expect(transformed).toBe(200)
    expect(transformed).not.toBe(first?.xPx)

    // Нетривиальная матрица после mount: xPx не меняется (pre-transform).
    fake.ctx.setTransform(2, 0.5, -0.3, 2, 10, 20)
    await flushFrames(1)
    record = onlyRecord()
    vi = record.viewportIdentity
    if (!vi) throw new Error('viewportIdentity отсутствует')
    expect(vi.transform).toEqual({ a: 2, b: 0.5, c: -0.3, d: 2, e: 10, f: 20 })
    const again = record.paths[0]?.points.find((p) => p.projectionStatus === 'EMITTED_VERTEX')
    expect(again?.xPx).toBe(100)
    expect(vi.transform.a * (again?.xPx as number) + vi.transform.e).toBe(210)

    // cull-граница в CSS px до transform: x=W+5 отсекается, x=W+4 нет.
    cleanup()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    window.devicePixelRatio = 1
    const edge = f1Input(
      [
        { t: 1.004, cents: 6000 }, { t: 1.005, cents: 6000 },
        { t: 1.00625, cents: 6000 }, { t: 1.007, cents: 6000 },
      ],
      [{ start: 0, endEx: 2, pitch: 6000 }, { start: 2, endEx: 4, pitch: 6000 }],
    )
    const edgeMount = await mountCanvas({
      explicitPayload: basePayload(), f1Reference: edge,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const recEdge = onlyRecord()
    expect(recEdge.paths[0]?.pathStatus).toBe('STROKED') // first x = 803.2…804 ≤ W+4
    expect(recEdge.paths[1]?.pathStatus).toBe('SKIPPED') // first x = 805 > W+4
    expect(recEdge.paths[1]?.skipped).toBe('CULLED_VIEW')
    expect(recEdge.paths[1]?.points.every((p) => p.projectionStatus === 'OUTSIDE_VIEW')).toBe(true)
    // Та же граница при нетривиальной матрице: cull считается в CSS px до transform.
    edgeMount.fake.ctx.setTransform(3, 1, 0.5, 3, 17, 23)
    await flushFrames(1)
    const recEdge2 = onlyRecord()
    expect(recEdge2.viewportIdentity?.transform).toEqual({ a: 3, b: 1, c: 0.5, d: 3, e: 17, f: 23 })
    expect(recEdge2.paths[0]?.pathStatus).toBe('STROKED')
    expect(recEdge2.paths[1]?.pathStatus).toBe('SKIPPED')

    // Длинная нота: x вне [0,W] допустим (finite) и сохраняется.
    cleanup()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const long = f1Input(
      [{ t: -0.5, cents: 6000 }, { t: 0, cents: 6000 }, { t: 0.5, cents: 6000 }, { t: 1.5, cents: 6000 }],
      [{ start: 0, endEx: 4, pitch: 6000 }],
    )
    await mountCanvas({
      explicitPayload: basePayload(), f1Reference: long,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const recLong = onlyRecord()
    const pathLong = recLong.paths[0]
    expect(pathLong?.pathStatus).toBe('STROKED')
    const xs = (pathLong?.points ?? []).filter((p) => p.projectionStatus === 'EMITTED_VERTEX').map((p) => p.xPx as number)
    expect(xs.every((x) => Number.isFinite(x))).toBe(true)
    expect(xs.some((x) => x < 0)).toBe(true)
    expect(xs.some((x) => x > 800)).toBe(true)
    // STROKED ⇒ bbox пересекает [−4, W+4], y ∈ [2, H−2].
    expect(Math.min(...xs) <= 804 && Math.max(...xs) >= -4).toBe(true)
    for (const p of pathLong?.points ?? []) {
      if (p.projectionStatus !== 'EMITTED_VERTEX') continue
      expect(p.yPx as number).toBeGreaterThanOrEqual(2)
      expect(p.yPx as number).toBeLessThanOrEqual(238)
    }
    // identityKey = существующий trackKey.
    expect(recLong.sourceIdentity?.identityKey)
      .toBe(`${BASE_IDENTITY.trackId}|${BASE_IDENTITY.generation}|${BASE_IDENTITY.url}|${BASE_IDENTITY.optionsKey}`)
  })

  it('T05b host 8px → paintWidthPx=10, widthDevicePx=8 (dpr_eff ≠ device/host)', async () => {
    setSearch('renderProj=1')
    hostRect = { width: 8, height: 8 }
    const { fake } = await mountCanvas({
      f1Reference: f1Input([{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }], [{ start: 0, endEx: 2 }]),
    })
    await flushFrames(1)
    const vi = onlyRecord().viewportIdentity
    if (!vi) throw new Error('viewportIdentity отсутствует')
    expect(vi.canvas).toEqual({ paintWidthPx: 10, paintHeightPx: 10, widthDevicePx: 8, heightDevicePx: 8 })
    // dpr_eff = device/paint = 0.8, а device/host = 1 — это разные величины.
    expect(vi.canvas.widthDevicePx / vi.canvas.paintWidthPx).toBeCloseTo(0.8, 12)
    expect(vi.canvas.widthDevicePx / 8).toBe(1)
    expect(fake.matrix()).toEqual({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
  })

  it('T06 multi-instance / paused lifecycle / unmount(any paintStatus) / StrictMode', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input([{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }], [{ start: 0, endEx: 2 }])
    const r1 = render(<PitchCanvas level="line" f1Reference={f1} paused={true} />)
    const r2 = render(<PitchCanvas level="line" f1Reference={f1} paused={true} />)
    await flushFrames(1)
    // paused=true → кадров нет, записей нет
    expect(projectionMap()).toBeUndefined()
    // unpause первого: draw → запись
    r1.rerender(<PitchCanvas level="line" f1Reference={f1} paused={false} />)
    await flushFrames(2)
    const map1 = projectionMap()
    expect(map1).toBeDefined()
    const id1 = Object.keys(map1 as object)[0] as string
    expect((map1 as Record<string, RenderProjection>)[id1]?.lifecycleState).toBe('ACTIVE')
    const seq1 = (map1 as Record<string, RenderProjection>)[id1]?.seq

    // paused → PAUSED, запись жива (не удалена, не UNMOUNTED)
    r1.rerender(<PitchCanvas level="line" f1Reference={f1} paused={true} />)
    expect((projectionMap() as Record<string, RenderProjection>)[id1]?.lifecycleState).toBe('PAUSED')
    expect((projectionMap() as Record<string, RenderProjection>)[id1]?.seq).toBe(seq1)
    // active → ACTIVE
    r1.rerender(<PitchCanvas level="line" f1Reference={f1} paused={false} />)
    expect((projectionMap() as Record<string, RenderProjection>)[id1]?.lifecycleState).toBe('ACTIVE')
    // paused → PAUSED
    r1.rerender(<PitchCanvas level="line" f1Reference={f1} paused={true} />)
    expect((projectionMap() as Record<string, RenderProjection>)[id1]?.lifecycleState).toBe('PAUSED')

    // Второй инстанс поднимается и получает свой canvasId.
    r2.rerender(<PitchCanvas level="line" f1Reference={f1} paused={false} />)
    await flushFrames(2)
    const map2 = projectionMap() as Record<string, RenderProjection>
    expect(Object.keys(map2).length).toBe(2)
    const id2 = Object.keys(map2).find((k) => k !== id1) as string
    expect(id2).toBeDefined()
    expect(id2).not.toBe(id1)

    // unmount первого удаляет только его запись.
    r1.unmount()
    expect(Object.keys(projectionMap() as object)).toEqual([id2])
    // unmount последнего удаляет ключ карты.
    r2.unmount()
    expect(projectionMap()).toBeUndefined()

    // unmount при NOT_CALLED тоже удаляет запись.
    const r3 = render(<PitchCanvas level="line" />)
    await flushFrames(1)
    expect(onlyRecord().paintStatus).toBe('NOT_CALLED')
    r3.unmount()
    expect(projectionMap()).toBeUndefined()

    // StrictMode: double-effect; после cleanup записи нет; remount без draw (paused) — нет;
    // с draw — есть; повторный draw заменяет запись (seq+1, без накопления).
    const r4 = render(<StrictMode><PitchCanvas level="line" f1Reference={f1} paused={true} /></StrictMode>)
    await flushFrames(2)
    expect(projectionMap()).toBeUndefined()
    r4.rerender(<StrictMode><PitchCanvas level="line" f1Reference={f1} paused={false} /></StrictMode>)
    await flushFrames(2)
    const strictRec = onlyRecord()
    const strictSeq = strictRec.seq
    expect(Object.keys(projectionMap() as object).length).toBe(1)
    fireEvent.pointerMove(r4.container.firstChild as Element, { clientX: 20, clientY: 20 })
    await flushFrames(1)
    const strictRec2 = onlyRecord()
    expect(strictRec2.seq).toBe(strictSeq + 1)
    expect(strictRec2.paths.length).toBe(strictRec.paths.length)
    r4.unmount()
    expect(projectionMap()).toBeUndefined()
  })

  it('T07 own-view / voice-only / early without F1 / возврат кадра', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [{ t: 2, cents: 4400 }, { t: 2.5, cents: 4500 }, { t: 3, cents: 4600 }],
      [{ start: 0, endEx: 3, pitch: 4500 }],
    )
    // ownF1: PAINTED независимо от presentationMode; showRef/showVoice = null.
    const r1 = await mountCanvas({ f1Reference: f1, presentationMode: 'voice-only' })
    await flushFrames(1)
    const rec1 = onlyRecord()
    expect(rec1.paintStatus).toBe('PAINTED')
    expect(rec1.viewportIdentity?.viewKind).toBe('ownF1')
    expect(rec1.viewportIdentity?.view).toEqual(f1OwnView(f1))
    expect(rec1.viewportIdentity?.presentationMode).toBe('voice-only')
    expect(rec1.viewportIdentity?.showRef).toBeNull()
    expect(rec1.viewportIdentity?.showVoice).toBeNull()
    // EMITTED по своему view.
    const ownView = f1OwnView(f1)
    const pt1 = rec1.paths[0]?.points.find((p) => p.projectionStatus === 'EMITTED_VERTEX')
    expect(pt1?.xPx).toBeCloseTo((2 - ownView.w0) / (ownView.w1 - ownView.w0) * 800, 9)
    r1.result.unmount()

    // early без f1 → NOT_CALLED: sourceIdentity null, viewportIdentity null, paths [], seq прежний (0).
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const r2 = render(<PitchCanvas level="line" />)
    await flushFrames(1)
    const rec2 = onlyRecord()
    expect(rec2.paintStatus).toBe('NOT_CALLED')
    expect(rec2.sourceIdentity).toBeNull()
    expect(rec2.viewportIdentity).toBeNull()
    expect(rec2.paths).toEqual([])
    expect(rec2.seq).toBe(0)
    r2.unmount()

    // payload + voice-only + f1 → NOT_CALLED: sourceIdentity копия, viewportIdentity null,
    // showRef/showVoice null, seq прежний.
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const r3 = render(
      <PitchCanvas level="line" explicitPayload={basePayload()} f1Reference={f1}
        presentationMode="voice-only" getDur={() => 10} />,
    )
    await flushFrames(1)
    const rec3 = onlyRecord()
    expect(rec3.paintStatus).toBe('NOT_CALLED')
    expect(rec3.sourceIdentity?.trackId).toBe(BASE_IDENTITY.trackId)
    expect(rec3.viewportIdentity).toBeNull()
    expect(rec3.paths).toEqual([])
    expect(rec3.seq).toBe(0)
    // возврат кадра → PAINTED seq+1 через pointerMove.
    r3.rerender(
      <PitchCanvas level="line" explicitPayload={basePayload()} f1Reference={f1}
        presentationMode="reference-only" getDur={() => 10} />,
    )
    fireEvent.pointerMove(r3.container.firstChild as Element, { clientX: 50, clientY: 50 })
    await flushFrames(1)
    const rec4 = onlyRecord()
    expect(rec4.paintStatus).toBe('PAINTED')
    expect(rec4.seq).toBe(1)
    r3.unmount()
  })

  it('T08 staleness / input change без draw (без getNow/demoClock)', async () => {
    setSearch('renderProj=1')
    const f1a = f1Input([{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }], [{ start: 0, endEx: 2 }],
      { identity: { trackId: 'A' } })
    const f1b = f1Input([{ t: 0.1, cents: 6200 }, { t: 0.2, cents: 6200 }], [{ start: 0, endEx: 2 }],
      { identity: { trackId: 'B' } })
    const r1 = render(<PitchCanvas level="line" f1Reference={f1a} presentationMode="reference-only" />)
    await flushFrames(1)
    const rec1 = onlyRecord()
    const seq1 = rec1.seq
    const key1 = rec1.sourceIdentity?.identityKey
    // смена входа без draw: flush не рисует (own-view, dirty=false).
    r1.rerender(<PitchCanvas level="line" f1Reference={f1b} presentationMode="shared" />)
    await flushFrames(3)
    const rec2 = onlyRecord()
    expect(rec2.seq).toBe(seq1)
    expect(key1).toBe(`A|${BASE_IDENTITY.generation}|${BASE_IDENTITY.url}|${BASE_IDENTITY.optionsKey}`)
    expect(rec2.sourceIdentity?.identityKey).toBe(key1)
    expect(rec2.sourceIdentity?.trackId).toBe('A') // запись прежняя → STALE относительно нового входа
    // второй draw по pointerMove → PAINTED seq+1, новый identityKey.
    fireEvent.pointerMove(r1.container.firstChild as Element, { clientX: 30, clientY: 30 })
    await flushFrames(1)
    const rec3 = onlyRecord()
    expect(rec3.seq).toBe(seq1 + 1)
    expect(rec3.sourceIdentity?.trackId).toBe('B')
    // draw showRef=false → NOT_CALLED, paths=[], seq прежний; повторный flush seq не меняет.
    r1.rerender(
      <PitchCanvas level="line" explicitPayload={basePayload()} f1Reference={f1b}
        presentationMode="voice-only" getDur={() => 10} />,
    )
    fireEvent.pointerMove(r1.container.firstChild as Element, { clientX: 60, clientY: 60 })
    await flushFrames(1)
    const rec4 = onlyRecord()
    expect(rec4.paintStatus).toBe('NOT_CALLED')
    expect(rec4.paths).toEqual([])
    expect(rec4.seq).toBe(rec3.seq)
    await flushFrames(1)
    expect(onlyRecord().seq).toBe(rec3.seq)
    r1.unmount()
  })

  it('T09 память: sum по путям ≤ Σ длин диапазонов; overlapping notes; union для coverage', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6000 }],
      [{ start: 0, endEx: 2 }, { start: 1, endEx: 3 }],
    )
    const { result } = await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    const rec = onlyRecord()
    // R-D07: points=3, A=[0,2), B=[1,3) → sum=4, union=3.
    const sum = rec.paths.reduce((acc, p) => acc + p.points.length, 0)
    const sumRanges = rec.paths.reduce((acc, p) => acc + (p.pointIndexEndExclusive - p.pointIndexStart), 0)
    expect(sum).toBe(4)
    expect(sum).toBeLessThanOrEqual(sumRanges)
    expect(unionLen([[0, 2], [1, 3]])).toBe(3)
    expect(rec.coverage.excludedNoNotePoints).toBe(3 - 3)
    expect(rec.coverage.excludedInvalidPoints).toBe(0)
    // on: одна замена записи, без накопления истории.
    expect(Object.keys(projectionMap() as object).length).toBe(1)
    fireEvent.pointerMove(result.container.firstChild as Element, { clientX: 10, clientY: 10 })
    await flushFrames(1)
    expect(Object.keys(projectionMap() as object).length).toBe(1)
    // flag off: окно не создаётся (0 per-frame массивов — код-аудит, см. evidence).
    cleanup()
    setSearch('')
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    expect(projectionMap()).toBeUndefined()
  })

  it('T10 provenance: JSON-сериализация без false и без per-point fallback', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input([{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6100 }], [{ start: 0, endEx: 2 }])
    await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    const json = JSON.parse(JSON.stringify(onlyRecord())) as RenderProjection
    expect(json.provenance.midiF).toBe('not-carried')
    expect(json.provenance.fallbackFromMidiF).toBe('unknown')
    expect(json.provenance.midiF as unknown).not.toBe(false)
    expect(json.provenance.fallbackFromMidiF as unknown).not.toBe(false)
    expect(json.provenance.note).toContain('5 треков NOT-VERIFIABLE')
    for (const path of json.paths) {
      for (const pt of path.points) {
        expect(Object.prototype.hasOwnProperty.call(pt, 'fallbackFromMidiF')).toBe(false)
      }
    }
    expect(JSON.stringify(json.provenance)).not.toMatch(/false/)
  })

  it('T12 C5: painter-вход (contour) + annotation-вход (join-класс) + drawnRef-independence', async () => {
    setSearch('renderProj=1')
    // (1) Painter-вход: помеченный синтетический аналог contour.
    const contourF1 = f1Input(
      [
        { t: 0.1, cents: 5900 }, { t: 0.2, cents: 6100 }, // segment [0,2) без NoteSpan
        { t: 0.3, cents: 5900 }, { t: 0.4, cents: 6100 }, { t: 0.5, cents: 5900 },
        { t: 0.6, cents: 6100 }, { t: 0.7, cents: 5900 }, { t: 0.8, cents: 6100 }, // exact 6-frame note
        { t: 100, cents: 6000 }, { t: 100.1, cents: 6000 }, // culled note
      ],
      [{ start: 2, endEx: 8, pitch: 6000 }, { start: 8, endEx: 10, pitch: 6000 }],
      { segments: [{ start: 0, endEx: 2 }, { start: 2, endEx: 8 }, { start: 8, endEx: 10 }] },
    )
    const { result, fake } = await mountCanvas({
      explicitPayload: basePayload(), f1Reference: contourF1,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const rec = onlyRecord()
    // набор путей == contour.notes; event-derived путей нет; короткий segment без NoteSpan не даёт пути.
    expect(rec.paths.map((p) => p.noteIndex)).toEqual([0, 1])
    expect(rec.paths.some((p) => p.pointIndexStart === 0 && p.pointIndexEndExclusive === 2)).toBe(false)
    // (c) exact 6-frame note → STROKED с 6 EMITTED_VERTEX.
    const six = rec.paths[0] as RenderProjection['paths'][number]
    expect(six.pathStatus).toBe('STROKED')
    expect(six.points.filter((p) => p.projectionStatus === 'EMITTED_VERTEX').length).toBe(6)
    // (d) culled note → SKIPPED CULLED_VIEW, без beginPath/stroke/EMITTED.
    const culled = rec.paths[1] as RenderProjection['paths'][number]
    expect(culled.skipped).toBe('CULLED_VIEW')
    expect(culled.points.every((p) => p.projectionStatus === 'OUTSIDE_VIEW')).toBe(true)
    expect(strokeBlocks(fake.ops, isF1Stroke).length).toBe(rec.paths.filter((p) => p.pathStatus === 'STROKED').length)
    // NOTE_OVERLAP не выводится из записи: поля join-класса в схеме нет.
    expect(JSON.stringify(rec)).not.toMatch(/NOTE_OVERLAP|SEGMENT_ONLY/)

    // (2) Annotation-вход (join-класс) — локальная spec-level классификация, не product.
    interface AnnEvent { tStart: number; tEnd: number; frames: number }
    interface AnnNote { start: number; endEx: number }
    const joinCase = (ev: AnnEvent, segs: { start: number; endEx: number }[], notes: AnnNote[]): string => {
      const hop = 0.02
      const sf = Math.round(ev.tStart / hop)
      const ex = sf + ev.frames
      const segOverlap = segs.some((s) => Math.max(0, Math.min(ex, s.endEx) - Math.max(sf, s.start)) > 0)
      const noteOverlaps = notes.filter((n) => Math.max(0, Math.min(ex, n.endEx) - Math.max(sf, n.start)) > 0)
      if (!segOverlap) return 'NO_SOURCE'
      if (noteOverlaps.length === 0) return 'SEGMENT_ONLY'
      return noteOverlaps.length === 1 ? 'NOTE_OVERLAP' : 'MULTIPLE_NOTES'
    }
    const longNote: AnnNote = { start: 10, endEx: 20 }
    // (a) короткое событие в сегменте без ноты → SEGMENT_ONLY.
    expect(joinCase({ tStart: 2 * 0.02, tEnd: 2 * 0.02, frames: 1 }, [{ start: 0, endEx: 5 }], [longNote])).toBe('SEGMENT_ONLY')
    // (b) 1-кадровое событие внутри длинной ноты → NOTE_OVERLAP nested, frames=1, exactNote=false.
    const bSf = 12
    const bOverlap = Math.max(0, Math.min(bSf + 1, longNote.endEx) - Math.max(bSf, longNote.start))
    expect(joinCase({ tStart: bSf * 0.02, tEnd: bSf * 0.02, frames: 1 }, [{ start: 0, endEx: 30 }], [longNote])).toBe('NOTE_OVERLAP')
    expect(bOverlap).toBe(1)
    expect(bSf === longNote.start && bSf + 1 === longNote.endEx).toBe(false)
    // (c) точная 6-кадровая нота → exactNote=true.
    const exactNote: AnnNote = { start: 10, endEx: 16 }
    const cSf = 10
    expect(joinCase({ tStart: cSf * 0.02, tEnd: cSf * 0.02, frames: 6 }, [{ start: 0, endEx: 30 }], [exactNote])).toBe('NOTE_OVERLAP')
    expect(cSf === exactNote.start && cSf + 6 === exactNote.endEx).toBe(true)
    // (d) NoteSpan, исключённый painter: join видит ноту, запись painter'а её пропускает.
    expect(culled.pathStatus).toBe('SKIPPED')
    expect(joinCase({ tStart: 9 * 0.02, tEnd: 9 * 0.02, frames: 1 }, [{ start: 0, endEx: 200 }], [{ start: 8, endEx: 10 }])).toBe('NOTE_OVERLAP')

    // drawnRef-independence: s702 off/on → запись идентична (view принудительный, vertical
    // диапазон ref и F1 совпадает); после нового paint старая запись не мутирована.
    result.unmount()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const runOnce = async (): Promise<{ canon: unknown; rec: RenderProjection }> => {
      const r = await mountCanvas({
        explicitPayload: basePayload(), f1Reference: contourF1,
        forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
      })
      await flushFrames(1)
      const record = onlyRecord()
      r.result.unmount()
      return { canon: canonRecord(record), rec: record }
    }
    setS702(false)
    const off = await runOnce()
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    setS702(true)
    const on = await runOnce()
    setS702(false)
    expect(on.canon).toEqual(off.canon)

    // мутация drawnRef: следующий draw пересобирает drawnRef целиком; старая запись не меняется.
    delete (window as unknown as { __pvizRenderProjection?: unknown }).__pvizRenderProjection
    const r7 = await mountCanvas({
      explicitPayload: basePayload(), f1Reference: contourF1,
      forceWindow: [0, 1], presentationMode: 'reference-only', getDur: () => 10,
    })
    await flushFrames(1)
    const recOld = onlyRecord()
    const snapshot = JSON.stringify(recOld)
    fireEvent.pointerMove(r7.result.container.firstChild as Element, { clientX: 40, clientY: 40 })
    await flushFrames(1)
    const recNew = onlyRecord()
    expect(JSON.stringify(recOld)).toBe(snapshot) // не алиасит drawnRef/новую запись
    expect(recNew).not.toBe(recOld)
    expect(recNew.paths).not.toBe(recOld.paths)
    r7.result.unmount()
  })

  it('T13 fake fidelity: per-canvas op-log/матрица, save/restore, transform state, градиент, diagnostics', async () => {
    const a = document.createElement('canvas')
    const b = document.createElement('canvas')
    const fa = createFakeCtx(a)
    const fb = createFakeCtx(b)
    // два canvas → два op-лога, две матрицы, свой ctx.canvas
    expect(fa.ops).not.toBe(fb.ops)
    expect(fa.ctx.canvas === a).toBe(true)
    expect(fb.ctx.canvas === b).toBe(true)
    fa.ctx.beginPath()
    expect(fa.ops.length).toBe(1)
    expect(fb.ops.length).toBe(0)
    // matrix state через setTransform/translate/scale/rotate/resetTransform
    fa.ctx.setTransform(1, 0, 0, 1, 0, 0)
    fa.ctx.translate(5, 7)
    expect(fa.matrix()).toEqual({ a: 1, b: 0, c: 0, d: 1, e: 5, f: 7 })
    fa.ctx.scale(2, 3)
    expect(fa.matrix()).toEqual({ a: 2, b: 0, c: 0, d: 3, e: 5, f: 7 })
    fa.ctx.rotate(Math.PI / 2)
    expect(fa.matrix().a).toBeCloseTo(0, 12)
    expect(fa.matrix().b).toBeCloseTo(3, 12)
    expect(fa.matrix().c).toBeCloseTo(-2, 12)
    expect(fa.matrix().d).toBeCloseTo(0, 12)
    const rotated = fa.matrix()
    // save/restore — реальный стек (матрица/dash/стили)
    fa.ctx.setLineDash([2, 3])
    fa.ctx.strokeStyle = '#ff0000'
    fa.ctx.lineWidth = 5
    fa.ctx.save()
    fa.ctx.setTransform(9, 9, 9, 9, 9, 9)
    fa.ctx.setLineDash([])
    fa.ctx.strokeStyle = '#0000ff'
    fa.ctx.lineWidth = 1
    fa.ctx.restore()
    expect(fa.matrix()).toEqual(rotated)
    expect(fa.ctx.getLineDash()).toEqual([2, 3])
    expect(fa.ctx.strokeStyle).toBe('#ff0000')
    expect(fa.ctx.lineWidth).toBe(5)
    fa.ctx.resetTransform()
    expect(fa.matrix()).toEqual({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
    // неизвестный член → throw
    expect(() => (fa.ctx as unknown as { frobnicate: () => void }).frobnicate()).toThrow(/неизвестное чтение|неизвестная запись/)
    // градиент канонизирован
    const g = fa.ctx.createLinearGradient(0, 0, 0, 10)
    g.addColorStop(0, '#fff')
    fa.ctx.fillStyle = g
    const lastSet = fa.ops[fa.ops.length - 1]
    expect(lastSet?.op).toBe('set:fillStyle')
    expect(lastSet?.args[0]).toEqual({ type: 'linear', args: [0, 0, 0, 10], stops: [[0, '#fff']] })
    // diagnostic reads отдельно от drawing op-log
    const opsBefore = fa.ops.length
    const m = fa.ctx.getTransform()
    expect(m).toEqual({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
    expect(fa.ops.length).toBe(opsBefore)
    expect(fa.diag.getTransform).toBe(1)
    // plain {a..f}: числа, без методов DOMMatrix.
    expect(typeof m.a).toBe('number')
    expect('multiply' in m).toBe(false)
    // getImageData не используется как visibility: на полном кадре PitchCanvas не вызывается.
    cleanup()
    setSearch('renderProj=1')
    const { fake } = await mountCanvas({
      f1Reference: f1Input([{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }], [{ start: 0, endEx: 2 }]),
    })
    await flushFrames(1)
    expect(fake.diag.getImageData).toBe(0)
  })

  it('T14 determinism / replay-balance: два прогона → одинаковый op-log и канон записи', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6600 }, { t: 0.4, cents: 6000 }],
      [{ start: 0, endEx: 4, pitch: 6000 }],
    )
    const { result, fake } = await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    const measure = async (): Promise<{ ops: Op[]; rec: unknown }> => {
      fake.clearLog()
      fireEvent.pointerMove(result.container.firstChild as Element, { clientX: 10, clientY: 10 })
      await flushFrames(1)
      return { ops: JSON.parse(JSON.stringify(fake.ops)) as Op[], rec: canonRecord(onlyRecord()) }
    }
    const run1 = await measure()
    const run2 = await measure()
    expect(run2.ops).toEqual(run1.ops)
    expect(run2.rec).toEqual(run1.rec)
    // replay-balance: каждый stroke имеет beginPath и ≥1 moveTo; имена ops замкнуты.
    const blocks = strokeBlocks(run1.ops)
    expect(blocks.length).toBeGreaterThan(0)
    for (const b of blocks) {
      expect(b.vertices.length).toBeGreaterThan(0)
      expect(b.vertices[0]?.op).toBe('moveTo')
    }
    const allowed = new Set([
      'clearRect', 'fillRect', 'strokeRect', 'fillText', 'beginPath', 'closePath', 'moveTo', 'lineTo',
      'quadraticCurveTo', 'bezierCurveTo', 'arc', 'stroke', 'fill', 'clip', 'setLineDash', 'save',
      'restore', 'setTransform', 'transform', 'scale', 'translate', 'rotate', 'resetTransform',
      'createLinearGradient', 'createRadialGradient', 'createPattern', 'measureText', 'getLineDash',
      'getTransform', 'getImageData',
    ])
    for (const o of run1.ops) {
      expect(allowed.has(o.op) || o.op.startsWith('set:')).toBe(true)
    }
  })

  it('T15 negative control x+1: мутация EMITTED → T02 красный с точным сообщением, затем чисто', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6000 }],
      [{ start: 0, endEx: 3, pitch: 6000 }],
    )
    const { fake } = await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    const record = onlyRecord()
    expectT02Clean(record, fake.ops)
    const mutated = JSON.parse(JSON.stringify(record)) as RenderProjection
    const target = mutated.paths[0]?.points.find((p) => p.projectionStatus === 'EMITTED_VERTEX')
    if (!target || target.xPx === null) throw new Error('нет EMITTED-вершины для мутации')
    target.xPx += 1
    expect(() => expectT02Clean(mutated, fake.ops)).toThrow(/xPx/)
    expect(() => expectT02Clean(mutated, fake.ops)).toThrow(/moveTo\/lineTo/)
    // чистый прогон снова зелёный
    expectT02Clean(record, fake.ops)
  })

  it('T16 raw op-log + projection JSON + независимый чекер; два прогона → одинаковый hash', async () => {
    setSearch('renderProj=1')
    const f1 = f1Input(
      [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6300 }, { t: 0.4, cents: 6000 }],
      [{ start: 0, endEx: 4, pitch: 6000 }],
    )
    const { result, fake } = await mountCanvas({ f1Reference: f1 })
    await flushFrames(1)
    interface CheckReport { ok: boolean; problems: string[]; hash: string }
    // Независимый чекер работает по JSON-строкам: не читает массивы записи напрямую.
    const independentCheck = (rawOps: string, rawProj: string): CheckReport => {
      const ops = JSON.parse(rawOps) as { op: string; args: unknown[] }[]
      const proj = JSON.parse(rawProj) as RenderProjection
      const problems: string[] = []
      const blocks: number[][][] = []
      let open = false
      let verts: number[][] = []
      for (const o of ops) {
        if (o.op === 'beginPath') {
          if (open) problems.push('beginPath без stroke')
          open = true; verts = []
        } else if (o.op === 'moveTo' || o.op === 'lineTo') {
          if (!open) problems.push(`${o.op} без beginPath`)
          verts.push([o.args[0] as number, o.args[1] as number])
        } else if (o.op === 'stroke') {
          if (!open) problems.push('stroke без beginPath')
          if (verts.length === 0) problems.push('stroke без moveTo')
          blocks.push(verts); open = false
        }
      }
      const stroked = proj.paths.filter((p) => p.pathStatus === 'STROKED')
      if (ops.filter((o) => o.op === 'beginPath').length !== stroked.length) problems.push('beginPath ≠ STROKED')
      if (ops.filter((o) => o.op === 'stroke').length !== stroked.length) problems.push('stroke ≠ STROKED')
      stroked.forEach((path, i) => {
        const emitted = path.points.filter((p) => p.projectionStatus === 'EMITTED_VERTEX')
        const block = blocks[i] ?? []
        if (emitted.length !== block.length) problems.push(`путь ${i}: EMITTED ${emitted.length} ≠ вершин ${block.length}`)
        emitted.forEach((pt, j) => {
          const v = block[j]
          if (!v || v[0] !== pt.xPx || v[1] !== pt.yPx) problems.push(`путь ${i} вершина ${j}: расхождение x/y`)
        })
      })
      return { ok: problems.length === 0, problems, hash: djb2(rawOps + rawProj) }
    }
    const run = async (): Promise<{ raw: string; proj: string; report: CheckReport }> => {
      fake.clearLog()
      fireEvent.pointerMove(result.container.firstChild as Element, { clientX: 15, clientY: 15 })
      await flushFrames(1)
      const record = onlyRecord()
      const raw = JSON.stringify(fake.ops)
      const proj = JSON.stringify(record)
      const report = independentCheck(raw, proj)
      // seq/canvasId/instance-поля не входят в канон replay: hash по канону записи.
      return { raw, proj, report: { ...report, hash: djb2(raw + JSON.stringify(canonRecord(record))) } }
    }
    const a = await run()
    const b = await run()
    expect(a.report.problems).toEqual([])
    expect(a.report.ok).toBe(true)
    expect(b.report.hash).toBe(a.report.hash)
    // Артефакты для внешнего чекера (verify-c5-independent.mjs, вне src): raw op-log + projection.
    // eslint-disable-next-line no-console
    console.log('[T16 raw-oplog]', a.raw)
    // eslint-disable-next-line no-console
    console.log('[T16 projection]', a.proj)
    // eslint-disable-next-line no-console
    console.log('[T16 canonical-hash]', a.report.hash)
  })

  it('T17 prod-bundle flag-off behavioral: DEV=false → флаг не включается, окна нет, op-log не изменён', async () => {
    vi.stubEnv('DEV', false)
    vi.resetModules()
    try {
      const freshRtl = await import('@testing-library/react')
      const freshCanvas = await import('../PitchCanvas')
      const freshDev = await import('../../../sandbox702/pitchline/dev-diagnostics')
      expect(freshDev.DEV_DIAGNOSTICS).toBe(false)
      expect(freshDev.diagnosticHas(freshDev.DEV_DIAGNOSTICS, new URLSearchParams('renderProj=1'), 'renderProj')).toBe(false)
      const f1 = f1Input(
        [{ t: 0.1, cents: 6000 }, { t: 0.2, cents: 6000 }, { t: 0.3, cents: 6000 }],
        [{ start: 0, endEx: 3, pitch: 6000 }],
      )
      const runProd = async (search: string): Promise<Op[]> => {
        setSearch(search)
        const r = freshRtl.render(<freshCanvas.PitchCanvas level="line" f1Reference={f1} presentationMode="reference-only" />)
        const cbs = rafQueue
        rafQueue = []
        await freshRtl.act(async () => { cbs.forEach((cb) => cb(performance.now())) })
        const el = r.container.querySelector('canvas') as HTMLCanvasElement
        const fake = fakeOf(el)
        const ops = JSON.parse(JSON.stringify(fake.ops)) as Op[]
        r.unmount()
        return ops
      }
      const withParam = await runProd('renderProj=1')
      expect(projectionMap()).toBeUndefined()
      const withoutParam = await runProd('')
      expect(withParam).toEqual(withoutParam)
      expect(withParam.length).toBeGreaterThan(0)
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
      setSearch('')
    }
  })
})
