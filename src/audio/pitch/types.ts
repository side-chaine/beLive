/* ── Messages: Worklet → Main ────────────────────── */
export type WorkletMessage =
  | {
      type: 'pitch';
      frequency: number;
      confidence: number;
      rms: number;
      midi: number;
      timestamp: number;
      /** SUB score 0..1 (growl/false-cord family) */
      subScore?: number;
      /** NOISE score 0..1 (scream/rasp), works without pitch */
      noiseScore?: number;
      /** TASK A: слышимое время кадра (AudibleClock), не ctx.currentTime. */
      tAudible?: number;
      /** TASK A: накопленный счётчик VAD-отсеянных кадров. */
      gatedFrames?: number;
    }
  | { type: 'silence'; rms: number; tAudible?: number; gatedFrames?: number }
  | { type: 'no_pitch'; rms: number; noiseScore?: number; tAudible?: number; gatedFrames?: number }
  | { type: 'ready'; tAudible?: number; gatedFrames?: number };

/* ── Messages: Main → Worklet ────────────────────── */
export type EngineToWorkletMessage =
  | {
      type: 'config';
      threshold?: number;
      noiseGate?: number;
      medianWindow?: number;
      rangeLow?: number;
      rangeHigh?: number;
    }
  | { type: 'reset' };

/* ── Ring Buffer entry ───────────────────────────── */
export interface PitchSample {
  frequency: number;
  midi: number;
  confidence: number;
  timestamp: number;
}

/* ── Scoring thresholds (cents) ──────────────────── */
export const SCORE = {
  PERFECT: 10,
  GREAT: 25,
  OK: 50,
} as const;

/* ── TRUE-METRICS (TASK A) ───────────────────────── */
/** Гистерезис VAD: вход в «поёт», выход из «поёт». Не смешивать с singing-порогом. */
export const VAD_GATE = 0.012;
export const VAD_EXIT_GATE = 0.008;
/** Знаменатель refCovSinging / isScoreable. Отдельная колонка, не VAD. */
export const SINGING_GATE = 0.05;
/** Бимодальный confidence: ниже — unconfirmed, не blind. */
export const CONF_MIN = 0.5;
/** Сетка полутона; cents меряется от ближайшего полутона, span = 100 ¢. */
export const CHANCE_SPAN_CENTS = 100;
export const HIT25_CENTS = SCORE.GREAT;
export const HIT50_CENTS = SCORE.OK;

/* ── Helpers ─────────────────────────────────────── */
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function midiToNote(midi: number): string {
  const r = Math.round(midi);
  return `${NOTES[((r % 12) + 12) % 12]}${Math.floor(r / 12) - 1}`;
}

/**
 * ⚠️ CHANCE-METRIC: расстояние до БЛИЖАЙШЕГО полутона, не до целевой ноты.
 * Для равномерной высоты P(|c| ≤ 25) = 0.51 (из-за Math.round), P(|c| ≤ 50) = 1.
 * Оставлено для legacy UI. Для зачёта — errCentsVsRef + ReferenceService.
 */
export function midiToCents(midi: number): number {
  return Math.round((midi - Math.round(midi)) * 100);
}

/** Знаковая ошибка relative to target MIDI (с учётом выбранной политики октавы). */
export function errCentsVsRef(micMidi: number, refMidi: number): number {
  return (micMidi - refMidi) * 100;
}

/** Дробный MIDI из Гц: 69 + 12·log2(f/440). */
export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

/** Обратный перевод для экспорта/визуала. */
export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
