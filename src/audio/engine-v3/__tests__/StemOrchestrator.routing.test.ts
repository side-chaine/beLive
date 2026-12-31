import { describe, it, expect } from 'vitest';
import { vi } from 'vitest';
import { StemOrchestrator } from '../core/StemOrchestrator';

function makeCtx(): any {
  const gains: any[] = [];
  return {
    gains,
    createGain: vi.fn(() => {
      const g = {
        gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gains.push(g);
      return g;
    }),
    createAnalyser: vi.fn(() => ({ fftSize: 256, frequencyBinCount: 128, connect: vi.fn(), disconnect: vi.fn() })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      playbackRate: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
      loop: false, loopStart: 0, loopEnd: 0, onended: null,
      start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(),
    })),
  };
}

describe('StemOrchestrator · #8 setOutputRouting reconnect', () => {
  it('repeat setOutputRouting reconnects program + vocalHall for vocals + vmixCenter for others', () => {
    const ctx = makeCtx();
    const orch = new StemOrchestrator({ ctx, masterClockStemId: 'instrumental', onTrackEnded: () => {} });
    const buf = { duration: 10, numberOfChannels: 1, sampleRate: 48000 } as unknown as AudioBuffer;
    orch.addStem('vocals', buf);
    orch.addStem('drums', buf);
    const vocals = orch.get('vocals')!;
    const drums = orch.get('drums')!;

    const program1 = { tag: 'program1' } as unknown as AudioNode;
    const hall1 = { tag: 'hall1' } as unknown as AudioNode;
    orch.setOutputRouting(program1, hall1);

    const program2 = { tag: 'program2' } as unknown as AudioNode;
    const hall2 = { tag: 'hall2' } as unknown as AudioNode;
    const vmix = { tag: 'vmix' } as unknown as AudioNode;
    orch.setVMixCenterTap(vmix);
    (vocals.outputNode.connect as unknown as Record<string, any>).mockClear();
    (drums.outputNode.connect as unknown as Record<string, any>).mockClear();

    orch.setOutputRouting(program2, hall2);

    // после disconnect() все рёбра восстановлены под новые цели
    expect(vocals.outputNode.connect).toHaveBeenCalledWith(program2);
    expect(vocals.outputNode.connect).toHaveBeenCalledWith(hall2);
    expect(drums.outputNode.connect).toHaveBeenCalledWith(program2);
    expect(drums.outputNode.connect).toHaveBeenCalledWith(vmix);
    expect(vocals.outputNode.connect).not.toHaveBeenCalledWith(vmix);
  });
});
