import { describe, expect, it } from 'vitest';
import {
  KEY_LAYOUT, LAYERS, inCSharpMinor, keyOpacity,
} from '../PianoKeyboardS702';

describe('PianoKeyboardS702 · C♯ Minor (12A)', () => {
  it('гамма C♯ D♯ E F♯ G♯ A B — в тональности', () => {
    for (const n of ['C#', 'D#', 'E', 'F#', 'G#', 'A', 'B']) {
      expect(inCSharpMinor(`${n}4`)).toBe(true);
    }
  });

  it('хроматические C D F G A♯ — вне гаммы', () => {
    for (const n of ['C', 'D', 'F', 'G', 'A#']) {
      expect(inCSharpMinor(`${n}4`)).toBe(false);
    }
  });

  it('октава не влияет на принадлежность к гамме', () => {
    expect(inCSharpMinor('F#3')).toBe(true);
    expect(inCSharpMinor('F#6')).toBe(true);
    expect(inCSharpMinor('C2')).toBe(false);
  });
});

describe('Клавиатура: инварианты, которые ломались (правка 902)', () => {
  it('диапазон C2…C6: 29 белых и 20 чёрных клавиш', () => {
    expect(KEY_LAYOUT.whites).toHaveLength(29);
    expect(KEY_LAYOUT.blacks).toHaveLength(20);
    expect(KEY_LAYOUT.whites[0].id).toBe('C2');
    expect(KEY_LAYOUT.whites.at(-1)!.id).toBe('C6');
  });

  it('чёрная клавиша ВСЕГДА выше подсветки белой (иначе обрезается)', () => {
    expect(LAYERS.black).toBeGreaterThan(LAYERS.highlightWhite);
    expect(LAYERS.highlightBlack).toBeGreaterThan(LAYERS.black);
  });

  it('клавиша не гасится прозрачностью: keyOpacity() === 1 для всех', () => {
    expect(keyOpacity()).toBe(1);
    for (const k of [...KEY_LAYOUT.whites, ...KEY_LAYOUT.blacks]) {
      expect(keyOpacity()).toBe(1);
      expect(k.width).toBeGreaterThan(0);
    }
  });

  it('чёрные клавиши стоят между белыми и не выходят за край', () => {
    for (const b of KEY_LAYOUT.blacks) {
      const overlapping = KEY_LAYOUT.whites.filter(
        w => w.left < b.left + b.width && b.left < w.left + w.width,
      );
      expect(overlapping.length).toBe(2);
      expect(b.octave).toBeGreaterThanOrEqual(2);
      expect(b.octave).toBeLessThanOrEqual(5);
    }
  });

  it('белые клавиши идут без щелей: left(i+1) === left(i)+width', () => {
    for (let i = 1; i < KEY_LAYOUT.whites.length; i++) {
      const prev = KEY_LAYOUT.whites[i - 1];
      const cur = KEY_LAYOUT.whites[i];
      expect(cur.left).toBeCloseTo(prev.left + prev.width, 6);
    }
  });
});
