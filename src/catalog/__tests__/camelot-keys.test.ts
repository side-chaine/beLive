import { describe, expect, it } from 'vitest';
import {
  normalizeCamelot,
  parseKeyToCamelot,
  resolveTrackCamelot,
} from '../camelot-keys';

describe('camelot-keys · parseKeyToCamelot (короткая форма)', () => {
  const SHORT: ReadonlyArray<readonly [string, string]> = [
    ['C', '8B'], ['G', '9B'], ['D', '10B'], ['A', '11B'], ['E', '12B'], ['B', '1B'],
    ['F#', '2B'], ['C#', '3B'], ['Ab', '4B'], ['Eb', '5B'], ['Bb', '6B'], ['F', '7B'],
    ['Am', '8A'], ['Em', '9A'], ['Bm', '10A'], ['F#m', '11A'], ['C#m', '12A'], ['G#m', '1A'],
    ['Ebm', '2A'], ['Bbm', '3A'], ['Fm', '4A'], ['Cm', '5A'], ['Gm', '6A'], ['Dm', '7A'],
  ];

  it.each(SHORT)('%s → %s', (raw, expected) => {
    expect(parseKeyToCamelot(raw)).toBe(expected);
  });

  it('длинная форма и регистр', () => {
    expect(parseKeyToCamelot('G minor')).toBe('6A');
    expect(parseKeyToCamelot('g MINOR')).toBe('6A');
    expect(parseKeyToCamelot('F major')).toBe('7B');
    expect(parseKeyToCamelot('  Am  ')).toBe('8A');
    expect(parseKeyToCamelot('Gmin')).toBe('6A');
    expect(parseKeyToCamelot('Gmaj')).toBe('9B');
  });

  it('Open Key форма', () => {
    expect(parseKeyToCamelot('2d')).toBe('9B');
    expect(parseKeyToCamelot('11m')).toBe('6A');
  });

  it('мусор → null', () => {
    const bad: Array<string | null | undefined> = ['', '   ', 'H', 'Hm', 'zzz', '9B', '13d', null, undefined];
    for (const raw of bad) {
      expect(parseKeyToCamelot(raw)).toBeNull();
    }
  });
});

describe('camelot-keys · normalizeCamelot', () => {
  it('канонизирует регистр и пробелы', () => {
    expect(normalizeCamelot('9b')).toBe('9B');
    expect(normalizeCamelot(' 12a ')).toBe('12A');
  });

  it('невалидные → null', () => {
    expect(normalizeCamelot('13A')).toBeNull();
    expect(normalizeCamelot('0B')).toBeNull();
    expect(normalizeCamelot('9')).toBeNull();
    expect(normalizeCamelot(null)).toBeNull();
  });
});

describe('camelot-keys · resolveTrackCamelot', () => {
  it('derived-from-key приоритетнее сохранённого camelot', () => {
    expect(resolveTrackCamelot({ key: 'Gm', camelot: '3B' })).toBe('6A');
  });

  it('key не распознан → берём camelot', () => {
    expect(resolveTrackCamelot({ key: '???', camelot: '9B' })).toBe('9B');
    expect(resolveTrackCamelot({ key: null, camelot: '9b' })).toBe('9B');
  });

  it('пусто/мусор → null', () => {
    expect(resolveTrackCamelot(null)).toBeNull();
    expect(resolveTrackCamelot({})).toBeNull();
    expect(resolveTrackCamelot({ key: 'zz', camelot: '13X' })).toBeNull();
  });
});
