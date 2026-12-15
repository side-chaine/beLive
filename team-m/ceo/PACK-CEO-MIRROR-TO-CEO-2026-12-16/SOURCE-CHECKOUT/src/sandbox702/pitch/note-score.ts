/**
 * pitch/note-score.ts — метрика приёмки «попал / мимо» (702, 16.11).
 *
 * Чистый модуль: ни DOM, ни сторы, ни файлы 902. Вход — уже посчитанные
 * ноты стема и кадры микрофона в контент-времени. Единственная роль —
 * превратить их в воспроизводимые числа, чтобы «прод-готово» не зависело
 * от субъективного F5.
 *
 * Дефиниции согласованы с 902 (BRIEF-4 §3):
 *  hitPct              — доля кадров |cents| ≤ 25 ВНУТРИ ноты;
 *  timeInTunePct       — доля кадров |cents| ≤ 25 среди ЗВУЧАЩИХ (rms ≥ gate);
 *  octaveMismatchPct   — доля нот, где спетая октава отличается на 12±1 пт;
 *  splitNotesPct       — доля нот с split ≥ 0.4 (фрай, НЕ ошибка).
 *
 * scoreMode разделяет две роли по BRIEF-4 §2:
 *  - цель показа              — строгая октава (note.midi);
 *  - оценка попадания         — класс высоты + отдельный octaveMismatch.
 * Поэтому hitPct считается по классу, а октавное расхождение показывается
 * отдельной строкой.
 */

export const HIT_CENTS = 25;
export const SPLIT_THRESHOLD = 0.4;
export const DEFAULT_RMS_GATE = 0.003;
const MIN_FRAMES_FOR_HIT = 2;
const OCTAVE_MIN = 11;
const OCTAVE_MAX = 13;

export interface ScoreNote {
  midi: number;
  startSec: number;
  endSec: number;
  /** 0…1, фрай; не ошибка, отдельная строка отчёта. */
  split?: number;
  /** Подсказка аналайзера; в скоринг не влияет. */
  octFlag?: 'clean' | 'amb';
}

export interface ScoreFrame {
  /** контент-время кадра, секунды; та же база, что у нот стема. */
  timeSec: number;
  /** дробный MIDI из движка (не округлять!). */
  midi: number | null;
  /** отклонение от неизвестной ноты; если есть, предпочитаем midi. */
  cents?: number | null;
  rms?: number;
}

export interface NoteScore {
  midi: number;
  startSec: number;
  endSec: number;
  /** доля кадров в строю, 0…1; null, если кадров < 2. */
  hitPct: number | null;
  /** средний |cents| по кадрам ноты. */
  centsAvg: number | null;
  /** 95-й перцентиль |cents|. */
  centsP95: number | null;
  /** спетая октава отличается на 12±1 пт. */
  octaveMismatch: boolean;
  /** фрай ≥ 0.4; не ошибка. */
  split: boolean;
  frames: number;
}

export interface TrackScore {
  noteHitPct: number | null;
  timeInTunePct: number | null;
  octaveMismatchPct: number;
  splitNotesPct: number;
  notes: NoteScore[];
  scoredNotes: number;
  totalNotes: number;
}

function p95(values: number[]): number | null {
  if (!values.length) {return null;}
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1);
  return sorted[idx];
}

function mean(values: number[]): number | null {
  if (!values.length) {return null;}
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Знак не важен: всегда модуль отклонения от центра ноты. */
function centsAbs(frame: ScoreFrame, noteMidi: number): number | null {
  const fromCents = frame.cents;
  if (fromCents !== null && fromCents !== undefined && Number.isFinite(fromCents)) {
    return Math.abs(fromCents);
  }
  if (frame.midi === null || !Number.isFinite(frame.midi)) {return null;}
  // Класс высоты: разница по модулю 12, приведённая к [-6, +6].
  let d = (frame.midi - noteMidi) * 100;
  d = ((d + 600) % 1200 + 1200) % 1200 - 600;
  return Math.abs(d);
}

/** Октавное расхождение: 11…13 полутонов, отдельно от попадания в класс. */
function octaveDiffers(frame: ScoreFrame, noteMidi: number): boolean {
  if (frame.midi === null || !Number.isFinite(frame.midi)) {return false;}
  const d = Math.round(frame.midi - noteMidi);
  return Math.abs(d) >= OCTAVE_MIN && Math.abs(d) <= OCTAVE_MAX;
}

export function scoreNote(
  note: ScoreNote,
  frames: ScoreFrame[],
  hitCents: number = HIT_CENTS,
): NoteScore {
  const inside = frames.filter(
    f => f.timeSec >= note.startSec && f.timeSec <= note.endSec,
  );
  const abs = inside
    .map(f => centsAbs(f, note.midi))
    .filter((v): v is number => v !== null);
  const hits = abs.filter(v => v <= hitCents).length;
  const octaves = inside.filter(f => octaveDiffers(f, note.midi)).length;
  return {
    midi: note.midi,
    startSec: note.startSec,
    endSec: note.endSec,
    hitPct: abs.length >= MIN_FRAMES_FOR_HIT ? hits / abs.length : null,
    centsAvg: mean(abs),
    centsP95: p95(abs),
    octaveMismatch: inside.length > 0 && octaves / inside.length > 0.5,
    split: (note.split ?? 0) >= SPLIT_THRESHOLD,
    frames: abs.length,
  };
}

export function scoreTrack(
  notes: ScoreNote[],
  frames: ScoreFrame[],
  opts: { hitCents?: number; rmsGate?: number } = {},
): TrackScore {
  const hitCents = opts.hitCents ?? HIT_CENTS;
  const rmsGate = opts.rmsGate ?? DEFAULT_RMS_GATE;
  const scored = notes.map(n => scoreNote(n, frames, hitCents));

  // noteHitPct — взвешивание по длительности: длинная нота весит больше.
  let weightSum = 0;
  let hitSum = 0;
  for (let i = 0; i < scored.length; i++) {
    const s = scored[i];
    if (s.hitPct === null) {continue;}
    const dur = Math.max(0, notes[i].endSec - notes[i].startSec);
    weightSum += dur;
    hitSum += dur * s.hitPct;
  }

  // timeInTunePct — среди ЗВУЧАЩИХ кадров, по ближайшей ноте трека.
  const sounding = frames.filter(
    f => (f.rms ?? 0) >= rmsGate,
  );
  const inTune = sounding.filter(f => {
    if (!notes.length) {return false;}
    let nearest = notes[0];
    let best = Infinity;
    for (const n of notes) {
      const d = f.timeSec < n.startSec ? n.startSec - f.timeSec
        : f.timeSec > n.endSec ? f.timeSec - n.endSec : 0;
      if (d < best) {best = d; nearest = n;}
    }
    const c = centsAbs(f, nearest.midi);
    return c !== null && c <= hitCents;
  }).length;

  const mismatch = scored.filter(s => s.octaveMismatch).length;
  const split = scored.filter(s => s.split).length;
  return {
    noteHitPct: weightSum > 0 ? hitSum / weightSum : null,
    timeInTunePct: sounding.length ? inTune / sounding.length : null,
    octaveMismatchPct: notes.length ? mismatch / notes.length : 0,
    splitNotesPct: notes.length ? split / notes.length : 0,
    notes: scored,
    scoredNotes: scored.filter(s => s.hitPct !== null).length,
    totalNotes: notes.length,
  };
}

/** Прямой аналог hitRatio из RollCanvas — для сверки цифр 1:1. */
export function hitRatioForNote(
  note: ScoreNote,
  frames: ScoreFrame[],
  hitCents: number = HIT_CENTS,
): number | null {
  return scoreNote(note, frames, hitCents).hitPct;
}
