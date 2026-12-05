import { describe, expect, it } from 'vitest';
import {
  S702_PASS_DIGEST_ONLY,
  deviationWord,
  passDigest,
  qualCoverage,
  qualShare,
  type PassDigestInput,
} from '../pass-digest';

const base: PassDigestInput = {
  share: 0.74,
  coverage: 0.8,
  rhythm: false,
  timingShare: null,
  aboveMedianCents: 40,
  belowMedianCents: 25,
};

describe('sandbox702 pass digest', () => {
  it('keeps pass digest separate from modal', () => {
    expect(S702_PASS_DIGEST_ONLY).toBe(true);
    expect(passDigest(base).autoModal).toBe(false);
  });

  it('uses qualitative words only', () => {
    expect(qualShare(0.9)).toBe('высокая');
    expect(qualShare(0.7)).toBe('рабочая');
    expect(qualShare(0.4)).toBe('низкая');
    expect(qualShare(null)).toBe('—');
    expect(qualCoverage(0.9)).toBe('высокое');
    expect(qualCoverage(0.6)).toBe('рабочее');
    expect(qualCoverage(0.4)).toBe('низкое');
    expect(qualCoverage(null)).toBe('—');
  });

  it('describes deviation direction without numbers', () => {
    expect(deviationWord(base)).toBe('чаще вверх');
    expect(deviationWord({ ...base, aboveMedianCents: 20, belowMedianCents: 50 })).toBe('чаще вниз');
    expect(deviationWord({ ...base, aboveMedianCents: null, belowMedianCents: 30 })).toBe('вниз');
    expect(deviationWord({ ...base, aboveMedianCents: null, belowMedianCents: null })).toBe('—');
  });

  it('uses timing verdict for rhythm', () => {
    const rhythm = passDigest({ ...base, rhythm: true, timingShare: 0.71 });
    expect(rhythm.verdict).toBe('в долю');
    expect(passDigest({ ...base, rhythm: true, timingShare: 0.4 }).verdict).toBe('мимо доли');
    expect(passDigest({ ...base, rhythm: true, timingShare: null }).verdict).toBe('—');
  });
});
