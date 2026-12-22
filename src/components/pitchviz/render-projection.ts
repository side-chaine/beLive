// RenderProjection-v1.1 · C6-JOIN v1.1 · типы и константа версии.
// Только типы: ни логики, ни импортов с побочками, ни функций.
// Источник истины схемы: STAGE3-001-V11-FINAL.md §C.2–C.6.
// Запись DEV-only (?renderProj=1), одна на canvasId, заменяется целиком.

/** Версия схемы и алгоритма записи. */
export const RENDER_PROJECTION_VERSION = 'render-projection-v1.1'

/** Факт вызова painter в этом draw: PAINTED — вызван и завершён; NOT_CALLED — не вызван. */
export type PaintStatus = 'PAINTED' | 'NOT_CALLED'

/** Lifecycle живой записи. UNMOUNTED не персистится: unmount удаляет canvasId (C1/C4). */
export type LifecycleState = 'ACTIVE' | 'PAUSED'

/** Статус одной точки. EXCLUDED_NO_NOTE в points не попадает — он только в coverage. */
export type ProjectionStatus =
  | 'EMITTED_VERTEX'
  | 'OUTSIDE_VIEW'
  | 'EXCLUDED_INVALID'
  | 'EXCLUDED_SKIPPED_PATH'

/** Причина SKIPPED-пути. */
export type SkippedReason = 'CULLED_VIEW' | 'FEWER_THAN_2_VALID_POINTS' | 'NO_VALID_POINTS'

/** Фактический smoothMode painter (PitchCanvas.tsx:1223–1226). */
export type RenderProjectionSmoothMode = 'despike' | 'median3'

/** PresentationMode из contract.ts; null, если проп не задан. */
export type RenderProjectionPresentationMode =
  | 'shared' | 'split' | 'reference-only' | 'voice-only' | 'empty'

/** Одна вершина F1 note-полилинии: сохранённые локальные x/y до Canvas transform. */
export interface RenderProjectionPoint {
  /** Индекс в Contour.points (сохраняется у всех исключённых). */
  sourcePointIndex: number
  inputCents: number | null
  smoothedCents: number | null
  outputCents: number | null
  smoothingApplied: boolean
  clamped: boolean
  projectionStatus: ProjectionStatus
  xPx: number | null
  yPx: number | null
}

/** Один путь: ровно один не-null NoteSpan из f1Notes. */
export interface RenderProjectionPath {
  /** `canvasId:seq:noteIndex`. */
  pathId: string
  noteIndex: number
  noteId: string
  seq: number
  pointIndexStart: number
  pointIndexEndExclusive: number
  pathStatus: 'STROKED' | 'SKIPPED'
  skipped: SkippedReason | null
  points: RenderProjectionPoint[]
}

/** Копия F1Identity + identityKey = существующий trackKey (PitchCanvas.tsx:1228). */
export interface RenderProjectionSourceIdentity {
  trackId: string
  url: string
  optionsKey: string
  sampleRateHz: number
  hopSamples: number
  frameSize: number
  generation: number
  contentHash: string | null
  algorithmVersion: string | null
  identityKey: string
}

export interface RenderProjectionXMap {
  scalePxPerSec: number
  offsetPx: number
}

export interface RenderProjectionYMap {
  scalePxPerCent: number
  offsetPx: number
  formula: string
  clampMinPx: number
  clampMaxPx: number
  yFormula: string
}

/** Геометрия кадра: painter-аргументы W,H, backing-размеры и фактическая матрица. */
export interface RenderProjectionViewportIdentity {
  canvas: {
    paintWidthPx: number
    paintHeightPx: number
    widthDevicePx: number
    heightDevicePx: number
  }
  transform: { a: number; b: number; c: number; d: number; e: number; f: number }
  view: { w0: number; w1: number; lo: number; hi: number }
  viewKind: 'payload' | 'ownF1'
  xMap: RenderProjectionXMap
  yMap: RenderProjectionYMap
  smoothMode: RenderProjectionSmoothMode
  corridorClampCents: number
  cullMarginPx: number
  presentationMode: RenderProjectionPresentationMode | null
  showRef: boolean | null
  showVoice: boolean | null
}

/** Провенанс источника. false запрещён; per-point fallback в v1.1 нет. */
export interface RenderProjectionProvenance {
  midiF: 'not-carried'
  fallbackFromMidiF: 'unknown'
  note: string
}

export interface RenderProjectionCoverage {
  notesTotal: number
  notesStroked: number
  notesSkipped: number
  pointsTotal: number
  excludedInvalidPoints: number
  excludedNoNotePoints: number
}

/** Одна запись на canvasId; при новом paint заменяется целиком. */
export interface RenderProjection {
  schema: typeof RENDER_PROJECTION_VERSION
  algorithmVersion: typeof RENDER_PROJECTION_VERSION
  canvasId: string
  seq: number
  paintStatus: PaintStatus
  lifecycleState: LifecycleState
  sourceIdentity: RenderProjectionSourceIdentity | null
  viewportIdentity: RenderProjectionViewportIdentity | null
  provenance: RenderProjectionProvenance
  coverage: RenderProjectionCoverage
  paths: RenderProjectionPath[]
}
