import { describe, expect, it } from 'vitest';
import { keyToCamelot } from '../audio-analysis.service';

const MAJOR: ReadonlyArray<readonly [string, string]> = [
  ['C major', '8B'], ['C# major', '3B'], ['D major', '10B'], ['D# major', '5B'],
  ['E major', '12B'], ['F major', '7B'], ['F# major', '2B'], ['G major', '9B'],
  ['G# major', '4B'], ['A major', '11B'], ['A# major', '6B'], ['B major', '1B'],
];
const MINOR: ReadonlyArray<readonly [string, string]> = [
  ['C minor', '5A'], ['C# minor', '12A'], ['D minor', '7A'], ['D# minor', '2A'],
  ['E minor', '9A'], ['F minor', '4A'], ['F# minor', '11A'], ['G minor', '6A'],
  ['G# minor', '1A'], ['A minor', '8A'], ['A# minor', '3A'], ['B minor', '10A'],
];

describe('Camelot wheel — минор = мажор − 3', () => {
  it.each(MAJOR)('%s → %s', (key, expected) => {
    expect(keyToCamelot(key)).toBe(expected);
  });

  it.each(MINOR)('%s → %s', (key, expected) => {
    expect(keyToCamelot(key)).toBe(expected);
  });

  it('регресс: G# minor — это 1A, а не 4A', () => {
    expect(keyToCamelot('G# minor')).toBe('1A');
    expect(keyToCamelot('Ab minor')).toBe('1A');
  });

  it('энгармоника и регистр не ломают конверсию', () => {
    expect(keyToCamelot('g# minor')).toBe('1A');
    expect(keyToCamelot('Bb minor')).toBe('3A');
    expect(keyToCamelot('Eb minor')).toBe('2A');
    expect(keyToCamelot('Gb minor')).toBe('11A');
  });

  it('голое имя без minor/major трактуется как мажор', () => {
    expect(keyToCamelot('C')).toBe('8B');
  });
});
