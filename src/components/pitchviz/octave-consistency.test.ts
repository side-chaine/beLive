import { describe, expect, it } from 'vitest';
import type { Frame } from './contract';
import {
  OCTAVE_DEFAULTS,
  applyOctaveConsistency,
  octaveOffsets,
  octaveProbe,
} from './octave-consistency';

function frame(tContent: number, f0Cents: number | null, patch: Partial<Frame> = {}): Frame {
  return {
    tContent,
    f0Cents,
    source: f0Cents === null ? 'none' : 'ref',
    unconfirmed: false,
    conf: 0.8,
    depth: null,
    rms: 0.01,
    octUp: false,
    kStar: 0,
    vetoReason: null,
    creak: false,
    residue: false,
    voiced: true,
    ...patch,
  };
}

const line = (n: number, cents: number, start = 0): Frame[] =>
  Array.from({ length: n }, (_, i) => frame((start + i) * 100, cents));

describe('octave-consistency · короткий залп снимается целыми октавами', () => {
  it('одиночный кадр на октаву выше возвращается, число и время кадров не меняются', () => {
    const raw = line(21, 6000);
    raw[10] = frame(1000, 7200);

    const r = applyOctaveConsistency(raw);

    expect(r.frames).toHaveLength(21);
    expect(r.frames.map((f) => f.tContent)).toEqual(raw.map((f) => f.tContent));
    expect(r.frames[10].f0Cents).toBe(6000);
    expect(r.frames.filter((_, i) => i !== 10).every((f) => f.f0Cents === 6000)).toBe(true);
    expect(r.stats.foldedFrames).toBe(1);
    expect(r.stats.offMedianBefore).toBe(1);
    expect(r.stats.offMedianAfter).toBe(0);
    expect(r.stats.byOctaves['1']).toBe(1);
  });

  it('снимает и две октавы, и вниз', () => {
    const raw = line(21, 6000);
    raw[3] = frame(300, 3600); // -2400
    raw[17] = frame(1700, 8400); // +2400

    const r = applyOctaveConsistency(raw);

    expect(r.frames[3].f0Cents).toBe(6000);
    expect(r.frames[17].f0Cents).toBe(6000);
    expect(r.stats.byOctaves['2']).toBe(2);
  });

  it('не мутирует вход', () => {
    const raw = line(21, 6000);
    raw[10] = frame(1000, 7200);
    const snapshot = raw.map((f) => f.f0Cents);

    applyOctaveConsistency(raw);

    expect(raw.map((f) => f.f0Cents)).toEqual(snapshot);
  });
});

describe('octave-consistency · что не трогаем', () => {
  it('длинный залп остаётся: это может быть реальная нота', () => {
    const raw = [...line(20, 6000), ...line(8, 7200, 20), ...line(20, 6000, 28)];

    const r = applyOctaveConsistency(raw);

    expect(r.frames.slice(20, 28).every((f) => f.f0Cents === 7200)).toBe(true);
    expect(r.stats.foldedFrames).toBe(0);
    expect(r.stats.keptRuns).toBe(1);
    expect(r.stats.keptFrames).toBe(8);
    expect(octaveProbe(r.stats).gate).toBe('kept-long');
  });

  it('второй ярус (longRunSpread) снимает длинный дёрганый залп, но не ровный', () => {
    const jittery = [
      ...line(20, 6000),
      ...Array.from({ length: 8 }, (_, i) => frame((20 + i) * 100, i % 2 ? 7260 : 7140)),
      ...line(20, 6000, 28),
    ];
    const steady = [...line(20, 6000), ...line(8, 7200, 20), ...line(20, 6000, 28)];

    const off = applyOctaveConsistency(jittery);
    const on = applyOctaveConsistency(jittery, { longRunSpread: 12 });
    const steadyOn = applyOctaveConsistency(steady, { longRunSpread: 12 });

    expect(off.stats.longFoldedFrames).toBe(0);
    expect(on.stats.longFoldedRuns).toBe(1);
    expect(on.stats.longFoldedFrames).toBe(8);
    expect(on.frames.slice(20, 28).map((f) => f.f0Cents)).toEqual([5940, 6060, 5940, 6060, 5940, 6060, 5940, 6060]);
    expect(steadyOn.stats.keptFrames).toBe(8);
  });

  it('мелодический шаг в 300 ¢ — не октава, не трогаем', () => {    const raw = [...line(20, 6000), ...line(20, 6300, 20)];

    const r = applyOctaveConsistency(raw);

    expect(r.frames.map((f) => f.f0Cents)).toEqual(raw.map((f) => f.f0Cents));
    expect(r.stats.runs).toBe(0);
    expect(octaveProbe(r.stats).gate).toBe('no-op');
  });

  it('не твёрдые кадры (none / null / lowConf) проходят как есть', () => {
    const raw = [
      ...line(10, 6000),
      frame(1000, null),
      frame(1100, 7200, { conf: 0.05 }),
      frame(1200, 7200, { source: 'none' }),
      ...line(10, 6000, 13),
    ];

    const r = applyOctaveConsistency(raw, { confFloor: 0.12 });

    expect(r.frames[10].f0Cents).toBeNull();
    expect(r.frames[11].f0Cents).toBe(7200);
    expect(r.frames[12].f0Cents).toBe(7200);
    expect(r.stats.solid).toBe(20);
    expect(r.stats.foldedFrames).toBe(0);
  });

  it('пустой вход — пустой выход', () => {
    expect(applyOctaveConsistency([])).toEqual({ frames: [], stats: expect.objectContaining({ solid: 0 }) });
  });
});

describe('octave-consistency · зонд и повторяемость', () => {
  it('offMedianBefore считает все, offMedianAfter — только оставшиеся', () => {
    const raw = [
      ...line(20, 6000),
      frame(2000, 7200),
      ...line(20, 6000, 21),
      ...line(8, 7200, 41),
      ...line(20, 6000, 49),
    ];

    const r = applyOctaveConsistency(raw);

    expect(r.stats.offMedianBefore).toBe(9);
    expect(r.stats.foldedFrames).toBe(1);
    expect(r.stats.keptFrames).toBe(8);
    expect(r.stats.offMedianAfter).toBe(8);
  });

  it('два прогона дают одинаковый результат', () => {
    const raw = line(41, 6000);
    raw[7] = frame(700, 8400);
    raw[8] = frame(800, 8400);
    raw[30] = frame(3000, 4800);

    const a = applyOctaveConsistency(raw);
    const b = applyOctaveConsistency(raw);

    expect(a.frames.map((f) => f.f0Cents)).toEqual(b.frames.map((f) => f.f0Cents));
    expect(a.stats).toEqual(b.stats);
  });

  it('octaveOffsets показывает номер гармоники до правки', () => {
    const raw = line(21, 6000);
    raw[10] = frame(1000, 7200);

    const { offsets, solidIndex } = octaveOffsets(raw);

    expect(solidIndex).toHaveLength(21);
    expect(offsets[10]).toBe(1);
    expect(offsets.filter((k) => k === 0)).toHaveLength(20);
  });

  it('дефолты зафиксированы измерением, а не вкусом', () => {
    expect(OCTAVE_DEFAULTS.halfWindow).toBe(41);
    expect(OCTAVE_DEFAULTS.shortRun).toBe(5);
    expect(OCTAVE_DEFAULTS.confFloor).toBe(0.12);
  });
});
