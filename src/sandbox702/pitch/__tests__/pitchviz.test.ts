import { describe, expect, it, beforeEach } from 'vitest';
import type { RefFrame } from '../pitchviz';
import {
  DEFAULT_CONF_CUT, MASK_DEFS, SEAM_REASONS, buildClockMap, buildSeams, maskStats,
  buildLiveClockMap, ctxTimeToTransportSec, isLiveFrameFresh, stableSha,
  tContentToTransportSec, transportSecToTContent, transportSecToCtxTime, unitsToTransport, validatePublish,
} from '../pitchviz';
import { pitchVizPublish, usePitchVizStore } from '../../../stores/pitchViz.store';
import { bridgeStatus } from '../pitchviz';

const mkFrame = (over: Partial<RefFrame> = {}): RefFrame => ({
  tContent: 0, f0Cents: 5700, source: 'ref', unconfirmed: false, conf: 1, voiced: true,
  depth: 0.02, rms: 0.1, octUp: false, kStar: 0, vetoReason: null, creak: false, residue: false,
  ...over,
});

describe('clockMap · мост клоков', () => {
  it('C-1: прямая и обратная формулы взаимно обратны', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 20480, offsetSec: 12.5 });
    for (const t of [20480, 44096, 1234567]) {
      const sec = tContentToTransportSec(t, cm);
      expect(transportSecToTContent(sec, cm)).toBe(t);
    }
  });

  it('C-2: формулы едут текстом в meta (не «пример», а правило)', () => {
    const cm = buildClockMap({ sr: 48000, tContent0: 1024 });
    expect(cm.fwd).toContain('transportSec = (tContent - tContent0) / sr + offsetSec');
    expect(cm.inv).toContain('tContent = round((transportSec - offsetSec) * sr) + tContent0');
    expect(cm.sr).toBe(48000);
  });
});

describe('maskId · три определения отказа', () => {
  it('M-1: M1 считает по depth/остатку, M2 добавляет conf, знаменатель — озвученные', () => {
    const frames: RefFrame[] = [
      mkFrame({ tContent: 0 }),                                        // чистый
      mkFrame({ tContent: 1024, depth: 0.7 }),                          // M1
      mkFrame({ tContent: 2048, conf: 0.3 }),                           // только M2
      mkFrame({ tContent: 3072, residue: true }),                       // M1
      mkFrame({ tContent: 4096, source: 'none', f0Cents: null, conf: 0 }), // отказ всегда
      mkFrame({ tContent: 5120, source: 'blind', f0Cents: 5600 }),      // озвучен
    ];
    const m1 = maskStats(frames, 'M1');
    const m2 = maskStats(frames, 'M2');
    expect(m1.denom).toBe(6);
    expect(m1.refused).toBe(3);
    expect(m2.refused).toBe(4);
    expect(m2.refusalRate).toBeCloseTo(4 / 6, 6);
    expect(MASK_DEFS.M2).toContain('conf');
  });

  it('M-2: пустой знаменатель ⇒ refusalRate = null, а не 0 %', () => {
    const r = maskStats([], 'M2');
    expect(r.denom).toBe(0);
    expect(r.refusalRate).toBeNull();
  });
});

describe('buildSeams · шов с причиной, а не дырка', () => {
  it('S-1: различает no-ref / scream / creak и не сливает их в один', () => {
    const frames: RefFrame[] = [
      mkFrame({ tContent: 0 }),
      mkFrame({ tContent: 1024, source: 'none', f0Cents: null, conf: 0.0, vetoReason: 'scream' }),
      mkFrame({ tContent: 2048, source: 'none', f0Cents: null, conf: 0.9, vetoReason: 'residue' }),
      mkFrame({ tContent: 3072, creak: true, vetoReason: 'mix' }),
      mkFrame({ tContent: 4096 }),
    ];
    const seams = buildSeams(frames, { sr: 44100, minGapSamples: 0 });
    const reasons = seams.map((s) => s.reason);
    expect(reasons).toEqual(['scream', 'residue', 'mix']);
    for (const s of seams) {expect(SEAM_REASONS).toContain(s.reason);}
  });

  it('S-2: микрошвы одной причины склеиваются по minGapSamples', () => {
    const frames: RefFrame[] = [
      mkFrame({ tContent: 0 }),
      mkFrame({ tContent: 1024, source: 'none', f0Cents: null, conf: 0.5, vetoReason: 'residue' }),
      mkFrame({ tContent: 2048 }),
      mkFrame({ tContent: 3072, source: 'none', f0Cents: null, conf: 0.5, vetoReason: 'residue' }),
      mkFrame({ tContent: 8192 }),
    ];
    const merged = buildSeams(frames, { sr: 44100, minGapSamples: 2048 });
    const split = buildSeams(frames, { sr: 44100, minGapSamples: 0 });
    expect(merged.length).toBeLessThan(split.length);
    expect(merged[0].reason).toBe('residue');
  });
});

describe('units · границы в транспорте', () => {
  it('U-1: индексы кадров переводятся в секунды транспорта по clockMap', () => {
    const frames = [0, 1024, 2048, 3072].map((t) => mkFrame({ tContent: t }));
    const cm = buildClockMap({ sr: 1024, tContent0: 0, offsetSec: 10 });
    const units = unitsToTransport(
      { blocks: [[0, 3]], lines: [[0, 1]], phrases: [[1, 2]], words: [[2, 2]] },
      frames, cm, 1024,
    );
    expect(units.blocks[0]).toEqual([10, 13]);
    expect(units.words[0]).toEqual([12, 12]);
  });
});

describe('publish · валидация и стор', () => {
  beforeEach(() => {pitchVizPublish.reset();});

  it('P-1: без maskId/clockMap публикация отклоняется с внятной ошибкой', () => {
    const ok = {
      meta: { contract: 'v1' as const, stemSha: 's', analyzerSha: 'a', sr: 44100, hopSamples: 1024, frameSamples: 2048, confFloor: 0.12, unitsSha: null, seamClock: 'tContent' as const, lagFrames: 3, draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 } },
      ref: [mkFrame()],
    };
    const errs = validatePublish(ok as never);
    expect(errs.join(' ')).toContain('maskId');
    expect(errs.join(' ')).toContain('clockMap');
  });

  it('P-2: полный payload принимается, стор отдаёт данные, контракт v1', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 0 });
    const errs = pitchVizPublish.publish({
      meta: {
        contract: 'v1' as const, stemSha: 'stem1', analyzerSha: 'an1', sr: 44100, hopSamples: 1024, frameSamples: 2048,
        confFloor: 0.12, unitsSha: 'an1', seamClock: 'tContent' as const, lagFrames: 3,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
        maskId: 'M2', maskDefs: MASK_DEFS, clockMap: cm, unitsClock: 'transport', refusalRate: 0.2,
      },
      ref: [mkFrame({ tContent: 0 }), mkFrame({ tContent: 1024 })],
      seams: [{ t0: 0, t1: 1024, reason: 'residue' }],
    });
    expect(errs).toEqual([]);
    const s = usePitchVizStore.getState();
    expect(s.contract).toBe('v1');
    expect(s.ref.length).toBe(2);
    expect(s.meta?.maskId).toBe('M2');
  });

  it('R-1: publishBridgeState пишет только состояние, без данных', () => {
    pitchVizPublish.publishBridgeState({
      status: 'mic-only', message: 'микрофон подключён', generation: 7, at: 1234,
    });
    const s = usePitchVizStore.getState();
    expect(s.bridge?.status).toBe('mic-only');
    expect(s.bridge?.message).toBe('микрофон подключён');
    expect(s.contract).toBe('none');
    expect(s.meta).toBeNull();
    expect(s.ref).toEqual([]);
  });

  it('R-2: publishRef([]) с плохой meta не затирает bridge state (F5)', () => {
    pitchVizPublish.publishBridgeState({ status: 'running', message: 'эталон подключён', generation: 8, at: 1 });
    const errs = pitchVizPublish.publishRef([], {} as never);
    expect(errs.length).toBeGreaterThan(0);
    expect(usePitchVizStore.getState().bridge?.status).toBe('running');
  });

  it('R-2b: publishRef([]) с ВАЛИДНОЙ meta очищает ref и не убивает bridge state', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 0 });
    const meta = {
      contract: 'v1' as const, stemSha: 's', analyzerSha: 'a', sr: 44100,
      hopSamples: 1024, frameSamples: 2048, confFloor: 0.12, maskId: 'M2' as const, clockMap: cm,
      unitsSha: null, seamClock: 'tContent' as const, lagFrames: 0,
      draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
    };
    pitchVizPublish.publishBridgeState({ status: 'mic-only', message: 'микрофон подключён', generation: 9, at: 2 });
    const errs = pitchVizPublish.publishRef([], meta);
    expect(errs).toEqual([]);
    expect(usePitchVizStore.getState().ref).toEqual([]);
    expect(usePitchVizStore.getState().bridge?.status).toBe('mic-only');
  });

  it('R-4: пауза доходит до UI status=paused и не затирает данные', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 0 });
    expect(pitchVizPublish.publish({
      meta: {
        contract: 'v1' as const, stemSha: 's', analyzerSha: 'a', sr: 44100, hopSamples: 1024,
        frameSamples: 2048, confFloor: 0.12, maskId: 'M2', clockMap: cm,
        unitsSha: null, seamClock: 'tContent' as const, lagFrames: 0,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
      },
      ref: [mkFrame({ tContent: 0 })],
    })).toEqual([]);
    const before = usePitchVizStore.getState();
    expect(bridgeStatus('paused')).toBe('paused');
    pitchVizPublish.publishBridgeState({ status: bridgeStatus('paused'), message: 'пауза', generation: 10, at: 3 });
    const after = usePitchVizStore.getState();
    expect(after.bridge?.status).toBe('paused');
    expect(after.ref).toBe(before.ref);
    expect(after.meta).toBe(before.meta);
  });

  it('R-3: данные без валидной meta не трогают полотно', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 0 });
    const ok = pitchVizPublish.publish({
      meta: {
        contract: 'v1' as const, stemSha: 'stem', analyzerSha: 'an', sr: 44100, hopSamples: 1024, frameSamples: 2048,
        confFloor: 0.12, unitsSha: null, seamClock: 'tContent' as const, lagFrames: 3,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
        maskId: 'M2', clockMap: cm,
      },
      ref: [mkFrame({ tContent: 0 })],
    });
    expect(ok).toEqual([]);
    const before = usePitchVizStore.getState();
    const errs = pitchVizPublish.publishRef([mkFrame({ tContent: 1 })], {} as never);
    expect(errs.length).toBeGreaterThan(0);
    const after = usePitchVizStore.getState();
    expect(after.ref).toBe(before.ref);
    expect(after.meta).toBe(before.meta);
  });

  it('P-3: посторонняя причина шва отбрасывает payload', () => {
    const cm = buildClockMap({ sr: 44100, tContent0: 0 });
    const errs = pitchVizPublish.publish({
      meta: {
        contract: 'v1' as const, stemSha: 's', analyzerSha: 'a', sr: 44100, hopSamples: 1024, frameSamples: 2048,
        confFloor: 0.12, unitsSha: null, seamClock: 'tContent' as const, lagFrames: 0,
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 }, maskId: 'M2', clockMap: cm,
      },
      ref: [mkFrame()],
      seams: [{ t0: 0, t1: 100, reason: 'magic' }],
    });
    expect(errs.join(' ')).toContain('вне списка');
    expect(usePitchVizStore.getState().contract).toBe('none');
  });
});

describe('stableSha', () => {
  it('X-1: детерминированный и чувствительный к содержимому', () => {
    expect(stableSha('abc')).toBe(stableSha('abc'));
    expect(stableSha('abc')).not.toBe(stableSha('abd'));
    expect(stableSha('')).toMatch(/^[0-9a-f]{8}$/);
  });
  it('X-2: порог conf по умолчанию совпадает с движком', () => {
    expect(DEFAULT_CONF_CUT).toBe(0.45);
  });
});

describe('liveClockMap · живой поток (вопрос 007)', () => {
  it('L-1: ctx-время → транспорт через якорь, с задержкой', () => {
    const m = buildLiveClockMap({ ctxAnchor: 45.0, transportAnchor: 0, latencySec: 0.116, measured: true, generation: 3 });
    // ctx 45.0 в момент play ⇒ транспорт 0; кадр с ctx 46.0 − 0.116 = 0.884 с транспорта
    expect(ctxTimeToTransportSec(46.0, m)).toBeCloseTo(0.884, 6);
    expect(transportSecToCtxTime(0.884, m)).toBeCloseTo(46.0, 6);
  });

  it('L-2: после seek якорь новый, старые кадры не годятся', () => {
    const m1 = buildLiveClockMap({ ctxAnchor: 45, transportAnchor: 0, generation: 1 });
    const m2 = buildLiveClockMap({ ctxAnchor: 60, transportAnchor: 24.88, generation: 2 });
    expect(isLiveFrameFresh(1, m2)).toBe(false);
    expect(isLiveFrameFresh(2, m2)).toBe(true);
    expect(ctxTimeToTransportSec(61, m2)).toBeCloseTo(25.88, 6);
    expect(m1.generation).toBe(1);
  });

  it('L-3: задержка «не измерена» помечена флагом, а не выдаётся за ноль', () => {
    const m = buildLiveClockMap({ ctxAnchor: 10, transportAnchor: 5, generation: 0 });
    expect(m.measured).toBe(false);
    expect(m.latencySec).toBe(0);
    expect(m.fwd).toContain('latencySec');
  });
});
