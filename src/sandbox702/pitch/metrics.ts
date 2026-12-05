import type { PitchFrameV3 } from './types';
import { analyzePitchLog } from './analyze-log';

/**
 * 702 · Р3 · буфер кадров V2 + метрики доли `source`.
 *
 * Адаптер пушит сюда КАЖДЫЙ V3-кадр mic-роли (вокальная роль V3 не строит).
 * React-панель опрашивает getPitchMetrics() раз в 250 мс для живых долей
 * ref/blind/none, а exportPitchLog() отдаёт весь буфер для калибровки θ_win.
 *
 * Память ограничена MAX_FRAMES (кольцо): ~8000 кадров ≈ 6–7 мин при 20 Гц.
 */
const MAX_FRAMES = 8000;

let frames: PitchFrameV3[] = [];

export interface PitchMetrics {
  total: number;
  ref: number;
  blind: number;
  none: number;
  refPct: number;
  blindPct: number;
  nonePct: number;
  octUp: number;
  confAvg: number;
  confMin: number;
}

export function pushPitchFrame(f: PitchFrameV3): void {
  frames.push(f);
  if (frames.length > MAX_FRAMES) {
    frames.splice(0, frames.length - MAX_FRAMES);
  }
}

/** 902 · 19.11 · доступ к кольцу кадров для публикатора визуала (P0). Только чтение. */
export function getPitchFrames(): PitchFrameV3[] {return frames;}

export function resetPitchFrames(): void {
  frames = [];
}

/**
 * Доли source за последние `windowMs` мс (по tContentMs, домен performance.now).
 * Если окно пустое — считаем по всему буферу (например, сразу после переключения).
 */
export function getPitchMetrics(windowMs = 5000): PitchMetrics {
  const now = performance.now();
  const base = frames.filter(f => now - f.tContentMs <= windowMs);
  const sample = base.length ? base : frames;
  const total = sample.length;
  let ref = 0;
  let blind = 0;
  let none = 0;
  let octUp = 0;
  let confSum = 0;
  let confMin = 1;
  for (const f of sample) {
    if (f.source === 'ref') {ref++;}
    else if (f.source === 'blind') {blind++;}
    else {none++;}
    if (f.octUp) {octUp++;}
    confSum += f.conf;
    if (f.conf < confMin) {confMin = f.conf;}
  }
  return {
    total,
    ref,
    blind,
    none,
    refPct: total ? (ref / total) * 100 : 0,
    blindPct: total ? (blind / total) * 100 : 0,
    nonePct: total ? (none / total) * 100 : 0,
    octUp,
    confAvg: total ? confSum / total : 0,
    confMin: total ? confMin : 0,
  };
}

export function exportPitchLog(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: frames.length,
      // Р4: сразу прикладываем диагностику для калибровки θ_win и оценки
      // октавных ошибок — лог самодостаточен, анализ не нужен отдельно.
      report: analyzePitchLog(frames),
      frames,
    },
    null,
    0,
  );
}
