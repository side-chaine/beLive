import { describe, expect, it } from 'vitest';

import { blockStampOk, observationFromDips, selectDips } from '../dip-select';

/** CMND с провалом на tau=T и полулагом на T/2 заданной глубины. */
function cmndWith(T: number, trueDepth: number, halfDepth: number, len = 800): Float32Array {
  const c = new Float32Array(len).fill(0.9);
  const put = (t: number, d: number): void => {
    c[t] = d;
    c[t - 1] = d + 0.2;
    c[t + 1] = d + 0.2;
  };
  put(T, trueDepth);
  put(Math.round(T / 2), halfDepth);
  return c;
}

const THR = [0.0625, 0.125, 0.1875, 0.25];
const W = [0.33497, 0.37125, 0.18960, 0.07318];

describe('legacy-режим воспроизводит текущий отбор', () => {
  it('плато проходит при strictLocalMin=false', () => {
    const c = new Float32Array(100).fill(0.9);
    c[40] = 0.1;
    c[39] = 0.5;
    c[41] = 0.1;
    c[42] = 0.1;
    c[43] = 0.5;
    const legacy = selectDips(c, 2, 99, { strictLocalMin: false, useTolerance: false });
    expect(legacy.dips.some((d) => d.tau === 40)).toBe(true);
  });

  it('без допуска полулаг побеждает истинный лаг', () => {
    const c = cmndWith(200, 0.02, 0.05);
    const r = selectDips(c, 2, 799, { strictLocalMin: false, useTolerance: false });
    const { obs } = observationFromDips(r.dips, THR, W, 48000, 65.4, 1046.5, 10, 481);
    const bTrue = Math.round(1200 * Math.log2((48000 / 200) / 65.4) / 10);
    const bHalf = Math.round(1200 * Math.log2((48000 / 100) / 65.4) / 10);
    expect(obs[bHalf]).toBeGreaterThan(obs[bTrue]);
  });
});

describe('допуск к depthMin убирает октавный выброс', () => {
  it('полулаг 0.05 при истинном 0.02 проходит допуск — это ожидаемо', () => {
    const c = cmndWith(200, 0.02, 0.05);
    const r = selectDips(c, 2, 799, { tolerance: 0.10 });
    expect(r.dips.some((d) => d.tau === 100)).toBe(true);
  });

  it('полулаг 0.25 при истинном 0.02 отсеян допуском', () => {
    const c = cmndWith(200, 0.02, 0.25);
    const r = selectDips(c, 2, 799, { tolerance: 0.10 });
    expect(r.dips.some((d) => d.tau === 100)).toBe(false);
    expect(r.rejectedByTolerance).toBe(1);
    const { obs } = observationFromDips(r.dips, THR, W, 48000, 65.4, 1046.5, 10, 481);
    const bTrue = Math.round(1200 * Math.log2((48000 / 200) / 65.4) / 10);
    expect(obs[bTrue]).toBeGreaterThan(0);
  });

  it('настоящая октава: полулаг САМЫЙ глубокий — проходит с первого кадра', () => {
    const c = cmndWith(200, 0.30, 0.02);
    const r = selectDips(c, 2, 799, { tolerance: 0.10 });
    expect(r.dips[0].tau).toBe(100);
    expect(r.depthMin).toBeCloseTo(0.02, 9);
  });

  it('строгость с обеих сторон отсекает плато', () => {
    const c = new Float32Array(100).fill(0.9);
    c[40] = 0.1;
    c[39] = 0.5;
    c[41] = 0.1;
    c[42] = 0.1;
    c[43] = 0.5;
    const strict = selectDips(c, 2, 99, { tolerance: 0.10 });
    expect(strict.rejectedPlateau).toBeGreaterThan(0);
  });

  it('пустой и вырожденный вход не дают мусора', () => {
    expect(selectDips(new Float32Array(8), 2, 7).dips).toHaveLength(0);
    expect(selectDips(new Float32Array(100).fill(1), 2, 99).dips).toHaveLength(0);
  });

  it('вход не мутируется, два прогона идентичны', () => {
    const c = cmndWith(200, 0.02, 0.25);
    const snap = Array.from(c);
    const a = selectDips(c, 2, 799);
    const b = selectDips(c, 2, 799);
    expect(Array.from(c)).toEqual(snap);
    expect(a.dips).toEqual(b.dips);
    expect(a.rejectedByTolerance).toBe(b.rejectedByTolerance);
  });
});

describe('независимая проверка метки блока — не тождество', () => {
  it('blockStartFrame = n*2048 проходит', () => {
    const rows = Array.from({ length: 5 }, (_, n) => ({
      n,
      blockStartFrame: n * 2048,
      samplesFed: (n + 1) * 2048,
    }));
    expect(blockStampOk(rows, 2048).ok).toBe(true);
  });

  it('потерянный квант ловится, хотя centerOk остался бы верным', () => {
    const rows = [
      { n: 0, blockStartFrame: 0, samplesFed: 2048 },
      { n: 1, blockStartFrame: 2048, samplesFed: 4096 },
      { n: 2, blockStartFrame: 4096 - 128, samplesFed: 6144 },
    ];
    const r = blockStampOk(rows, 2048);
    expect(r.ok).toBe(false);
    expect(r.firstBadIndex).toBe(2);
  });

  it('немонотонный samplesFed ловится отдельно', () => {
    const rows = [
      { n: 0, blockStartFrame: 0, samplesFed: 2048 },
      { n: 1, blockStartFrame: 2048, samplesFed: 4096 },
      { n: 2, blockStartFrame: 4096, samplesFed: 4096 },
    ];
    expect(blockStampOk(rows, 2048).monotonic).toBe(false);
  });
});

describe('арифметика PASS 1 воспроизводится', () => {
  it('commit 149.333; остаток machine 42.167; квант 2.6667', () => {
    const commit = (2048 / (2 * 48000) + 3 * 2048 / 48000) * 1000;
    expect(commit).toBeCloseTo(149.333, 3);
    expect(191.5 - commit).toBeCloseTo(42.167, 3);
    expect(13.333 / (128 / 48000 * 1000)).toBeCloseTo(5, 2);
    expect(34.667 / (128 / 48000 * 1000)).toBeCloseTo(13, 2);
  });

  it('залогированные f0 — центры бинов HMM, не частота окна', () => {
    const binToHz = (b: number): number => 65.4 * 2 ** ((b * 10) / 1200);
    expect(binToHz(361)).toBeCloseTo(526.2309, 3);
    expect(binToHz(228)).toBeCloseTo(244.0814, 3);
  });

  it('кадр 641 невозможен под octUp окна ±300 центов', () => {
    const q = 2 ** 0.25;
    const ref = 335.4;
    expect(526.2 / 2).toBeLessThan(ref / q);
    expect(526.2).toBeLessThan(2 * (ref / q));
  });
});
