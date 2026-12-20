import { describe, it, expect } from 'vitest';
import { effectiveVocals } from '../effective-vocals';

const ab = (bytes: number) => new ArrayBuffer(bytes);

describe('P5 · effectiveVocals — «вокал» = без бэка', () => {
  it('leadData есть → leadData/leadType', () => {
    const lead = ab(16);
    expect(effectiveVocals({ vocalsData: ab(8), vocalsType: 'audio/mpeg', leadData: lead, leadType: 'audio/flac' }))
      .toEqual({ data: lead, type: 'audio/flac' });
  });

  it('leadType null → audio/mpeg', () => {
    expect(effectiveVocals({ leadData: ab(4), leadType: null })?.type).toBe('audio/mpeg');
  });

  it('leadData нет → vocalsData/vocalsType', () => {
    const voc = ab(8);
    expect(effectiveVocals({ vocalsData: voc, vocalsType: 'audio/wav' }))
      .toEqual({ data: voc, type: 'audio/wav' });
  });

  it('оба нет (или пустые) → null', () => {
    expect(effectiveVocals(null)).toBeNull();
    expect(effectiveVocals({})).toBeNull();
    expect(effectiveVocals({ leadData: ab(0), vocalsData: ab(0) })).toBeNull();
  });
});
