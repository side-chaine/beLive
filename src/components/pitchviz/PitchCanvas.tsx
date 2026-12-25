// Пич_Визуал · полотно питча. Встаёт внутрь .plot вместо <PitchSketch />.
// Геометрию колонки НЕ считает: host заполняет .plot, canvas — DPR-aware, ResizeObserver.
// Без импортов движка, без записи в сторы, без any. Данные — пропсы от session owner (explicit loader живёт в RehearsalRail).
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './PitchCanvas.module.css'
import { type Frame, type PitchVizData, type Plaque, type PresentationMode, type Span, type VoiceFrame, type ZoomLevel } from './contract'
import { anchorWindow, buildNotes, isEnd, QUANT_PORT, type SegFrame } from './notes'
import { measureNotes, paintNotes, type NoteDrawn } from './notes-render'
import { runNoteChecks } from './note-checks'
import {
  billyState, buildColumnLayer, coverageRatio, cursorTime, dragEnd, fmt, frameAt, frameIndex,
  framesPerPixel, gapLimitOf, honestRange, honestRangeCents, horizonAt, lodColumns, medianDeltaSec,
  splitSegments, stepSec, styleOf, tSec, voiceSourceForPaint, voiceStyleOf, windowFor,
  type DrawnRecord, type Style,
} from './core'
import { a8Probe, applyA8ToFrames, type A8Stats } from './a8-smoothing'
import { applyOctaveConsistency, octaveOffsets, octaveProbe, OCTAVE_DEFAULTS, type OctaveOptions, type OctaveStats } from './octave-consistency'
import { getA8RawSource } from './a8-raw-source'
import { createP0JitterProbe, installP0JitterProbe, type P0JitterProbe } from './p0-jitter-probe'
import { buildCoverageMap, soloPixelCounts } from './p0-coverage-probe'
import { blendContours } from './blend-contours'
import { interpolateQuantizedFrames } from './a8-interpolate'
import { buildR43Diagnostics, r43SyntheticControls, type R43DiagnosticsInput } from './r43-diagnostics'
import { usePitchVizStore } from '../../stores/pitchViz.store'
import { useAudioStore } from '../../stores/audio.store'
import type { F1Identity, F1ReferenceInput } from '../../sandbox702/pitchline/f1-source'
import {
  DEV_DIAGNOSTICS,
  canShowA8Layer,
  canShowOctaveRenderFilter,
  canShowR3Panel,
  diagnosticHas,
  diagnosticParam,
  s702DiagnosticMode,
} from '../../sandbox702/pitchline/dev-diagnostics'
import { f1DiagOnce, resetF1DiagOnce } from '../../sandbox702/pitchline/f1-diag'
import { DEFAULT_PARAMS } from '../../sandbox702/pitchline/contract'
import { readSmoothMode, smoothCents } from '../../sandbox702/pitchline/smoothing'
import { perfDraw, perfDrew, perfEnter, perfLeave, perfLoopPoints, perfMatches, perfRaf, perfRetarget, perfStart } from '../../sandbox702/pitchline/perf-probe'
import type { SessionViewport } from './session-viewport'
import { unionRanges } from './session-viewport'
import { paintScaleLadderF1, type ScaleLadderView } from './scale-ladder-layer'
import {
  RENDER_PROJECTION_VERSION,
  type ProjectionStatus,
  type RenderProjection,
  type RenderProjectionPath,
  type RenderProjectionPoint,
  type RenderProjectionProvenance,
  type RenderProjectionSmoothMode,
  type RenderProjectionSourceIdentity,
  type SkippedReason,
} from './render-projection'

/** DEV: отчёты печатаются один раз на трек, а не один раз на вкладку. */
let corridorReported = false
let diagnosticTrackKey = ''
/** Гистерезис LOD на канвас: состояние по объекту drawnRef, не глобально. */
const lodState = new WeakMap<object, { ref: boolean; voice: boolean }>()

// ── RenderProjection-v1.1 (DEV-only, ?renderProj=1) ─────────────────────────
// Схема и правила: team-m/.../c6join-v11-2026-12-19/STAGE3-001-V11-FINAL.md §C.2–C.6.
/** Счётчик инстансов полотна: canvasId стабилен в инстансе и уникален между ними. */
let renderProjectionCanvasCounter = 0

/** identityKey = существующий trackKey (PitchCanvas.tsx:1228), одна формула на два места. */
function f1IdentityKey(identity: F1Identity): string {
  return `${identity.trackId}|${identity.generation}|${identity.url}|${identity.optionsKey}`
}

/** Длина объединения индексных диапазонов: coverage считается по union, не по сумме. */
function unionRangeLength(ranges: readonly (readonly [number, number])[]): number {
  const sorted = ranges.filter(([a, b]) => b > a).slice().sort((x, y) => x[0] - y[0])
  let total = 0
  let start = 0
  let end = 0
  let open = false
  for (const [a, b] of sorted) {
    if (!open) { start = a; end = b; open = true; continue }
    if (a > end) { total += end - start; start = a; end = b } else if (b > end) { end = b }
  }
  if (open) { total += end - start }
  return total
}

/** Провенанс источника: константа §C.2; false запрещён. */
const RENDER_PROJECTION_PROVENANCE: RenderProjectionProvenance = {
  midiF: 'not-carried',
  fallbackFromMidiF: 'unknown',
  note: 'F1ReferenceInput/контур не несёт midiF; 6 raw без midiF; Hurt G1 70=69+1 только Hurt; 5 треков NOT-VERIFIABLE; per-point fallback в v1.1 нет',
}

/** Внутренний recorder-контекст кадра: живёт только при renderProjFlag. */
interface ProjPaintCtx {
  canvasId: string
  seq: { current: number }
  presentationMode: PresentationMode | null
  viewKind: 'payload' | 'ownF1'
  showRef: boolean | null
  showVoice: boolean | null
}

/** Собранное за один вызов paintF1Reference: публикуется в конце как PAINTED. */
interface RenderProjectionRecorder {
  ctx: ProjPaintCtx
  seq: number
  smoothMode: RenderProjectionSmoothMode
  transform: { a: number; b: number; c: number; d: number; e: number; f: number }
  widthDevicePx: number
  heightDevicePx: number
  paths: RenderProjectionPath[]
}

/** Карта по canvasId; создаётся только под флагом. */
function publishRenderProjection(record: RenderProjection): void {
  const w = window as unknown as Record<string, unknown>
  let map = w.__pvizRenderProjection as Record<string, RenderProjection> | undefined
  if (!map) { map = {}; w.__pvizRenderProjection = map }
  map[record.canvasId] = record
}

function copySourceIdentity(identity: F1Identity): RenderProjectionSourceIdentity {
  return {
    trackId: identity.trackId,
    url: identity.url,
    optionsKey: identity.optionsKey,
    sampleRateHz: identity.sampleRateHz,
    hopSamples: identity.hopSamples,
    frameSize: identity.frameSize,
    generation: identity.generation,
    contentHash: identity.contentHash ?? null,
    algorithmVersion: identity.algorithmVersion ?? null,
    identityKey: f1IdentityKey(identity),
  }
}

function projectionPoint(
  sourcePointIndex: number,
  inputCents: number | null,
  projectionStatus: ProjectionStatus,
): RenderProjectionPoint {
  return {
    sourcePointIndex, inputCents,
    smoothedCents: null, outputCents: null,
    smoothingApplied: false, clamped: false,
    projectionStatus, xPx: null, yPx: null,
  }
}

function projectionPath(
  noteIndex: number,
  note: { noteId: string; pointIndexStart: number; pointIndexEndExclusive: number },
  seq: number,
  pathStatus: 'STROKED' | 'SKIPPED',
  skipped: SkippedReason | null,
  points: RenderProjectionPoint[],
  canvasId: string,
): RenderProjectionPath {
  return {
    pathId: `${canvasId}:${seq}:${noteIndex}`,
    noteIndex,
    noteId: note.noteId,
    seq,
    pointIndexStart: note.pointIndexStart,
    pointIndexEndExclusive: note.pointIndexEndExclusive,
    pathStatus,
    skipped,
    points,
  }
}

/**
 * NOT_CALLED (§C.4): painter F1 в этом draw не вызван.
 * sourceIdentity — копия identity, если f1Reference есть, иначе null; viewportIdentity null;
 * paths=[]; seq прежний (растёт только на PAINTED).
 */
function writeNotCalledProjection(proj: ProjPaintCtx, identity: F1Identity | null): void {
  publishRenderProjection({
    schema: RENDER_PROJECTION_VERSION,
    algorithmVersion: RENDER_PROJECTION_VERSION,
    canvasId: proj.canvasId,
    seq: proj.seq.current,
    paintStatus: 'NOT_CALLED',
    lifecycleState: 'ACTIVE',
    sourceIdentity: identity ? copySourceIdentity(identity) : null,
    viewportIdentity: null,
    provenance: RENDER_PROJECTION_PROVENANCE,
    coverage: {
      notesTotal: 0, notesStroked: 0, notesSkipped: 0,
      pointsTotal: 0, excludedInvalidPoints: 0, excludedNoNotePoints: 0,
    },
    paths: [],
  })
}

/**
 * PAINTED (§C.2): запись заменяется целиком; seq уже вычислен (+1) и фиксируется здесь.
 * coverage-инварианты: notesTotal=paths.length; pointsTotal=contour.points.length;
 * excludedInvalidPoints — уникальные sourcePointIndex; excludedNoNotePoints по union.
 */
function publishPaintedProjection(
  rec: RenderProjectionRecorder,
  input: F1ReferenceInput,
  v: View,
  W: number,
  H: number,
): void {
  const proj = rec.ctx
  proj.seq.current = rec.seq
  const invalidIdx = new Set<number>()
  for (const path of rec.paths) {
    for (const pt of path.points) {
      if (pt.projectionStatus === 'EXCLUDED_INVALID') { invalidIdx.add(pt.sourcePointIndex) }
    }
  }
  const noteRanges: [number, number][] = []
  for (const n of input.contour.notes) {
    if (n) { noteRanges.push([n.pointIndexStart, n.pointIndexEndExclusive]) }
  }
  const pointsLen = input.contour.points.length
  // Precondition 0≤start<endEx≤points.length: вне контракта union ограничен длиной
  // контура, чтобы coverage оставался неотрицательным счётчиком.
  const unionLen = Math.min(pointsLen, unionRangeLength(noteRanges))
  const xScale = W / (v.w1 - v.w0)
  const yScale = -(H - 12) / (v.hi - v.lo)
  publishRenderProjection({
    schema: RENDER_PROJECTION_VERSION,
    algorithmVersion: RENDER_PROJECTION_VERSION,
    canvasId: proj.canvasId,
    seq: rec.seq,
    paintStatus: 'PAINTED',
    lifecycleState: 'ACTIVE',
    sourceIdentity: copySourceIdentity(input.identity),
    viewportIdentity: {
      canvas: {
        paintWidthPx: W, paintHeightPx: H,
        widthDevicePx: rec.widthDevicePx, heightDevicePx: rec.heightDevicePx,
      },
      transform: rec.transform,
      view: { w0: v.w0, w1: v.w1, lo: v.lo, hi: v.hi },
      viewKind: proj.viewKind,
      xMap: { scalePxPerSec: xScale, offsetPx: -v.w0 * xScale },
      yMap: {
        scalePxPerCent: yScale,
        offsetPx: H - 6 - yScale * v.lo,
        formula: 'Yv(c)=H−6−(c−lo)/(hi−lo)·(H−12)',
        clampMinPx: 2,
        clampMaxPx: H - 2,
        yFormula: 'ny(c)=clamp(Yv(c),2,H−2)',
      },
      smoothMode: rec.smoothMode,
      corridorClampCents: DEFAULT_PARAMS.jumpCents,
      cullMarginPx: 4,
      presentationMode: proj.presentationMode,
      showRef: proj.showRef,
      showVoice: proj.showVoice,
    },
    provenance: RENDER_PROJECTION_PROVENANCE,
    coverage: {
      notesTotal: rec.paths.length,
      notesStroked: rec.paths.filter((x) => x.pathStatus === 'STROKED').length,
      notesSkipped: rec.paths.filter((x) => x.pathStatus === 'SKIPPED').length,
      pointsTotal: pointsLen,
      excludedInvalidPoints: invalidIdx.size,
      excludedNoNotePoints: Math.max(0, pointsLen - unionLen),
    },
    paths: rec.paths,
  })
}

export interface PitchVizStatus { badge: string; tag: string; billy: string; plaques: Plaque[] }

interface Props {
  level: ZoomLevel
  /** T5.1: готовый payload от session owner (explicit загрузка живёт в RehearsalRail). */
  explicitPayload?: { data: PitchVizData; plaques: Plaque[] } | null
  /** либо готовые данные из интеграции */
  data?: PitchVizData
  /** MP-F1-02: authoritative F1 contour. When provided, the old reference/voice/bricks painters are not used. */
  f1Reference?: F1ReferenceInput | null
  f1Loading?: boolean
  f1Error?: string | null
  /** транспортный клок, read-only; wiring — на стороне интеграции */
  getNow?: () => number
  /** длительность трека для детекта конца в живом потоке (пропс, не импорт стора) */
  getDur?: () => number
  /** жёсткое окно (фуллскрин «весь трек»): перебивает уровни зума */
  forceWindow?: [number, number]
  /** фактический fullscreen-режим whole; включает whole-ветку отключения voice-кирпичей */
  wholeSurface?: boolean
  /** явный демо-клок (плашка), не транспорт */
  demoClock?: boolean
  /** DEV-only: какой полотне разрешено писать замер (?perf=<tag>) */
  perfTag?: string
  /** пауза кадра: мини-холст под полноэкранным оверлеем не рисует и не пушит статус */
  paused?: boolean
  /** T4.1: сессионный вьюпорт — единственный счётчик окна и вертикали, когда передан */
  viewport?: SessionViewport
  /** T2.3: что показывать из пары эталон/голос. Пока только хранится в propsRef. */
  presentationMode?: PresentationMode
  /** Локальный прототип: лестница тональности / мятно-синий контур поверх F1. Не влияет на детектор и selfTest. */
  scaleLadder?: ScaleLadderView | null
  onStatus?: (s: PitchVizStatus) => void
}

// Палитра md1 §6. Токены src/theme не сверены («не установлено»).
const C = {
  ref: '#60A5FA', voice: '#FFB020', creak: '#C084FC',
  seam: 'rgba(255,140,0,.07)', seamEdge: 'rgba(255,140,0,.30)',
  text2: 'rgba(255,255,255,.62)', grid: 'rgba(255,255,255,.06)',
}
interface View { w0: number; w1: number; lo: number; hi: number }
/** 7-й опциональный аргумент selfTest: чистота функции сохраняется, всё через аргумент. */
export interface SelfTestEnv {
  tMaxDrag: number
  view: View | null
  horizon: number
  medRef: number
  medVoice: number
}
interface A8Cache { current: { key: string; frames: Frame[]; stats: A8Stats } | null }

/** T2.1: own view of an F1 contour — independent of the payload window. */
export function f1OwnView(input: F1ReferenceInput): View {
  const times = input.contour.points.map((p) => p.tSec)
  const cents = input.contour.points.filter((p) => p.cents !== null && p.voiced).map((p) => p.cents as number)
  const t0 = times.length ? Math.min(...times) : 0
  const t1 = times.length ? Math.max(...times) : 1
  const lo = cents.length ? Math.min(...cents) - 100 : 0
  const hi = cents.length ? Math.max(...cents) + 100 : 1200
  return { w0: t0, w1: Math.max(t1, t0 + 1), lo, hi }
}

/** C-04: независимая шкала Voice-области в split-режиме (без общего X/Y overlay). */
export function voicePanelModel(input: {
  frames: readonly { tContent: number; f0Cents: number | null }[]
  sr: number
  fallback: { w0: number; w1: number; lo: number; hi: number }
}): { w0: number; w1: number; lo: number; hi: number } {
  let t0 = Infinity
  let t1 = -Infinity
  const cents: number[] = []
  for (const f of input.frames) {
    const t = f.tContent / input.sr
    if (t < t0) t0 = t
    if (t > t1) t1 = t
    if (f.f0Cents !== null) cents.push(f.f0Cents)
  }
  let w0 = Number.isFinite(t0) ? t0 : input.fallback.w0
  let w1 = Number.isFinite(t1) ? t1 : input.fallback.w1
  if (!(w1 - w0 >= 0.5)) { const c = (w0 + w1) / 2; w0 = c - 0.25; w1 = c + 0.25 }
  const range = honestRangeCents(cents)
  const lo = range ? Math.floor(range[0] / 200) * 200 : input.fallback.lo
  const hi = range ? Math.ceil(range[1] / 200) * 200 : input.fallback.hi
  return { w0, w1, lo, hi: hi > lo ? hi : lo + 200 }
}

/** T3.2: единственное условие планирования основного RAF.
 *  paused/inactive поверхность кадров не планирует. */
export function shouldScheduleRaf(paused: boolean | undefined, active: boolean): boolean {
  return !paused && active
}

export function PitchCanvas({ level, explicitPayload, data, f1Reference, f1Loading, f1Error, getNow, getDur, forceWindow, wholeSurface, demoClock, perfTag, paused, presentationMode, viewport, scaleLadder, onStatus }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const cvRef = useRef<HTMLCanvasElement | null>(null)
  const [payload, setPayload] = useState<{ data: PitchVizData; plaques: Plaque[] } | null>(data ? { data, plaques: [] } : null)
  const [load] = useState<'idle' | 'loading' | 'error'>('idle')
  const [clean, setClean] = useState(false)
  const cleanRef = useRef(false)
  const perfOn = perfMatches(perfTag ?? 'canvas')

  const propsRef = useRef({ level, getNow, getDur, forceWindow, wholeSurface, demoClock, f1Reference, f1Loading, f1Error, paused, presentationMode, viewport, scaleLadder })
  propsRef.current = { level, getNow, getDur, forceWindow, wholeSurface, demoClock, f1Reference, f1Loading, f1Error, paused, presentationMode, viewport, scaleLadder }
  const payRef = useRef(payload)
  payRef.current = payload
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 })
  const viewRef = useRef<View | null>(null)
  const targetRef = useRef<View | null>(null)
  const nowRef = useRef(0)
  const clockRef = useRef({ raw: -1, at: 0, smooth: -1 })
  const hoverRef = useRef<{ x: number; y: number } | null>(null)
  const drawnRef = useRef<DrawnRecord>({ edges: [], runs: [], voiceC: [], cols: [] })
  const notesRef = useRef<NoteDrawn[]>([])
  // RenderProjection (§C.2/C.4): id и seq живут в инстансе; id стабилен через paused↔active.
  const canvasIdRef = useRef<string>('')
  if (canvasIdRef.current === '') { canvasIdRef.current = `pvc-${++renderProjectionCanvasCounter}` }
  const projectionSeqRef = useRef(0)
  const diagParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search) : null
  const rawFlag = diagnosticHas(DEV_DIAGNOSTICS, diagParams, 'pvizRaw')
  const fixFlag = diagnosticHas(DEV_DIAGNOSTICS, diagParams, 'pvizFix')
  // RenderProjection-v1.1 recorder: DEV-only, opt-in; без флага окно не трогается.
  const renderProjFlag = diagnosticHas(DEV_DIAGNOSTICS, diagParams, 'renderProj')
  // DEV A/B: ?clockRaw=1 возвращает старое ступенчатое время.
  const rawClockFlag = diagnosticHas(DEV_DIAGNOSTICS, diagParams, 'clockRaw')
  const fixFlagRef = useRef(fixFlag)
  const envRef = useRef<SelfTestEnv | null>(null)
  // A8 — только песок: ?a8=1. Поведение без флага не меняется.
  const a8Flag = canShowA8Layer(DEV_DIAGNOSTICS, diagParams)
  const a8FlagRef = useRef(a8Flag)
  // MP-F1-03: render-level octave filter is diagnostic only.
  // Product ?oct=1 does not touch the primary PitchLine.
  const diagOct = s702DiagnosticMode(DEV_DIAGNOSTICS, diagParams)
  const octFlag = canShowOctaveRenderFilter(DEV_DIAGNOSTICS, diagParams)
  const octTierFlag = diagOct && diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'octTier')
  // ?octDebug=1 — только диагностика: метки сложенных/оставленных октавных залпов.
  const octDebugFlag = octFlag && diagOct && diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'octDebug')
  const soloFlag = diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'solo', 'vocal')
  const a8CacheRef = useRef<{ key: string; frames: Frame[]; stats: A8Stats } | null>(null)
  // Сырые кадры бриджа — скользящее окно. Держим read-only снапшот, чтобы
  // сиреневый A8-слой не пропадал на паузе/seek, не меняя канон и стор.
  const a8RawSnapRef = useRef<{ key: string; byT: Map<number, Frame> } | null>(null)
  // R4.3 — read-only diagnostics. Ни один кадр не меняется, только вход для __pvizR43().
  const r43InputRef = useRef<R43DiagnosticsInput>({
    rawVals: [], decisionVals: [], widthPx: 0, heightPx: 0,
    spanSec: 1, rangeCents: 1200, dtSec: 1024 / 44100, foldsOn: true,
    source: 'none', offlineStatus: 'idle', offlineFrames: 0,
  })
  const dirtyRef = useRef(true)
  // Вертикальный диапазон держим с гистерезисом: иначе при каждом новом кадре
  // honestRange меняется на полутон, и всё полотно «дышит» — это и видно как дёрганье.
  const rangeHoldRef = useRef<{ lo: number; hi: number; since: number } | null>(null)
  const hatchRef = useRef<CanvasPattern | null>(null)
  const statusKeyRef = useRef('')
  const reducedRef = useRef(false)
  const jitterRef = useRef<P0JitterProbe | null>(null)

  useEffect(() => { reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches }, [])

  // A8 raw-слой: поднимаем офлайн-контур стема один раз и следим за сменой трека.
  // Не пишет в сторы, не трогает замок useLivePitchFeed.
  useEffect(() => {
    if (!a8Flag) { return }
    const tick = (): void => { getA8RawSource().ensure() }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => { window.clearInterval(id) }
  }, [a8Flag])

  useEffect(() => {
    if (explicitPayload !== undefined) {
      setPayload(explicitPayload)
      dirtyRef.current = true
      // idle-курсор остаётся 0; якорь окна берёт первый voiced ref∪voice в RAF.
      nowRef.current = 0
      return
    }
    if (data) { setPayload({ data, plaques: [] }); dirtyRef.current = true; return }
    // C-05: данные исчезли → очищаем модель, а не оставляем последний live payload.
    setPayload(null)
    dirtyRef.current = true
  }, [data, explicitPayload])

  const resize = useCallback(() => {
    const host = hostRef.current
    const cv = cvRef.current
    if (!host || !cv) { return }
    const r = host.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    sizeRef.current = { w: Math.max(10, r.width), h: Math.max(10, r.height), dpr }
    cv.width = Math.round(r.width * dpr)
    cv.height = Math.round(r.height * dpr)
    // p0-coverage-probe reads pixels every frame under ?s702=1. Under the default
    // context Chrome falls back to repeated GPU readback and warns; opt in once
    // at context creation so the probe stays cheap.
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) { return }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const tile = document.createElement('canvas')
    tile.width = 7; tile.height = 7
    const g = tile.getContext('2d')
    if (g) {
      g.strokeStyle = C.seam; g.lineWidth = 2.5; g.beginPath()
      g.moveTo(0, 7); g.lineTo(7, 0); g.moveTo(-3.5, 3.5); g.lineTo(3.5, -3.5)
      g.moveTo(3.5, 10.5); g.lineTo(10.5, 3.5); g.stroke()
      hatchRef.current = ctx.createPattern(tile, 'repeat')
    }
    dirtyRef.current = true
  }, [])

  useEffect(() => {
    resize()
    const host = hostRef.current
    if (!host || typeof ResizeObserver === 'undefined') { return }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    return () => { ro.disconnect() }
  }, [resize])

  // статус → бейдж / строка Билли / плашки (только при смене, не каждый кадр)
  useEffect(() => {
    if (paused) { return }
    const p = payRef.current
    const extra: Plaque[] = []
    const f1Mode = propsRef.current.f1Reference != null
    if (f1Mode) {
      const f1 = propsRef.current.f1Reference
      const statusError = propsRef.current.f1Error
      const statusLoading = propsRef.current.f1Loading
      const f1Status = statusError
        ? `F1 · ошибка: ${statusError}`
        : statusLoading
          ? 'F1 · готовлю контур'
          : !f1
            ? 'F1 · контур ещё не готов'
            : f1.contour.segments.length === 0
              ? 'F1 · уверенная высота не найдена'
              : `F1 · ${f1.contour.segments.length} сегментов, ${f1.contour.notes.length} нот`
      extra.push({ kind: 'amber', text: f1Status })
    }
    if (!p) {
      extra.push({ kind: 'amber', text: 'данные не подключены: полотно показывает только сетку и швы' })
    } else {
      if (!propsRef.current.getNow && !propsRef.current.demoClock) {
        extra.push({ kind: 'amber', text: 'время не подключено: курсор стоит на первом озвученном кадре' })
      }
      if (propsRef.current.demoClock) { extra.push({ kind: 'amber', text: 'демо-клок, не транспорт' }) }
      if (a8FlagRef.current) { extra.push({ kind: 'amber', text: 'A8 песок: гистерезис вибрато включён' }) }
      if (!p.data.units || p.data.units.words.length === 0) {
        extra.push({ kind: 'amber', text: 'чип «слово» = окно 1,5 с, не слово' })
      }
    }
    const bs = p ? billyState(p.data, nowRef.current) : null
    const badge = f1Mode
      ? propsRef.current.f1Error
        ? 'F1 · ошибка контура'
        : propsRef.current.f1Loading
          ? 'F1 · загрузка контура'
          : !propsRef.current.f1Reference
            ? 'F1 · жду контур'
            : propsRef.current.f1Reference.contour.segments.length === 0
              ? 'F1 · высота не определена'
              : 'F1 · опорный контур'
      : !p
        ? 'макет · данные не подключены'
      : p.data.meta.writer === 'bridge' && p.data.ref.length === 0
        ? `bridge · ${p.data.bridge?.status ?? p.data.meta.bridge?.state ?? 'кадров нет'}`
      : p.data.meta.stemSha === 'fixture'
        ? 'фикстура · проверка формы'
        : p.data.meta.contract === 'legacy-902'
          ? 'legacy · unconfirmed неизвестен'
          : p.data.meta.tonRef === true
            ? 'тон · эталон партии'
            : p.data.meta.stemRef === true
              ? `v1 · эталон стема${p.data.voice.length > 0 ? ' + голос' : ', голоса нет'}`
              : p.data.voice.length > 0 ? 'v1 · ref+голос' : 'v1 · без голоса'
    const key = badge + (bs ? bs.tag + bs.txt : '')
    if (key !== statusKeyRef.current) {
      statusKeyRef.current = key
      onStatus?.({
        badge, tag: bs?.tag ?? 'none',
        billy: bs?.txt ?? 'Здесь эталона нет — веду текст, не сужу.',
        plaques: [...(p?.plaques ?? []), ...extra],
      })
    }
  }, [payload, level, onStatus, f1Reference, f1Loading, f1Error, paused])

  useEffect(() => { perfStart(perfTag ?? 'canvas') }, [perfTag])

  useEffect(() => {
    if (propsRef.current.paused) { return }
    dirtyRef.current = true
    jitterRef.current?.reset()
    let raf = 0
    let last = 0
    const loop = (ts: number): void => {
      if (!shouldScheduleRaf(propsRef.current.paused, true)) { return }
      raf = requestAnimationFrame(loop)
      if (perfOn) { perfRaf(ts) }
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0
      last = ts
      const p = payRef.current
      const cv = cvRef.current
      if (!cv) { return }
      const ctx = cv.getContext('2d', { willReadFrequently: true })
      if (!ctx) { return }
      const { w: W, h: H } = sizeRef.current
      if (p) {
        const t0 = p.data.ref.length > 0 ? tSec(p.data, p.data.ref[0]) : 0
        const t1 = p.data.ref.length > 0 ? tSec(p.data, p.data.ref[p.data.ref.length - 1]) : 1
        const gn = propsRef.current.getNow
        if (gn) {
          const t = gn()
          const nowMs = performance.now()
          const st = useAudioStore.getState()
          const c = clockRef.current
          let smooth = t
          if (!rawClockFlag && t > 0.001) {
            if (c.raw < 0 || t < c.raw - 0.01 || t - c.raw > 0.25) {
              // старт или seek: сбрасываемся мгновенно, без догоняющего рывка
              clockRef.current = { raw: t, at: nowMs, smooth: t }
              smooth = t
            } else {
              if (t !== c.raw) { clockRef.current = { raw: t, at: nowMs, smooth: c.smooth } }
              const cc = clockRef.current
              const elapsed = st.isPlaying ? (nowMs - cc.at) / 1000 : 0
              const rate = Number.isFinite(st.playbackRate) && st.playbackRate > 0 ? st.playbackRate : 1
              smooth = cc.raw + elapsed * rate
              cc.smooth = smooth
            }
          } else if (t <= 0.001) {
            clockRef.current = { raw: -1, at: 0, smooth: -1 }
          }
          // idle-курсор остаётся 0 (не первый voiced ref): окно якорится ниже.
          if (t <= 0.001) { nowRef.current = 0 } else { nowRef.current = smooth }
          dirtyRef.current = true
        }
        else if (propsRef.current.demoClock) {
          nowRef.current += dt
          if (nowRef.current > t1) { nowRef.current = t0 }
          dirtyRef.current = true
        }
        // Якорь окна: есть контур вперёд — курсор на 40 %; только прошлое — на 85 %.
        // Единицы от 902 уточнят span строки/блока.
        const layerRefNow = p.data.presentation?.ref ?? p.data.ref
        const layerVoiceNow = p.data.presentation?.voice ?? p.data.voice
        const refEnd = layerRefNow.length > 0 ? tSec(p.data, layerRefNow[layerRefNow.length - 1]) : 0
        const voiceEnd = layerVoiceNow.length > 0 ? tSec(p.data, layerVoiceNow[layerVoiceNow.length - 1]) : 0
        const durNow = propsRef.current.getDur ? propsRef.current.getDur() : 0
        const f1Now = propsRef.current.f1Reference
        // tMaxDrag = максимум всех показанных источников; live-ветка max(last+2, now+2, dur) объединена.
        const tMaxDrag = dragEnd({
          refEnd, voiceEnd, dur: durNow, f1End: f1Now ? f1OwnView(f1Now).w1 : 0,
          live: p.data.meta.live === true, now: nowRef.current,
        })
        const idle = nowRef.current <= 0.001
        const firstVoiced = (arr: readonly { tContent: number; f0Cents: number | null }[]): number | null => {
          const f = arr.find((x) => x.f0Cents !== null)
          return f ? f.tContent / p.data.meta.sr : null
        }
        // idle-якорь окна compact/practice — первый voiced ref∪voice, курсор при этом 0.
        const anchorT = idle
          ? (firstVoiced(layerRefNow) ?? firstVoiced(layerVoiceNow) ?? nowRef.current)
          : nowRef.current
        const spanLvl = propsRef.current.level === 'word' ? 1.5 : propsRef.current.level === 'line' ? 8 : 40
        // если 902 отдал единицы — окно берём по НАСТОЯЩИМ границам строк/блоков,
        // иначе временное окно с якорем 40/85 %
        // 902 отдаёт units в СЕКУНДАХ транспорта (unitsClock: 'transport'), а windowFor
        // внутри сравнивает сэмплы — приводим к сэмплам здесь, в одном месте.
        const u = p.data.units
        const hasUnits = !!(u && ((u.lines?.length ?? 0) > 0))
        const toSamples = p.data.meta.unitsClock === 'transport'
        const unitsS = hasUnits && u
          ? {
              words: u.words.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              phrases: u.phrases.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              lines: u.lines.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              blocks: u.blocks.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
            }
          : null
        void toSamples
        const vp = propsRef.current.viewport
        if (vp) {
          // Окно и вертикаль считает вьюпорт: Canvas отдаёт только честные диапазоны.
          const known = vp.getTarget() ?? vp.getWindow()
          const seed = known ? [known.w0, known.w1] : anchorWindow(anchorT, tMaxDrag, spanLvl, 0.4)
          const wide: [number, number] = [seed[0] - 5, seed[1] + 1]
          const confFloor = p.data.meta.confFloor
          const f1 = propsRef.current.f1Reference
          let f1Range: [number, number] | null = null
          if (f1) {
            const cents: number[] = []
            for (const point of f1.contour.points) {
              if (point.tSec < wide[0] || point.tSec > wide[1]) continue
              if (point.cents === null || !point.voiced || point.conf < confFloor) continue
              cents.push(point.cents)
            }
            f1Range = honestRangeCents(cents)
          }
          const sharedAxes = propsRef.current.presentationMode === 'shared'
          const refRange = honestRange((p.data.presentation?.ref ?? p.data.ref).filter((f) =>
            tSec(p.data, f) >= wide[0] && tSec(p.data, f) <= wide[1] && f.conf >= confFloor))
          const voiceRange = honestRange((p.data.presentation?.voice ?? p.data.voice).filter((f) =>
            tSec(p.data, f) >= wide[0] && tSec(p.data, f) <= wide[1] && f.conf >= confFloor))
          // C-05: split = независимые оси, поэтому voice не смешивается с ref; shared (только VERIFIED) может.
          const referenceRange = unionRanges(refRange, f1Range, sharedAxes ? voiceRange : null)
          vp.tick({
            nowSec: nowRef.current,
            tMax: tMaxDrag,
            level: propsRef.current.level,
            referenceRange,
            voiceRange: sharedAxes ? null : voiceRange,
            dtSec: dt,
          })
          const w = vp.getWindow()
          if (w === null) {
            // обе дорожки недоступны: контур не рисуем, RAF продолжается
            dirtyRef.current = false
            return
          }
          viewRef.current = w
        }
        if (!vp) {
        const forced = propsRef.current.forceWindow
        const w = forced
          ? [forced[0], forced[1]] as [number, number]
          : unitsS
            ? windowFor(propsRef.current.level, anchorT, { ...p.data, units: unitsS })
            : anchorWindow(anchorT, tMaxDrag, spanLvl, 0.4)
        const wide = [w[0] - 5, w[1] + 1]
        const confFloor = p.data.meta.confFloor
        const liveRange = honestRange(p.data.ref.filter((f) =>
          tSec(p.data, f) >= wide[0] && tSec(p.data, f) <= wide[1] && f.conf >= confFloor))
        const f1 = propsRef.current.f1Reference
        let visibleF1Range: Span | null = null
        if (f1) {
          const cents: number[] = []
          for (const point of f1.contour.points) {
            if (point.tSec < wide[0] || point.tSec > wide[1]) continue
            if (point.cents === null || !point.voiced || point.conf < confFloor) continue
            cents.push(point.cents)
          }
          visibleF1Range = honestRangeCents(cents)
        }
        // s702: живой поток невидим — ось по видимым F1-точкам.
        // Обычный режим: ось по живому потоку, F1 как запасной источник.
        const range: Span | null = cleanRef.current
          ? (visibleF1Range ?? liveRange)
          : (liveRange ?? visibleF1Range)
        // Диапазон: округляем до полутона (200 ¢) и держим — расширяем сразу, сужаем неохотно.
        if (range) {
          const q = 200
          const lo = Math.floor(range[0] / q) * q
          const hi = Math.ceil(range[1] / q) * q
          const hold = rangeHoldRef.current
          const nowMs = performance.now()
          if (!hold) { rangeHoldRef.current = { lo, hi, since: nowMs } }
          else if (lo < hold.lo || hi > hold.hi) {
            rangeHoldRef.current = { lo: Math.min(lo, hold.lo), hi: Math.max(hi, hold.hi), since: nowMs }
          } else if ((lo > hold.lo + 200 || hi < hold.hi - 200) && nowMs - hold.since > 900) {
            rangeHoldRef.current = { lo, hi, since: nowMs }
          }
        }
        const rHeld = rangeHoldRef.current
        const target: View = {
          w0: w[0], w1: w[1],
          lo: rHeld ? rHeld.lo : (range ? range[0] : 5000),
          hi: rHeld ? rHeld.hi : (range ? range[1] : 7000),
        }
        const cur = targetRef.current
        if (!cur || cur.w0 !== target.w0 || cur.w1 !== target.w1 || cur.lo !== target.lo || cur.hi !== target.hi) {
          targetRef.current = target
          if (perfOn) { perfRetarget() }
          if (!viewRef.current || reducedRef.current) { viewRef.current = target }
          dirtyRef.current = true
        }
        const view = viewRef.current
        const tg = targetRef.current
        if (!reducedRef.current && view && tg) {
          // Окно следует непрерывно. Разовый 180-мс easing сбрасывался на каждом
          // тике часов (16 Гц), то есть втрое чаще, чем успевал доехать — это и
          // была дрожь. Экспоненциальное следование не имеет состояния сброса.
          const k = 1 - Math.exp(-dt / 0.08)
          viewRef.current = {
            w0: view.w0 + (tg.w0 - view.w0) * k,
            w1: view.w1 + (tg.w1 - view.w1) * k,
            lo: view.lo + (tg.lo - view.lo) * k,
            hi: view.hi + (tg.hi - view.hi) * k,
          }
          dirtyRef.current = true
        }
        }
        // env для selfTest: всё через аргумент, чистота функции сохраняется.
        envRef.current = {
          tMaxDrag,
          view: viewRef.current,
          horizon: horizonAt(nowRef.current, tMaxDrag),
          medRef: medianDeltaSec(layerRefNow, p.data.meta.sr, stepSec(p.data)),
          medVoice: medianDeltaSec(layerVoiceNow, p.data.meta.sr, stepSec(p.data)),
        }
      }
      if (!dirtyRef.current) { return }
      dirtyRef.current = false
      const perfT0 = perfOn ? performance.now() : 0
      if (perfOn) { perfEnter(perfTag ?? 'canvas') }
      draw(ctx, W, H, p, viewRef.current, targetRef.current, nowRef.current, hoverRef.current, hatchRef.current,
        drawnRef, notesRef.current, rawFlag, propsRef.current.getDur ? propsRef.current.getDur() : 0,
        !!propsRef.current.forceWindow || !!propsRef.current.wholeSurface, a8Flag, a8CacheRef, a8RawSnapRef, octFlag, octTierFlag, octDebugFlag, jitterRef, soloFlag,
        (i) => { r43InputRef.current = i }, propsRef.current.f1Reference, propsRef.current.presentationMode,
        renderProjFlag, canvasIdRef.current, projectionSeqRef, propsRef.current.scaleLadder)
      if (perfOn) {
        perfLeave()
        perfDraw(performance.now() - perfT0)
        perfDrew()
      }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf) }
  }, [paused])

  // приёмочный зонд — только под песочным флагом, в проде окна нет.
  // ВАЖНО: слой 902 ставит data-s702 на <html> ПОСЛЕ маунта полотна,
  // поэтому подписка на атрибут, а не одноразовая проверка.
  useEffect(() => {
    // §C.4: lifecycleState обновляется только у существующей записи; не создаём и не удаляем.
    const projMap = (window as unknown as Record<string, unknown>).__pvizRenderProjection as
      Record<string, RenderProjection> | undefined
    const projRec = projMap?.[canvasIdRef.current]
    if (projRec) { projRec.lifecycleState = paused ? 'PAUSED' : 'ACTIVE' }
    const install = (): void => {
      const w = window as unknown as Record<string, unknown>
      cleanRef.current = document.documentElement.dataset.s702 === 'on'
      setClean(cleanRef.current)
      if (document.documentElement.dataset.s702 === 'on') {
        if (!jitterRef.current) {
          jitterRef.current = createP0JitterProbe(() => ({
            W: sizeRef.current.w,
            view: viewRef.current,
            target: targetRef.current,
            zoom: propsRef.current.level,
            renderClock: propsRef.current.getNow ? 'transport' : 'perf',
            rate: 1,
            isPlaying: !!propsRef.current.getNow,
            sessionId: payRef.current?.data.meta.stemSha ?? 'unknown',
            storeTime: nowRef.current,
            anchorEpoch: 0,
            mode: propsRef.current.level,
            refLength: payRef.current?.data.ref.length ?? 0,
          }))
          installP0JitterProbe(jitterRef.current)
        }
        // W4 guard: diagnostic object exists before the first A8 draw, so
        // `__pvizA8.raw.offline.*` cannot throw during page load.
        if (a8Flag && !w.__pvizA8) {
          w.__pvizA8 = {
            raw: {
              source: 'pending', frames: 0, snapshot: 0, liveWindow: 0,
              offline: { status: 'idle', progress: 0, frames: 0, key: null, error: null },
              gate: 'no-data', hopSec: 1024 / 44100,
            },
          }
        }
        w.__pviz = {
          selfTest: () => selfTest(payRef.current, drawnRef.current, nowRef.current, hostRef.current, notesRef.current, fixFlagRef.current, envRef.current ?? undefined),
          geometry: () => hostRef.current?.getBoundingClientRect().toJSON() ?? null,
          a8: () => w.__pvizA8 ?? null,
          oct: () => w.__pvizOct ?? null,
          r43: () => w.__pvizR43 ?? null,
          jitter: () => jitterRef.current?.exportJSON() ?? null,
          injectOffset: (px: number) => jitterRef.current?.injectOffset(px),
        }
        // R4.3 — только чтение уже посчитанных A8-кадров. Никакой записи в canvas.
        w.__pvizR43 = {
          ready: () => r43InputRef.current.decisionVals.some((v) => v !== null),
          snapshot: () => buildR43Diagnostics(r43InputRef.current),
          selftest: () => r43SyntheticControls(),
          input: () => ({
            raw: r43InputRef.current.rawVals.length,
            decision: r43InputRef.current.decisionVals.length,
            rawVoiced: r43InputRef.current.rawVals.filter((v) => v !== null).length,
            decisionVoiced: r43InputRef.current.decisionVals.filter((v) => v !== null).length,
            widthPx: r43InputRef.current.widthPx,
            heightPx: r43InputRef.current.heightPx,
            spanSec: r43InputRef.current.spanSec,
            rangeCents: r43InputRef.current.rangeCents,
            dtSec: r43InputRef.current.dtSec,
            foldsOn: r43InputRef.current.foldsOn,
            source: r43InputRef.current.source,
            offlineStatus: r43InputRef.current.offlineStatus,
            offlineFrames: r43InputRef.current.offlineFrames,
          }),
          status: () => ({
            ready: r43InputRef.current.decisionVals.some((v) => v !== null),
            input: {
              raw: r43InputRef.current.rawVals.length,
              decision: r43InputRef.current.decisionVals.length,
              rawVoiced: r43InputRef.current.rawVals.filter((v) => v !== null).length,
              decisionVoiced: r43InputRef.current.decisionVals.filter((v) => v !== null).length,
              source: r43InputRef.current.source,
              offlineStatus: r43InputRef.current.offlineStatus,
              offlineFrames: r43InputRef.current.offlineFrames,
            },
          }),
        }
      } else {
        delete w.__pviz
        delete w.__pvizR43
      }
    }
    install()
    const mo = new MutationObserver(install)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-s702'] })
    return () => {
      mo.disconnect()
      delete (window as unknown as Record<string, unknown>).__pviz
      delete (window as unknown as Record<string, unknown>).__pvizR43
    }
  }, [paused])

  // RenderProjection: UNMOUNTED не персистится (C1) — своя запись удаляется при любом
  // paintStatus (PAINTED и NOT_CALLED); опустевшая карта удаляется целиком.
  // [paused]-cleanup выше запись не воскрешает и не удаляет.
  useEffect(() => () => {
    const w = window as unknown as Record<string, unknown>
    const map = w.__pvizRenderProjection as Record<string, RenderProjection> | undefined
    if (!map) { return }
    delete map[canvasIdRef.current]
    if (Object.keys(map).length === 0) { delete w.__pvizRenderProjection }
  }, [])

  const plaques = (payload?.plaques ?? []).filter(
    (p, i, a) => a.findIndex((q) => q.text === p.text) === i,
  )
  return (
    <div
      className={styles.host}
      ref={hostRef}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        hoverRef.current = { x: e.clientX - r.left, y: e.clientY - r.top }
        dirtyRef.current = true
      }}
      onPointerLeave={() => { hoverRef.current = null; dirtyRef.current = true }}
    >
      <canvas ref={cvRef} className={styles.canvas} role="img" aria-label="Полотно питча: контур эталона и голос, швы «не сужу»" />
      {!clean && load === 'loading' && <div className={styles.center}>загрузка контура…</div>}
      {!clean && load === 'error' && (
        <div className={styles.centerRed}>контур не загружен или не разобран — полотно пустое, это не поломка вида</div>
      )}
      {!clean && !payload && load === 'idle' && (
        <div className={styles.center}>здесь будет контур эталона и твой голос · данные не подключены</div>
      )}
      {!clean && <div className={styles.plaques} aria-live="polite">
        {plaques.map((p) => <span key={p.text} className={p.kind === 'red' ? styles.plaqueRed : styles.plaque}>{p.text}</span>)}
      </div>}
    </div>
  )
}

interface OctRunDebug {
  t0: number
  t1: number
  k: number
  len: number
  mad: number
  action: 'fold-short' | 'fold-tier' | 'kept'
}
interface OctDebug {
  folded: OctRunDebug[]
  longFolded: OctRunDebug[]
  kept: OctRunDebug[]
}
const octDebugEmpty = (): OctDebug => ({ folded: [], longFolded: [], kept: [] })
const octMedian = (a: readonly number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[s.length >> 1] : 0
}
const octMad = (a: readonly number[]): number => {
  const m = octMedian(a)
  return octMedian(a.map((v) => Math.abs(v - m)))
}
/** Render-only разбор залпов для ?octDebug=1. Не трогает модуль Питча и входные кадры. */
function octRunDebug(frames: readonly Frame[], opts: OctaveOptions, sr: number): OctDebug {
  const out = octDebugEmpty()
  if (frames.length === 0) return out
  const shortRun = Math.max(1, Math.round(opts.shortRun ?? OCTAVE_DEFAULTS.shortRun))
  const longSpread = Number.isFinite(opts.longRunSpread)
    ? (opts.longRunSpread as number) : Number.POSITIVE_INFINITY
  const { offsets, solidIndex } = octaveOffsets(frames, opts)
  const cs = solidIndex.map((i) => frames[i].f0Cents as number)
  let i = 0
  while (i < offsets.length) {
    if (offsets[i] === 0) { i++; continue }
    const k = offsets[i]
    let j = i
    while (j < offsets.length && offsets[j] === k) j++
    const len = j - i
    const spread = octMad(cs.slice(i, j))
    const short = len <= shortRun
    const tier = !short && longSpread !== Number.POSITIVE_INFINITY && spread > longSpread
    const run: OctRunDebug = {
      t0: +(frames[solidIndex[i]].tContent / sr).toFixed(2),
      t1: +(frames[solidIndex[j - 1]].tContent / sr).toFixed(2),
      k, len, mad: +spread.toFixed(1),
      action: short ? 'fold-short' : tier ? 'fold-tier' : 'kept',
    }
    if (short) out.folded.push(run)
    else if (tier) out.longFolded.push(run)
    else out.kept.push(run)
    i = j
  }
  return out
}

// ?a8interp=1 диагностика: paint() и счётчики живут в модульной draw(), поэтому ref — модульный.
const a8InterpRef: { current: Record<string, number> | null } = { current: null };

function draw(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  p: { data: PitchVizData; plaques: Plaque[] } | null, view: View | null, target: View | null, now: number,
  hover: { x: number; y: number } | null, hatch: CanvasPattern | null,
  drawnRef: { current: DrawnRecord }, notesOut: NoteDrawn[], rawOn: boolean,
  dur = 0, wholeMode = false, a8On = false, a8Cache?: A8Cache,
  a8RawSnap?: { current: { key: string; byT: Map<number, Frame> } | null },
  octOn = false, octTier = false, octDebug = false,
  jitter?: { current: P0JitterProbe | null },
  soloOn = false,
  r43Sink?: (i: R43DiagnosticsInput) => void,
  f1Reference?: F1ReferenceInput | null,
  presentationMode?: PresentationMode,
  renderProjOn = false,
  canvasId = '',
  projSeq?: { current: number },
  scaleLadder?: ScaleLadderView | null,
): void {
  const drawStart = performance.now()
  const ladderOn = scaleLadder?.enabled === true && !!f1Reference && !renderProjOn
  ctx.clearRect(0, 0, W, H)
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, 'rgba(255,255,255,.03)')
  grad.addColorStop(1, 'rgba(0,0,0,.12)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)
  drawnRef.current = { edges: [], runs: [], voiceC: [], cols: [] }
  // Recorder-контекст кадра (§C.2): только под флагом; без флага один null.
  const proj: ProjPaintCtx | null = renderProjOn && canvasId !== '' && projSeq
    ? { canvasId, seq: projSeq, presentationMode: presentationMode ?? null, viewKind: 'payload', showRef: null, showVoice: null }
    : null
  if (!p || !view) {
    // T2.1: F1 paints on its own view even without a payload window.
    const f1 = f1Reference
    // §C.4: paintStatus по фактическому вызову painter, не по presentationMode.
    if (f1) {
      paintF1Reference(f1, f1OwnView(f1), proj ? { ...proj, viewKind: 'ownF1', showRef: null, showVoice: null } : null)
      if (ladderOn && scaleLadder) {
        paintScaleLadderF1({ ctx, W, H, input: f1, view: f1OwnView(f1), nowSec: now, scale: scaleLadder.scale, opts: scaleLadder.opts })
      }
    } else if (proj) { writeNotCalledProjection(proj, null) }
    return
  }
  const d = p.data
  const layerRef = d.presentation?.ref ?? d.ref
  const layerVoice = d.presentation?.voice ?? d.voice
  const sr = d.meta.sr
  const st = stepSec(d)
  // Медиана Δt по ПОЛНОМУ массиву трека (WeakMap-кэш), до inWin/fromNow.
  const medRef = medianDeltaSec(layerRef, sr, st)
  const medVoice = medianDeltaSec(layerVoice, sr, st)
  const mode = presentationMode ?? 'shared'
  const splitMode = mode === 'split'
  const refBandBottom = splitMode ? H / 2 : H
  const X = (t: number): number => (t - view.w0) / (view.w1 - view.w0) * W
  const Y = (c: number): number => refBandBottom - 6 - (c - view.lo) / (view.hi - view.lo) * (refBandBottom - 12)
  const vModel = splitMode ? voicePanelModel({ frames: layerVoice, sr, fallback: view }) : view
  const vTop = splitMode ? H / 2 : 0
  const Xv = (t: number): number => (t - vModel.w0) / (vModel.w1 - vModel.w0) * W
  const Yv = (c: number): number => H - 6 - (c - vModel.lo) / (vModel.hi - vModel.lo) * (H - vTop - 12)
  // span для fpp берём по target (не по анимируемому view); split-voice — по vModel.
  const spanRef = target ? target.w1 - target.w0 : view.w1 - view.w0
  const spanVoice = splitMode ? vModel.w1 - vModel.w0 : spanRef
  const clean = typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on'
  // 702 · 03.12: в s702 жёлтый эталон по умолчанию скрыт (решение 23.11).
  // В R3-прогоне (?r3=1) он нужен — comparator «спето vs эталон» без него слеп.
  const r3Ref = canShowR3Panel(
    DEV_DIAGNOSTICS,
    typeof location !== 'undefined' ? new URLSearchParams(location.search) : null,
  )
  const refInvisible = clean && !r3Ref
  const drawText = (s: string, x: number, y: number): void => { if (!clean) ctx.fillText(s, x, y) }
  // ОСЬ В НОТАХ: полутоновая сетка + подписи каждые 2 полутона (C4, D4, E4…).
  // 100 центов = полутон, 0 центов = C-1 (как midiToCents в проекте).
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const noteOf = (cents: number): string => {
    const midi = Math.round(cents / 100)
    return `${NOTE[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
  }
  ctx.font = '9.5px ui-monospace, Menlo, Consolas, monospace'
  ctx.textBaseline = 'middle'
  for (let midi = Math.ceil(view.lo / 100); midi * 100 <= view.hi; midi++) {
    const y = Y(midi * 100)
    const isC = ((midi % 12) + 12) % 12 === 0
    const label = midi % 2 === 0
    ctx.strokeStyle = isC ? 'rgba(255,255,255,.16)' : label ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.045)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
    if (label) {
      ctx.fillStyle = isC ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.42)'
      drawText(noteOf(midi * 100), 4, y - 6)
    }
  }
  // ось времени
  const winSec = view.w1 - view.w0
  const stepT = [0.5, 1, 2, 5, 10, 20].find((t) => winSec / t <= 8) ?? 20
  for (let tt = Math.max(0, Math.ceil(view.w0 / stepT) * stepT); tt <= view.w1; tt += stepT) {
    const x = X(tt)
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x, H - 12); ctx.lineTo(x, H); ctx.stroke()
    ctx.fillStyle = C.text2
    const lblT = stepT < 1 ? tt.toFixed(1).replace('.', ',') : fmt(tt)
    drawText(lblT, Math.min(W - 26, Math.max(2, x - 11)), H - 5)
  }
  for (const s of d.seams) {
    const a = s.t0 / sr
    const b = s.t1 / sr
    if (b < view.w0 || a > view.w1) { continue }
    const x0 = X(Math.max(a, view.w0))
    const x1 = X(Math.min(b, view.w1))
    const wBand = x1 - x0
    ctx.globalAlpha = winSec > 12 ? 0.45 : 1
    if (hatch && wBand >= 26) {
      // длинный шов — честная штриховка на всю высоту
      ctx.fillStyle = hatch
      ctx.fillRect(x0, 0, wBand, H)
      ctx.strokeStyle = C.seamEdge; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, H); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.stroke()
    } else if (winSec <= 12) {
      // короткий шов: засечка у нижнего края. На «блоке» засечек сотни и они
      // сбиваются в гребёнку по низу — там шов показывает только длинный штрих.
      ctx.strokeStyle = C.seamEdge; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(x0, H - 8); ctx.lineTo(x0, H - 1); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  const inWin = <T extends { tContent: number }>(fr: T[]): T[] =>
    fr.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
  // SH1: октавная согласованность — только песок (?oct=1), до A8 и до main-line.
  // Канон med7nc и входные кадры не мутируются: фильтр возвращает копии.
  const octOpts = {
    confFloor: d.meta.confFloor,
    ...(octTier ? { longRunSpread: 12 } : {}),
  }
  const rfRaw0 = inWin(layerRef)
  const octRes = octOn ? applyOctaveConsistency(rfRaw0, octOpts) : null
  const octMainStats: OctaveStats | null = octRes ? octRes.stats : null
  let octMainDebug: OctDebug | null = null
  if (octDebug) { octMainDebug = octRunDebug(rfRaw0, octOpts, sr) }
  const rfRaw = octRes ? octRes.frames : rfRaw0
  let octRawStats: OctaveStats | null = null
  let octRawDebug: OctDebug | null = null
  let rf = rfRaw
  const vf = inWin(layerVoice)
  // Конец временной шкалы: объединяет ref/voice/dur/F1 и live-ветку. Дальше используется
  // и как tMaxDrag для окна/isEnd/selfTest env, и для горизонта fromNow.
  const refEndSec = layerRef.length > 0 ? layerRef[layerRef.length - 1].tContent / sr : 0
  const voiceEndSec = layerVoice.length > 0 ? layerVoice[layerVoice.length - 1].tContent / sr : 0
  const f1EndSec = f1Reference ? f1OwnView(f1Reference).w1 : 0
  const tMaxNow = dragEnd({
    refEnd: refEndSec, voiceEnd: voiceEndSec, dur, f1End: f1EndSec,
    live: d.meta.live === true, now,
  })
  const horizon = horizonAt(now, tMaxNow)
  // OWNER 2026-12-15: оранжевый контур голоса в shared идёт от плейхэда назад до края окна —
  // показываем всю спетую историю в пределах вьюпорта; вперёд плейхэда не рисуем (F-06:
  // кадры на паузе штампуются в будущее). split остаётся диагностическим и не режется.
  const FUTURE_EPS_SEC = 0.05
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr <= horizon + FUTURE_EPS_SEC)
  // A8 raw-слой: не меняет канон и не пишет в стор, только рисует сравнение.
  let a8RawFrames: Frame[] = []
  let a8RawSmoothed: Frame[] = []
  let a8RawStats: A8Stats | null = null
  let a8HopSec = st
  let a8RawSourceName: 'offline' | 'snapshot' | 'live' = 'live'
  let a8OfflineDiag: Record<string, unknown> | null = null
  let a8BlendCount = 0
  let coverageBase: Frame[]
  let coverageMap: Record<string, unknown> | null = null
  let a8RawPreOctFrames: Frame[]
  let a8RawStatsSummary: Record<string, number> = {}
  if (a8On) {
    // Диагностика всегда доступна при ?a8=1, даже если кадров в окне нет.
    // Раньше зонд молчал при rfRaw.length === 0 или data-s702 != on —
    // из-за этого было невозможно отличить «флаг не доехал» от «нет данных».
    const plausibleHop = (v: number): boolean => Number.isFinite(v) && v >= 0.005 && v <= 0.1
    const metaHop = d.meta.hopSamples > 0 && d.meta.sr > 0 ? d.meta.hopSamples / d.meta.sr : NaN
    const rawDelta = rfRaw.length > 1 ? rfRaw[1].tContent - rfRaw[0].tContent : NaN
    const sampleHop = Number.isFinite(rawDelta) && d.meta.sr > 0 ? rawDelta / d.meta.sr : NaN
    const msHop = Number.isFinite(rawDelta) ? rawDelta / 1000 : NaN
    const hopSec = plausibleHop(metaHop) ? metaHop
      : plausibleHop(sampleHop) ? sampleHop
        : plausibleHop(msHop) ? msHop : st
    const hopSource = plausibleHop(metaHop) ? 'meta'
      : plausibleHop(sampleHop) ? 'frames-samples'
        : plausibleHop(msHop) ? 'frames-ms' : 'fallback'
    a8HopSec = hopSec
    // Сырой контур из стора движка — до med7nc. Только чтение, только под флагом.
    // Стор — скользящее окно бриджа: на паузе/seek оно пустеет, поэтому держим
    // собственный read-only снапшот по tContent, чтобы сиреневая линия не исчезала.
    const rawStore = usePitchVizStore.getState().ref
    const rawKey = [d.meta.stemSha, d.meta.sr, d.meta.hopSamples].join('|')
    let snap = a8RawSnap?.current
    if (!snap || snap.key !== rawKey) {
      snap = { key: rawKey, byT: new Map<number, Frame>() }
      if (a8RawSnap) { a8RawSnap.current = snap }
    }
    for (const f of rawStore) { snap.byT.set(f.tContent, f) }
    const rawAll = [...snap.byT.values()].sort((a, b) => a.tContent - b.tContent)
    // Никита 23.11: линия обязана быть видна сразу при загрузке трека, а не только
    // в уже посещённых бриджом секундах. Поднимаем наш read-only offline-контур
    // (a8-raw-source.ts) — он не трогает замок useLivePitchFeed и канон med7nc.
    const offline = getA8RawSource()
    a8OfflineDiag = {
      status: offline.status, progress: offline.progress,
      frames: offline.frames.length, key: offline.key, error: offline.error,
      stats: offline.stats,
      voiced: offline.stats.voiced ?? 0,
      nullF0: offline.stats.nullF0 ?? 0,
      octFixes: offline.stats.octFixes ?? 0,
      stabilized: !diagnosticParam(
        DEV_DIAGNOSTICS,
        typeof location !== 'undefined' ? new URLSearchParams(location.search) : null,
        'a8stab',
        '0',
      ),
    }
    const offlineReady = offline.status === 'ready' && offline.frames.length > 0
    // Офлайн-кадры в мс (meta.sr=1000 у живого фида); приводим к временной базе payload.
    const offlineScale = sr === 1000 ? 1 : sr / 1000
    const offlineScaled: Frame[] = offline.frames.map((f) => ({
      ...f, tContent: Math.round(f.tContent * offlineScale),
    }))
    if (offlineReady) {
      // CENTER blend-contract: offline — coverage canon; live меняет ТОЛЬКО y.
      // Ключ ближайшего кадра ±1 hop, флаги наследуются от offline.
      coverageBase = offlineScaled.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
      const hopUnits = Math.max(1, hopSec * sr)
      const blended = blendContours(coverageBase, rawAll, hopUnits, d.meta.confFloor)
      a8BlendCount = blended.counters.replaced
      const a8BlendDiag = { ...blended.counters }
      if (a8OfflineDiag) {
        (a8OfflineDiag as Record<string, unknown>).blended = a8BlendCount
        ;(a8OfflineDiag as Record<string, unknown>).blend = a8BlendDiag
      }
      a8RawFrames = blended.frames as Frame[]
      a8RawSourceName = 'offline'
    } else {
      coverageBase = []
      a8RawFrames = rawAll.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
      a8RawSourceName = a8RawFrames.length > 0 && rawStore.length === 0 ? 'snapshot' : 'live'
    }
    const canonBase = coverageBase.length > 0 ? coverageBase : a8RawFrames
    a8RawPreOctFrames = canonBase.slice()
    const preOctCount = canonBase.length
    // Тот же фильтр применяется к сырому слою ДО A8 — иначе сиреневая линия
    // не увидит октавную правку, а основная увидит.
    const a8RawPreOct = a8RawPreOctFrames
    const octRawRes = octOn ? applyOctaveConsistency(a8RawFrames, octOpts) : null
    octRawStats = octRawRes ? octRawRes.stats : null
    if (octDebug) { octRawDebug = octRunDebug(a8RawPreOct, octOpts, sr) }
    if (octRawRes) { a8RawFrames = octRawRes.frames }
    const sh1Kept = a8RawFrames.length
    const confPass = canonBase.filter((f) => f.f0Cents !== null && f.conf >= d.meta.confFloor).length
    const rawConfs = a8RawPreOctFrames.map((f) => f.conf).filter((v) => Number.isFinite(v))
    a8RawStatsSummary = {
      preOct: a8RawPreOctFrames.length,
      nullF0: a8RawPreOctFrames.filter((f) => f.f0Cents === null).length,
      lowConf: a8RawPreOctFrames.filter((f) => f.conf < d.meta.confFloor).length,
      unconfirmed: a8RawPreOctFrames.filter((f) => 'unconfirmed' in f && f.unconfirmed === true).length,
      confMin: rawConfs.length ? +Math.min(...rawConfs).toFixed(4) : 0,
      confMax: rawConfs.length ? +Math.max(...rawConfs).toFixed(4) : 0,
    }
    if (a8RawFrames.length > 0) {
      const raw = applyA8ToFrames(a8RawFrames, { hopSec, confFloor: d.meta.confFloor })
      a8RawSmoothed = raw.frames
      a8RawStats = raw.stats
      // R4.3: only read already-computed A8 layers. No paint/coverage mutation.
      if (r43Sink) {
        const h = honestRange(d.ref)
        const foldsOn = !diagnosticParam(
          DEV_DIAGNOSTICS,
          typeof location !== 'undefined' ? new URLSearchParams(location.search) : null,
          'a8octfix',
          '0',
        )
        r43Sink({
          rawVals: a8RawPreOctFrames.map((f) => f.f0Cents),
          decisionVals: a8RawSmoothed.map((f) => f.f0Cents),
          widthPx: W,
          heightPx: H,
          spanSec: Math.max(view.w1 - view.w0, 0.001),
          rangeCents: h ? Math.max(h[1] - h[0], 1) : 1200,
          dtSec: a8HopSec,
          foldsOn,
          source: a8RawSourceName,
          offlineStatus: String(a8OfflineDiag?.status ?? 'none'),
          offlineFrames: Number(a8OfflineDiag?.frames ?? 0),
        })
      }
      const sourceByT = new Map(a8RawPreOctFrames.map((f) => [f.tContent, f]))
      const canonOct = octOn ? applyOctaveConsistency(canonBase, octOpts) : null
      const coverageFrames = canonOct ? canonOct.frames : canonBase
      const afterOctSet = new Set(coverageFrames.map((f) => f.tContent))
      const canonA8 = applyA8ToFrames(coverageFrames, { hopSec, confFloor: d.meta.confFloor })
      const smoothedSet = new Set(canonA8.frames.filter((f) => f.f0Cents !== null).map((f) => f.tContent))
      const disjoint = {
        NO_DATA: 0, LOW_CONF: 0, SH1_FOLD: 0,
        A8_INELIGIBLE: 0, OCCLUDED: 0, VIEW_DROP: 0,
      }
      for (const f of rf) {
        const rawFrame = sourceByT.get(f.tContent)
        if (!rawFrame) { disjoint.NO_DATA++; continue }
        if (rawFrame.f0Cents === null || rawFrame.conf < d.meta.confFloor) { disjoint.LOW_CONF++; continue }
        if (octOn && !afterOctSet.has(rawFrame.tContent)) { disjoint.SH1_FOLD++; continue }
        if (!smoothedSet.has(rawFrame.tContent)) { disjoint.A8_INELIGIBLE++; continue }
      }
      coverageMap = buildCoverageMap({
        stemSha: d.meta.stemSha,
        w0: view.w0, w1: view.w1,
        source: a8RawSourceName,
        hopSec, confFloor: d.meta.confFloor,
        inWindow: rf.length,
        inSource: preOctCount,
        confPass,
        preOct: preOctCount,
        sh1Kept,
        a8Eligible: raw.stats.eligible,
        drawnVisible: a8RawSmoothed.filter((f) => f.f0Cents !== null).length,
        gaps: disjoint,
        rawStats: a8RawStatsSummary,
        ambiguousRuns: octRawDebug
          ? octRawDebug.kept.map((r) => [r.t0, r.t1] as [number, number])
          : [],
      })
    }
    const diagBase = {
      flag: 'a8=1',
      href: typeof location !== 'undefined' ? location.href : null,
      s702: document.documentElement.dataset.s702 ?? null,
      frames: rfRaw.length,
      applied: false,
      reason: rfRaw.length === 0 ? 'no-frames-in-window' : 'ready',
      gate: 'no-op',
      eligible: 0, support: 0, supportRuns: 0, vibMask: 0,
      baseVibMask: 0, snapped: 0, spikeGuard: 0, blocks: 0,
      reject: {
        notRef: 0, nullF0: 0, unconfirmed: 0, lowConf: 0,
        residue: 0, creak: 0, octUp: 0, veto: 0, depth: 0,
      },
      hopSec: +hopSec.toFixed(6),
      hopSource,
    }
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__pvizA8 = diagBase
    }
    if (a8Cache && rfRaw.length > 0) {
      // A8 — render-only. Cache is quantized to 0.1 s so a moving transport
      // does not re-run the O(n·window) mask on every animation frame.
      const q = (v: number): number => Math.round(v * 10) / 10
      const first = d.ref[0], last = d.ref[d.ref.length - 1]
      const key = [
        d.meta.stemSha, d.ref.length,
        first?.tContent ?? 0, first?.f0Cents ?? 'x',
        last?.tContent ?? 0, last?.f0Cents ?? 'x',
        q(view.w0), q(view.w1), d.meta.sr, d.meta.hopSamples, d.meta.confFloor, hopSec,
        octOn ? 'oct1' : 'oct0', octTier ? 'tier1' : 'tier0',
      ].join(':')
      let hit = a8Cache.current
      if (!hit || hit.key !== key) {
        const res = applyA8ToFrames(rfRaw, { hopSec, confFloor: d.meta.confFloor })
        hit = { key, frames: res.frames, stats: res.stats }
        a8Cache.current = hit
      }
      if (typeof window !== 'undefined') {
        const probe = a8Probe(hit.stats)
        ;(window as unknown as Record<string, unknown>).__pvizA8 = {
          ...diagBase,
          ...probe,
          applied: true,
          reason: hit.stats.eligible === 0 ? 'no-eligible-frames' : 'rendered',
          gate: hit.stats.snapped > 0 ? 'active'
            : hit.stats.eligible === 0 ? 'no-eligible' : 'no-op',
        }
      }
      rf = hit.frames
    }
  } else if (typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    if (!('__pvizA8' in w)) w.__pvizA8 = null
  }
  if (a8On && typeof window !== 'undefined' && a8RawStats) {
    const w = window as unknown as Record<string, unknown>
    const cur = w.__pvizA8
    if (cur && typeof cur === 'object') {
      const snapTs = a8RawSnap?.current
        ? [...a8RawSnap.current.byT.keys()].sort((a, b) => a - b)
        : []
      const snapshotSpan = snapTs.length > 0
        ? {
          minSec: +(snapTs[0] / d.meta.sr).toFixed(1),
          maxSec: +(snapTs[snapTs.length - 1] / d.meta.sr).toFixed(1),
        }
        : null
      ;(cur as Record<string, unknown>).raw = {
        source: a8RawSourceName,
        frames: a8RawFrames.length,
        snapshot: a8RawSnap?.current?.byT.size ?? 0,
        snapshotSpan,
        liveWindow: usePitchVizStore.getState().ref.length,
        offline: a8OfflineDiag,
        rawStats: a8RawStatsSummary,
        interp: a8InterpRef.current,
        layers: {
          sung: 'LIVE-TAP · bridge y-only near playhead',
          loaded: a8RawSourceName === 'offline' ? 'OFFLINE-STAB · full-track midi*100' : 'SNAPSHOT/LIVE',
          raw: clean ? 'hidden in ?s702=1' : 'OFFLINE-RAW · grey diagnostic',
          blend: a8BlendCount,
        },
        ...a8Probe(a8RawStats),
        gate: a8RawStats.snapped > 0 ? 'active'
          : a8RawStats.eligible === 0 ? 'no-eligible' : 'no-op',
        hopSec: +a8HopSec.toFixed(6),
      }
      if (coverageMap) {
        ;(cur as Record<string, unknown>).coverage = () => coverageMap
        ;(cur as Record<string, unknown>).coverageMap = coverageMap
      }
    }
  } else if (a8On && typeof window !== 'undefined') {
    // Диагностика обязана существовать и пока офлайн-контур ещё грузится:
    // иначе `__pvizA8.raw.offline` падает с TypeError именно в момент загрузки.
    const w = window as unknown as Record<string, unknown>
    const cur = (w.__pvizA8 && typeof w.__pvizA8 === 'object')
      ? w.__pvizA8 as Record<string, unknown> : {}
    ;(cur as Record<string, unknown>).raw = {
      source: a8RawSourceName,
      frames: a8RawFrames.length,
      snapshot: a8RawSnap?.current?.byT.size ?? 0,
      liveWindow: usePitchVizStore.getState().ref.length,
      offline: a8OfflineDiag,
      rawStats: a8RawStatsSummary,
      interp: a8InterpRef.current,
      layers: {
        sung: 'LIVE-TAP · bridge y-only near playhead',
        loaded: a8RawSourceName === 'offline' ? 'OFFLINE-STAB · full-track midi*100' : 'SNAPSHOT/LIVE',
        raw: clean ? 'hidden in ?s702=1' : 'OFFLINE-RAW · grey diagnostic',
        blend: a8BlendCount,
      },
      gate: 'no-data',
      hopSec: +a8HopSec.toFixed(6),
    }
    w.__pvizA8 = cur
  }
  // S0: coverage method must exist even when A8 produced no frames — otherwise
  // browser cannot distinguish `no data` from `probe not installed`.
  if (a8On && typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    const cur = (w.__pvizA8 && typeof w.__pvizA8 === 'object')
      ? w.__pvizA8 as Record<string, unknown>
      : {}
    const fallback = coverageMap ?? buildCoverageMap({
      stemSha: d.meta.stemSha,
      w0: view.w0, w1: view.w1,
      source: a8RawSourceName,
      hopSec: a8HopSec, confFloor: d.meta.confFloor,
      inWindow: rf.length, inSource: 0, confPass: 0, preOct: 0,
      sh1Kept: 0, a8Eligible: 0, drawnVisible: 0,
      ambiguousRuns: [],
    })
    cur.coverage = () => fallback
    cur.coverageMap = fallback
    w.__pvizA8 = cur
  }
  if (typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on' && !soloOn) {
    ;(window as unknown as Record<string, unknown>).__pvizSolo = {
      verdict: 'WAIT', reason: 'solo=vocal not active',
      vocalPx: null, refPx: null, debugPx: null, seamPx: null, dpr: null,
    }
  }
  if (typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    w.__pvizOct = octOn ? {
      flag: 'oct=1',
      tier: octTier ? 'octTier=1' : 'default',
      main: octMainStats ? octaveProbe(octMainStats) : null,
      raw: octRawStats ? octaveProbe(octRawStats) : null,
      ...(octDebug ? {
        debug: {
          legend: { folded: 'fold-short', longFolded: 'fold-tier', kept: 'kept-long' },
          main: octMainDebug,
          raw: octRawDebug,
        },
      } : {}),
    } : null
  }
  // Если ВСЕ кадры эталона unconfirmed (legacy-экспорт), пунктир не различает ничего:
  // он одинаков у всех кадров и превращает контур в «пыль». Тогда рисуем линию,
  // а смысл «данные не подтверждены» несёт бейдж в шапке.
  // T2.1: hoisted so the early (no payload/view) path can paint F1 on its own
  // view. Everything TDZ-sensitive (view, clean, smoothMode) is local here.
  function paintF1Reference(input: F1ReferenceInput, v: View = view as View, projCtx?: ProjPaintCtx | null): void {
    const Xv = (t: number): number => (t - v.w0) / (v.w1 - v.w0) * W
    const Yv = (c: number): number => H - 6 - (c - v.lo) / (v.hi - v.lo) * (H - 12)
    const clean = typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on'
    const smoothMode = readSmoothMode(
      DEV_DIAGNOSTICS,
      typeof location !== 'undefined' ? new URLSearchParams(location.search) : null,
    )
    // Recorder (§C.2/C.5): один getTransform plain {a..f} и чтения ctx.canvas на входе.
    // OFF: ни одного чтения/аллокации сверх `if`.
    let rec: RenderProjectionRecorder | null = null
    if (projCtx) {
      const m = ctx.getTransform()
      rec = {
        ctx: projCtx,
        seq: projCtx.seq.current + 1,
        smoothMode,
        transform: { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f },
        widthDevicePx: ctx.canvas.width,
        heightDevicePx: ctx.canvas.height,
        paths: [],
      }
    }
    // DEV: смена трека / режима обязана обнулять однократные отчёты.
    const trackKey = f1IdentityKey(input.identity)
    if (DEV_DIAGNOSTICS && trackKey !== diagnosticTrackKey) {
      diagnosticTrackKey = trackKey
      corridorReported = false
      resetF1DiagOnce()
    }
    // DEV-зонд F1-контура (?f1diag=1). Только чтение: ни одного кадра не меняет.
    if (DEV_DIAGNOSTICS) {
      const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
      if (diagnosticHas(DEV_DIAGNOSTICS, q, 'f1diag')) {
        const rep = f1DiagOnce(input.contour)
        if (rep) {
          const w = window as unknown as Record<string, unknown>
          w.__f1diag = rep
          // eslint-disable-next-line no-console
          console.log('[f1diag]', JSON.stringify({
            seg: rep.segments, notes: rep.notes, pts: rep.points, voiced: rep.voicedPoints,
            micro: rep.microNotes, oct: rep.octaveOutliers, up: rep.octaveUp, dn: rep.octaveDown,
            both: rep.octBoth, bothUp: rep.octBothUp, bothDn: rep.octBothDown,
            gaps: rep.gapsOver, maxGap: rep.maxGapSec, maxAt: rep.maxGapAtSec,
          }))
        }
      }
    }
    for (const segment of (clean ? input.contour.segments : [])) {
      const points = input.contour.points.slice(segment.pointIndexStart, segment.pointIndexEndExclusive)
      const voiced = points.filter((p) => p.cents !== null && p.voiced)
      perfLoopPoints(voiced.length)
      if (voiced.length < 2) continue
      // Отрисовка вынесена ниже, в проход по нотам (§2 Rev0.8, R1).
      // Этот цикл оставлен только для диагностики drawnRef: runs/edges покадровые,
      // и selfTest держит на них инварианты accept7-no-glue и uncertain-not-solid.
      // Диагностика читает сегменты законно; путь отрисовки их больше не касается.
      const frames = voiced.map((p) => ({
        tContent: Math.round(p.tSec * input.identity.sampleRateHz),
        f0Cents: p.cents as number,
        source: 'ref' as const,
        unconfirmed: false,
        conf: p.conf,
        depth: null,
        rms: 0,
        octUp: false,
        kStar: null as null,
        vetoReason: null,
        creak: false,
        residue: false,
      }))
      drawnRef.current.runs.push({ style: 'solid', track: 'ref', frames })
      for (let i = 1; i < frames.length; i += 1) {
        const a = frames[i - 1]
        const b = frames[i]
        if (!a || !b) continue
        drawnRef.current.edges.push({
          t0: a.tContent / input.identity.sampleRateHz,
          t1: b.tContent / input.identity.sampleRateHz,
          c0: a.f0Cents as number,
          c1: b.f0Cents as number,
          style: 'solid',
          track: 'ref',
          origin: 'f1',
        })
      }
    }

    // Объект отрисовки — нота (§2 Rev0.8, R1). Кадр остаётся единицей измерения.
    // Плашки — фон, кривая — форма, переход — пунктир: коннектор не измерение
    // и не имеет права утверждать высоту наравне с кривой (ответ Гвен4 на Q2).
    const f1Notes = input.contour.notes
    const ny = (c: number): number => Math.min(H - 2, Math.max(2, Yv(c)))
    ctx.strokeStyle = '#60A5FA'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // 1) Плашки нот — фон. Плашка не создаёт второго объекта: объект = нота (Б12).
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(96,165,250,0.13)'
    for (let ni = 0; ni < f1Notes.length; ni += 1) {
      const n = f1Notes[ni]
      if (!n) continue
      const x0 = Xv(n.tStartSec)
      const x1 = Xv(n.tEndSec)
      if (x1 < -4 || x0 > W + 4) continue
      const y = ny(n.pitchCents)
      ctx.fillRect(x0, y - 7, Math.max(2, x1 - x0), 14)
    }
    // 2) Кривая питча внутри ноты — живая линия по кадрам. Медиана-3 по Y снимает
    // одиночные спайки и сохраняет вибрато. Кадр здесь даёт форму, объект — нота (R1).
    ctx.strokeStyle = '#60A5FA'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let ni = 0; ni < f1Notes.length; ni += 1) {
      const n = f1Notes[ni]
      if (!n) continue
      const cs: number[] = []
      const ts: number[] = []
      // Recorder (§C.3): тот же проход; invalid-точки до guard/cull, исходные индексы
      // параллельно cs/ts. C7-precondition: не-finite tSec/cents не эмитится (не JSON null).
      const recPoints: RenderProjectionPoint[] | null = rec ? [] : null
      const recSlots: number[] | null = rec ? [] : null
      for (let i = n.pointIndexStart; i < n.pointIndexEndExclusive; i += 1) {
        const p = input.contour.points[i]
        const finite = !recPoints || (p !== undefined && p.cents !== null && Number.isFinite(p.cents) && Number.isFinite(p.tSec))
        if (!p || p.cents === null || !p.voiced || !finite) {
          if (recPoints) {
            recPoints.push(projectionPoint(i, p && Number.isFinite(p.cents as number) ? p.cents : null, 'EXCLUDED_INVALID'))
          }
          continue
        }
        cs.push(p.cents)
        ts.push(p.tSec)
        if (recPoints && recSlots) {
          recSlots.push(recPoints.length)
          recPoints.push(projectionPoint(i, p.cents, 'EXCLUDED_SKIPPED_PATH'))
        }
      }
      if (cs.length < 2) {
        if (rec && recPoints) {
          rec.paths.push(projectionPath(ni, n, rec.seq, 'SKIPPED',
            cs.length === 0 ? 'NO_VALID_POINTS' : 'FEWER_THAN_2_VALID_POINTS', recPoints, rec.ctx.canvasId))
        }
        continue
      }
      if (Xv(ts[ts.length - 1] as number) < -4 || Xv(ts[0] as number) > W + 4) {
        if (rec && recPoints && recSlots) {
          for (const slot of recSlots) { (recPoints[slot] as RenderProjectionPoint).projectionStatus = 'OUTSIDE_VIEW' }
          rec.paths.push(projectionPath(ni, n, rec.seq, 'SKIPPED', 'CULLED_VIEW', recPoints, rec.ctx.canvasId))
        }
        continue
      }
      ctx.setLineDash([])
      ctx.beginPath()
      for (let i = 0; i < cs.length; i += 1) {
        const smRaw = smoothCents(cs, i, n.pitchCents, smoothMode)
        // Коридор ±jumpCents вокруг медианы ноты: кадр дальше «скачка» от медианы
        // собственной ноты — шум измерения, а не форма ноты (§2 Rev0.8, R1).
        // jumpCents — константа измерителя из DEFAULT_PARAMS, не литерал.
        const cLo = n.pitchCents - DEFAULT_PARAMS.jumpCents
        const cHi = n.pitchCents + DEFAULT_PARAMS.jumpCents
        let sm = smRaw
        if (sm < cLo) {
          sm = cLo
        } else if (sm > cHi) {
          sm = cHi
        }
        const x = Xv(ts[i] as number)
        const y = ny(sm)
        if (recPoints && recSlots) {
          // EMITTED_VERTEX = те же локальные x/y, что уходят в moveTo/lineTo (один расчёт).
          const pt = recPoints[recSlots[i] as number] as RenderProjectionPoint
          pt.smoothedCents = smRaw
          pt.outputCents = sm
          pt.smoothingApplied = smRaw !== (cs[i] as number)
          pt.clamped = sm !== smRaw
          pt.projectionStatus = 'EMITTED_VERTEX'
          pt.xPx = x
          pt.yPx = y
        }
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      if (rec && recPoints) {
        rec.paths.push(projectionPath(ni, n, rec.seq, 'STROKED', null, recPoints, rec.ctx.canvasId))
      }
    }
    // Сквозной счёт коридора: обходит ВЕСЬ контур, без отсева по окну.
    // Логика сглаживания и коридора обязана совпадать с циклом отрисовки выше.
    if (DEV_DIAGNOSTICS && !corridorReported) {
      corridorReported = true
      let cf = 0
      let cn = 0
      for (let ni = 0; ni < f1Notes.length; ni += 1) {
        const n = f1Notes[ni]
        if (!n) continue
        const cs: number[] = []
        for (let i = n.pointIndexStart; i < n.pointIndexEndExclusive; i += 1) {
          const p = input.contour.points[i]
          if (!p || p.cents === null || !p.voiced) continue
          cs.push(p.cents)
        }
        if (cs.length < 2) continue
        const tLo = n.pitchCents - DEFAULT_PARAMS.jumpCents
        const tHi = n.pitchCents + DEFAULT_PARAMS.jumpCents
        let hit = false
        for (let i = 0; i < cs.length; i += 1) {
          const sm = smoothCents(cs, i, n.pitchCents, smoothMode)
          if (sm < tLo || sm > tHi) {
            cf += 1
            hit = true
          }
        }
        if (hit) cn += 1
      }
      // eslint-disable-next-line no-console
      console.log('[f1corridor]', JSON.stringify({
        clampedFrames: cf,
        clampedNotes: cn,
        jumpCents: DEFAULT_PARAMS.jumpCents,
        smoothMode,
        scope: 'track',
      }))
    }
    // 3) Переход между нотами — СНЯТ по решению OWNER (шаг 1 дорожной карты
    // F1-PITCHLINE-READABLE): вертикаль на октаву читалась как ошибка, а не связка.
    // Б8 меняется: переход больше не рисуется. Счётчик переходов живёт в песочной
    // полосе LineV2Layer; в этой функции его не было, терять нечего.
    ctx.setLineDash([])
    if (rec) { publishPaintedProjection(rec, input, v, W, H) }
  }
  const refAllUnknown = d.ref.length > 0 && d.ref.every((f) => f.unconfirmed || f.f0Cents === null)

  const paint = <T extends { tContent: number; f0Cents: number | null }>(
    frames: T[], track: 'ref' | 'voice', color: string, width: number,
    styleFn: (f: T) => Style, invisible = false,
    geom?: { xf: (t: number) => number; yf: (c: number) => number; yMin: number; yMax: number },
  ): void => {
    const xf = geom?.xf ?? X
    const yf = geom?.yf ?? Y
    const yMin = geom?.yMin ?? 2
    const yMax = geom?.yMax ?? H - 2
    const med = track === 'voice' ? medVoice : medRef
    const fppT = framesPerPixel(track === 'voice' ? spanVoice : spanRef, med, W)
    const { segs, dots } = splitSegments(frames, med, d.meta.draw.jumpCents, sr, gapLimitOf(med))
    const lodKey = track === 'voice' ? 'voice' : 'ref'
    const lod = lodState.get(drawnRef) ?? { ref: false, voice: false }
    const useColumns = lodColumns(fppT, lod[lodKey])
    lod[lodKey] = useColumns
    lodState.set(drawnRef, lod)
    if (useColumns) {
      // Колонки (segmentId,x) + min/max/count; связка — только последовательных колонок сегмента.
      const { cols, links } = buildColumnLayer(segs, sr, xf, {
        link: fppT > 1 && fppT <= 1.5, gapSec: med * 1.5,
      })
      for (const c of cols) { drawnRef.current.cols.push(c) }
      ctx.fillStyle = color
      ctx.globalAlpha = track === 'ref' ? 0.14 : 0.12
      if (!invisible) {
        for (const c of cols) {
          ctx.fillRect(c.x, yf(c.max), 1, Math.max(1, yf(c.min) - yf(c.max)))
        }
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      for (const l of links) {
        if (l.t1 - l.t0 > med * 1.5 + 1e-9) { continue }
        if (!invisible) {
          ctx.beginPath()
          ctx.moveTo(xf(l.t0), yf(l.c0))
          ctx.lineTo(xf(l.t1), yf(l.c1))
          ctx.stroke()
        }
        drawnRef.current.edges.push({
          t0: l.t0, t1: l.t1, c0: l.c0, c1: l.c1, style: 'solid', track, origin: 'cols',
        })
      }
      ctx.globalAlpha = 1
    } else {
      for (const s of segs) {
        let run: T[] = []
        let runStyle: Style | null = null
        const flush = (): void => {
          if (run.length === 0) { return }
          const style = runStyle as Style
          const stroke = style === 'creak' ? C.creak : color
          ctx.strokeStyle = stroke
          ctx.fillStyle = stroke
          ctx.lineWidth = width
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          const dashed = style !== 'solid' && !(track === 'ref' && refAllUnknown)
          ctx.setLineDash(dashed ? [2.5, 2.5] : [])
          if (run.length === 1) {
            // len-1 не дропаем: субпиксельный сегмент = маркер ≥1 px.
            const f = run[0]
            const y = Math.min(yMax, Math.max(yMin, yf(f.f0Cents as number)))
            if (!invisible) {
              ctx.beginPath()
              ctx.arc(xf(f.tContent / sr), y, Math.max(1, width / 2), 0, 6.283)
              ctx.fill()
            }
          } else {
            ctx.beginPath()
            run.forEach((f, i) => {
              const y = Math.min(yMax, Math.max(yMin, yf(f.f0Cents as number)))
              if (i) { ctx.lineTo(xf(f.tContent / sr), y) } else { ctx.moveTo(xf(f.tContent / sr), y) }
            })
            if (!invisible) { ctx.stroke() }
            for (let i = 1; i < run.length; i++) {
              drawnRef.current.edges.push({
                t0: run[i - 1].tContent / sr, t1: run[i].tContent / sr,
                c0: run[i - 1].f0Cents as number, c1: run[i].f0Cents as number,
                style, track, origin: 'frames',
              })
            }
          }
          ctx.setLineDash([])
          drawnRef.current.runs.push({ style, track, frames: run as unknown as Frame[] })
          run = []
        }
        for (const f of s) {
          const sty = styleFn(f)
          if (sty !== runStyle) { flush(); runStyle = sty }
          run.push(f)
        }
        flush()
      }
    }
    ctx.fillStyle = color
    ctx.globalAlpha = 0.8
    if (!invisible) {
      for (const f of dots) {
        ctx.beginPath()
        ctx.arc(xf(f.tContent / sr), Math.min(yMax, Math.max(yMin, yf(f.f0Cents as number))), 2.4, 0, 6.283)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    if (track === 'voice') {
      for (const s of segs) { for (const f of s) { drawnRef.current.voiceC.push([f.tContent, f.f0Cents as number]) } }
      for (const f of dots) { drawnRef.current.voiceC.push([f.tContent, f.f0Cents as number]) }
    }
  }

  // ЕДИНИЦА РИСОВАНИЯ — НОТА-СОБЫТИЕ (STEP3-3), не кадр. Квантование — порт
  // NoteQuantizer: октавный скачок только после 3 подтверждений, conf<0.5 ⇒ ноты нет.
  // Кадровые линии остались только под ?pvizRaw=1 (отладка), в прод не идут.
  notesOut.length = 0
  const toSeg = (fr: readonly (Frame | VoiceFrame)[]): SegFrame[] =>
    fr.map((f) => ({
      t: f.tContent / sr, cents: f.f0Cents, conf: f.conf,
      source: 'source' in f ? f.source : 'ref',
      unconfirmed: 'unconfirmed' in f ? f.unconfirmed : false,
      residue: 'residue' in f ? f.residue : false,
      generation: 'generation' in f && typeof f.generation === 'number' ? f.generation : undefined,
      sourceInstance: 'sourceInstance' in f && typeof f.sourceInstance === 'number' ? f.sourceInstance : undefined,
    }))
  // запас ±5 с с ОБЕИХ сторон: нота на краю окна не должна обрезаться в огрызок
  const wideRef = layerRef.filter((f) => f.tContent / sr >= view.w0 - 5 && f.tContent / sr <= view.w1 + 5)
  const wideVoice = splitMode
    ? layerVoice
    : layerVoice.filter((f) => f.tContent / sr >= view.w0 - 5 && f.tContent / sr <= view.w1 + 5)
  // T2.1: voice is its own painter, drawn once for every presentation path.
  const paintVoiceLayer = (): void => {
    if (soloOn) return
    const spanSec = splitMode ? vModel.w1 - vModel.w0 : view.w1 - view.w0
    const clip: [number, number] = splitMode ? [vModel.w0, vModel.w1] : [view.w0, view.w1]
    const geom = splitMode ? { xf: Xv, yf: Yv, yMin: H / 2 + 2, yMax: H - 2 } : undefined
    const voiced = fromNow(voiceSourceForPaint(splitMode, layerVoice, vf))
    const wide = fromNow(wideVoice)
    if (wide.length > 0) {
      paint(voiced, 'voice', C.voice, 1.8, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor), false, geom)
      if (wholeMode === true) {
        // whole: Voice-кирпичи не рисуем; measure-проход только пока не конец трека (N6).
        if (!isEnd(now, tMaxNow)) {
          measureNotes(buildNotes(toSeg(wide)), 'voice', notesOut, clip)
        }
      } else {
        ctx.save()
        paintNotes(ctx, { W, H, X: geom?.xf ?? X, Y: geom?.yf ?? Y }, buildNotes(toSeg(wide)), C.voice, 'voice', null, notesOut, spanSec, clip)
        ctx.restore()
      }
    }
  }
  const bridgeDetail = d.bridge?.message ?? d.meta.bridge?.detail
  if (layerRef.length === 0 && bridgeDetail) {
    ctx.fillStyle = C.text2
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    drawText(bridgeDetail, 10, splitMode ? H / 4 : H / 2)
  }
  const showRef = mode === 'shared' || mode === 'split' || mode === 'reference-only'
  const showVoice = mode === 'shared' || mode === 'split' || mode === 'voice-only'
  if (showRef && f1Reference) {
    // MP-F1-02: one authoritative F1 contour in the primary canvas.
    paintF1Reference(f1Reference, undefined,
      proj ? { ...proj, viewKind: 'payload', showRef, showVoice } : null)
  } else if (showRef && isEnd(now, tMaxNow)) {
    ctx.fillStyle = C.text2
    drawText('трек закончился — данных нет', 10, splitMode ? H / 4 : H / 2)
  } else if (showRef) {
    const spanSec = view.w1 - view.w0
    // Швы рисует d.seams (движок 902, maskId) — без дублирования из buildNotes.
    const clip: [number, number] = [view.w0, view.w1]
    // 21.11: fullscreen «вся партия» показывает НЕПРЕРЫВНЫЙ контур.
    // buildNotes на 3-минутном окне превращает каждую ноту в 2-пиксельный
    // прямоугольник — это читается как россыпь тиков, а не линия. Рисование
    // кадров (paint) при fpp < 1 даёт сплошную линию по f0.
    const whole = wholeMode && d.ref.length > 200
    // 21.11 (Никита, скрин «та самая кривая»): ЕДИНИЦА РИСОВАНИЯ — КАДР f0.
    // building нот нужен только для учёта (notesOut → self-test/зонд), сам контур
    // рисуется paint() во ВСЕХ режимах: слово/строка/блок/full. Иначе на экране
    // кирпичи и точки, а не непрерывная vocal line. Кирпичи — приглушённый фон.
    // ?s702=1 (Никита 23.11): жёлтый эталонный контур убран — даёт визуальный шум.
    // Считаем его как обычно (drawnRef/selfTest/зонды), но не выводим на канвас.
    if (!soloOn) paint(rf, 'ref', C.ref, whole ? 2 : 2.4, (f) => styleOf(f, 'ref', d.meta.confFloor), refInvisible)
    // Фон: квантованные ноты-кирпичи с пониженной прозрачностью. Учёт (N1/N3/N5)
    // и self-test продолжают читать notesOut — логика приёмки не меняется.
    if (!soloOn) {
      ctx.save()
      // В чистом канвасе жёлтые кирпичи эталона не рисуем, но учёт (notesOut) сохраняем.
      paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideRef)),
        clean ? 'rgba(0,0,0,0)' : C.ref, 'ref', null, notesOut, spanSec, clip)
      ctx.restore()
    }
    if (a8On && a8RawFrames.length > 0) {
      // Песочный слой сравнения: серый = сырой f0 до med7nc, vocalColor = A8(raw).
      // Никита 23.11: вокал — СИНИЙ. В чистом канвасе (?s702) A8(raw) красим в C.voice.
      // Main-line self-test не трогаем: paint() пишет в drawnRef, поэтому snapshot.
      const vocalColor = clean ? C.voice : C.creak
      // ?a8interp=1 — render-only witness-bounded interpolation of the 100¢ grid.
      // Coverage/counters keep reading a8RawSmoothed; only paint() sees paintFrames.
      const interpOn = diagnosticParam(
        DEV_DIAGNOSTICS,
        typeof location !== 'undefined' ? new URLSearchParams(location.search) : null,
        'a8interp',
      )
      const interp = interpOn ? interpolateQuantizedFrames(a8RawSmoothed) : null
      a8InterpRef.current = interp ? { ...interp.stats, on: 1 } : { on: 0 }
      const paintFrames = interp ? interp.frames : a8RawSmoothed
      const saved: DrawnRecord = {
        edges: drawnRef.current.edges.slice(),
        runs: drawnRef.current.runs.slice(),
        voiceC: drawnRef.current.voiceC.slice(),
        cols: drawnRef.current.cols.slice(),
      }
      const savedLod = lodState.get(drawnRef)
      // Чистый канвас (?s702=1): серый OFFLINE-RAW слой убираем — он давал «ошметки».
      if (!clean) paint(a8RawFrames, 'ref', 'rgba(255,255,255,0.22)', 1, (f) => styleOf(f, 'ref', d.meta.confFloor))
      paint(paintFrames, 'ref', vocalColor, 1.7, (f) => styleOf(f, 'ref', d.meta.confFloor))
      drawnRef.current = saved
      if (savedLod) { lodState.set(drawnRef, savedLod) } else { lodState.delete(drawnRef) }
      ctx.fillStyle = vocalColor
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif'
      drawText(interpOn ? 'OFFLINE-STAB · A8-INTERP' : 'OFFLINE-STAB', 10, 14)
      if (octOn) { drawText(octTier ? 'OCT tier' : 'OCT', 10, 28) }
    }
    if (octOn && octDebug) {
      const drawTicks = (dbg: OctDebug | null, y: number): void => {
        if (!dbg) return
        const marks: [OctRunDebug[], string, number][] = [
          [dbg.kept, 'rgba(255,84,84,.95)', 12],
          [dbg.longFolded, C.creak, 9],
          [dbg.folded, C.voice, 6],
        ]
        for (const mark of marks) {
          ctx.fillStyle = mark[1]
          for (const r of mark[0]) {
            const x0 = Math.max(0, X(r.t0))
            const x1 = Math.min(W, X(r.t1))
            ctx.fillRect(x0, y - mark[2], Math.max(2, x1 - x0), mark[2])
          }
        }
      }
      drawTicks(octMainDebug, H - 14)
      if (a8On) drawTicks(octRawDebug, H - 28)
      const cnt = (dbg: OctDebug | null): string => dbg
        ? 'F' + dbg.folded.length + '/T' + dbg.longFolded.length + '/K' + dbg.kept.length : '—'
      ctx.fillStyle = C.text2
      ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'
      drawText('OCT debug ' + cnt(octMainDebug) + ' · blue folded / violet tier / red kept', 10, 42)
      if (a8On) { drawText('raw ' + cnt(octRawDebug), 10, 56) }
    }
    if (rawOn && !clean) { paint(rfRaw, 'ref', C.ref, 1, (f) => styleOf(f, 'ref', d.meta.confFloor)) }
  }
  // §C.4: painter F1 не вызван в этом draw (voice-only, showRef=false, legacy без F1) → NOT_CALLED.
  if (proj && !(showRef && f1Reference)) {
    writeNotCalledProjection(proj, f1Reference?.identity ?? null)
  }
  if (showVoice) paintVoiceLayer()
  if (tMaxNow <= now + 0.5) {
    ctx.fillStyle = C.text2
    drawText('контур вперёд: жду 902', Math.max(8, W - 150), 12)
  }
  // Самодиагноз живого потока: кадры есть, но в окно не попали — почти всегда чужой клок
  // (так и было: кадры штамповались временем AudioContext вместо транспорта).
  if (d.meta.live === true && d.ref.length > 5
    && !d.ref.some((f) => f.f0Cents !== null && f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)) {
    ctx.fillStyle = C.text2
    drawText('кадры есть, но вне окна — клок', 10, splitMode ? H / 2 - 8 : H - 20)
  }
  // Диагностика для приёмки: видно, ЧЕЙ это конец — данных, окна или квантования.
  // В консоли: __pvizDraw · рядом __pvizFeed (движок эталона и голоса).
  if (typeof window !== 'undefined'
    && document.documentElement.dataset.s702 === 'on') {
    const confs = wideRef.filter((f) => f.f0Cents !== null).map((f) => f.conf).sort((a, b) => a - b)
    const med = confs.length > 0 ? confs[confs.length >> 1] : 0
    ;(window as unknown as Record<string, unknown>).__pvizDraw = {
      w0: +view.w0.toFixed(2), w1: +view.w1.toFixed(2), now: +now.toFixed(2),
      lo: +view.lo.toFixed(0), hi: +view.hi.toFixed(0),
      viewW0: +view.w0.toFixed(2), viewW1: +view.w1.toFixed(2),
      viewLo: +view.lo.toFixed(0), viewHi: +view.hi.toFixed(0),
      targetW0: target ? +target.w0.toFixed(2) : null,
      targetW1: target ? +target.w1.toFixed(2) : null,
      targetLo: target ? +target.lo.toFixed(0) : null,
      targetHi: target ? +target.hi.toFixed(0) : null,
      tMax: +tMaxNow.toFixed(2), endBranch: isEnd(now, tMaxNow),
      refFrames: wideRef.length, refVoiced: confs.length, refConfMed: +med.toFixed(2),
      confFloor: QUANT_PORT.confFloor,
      notesDrawn: notesOut.reduce((a, r) => a + r.notes.length, 0),
      dotsDrawn: notesOut.reduce((a, r) => a + r.dots.length, 0),
      byTrack: notesOut.map((r) => ({ t: r.track, n: r.notes.length, d: r.dots.length })),
    }
  }

  const refIdx = frameIndex(d.ref)
  const voiceIdx = frameIndex(d.voice)
  // Курсор — это время, а не кадр. frameAt/cursorTime квантовали его до сетки
  // хопа (21.3 мс), что давало скачки до 16 px на зуме word.
  if (ladderOn && scaleLadder && f1Reference && p) {
    // Изолированный прототип: непрозрачный фон перекрывает legacy-кривую, но drawnRef/selfTest уже наполнены.
    paintScaleLadderF1({ ctx, W, H, input: f1Reference, view, nowSec: now, scale: scaleLadder.scale, opts: scaleLadder.opts })
  }
  const cx = X(now)
  if (!ladderOn && cx >= 0 && cx <= W) {
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5])
    ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx, splitMode ? H / 2 - 4 : H - 4); ctx.stroke(); ctx.setLineDash([])
    ctx.fillStyle = C.text2
    drawText(fmt(now), Math.min(W - 34, cx + 6), 12)
  }
  if (hover) {
    const t = view.w0 + hover.x / W * (view.w1 - view.w0)
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(hover.x, 0); ctx.lineTo(hover.x, splitMode ? H / 2 : H); ctx.stroke()
    const r = frameAt(refIdx.times, refIdx.by, t, sr, st)
    const v = frameAt(voiceIdx.times, voiceIdx.by, t, sr, st)
    const lines = [
      `${fmt(t)}`,
      r && r.f0Cents !== null ? `эталон ${Math.round(r.f0Cents)}¢` : 'эталон: не сужу',
      v && v.f0Cents !== null ? `голос ${Math.round(v.f0Cents)}¢` : 'голос: нет',
    ]
    ctx.fillStyle = 'rgba(8,10,20,.85)'
    ctx.fillRect(Math.min(W - 110, hover.x + 8), 8, 104, 46)
    ctx.fillStyle = C.text2
    lines.forEach((l, i) => { drawText(l, Math.min(W - 106, hover.x + 12), 18 + i * 14) })
  }
  if (jitter?.current) {
    jitter.current.sample(cx, now, performance.now() - drawStart)
  }
  if (soloOn && typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on') {
    // CENTER-R42: ядра перепинены под СИНИЙ вокал. Запрещены оранжевый эталон,
    // красные debug-метки и оранжевые тики швов (seam).
    ;(window as unknown as Record<string, unknown>).__pvizSolo = soloPixelCounts(
      ctx,
      {
        vocal: [96, 165, 250], ref: [255, 176, 32],
        debug: [255, 84, 84], seam: [255, 140, 0],
      },
      { line: a8RawSmoothed.some((f) => f.f0Cents !== null), band: false },
      true,
      Math.max(1, Math.round(window.devicePixelRatio || 1)),
    )
  }
  // Никита 23.11: временный фидбэк загрузки офлайн-контура. Только в ?s702,
  // без текста — тонкая полоса по верхней кромке полотна. Не совпадает с
  // hue вокальной линии, чтобы pixel-зонд solo не считал её как вокал.
  if (clean && a8On && a8OfflineDiag) {
    const s = String(a8OfflineDiag.status ?? '')
    if (s !== 'ready' && s !== 'error') {
      const rawP = Number(a8OfflineDiag.progress ?? 0)
      const p = Number.isFinite(rawP) ? Math.max(0, Math.min(100, rawP)) : 0
      const w = p > 0 ? W * p / 100 : 26 + 10 * Math.sin(performance.now() / 180)
      ctx.save()
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(0, 0, W, 2)
      ctx.fillStyle = 'rgba(96,165,250,.35)'; ctx.fillRect(0, 0, Math.max(8, w), 2)
      ctx.restore()
    }
  }
}

interface Check { id: string; ok: boolean; nA?: boolean; detail: string }

export function validSelfTestEnv(env: SelfTestEnv | undefined): SelfTestEnv | null {
  // Неполный env игнорируем целиком: иначе старые вызовы (7-й аргумент-view) поменяют checks.
  if (!env || !('view' in env)) { return null }
  const nums = [env.tMaxDrag, env.horizon, env.medRef, env.medVoice]
  if (!nums.every((v) => typeof v === 'number' && Number.isFinite(v))) { return null }
  const v = env.view
  if (v !== null && !(Number.isFinite(v.w0) && Number.isFinite(v.w1) && Number.isFinite(v.lo) && Number.isFinite(v.hi))) {
    return null
  }
  return env
}

export function selfTest(
  p: { data: PitchVizData } | null, drawn: DrawnRecord, now: number, host: HTMLDivElement | null,
  noted: NoteDrawn[] = [], fixture = false, env?: SelfTestEnv,
): { pass: number; total: number; checks: Check[] } {
  const checks: Check[] = []
  const ok = (id: string, pass: boolean, detail: string): void => { checks.push({ id, ok: pass, detail }) }
  const na = (id: string, detail: string): void => { checks.push({ id, ok: true, nA: true, detail }) }
  if (!p) { na('all', 'данные не подключены'); return { pass: 0, total: 0, checks } }
  const d = p.data
  const sr = d.meta.sr
  const st = stepSec(d)
  // Шов у 902 ≠ «нет высоты». scream (316 шт.) и creak — это «высота есть, цель не та»:
  // внутри лежат кадры с conf 0.96 и +5887 ¢. Поэтому проверяем СТРУКТУРУ швов и то,
  // что ни одна плашка не натянута поверх шва (bug4-no-edge-over-seam ниже).
  // v1r3: причины шва — residue / mix / low-conf / depth / outlier / scream (scream в этих файлах = 0)
  const seamReasons = new Set(['no-ref', 'scream', 'creak', 'low-conf', 'octave',
    'residue', 'mix', 'depth', 'outlier'])
  const seamOk = d.seams.every((s, i) => {
    const r = (s as { reason?: string }).reason ?? ''
    return s.t1 > s.t0 && seamReasons.has(r) && (i === 0 || s.t0 >= d.seams[i - 1].t0)
  })
  const spanS = (d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent : 0) / sr
  const seamShare = d.seams.reduce((a, s) => a + (s.t1 - s.t0), 0) / Math.max(1, spanS * sr)
  ok('seam-clock', seamOk, `швов ${d.seams.length}, ${(seamShare * 100).toFixed(1)} % времени, причины внятные`)
  const e = validSelfTestEnv(env)
  const medFor = (track: 'ref' | 'voice'): number =>
    track === 'voice' ? (e?.medVoice ?? st) : (e?.medRef ?? st)
  // F1-рёбра исключены (origin 'f1'): у них свой контур и свой порог.
  ok('accept7-no-glue', drawn.edges.filter((edge) => edge.origin !== 'f1')
    .every((edge) => edge.t1 - edge.t0 <= medFor(edge.track) * 1.5 + 1e-9), `рёбер ${drawn.edges.length}`)
  ok('bug4-no-edge-over-seam', drawn.edges.filter((edge) => edge.origin !== 'f1')
    .every((edge) => !d.seams.some((s) => edge.t0 < s.t1 / sr - 1e-9 && edge.t1 > s.t0 / sr + 1e-9)), `швов ${d.seams.length}`)
  const ws = (['word', 'line', 'block'] as const).map((l) => {
    const w = windowFor(l, now, d)
    return { l, w, r: honestRange(d.ref.filter((f) => f.tContent / sr >= w[0] && f.tContent / sr <= w[1])) }
  })
  ok('accept11-windows', ws[0].w[0] !== ws[1].w[0] && ws[1].w[0] !== ws[2].w[0], JSON.stringify(ws.map((x) => x.w.map((v) => +v.toFixed(1)))))
  // Проверка «шкалы различны» имеет смысл только если данных хватает на три разных
  // окна. У короткой партии TON·LAB (5 с) все три уровня смотрят одно и то же —
  // это не дефект вида, поэтому n/a, а не ложный провал.
  const haveSpan = d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent / sr : 0
  if (haveSpan < 12) { na('accept11-scales', `трасса ${haveSpan.toFixed(1)} с — короче трёх окон`) }
  else if (ws.filter((x) => x.r).length >= 2) {
    ok('accept11-scales',
      ws[0].r !== null && ws[1].r !== null && ws[2].r !== null && ws[0].r[0] !== ws[1].r[0] && ws[1].r[0] !== ws[2].r[0],
      'шкалы различны')
  } else { na('accept11-scales', 'пустые окна — n/a') }
  ok('accept9-nonum', !/\d+\s*%|точност|уровень/i.test(host?.textContent ?? ''), 'нет процентов/точности/уровней')
  const bs = billyState(d, now)
  ok('accept12-nopraise', bs.state === 'ref' || !/ровно|как надо|держи/i.test(bs.txt), bs.state)
  ok('praise-share', !/держ|вход ровно/i.test(bs.txt) || (bs.share < d.meta.draw.shareMax && bs.n >= d.meta.draw.nMin), `share=${bs.share.toFixed(2)} n=${bs.n}`)
  ok('accept13-scream', bs.state !== 'scream' || /не сужу/.test(bs.txt), bs.tag)
  ok('accept14-phrase-tied', /фразе \d:\d\d|Фраза \d:\d\d/.test(bs.txt) || /не сужу/.test(bs.txt), bs.txt.slice(0, 44))
  const vb = new Map(d.voice.map((f) => [f.tContent, f]))
  const badOct = drawn.voiceC.filter(([tc, c]) => {
    const v = vb.get(tc)
    return v && v.octUp && v.f0Cents !== null && Math.abs(c - v.f0Cents) > 1e-6
  })
  ok('accept10-oct-render', badOct.length === 0, `ложных транспозиций ${badOct.length}`)
  ok('uncertain-not-solid',
    drawn.runs.filter((r) => r.track === 'ref').every((r) => r.style !== 'solid'
      || r.frames.every((f) => f.source === 'ref' && !f.unconfirmed && f.conf >= d.meta.confFloor
        && (f.depth === null || f.depth < 0.5) && !f.residue && !f.creak)),
    'ref-runs')
  // ── voice-версии инвариантов: стиль, границы сегментов, покрытие ──
  const voiceLayer = d.presentation?.voice ?? d.voice
  const voiceByT = new Map(voiceLayer.map((f) => [f.tContent, f]))
  ok('voice-run-style',
    drawn.runs.filter((r) => r.track === 'voice').every((r) => r.frames.every((f) => {
      const v = voiceByT.get(f.tContent)
      return !v || r.style === voiceStyleOf(v, d.meta.confFloor)
    })), 'voice-runs по voiceStyleOf')
  const voiceSegs = splitSegments(
    voiceLayer.map((f) => ({
      tContent: f.tContent, f0Cents: f.f0Cents,
      generation: f.generation, sourceInstance: f.sourceInstance,
    })),
    st, d.meta.draw.jumpCents, sr, gapLimitOf(medFor('voice')),
  ).segs
  const voiceBounds = voiceSegs.map((s): [number, number] => [s[0].tContent / sr, s[s.length - 1].tContent / sr])
  const withinVoiceSeg = (t0: number, t1: number): boolean =>
    voiceBounds.some(([a, b]) => t0 >= a - 1e-9 && t1 <= b + 1e-9)
  const voiceEdges = drawn.edges.filter((edge) => edge.track === 'voice' && edge.origin !== 'f1')
  ok('voice-no-edge-over-segment', voiceEdges.every((edge) => withinVoiceSeg(edge.t0, edge.t1)),
    `voice-рёбер ${voiceEdges.length}, сегментов ${voiceSegs.length}`)
  if (e === null || voiceLayer.length === 0) {
    na('voice-drawn-coverage', 'нет env или голосовой дорожки')
  } else if (e.view === null) {
    na('voice-drawn-coverage', 'нет view')
  } else {
    const vv = e.view
    const inScope = (t: number): boolean =>
      t >= vv.w0 - 1e-9 && t <= vv.w1 + 1e-9 && t <= e.horizon + 0.05
    const voicedIn = voiceLayer.filter((f) => f.f0Cents !== null && inScope(f.tContent / sr)).map((f) => f.tContent)
    const repIn = drawn.voiceC.map(([tc]) => tc).filter((tc) => inScope(tc / sr))
    const ratio = coverageRatio(repIn, voicedIn)
    ok('voice-drawn-coverage', Math.abs(ratio - 1) < 1e-9, `представлено ${ratio.toFixed(3)} из ${voicedIn.length}`)
  }
  ok('no-local-lag', !/-\s*\d/.test(cursorTime.toString()), 'cursorTime без вычитаний')
  const band = drawn.edges.filter((e) => e.track === 'ref')
  if (band.length > 0) {
    const sh = band.filter((e) => {
      const dd = Math.abs(e.c1 - e.c0)
      return dd >= 10 && dd <= 100
    }).length / band.length
    ok('no-median-plateau', sh > 0, `доля 10–100¢ ${sh.toFixed(3)}`)
  } else { na('no-median-plateau', 'нет рёбер') }
  // ── проверки вида на нотах: N1–N6 + порт квантователя ──
  const toSeg2 = (fr: readonly (Frame | VoiceFrame)[]): SegFrame[] =>
    fr.map((f) => ({
      t: f.tContent / sr, cents: f.f0Cents, conf: f.conf,
      source: 'source' in f ? f.source : 'ref',
      unconfirmed: 'unconfirmed' in f ? f.unconfirmed : false,
      residue: 'residue' in f ? f.residue : false,
    }))
  const tMaxForChecks = e ? e.tMaxDrag : spanS
  checks.push(...runNoteChecks(noted, toSeg2(d.ref), toSeg2(d.voice), now, tMaxForChecks,
    [now - 4, now + 4], [now - 0.75, now + 0.75], !fixture))
  const pass = checks.filter((c) => c.ok && !c.nA).length
  return { pass, total: checks.length - checks.filter((c) => c.nA).length, checks }
}
