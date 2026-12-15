import { describe, expect, it } from 'vitest';
import type { Meta } from '../../../components/pitchviz/contract';
import { PITCH_V2_CONFIG } from '../config';
import { R3_LIVE_CADENCE } from '../r3-live-cadence';
import { hitParamsFrom, ZONE_ANCHOR_CENTS, ZONE_IN_CENTS } from '../hit-signal';

const meta: Meta = {
  contract: 'v1', stemSha: 's', analyzerSha: 'a', sr: R3_LIVE_CADENCE.sampleRateHz,
  hopSamples: R3_LIVE_CADENCE.hopSamples, frameSamples: R3_LIVE_CADENCE.frameSamples,
  confFloor: 0.12, unitsSha: null, seamClock: 'tContent', lagFrames: R3_LIVE_CADENCE.lagFrames,
  draw: { jumpCents: 50, confirm: 2, nMin: 30, shareMax: 1 },
};

describe('R3 live cadence', () => {
  it('hop = live frame size, not offline 1024', () => {
    expect(R3_LIVE_CADENCE.hopSamples).toBe(2048);
    expect(R3_LIVE_CADENCE.hopSamples).toBe(PITCH_V2_CONFIG.frameSize);
    expect(R3_LIVE_CADENCE.hopSamples).not.toBe(1024);
  });
  it('lag = adapter lag 3', () => {
    expect(R3_LIVE_CADENCE.lagFrames).toBe(PITCH_V2_CONFIG.lag);
    expect(R3_LIVE_CADENCE.lagFrames).toBe(3);
  });
  it('50 ms gap = one live frame = 42.667 ms', () => {
    const p = hitParamsFrom(meta, 50, ZONE_IN_CENTS, ZONE_ANCHOR_CENTS);
    expect(p.maxGapFrames).toBe(1);
    expect((p.maxGapFrames * p.hopSamples / p.sampleRateHz) * 1000).toBeCloseTo(42.6667, 3);
  });
  it('seven live frames = 298.667 ms', () => {
    const stepSec = R3_LIVE_CADENCE.hopSamples / R3_LIVE_CADENCE.sampleRateHz;
    expect(7 * stepSec * 1000).toBeCloseTo(298.6667, 3);
  });
});
