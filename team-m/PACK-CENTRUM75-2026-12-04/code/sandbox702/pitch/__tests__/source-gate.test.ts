import { describe, expect, it } from 'vitest';
import { PITCH_V2_CONFIG } from '../config';
import { gateBlindSource, gateRefSource } from '../source-gate';

/**
 * 902 · 17.11 · ВЕТО на `ref`.
 *
 * Повод — живой лог Никиты (`s702-pitch-v2-1794923268590.json`): 260 ref-кадров,
 * и все 260 при rms ≤ 0.0024 (тишина) с conf = 0.000, все шли в скоринг.
 * Эти тесты закрывают ровно тот случай: «тишина не может быть попаданием».
 */

const ABS = PITCH_V2_CONFIG.absGate;      // 0.003
const FLOOR = PITCH_V2_CONFIG.octConfFloor; // 0.12

const base = {
  windowSource: 'ref' as const,
  coreVoiced: true,
  coreConf: 1,
  rms: 0.1,
  absGate: ABS,
  confFloor: FLOOR,
};

describe('вето ref · тишина не бывает попаданием', () => {
  it('S-1: нормальный озвученный кадр ⇒ ref остаётся', () => {
    const g = gateRefSource(base);
    expect(g.source).toBe('ref');
    expect(g.vetoed).toBe(false);
    expect(g.reason).toBeNull();
  });

  it('S-2: rms ниже абсолютного гейта ⇒ none (фантом из лога: rms 0.001)', () => {
    const g = gateRefSource({ ...base, rms: 0.001 });
    expect(g.source).toBe('none');
    expect(g.vetoed).toBe(true);
    expect(g.reason).toBe('below-abs-gate');
  });

  it('S-3: ядро не слышит голос ⇒ none, даже если уровень есть', () => {
    const g = gateRefSource({ ...base, coreVoiced: false, coreConf: 0, rms: 0.12 });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('core-unvoiced');
  });

  it('S-4: conf ниже порога ⇒ none (кадр вырожденный)', () => {
    const g = gateRefSource({ ...base, coreConf: FLOOR - 0.01 });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('low-conf');
  });

  it('S-5: conf ровно на пороге ⇒ ref (граница включительно)', () => {
    const g = gateRefSource({ ...base, coreConf: FLOOR });
    expect(g.source).toBe('ref');
    expect(g.vetoed).toBe(false);
  });

  it('S-6: rms ровно на гейте ⇒ ref (граница включительно)', () => {
    const g = gateRefSource({ ...base, rms: ABS });
    expect(g.source).toBe('ref');
  });

  it('S-7: blind и none окно не трогаем — ветируется только ref', () => {
    expect(gateRefSource({ ...base, windowSource: 'blind', coreVoiced: false, rms: 0.0001 }))
      .toEqual({ source: 'blind', vetoed: false, reason: null });
    expect(gateRefSource({ ...base, windowSource: 'none', coreVoiced: false, rms: 0.0001 }))
      .toEqual({ source: 'none', vetoed: false, reason: null });
  });

  it('S-8: NaN в conf не проходит как «нормальный» кадр', () => {
    const g = gateRefSource({ ...base, coreConf: Number.NaN });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('low-conf');
  });

  it('S-9: NaN в rms тоже отказ (не «попал»)', () => {
    const g = gateRefSource({ ...base, rms: Number.NaN });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('below-abs-gate');
  });
});

/**
 * 902 · 17.11 · blind тоже требует голоса. Живой лог: 45 и 101 кадр `blind`
 * при rms < 0.01 и conf = 0.000 — выдуманная высота под меткой «слепой».
 */
describe('вето blind · «поёшь без эталона» значит «ядро слышит»', () => {
  const b = { coreVoiced: true, coreConf: 1, rms: 0.1, absGate: ABS, confFloor: FLOOR };

  it('B-1: нормальный слепой кадр ⇒ blind остаётся', () => {
    const g = gateBlindSource(b);
    expect(g).toEqual({ source: 'blind', vetoed: false, reason: null });
  });

  it('B-2: тишина ⇒ none (в логе таких было 45 и 101)', () => {
    const g = gateBlindSource({ ...b, rms: 0.001 });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('below-abs-gate');
  });

  it('B-3: conf = 0 ⇒ none, даже если ядро формально «voiced»', () => {
    const g = gateBlindSource({ ...b, coreConf: 0, rms: 0.12 });
    expect(g.source).toBe('none');
    expect(g.reason).toBe('blind-low-conf');
  });

  it('B-4: ядро не озвучено ⇒ none', () => {
    const g = gateBlindSource({ ...b, coreVoiced: false });
    expect(g.reason).toBe('blind-low-conf');
  });
});
