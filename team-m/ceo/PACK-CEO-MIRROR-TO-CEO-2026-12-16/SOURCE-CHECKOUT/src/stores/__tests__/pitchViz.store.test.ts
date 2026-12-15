/**
 * T1.4 (007): атомарная публикация ref+voice одним обновлением стора
 * и сохранение sourceInstance (T1.3) в опубликованном voice-кадре.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import type { RefFrame } from '../../sandbox702/pitch/pitchviz';
import { buildClockMap } from '../../sandbox702/pitch/pitchviz';
import type { VoiceFrame } from '../../components/pitchviz/contract';
import type { PublishMeta } from '../pitchViz.store';
import { filterByGeneration, isMonotonic, pitchVizPublish, sessionIdentity, usePitchVizStore } from '../pitchViz.store';

const mkRef = (over: Partial<RefFrame> = {}): RefFrame => ({
  tContent: 0, f0Cents: 5700, source: 'ref', unconfirmed: false, conf: 1, voiced: true,
  depth: 0.02, rms: 0.1, octUp: false, kStar: 0, vetoReason: null, creak: false, residue: false,
  ...over,
});

const mkVoice = (over: Partial<VoiceFrame> = {}): VoiceFrame => ({
  tContent: 0, f0Cents: 5600, conf: 0.9, octUp: false, kStar: 0, vetoReason: null, rms: 0.1,
  ...over,
});

/** Минимальная meta, проходящая validatePublish (maskId + clockMap + ref не пуст). */
const mkMeta = (): PublishMeta => ({
  contract: 'v1', stemSha: 'stem', analyzerSha: 'an', sr: 1000, hopSamples: 1000,
  frameSamples: 1000, confFloor: 0.12, unitsSha: null, seamClock: 'tContent', lagFrames: 0,
  draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
  maskId: 'M2', clockMap: buildClockMap({ sr: 1000, tContent0: 0 }),
});

describe('pitchViz.store · T1.4 атомарная публикация', () => {
  beforeEach(() => { pitchVizPublish.reset(); });

  it('publish() writes ref and voice in one update', () => {
    let calls = 0;
    const unsub = usePitchVizStore.subscribe(() => { calls += 1; });
    const errs = pitchVizPublish.publish({
      meta: mkMeta(),
      ref: [mkRef({ tContent: 0 }), mkRef({ tContent: 1000 })],
      voice: [mkVoice({ tContent: 0 })],
    });
    unsub();
    expect(errs).toEqual([]);
    expect(calls).toBe(1);
    const s = usePitchVizStore.getState();
    expect(s.ref.length).toBe(2);
    expect(s.voice.length).toBe(1);
  });

  it('publishVoice([]) clears previously published voice', () => {
    pitchVizPublish.publishVoice([mkVoice({ tContent: 5 })]);
    expect(usePitchVizStore.getState().voice.length).toBe(1);
    pitchVizPublish.publishVoice([]);
    expect(usePitchVizStore.getState().voice).toEqual([]);
  });

  it('sourceInstance survives publication', () => {
    const errs = pitchVizPublish.publish({
      meta: mkMeta(),
      ref: [mkRef({ tContent: 0 })],
      voice: [mkVoice({ tContent: 0, sourceInstance: 7 })],
    });
    expect(errs).toEqual([]);
    expect(usePitchVizStore.getState().voice[0].sourceInstance).toBe(7);
  });

  it('voice-only publication is accepted', () => {
    const errs = pitchVizPublish.publish({ meta: mkMeta(), ref: [], voice: [mkVoice()] });
    expect(errs).toEqual([]);
    expect(usePitchVizStore.getState().ref).toHaveLength(0);
    expect(usePitchVizStore.getState().voice).toHaveLength(1);
  });

  it('empty publication of both tracks is an explicit clear', () => {
    pitchVizPublish.publish({ meta: mkMeta(), ref: [mkRef()], voice: [mkVoice()] });
    const errs = pitchVizPublish.publish({ meta: mkMeta(), ref: [], voice: [] });
    expect(errs).toEqual([]);
    expect(usePitchVizStore.getState().ref).toHaveLength(0);
    expect(usePitchVizStore.getState().voice).toHaveLength(0);
  });

  it('sessionIdentity requires a real trackId', () => {
    expect(sessionIdentity({ trackId: undefined, mountId: 'm', generation: 1 })).toBeNull()
    expect(sessionIdentity({ trackId: '', mountId: 'm', generation: 1 })).toBeNull()
    const a = sessionIdentity({ trackId: 'T', mountId: 'm1', generation: 1 })!
    const b = sessionIdentity({ trackId: 'T', mountId: 'm1', generation: 2 })!
    const c = sessionIdentity({ trackId: 'T', mountId: 'm2', generation: 1 })!
    expect(a.sessionId).not.toBe(b.sessionId)
    expect(a.sessionId).not.toBe(c.sessionId)
    expect(a.stemSha).toBe('live:T')
  })

  it('filterByGeneration drops older generations', () => {
    const frames = [{ tContent: 1, generation: 1 }, { tContent: 2, generation: 2 }, { tContent: 3 }]
    expect(filterByGeneration(frames, 2).map((f) => f.tContent)).toEqual([2, 3])
  })

  it('monotonicity is checked separately for ref and voice', () => {
    expect(isMonotonic([{ tContent: 1 }, { tContent: 2 }])).toBe(true)
    expect(isMonotonic([{ tContent: 2 }, { tContent: 1 }])).toBe(false)
    expect(isMonotonic([])).toBe(true)
  })

  it('publish rejects a non-monotonic voice', () => {
    const errs = pitchVizPublish.publish({
      meta: mkMeta(), ref: [mkRef({ tContent: 1 })],
      voice: [mkVoice({ tContent: 2 }), mkVoice({ tContent: 1 })],
    })
    expect(errs).toEqual(['voice не монотонен по tContent'])
  })

  it('clearTracks clears ref and voice in one update', () => {
    pitchVizPublish.publish({ meta: mkMeta(), ref: [mkRef({ tContent: 1 })], voice: [mkVoice({ tContent: 1 })] })
    let calls = 0
    const unsub = usePitchVizStore.subscribe(() => { calls += 1 })
    pitchVizPublish.clearTracks()
    unsub()
    expect(calls).toBe(1)
    expect(usePitchVizStore.getState().ref).toEqual([])
    expect(usePitchVizStore.getState().voice).toEqual([])
  })
});
