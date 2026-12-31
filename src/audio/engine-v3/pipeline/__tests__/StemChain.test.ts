import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StemChain } from '../StemChain';
import { StemPlayerV3 } from '../../stems/StemPlayerV3';

function makeCtx(): AudioContext {
  return {
    createGain: vi.fn(() => ({
      gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createAnalyser: vi.fn(() => ({
      fftSize: 256,
      frequencyBinCount: 128,
      connect: vi.fn(),
      disconnect: vi.fn(),
      getFloatTimeDomainData: vi.fn(),
    })),
    createDelay: vi.fn(() => ({ delayTime: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      playbackRate: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
      loop: false, loopStart: 0, loopEnd: 0, onended: null,
      start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(),
    })),
  } as unknown as AudioContext;
}

describe('StemChain · #6 addStem replaces old stem with dispose', () => {
  let ctx: AudioContext;
  beforeEach(() => { ctx = makeCtx(); });

  it('second addStem with same id disconnects + disposes previous stem', () => {
    const chain = new StemChain(ctx, 'A');
    const a = new StemPlayerV3({ id: 'drums', ctx });
    const b = new StemPlayerV3({ id: 'drums', ctx });
    const disposeSpy = vi.spyOn(a, 'dispose');
    const disconnectSpy = vi.spyOn(a.outputNode, 'disconnect');

    chain.addStem(a);
    chain.addStem(b);

    expect(chain.stems.get('drums')).toBe(b);
    expect(disconnectSpy).toHaveBeenCalled();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it('removeStem disconnects and deletes', () => {
    const chain = new StemChain(ctx, 'A');
    const a = new StemPlayerV3({ id: 'bass', ctx });
    chain.addStem(a);
    const disconnectSpy = vi.spyOn(a.outputNode, 'disconnect');
    chain.removeStem('bass');
    expect(disconnectSpy).toHaveBeenCalled();
    expect(chain.stems.has('bass')).toBe(false);
  });
});
