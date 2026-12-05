import { PITCH_V2_CONFIG, WINDOW_V2_CONFIG } from './config';
import { parabolicTau } from './yin-core';
import type { PitchSource, WindowV2Config, WindowV2Result } from './types';

/**
 * «Окно v2» — чистая функция, HANDOFF-702 §3.2. В прототипе её НЕ было:
 * пикер жил внутри refwin.ts. Здесь он вынесен в модуль и принимает
 * готовый массив CMND от движка (доп. стоимость CMND = 0).
 *
 *  a) первый (минимальный τ) локальный минимум в допуске depth_min + tol;
 *  b) pick в 1–2 лагах от границы ⇒ source='blind' (истина вне окна);
 *  c) полулаг: min CMND на [τ/2 ± 3]. Октава ВВЕРХ ТОЛЬКО если этот провал
 *     СТРОГО глубже полного лага (halfDepth < depth − octMargin) И сам по себе
 *     реален (≤ halfLagFloor). Иначе «полулаг» — 2-я гармоника ⇒ ложный скачок.
 *  d) depth > θ_win ⇒ source='none' («не знаю», а не «ноль»).
 */
export function pickWindowV2(
  cmnd: Float32Array,
  refHz: number | null,
  sampleRate: number,
  cfg: WindowV2Config = WINDOW_V2_CONFIG,
): WindowV2Result {
  const quarter = PITCH_V2_CONFIG.windowQuarterTone;

  if (!refHz || refHz <= 0 || cmnd.length < 8) {
    return {
      f0: 0,
      source: 'blind',
      octUp: false,
      winDepth: Number.POSITIVE_INFINITY,
      unconfirmed: true,
      pickTau: -1,
      edge: false,
      halfDepth: Number.POSITIVE_INFINITY,
      halfTau: -1,
      halfF0: 0,
      pickedF0: 0,
      refHz: refHz ?? null,
    };
  }

  // ±300¢ по лагам: высокая частота = маленький τ.
  const lo = Math.max(2, Math.floor(sampleRate / (refHz * quarter)));
  const hi = Math.min(cmnd.length - 3, Math.ceil((sampleRate * quarter) / refHz));
  if (lo >= hi) {
    return {
      f0: 0, source: 'blind', octUp: false,
      winDepth: Number.POSITIVE_INFINITY, unconfirmed: true,
      pickTau: -1, edge: false,       halfDepth: Number.POSITIVE_INFINITY,
      halfTau: -1, halfF0: 0, pickedF0: 0, refHz,
    };
  }

  let bt = lo;
  for (let t = lo; t <= hi; t++) {
    if (cmnd[t] < cmnd[bt]) {bt = t;}
  }
  const depthMin = cmnd[bt];

  // (a) tolerance-rule: первый локальный минимум, не глубже depth_min + tol.
  let pick = bt;
  for (let t = lo + 1; t < hi; t++) {
    if (cmnd[t] <= depthMin + cfg.tolerance
      && cmnd[t] <= cmnd[t - 1]
      && cmnd[t] <= cmnd[t + 1]) {
      pick = t;
      break;
    }
  }
  const depth = cmnd[pick];

  // (b) истина вне окна: дип прижался к краю.
  const edge = pick <= lo + 1 || pick >= hi - 1;

  // (c) проверка полулага — ловит певца на октаву ВЫШЕ эталона.
  const halfCenter = Math.round(pick / 2);
  let halfTau = halfCenter;
  let halfDepth = Number.POSITIVE_INFINITY;
  const hLo = Math.max(2, halfCenter - cfg.halfLagSpan);
  const hHi = Math.min(cmnd.length - 2, halfCenter + cfg.halfLagSpan);
  for (let t = hLo; t <= hHi; t++) {
    if (cmnd[t] < halfDepth) {halfDepth = cmnd[t]; halfTau = t;}
  }
  // Р4: октава ВВЕРХ только если полулаг — подлинный фундаментал, т.е. его
  // CMND СТРОГО глубже полного лага (иначе это 2-я гармоника эталона, и
  // «октавный» скачок — ложный). + полулаг сам должен быть реальным провалом.
  const octUp = halfDepth < depth - cfg.octMargin && halfDepth <= cfg.halfLagFloor;
  const halfF0 = sampleRate / parabolicTau(cmnd, halfTau);
  const pickedF0 = sampleRate / parabolicTau(cmnd, pick);
  const f0 = octUp ? halfF0 : pickedF0;

  // (d) voicing. Порядок важен: сначала «вне окна», потом порог глубины.
  let source: PitchSource;
  if (edge) {source = 'blind';}
  else if (depth > cfg.thetaWin) {source = 'none';}
  else {source = 'ref';}

  return {
    f0: source === 'none' ? 0 : f0,
    source,
    octUp,
    winDepth: depth,
    unconfirmed: source !== 'ref',
    pickTau: pick,
    edge,
    halfDepth,
    halfTau,
    halfF0,
    pickedF0,
    refHz,
  };
}
