import { describe, it, expect } from 'vitest';
import { RefTrack } from '../RefTrack';

const cfg = { liveMs: 46, holdMs: 120 };

describe('RefTrack · метки контент-центра и refState', () => {
  it('empty → absent', () => {
    const r = new RefTrack(cfg);
    expect(r.lookup(1, 1).state).toBe('absent');
  });

  it('fresh point → live', () => {
    const r = new RefTrack(cfg);
    r.push(1.0, 220);
    const l = r.lookup(1.0, 1.0);
    expect(l.state).toBe('live');
    expect(l.hz).toBeCloseTo(220, 3);
  });

  it('age 50 ms → hold', () => {
    const r = new RefTrack(cfg);
    r.push(1.0, 220);
    const l = r.lookup(1.05, 1.05);
    expect(l.state).toBe('hold');
    expect(l.hz).toBeCloseTo(220, 3);
  });

  it('age 200 ms → silent', () => {
    const r = new RefTrack(cfg);
    r.push(1.0, 220);
    const l = r.lookup(1.2, 1.2);
    expect(l.state).toBe('silent');
  });

  it('lookup before first point → hz null', () => {
    const r = new RefTrack(cfg);
    r.push(1.0, 220);
    const l = r.lookup(0.9, 1.0);
    expect(l.hz).toBeNull();
    expect(l.state).toBe('live');
  });

  it('returns point ≤ tLook, not the newer one', () => {
    const r = new RefTrack(cfg);
    r.push(1.0, 200);
    r.push(1.1, 300);
    const l = r.lookup(1.05, 1.1);
    expect(l.hz).toBeCloseTo(200, 3);
  });
});
