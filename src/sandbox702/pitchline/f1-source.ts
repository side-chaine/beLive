import {
  analyzeVocalsFrames,
  decodeVocals,
  stabilizeFrames,
  analyzeOptionsKey,
  type AnalyzeOptions,
} from '../upcoming-notes'
import type { Contour, Frame, Params } from './contract'
import { buildContour } from './buildContour'
import { DEV_DIAGNOSTICS, diagnosticValue } from './dev-diagnostics'
import { readAbVariant, variantContourParams, type AbVariant } from './ab-variant'

/** Bump when detector, preprocessing or contour rules change; this invalidates persistent F1 cache. */
export const F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'

/**Detector rows before the F1 adapter. No octave classifier, no display smoothing. */
export interface F1Row {
  timeSec: number
  midi: number | null
  midiF?: number
  depth: number
  amb: number
  rms?: number
  octFolded?: boolean
}

export interface F1Identity {
  trackId: string
  url: string
  optionsKey: string
  sampleRateHz: number
  hopSamples: number
  frameSize: number
  generation: number
  /** C-06: происхождение контура на runtime-границе. */
  contentHash?: string
  algorithmVersion?: string
}

export interface F1Source {
  identity: F1Identity
  frames: readonly Frame[]
  contour: Contour
}

/**Typed F1 reference for the single primary PitchCanvas painter. */
export interface F1ReferenceInput {
  contour: Contour
  identity: F1Identity
}

/**Convert seconds to the real decoded sample clock. Center-of-frame is preserved. */
export function f1SampleClock(timeSec: number, sampleRateHz: number): number {
  return Math.round(timeSec * sampleRateHz)
}

/**Rows -> F1 frames. midiF is authoritative; no quantisation, no octave repair. */
export function f1RowsToFrames(rows: readonly F1Row[], sampleRateHz: number): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    const cents = voiced ? ((r.midiF ?? r.midi) as number) * 100 : null
    return {
      tContent: f1SampleClock(r.timeSec, sampleRateHz),
      f0Cents: cents,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      rms: r.rms ?? 0,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
    }
  })
}

/**F1 params derived from the measured hop, never from a rounded ms clock. */
export function f1Params(sampleRateHz: number, hopSamples: number): Params {
  const hopSec = hopSamples / sampleRateHz
  const hopMs = hopSec * 1000
  return {
    sampleRateHz,
    hopSamples,
    confFloor: 0.12,
    lineConfFloor: 0.5,
    jumpCents: 300,
    confirmFrames: 2,
    gapBreakMs: hopMs * 1.5,
    minNoteMs: hopMs * 6,
    windowMs: hopMs * 7,
    depthScale: 1,
    transitionMs: 0,
  }
}

export function buildF1Source(
  rows: readonly F1Row[],
  identity: F1Identity,
  params?: Params,
): F1Source {
  const frames = f1RowsToFrames(rows, identity.sampleRateHz)
  return {
    identity,
    frames,
    contour: buildContour(frames, params ?? f1Params(identity.sampleRateHz, identity.hopSamples)),
  }
}

/** F1 cache key: one generation, one option set, one A/B variant. */
export function f1SourceKey(args: {
  trackId: string
  generation: number
  url: string
  optionsKey: string
  abVariant: AbVariant
}): string {
  return `${args.trackId}|${args.generation}|${args.url}|${args.optionsKey}|var:${args.abVariant}`
}

interface F1CacheEntry {
  key: string
  source: F1Source
}

let f1Cache: F1CacheEntry | null = null

/**
 * One contour per generation. Stale generation always wins: a new track
 * invalidates the cached contour instead of drawing two references.
 */
export async function ensureF1Source(args: {
  url: string
  trackId: string
  generation: number
  opts?: AnalyzeOptions
  signal?: AbortSignal
  onProgress?: (pct: number) => void
}): Promise<F1Source | null> {
  const opts: AnalyzeOptions = {
    octMode: 'off',
    ...(args.opts ?? {}),
    octaveDipLift: false,
  }
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const abVariant = readAbVariant(DEV_DIAGNOSTICS, params)
  const octModeRaw = diagnosticValue(DEV_DIAGNOSTICS, params, 'octmode')
  if (octModeRaw === 'fundamental' || octModeRaw === 'off') {
    opts.octMode = octModeRaw
  }
  const optionsKey = analyzeOptionsKey(opts)
  const key = f1SourceKey({
    trackId: args.trackId,
    generation: args.generation,
    url: args.url,
    optionsKey,
    abVariant,
  })
  if (f1Cache && f1Cache.key === key) return f1Cache.source

  const dec = await decodeVocals(args.url, opts)
  if (!dec || args.signal?.aborted) return null
  const raw = await analyzeVocalsFrames(args.url, opts, args.onProgress, args.signal)
  if (args.signal?.aborted) return null

  // product path: stabilize only. Classifier and display smoothing stay diagnostics.
  const stabilized = stabilizeFrames(raw as F1Row[], { octaveDipLift: false })
  const frameSize = opts.frameSize ?? 2048
  const hopSamples = opts.hopSize ?? 1024
  const contourParams = variantContourParams(f1Params(dec.sampleRate, hopSamples), abVariant)
  const identity: F1Identity = {
    trackId: args.trackId,
    url: args.url,
    optionsKey,
    sampleRateHz: dec.sampleRate,
    hopSamples,
    frameSize,
    generation: args.generation,
  }
  const source = buildF1Source(stabilized, identity, contourParams)
  f1Cache = { key, source }
  return source
}

export function clearF1Source(): void {
  f1Cache = null
}

export function toF1ReferenceInput(source: F1Source): F1ReferenceInput {
  return { contour: source.contour, identity: source.identity }
}
