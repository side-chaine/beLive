/**
 * 902 · Ф1.3 · окна разбора вокального стема (чистые функции).
 *
 * Почему окнами, а не «разобрать весь стем сразу»: полный разбор трёхминутного
 * трека — 6.3 с CPU, и первые секунды уходят на начало песни. Певец в этот
 * момент стоит в середине трека и НЕ ВИДИТ предстоящих нот: «иногда пропускает»
 * из отчёта Босса 16.11 — это именно оно. Поэтому разбираем окнами по 8 с,
 * начиная с текущей позиции: нужное окно готово через ~70–140 мс, а не через 6 с.
 */

import type { VocalNote } from './upcoming-notes';

/** Состояние разбора стема для полотна. */
export type ScanStatus =
  | { kind: 'idle' }
  | { kind: 'loading'; pct?: number }
  | { kind: 'ready'; total: number }
  | { kind: 'none'; reason: string };

/** Длина окна разбора, с. */
export const SCAN_WINDOW_SEC = 8;
/** Запас по краям окна: длинная нота не рвётся на границе. */
export const SCAN_PAD_SEC = 0.35;

export function windowIndex(tSec: number): number {
  return Math.floor(Math.max(0, tSec) / SCAN_WINDOW_SEC);
}

/** Окна, которые нужны, чтобы закрыть [now − behind, now + ahead]. */
export function windowsFor(nowSec: number, aheadSec: number, behindSec = 0.6): number[] {
  const from = windowIndex(Math.max(0, nowSec - behindSec));
  const to = windowIndex(nowSec + aheadSec);
  const out: number[] = [];
  for (let i = from; i <= to; i++) {out.push(i);}
  return out;
}

export function windowRange(idx: number): { fromSec: number; toSec: number } {
  return { fromSec: idx * SCAN_WINDOW_SEC, toSec: (idx + 1) * SCAN_WINDOW_SEC };
}

export function notesInRange(notes: VocalNote[], fromSec: number, toSec: number): VocalNote[] {
  return notes.filter(n => n.endSec >= fromSec && n.startSec <= toSec);
}

/**
 * Склейка результатов соседних окон: убираем дубли с перекрытия (запас 0.35 с
 * по краям) и сливаем одну и ту же ноту, разорванную границей окна.
 */
export function mergeNotes(a: VocalNote[], b: VocalNote[]): VocalNote[] {
  const all = [...a, ...b].sort((x, y) => x.startSec - y.startSec || x.endSec - y.endSec);
  const out: VocalNote[] = [];
  for (const n of all) {
    const prev = out[out.length - 1];
    if (prev && prev.midi === n.midi && n.startSec <= prev.endSec + 0.12) {
      out[out.length - 1] = { ...prev, endSec: Math.max(prev.endSec, n.endSec) };
    } else if (prev && n.startSec <= prev.startSec + 0.05 && prev.midi !== n.midi) {
      // дубль того же кадра, но другая нота — оставляем более поздний разбор
      out[out.length - 1] = n;
    } else {
      out.push(n);
    }
  }
  return out;
}

export interface WindowLookup {
  notes: VocalNote[];
  /** Сколько нот реально видно в окне [now, now + ahead]. */
  ahead: number;
  /** Есть ли непросканированное окно в зоне видимости. */
  pending: boolean;
}

export function lookup(notes: VocalNote[], nowSec: number, aheadSec: number, scanned: number[]): WindowLookup {
  const visible = notesInRange(notes, nowSec - 0.15, nowSec + aheadSec);
  const need = windowsFor(nowSec, aheadSec);
  const pending = need.some(i => !scanned.includes(i));
  return {
    notes: visible,
    ahead: visible.filter(n => n.startSec >= nowSec - 0.15).length,
    pending,
  };
}
