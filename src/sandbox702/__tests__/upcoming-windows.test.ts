import { describe, expect, it } from 'vitest';
import {
  SCAN_WINDOW_SEC, mergeNotes, notesInRange, windowIndex, windowRange, windowsFor,
} from '../upcomingWindows';
import type { VocalNote } from '../upcoming-notes';

const n = (startSec: number, endSec: number, midi: number, note: string): VocalNote =>
  ({ startSec, endSec, midi, note, depth: 0.1 });

describe('upcomingWindows · разбор по требованию (правка 902)', () => {
  it('окно = 8 с, индекс и границы сходятся', () => {
    expect(SCAN_WINDOW_SEC).toBe(8);
    expect(windowIndex(0)).toBe(0);
    expect(windowIndex(7.9)).toBe(0);
    expect(windowIndex(8)).toBe(1);
    expect(windowRange(2)).toEqual({ fromSec: 16, toSec: 24 });
  });

  it('для позиции 46 с и 6 с вперёд нужно ровно окно 5 и 6', () => {
    // 46 − 0.6 = 45.4 → окно 5 (40..48); 52 → окно 6 (48..56)
    expect(windowsFor(46, 6)).toEqual([5, 6]);
  });

  it('на границе окна список окон пересчитывается честно', () => {
    expect(windowsFor(48, 6)).toEqual([5, 6]);
    // 50 − 0.6 = 49.4 → окно 6; 50 + 6 = 56 → окно 7
    expect(windowsFor(50, 6)).toEqual([6, 7]);
  });

  it('склейка: соседние окна не дублируют и не рвут одну ноту', () => {
    // Нота D4 пересекает границу окна 48 с: разбор с двух сторон даёт
    // перекрывающиеся сегменты — их надо слить в один.
    const a = [n(40, 44, 60, 'C4'), n(44.2, 47.9, 62, 'D4')];
    const b = [n(47.6, 49, 62, 'D4'), n(49.5, 52, 64, 'E4')];
    const merged = mergeNotes(a, b);
    expect(merged.map(x => x.note)).toEqual(['C4', 'D4', 'E4']);
    expect(merged[1].startSec).toBeCloseTo(44.2, 6);
    expect(merged[1].endSec).toBeCloseTo(49, 6);
  });

  it('склейка не сливает разные ноты подряд', () => {
    const merged = mergeNotes([n(40, 41, 60, 'C4')], [n(41.01, 42, 67, 'G4')]);
    expect(merged).toHaveLength(2);
  });

  it('notesInRange берёт только пересекающиеся с окном', () => {
    const notes = [n(38, 39, 60, 'C4'), n(41, 43, 62, 'D4'), n(70, 71, 64, 'E4')];
    expect(notesInRange(notes, 40, 48).map(x => x.note)).toEqual(['D4']);
  });
});
