import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StemPlayerV3 } from '../StemPlayerV3';

function makeCtx(): any {
  const gains: any[] = [];
  const sources: any[] = [];
  return {
    gains,
    sources,
    currentTime: 0,
    createGain: vi.fn(() => {
      const g = {
        gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gains.push(g);
      return g;
    }),
    createAnalyser: vi.fn(() => ({
      fftSize: 256,
      frequencyBinCount: 128,
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBufferSource: vi.fn(() => {
      const s = {
        buffer: null,
        playbackRate: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
        loop: false, loopStart: 0, loopEnd: 0, onended: null as null | (() => void),
        start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(),
      };
      sources.push(s);
      return s;
    }),
  };
}

describe('StemPlayerV3 · #10 _killAllSources disconnects sourceGain', () => {
  let ctx: any;
  beforeEach(() => { ctx = makeCtx(); });

  it('pause() disconnects current source and its sourceGain', () => {
    const player = new StemPlayerV3({ id: 'drums', ctx });
    player.setBuffer({ duration: 10, length: 480000, sampleRate: 48000, numberOfChannels: 2 } as unknown as AudioBuffer);
    player.startAt(0, 0, 1);
    // sourceGain — последний созданный gain (после _faderGain/_duckGain в конструкторе)
    const sourceGain = ctx.gains[ctx.gains.length - 1];
    const source = ctx.sources[0];

    player.pause();
    expect(source.stop).toHaveBeenCalled();
    expect(source.disconnect).toHaveBeenCalled();
    expect(sourceGain.disconnect).toHaveBeenCalled();
  });

  it('startAtOverlap: cleanup старого source (onended) дисконнектит старый source и его gain (NEW-6)', () => {
    const player = new StemPlayerV3({ id: 'drums', ctx });
    player.setBuffer({ duration: 10, length: 480000, sampleRate: 48000, numberOfChannels: 2 } as unknown as AudioBuffer);
    player.startAt(0, 0, 1);
    const oldSource = ctx.sources[0];
    const oldGain = ctx.gains[ctx.gains.length - 1];

    ctx.currentTime = 0.5;
    player.startAtOverlap(0.5, 2, 1, 20);
    expect(typeof oldSource.onended).toBe('function');

    oldSource.onended();
    expect(oldSource.disconnect).toHaveBeenCalled();
    expect(oldGain.disconnect).toHaveBeenCalled();
  });

  it('dispose() also disconnects sourceGain', () => {
    const player = new StemPlayerV3({ id: 'bass', ctx });
    player.setBuffer({ duration: 10, length: 480000, sampleRate: 48000, numberOfChannels: 2 } as unknown as AudioBuffer);
    player.startAt(0, 0, 1);
    const sourceGain = ctx.gains[ctx.gains.length - 1];
    player.dispose();
    expect(sourceGain.disconnect).toHaveBeenCalled();
  });
});
