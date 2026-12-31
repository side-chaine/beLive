import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TransportV3 } from '../core/TransportV3';
import { StemOrchestrator } from '../core/StemOrchestrator';
import { MockAudioContext } from './mockAudioContext';
import type { IPipelineController } from '../pipeline/IPipelineController';

/** 2 c @ 1 kHz: везде 0.5 (громко), нули на 1.05 c (сэмпл 1050) и 1.95 c (сэмпл 1950). */
function makeWaveBuffer(): AudioBuffer {
  const sampleRate = 1000;
  const length = 2000;
  const data = new Float32Array(length).fill(0.5);
  data[1050] = 0;
  data[1950] = 0;
  return {
    duration: 2,
    numberOfChannels: 1,
    sampleRate,
    length,
    getChannelData: () => data,
  } as unknown as AudioBuffer;
}

function makePipeline(canonical: { start: number; end: number } | null) {
  const setLoop = vi.fn();
  const canonicalLoop = vi.fn(() => canonical);
  const controller = {
    init: vi.fn(async () => {}),
    loadStem: vi.fn(async () => {}),
    play: vi.fn(async () => {}),
    pause: vi.fn(async () => {}),
    stop: vi.fn(),
    seek: vi.fn(async () => {}),
    setPlaybackRate: vi.fn(),
    setRate: vi.fn(),
    setLoop,
    clearLoop: vi.fn(),
    canonicalLoop,
    muteStem: vi.fn(),
    soloStem: vi.fn(),
    setStemVolume: vi.fn(),
    setStemMuted: vi.fn(),
    getStemMeterLevel: () => 0,
    getStemAnalyser: () => null,
    assignStem: vi.fn(),
    currentTime: 0,
    duration: 0,
    inputNode: {} as AudioNode,
    outputNode: {} as AudioNode,
    dispose: vi.fn(),
  };
  return { controller: controller as unknown as IPipelineController, setLoop, canonicalLoop };
}

describe('NEW-3 · каноническая петля (zero-crossing) одна для stems, pipeline и clock', () => {
  let ctx: MockAudioContext;

  beforeEach(() => { ctx = new MockAudioContext(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('orchestrator-only: setLoop снапает start/end к zero-crossing, clock и событие получают те же значения', async () => {
    const t = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    t.orchestrator.addStem('instrumental', makeWaveBuffer());
    const stem = t.orchestrator.get('instrumental')!;
    const stemLoop = vi.spyOn(stem, 'setLoop');

    const events: any[] = [];
    const onLoop = (e: Event) => events.push((e as CustomEvent).detail);
    document.addEventListener('loop-set', onLoop);
    try {
      await t.setLoop(1.0, 2.0);
    } finally {
      document.removeEventListener('loop-set', onLoop);
    }

    expect(t.loopStart).toBeCloseTo(1.05, 5);
    expect(t.loopEnd).toBeCloseTo(1.95, 5);
    expect(stemLoop).toHaveBeenCalledWith(1.05, 1.95);
    expect(events[0]).toEqual({ startTime: 1.05, endTime: 1.95 });
  });

  it('pipeline-режим: canonicalLoop из pipeline применяется и к pipeline.setLoop, и к clock', async () => {
    const t = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    const p = makePipeline({ start: 1.07, end: 1.93 });
    t.attachPipeline(p.controller);

    await t.setLoop(1.0, 2.0);

    expect(p.canonicalLoop).toHaveBeenCalledWith(1.0, 2.0);
    expect(p.setLoop).toHaveBeenCalledWith(1.07, 1.93);
    expect(t.loopStart).toBeCloseTo(1.07, 5);
    expect(t.loopEnd).toBeCloseTo(1.93, 5);
  });

  it('нет мастер-буфера и canonical у pipeline null → raw start/end без исключений', async () => {
    const t = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    const p = makePipeline(null);
    t.attachPipeline(p.controller);

    await t.setLoop(10, 20);

    expect(p.setLoop).toHaveBeenCalledWith(10, 20);
    expect(t.loopStart).toBe(10);
    expect(t.loopEnd).toBe(20);
  });

  it('StemOrchestrator.canonicalLoop: без мастера/битый диапазон → null', () => {
    const orch = new StemOrchestrator({
      ctx: ctx as unknown as AudioContext,
      masterClockStemId: 'instrumental',
      onTrackEnded: () => {},
    });
    expect(orch.canonicalLoop(1, 2)).toBeNull();
    orch.addStem('instrumental', makeWaveBuffer());
    expect(orch.canonicalLoop(2, 1)).toBeNull();
    expect(orch.canonicalLoop(Number.NaN, 2)).toBeNull();
    expect(orch.canonicalLoop(1, 1)).toBeNull();
    const c = orch.canonicalLoop(1, 2);
    expect(c).not.toBeNull();
    expect(c!.start).toBeCloseTo(1.05, 5);
    expect(c!.end).toBeCloseTo(1.95, 5);
  });
});


describe('A.E.v.3 · 31.12 · изменение региона лупа во время игры без перезапуска', () => {
  let ctx: MockAudioContext;
  let now: number;

  beforeEach(() => {
    ctx = new MockAudioContext();
    now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('ресайз границ (плейхэд внутри нового региона): НЕ вызывает seek/pauseAll, границы доезжают до pipeline/stems/clock', async () => {
    const t = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    t.orchestrator.addStem('instrumental', makeWaveBuffer());
    const p = makePipeline(null); // canonicalLoop=null → raw границы
    t.attachPipeline(p.controller);

    await t.play();                       // clock.start(0), state=playing
    now = 1200;                           // t ≈ 1.2 c
    const seekSpy = vi.spyOn(p.controller, 'seek');
    const controllerSeek = p.controller.seek as ReturnType<typeof vi.fn>;
    const pauseAll = vi.spyOn(t.orchestrator, 'pauseAll');

    await t.setLoop(1.0, 1.9);            // плейхэд 1.2 внутри [1.0, 1.9)
    await t.setLoop(1.0, 1.95);           // увеличили регион
    await t.setLoop(1.05, 1.9);           // уменьшили регион

    expect(controllerSeek).not.toHaveBeenCalled();
    expect(seekSpy).not.toHaveBeenCalled();
    expect(pauseAll).not.toHaveBeenCalled();
    // zero-crossing каноника мастер-буфера: нули на 1.05 и 1.95
    expect(p.setLoop).toHaveBeenLastCalledWith(1.05, 1.95);
    expect(t.loopStart).toBeCloseTo(1.05, 5);
    expect(t.loopEnd).toBeCloseTo(1.95, 5);
  });

  it('плейхэд вне нового региона (replaceLoop/сдвиг): делает мягкий seek в loopStart', async () => {
    const t = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    t.orchestrator.addStem('instrumental', makeWaveBuffer());
    const p = makePipeline(null);
    t.attachPipeline(p.controller);

    await t.play();                       // t ≈ 0
    const controllerSeek = p.controller.seek as ReturnType<typeof vi.fn>;

    await t.setLoop(1.2, 1.9);            // 0 < 1.2 → вне → seek(1.2)

    expect(controllerSeek).toHaveBeenCalledTimes(1);
    expect(controllerSeek.mock.calls[0][0]).toBeCloseTo(1.2, 5);
  });
});
