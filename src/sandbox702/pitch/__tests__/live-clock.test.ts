import { describe, expect, it } from 'vitest';

import {
  CLOCK_RANK_LABEL,
  committedFrameCenterSec,
  committedIndex,
  commitLatency,
  derivedContentCenterSec,
  formatClockOffset,
  idealCallbackSec,
  liveClockDumpRow,
  rankClock,
  sourceFrameWindow,
  type CaptureClockSpec,
  type ClockEvidence,
} from '../live-clock';
import {
  estimateLoopbackLatency,
  machineLatencyBudget,
} from '../loopback-calibration';

const SPEC_48: CaptureClockSpec = {
  frameSamples: 2048,
  captureHopSamples: 2048,
  sampleRate: 48000,
  lagFrames: 3,
};

const FULL_EVIDENCE: ClockEvidence = {
  sampleRateKnown: true,
  captureHopKnown: true,
  lagKnown: true,
  playheadAnchored: true,
  crossContextAnchorKnown: true,
  inputLatencyKnown: true,
};

describe('R1 · commit latency', () => {
  it('current live path: 48 kHz / F=2048 / H=2048 / L=3 → 149.333 ms', () => {
    expect(commitLatency(SPEC_48).commitLatencySec).toBeCloseTo(0.1493333333, 9);
  });

  it('44.1 kHz / H=2048 → 162.539 ms', () => {
    const c = commitLatency({ ...SPEC_48, sampleRate: 44100 });
    expect(c.commitLatencySec).toBeCloseTo(0.1625396825, 9);
  });

  it('overlapped hop 512 with F=2048 → 53.333 ms, not 149.333 ms', () => {
    const c = commitLatency({ ...SPEC_48, captureHopSamples: 512 });
    expect(c.commitLatencySec).toBeCloseTo(0.0533333333, 9);
  });

  it('derived content center equals true committed-frame center for ideal callback', () => {
    for (let n = 1; n <= 12; n++) {
      const callback = idealCallbackSec(n, SPEC_48, 10);
      const derived = derivedContentCenterSec(callback, SPEC_48);
      const truth = 10 + committedFrameCenterSec(n, SPEC_48);
      expect(derived).toBeCloseTo(truth, 9);
      expect(committedIndex(n, 3)).toBe(n - 3);
    }
  });

  it('sourceFrameWindow keeps overlap convention explicit', () => {
    const w = sourceFrameWindow(2, { ...SPEC_48, captureHopSamples: 512 });
    expect(w.startSample).toBe(1024);
    expect(w.endSample).toBe(3072);
    expect(w.centerSample).toBe(2048);
  });
});

describe('R1 · dump row', () => {
  it('reports actual capture hop 2048 and zero center error', () => {
    const n = 7;
    const row = liveClockDumpRow({
      n,
      tCallbackCtx: idealCallbackSec(n, SPEC_48, 100),
      tPerformanceNow: idealCallbackSec(n, SPEC_48, 100) + 0.002,
      samplesFed: (n + 1) * 2048,
      previousSamplesFed: n * 2048,
      hopParamPassed: 2048,
      ctxAnchorSec: 100,
      playheadCtx: 3.25,
      baseLatency: 0.01,
      outputLatency: 0.02,
      spec: SPEC_48,
      micCtxTime: 5,
      mainCtxTime: 5.04,
      clockStatus: rankClock(FULL_EVIDENCE),
    });
    expect(row.captureHopActual).toBe(2048);
    expect(row.hopMismatch).toBe(false);
    expect(row.committedIndex).toBe(4);
    expect(row.centerErrorMs).toBeCloseTo(0, 9);
    expect(row.crossContextOffsetMs).toBeCloseTo(-40, 9);
    expect(row.clockRank).toBe(0);
  });
});

describe('R1 · clock rank discipline', () => {
  it('never shows milliseconds for unanchored or unknown clocks', () => {
    const unknown = rankClock({ ...FULL_EVIDENCE, sampleRateKnown: false });
    const unanchored = rankClock({ ...FULL_EVIDENCE, crossContextAnchorKnown: false });
    const drifting = rankClock({ ...FULL_EVIDENCE, driftMs: 12 });
    const locked = rankClock(FULL_EVIDENCE);

    expect(unknown.rank).toBe(3);
    expect(unanchored.rank).toBe(2);
    expect(drifting.rank).toBe(1);
    expect(locked.rank).toBe(0);
    expect(CLOCK_RANK_LABEL[drifting.rank]).toBe('drifting');

    expect(formatClockOffset(0.149, unknown)).toBe('неизвестно');
    expect(formatClockOffset(0.149, unanchored)).toBe('нет привязки');
    expect(formatClockOffset(0.149, locked)).toContain('149.0 мс');
  });

  it('R1b: unknown inputLatency is rank 1 with declared uncertainty, not rank 2', () => {
    const status = rankClock({ ...FULL_EVIDENCE, inputLatencyKnown: false });
    expect(status.rank).toBe(1);
    expect(status.showMilliseconds).toBe(true);
    expect(status.reason).toContain('inputLatency');
  });
});

describe('R1 · loopback calibration', () => {
  it('recovers a known input delay on synthetic loopback', () => {
    const sr = 48000;
    const len = Math.floor(sr * 0.5);
    const ref = new Float32Array(len);
    for (const t of [0.041, 0.137, 0.311]) {
      ref[Math.round(t * sr)] = 1;
    }
    const delay = Math.round(0.125 * sr);
    const rec = new Float32Array(len);
    for (let i = 0; i + delay < len; i++) { rec[i + delay] = ref[i]; }

    const r = estimateLoopbackLatency(ref, rec, { sampleRate: sr, maxLagSec: 0.3 });
    expect(r.rank).toBe(0);
    expect(r.latencySec).toBeCloseTo(0.125, 6);
    expect(r.uncertaintySec).toBeCloseTo(8 / (2 * sr), 9);
  });

  it('marks uncorrelated pair as unknown instead of inventing a number', () => {
    const sr = 48000;
    const len = 24000;
    let seed = 12345;
    const next = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    };
    const ref = new Float32Array(len);
    const rec = new Float32Array(len);
    for (let i = 0; i < len; i++) { ref[i] = next(); rec[i] = next(); }
    const r = estimateLoopbackLatency(ref, rec, { sampleRate: sr, maxLagSec: 0.2 });
    expect(r.rank).toBe(3);
  });
});

describe('R1 · machine vs performer', () => {
  it('keeps performer timing out of the machine budget', () => {
    const b = machineLatencyBudget({
      commitLatencySec: 0.1493333333,
      outputLatencySec: 0.02,
      inputLatencySec: null,
      performerLatencySec: 0.2,
    });
    expect(b.totalMachineSec).toBeNull();
    expect(b.knownMachineSec).toBeCloseTo(0.1693333333, 9);
    expect(b.performerLatencySec).toBe(0.2);
    expect(b.rank).toBe(2);

    const full = machineLatencyBudget({
      commitLatencySec: 0.1493333333,
      outputLatencySec: 0.02,
      inputLatencySec: 0.04,
      performerLatencySec: 0.2,
    });
    expect(full.totalMachineSec).toBeCloseTo(0.2093333333, 9);
    expect(full.performerLatencySec).toBe(0.2);
  });
});
