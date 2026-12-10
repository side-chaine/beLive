// src/sandbox702/pitch/r3-live-cadence.ts · живой mic-каденс R3.
// hop=F=2048 (адаптер берёт buf.length), fixed-lag Viterbi отдаёт кадр n−3.
// Офлайн-hоп 1024 сюда НЕ приходит.
import { PITCH_V2_CONFIG } from './config';

export const R3_LIVE_CADENCE = {
  sampleRateHz: 48000,
  frameSamples: PITCH_V2_CONFIG.frameSize,
  hopSamples: PITCH_V2_CONFIG.frameSize,
  lagFrames: PITCH_V2_CONFIG.lag,
} as const;
