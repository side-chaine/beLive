import { describe, it, expect } from 'vitest';
import { trackStats, formatLastDay } from '../aggregate';
import { shiftDay, localDay } from '../date';
import type { PassRecord, SessionRecord } from '../types';

const session = (over: Partial<SessionRecord>): SessionRecord => ({
  id: 's1', kind: 'session', at: 0, day: '2026-12-20', ownerId: 'guest', startedAt: 0, endedAt: 0,
  lastSeenAt: 0, pausedMs: 0, durationMs: 0, status: 'ended', trackId: '7', trackTitle: 'A',
  trackArtist: 'B', scenarioId: null, blockId: null, blockType: null, label: null, passes: 0,
  rateStart: 1, rateEnd: 1, ...over,
});
const pass = (over: Partial<PassRecord>): PassRecord => ({
  id: 'p1', kind: 'pass', at: 0, day: '2026-12-20', ownerId: 'guest', sessionId: 's1',
  blockId: 'b1', blockType: 'text', passIndex: 1, rate: 1, label: null, ...over,
});

describe('C2 P2 · trackStats / formatLastDay', () => {
  it('минуты/прогоны/последний раз: сценарная (passes) + репетиция ≥60с', () => {
    const sessions = [
      session({ id: 's1', durationMs: 120_000, passes: 2, endedAt: 1000 }),
      session({ id: 's2', source: 'rehearsal', durationMs: 90_000, passes: 0, reachedFull: true, endedAt: 3000 }),
      session({ id: 's3', source: 'rehearsal', durationMs: 30_000, passes: 0, endedAt: 5000 }),
    ];
    const st = trackStats(sessions, [], '7', []);
    expect(st.minutes).toBe(4); // (120+90)/60
    expect(st.runs).toBe(2);
    expect(st.lastAt).toBe(3000);
    expect(st.lastDay).toBe(localDay(new Date(3000)));
    expect(st.blocksTotal).toBe(0);
    expect(st.blocksDone).toBeNull();
  });

  it('пустой журнал → нули; другой трек не считается', () => {
    expect(trackStats([], [], '7', [])).toMatchObject({ minutes: 0, runs: 0, lastAt: null, lastDay: null, blocksDone: null, blocksTotal: 0 });
    const st = trackStats([session({ trackId: '8', passes: 1, durationMs: 60_000 })], [], '7', []);
    expect(st.minutes).toBe(0);
  });

  it('блоки: rate 1.0 освоен, 0.95 нет; только pass\'ы учитываемых сессий', () => {
    const sessions = [session({ id: 's1', passes: 2 })];
    const passes = [
      pass({ id: 'p1', blockId: 'b1', rate: 1.0, sessionId: 's1' }),
      pass({ id: 'p2', blockId: 'b2', rate: 0.95, sessionId: 's1' }),
      pass({ id: 'p3', blockId: 'b3', rate: 1.0, sessionId: 'sX' }),
    ];
    const st = trackStats(sessions, passes, '7', [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }]);
    expect(st.blocksTotal).toBe(3);
    expect(st.blocksDone).toBe(1);
  });

  it('legacy без source: сценарная по passes; cancelled/open не считаются', () => {
    const st = trackStats([
      session({ id: 's1', passes: 1, durationMs: 60_000 }),
      session({ id: 's2', status: 'cancelled', passes: 3, durationMs: 60_000 }),
      session({ id: 's3', status: 'open', passes: 1, durationMs: 60_000 }),
    ], [], '7', []);
    expect(st.minutes).toBe(1);
    expect(st.runs).toBe(1);
  });

  it('formatLastDay: сегодня/вчера/DD.MM', () => {
    const now = new Date(2026, 11, 22, 12).getTime();
    const today = localDay(new Date(now));
    expect(formatLastDay(today, now)).toBe('сегодня');
    expect(formatLastDay(shiftDay(today, -1), now)).toBe('вчера');
    expect(formatLastDay('2020-03-05', now)).toBe('05.03');
  });
});
