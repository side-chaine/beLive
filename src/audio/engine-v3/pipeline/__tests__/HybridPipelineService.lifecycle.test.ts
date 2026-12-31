import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../StretchInstance', () => {
  const makeGain = () => ({
    gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });
  return {
    StretchInstance: class {
      isActive = true
      hasFallback = false
      stemId: string | null = null
      start = vi.fn(async function (this: any) { this._started = true })
      seek = vi.fn(async () => {})
      stop = vi.fn()
      init = vi.fn(async () => {})
      scheduleRate = vi.fn(async () => {})
      scheduleLoop = vi.fn(async () => {})
      scheduleLoopNone = vi.fn(async () => {})
      loadBuffer = vi.fn(async () => {})
      chunkedLoad = vi.fn(async () => {})
      clearBuffers = vi.fn(async () => {})
      dispose = vi.fn()
      outputNode = makeGain()
    },
  };
});

const BUF = { duration: 120, length: 48000 * 120, sampleRate: 48000, numberOfChannels: 2 } as unknown as AudioBuffer;
function makeCtx(): any {
  return {
    state: 'running',
    currentTime: 0,
    sampleRate: 48000,
    destination: { connect: vi.fn() },
    createGain: vi.fn(() => ({
      gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createAnalyser: vi.fn(() => ({
      gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
      fftSize: 256,
      frequencyBinCount: 128,
      getFloatTimeDomainData: vi.fn(),
      getByteFrequencyData: vi.fn(),
    })),
    createDelay: vi.fn(() => ({ delayTime: { value: 0, setValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      playbackRate: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
      loop: false, loopStart: 0, loopEnd: 0, onended: null,
      start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(),
    })),
    decodeAudioData: vi.fn().mockResolvedValue(BUF),
    resume: vi.fn().mockResolvedValue(undefined),
  };
}


describe('HybridPipelineService · lifecycle fixes (A3-002/003/004, NEW-1/2, #4)', () => {
  let pipeline: any;
  let ctx: any;

  beforeEach(async () => {
    if (typeof window !== 'undefined') {(window as unknown as Record<string, any>).__belive = {};}
    ctx = makeCtx();
    const { HybridPipelineService } = await import('../HybridPipelineService');
    pipeline = new HybridPipelineService(ctx);
    await pipeline.init();
  });

  afterEach(() => { vi.restoreAllMocks(); });

  it('A3-002: stop() during in-flight play() cancels it — _isPlaying stays false', async () => {
    await pipeline.loadStem('drums', BUF);
    const inst = pipeline._stretchPool.get('drums');
    let resolveStart!: () => void;
    inst.start = vi.fn(() => new Promise<void>((r) => { resolveStart = r; }));

    const p = pipeline.play(0, 1);
    await Promise.resolve();
    pipeline.stop();
    resolveStart();
    await p;

    expect(pipeline._isPlaying).toBe(false);
    expect(inst.stop).toHaveBeenCalled();
  });

  it('A3-003: reset() reconnects chainA to _busAGain (not directly to _outputGain)', async () => {
    await pipeline.loadStem('drums', BUF);
    await pipeline.reset();
    const chainA = pipeline._chainA;
    const busA = pipeline._busAGain;
    const out = pipeline._outputGain;
    expect(chainA.outputNode.connect).toHaveBeenCalledWith(busA);
    expect(chainA.outputNode.connect).not.toHaveBeenCalledWith(out);
  });

  it('A3-004 + NEW-1: setPlaybackRate while paused does not touch worklet; while playing rebases currentTime', async () => {
    await pipeline.loadStem('drums', BUF);
    const pool = pipeline._stretchPool;
    const spy = vi.spyOn(pool, 'scheduleRateAll');

    pipeline.setPlaybackRate(0.8);
    expect(spy).not.toHaveBeenCalled();
    expect(pipeline.getBackendState().rate).toBeCloseTo(0.8, 6);

    ctx.currentTime = 5;
    await pipeline.play(0, 1);
    ctx.currentTime = 8;
    expect(pipeline.currentTime).toBeCloseTo(3, 5);

    pipeline.setPlaybackRate(0.9);
    expect(spy).toHaveBeenCalledWith(0.9, 0);
    expect(pipeline.currentTime).toBeCloseTo(3, 5); // без rebase было бы 2.7

    ctx.currentTime = 9;
    expect(pipeline.currentTime).toBeCloseTo(3.9, 5);
  });

  it('NEW-2: short stem is skipped on play()/seek() past its own duration', async () => {
    const shortBuf = { ...BUF, duration: 5 } as unknown as AudioBuffer;
    await pipeline.loadStem('drums', shortBuf);
    await pipeline.loadStem('bass', BUF);
    const drums = pipeline._stretchPool.get('drums');
    const bass = pipeline._stretchPool.get('bass');

    await pipeline.play(10, 1);
    expect(drums.start).not.toHaveBeenCalled();
    expect(bass.start).toHaveBeenCalled();

    drums.start.mockClear();
    drums.seek.mockClear();
    await pipeline.seek(12, 1);
    expect(drums.seek).not.toHaveBeenCalled();
    expect(bass.seek).toHaveBeenCalled();
  });

  it('NEW-3: canonicalLoop снапает к zero-crossing мастер-буфера; setLoop отдаёт канонику в пул', async () => {
    const sr = 1000;
    const data = new Float32Array(sr * 2).fill(0.5);
    data[1050] = 0;
    data[1950] = 0;
    const waveBuf = { ...BUF, duration: 2, sampleRate: sr, numberOfChannels: 1, getChannelData: () => data } as unknown as AudioBuffer;
    await pipeline.loadStem('instrumental', waveBuf);

    const c = pipeline.canonicalLoop(1.0, 2.0);
    expect(c).not.toBeNull();
    expect(c.start).toBeCloseTo(1.05, 5);
    expect(c.end).toBeCloseTo(1.95, 5);

    const spy = vi.spyOn(pipeline._stretchPool, 'scheduleLoopAll');
    pipeline.setLoop(c.start, c.end);
    expect(spy).toHaveBeenCalledWith(c.start, c.end);
  });

  it('NEW-3: canonicalLoop → null без мастер-буфера и на битом диапазоне', async () => {
    await pipeline.loadStem('drums', BUF); // BUF без getChannelData
    expect(pipeline.canonicalLoop(1, 2)).toBeNull();
    expect(pipeline.canonicalLoop(2, 2)).toBeNull();
  });

  it('P-6: play() не переподключает stretch gains при чистом графе; после смены V-Mix цели — переподключает', async () => {
    await pipeline.loadStem('drums', BUF);
    const g = pipeline._stretchGains.get('drums');
    g.disconnect.mockClear();

    await pipeline.play(0, 1);
    expect(g.disconnect).not.toHaveBeenCalled();

    await pipeline.pause();
    await pipeline.play(0, 1);
    expect(g.disconnect).not.toHaveBeenCalled();

    pipeline.setVMixCenterTarget({ connect: vi.fn(), disconnect: vi.fn() });
    await pipeline.pause();
    await pipeline.play(0, 1);
    expect(g.disconnect).toHaveBeenCalledTimes(1);
  });

  it('#4: eviction removes evicted stem gain/meter/chain wiring', async () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      await pipeline.loadStem(id, BUF);
    }
    expect(pipeline._stretchGains.has('a')).toBe(true);
    expect(pipeline._chainA.stems.has('a')).toBe(true);

    await pipeline.loadStem('vocals', BUF);

    expect(pipeline._stretchPool.assignedStems).toContain('vocals');
    expect(pipeline._stretchGains.has('a')).toBe(false);
    expect(pipeline._stretchMeters.has('a')).toBe(false);
    expect(pipeline._chainA.stems.has('a')).toBe(false);
    expect(pipeline.liveStems).not.toContain('a');
    expect(pipeline._stretchGains.has('vocals')).toBe(true);
  });
});
