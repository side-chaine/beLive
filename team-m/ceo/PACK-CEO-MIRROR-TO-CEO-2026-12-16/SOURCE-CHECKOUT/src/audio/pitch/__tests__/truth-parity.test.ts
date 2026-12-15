import { describe, it, expect } from 'vitest';
import {
  VAD_GATE, VAD_EXIT_GATE, SINGING_GATE, CONF_MIN, HIT25_CENTS, HIT50_CENTS,
} from '../types';
import { REF_WIN_CENTS } from '../reference-service';
import { OCTAVE_SHIFT_CFG, OctaveShiftEstimator } from '../octave-shift';
import { chanceRate, chanceRateRounded } from '../truth-metrics';
import * as stand from '../../../../scripts/chance-baseline.mjs';

describe('стенд и прод не расходятся', () => {
  it('пороги идентичны', () => {
    expect(stand.VAD_GATE).toBe(VAD_GATE);
    expect(stand.VAD_EXIT_GATE).toBe(VAD_EXIT_GATE);
    expect(stand.SINGING_GATE).toBe(SINGING_GATE);
    expect(stand.CONF_MIN).toBe(CONF_MIN);
    expect(stand.HIT25).toBe(HIT25_CENTS);
    expect(stand.HIT50).toBe(HIT50_CENTS);
    expect(stand.REF_WIN).toBe(REF_WIN_CENTS);
    expect(stand.OCT_CFG).toEqual(OCTAVE_SHIFT_CFG);
  });

  it('chance-формулы идентичны', () => {
    expect(stand.chanceRate(25)).toBe(chanceRate(25));
    expect(stand.chanceRateRounded(25)).toBe(chanceRateRounded(25));
    expect(stand.chanceRate(50)).toBe(1);
  });

  it('оценщик k даёт тот же результат на одном ряде', () => {
    const ts = new OctaveShiftEstimator();
    const js = new stand.OctEst();
    for (let i = 0; i < 400; i++) {
      const t = i * 0.046;
      const mic = i % 7 === 0 ? 57 : 45;
      expect(js.push(t, mic, 57)).toBe(ts.push(t, mic, 57));
    }
  });
});
