import type { WindowV2Config } from './types';

/**
 * θ_win = 0.8 — по замеру 902 (16.11, живой CMND песка, 200 кадров/вход):
 * при 1.3 в source='ref' уходит 68 % белого шума, при 0.8 — 0 %;
 * чистый тон 220 Гц = 100 % при обоих. Карта-3 (≈0.8) подтверждена замером.
 * Число провизорное до живого лога (вибрато/дыхание двигают winDepth вверх),
 * но 1.3 заведомо хуже — оставлять его как рабочий порог нельзя.
 */
export const PITCH_V2_CONFIG = {
  thetaWin: 0.8,
  tolerance: 0.10,
  halfLagFloor: 0.30,
  halfLagSpan: 3,
  /** Р4: октавный запас. Полулаг должен быть глубже полного лага минус это. */
  octMargin: 0.02,
  /** Р4: октавный скачок доверяем только при vmass ядра выше порога.
   *  conf:0 / вырожденные кадры ⇒ откат, не скорим. */
  octConfFloor: 0.12,
  windowQuarterTone: Math.pow(2, 0.25),
  frameSize: 2048,
  hop: 512,
  tickMs: 46,
  fmin: 65.4,
  fmax: 1046.5,
  binCents: 10,
  lag: 3,
  absGate: 0.003,
  refHistoryMs: 4000,
  refMaxAgeMs: 500,
} as const;

export const WINDOW_V2_CONFIG: WindowV2Config = {
  thetaWin: PITCH_V2_CONFIG.thetaWin,
  tolerance: PITCH_V2_CONFIG.tolerance,
  halfLagFloor: PITCH_V2_CONFIG.halfLagFloor,
  halfLagSpan: PITCH_V2_CONFIG.halfLagSpan,
  octMargin: PITCH_V2_CONFIG.octMargin,
};
