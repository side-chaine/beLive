import { describe, it, expect } from 'vitest';
import { pushPitchFrame, getPitchMetrics, resetPitchFrames, exportPitchLog } from '../metrics';
import type { PitchFrameV3, RefState } from '../types';

function mk(source: 'ref' | 'blind' | 'none', opts: Partial<PitchFrameV3> = {}): PitchFrameV3 {
  return {
    f0: 220,
    midi: 57,
    cents: 0,
    conf: 0.9,
    rms: 0.1,
    source,
    octUp: false,
    winDepth: 0,
    unconfirmed: source !== 'ref',
    topK: [],
    entropy: 0,
    tContentMs: performance.now(),
    deltaUsedMs: 0,
    deltaPhysMs: 0,
    deltaEstMs: 0,
    deltaConf: 0,
    refState: 'live' as RefState,
    hopSamples: 2048,
    ...opts,
  };
}

describe('pitch metrics', () => {
  it('counts source fractions', () => {
    resetPitchFrames();
    pushPitchFrame(mk('ref'));
    pushPitchFrame(mk('ref'));
    pushPitchFrame(mk('blind'));
    pushPitchFrame(mk('none'));
    const m = getPitchMetrics();
    expect(m.total).toBe(4);
    expect(m.ref).toBe(2);
    expect(m.blind).toBe(1);
    expect(m.none).toBe(1);
    expect(m.refPct).toBe(50);
    expect(m.blindPct).toBe(25);
  });

  it('tracks octUp and conf average', () => {
    resetPitchFrames();
    pushPitchFrame(mk('ref', { octUp: true, conf: 0.5 }));
    const m = getPitchMetrics();
    expect(m.octUp).toBe(1);
    expect(m.confAvg).toBeCloseTo(0.5);
  });

  it('reset clears the buffer', () => {
    resetPitchFrames();
    pushPitchFrame(mk('ref'));
    resetPitchFrames();
    expect(getPitchMetrics().total).toBe(0);
  });

  it('export returns json with frames array', () => {
    resetPitchFrames();
    pushPitchFrame(mk('ref'));
    const s = exportPitchLog();
    expect(s).toContain('"frames"');
    expect(s).toContain('"count":1');
  });
});
