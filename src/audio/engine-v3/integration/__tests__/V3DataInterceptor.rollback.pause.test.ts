import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { V3DataInterceptor, type TrackRecord } from '../V3DataInterceptor';

const fakeBuffer = { duration: 100, numberOfChannels: 2, sampleRate: 44100 } as unknown as AudioBuffer;

function makeRecord(): TrackRecord {
  return {
    instrumentalData: new ArrayBuffer(10),
    instrumentalType: 'audio/mpeg',
    vocalsData: new ArrayBuffer(20),
    vocalsType: 'audio/mpeg',
  };
}

describe('V3DataInterceptor · rollback timeout (C-0002 / P3 timer / pause-??-stop)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    (window as unknown as { __setV3Active: unknown }).__setV3Active = vi.fn();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (window as unknown as { __setV3Active?: unknown }).__setV3Active;
  });

  it('hanging play() → timeout rollback pauses (cancels play) and stops when not paused/idle', async () => {
    const transport: any = {
      stop: vi.fn(),
      play: vi.fn(() => new Promise<void>(() => {})), // никогда не резолвится
      pause: vi.fn(async () => {}),
      state: 'ready',
      duration: 100,
      dispatchEvent: vi.fn(),
    };
    const pipeline: any = {
      liveStems: ['vocals'],
      reset: vi.fn(async () => {}),
      loadStem: vi.fn(async (id: string) => { pipeline.liveStems.push(id); }),
      stop: vi.fn(),
    };
    const orchestrator: any = { disposeAll: vi.fn(), addStem: vi.fn() };
    const ctx: any = { decodeAudioData: vi.fn(async () => fakeBuffer) };
    const interceptor = new V3DataInterceptor(ctx, orchestrator, transport);
    interceptor.attachPipeline(pipeline);

    const p = interceptor.loadTrack(makeRecord());
    // ждём decode+reset+loadStem и вход в play-таймаут
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(5000);
    await p;

    expect(transport.pause).toHaveBeenCalled();
    expect(transport.stop).toHaveBeenCalled(); // state 'ready' → stop добивает
    expect(pipeline.stop).toHaveBeenCalled();
    const dispatch = window.dispatchEvent as unknown as ReturnType<typeof vi.fn>;
    const failed = dispatch.mock.calls.find((c: any[]) => (c[0] as CustomEvent)?.type === 'belive:v3-activation-failed');
    expect(failed).toBeDefined();
    // таймер не остаётся висеть
    expect(vi.getTimerCount()).toBe(0);
  });

  it('successful play clears PLAY_TIMEOUT timer', async () => {
    const transport: any = {
      stop: vi.fn(),
      play: vi.fn(async () => {}),
      pause: vi.fn(async () => {}),
      state: 'playing',
      duration: 100,
      dispatchEvent: vi.fn(),
    };
    const pipeline: any = {
      liveStems: [] as string[],
      reset: vi.fn(async () => { pipeline.liveStems.length = 0; }),
      loadStem: vi.fn(async (id: string) => { pipeline.liveStems.push(id); }),
      stop: vi.fn(),
    };
    const orchestrator: any = { disposeAll: vi.fn(), addStem: vi.fn() };
    const ctx: any = { decodeAudioData: vi.fn(async () => fakeBuffer) };
    const interceptor = new V3DataInterceptor(ctx, orchestrator, transport);
    interceptor.attachPipeline(pipeline);

    const p = interceptor.loadTrack(makeRecord());
    await vi.advanceTimersByTimeAsync(0);
    await p;

    expect(transport.state).toBe('playing');
    expect(vi.getTimerCount()).toBe(0);
  });
});
