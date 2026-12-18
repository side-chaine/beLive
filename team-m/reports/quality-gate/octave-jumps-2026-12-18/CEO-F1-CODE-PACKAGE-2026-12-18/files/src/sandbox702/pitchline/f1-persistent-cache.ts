import { loadAppStateValue, saveAppStateValue } from '../../services/idb.service'
import type { Contour, Params } from './contract'
import {
  F1_ALGORITHM_VERSION,
  f1Params,
  type F1ReferenceInput,
  type F1Source,
} from './f1-source'

export const F1_CACHE_SCHEMA_VERSION = 1

const KEY_PREFIX = 'f1_vocal_map_v1:'

export interface F1CachedIdentity {
  trackId: string
  optionsKey: string
  sampleRateHz: number
  hopSamples: number
  frameSize: number
}

export interface F1PersistentRecord {
  schemaVersion: number
  cacheKey: string
  trackId: string
  vocalsSha256: string
  algorithmVersion: string
  optionsKey: string
  params: Params
  identity: F1CachedIdentity
  contour: Contour
  createdAt: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isParams(value: unknown): value is Params {
  if (!isRecord(value)) return false
  const keys = [
    'sampleRateHz', 'hopSamples', 'confFloor', 'lineConfFloor', 'jumpCents',
    'confirmFrames', 'gapBreakMs', 'minNoteMs', 'windowMs', 'depthScale',
    'transitionMs',
  ]
  return keys.every((key) => isFiniteNumber(value[key]))
}

export function isValidF1PersistentRecord(value: unknown): value is F1PersistentRecord {
  if (!isRecord(value)) return false
  if (value.schemaVersion !== F1_CACHE_SCHEMA_VERSION) return false
  if (typeof value.cacheKey !== 'string' || value.cacheKey.length === 0) return false
  if (typeof value.trackId !== 'string' || value.trackId.length === 0) return false
  if (typeof value.vocalsSha256 !== 'string' || !value.vocalsSha256.startsWith('sha256:')) return false
  if (typeof value.algorithmVersion !== 'string' || value.algorithmVersion.length === 0) return false
  if (typeof value.optionsKey !== 'string') return false
  if (!isFiniteNumber(value.createdAt)) return false
  if (!isParams(value.params)) return false

  const identity = value.identity
  if (!isRecord(identity)) return false
  if (identity.trackId !== value.trackId) return false
  if (typeof identity.optionsKey !== 'string') return false
  if (!isFiniteNumber(identity.sampleRateHz)) return false
  if (!isFiniteNumber(identity.hopSamples)) return false
  if (!isFiniteNumber(identity.frameSize)) return false

  if (identity.optionsKey !== value.optionsKey) return false
  if (identity.sampleRateHz !== value.params.sampleRateHz) return false
  if (identity.hopSamples !== value.params.hopSamples) return false
  // C-06: запись обязана быть самосогласованной: её cacheKey выводится из её же полей.
  const expectedKey = buildF1CacheKey({
    trackId: value.trackId,
    vocalsSha256: value.vocalsSha256,
    optionsKey: value.optionsKey,
    algorithmVersion: value.algorithmVersion,
    params: value.params,
  })
  if (value.cacheKey !== expectedKey) return false

  const contour = value.contour
  if (!isRecord(contour)) return false
  return Array.isArray(contour.points)
    && Array.isArray(contour.segments)
    && Array.isArray(contour.notes)
}

export function buildF1CacheKey(input: {
  trackId: string
  vocalsSha256: string
  optionsKey: string
  algorithmVersion: string
  params: Params
}): string {
  const p = input.params
  const paramsKey = [
    p.sampleRateHz, p.hopSamples, p.confFloor, p.lineConfFloor, p.jumpCents,
    p.confirmFrames, p.gapBreakMs, p.minNoteMs, p.windowMs, p.depthScale,
    p.transitionMs,
  ].join(',')
  return [
    'f1',
    String(F1_CACHE_SCHEMA_VERSION),
    input.trackId,
    input.vocalsSha256,
    input.algorithmVersion,
    input.optionsKey,
    paramsKey,
  ].join(':')
}

export function toF1PersistentRecord(
  source: Pick<F1Source, 'identity' | 'contour'>,
  vocalsSha256: string,
  params: Params = f1Params(source.identity.sampleRateHz, source.identity.hopSamples),
): F1PersistentRecord {
  const identity: F1CachedIdentity = {
    trackId: source.identity.trackId,
    optionsKey: source.identity.optionsKey,
    sampleRateHz: source.identity.sampleRateHz,
    hopSamples: source.identity.hopSamples,
    frameSize: source.identity.frameSize,
  }
  return {
    schemaVersion: F1_CACHE_SCHEMA_VERSION,
    cacheKey: buildF1CacheKey({
      trackId: source.identity.trackId,
      vocalsSha256,
      optionsKey: source.identity.optionsKey,
      algorithmVersion: F1_ALGORITHM_VERSION,
      params,
    }),
    trackId: source.identity.trackId,
    vocalsSha256,
    algorithmVersion: F1_ALGORITHM_VERSION,
    optionsKey: source.identity.optionsKey,
    params,
    identity,
    contour: source.contour,
    createdAt: Date.now(),
  }
}

export function f1ReferenceFromRecord(
  record: F1PersistentRecord,
  runtime: { url: string; generation: number },
): F1ReferenceInput {
  return {
    contour: record.contour,
    identity: {
      trackId: record.trackId,
      url: runtime.url,
      optionsKey: record.optionsKey,
      sampleRateHz: record.identity.sampleRateHz,
      hopSamples: record.identity.hopSamples,
      frameSize: record.identity.frameSize,
      generation: runtime.generation,
      contentHash: record.vocalsSha256,
      algorithmVersion: record.algorithmVersion,
    },
  }
}

export async function loadF1PersistentRecord(cacheKey: string): Promise<F1PersistentRecord | null> {
  const value = await loadAppStateValue<unknown>(KEY_PREFIX + cacheKey)
  if (!isValidF1PersistentRecord(value)) return null
  // C-06: запись должна лежать под тем ключом, который сама заявляет.
  return value.cacheKey === cacheKey ? value : null
}

export async function saveF1PersistentRecord(
  cacheKey: string,
  record: F1PersistentRecord,
): Promise<void> {
  await saveAppStateValue(KEY_PREFIX + cacheKey, record)
}
