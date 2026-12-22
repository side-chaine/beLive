/**
 * Camelot-ключи: единая точка «строка ключа → Camelot» (C1.1-prep).
 *
 * Формы входа:
 *  - длинная:     'G minor' / 'G major'   → keyToCamelot (24 тональности + энгармоники)
 *  - короткая:    'Gm' / 'G' / 'F#m' / 'Bb' (key_of от GetSongBPM, запись музыкантов)
 *  - Open Key:    '11m' / '2d'            → openKeyToCamelot
 *  - Camelot-код: '9B'                    → normalizeCamelot
 */

import { keyToCamelot } from '../services/audio-analysis.service';
import { openKeyToCamelot } from '../services/track-meta.service';

export type CamelotKey = `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}${'A' | 'B'}`;

const CAMELOT_RE = /^(1[0-2]|[1-9])([AB])$/;
const OPEN_KEY_RE = /^(1[0-2]|[1-9])[dm]$/i;
const KEY_RE = /^([A-Ga-g][#b]?)\s*(minor|min|maj|major|m)?$/i;

/** '9b' → '9B'; невалидный ввод → null. */
export function normalizeCamelot(raw: string | null | undefined): CamelotKey | null {
  if (typeof raw !== 'string') {return null;}
  const s = raw.trim().toUpperCase();
  return CAMELOT_RE.test(s) ? (s as CamelotKey) : null;
}

/** 'G minor' | 'Gm' | 'G' | 'F#m' | '2d' | '11m' → Camelot; иначе null. */
export function parseKeyToCamelot(raw: string | null | undefined): CamelotKey | null {
  if (typeof raw !== 'string') {return null;}
  const s = raw.trim();
  if (!s) {return null;}

  if (OPEN_KEY_RE.test(s)) {return normalizeCamelot(openKeyToCamelot(s));}

  const match = KEY_RE.exec(s);
  if (match) {
    const root = match[1][0].toUpperCase() + match[1].slice(1);
    const q = (match[2] ?? '').toLowerCase();
    const quality = q === 'm' || q === 'min' || q === 'minor' ? 'minor' : 'major';
    const viaKey = keyToCamelot(`${root} ${quality}`);
    if (viaKey) {return normalizeCamelot(viaKey);}
  }

  return normalizeCamelot(keyToCamelot(s));
}

export interface KeyCarrier {
  key?: string | null;
  camelot?: string | null;
}

/**
 * Тональность трека для индекса/круга. Приоритет (решение OWNER 21.12):
 * 1) derived-from-key (key → Camelot); 2) сохранённый camelot; иначе null.
 */
export function resolveTrackCamelot(meta: KeyCarrier | null | undefined): CamelotKey | null {
  if (!meta) {return null;}
  return parseKeyToCamelot(meta.key) ?? normalizeCamelot(meta.camelot);
}
