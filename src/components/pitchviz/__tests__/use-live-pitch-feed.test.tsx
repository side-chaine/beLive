// C-02: Voice-only Feed и независимость дорожек.
// Тест проверяет РЕАЛЬНЫЙ useLivePitchFeed (интеграция со стором), а не копию логики.
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLivePitchFeed } from '../useLivePitchFeed'
import { pitchVizPublish } from '../../../stores/pitchViz.store'
import { presentationFromData } from '../../RehearsalRail'
import { buildClockMap } from '../../../sandbox702/pitch/pitchviz'
import type { Frame, VoiceFrame } from '../contract'

const refFrame = (t: number): Frame => ({ tContent: t, f0Cents: 6000, source: 'ref', unconfirmed: false, conf: 0.9, depth: null, rms: 0.2, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false })
const voiceFrame = (t: number): VoiceFrame => ({ tContent: t, f0Cents: 6100, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 })
const meta = () => ({ contract: 'v1' as const, stemSha: 's', analyzerSha: 'a', sr: 1000, hopSamples: 1000, frameSamples: 1000, confFloor: 0.12, unitsSha: null, seamClock: 'tContent' as const, lagFrames: 0, draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 }, maskId: 'M2' as const, clockMap: buildClockMap({ sr: 1000, tContent0: 0 }), writer: 'bridge' as const })
const publish = (ref: Frame[], voice: VoiceFrame[]) => pitchVizPublish.publish({ meta: meta() as never, ref, voice })

beforeEach(() => {
  pitchVizPublish.reset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useLivePitchFeed · C-02', () => {
  it('reference-only: ref сохраняется, voice пуст', () => {
    publish([refFrame(0), refFrame(1000)], [])
    const { result } = renderHook(() => useLivePitchFeed())
    act(() => {})
    expect(result.current?.ref.length).toBeGreaterThan(0)
    expect(result.current?.voice.length).toBe(0)
  })

  it('voice-only: voice сохраняется, ref пуст, presentationMode voice-only', () => {
    publish([], [voiceFrame(0), voiceFrame(1000)])
    const { result } = renderHook(() => useLivePitchFeed())
    act(() => {})
    expect(result.current?.voice.length).toBeGreaterThan(0)
    expect(result.current?.ref.length).toBe(0)
    expect(presentationFromData({ live: result.current!, f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL' })).toBe('voice-only')
  })

  it('both tracks are passed to the model', () => {
    publish([refFrame(0)], [voiceFrame(0)])
    const { result } = renderHook(() => useLivePitchFeed())
    act(() => {})
    expect(result.current?.ref.length).toBe(1)
    expect(result.current?.voice.length).toBe(1)
  })

  it('empty: both empty without a false fallback', () => {
    publish([], [])
    const { result } = renderHook(() => useLivePitchFeed())
    act(() => {})
    expect(result.current?.ref).toEqual([])
    expect(result.current?.voice).toEqual([])
  })

  it('повторная публикация того же содержимого с новым publishedAt НЕ пересоздаёт data; смена кадров — пересоздаёт', () => {
    let now = 1000
    vi.spyOn(Date, 'now').mockImplementation(() => { now += 60; return now })
    publish([refFrame(0), refFrame(1000)], [voiceFrame(0)])
    const { result } = renderHook(() => useLivePitchFeed())
    act(() => {})
    const first = result.current
    expect(first).not.toBeNull()

    // Тот же контент в новых массивах + новый publishedAt (как 60-мс цикл моста на паузе)
    act(() => { publish([refFrame(0), refFrame(1000)], [voiceFrame(0)]) })
    expect(result.current).toBe(first)

    // Изменение реального кадра обязано дать новый data
    const changed = refFrame(1000)
    act(() => { publish([refFrame(0), { ...changed, f0Cents: 6500 }], [voiceFrame(0)]) })
    expect(result.current).not.toBe(first)
  })
})
