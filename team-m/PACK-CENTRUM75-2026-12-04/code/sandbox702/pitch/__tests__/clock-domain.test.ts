import { describe, expect, it } from 'vitest';

import {
  admissibleForGate,
  anchorFromSamples,
  clockRank,
  contentCenterPlaybackOffset,
  commitLatencySec,
  contentCenterOfBlock,
  splitLatency,
  type CadenceConfig,
} from '../clock-domain';

const C48: CadenceConfig = {
  sampleRate: 48000,
  frameSamples: 2048,
  captureHopSamples: 2048,
  lagFrames: 3,
};
const C44: CadenceConfig = { ...C48, sampleRate: 44100 };

describe('бюджет воспроизводит подтверждённые числа', () => {
  it('48k / 44.1k / hop512', () => {
    expect(commitLatencySec(C48) * 1000).toBeCloseTo(149.333, 3);
    expect(commitLatencySec(C44) * 1000).toBeCloseTo(162.540, 3);
    expect(commitLatencySec({ ...C48, captureHopSamples: 512 }) * 1000).toBeCloseTo(53.333, 3);
  });

  it('contentCenter из currentFrame совпадает с бюджетом R1', () => {
    const n = 100;
    const st = { blockStartFrame: n * 2048, blockIndex: n };
    const cc = contentCenterOfBlock(st, C48);
    const blockEndSec = (n * 2048 + 2048) / 48000;
    expect((blockEndSec - cc.sec) * 1000).toBeCloseTo(commitLatencySec(C48) * 1000, 9);
    expect(cc.contentIndex).toBe(97);
  });

  it('разогрев помечен, кадр не выдаётся', () => {
    expect(contentCenterOfBlock({ blockStartFrame: 0, blockIndex: 0 }, C48).warmup).toBe(true);
    expect(contentCenterOfBlock({ blockStartFrame: 3 * 2048, blockIndex: 3 }, C48).warmup).toBe(false);
  });
});

describe('machine и performer разделены, physFactor отсутствует', () => {
  it('performerSec НЕ входит в machineTotal', () => {
    const a = splitLatency(C48, { performerSec: 0 });
    const b = splitLatency(C48, { performerSec: 0.250 });
    expect(b.machineTotalSec).toBe(a.machineTotalSec);
    expect(b.performerSec).toBeCloseTo(0.250, 9);
  });

  it('без inputLatency бюджет НЕ умножается на 0.8', () => {
    const s = splitLatency(C48, {});
    expect(s.machineTotalSec).toBeCloseTo(commitLatencySec(C48), 12);
    expect(s.inputKnown).toBe(false);
    expect(s.uncertaintySec).toBeGreaterThanOrEqual(0.020);
  });

  it('content-center stamp уже содержит commit: мост вычитает только output+input', () => {
    const s = splitLatency(C48, { outputLatencySec: 0.020, inputLatencySec: 0.040 });
    expect(contentCenterPlaybackOffset(s)).toBeCloseTo(0.060, 12);
    expect(s.machineTotalSec - contentCenterPlaybackOffset(s))
      .toBeCloseTo(commitLatencySec(C48), 12);
  });

  it('0.8 дал бы 1.40 кадра недокомпенсации — это провал гейта', () => {
    const budget = commitLatencySec(C48);
    const residualMs = (budget - 0.8 * budget) * 1000;
    expect(residualMs).toBeCloseTo(29.867, 2);
    expect(residualMs / (1024 / 48000 * 1000)).toBeCloseTo(1.40, 2);
  });
});

describe('якорь между доменами', () => {
  it('один контекст -> offset тождественно 0, неопределённость 0', () => {
    const a = anchorFromSamples([], 48000, true);
    expect(a.offsetSec).toBe(0);
    expect(a.uncertaintySec).toBe(0);
  });

  it('берётся пара с минимальным round-trip', () => {
    const a = anchorFromSamples([
      { mainBeforeSec: 1.000, mainAfterSec: 1.040, workletSec: 1.030 },
      { mainBeforeSec: 2.000, mainAfterSec: 2.004, workletSec: 2.012 },
    ], 48000);
    expect(a.offsetSec).toBeCloseTo(0.010, 9);
    expect(a.samples).toBe(2);
  });

  it('неопределённость не ниже кванта 128/sr', () => {
    const a = anchorFromSamples([
      { mainBeforeSec: 1, mainAfterSec: 1.0001, workletSec: 1.0005 },
    ], 48000);
    expect(a.uncertaintySec).toBeCloseTo(128 / 48000, 9);
  });

  it('нет пригодных пар -> NaN, не ноль', () => {
    expect(Number.isNaN(anchorFromSamples([], 48000).offsetSec)).toBe(true);
  });
});

describe('отбор для гейта не круговой', () => {
  const ref = 440;

  it('октава НИЖЕ эталона в окно не попадает — живой путь её не видит', () => {
    expect(admissibleForGate(ref / 2, ref)).toBe(false);
    expect(admissibleForGate(ref / 4, ref)).toBe(false);
  });

  it('октава ВЫШЕ тоже вне окна (достижима только через полулаг)', () => {
    expect(admissibleForGate(ref * 2, ref)).toBe(false);
  });

  it('внутри ±300 центов — попадает', () => {
    expect(admissibleForGate(ref, ref)).toBe(true);
    expect(admissibleForGate(ref * 2 ** (2.9 / 12), ref)).toBe(true);
    expect(admissibleForGate(ref * 2 ** (3.1 / 12), ref)).toBe(false);
  });

  it('null не проходит молча', () => {
    expect(admissibleForGate(null, ref)).toBe(false);
    expect(admissibleForGate(ref, null)).toBe(false);
  });
});

describe('ранг: незнание не выдаётся за точность', () => {
  const anchor0 = anchorFromSamples([], 48000, true);

  it('inputLatency неизвестна -> ранг 1', () => {
    expect(clockRank(splitLatency(C48, {}), anchor0, true).rank).toBe(1);
  });

  it('всё известно, один контекст -> ранг 0', () => {
    expect(clockRank(splitLatency(C48, { inputLatencySec: 0.008 }), anchor0, true).rank).toBe(0);
  });

  it('нет якоря playhead -> ранг 2, миллисекунды запрещены', () => {
    const v = clockRank(splitLatency(C48, { inputLatencySec: 0.008 }), anchor0, false);
    expect(v.rank).toBe(2);
    expect(v.millisecondsAllowed).toBe(false);
  });

  it('два контекста с большим джиттером -> ранг 1 даже при известной inputLatency', () => {
    const bad = anchorFromSamples([
      { mainBeforeSec: 1, mainAfterSec: 1.05, workletSec: 1.02 },
    ], 48000);
    expect(clockRank(splitLatency(C48, { inputLatencySec: 0.008 }), bad, true).rank).toBe(1);
  });
});
