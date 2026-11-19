import { PITCH_V2_CONFIG } from './config';
import { RefTrack } from './RefTrack';
import type { PitchV2Context } from './types';

export function createPitchV2Context(): PitchV2Context {
  return {
    refHistory: [],
    // live ≤ ~1.3 шага (запас по джиттеру таймеров); hold ≤ 120 мс (N4).
    refTrack: new RefTrack({ liveMs: 60, holdMs: 120 }),
    thetaWin: PITCH_V2_CONFIG.thetaWin,
    deltaSec: 0,
    tauReactSec: 0,
    frame: 0,
  };
}

/** vocal-адаптер публикует закоммиченный f0 эталона. */
export function pushRef(ctx: PitchV2Context, hz: number, tSec: number): void {
  ctx.refHistory.push({ t: tSec, hz });
  const cutoff = tSec - PITCH_V2_CONFIG.refHistoryMs / 1000;
  while (ctx.refHistory.length > 1 && ctx.refHistory[0].t < cutoff) {
    ctx.refHistory.shift();
  }
}

/**
 * Эталон на момент t_ref. Берём последнюю точку НЕ ПОЗЖЕ t.
 * Если эталон старше refMaxAgeMs — null ⇒ окно уходит в 'blind' / free-sing.
 */
export function refHzAt(ctx: PitchV2Context, tSec: number): number | null {
  const h = ctx.refHistory;
  if (h.length === 0) {return null;}
  const latest = h[h.length - 1];
  if (Math.abs(latest.t - tSec) > PITCH_V2_CONFIG.refMaxAgeMs / 1000) {return null;}
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i].t <= tSec) {return h[i].hz;}
  }
  return h[0].hz;
}
