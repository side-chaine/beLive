import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useActiveVocalsUrl, useF1Reference, type TrackUrlsReady } from '../../RehearsalRail'

const mocks = vi.hoisted(() => ({ useF1Precompute: vi.fn() }))

vi.mock('../../../sandbox702/pitchline/f1-precompute.service', () => ({
  useF1Precompute: mocks.useF1Precompute,
}))

function setSnapshot(detail: TrackUrlsReady | null): void {
  const w = window as unknown as { __belive?: { trackUrlsReady?: TrackUrlsReady | null } }
  w.__belive = w.__belive ?? {}
  w.__belive.trackUrlsReady = detail
}

const readyListeners = new Set<EventListener>()
const realAddEventListener = window.addEventListener.bind(window)
const realRemoveEventListener = window.removeEventListener.bind(window)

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

function restoreWindowListeners(): void {
  window.addEventListener = realAddEventListener
  window.removeEventListener = realRemoveEventListener
  readyListeners.clear()
}

function emitReady(detail: TrackUrlsReady): void {
  const event = new CustomEvent('belive:track-urls-ready', { detail })
  act(() => {
    for (const listener of [...readyListeners]) listener(event)
  })
}

function preState(overrides: Record<string, unknown> = {}) {
  return {
    trackId: '',
    generation: 0,
    status: 'idle',
    progress: 0,
    reference: null,
    error: null,
    fromCache: false,
    ...overrides,
  }
}

describe('F1-P4-REPAIR-01 vocals URL reactivity', () => {
  beforeEach(() => {
    installReadyListenerCapture()
    mocks.useF1Precompute.mockReset()
    mocks.useF1Precompute.mockReturnValue(preState())
    setSnapshot(null)
  })

  afterEach(() => {
    restoreWindowListeners()
  })

  it('does not expose a reference before URL publication', () => {
    const { result } = renderHook(() => useF1Reference('A', null))
    expect(result.current.f1Reference).toBeNull()
    expect(result.current.f1Loading).toBe(false)
  })

  it('initialises URL from a snapshot already published before mount', () => {
    setSnapshot({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    expect(result.current).toBe('blob:A')
  })

  it('does not use URL A under track B', () => {
    setSnapshot({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    const { result, rerender } = renderHook(
      ({ trackId }: { trackId: string }) => useActiveVocalsUrl(trackId),
      { initialProps: { trackId: 'A' } },
    )
    expect(result.current).toBe('blob:A')
    rerender({ trackId: 'B' })
    expect(result.current).toBeNull()
  })

  it('ignores a late ready event from the previous track', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('B'))
    emitReady({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    expect(result.current).toBeNull()
  })

  it('maps loading state only for the current track', () => {
    mocks.useF1Precompute.mockReturnValue(preState({
      trackId: 'A', generation: 2, status: 'loading', progress: 40,
    }))
    const a = renderHook(() => useF1Reference('A', 'blob:A'))
    expect(a.result.current.f1Loading).toBe(true)
    expect(a.result.current.f1Progress).toBe(40)

    const b = renderHook(() => useF1Reference('B', 'blob:B'))
    expect(b.result.current.f1Loading).toBe(false)
    expect(b.result.current.f1Reference).toBeNull()
  })

  it('keeps honest empty state when there is no vocals URL', () => {
    emitReady({ trackId: 'A', generation: 1, instrumentalUrl: 'blob:inst', vocalsUrl: null })
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    expect(result.current).toBeNull()
  })

  it('rejects a reference whose URL differs from the active vocals URL', () => {
    setSnapshot({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: 'blob:NEW' })
    mocks.useF1Precompute.mockReturnValue(preState({
      trackId: 'A', generation: 2, status: 'ready',
      reference: { contour: { points: [], segments: [], notes: [] },
        identity: { trackId: 'A', url: 'blob:OLD', optionsKey: 'k', sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 2 } },
    }))
    const { result } = renderHook(() => useF1Reference('A', 'blob:NEW'))
    expect(result.current.f1Reference).toBeNull()
  })

  it('rejects a reference of an older generation than the snapshot', () => {
    setSnapshot({ trackId: 'A', generation: 3, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    mocks.useF1Precompute.mockReturnValue(preState({
      trackId: 'A', generation: 2, status: 'ready',
      reference: { contour: { points: [], segments: [], notes: [] },
        identity: { trackId: 'A', url: 'blob:A', optionsKey: 'k', sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 2 } },
    }))
    const { result } = renderHook(() => useF1Reference('A', 'blob:A'))
    expect(result.current.f1Reference).toBeNull()
  })

  it('clears the URL when the next ready event has no vocals', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    expect(result.current).toBe('blob:A')
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: null })
    expect(result.current).toBeNull()
  })

  it('an older generation cannot clear a newer URL', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    emitReady({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: null })
    expect(result.current).toBe('blob:A')
  })

  it('regression: gen 2 null cannot be overwritten by gen 1 URL', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: null })
    emitReady({ trackId: 'A', generation: 1, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    expect(result.current).toBeNull()
  })

  it('equal generation with a new URL replaces the null state', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: null })
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    expect(result.current).toBe('blob:A')
  })

  it('an older null event cannot clear a newer URL', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 3, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    emitReady({ trackId: 'A', generation: 2, instrumentalUrl: null, vocalsUrl: null })
    expect(result.current).toBe('blob:A')
  })

  it('a same-generation null clears the active URL', () => {
    const { result } = renderHook(() => useActiveVocalsUrl('A'))
    emitReady({ trackId: 'A', generation: 3, instrumentalUrl: null, vocalsUrl: 'blob:A' })
    emitReady({ trackId: 'A', generation: 3, instrumentalUrl: null, vocalsUrl: null })
    expect(result.current).toBeNull()
  })
})
