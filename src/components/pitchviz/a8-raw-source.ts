// 702 · sandbox only · read-only offline raw contour for the A8 purple layer.
// Цель: сиреневая линия обязана покрывать весь трек и переживать релоад/seek.
// Замок useLivePitchFeed.ts и канон med7nc НЕ трогаются: здесь свой кэш на
// тот же `analyzeVocalsFrames`, под флагом ?a8=1. Результат чисто render-only.
import { analyzeVocalsFrames, getVocalsUrl } from '../../sandbox702/upcoming-notes'
import type { Frame } from './contract'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface Cache {
  key: string
  frames: Frame[]
  status: Status
  progress: number
  error: string | null
  abort: AbortController | null
}

const cache: Cache = {
  key: '', frames: [], status: 'idle', progress: 0, error: null, abort: null,
}

type OfflineRow = { timeSec: number; midi: number | null; depth: number; amb: number }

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
    }
  })
}

function ensure(): void {
  const url = getVocalsUrl()
  if (!url) { return }
  if (cache.key === url && (cache.status === 'ready' || cache.status === 'loading')) { return }
  cache.abort?.abort()
  cache.key = url
  cache.frames = []
  cache.progress = 0
  cache.error = null
  cache.status = 'loading'
  const ac = new AbortController()
  cache.abort = ac
  void analyzeVocalsFrames(url, { chunkSec: 0.25 }, (pct) => {
    if (!ac.signal.aborted) { cache.progress = pct }
  }, ac.signal).then((rows) => {
    if (ac.signal.aborted || cache.key !== url) { return }
    cache.frames = toFrames(rows as OfflineRow[])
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
  ensure(): void
}

export function getA8RawSource(): A8RawSource {
  return {
    get frames() { return cache.frames },
    get status() { return cache.status },
    get progress() { return cache.progress },
    get key() { return cache.key },
    get error() { return cache.error },
    ensure,
  }
}
