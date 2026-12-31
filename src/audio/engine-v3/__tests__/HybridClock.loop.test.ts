import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HybridClock } from '../core/HybridClock';
import { MockAudioContext } from './mockAudioContext';

describe('HybridClock · loop-seek edge + ensureResumed timer', () => {
  let ctx: MockAudioContext;
  let now: number;

  beforeEach(() => {
    ctx = new MockAudioContext();
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });

  it('seek beyond loopEnd escapes loop wrap (A3 loop-seek edge)', () => {
    const clock = new HybridClock(ctx as unknown as AudioContext);
    clock.setLoop(0, 30);
    clock.start(0);
    now += 10_000; // 10s inside loop
    expect(clock.getCurrentTime()).toBeCloseTo(10, 5);
    clock.seek(45); // явный seek за loopEnd
    expect(clock.getCurrentTime()).toBeCloseTo(45, 5);
    now += 1000;
    expect(clock.getCurrentTime()).toBeCloseTo(46, 5);
  });

  it('normal playback still wraps inside loop', () => {
    const clock = new HybridClock(ctx as unknown as AudioContext);
    clock.setLoop(10, 30);
    clock.start(0);
    now += 35_000; // raw 35 → 10 + (35-10)%20 = 15
    expect(clock.getCurrentTime()).toBeCloseTo(15, 5);
  });

  it('seek before loopStart still wraps when reaching loopEnd', () => {
    const clock = new HybridClock(ctx as unknown as AudioContext);
    clock.setLoop(10, 30);
    clock.start(0);
    now += 25_000;
    clock.seek(5);
    now += 30_000; // raw 35 → 15
    expect(clock.getCurrentTime()).toBeCloseTo(15, 5);
  });

  it('ensureResumed clears its timeout after resume (no dangling timer)', async () => {
    ctx.state = 'suspended';
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    const clock = new HybridClock(ctx as unknown as AudioContext);
    const ok = await clock.ensureResumed(3000);
    expect(ok).toBe(true);
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
