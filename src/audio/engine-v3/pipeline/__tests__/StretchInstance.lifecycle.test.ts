import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StretchInstance } from '../StretchInstance';

// Mock vendor worklet node: configure/latency/start/schedule/stop/dropBuffers + port
const nodeMock = vi.hoisted(() => ({
  configure: vi.fn(async () => {}),
  latency: vi.fn(async () => 0.06),
  connect: vi.fn(),
  disconnect: vi.fn(),
  start: vi.fn(async () => {}),
  schedule: vi.fn(async () => {}),
  stop: vi.fn(async () => {}),
  dropBuffers: vi.fn(async () => ({ start: 0, end: 0 })),
  addBuffers: vi.fn(async () => 0),
  port: {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  },
  onprocessorerror: null as null | (() => void),
}));

vi.mock('../../vendor/SignalsmithStretch.mjs', () => ({
  default: vi.fn(async () => nodeMock),
}));

function makeCtx(): AudioContext {
  const mkGain = () => ({
    gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });
  return {
    createGain: vi.fn(() => mkGain()),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      playbackRate: { value: 1 },
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
  } as unknown as AudioContext;
}

function makeFakeBuffer(seconds = 10, channels = 2, sampleRate = 48000): AudioBuffer {
  const length = Math.floor(seconds * sampleRate);
  return {
    numberOfChannels: channels,
    length,
    sampleRate,
    duration: seconds,
    copyFromChannel: (target: Float32Array) => target.fill(0),
    getChannelData: () => new Float32Array(length),
  } as unknown as AudioBuffer;
}

describe('StretchInstance · NEW-1 scheduleRate guard + #5 dispose cleanup', () => {
  beforeEach(() => {
    nodeMock.schedule.mockClear();
    nodeMock.start.mockClear();
    nodeMock.port.addEventListener.mockClear();
    nodeMock.port.removeEventListener.mockClear();
    nodeMock.onprocessorerror = null;
  });

  it('scheduleRate on a stopped instance does NOT send schedule(active:true)', async () => {
    const inst = new StretchInstance('vocals', { ctx: makeCtx() });
    await inst.init();
    await inst.chunkedLoad(makeFakeBuffer(10));

    await inst.scheduleRate(0.8, 0);
    expect(nodeMock.schedule).not.toHaveBeenCalled();

    await inst.start(0, 1);
    await inst.scheduleRate(0.85, 0);
    expect(nodeMock.schedule).toHaveBeenCalledWith(expect.objectContaining({ rate: 0.85, active: true }));

    nodeMock.schedule.mockClear();
    inst.stop();
    await inst.scheduleRate(0.9, 0);
    expect(nodeMock.schedule).not.toHaveBeenCalled();
  });

  it('scheduleSeek: на остановленном инстансе worklet не трогаем; в игре шлём только { input } (rate/active наследуются)', async () => {
    const inst = new StretchInstance('vocals', { ctx: makeCtx() });
    await inst.init();
    await inst.chunkedLoad(makeFakeBuffer(10));

    await inst.scheduleSeek(3);
    expect(nodeMock.schedule).not.toHaveBeenCalled();

    await inst.start(0, 1);
    nodeMock.schedule.mockClear();
    await inst.scheduleSeek(3);
    expect(nodeMock.schedule).toHaveBeenCalledTimes(1);
    const arg = (nodeMock.schedule.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(arg).toEqual({ input: 3 });
    // вендор (SignalsmithStretch.mjs schedule) мержит obj поверх latestSegment → rate/active не сбрасываются
    expect(arg).not.toHaveProperty('active');
    expect(arg).not.toHaveProperty('rate');

    inst.stop();
    nodeMock.schedule.mockClear();
    await inst.scheduleSeek(4);
    expect(nodeMock.schedule).not.toHaveBeenCalled();
  });

  it('dispose() removes port message listener and clears onprocessorerror (#5)', async () => {
    const inst = new StretchInstance('vocals', { ctx: makeCtx() });
    await inst.init();
    expect(nodeMock.port.addEventListener).toHaveBeenCalledTimes(1);
    expect(nodeMock.onprocessorerror).not.toBeNull();

    inst.dispose();
    expect(nodeMock.port.removeEventListener).toHaveBeenCalledWith('message', expect.any(Function));
    expect(nodeMock.onprocessorerror).toBeNull();
  });
});
