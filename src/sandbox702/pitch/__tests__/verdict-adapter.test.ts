import { describe, expect, it } from 'vitest';
import { verdictOf } from '../verdict-adapter';
import type { CardVerdict } from '../card-params';

function v(over: Partial<CardVerdict> = {}): CardVerdict {
  return { zone: 'in', reason: 'ok', devCents: 0, statCents: 0, n: 7, ...over };
}

describe('verdictOf · F3', () => {
  it('ok + in → in', () => expect(verdictOf(v())).toBe('in'));
  it('ok + above → off', () => expect(verdictOf(v({ zone: 'above' }))).toBe('off'));
  it('ok + below → off', () => expect(verdictOf(v({ zone: 'below' }))).toBe('off'));
  it('ok + unclear → unjudged', () => expect(verdictOf(v({ zone: 'unclear' }))).toBe('unjudged'));
  it('null → unjudged', () => expect(verdictOf(null)).toBe('unjudged'));
  it('не ok → unjudged', () => {
    const reasons = ['pending', 'gap', 'no-pitch', 'no-target', 'not-ref',
      'unconfirmed', 'veto', 'low-conf', 'creak', 'aperiodic', 'octave', 'no-window'] as const;
    for (const reason of reasons) {
      expect(verdictOf(v({ reason }))).toBe('unjudged');
    }
  });
  it('F3 никогда не возвращает near', () => {
    const got = verdictOf(v({ zone: 'above', devCents: 12, statCents: 9 }));
    expect(['in', 'off', 'unjudged']).toContain(got);
  });
});
