/**
 * 702 · песок · порт канона из 702-pitch-FINAL/prototype/src/detectors/yin-core.ts.
 * Отличия от прототипа: D-17-B (d(τ) всегда от τ=1; tauMin — только граница
 * поиска) и floor₀ = 1e-4 (P2 канона). Всё остальное байт-в-байт.
 */

export interface YinFrame {
  /** cumulative mean normalized difference d'(tau), index = tau */
  cmnd: Float32Array;
  tauMin: number;
  tauMax: number;
}

const FLOOR_0 = 1e-4;

export function computeCmnd(frame: Float32Array, tauMax: number, tauMin = 1): YinFrame {
  const N = frame.length;
  const T = Math.min(tauMax, N - 1);
  const d = new Float32Array(T + 1);
  const W = N - T;
  // D-17-B: d(τ) считаем ВСЕГДА от τ=1. tauMin — только граница поиска,
  // а не граница накопления (иначе кумулятив идёт по нулям → не-CMND).
  for (let tau = 1; tau <= T; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = frame[i] - frame[i + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  const cmnd = new Float32Array(T + 1);
  let run = 0;
  cmnd[0] = 1;
  for (let tau = 1; tau <= T; tau++) {
    const safe = Math.max(d[tau], FLOOR_0);
    run += safe;
    cmnd[tau] = run > 0 ? (safe * tau) / run : 1;
  }
  return { cmnd, tauMin, tauMax: T };
}

/** parabolic refinement around integer tau using cmnd values */
export function parabolicTau(cmnd: Float32Array, tau: number): number {
  if (tau <= 1 || tau >= cmnd.length - 1) {return tau;}
  const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
  const denom = 2 * (2 * s1 - s2 - s0);
  if (denom === 0) {return tau;}
  const delta = (s2 - s0) / denom;
  return tau + Math.max(-1, Math.min(1, delta));
}

/** all local minima of CMND below maxDepth, sorted by tau ascending */
export function allDips(cmnd: Float32Array, tauMin: number, tauMax: number, maxDepth = 1.0): number[] {
  const dips: number[] = [];
  for (let tau = Math.max(2, tauMin + 1); tau < tauMax; tau++) {
    if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < maxDepth) {
      dips.push(tau);
    }
  }
  return dips;
}

export function rms(frame: Float32Array): number {
  let s = 0;
  for (let i = 0; i < frame.length; i++) {s += frame[i] * frame[i];}
  return Math.sqrt(s / frame.length);
}
