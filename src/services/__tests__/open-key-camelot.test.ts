import { describe, expect, it } from 'vitest';
import { openKeyToCamelot } from '../track-meta.service';

const EXPECTED: ReadonlyArray<readonly [string, string]> = [
  ['1d', '8B'], ['2d', '9B'], ['3d', '10B'], ['4d', '11B'], ['5d', '12B'], ['6d', '1B'],
  ['7d', '2B'], ['8d', '3B'], ['9d', '4B'], ['10d', '5B'], ['11d', '6B'], ['12d', '7B'],
  ['1m', '8A'], ['2m', '9A'], ['3m', '10A'], ['4m', '11A'], ['5m', '12A'], ['6m', '1A'],
  ['7m', '2A'], ['8m', '3A'], ['9m', '4A'], ['10m', '5A'], ['11m', '6A'], ['12m', '7A'],
];

describe('Open Key → Camelot (24)', () => {
  it.each(EXPECTED)('%s → %s', (openKey, camelot) => {
    expect(openKeyToCamelot(openKey)).toBe(camelot);
  });

  it('регресс F1: 6 исправленных мажоров', () => {
    expect(openKeyToCamelot('2d')).toBe('9B');
    expect(openKeyToCamelot('4d')).toBe('11B');
    expect(openKeyToCamelot('6d')).toBe('1B');
    expect(openKeyToCamelot('8d')).toBe('3B');
    expect(openKeyToCamelot('10d')).toBe('5B');
    expect(openKeyToCamelot('12d')).toBe('7B');
  });

  it('инвариант: у d и m один номер (относительная пара = один номер Camelot)', () => {
    for (let n = 1; n <= 12; n++) {
      const major = openKeyToCamelot(`${n}d`);
      const minor = openKeyToCamelot(`${n}m`);
      expect(major).not.toBeNull();
      expect(minor).not.toBeNull();
      expect(major!.slice(0, -1)).toBe(minor!.slice(0, -1));
    }
  });

  it('регистр и пробелы не ломают', () => {
    expect(openKeyToCamelot(' 2D ')).toBe('9B');
    expect(openKeyToCamelot('11M')).toBe('6A');
  });
});
