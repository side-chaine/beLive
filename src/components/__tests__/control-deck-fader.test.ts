import { describe, it, expect } from 'vitest';
import { hasVocalStems, isVocalBusMode } from '../control-deck-fader';

describe('P6 · Voc-фейдер = мастер вокала (vocal-bus)', () => {
  it('hasVocalStems → true для vocals и backing, false без вокальных стемов', () => {
    expect(hasVocalStems(['vocals'])).toBe(true);
    expect(hasVocalStems(['vocals', 'backing', 'drums'])).toBe(true);
    expect(hasVocalStems(['backing'])).toBe(true);
    expect(hasVocalStems(['drums', 'bass', 'keys'])).toBe(false);
    expect(hasVocalStems([])).toBe(false);
  });
  it('isVocalBusMode → только V3 + вокальные стемы', () => {
    expect(isVocalBusMode(true, ['vocals', 'backing'])).toBe(true);
    expect(isVocalBusMode(false, ['vocals', 'backing'])).toBe(false);
    expect(isVocalBusMode(true, ['drums'])).toBe(false);
  });
});
