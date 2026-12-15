import { describe, expect, it } from 'vitest';
import type { PitchFrameV3 } from '../types';
import { analyzePitchLog } from '../analyze-log';

function mk(over: Partial<PitchFrameV3>): PitchFrameV3 {
  return {
    f0: 220, midi: 57, cents: 0, conf: 0.9, rms: 0.1,
    source: 'ref', octUp: false, winDepth: 0.08, unconfirmed: false,
    topK: [], entropy: 0, tContentMs: 0, deltaUsedMs: 0, deltaPhysMs: 0,
    deltaEstMs: 0, deltaConf: 0, refState: 'live', hopSamples: 2048,
    ...over,
  } as PitchFrameV3;
}

describe('Р4 · analyzePitchLog', () => {
  it('считает доли source, octUp и гистограмму winDepth', () => {
    const frames: PitchFrameV3[] = [
      mk({ source: 'ref', winDepth: 0.08, conf: 0.9 }),
      mk({ source: 'ref', winDepth: 0.10, conf: 0.95, octUp: true }),
      mk({ source: 'none', winDepth: 1.5, conf: 0.9 }),
      mk({ source: 'blind', winDepth: 99, conf: 0.0, refState: 'silent' }),
    ];
    const r = analyzePitchLog(frames);
    expect(r.total).toBe(4);
    expect(r.ref).toBe(2);
    expect(r.none).toBe(1);
    expect(r.blind).toBe(1);
    expect(r.refPct).toBe(50);
    expect(r.octUp).toBe(1);
    expect(r.octUpPctOfRef).toBe(50);
    expect(r.confLt005).toBe(1); // blind conf:0
    expect(r.confGe05).toBe(3);
    // рев.2: 0.08 → [0.05,0.1), 0.10 → [0.1,0.15); 1.5 → [1.3,1.6)
    const b005 = r.winDepthHist.find(b => b.lo === 0.05 && b.hi === 0.1)!;
    const b01 = r.winDepthHist.find(b => b.lo === 0.1 && b.hi === 0.15)!;
    const b13 = r.winDepthHist.find(b => b.lo === 1.3 && b.hi === 1.6)!;
    expect(b005.n).toBe(1);
    expect(b01.n).toBe(1);
    expect(b13.n).toBe(1);
    expect(r.byRefState.silent.blind).toBe(1);
  });

  it('пустой лог → total=0, без падения', () => {
    const r = analyzePitchLog([]);
    expect(r.total).toBe(0);
    expect(r.refPct).toBe(0);
    expect(r.suggestion).toContain('пусто');
  });

  it('none > 15% ⇒ подсказка НЕ поднимает θ (замер 902)', () => {
    const frames: PitchFrameV3[] = [];
    for (let i = 0; i < 20; i++) {frames.push(mk({ source: 'none', winDepth: 1.5 }));}
    frames.push(mk({ source: 'ref', winDepth: 0.1 }));
    const r = analyzePitchLog(frames);
    expect(r.nonePct).toBeGreaterThan(15);
    expect(r.suggestion).toContain('НЕ поднимать θ_win');
    expect(r.suggestion).not.toContain('~1.6');
  });
});

/**
 * 902 · 17.11 · инварианты фантома. Живой лог Никиты: 260 ref-кадров и все 260
 * при rms ≤ 0.0024 с conf = 0 ⇒ прибор мерил эталон сам с собой.
 * Эти тесты падают, если такая ситуация снова станет «нормальной».
 */
describe('Р4 · analyzePitchLog · фантом и путь отказа', () => {
  it('F-1: ref при rms ниже absGate ⇒ нарушение «фантом»', () => {
    const frames: PitchFrameV3[] = [
      mk({ source: 'ref', rms: 0.001, conf: 0 }),
      mk({ source: 'blind', rms: 0.12, conf: 1 }),
    ];
    const r = analyzePitchLog(frames);
    expect(r.refAtSilence).toBe(1);
    expect(r.violations?.length).toBeGreaterThan(0);
    expect(r.suggestion).toContain('фантом');
  });

  it('F-2: ref с conf ниже порога ⇒ нарушение «слепой ref»', () => {
    const frames: PitchFrameV3[] = [
      mk({ source: 'ref', rms: 0.12, conf: 0.01 }),
    ];
    const r = analyzePitchLog(frames);
    expect(r.refLowConf).toBe(1);
    expect(r.suggestion).toContain('слепой ref');
  });

  it('F-3: есть тихие кадры, но none = 0 ⇒ «нет пути отказа»', () => {
    const frames: PitchFrameV3[] = [
      mk({ source: 'blind', rms: 0.0005, conf: 0 }),
      mk({ source: 'ref', rms: 0.12, conf: 1 }),
    ];
    const r = analyzePitchLog(frames);
    expect(r.silentZeroNone).toBe(true);
    expect(r.suggestion).toContain('нет пути отказа');
  });

  it('F-4: честный лог (ref на голосе, none на тишине) ⇒ нарушений нет', () => {
    const frames: PitchFrameV3[] = [
      mk({ source: 'ref', rms: 0.12, conf: 1 }),
      mk({ source: 'none', rms: 0.0005, conf: 0 }),
      mk({ source: 'blind', rms: 0.09, conf: 0.8 }),
    ];
    const r = analyzePitchLog(frames);
    expect(r.refAtSilence).toBe(0);
    expect(r.refLowConf).toBe(0);
    expect(r.silentZeroNone).toBe(false);
    expect(r.violations ?? []).toEqual([]);
    expect(r.suggestion).not.toContain('ПРИБОР НЕ ГОДЕН');
  });
});
