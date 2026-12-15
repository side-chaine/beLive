import { describe, it, expect } from 'vitest';
import { LatencyModel } from '../LatencyModel';

const base = { tauEstMode: 'off' as const, physFactor: 0.8, deltaClampMinMs: 0, estConfThreshold: 0.6 };

describe('LatencyModel · S1 Δ-модель', () => {
  it('off: used = 0.8 * physics', () => {
    const m = new LatencyModel({ ...base });
    m.setPhysics(0.030);
    expect(m.snapshot.deltaPhysMs).toBeCloseTo(30, 5);
    expect(m.snapshot.deltaUsedMs).toBeCloseTo(24, 5);
  });

  it('on: trusted estimate wins', () => {
    const m = new LatencyModel({ ...base, tauEstMode: 'on' });
    m.setPhysics(0.030);
    m.setEstimate(150, 0.9);
    expect(m.snapshot.deltaUsedMs).toBeCloseTo(150, 5);
  });

  it('shadow: estimate recorded but not used', () => {
    const m = new LatencyModel({ ...base, tauEstMode: 'shadow' });
    m.setPhysics(0.030);
    m.setEstimate(150, 0.9);
    expect(m.snapshot.deltaEstMs).toBeCloseTo(150, 5);
    expect(m.snapshot.deltaUsedMs).toBeCloseTo(24, 5);
  });

  it('on but low confidence: falls back to physics', () => {
    const m = new LatencyModel({ ...base, tauEstMode: 'on' });
    m.setPhysics(0.050);
    m.setEstimate(150, 0.2);
    expect(m.snapshot.deltaUsedMs).toBeCloseTo(40, 5);
  });

  it('clamp min applies', () => {
    const m = new LatencyModel({ ...base, deltaClampMinMs: 60 });
    m.setPhysics(0.030);
    expect(m.snapshot.deltaUsedMs).toBeCloseTo(60, 5);
  });
});
