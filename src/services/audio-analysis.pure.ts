/**
 * Audio Analysis — чистые помощники (C1.2 ADD11).
 *
 * Используются и main-thread сервисом (fallback), и Web Worker'ом (audio-analysis.worker.ts):
 * никакого DOM/IDB/WASM внутри — только таблица тональностей, энергия/настроение и сборка результата.
 */

import type { AnalysisScope } from '../types/track-meta.types';

export interface AnalysisResult {
  bpm: number;
  key: string | null;
  camelot: string | null;
  energy: number | null;
  danceability: number | null;
  mood: string | null;
  analysedAt: string;
  analysisEngine: string;
  /** C1.2 ADD11: скоуп ('first90s' | 'full'); проставляет buildAnalysisResult; опционален для совместимости моков. */
  analysisScope?: AnalysisScope;
}

/** Частота дискретизации анализа (decode сразу даунсэмплит). */
export const ANALYSIS_SR = 22050;
export const ANALYSIS_ENGINE = '@libraz/libsonare@1.1.0';
/** C1.2 ADD11: авто-анализ берёт первые 90 секунд (≈1.98M сэмплов при 22050 Гц). */
export const AUTO_ANALYSIS_MAX_SECONDS = 90;

// ─── Camelot Wheel Mapping ─────────────────────────────
// Правило: минор = номер параллельного мажора − 3 (mod 12), не просто B→A.
// Старая таблица давала G# minor = 4A вместо 1A (сдвиг +3 по кругу).

export const CAMELOT_MAP: Record<string, string> = {
  'C major': '8B', 'C minor': '5A',
  'C# major': '3B', 'C# minor': '12A',
  'Db major': '3B', 'Db minor': '12A',
  'D major': '10B', 'D minor': '7A',
  'D# major': '5B', 'D# minor': '2A',
  'Eb major': '5B', 'Eb minor': '2A',
  'E major': '12B', 'E minor': '9A',
  'F major': '7B', 'F minor': '4A',
  'F# major': '2B', 'F# minor': '11A',
  'Gb major': '2B', 'Gb minor': '11A',
  'G major': '9B', 'G minor': '6A',
  'G# major': '4B', 'G# minor': '1A',
  'Ab major': '4B', 'Ab minor': '1A',
  'A major': '11B', 'A minor': '8A',
  'A# major': '6B', 'A# minor': '3A',
  'Bb major': '6B', 'Bb minor': '3A',
  'B major': '1B', 'B minor': '10A',
};

export function keyToCamelot(keyName: string): string | null {
  if (CAMELOT_MAP[keyName]) {return CAMELOT_MAP[keyName];}

  const lower = keyName.toLowerCase();
  for (const [k, v] of Object.entries(CAMELOT_MAP)) {
    if (k.toLowerCase() === lower) {return v;}
  }

  if (!lower.includes('minor') && !lower.includes('major')) {
    const majorKey = `${keyName} major`;
    if (CAMELOT_MAP[majorKey]) {return CAMELOT_MAP[majorKey];}
  }

  return null;
}

// ─── Energy Calculation (RMS-based) ─────────────────────

export function computeEnergy(samples: Float32Array): number {
  const len = Math.min(samples.length, 44100 * 30);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sum / len);
  return Math.min(1, Math.max(0, rms * 3.33));
}

// ─── Mood Inference ─────────────────────────────────────

export function inferMood(keyName: string | null, energy: number | null): string | null {
  if (!keyName) {return null;}
  const isMinor = keyName.toLowerCase().includes('minor');
  const isHighEnergy = energy !== null && energy > 0.6;

  if (isMinor && isHighEnergy) {return 'aggressive';}
  if (isMinor && !isHighEnergy) {return 'melancholic';}
  if (!isMinor && isHighEnergy) {return 'energetic';}
  return 'calm';
}

// ─── Scope slice (C1.2 ADD11) ───────────────────────────

/** Срез для скоупа анализа: first90s — первые 90 c (subarray без копии), full — весь трек. */
export function sliceForScope(samples: Float32Array, scope: AnalysisScope): Float32Array {
  if (scope !== 'first90s') {return samples;}
  const max = ANALYSIS_SR * AUTO_ANALYSIS_MAX_SECONDS;
  return samples.length > max ? samples.subarray(0, max) : samples;
}

export interface RawLibsonareResult {
  bpm?: number | null;
  key?: { name?: string | null } | null;
}

/** Собрать AnalysisResult из сырого ответа libsonare.analyze (общий путь: worker и main-fallback). */
export function buildAnalysisResult(
  raw: RawLibsonareResult | null | undefined,
  samples: Float32Array,
  scope: AnalysisScope,
): AnalysisResult | null {
  if (!raw) {return null;}
  const bpm = raw.bpm || 0;
  if (bpm <= 0 || isNaN(bpm)) {return null;}

  const keyName = raw.key?.name || null;
  const camelot = keyName ? keyToCamelot(keyName) : null;
  const energy = computeEnergy(samples);
  const mood = inferMood(keyName, energy);

  return {
    bpm: Math.round(bpm),
    key: keyName,
    camelot,
    energy: Math.round(energy * 100) / 100,
    danceability: null,
    mood,
    analysedAt: new Date().toISOString(),
    analysisEngine: ANALYSIS_ENGINE,
    analysisScope: scope,
  };
}
