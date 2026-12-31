import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransportV3 } from '../core/TransportV3';
import { MockAudioContext } from './mockAudioContext';

describe('TransportV3 · A3-001 play/stop race + rate guard', () => {
  let ctx: MockAudioContext;
  let now: number;

  beforeEach(() => {
    ctx = new MockAudioContext();
    now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });

  function makeTransport(): TransportV3 {
    const transport = new TransportV3(ctx as unknown as AudioContext, 'instrumental');
    const fakeBuffer = { duration: 200, numberOfChannels: 1, sampleRate: 48000 } as unknown as AudioBuffer;
    transport.orchestrator.addStem('instrumental', fakeBuffer);
    return transport;
  }

  it('stop() during in-flight play() cancels it: state stays idle, never playing', async () => {
    const transport = makeTransport();
    const p = transport.play(); // не awaited — внутри есть await _restartStemsAt
    transport.stop();
    await p;
    expect(transport.state).toBe('idle');
  });

  it('pause() during in-flight play() cancels it: state never becomes playing', async () => {
    const transport = makeTransport();
    const p = transport.play();
    await transport.pause();
    await p;
    expect(transport.state).not.toBe('playing');
  });

  it('second play() supersedes the first: only last play wins, state playing once', async () => {
    const transport = makeTransport();
    const p1 = transport.play();
    const p2 = transport.play(50); // state уже ready → initialOffset игнорируется (by design)
    await Promise.all([p1, p2]);
    expect(transport.state).toBe('playing');
    expect(transport.currentTime).toBeCloseTo(0, 1);
  });

  it('setPlaybackRate(0) / NaN is ignored without throwing (A3 setPlaybackRate(0))', () => {
    const transport = makeTransport();
    expect(() => transport.setPlaybackRate(0)).not.toThrow();
    expect(() => transport.setPlaybackRate(Number.NaN)).not.toThrow();
    expect(transport.playbackRate).toBe(1);
    transport.setPlaybackRate(0.75);
    expect(transport.playbackRate).toBeCloseTo(0.75, 5);
  });
});
