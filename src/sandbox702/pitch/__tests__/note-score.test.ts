import { describe, expect, it } from 'vitest';
import {
  HIT_CENTS,
  hitRatioForNote,
  scoreNote,
  scoreTrack,
  type ScoreFrame,
  type ScoreNote,
} from '../note-score';

const note = (over: Partial<ScoreNote> = {}): ScoreNote => ({
  midi: 61,
  startSec: 0,
  endSec: 1,
  ...over,
});

const frame = (timeSec: number, midi: number, rms = 0.1): ScoreFrame => ({
  timeSec,
  midi,
  rms,
});

describe('note-score · метрика приёмки', () => {
  it('hitPct = доля кадров |cents| ≤ 25 внутри ноты', () => {
    const n = note();
    // 61 — центр; 61.1 = +10 ¢ (попал), 61.4 = +40 ¢ (мимо).
    const frames = [frame(0.1, 61), frame(0.3, 61.1), frame(0.5, 61.4), frame(0.7, 61.2)];
    const s = scoreNote(n, frames);
    expect(s.hitPct).toBeCloseTo(0.75, 5);
    expect(s.frames).toBe(4);
    expect(s.centsAvg).toBeCloseTo(17.5, 4);
  });

  it('кадры вне ноты не влияют на её оценку', () => {
    const n = note();
    const frames = [
      frame(-1, 40, 0.1),
      frame(0.2, 61),
      frame(0.4, 61),
      frame(2, 40, 0.1),
    ];
    expect(scoreNote(n, frames).hitPct).toBe(1);
    expect(hitRatioForNote(n, frames)).toBe(1);
  });

  it('меньше двух кадров ⇒ hitPct=null, а не ложные 0/100 %', () => {
    expect(scoreNote(note(), [frame(0.5, 61)]).hitPct).toBeNull();
    expect(scoreNote(note(), []).hitPct).toBeNull();
  });

  it('октавное расхождение не портит попадание по классу', () => {
    const n = note();
    // 73 = 61 + 12 пт — тот же класс, но октава выше.
    const frames = [frame(0.2, 73), frame(0.4, 73), frame(0.6, 73)];
    const s = scoreNote(n, frames);
    expect(s.hitPct).toBe(1);
    expect(s.octaveMismatch).toBe(true);
  });

  it('фрай ≠ ошибка: split ≥ 0.4 отдельной строкой', () => {
    const frames = [frame(0.2, 61), frame(0.4, 61)];
    const clean = scoreNote(note({ split: 0.1 }), frames);
    const growl = scoreNote(note({ split: 0.6 }), frames);
    expect(clean.split).toBe(false);
    expect(growl.split).toBe(true);
    expect(growl.hitPct).toBe(1);
  });

  it('noteHitPct взвешен по длительности', () => {
    const notes = [note({ startSec: 0, endSec: 3 }), note({ startSec: 4, endSec: 4.5 })];
    // длинная нота: 3/4 кадров в строю; короткая: 0/2.
    const frames = [
      frame(0.5, 61), frame(1, 61), frame(1.5, 61), frame(2, 61.4),
      frame(4.1, 62.4), frame(4.2, 62.5),
    ];
    const t = scoreTrack(notes, frames);
    // (3 с × 0.75 + 0.5 с × 0) / 3.5 с = 0.642857…
    expect(t.noteHitPct).toBeCloseTo(0.642857, 5);
    expect(t.scoredNotes).toBe(2);
  });

  it('timeInTunePct считает только звучащие кадры', () => {
    const n = note({ startSec: 0, endSec: 2 });
    const frames = [
      frame(0.2, 61, 0.1), frame(0.4, 61.4, 0.1), frame(0.6, 61, 0),
      frame(0.8, 61, 0),
    ];
    const t = scoreTrack([n], frames);
    expect(t.timeInTunePct).toBeCloseTo(0.5, 5);
  });

  it('octaveMismatchPct / splitNotesPct — доля нот, а не кадров', () => {
    const notes = [
      note({ startSec: 0, endSec: 1 }),
      note({ startSec: 2, endSec: 3, split: 0.7 }),
      note({ startSec: 4, endSec: 5 }),
      note({ startSec: 6, endSec: 7 }),
    ];
    const frames = [
      frame(0.2, 73), frame(0.4, 73),
      frame(2.2, 61), frame(2.4, 61),
      frame(4.2, 61), frame(4.4, 61),
      frame(6.2, 61), frame(6.4, 61),
    ];
    const t = scoreTrack(notes, frames);
    expect(t.octaveMismatchPct).toBeCloseTo(0.25, 5);
    expect(t.splitNotesPct).toBeCloseTo(0.25, 5);
  });

  it('пустые входы не дают NaN', () => {
    const t = scoreTrack([], []);
    expect(t.noteHitPct).toBeNull();
    expect(t.timeInTunePct).toBeNull();
    expect(t.octaveMismatchPct).toBe(0);
    expect(t.splitNotesPct).toBe(0);
  });

  it('число 25 ¢ живёт одной константой', () => {
    expect(HIT_CENTS).toBe(25);
    const frames = [frame(0.2, 61.24), frame(0.4, 61.26)];
    expect(scoreNote(note(), frames, 25).hitPct).toBe(0.5);
  });
});
