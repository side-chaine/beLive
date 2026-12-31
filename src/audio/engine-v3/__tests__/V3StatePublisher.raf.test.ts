import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransportV3 } from '../core/TransportV3';
import { V3StatePublisher } from '../integration/V3StatePublisher';
import { MockAudioContext } from './mockAudioContext';

describe('V3StatePublisher · NEW-4 rAF only while playing', () => {
  let ctx: MockAudioContext;
  let now: number;
  let rafSpy: ReturnType<typeof vi.spyOn>;
  let cancelSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    ctx = new MockAudioContext();
    now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    let id = 0;
    rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => ++id as unknown as number);
    cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  it('start() while idle does not schedule rAF; play() starts it; pause() cancels it', async () => {
    const transport = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    transport.orchestrator.addStem('instrumental', { duration: 200, numberOfChannels: 1, sampleRate: 48000 } as unknown as AudioBuffer);
    const publisher = new V3StatePublisher(transport);

    publisher.start();
    expect(rafSpy).not.toHaveBeenCalled();

    await transport.play();
    expect(rafSpy).toHaveBeenCalledTimes(1);

    await transport.pause();
    expect(cancelSpy).toHaveBeenCalled();
    publisher.dispose();
  });
});
