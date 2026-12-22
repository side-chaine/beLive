import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'

// C-01 FINAL WIRING: монтируем НАСТОЯЩИЙ RehearsalRail и смотрим, какие props он
// реально отдаёт поверхностям. В отличие от rail-to-canvas-arbitration (там тест сам
// вызывает sessionPitchModel и отдельно рендерит Canvas), здесь проверяется именно
// production-путь RehearsalRail → PitchCanvas / PitchFullscreen.
//
// Прод-код не меняется: мокаются только внешние для рейла модули (сами поверхности,
// F1-precompute и живой фид), а сторы настраиваются через публичный setState.

type CapturedProps = { explicitPayload?: unknown; f1Reference?: unknown; presentationMode?: string }

const captured = {
  compact: [] as CapturedProps[],
  fullscreen: [] as CapturedProps[],
  precompute: {
    current: {
      trackId: 'T', generation: 1, status: 'ready', progress: 100,
      reference: null as F1ReferenceInput | null, error: null, fromCache: false,
    },
  },
  live: { current: null },
}

vi.mock('../PitchCanvas', () => ({
  PitchCanvas: (props: any) => { captured.compact.push(props); return null },
}))
vi.mock('../PitchFullscreen', () => ({
  PitchFullscreen: (props: any) => { captured.fullscreen.push(props); return null },
}))
vi.mock('../../../sandbox702/pitchline/f1-precompute.service', () => ({
  useF1Precompute: () => captured.precompute.current,
}))
vi.mock('../useLivePitchFeed', () => ({
  useLivePitchFeed: () => captured.live.current,
}))

import { RehearsalRail } from '../../RehearsalRail'
import { useTrackStore } from '../../../stores/track.store'
import { usePlateStore } from '../../../stores/plate.store'

const realFetch = globalThis.fetch

const f1Ref = (url: string, generation = 1) => ({
  identity: {
    trackId: 'T', url, optionsKey: 'k', sampleRateHz: 48000,
    hopSamples: 1024, frameSize: 2048, generation,
  },
  contour: { points: [], segments: [], notes: [] },
})

const setReady = (trackId: string, generation: number, vocalsUrl: string | null) => {
  ;(window as unknown as { __belive?: { trackUrlsReady?: { trackId: string; generation: number; instrumentalUrl: string | null; vocalsUrl: string | null } } }).__belive = {
    trackUrlsReady: { trackId, generation, instrumentalUrl: null, vocalsUrl },
  }
}

beforeEach(() => {
  captured.compact.length = 0
  captured.fullscreen.length = 0
  captured.live.current = null
  captured.precompute.current = {
    trackId: 'T', generation: 1, status: 'ready', progress: 100,
    reference: f1Ref('blob:T'), error: null, fromCache: false,
  }
  setReady('T', 1, 'blob:T')
  useTrackStore.setState({ currentTrack: { id: 'T', index: 0 } })
  usePlateStore.setState({ position: 'left' })
  window.history.pushState({}, '', '/')

  ;globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 800, height: 240, top: 0, left: 0, right: 800, bottom: 240, x: 0, y: 0,
    toJSON() { return this },
  } as DOMRect)
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockReturnValue({
      matches: false, media: '', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }),
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  globalThis.fetch = realFetch
  window.history.pushState({}, '', '/')
})

async function renderRail(): Promise<void> {
  render(<RehearsalRail />)
  await act(async () => {})
}

describe('C-01 · RehearsalRail wiring (настоящий mount)', () => {
  it('1. explicit ready + F1 ready → explicit показан, F1 скрыт, presentation reference-only', async () => {
    window.history.pushState({}, '', '/?pvizFix')
    await renderRail()

    const props = captured.compact.at(-1)!
    expect(props).toBeTruthy()
    expect(props.explicitPayload == null).toBe(false)
    expect(props.f1Reference).toBeNull()
    expect(props.presentationMode).toBe('reference-only')
  })

  it('2. explicit loading + F1 ready → ни explicit, ни F1', async () => {
    window.history.pushState({}, '', '/?pvizSrc=blob:slow')
    globalThis.fetch = vi.fn(() => new Promise(() => {})) as unknown as typeof fetch
    await renderRail()

    const props = captured.compact.at(-1)!
    expect(props).toBeTruthy()
    expect(props.explicitPayload).toBeNull()
    expect(props.f1Reference).toBeNull()
  })

  it('3. explicit error + F1 ready → F1 терминально не подставлен', async () => {
    window.history.pushState({}, '', '/?pvizSrc=blob:bad')
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('boom'))) as unknown as typeof fetch
    await renderRail()

    const props = captured.compact.at(-1)!
    expect(props).toBeTruthy()
    expect(props.explicitPayload).toBeNull()
    expect(props.f1Reference).toBeNull()
  })

  it('4. no explicit + F1 ready → F1 честно подставлен', async () => {
    await renderRail()

    const props = captured.compact.at(-1)!
    expect(props).toBeTruthy()
    expect(props.f1Reference).not.toBeNull()
  })

  it('5. compact и fullscreen согласованы (одна модель владельца)', async () => {
    window.history.pushState({}, '', '/?pvizFix')
    await renderRail()

    fireEvent.click(screen.getByText('весь трек'))
    await act(async () => {})

    const full = captured.fullscreen.at(-1)!
    const compact = captured.compact.at(-1)!
    expect(full).toBeTruthy()
    expect(full.explicitPayload).toBe(compact.explicitPayload)
    expect(full.f1Reference).toBe(compact.f1Reference)
    expect(full.presentationMode).toBe(compact.presentationMode)
  })
})
