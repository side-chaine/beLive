import { useEffect, useState } from 'react'
import { getTrack } from '../../services/idb.service'
import { analyzeOptionsKey, type AnalyzeOptions } from '../upcoming-notes'
import { DEV_DIAGNOSTICS, diagnosticValue } from './dev-diagnostics'
import { readAbVariant } from './ab-variant'
import {
  ensureF1Source,
  f1Params,
  F1_ALGORITHM_VERSION,
  type F1ReferenceInput,
} from './f1-source'
import {
  buildF1CacheKey,
  f1ReferenceFromRecord,
  loadF1PersistentRecord,
  saveF1PersistentRecord,
  toF1PersistentRecord,
} from './f1-persistent-cache'
import type { Params } from './contract'

export interface F1TrackUrlsReady {
  trackId: string
  generation: number
  instrumentalUrl: string | null
  vocalsUrl: string | null
}

export type F1PrecomputeStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface F1PrecomputeState {
  trackId: string
  generation: number
  status: F1PrecomputeStatus
  progress: number
  reference: F1ReferenceInput | null
  error: string | null
  fromCache: boolean
}

const INITIAL_STATE: F1PrecomputeState = {
  trackId: '',
  generation: 0,
  status: 'idle',
  progress: 0,
  reference: null,
  error: null,
  fromCache: false,
}

const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false } as const

/** C-06: параметры кэша из ТЕХ ЖЕ opts, что уходят в decode/analyze (sampleRate → decodeVocals). */
export function f1CacheParams(opts: { sampleRate?: number; hopSize?: number }): Params {
  return f1Params(opts.sampleRate ?? 48000, opts.hopSize ?? 1024)
}

/** DEV-only A/B: ?octmode=fundamental. Продуктовый дефолт и кэш остаются off. */
function devOctMode(): 'off' | 'fundamental' {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const raw = diagnosticValue(DEV_DIAGNOSTICS, params, 'octmode')
  return raw === 'fundamental' || raw === 'off' ? raw : 'off'
}

let state: F1PrecomputeState = INITIAL_STATE
const listeners = new Set<() => void>()
let installed = false
let activeController: AbortController | null = null
let lastKey = ''

function setState(patch: Partial<F1PrecomputeState>): void {
  state = { ...state, ...patch }
  for (const listener of [...listeners]) listener()
}

export function useF1Precompute(): F1PrecomputeState {
  const [, force] = useState(0)
  useEffect(() => {
    const listener = () => force((value) => value + 1)
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, [])
  return state
}

function readReadySnapshot(): F1TrackUrlsReady | null {
  if (typeof window === 'undefined') return null
  const ready = (window as unknown as { __belive?: { trackUrlsReady?: F1TrackUrlsReady | null } }).__belive?.trackUrlsReady
  if (!ready || typeof ready.trackId !== 'string' || typeof ready.generation !== 'number') return null
  return ready
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function resolveVocalsSha256(trackId: string, url: string): Promise<string> {
  const numericId = Number(trackId)
  if (Number.isFinite(numericId)) {
    const record = await getTrack(numericId)
    if (record?.vocalsData && record.vocalsData.byteLength > 0) {
      return `sha256:${await sha256Hex(record.vocalsData)}`
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`vocals fetch failed: ${response.status}`)
  return `sha256:${await sha256Hex(await response.arrayBuffer())}`
}

async function processReady(detail: F1TrackUrlsReady): Promise<void> {
  if (!detail || typeof detail.trackId !== 'string' || typeof detail.generation !== 'number') return

  const isCurrentReady = (d: F1TrackUrlsReady): boolean => {
    const snap = readReadySnapshot()
    if (!snap) return true
    return snap.trackId === d.trackId && snap.generation === d.generation && snap.vocalsUrl === d.vocalsUrl
  }
  if (!isCurrentReady(detail)) return

  const octMode = devOctMode()
  const urlParams = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const abVariant = readAbVariant(DEV_DIAGNOSTICS, urlParams)
  const opts: AnalyzeOptions = { ...BASE_PRECOMPUTE_OPTIONS, octMode }
  if (DEV_DIAGNOSTICS && octMode !== 'off') {
    // eslint-disable-next-line no-console
    console.log('[f1octmode]', JSON.stringify({ octMode }))
  }

  if (!detail.vocalsUrl) {
    activeController?.abort()
    activeController = null
    lastKey = ''
    setState({
      trackId: detail.trackId,
      generation: detail.generation,
      status: 'idle',
      progress: 0,
      reference: null,
      error: null,
      fromCache: false,
    })
    return
  }

  const key = `${detail.trackId}|${detail.generation}|${detail.vocalsUrl}|${octMode}|${abVariant}`
  if (key === lastKey && (state.status === 'loading' || state.status === 'ready')) return
  lastKey = key

  activeController?.abort()
  const controller = new AbortController()
  activeController = controller

  setState({
    trackId: detail.trackId,
    generation: detail.generation,
    status: 'loading',
    progress: 0,
    reference: null,
    error: null,
    fromCache: false,
  })

  try {
    const vocalsSha256 = await resolveVocalsSha256(detail.trackId, detail.vocalsUrl)
    if (!isCurrentReady(detail) || controller.signal.aborted) return

    const optionsKey = analyzeOptionsKey(opts)
    const params = f1CacheParams(opts)
    const cacheKey = buildF1CacheKey({
      trackId: detail.trackId,
      vocalsSha256,
      optionsKey,
      algorithmVersion: F1_ALGORITHM_VERSION,
      params,
    })

    // DEV A/B не должен читать продуктовый кэш.
    const cached = octMode === 'off' && abVariant === 'Y' ? await loadF1PersistentRecord(cacheKey) : null
    if (controller.signal.aborted) return
    if (cached) {
      setState({
        status: 'ready',
        progress: 100,
        reference: f1ReferenceFromRecord(cached, {
          url: detail.vocalsUrl,
          generation: detail.generation,
        }),
        error: null,
        fromCache: true,
      })
      return
    }

    const source = await ensureF1Source({
      url: detail.vocalsUrl,
      trackId: detail.trackId,
      generation: detail.generation,
      opts,
      signal: controller.signal,
      onProgress: (pct) => {
        if (!controller.signal.aborted) setState({ progress: Math.max(0, Math.min(100, pct)) })
      },
    })
    if (!isCurrentReady(detail) || controller.signal.aborted) return
    if (!source) {
      setState({
        status: 'error',
        progress: 0,
        reference: null,
        error: 'F1 contour unavailable',
        fromCache: false,
      })
      return
    }

    if (octMode === 'off' && abVariant === 'Y') {
      try {
        await saveF1PersistentRecord(cacheKey, toF1PersistentRecord(source, vocalsSha256, params))
      } catch {
        // Persistent cache is best-effort; playback and contour stay usable.
      }
    }
    if (controller.signal.aborted) return

    setState({
      status: 'ready',
      progress: 100,
      reference: {
        contour: source.contour,
        identity: {
          ...source.identity, url: detail.vocalsUrl, generation: detail.generation,
          contentHash: vocalsSha256, algorithmVersion: F1_ALGORITHM_VERSION,
        },
      },
      error: null,
      fromCache: false,
    })
  } catch (error) {
    if (controller.signal.aborted) return
    if (error instanceof DOMException && error.name === 'AbortError') return
    setState({
      status: 'error',
      progress: 0,
      reference: null,
      error: String(error).slice(0, 120),
      fromCache: false,
    })
  }
}

function onReady(event: Event): void {
  void processReady((event as CustomEvent<F1TrackUrlsReady>).detail)
}

export function installF1Precompute(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('belive:track-urls-ready', onReady)
  const snapshot = readReadySnapshot()
  if (snapshot) void processReady(snapshot)
}

export function disposeF1Precompute(): void {
  if (!installed || typeof window === 'undefined') return
  installed = false
  window.removeEventListener('belive:track-urls-ready', onReady)
  activeController?.abort()
  activeController = null
  lastKey = ''
}
