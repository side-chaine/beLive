// C-05 · Viewport owner wiring.
// Владелец сессии (RehearsalRail) задаёт режим окна и снимает pin:
// поверхность больше не меняет режим сама, а Play / кнопка / смена трека отпускают пин.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'

let fsProps: any = null
let canvasProps: any = null

const precompute = {
  current: {
    trackId: 'T', generation: 1, status: 'ready', progress: 100,
    reference: null as F1ReferenceInput | null, error: null, fromCache: false,
  },
}
const live = { current: null }

vi.mock('../PitchCanvas', () => ({
  PitchCanvas: (p: any) => { canvasProps = p; return null },
}))
vi.mock('../PitchFullscreen', () => ({
  PitchFullscreen: (p: any) => { fsProps = p; return <div data-testid="fullscreen" /> },
}))
vi.mock('../../../sandbox702/pitchline/f1-precompute.service', () => ({
  useF1Precompute: () => precompute.current,
}))
vi.mock('../useLivePitchFeed', () => ({
  useLivePitchFeed: () => live.current,
}))

import { RehearsalRail } from '../../RehearsalRail'
import { useAudioStore } from '../../../stores/audio.store'
import { useTrackStore } from '../../../stores/track.store'
import { usePlateStore } from '../../../stores/plate.store'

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

const tickInput = {
  nowSec: 1,
  tMax: 10,
  level: 'line' as const,
  referenceRange: [0, 100] as [number, number],
  voiceRange: null,
  dtSec: 0.016,
}

beforeEach(() => {
  fsProps = null
  canvasProps = null
  live.current = null
  precompute.current = {
    trackId: 'T', generation: 1, status: 'ready', progress: 100,
    reference: f1Ref('blob:T'), error: null, fromCache: false,
  }
  setReady('T', 1, 'blob:T')
  useTrackStore.setState({ currentTrack: { id: 'T', index: 0 } as unknown as NonNullable<ReturnType<typeof useTrackStore.getState>['currentTrack']> })
  usePlateStore.setState({ position: 'left' })
  useAudioStore.setState({ isPlaying: false })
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
  window.history.pushState({}, '', '/')
})

async function renderRail(): Promise<void> {
  render(<RehearsalRail />)
  await act(async () => {})
}

describe('C-05 · viewport owner wiring', () => {
  it('opening whole song switches the owner window to whole, closing restores practice', async () => {
    await renderRail()
    expect(canvasProps).toBeTruthy()
    fireEvent.click(screen.getByText('весь трек'))
    await act(async () => {})

    expect(fsProps).toBeTruthy()
    expect(fsProps.viewport).toBeTruthy()
    act(() => { fsProps.viewport.tick(tickInput) })
    const whole = fsProps.viewport.getTarget()
    expect(whole).not.toBeNull()
    expect(whole.w1 - whole.w0).toBeCloseTo(10.6, 6)

    act(() => { fsProps.onClose() })
    act(() => { fsProps.viewport.tick(tickInput) })
    const practice = fsProps.viewport.getTarget()
    expect(practice).not.toBeNull()
    expect(practice.w1 - practice.w0).toBeCloseTo(8, 6)
  })

  it('Fullscreen exposes no focus handler and does not pin; onClose returns to rail', async () => {
    await renderRail()
    fireEvent.click(screen.getByLabelText('Fullscreen PitchLine'))
    await act(async () => {})
    expect(fsProps.onFocus).toBeUndefined()
    expect(fsProps.viewport.isPinned()).toBe(false)
    act(() => { fsProps.onClose() })
    expect(screen.queryByTestId('fullscreen')).toBeNull()
  })

  it('play releases the pin', async () => {
    await renderRail()
    fireEvent.click(screen.getByLabelText('Fullscreen PitchLine'))
    await act(async () => {})

    act(() => { fsProps.viewport.focusAt(3) })
    expect(fsProps.viewport.isPinned()).toBe(true)

    act(() => { useAudioStore.setState({ isPlaying: true }) })
    expect(fsProps.viewport.isPinned()).toBe(false)
  })

  it('track change releases the pin', async () => {
    await renderRail()
    fireEvent.click(screen.getByLabelText('Fullscreen PitchLine'))
    await act(async () => {})

    act(() => { fsProps.viewport.focusAt(3) })
    expect(fsProps.viewport.isPinned()).toBe(true)

    act(() => { useTrackStore.setState({ currentTrack: { id: 'other', index: 1 } as unknown as NonNullable<ReturnType<typeof useTrackStore.getState>['currentTrack']> }) })
    expect(fsProps.viewport.isPinned()).toBe(false)
  })
})
