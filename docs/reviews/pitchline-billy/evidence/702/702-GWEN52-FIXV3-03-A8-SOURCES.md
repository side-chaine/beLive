# Slot 03 — A8 source and interpreter

Read-only. Needed for the witness-cell boundary and the offline/stabilized product path.

=== FILE: a8-raw-source.ts ===
```ts
// 702 · sandbox only · read-only offline raw contour for the A8 vocal line.
// Цель: синяя линия обязана покрывать весь трек и переживать релоад/seek.
// Замок useLivePitchFeed.ts и канон med7nc НЕ трогаются: здесь свой кэш на
// тот же `analyzeVocalsFrames`, под флагом ?a8=1. Результат чисто render-only.
// 23.11: применяем тот же stabilizeFrames (медиана ±2, дыры ≤2 кадра), что и
// нотный контур 902 — иначе офлайн-слой сыплет одиночными точками/пилообразным
// шумом. `?a8stab=0` оставляет сырые кадры для A/B. Канон не меняется.
import { analyzeVocalsFrames, getVocalsUrl, stabilizeFrames } from '../../sandbox702/upcoming-notes'
import { classifyOctFragments } from './oct-fragment-classifier'
import type { Frame } from './contract'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface Cache {
  key: string
  frames: Frame[]
  status: Status
  progress: number
  error: string | null
  abort: AbortController | null
  stats: Record<string, number>
}

const cache: Cache = {
  key: '', frames: [], status: 'idle', progress: 0, error: null, abort: null, stats: {},
}

// Счётчики «ошметков» для R4.2: одиночные voiced-кадры и короткие прогоны.
function frameStats(frames: readonly Frame[]): Record<string, number> {
  let voiced = 0, nullF0 = 0, singletons = 0, shortRunFrames = 0, runs = 0
  let run = 0
  const flush = (): void => {
    if (run === 0) { return }
    runs++
    if (run <= 2) { shortRunFrames += run }
    run = 0
  }
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].f0Cents === null) { nullF0++; flush(); continue }
    voiced++
    if ((i === 0 || frames[i - 1].f0Cents === null)
      && (i === frames.length - 1 || frames[i + 1].f0Cents === null)) { singletons++ }
    run++
  }
  flush()
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) {
    const dt = (frames[i].tContent - frames[i - 1].tContent) / 1000
    if (Number.isFinite(dt) && dt > 0) { dts.push(dt) }
  }
  dts.sort((a, b) => a - b)
  const dtSec = dts.length > 0 ? dts[Math.floor(dts.length / 2)] : 1024 / 44100
  return { total: frames.length, voiced, nullF0, singletons, shortRunFrames, runs, dtSec: +dtSec.toFixed(6) }
}

type OfflineRow = { timeSec: number; midi: number | null; depth: number; amb: number; octFolded?: boolean }

function toFrames(rows: OfflineRow[]): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    return {
      tContent: Math.round(r.timeSec * 1000),
      f0Cents: voiced ? r.midi! * 100 : null,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      rms: 0,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
      octFolded: r.octFolded === true,
    }
  })
}

function ensure(): void {
  const url = getVocalsUrl()
  if (!url) { return }
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const rawMode = params?.get('a8stab') === '0'
  const octFixOff = params?.get('a8octfix') === '0'
  // Ключ включает оба режима: A/B обязан пересчитать кэш, а не взять старые кадры.
  const key = url + '|' + (rawMode ? 'raw' : 'stab') + '|' + (octFixOff ? 'oct0' : 'oct1')
  if (cache.key === key && (cache.status === 'ready' || cache.status === 'loading')) { return }
  cache.abort?.abort()
  cache.key = key
  cache.frames = []
  cache.stats = {}
  cache.progress = 0
  cache.error = null
  cache.status = 'loading'
  const ac = new AbortController()
  cache.abort = ac
  void analyzeVocalsFrames(url, { chunkSec: 0.25 }, (pct) => {
    if (!ac.signal.aborted) { cache.progress = pct }
  }, ac.signal).then((rows) => {
    if (ac.signal.aborted || cache.key !== key) { return }
    const rawRows = rows as OfflineRow[]
    const stabilized = rawMode ? rawRows : stabilizeFrames(rawRows)
    // N1 (CENTER52-R42-CLOSING): cache.frames is empty here. Compute the pin
    // from the stabilized rows that actually feed the classifier.
    const dtSec = frameStats(toFrames(stabilized)).dtSec || 1024 / 44100
    const classified = classifyOctFragments(stabilized, { W: 13, G: 4, Lmax: 8, dtSec, glissMinStPerSec: 0.5 })
    const repaired = octFixOff ? { rows: stabilized, fixed: 0 } : { rows: classified.rows, fixed: classified.folds }
    cache.frames = toFrames(repaired.rows)
    cache.stats = { ...frameStats(cache.frames), octFixes: repaired.fixed, dtSec }
    cache.progress = 100
    cache.status = 'ready'
  }).catch((e: unknown) => {
    if (ac.signal.aborted) { return }
    cache.error = String(e).slice(0, 160)
    cache.status = 'error'
  })
}

export interface A8RawSource {
  readonly frames: Frame[]
  readonly status: Status
  readonly progress: number
  readonly key: string
  readonly error: string | null
  readonly stats: Record<string, number>
  ensure(): void
}

export function getA8RawSource(): A8RawSource {
  return {
    get frames() { return cache.frames },
    get status() { return cache.status },
    get progress() { return cache.progress },
    get key() { return cache.key },
    get error() { return cache.error },
    get stats() { return cache.stats },
    ensure,
  }
}
```
=== END FILE: a8-raw-source.ts ===

SHA256 `82e4a2ba9fe510dbfb741924cb08c5985a5f8fa0b28761f43b3fa30a973bb175` · bytes `5750`.

=== FILE: a8-interpolate.ts ===
```ts
// 702 · R4.3 witness-bounded interpolation. Render-only A/B (?a8interp=1).
// Заполняет ступеньки офлайн-контура, который пришёл как midi*100 (100¢ grid).
// НЕ меняет данные, coverage, partition и счётчики — только копии кадров для paint().
// Candidate принимается только если он лежит в объединении ячеек измеренных кадров,
// то есть не превращается в дорисовку cross-note.

import type { Frame } from './contract'

export interface InterpOptions {
  /** радиус в кадрах; 2 кадра ≈ ±46 ms при dt 0.023197 s */
  radius?: number
  /** не интерполировать через скачок больше этого числа центов */
  maxStepCents?: number
}

export interface InterpStats {
  frames: number
  voiced: number
  interpolated: number
  rejectedByWitness: number
  rejectedByStep: number
}

type Cell = readonly [number, number]

const cellOf = (v: number): Cell => [v - 50, v + 50]

const inUnion = (value: number, cells: readonly Cell[]): boolean => {
  if (cells.length === 0) return false
  const sorted = [...cells].sort((a, b) => a[0] - b[0])
  let lo = sorted[0][0]
  let hi = sorted[0][1]
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i][0] <= hi + 1e-9) {
      hi = Math.max(hi, sorted[i][1])
    } else {
      if (value >= lo - 1e-9 && value <= hi + 1e-9) return true
      lo = sorted[i][0]
      hi = sorted[i][1]
    }
  }
  return value >= lo - 1e-9 && value <= hi + 1e-9
}

export function interpolateQuantizedFrames(
  frames: readonly Frame[],
  options: InterpOptions = {},
): { frames: Frame[]; stats: InterpStats } {
  const radius = Math.max(1, Math.round(options.radius ?? 2))
  const maxStep = Math.max(50, options.maxStepCents ?? 150)
  const stats: InterpStats = {
    frames: frames.length,
    voiced: 0,
    interpolated: 0,
    rejectedByWitness: 0,
    rejectedByStep: 0,
  }

  const out = frames.map((f, i) => {
    const center = f.f0Cents
    if (center === null || !Number.isFinite(center)) return f
    stats.voiced += 1

    let sum = 0
    let weightSum = 0
    const cells: Cell[] = []
    let stepRejected = 0

    for (let k = -radius; k <= radius; k += 1) {
      const j = i + k
      if (j < 0 || j >= frames.length) continue
      const v = frames[j].f0Cents
      if (v === null || !Number.isFinite(v)) continue
      if (Math.abs(v - center) > maxStep) { stepRejected += 1; continue }
      const weight = radius + 1 - Math.abs(k)
      sum += v * weight
      weightSum += weight
      cells.push(cellOf(v))
    }

    if (stepRejected > 0) stats.rejectedByStep += 1
    if (weightSum === 0) return f

    const candidate = sum / weightSum
    if (!inUnion(candidate, cells)) { stats.rejectedByWitness += 1; return f }
    if (Math.abs(candidate - center) < 1e-9) return f

    stats.interpolated += 1
    return { ...f, f0Cents: candidate }
  })

  return { frames: out, stats }
}
```
=== END FILE: a8-interpolate.ts ===

SHA256 `a66f1dd72423652360e33c51c705e52caf3c9161b5671a4abc65d4d1e9bb1b73` · bytes `3087`.
