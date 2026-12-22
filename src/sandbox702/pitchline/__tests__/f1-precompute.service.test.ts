import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  disposeF1Precompute,
  f1CacheParams,
  installF1Precompute,
  useF1Precompute,
  type F1TrackUrlsReady,
} from '../f1-precompute.service'
import { f1Params } from '../f1-source'

const mocks = vi.hoisted(() => ({
  ensureF1Source: vi.fn(),
  loadF1PersistentRecord: vi.fn(),
  saveF1PersistentRecord: vi.fn(),
  getTrack: vi.fn(),
  digest: vi.fn(),
}))

vi.mock('../f1-source', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../f1-source')>()
  return {
    ...actual,
    F1_ALGORITHM_VERSION: 'test-v1',
    ensureF1Source: mocks.ensureF1Source,
  }
})

vi.mock('../../../services/idb.service', () => ({
  getTrack: mocks.getTrack,
}))

vi.mock('../f1-persistent-cache', () => ({
  buildF1CacheKey: vi.fn((input: any) => `key:${input.trackId}:${input.vocalsSha256}`),
  loadF1PersistentRecord: mocks.loadF1PersistentRecord,
  saveF1PersistentRecord: mocks.saveF1PersistentRecord,
  toF1PersistentRecord: vi.fn(() => ({ fake: 'record' })),
  f1ReferenceFromRecord: vi.fn(() => ({
    contour: { points: [], segments: [], notes: [] },
    identity: {
      trackId: 'cached', url: 'blob:cached', optionsKey: 'k',
      sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1,
    },
  })),
}))

const readyListeners = new Set<EventListener>()
const realAddEventListener = window.addEventListener.bind(window)
const realRemoveEventListener = window.removeEventListener.bind(window)
const realCrypto = globalThis.crypto

function installReadyListenerCapture(): void {
  readyListeners.clear()
  window.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: any) => {
    if (type === 'belive:track-urls-ready') {
      if (typeof listener === 'function') readyListeners.add(listener)
      return
    }
    realAddEventListener(type, listener, options)
  }) as typeof window.addEventListener
  window.removeEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: any) => {
    if (type === 'belive:track-urls-ready') {
      if (typeof listener === 'function') readyListeners.delete(listener)
      return
    }
    realRemoveEventListener(type, listener, options)
  }) as typeof window.removeEventListener
}

function restoreAll(): void {
  window.addEventListener = realAddEventListener
  window.removeEventListener = realRemoveEventListener
  readyListeners.clear()
  Object.defineProperty(globalThis, 'crypto', { value: realCrypto, configurable: true })
  window.history.pushState({}, '', '/')
}

function emitReady(detail: F1TrackUrlsReady): void {
  const event = new CustomEvent('belive:track-urls-ready', { detail })
  act(() => {
    for (const listener of [...readyListeners]) listener(event)
  })
}

function ready(trackId: string, generation: number, vocalsUrl: string | null): F1TrackUrlsReady {
  return { trackId, generation, instrumentalUrl: null, vocalsUrl }
}

function source(trackId: string, generation: number) {
  return {
    identity: {
      trackId,
      url: `blob:${trackId}`,
      optionsKey: 'k',
      sampleRateHz: 48000,
      hopSamples: 1024,
      frameSize: 2048,
      generation,
    },
    frames: [],
    contour: { points: [], segments: [], notes: [] },
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

describe('F1 precompute owner', () => {
  beforeEach(() => {
    installReadyListenerCapture()
    Object.defineProperty(globalThis, 'crypto', {
      value: { subtle: { digest: mocks.digest } },
      configurable: true,
    })
    mocks.digest.mockReset()
    mocks.digest.mockResolvedValue(new Uint8Array([1, 2, 3]))
    mocks.getTrack.mockReset()
    mocks.getTrack.mockResolvedValue({ vocalsData: new Uint8Array([1, 2, 3]) as unknown as ArrayBuffer })
    mocks.ensureF1Source.mockReset()
    mocks.ensureF1Source.mockResolvedValue(null)
    mocks.loadF1PersistentRecord.mockReset()
    mocks.loadF1PersistentRecord.mockResolvedValue(null)
    mocks.saveF1PersistentRecord.mockReset()
    mocks.saveF1PersistentRecord.mockResolvedValue(undefined)
    ;(window as unknown as { __belive?: { trackUrlsReady?: F1TrackUrlsReady | null } }).__belive = { trackUrlsReady: null }
    installF1Precompute()
  })

  afterEach(() => {
    disposeF1Precompute()
    restoreAll()
  })

  it('hydrates instantly on cache hit without analysis', async () => {
    mocks.loadF1PersistentRecord.mockResolvedValue({ fake: 'cached' })
    const { result } = renderHook(() => useF1Precompute())

    emitReady(ready('1', 1, 'blob:1'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.fromCache).toBe(true)
    expect(mocks.ensureF1Source).not.toHaveBeenCalled()
  })

  it('runs the existing source once and saves on cache miss', async () => {
    mocks.ensureF1Source.mockResolvedValue(source('1', 1))
    const { result } = renderHook(() => useF1Precompute())

    emitReady(ready('1', 1, 'blob:1'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1)
    expect(mocks.saveF1PersistentRecord).toHaveBeenCalledTimes(1)
    expect(result.current.fromCache).toBe(false)
  })

  it('ignores duplicate ready events', async () => {
    mocks.ensureF1Source.mockResolvedValue(source('1', 1))
    renderHook(() => useF1Precompute())
    const detail = ready('1', 1, 'blob:1')

    emitReady(detail)
    await waitFor(() => expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1))
    emitReady(detail)
    await act(async () => { await Promise.resolve() })
    expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1)
  })

  it('A to B to A: a late previous result does not overwrite the newer generation', async () => {
    const dA = deferred<ReturnType<typeof source>>()
    const dB = deferred<ReturnType<typeof source>>()
    mocks.ensureF1Source
      .mockImplementationOnce(() => dA.promise)
      .mockImplementationOnce(() => dB.promise)

    const { result } = renderHook(() => useF1Precompute())
    emitReady(ready('1', 1, 'blob:1'))
    await waitFor(() => expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1))

    emitReady(ready('2', 2, 'blob:2'))
    await waitFor(() => expect(mocks.ensureF1Source).toHaveBeenCalledTimes(2))

    await act(async () => { dB.resolve(source('2', 2)) })
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.reference?.identity.trackId).toBe('2')

    await act(async () => { dA.resolve(source('1', 1)) })
    await act(async () => { await Promise.resolve() })
    expect(result.current.reference?.identity.trackId).toBe('2')
  })

  it('keeps honest empty state when there is no vocals URL', async () => {
    const { result } = renderHook(() => useF1Precompute())
    emitReady(ready('1', 1, null))
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(mocks.ensureF1Source).not.toHaveBeenCalled()
  })

  it('DEV ?octmode=fundamental bypasses the product persistent cache', async () => {
    window.history.pushState({}, '', '/?octmode=fundamental')
    mocks.loadF1PersistentRecord.mockResolvedValue({ fake: 'cached' })
    mocks.ensureF1Source.mockResolvedValue(source('1', 1))
    const { result } = renderHook(() => useF1Precompute())

    emitReady(ready('1', 1, 'blob:1'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(mocks.loadF1PersistentRecord).not.toHaveBeenCalled()
    expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1)
    expect(mocks.saveF1PersistentRecord).not.toHaveBeenCalled()
    expect(mocks.ensureF1Source.mock.calls[0]?.[0]?.opts?.octMode).toBe('fundamental')
  })

  it('DEV ?variant=X bypasses persistent cache read and write', async () => {
    window.history.pushState({}, '', '/?variant=X')
    mocks.loadF1PersistentRecord.mockResolvedValue({ fake: 'cached' })
    mocks.ensureF1Source.mockResolvedValue(source('1', 1))
    const { result } = renderHook(() => useF1Precompute())

    emitReady(ready('1', 1, 'blob:1'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(mocks.loadF1PersistentRecord).not.toHaveBeenCalled()
    expect(mocks.saveF1PersistentRecord).not.toHaveBeenCalled()
    expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1)
  })

  it('stale ready event cannot become active', async () => {
    ;(window as unknown as { __belive?: { trackUrlsReady?: F1TrackUrlsReady | null } }).__belive = { trackUrlsReady: ready('2', 2, 'blob:2') }
    renderHook(() => useF1Precompute())
    emitReady(ready('1', 1, 'blob:1'))
    await act(async () => { await Promise.resolve() })
    expect(mocks.ensureF1Source).not.toHaveBeenCalled()
  })

  it('late result of a superseded event is not published', async () => {
    const dA = deferred<ReturnType<typeof source>>()
    mocks.ensureF1Source.mockImplementationOnce(() => dA.promise)
    ;(window as unknown as { __belive?: { trackUrlsReady?: F1TrackUrlsReady | null } }).__belive = { trackUrlsReady: ready('1', 1, 'blob:1') }
    const { result } = renderHook(() => useF1Precompute())
    emitReady(ready('1', 1, 'blob:1'))
    await waitFor(() => expect(mocks.ensureF1Source).toHaveBeenCalledTimes(1))
    ;(window as unknown as { __belive?: { trackUrlsReady?: F1TrackUrlsReady | null } }).__belive = { trackUrlsReady: ready('2', 2, 'blob:2') }
    await act(async () => { dA.resolve(source('1', 1)) })
    await act(async () => { await Promise.resolve() })
    expect(result.current.reference).toBeNull()
  })

  it('C-06: cache params come from the same opts as decode', () => {
    expect(f1CacheParams({ sampleRate: 44100, hopSize: 1024 })).toEqual(f1Params(44100, 1024))
    expect(f1CacheParams({})).toEqual(f1Params(48000, 1024))
  })
})
