/**
 * C-03a · wiring-тест бриджа: проверяет РЕАЛЬНЫЙ mount и реальные callbacks движков,
 * а не только чистые helper'ы. Мокаются только `createPitchEngine` и `createPitchV2Context`
 * (граница с аудио), всё остальное — production-код.
 */
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PitchVizBridge, bridgePublication } from '../PitchVizBridge'
import { pitchVizPublish, usePitchVizStore } from '../../stores/pitchViz.store'
import { useTrackStore } from '../../stores/track.store'
import { useAudioStore } from '../../stores/audio.store'

const h = vi.hoisted(() => {
  const subs: { mic: Array<(m: any) => void>; vocal: Array<(m: any) => void> } = { mic: [], vocal: [] }
  const engines: Record<string, any> = {
    mic: {
      _micCtx: { currentTime: 0, sampleRate: 48000, state: 'running' },
      subscribe: (cb: (m: any) => void) => { subs.mic.push(cb); return () => {} },
      initFromMic: async () => {},
      destroy: () => {},
    },
    vocal: {
      subscribe: (cb: (m: any) => void) => { subs.vocal.push(cb); return () => {} },
      initFromNode: async () => {},
      retarget: async () => {},
      destroy: () => {},
    },
  }
  return { subs, engines }
})

vi.mock('../pitch/createPitchEngine', () => ({
  createPitchEngine: (_m: boolean, _c: unknown, kind: string) => h.engines[kind],
}))
vi.mock('../pitch/context', () => ({
  createPitchV2Context: () => ({ currentTime: 0, sampleRate: 48000 }),
}))

const micFrame = (timestamp: number) => ({
  type: 'pitch', frequency: 440, confidence: 0.9, rms: 0.1, timestamp,
})
const vocalFrame = (timestamp: number) => ({
  type: 'pitch', frequency: 220, confidence: 0.8, rms: 0.1, timestamp,
})

/**
 * setup.ts стабит глобальный dispatchEvent, поэтому настоящее событие window не доходит.
 * Ловим обработчики, которые бридж вешает на window, и зовём их как браузер.
 */
const winListeners: Record<string, EventListener[]> = {}

/** Прогнать таймер публикации (PUBLISH_MS = 60) и микротаски. */
async function flush(ms = 100): Promise<void> {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms) })
}

async function sendMic(frame: ReturnType<typeof micFrame>): Promise<void> {
  act(() => { h.subs.mic[0](frame) })
  await flush()
}

beforeEach(async () => {
  h.subs.mic.length = 0
  h.subs.vocal.length = 0
  vi.useFakeTimers()
  useAudioStore.setState({ currentTime: 0, isPlaying: false, playbackRate: 1 })
  useTrackStore.setState({ currentTrack: { id: 'T', index: 0 } as unknown as NonNullable<ReturnType<typeof useTrackStore.getState>['currentTrack']> })
  pitchVizPublish.reset()
  ;(window as unknown as { audioEngine?: { audioContext: { currentTime: number; sampleRate: number } } }).audioEngine = { audioContext: { currentTime: 0, sampleRate: 48000 } }
  ;(window as unknown as { __belive?: { pipeline?: { vocalReferenceTap?: AudioNode } } }).__belive = { pipeline: { vocalReferenceTap: {} as AudioNode } }
  ;(window as unknown as { __pitchOwner?: unknown }).__pitchOwner = undefined
  for (const k of Object.keys(winListeners)) { delete winListeners[k] }
  const origAdd = window.addEventListener.bind(window)
  vi.spyOn(window, 'addEventListener').mockImplementation((type: string, fn: any, opts?: any) => {
    ;(winListeners[type] ??= []).push(fn)
    return origAdd(type, fn, opts)
  })
  await act(async () => {
    render(<PitchVizBridge />)
    await vi.advanceTimersByTimeAsync(100)
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  delete (window as unknown as { __pitchOwner?: unknown }).__pitchOwner
  delete (window as unknown as { audioEngine?: unknown }).audioEngine
  delete (window as unknown as { __belive?: unknown }).__belive
})

describe('PitchVizBridge · C-03a wiring', () => {
  it('publication uses the real track identity', async () => {
    await sendMic(micFrame(0.1))
    const meta = usePitchVizStore.getState().meta
    expect(meta).not.toBeNull()
    expect(meta!.sessionId).toContain('live:T:')
    expect(meta!.stemSha).toBe('live:T')
  })

  it('seek bumps the generation in the published session identity', async () => {
    await sendMic(micFrame(0.1))
    const before = usePitchVizStore.getState().meta!
    const oldSessionId = before.sessionId
    const oldGeneration = before.generation!

    act(() => { useAudioStore.setState({ currentTime: 10 }) })
    await sendMic(micFrame(0.2))

    const after = usePitchVizStore.getState().meta!
    expect(after.sessionId).not.toBe(oldSessionId)
    expect(after.generation).toBeGreaterThan(oldGeneration)
  })

  it('changing the vocal tap clears both tracks atomically', async () => {
    act(() => { h.subs.vocal[0](vocalFrame(0.05)) })
    await sendMic(micFrame(0.1))

    const published = usePitchVizStore.getState()
    expect(published.ref.length).toBeGreaterThan(0)
    expect(published.voice.length).toBeGreaterThan(0)
    const prevGeneration = published.meta!.generation!

    ;(window as unknown as { __belive: { pipeline: { vocalReferenceTap?: AudioNode } } }).__belive.pipeline.vocalReferenceTap = {} as AudioNode
    act(() => {
      winListeners['track-stem-ready']?.forEach((fn) => fn(new Event('track-stem-ready')))
    })

    expect(usePitchVizStore.getState().ref).toEqual([])
    expect(usePitchVizStore.getState().voice).toEqual([])

    await sendMic(micFrame(0.4))
    expect(usePitchVizStore.getState().meta!.generation).toBeGreaterThan(prevGeneration)
  })

  it('bridgePublication filters old generations and requires a track', () => {
    expect(bridgePublication({ trackId: undefined, mountId: 'm', generation: 1, refBuf: [], voiceBuf: [] })).toBeNull()

    const out = bridgePublication({
      trackId: 'T', mountId: 'm', generation: 2,
      refBuf: [{ generation: 1 }, { generation: 2 }] as unknown as Parameters<typeof bridgePublication>[0]['refBuf'],
      voiceBuf: [{ tContent: 1, generation: 1 }, { tContent: 2, generation: 2 }],
    })
    expect(out!.ref).toHaveLength(1)
    expect(out!.voice).toHaveLength(1)
    expect(out!.sessionId).toContain(':m:2')
  })

  it('non-monotonic voice is rejected by the real publish path', async () => {
    await sendMic(micFrame(0.3))
    // Мост не пускает инверсию в буфер (монотонный guard в onMsg): кадр «назад» отбрасывается.
    await sendMic(micFrame(0.1))
    expect(usePitchVizStore.getState().errors).toEqual([])
    expect(usePitchVizStore.getState().voice.length).toBe(1)
    // Сам стор по-прежнему отклоняет немонотонный voice (isMonotonic).
    const errs = pitchVizPublish.publish({
      meta: usePitchVizStore.getState().meta as never,
      ref: [],
      voice: [
        { tContent: 2000, f0Cents: 7000, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 },
        { tContent: 1000, f0Cents: 7000, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 },
      ],
    } as never)
    expect(errs.length).toBeGreaterThan(0)
    expect(usePitchVizStore.getState().errors).toContain('voice не монотонен по tContent')
  })
})
