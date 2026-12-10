/**
 * 702 · 21.11 · живой адаптер опорной линии.
 *
 * Канон НЕ меняется: `filterReferenceContour` вызывается как есть из
 * `src/sandbox702/pitch/reference-line.ts` (SHA 55947703…). Этот файл только
 * переводит `Frame[]` полотна в точки канона и переводит результат обратно.
 *
 * Зачем отдельный файл: живой путь публикует сырой f0 движка, в котором
 * октавные/гармонические выбросы дают 563/902 скачка. Линия med7nc убирает
 * одиночные выбросы, НЕ трогая настоящие октавы (unwrap/smart их ломают —
 * KNOWN-FAIL, закрытый Центром_51 и Гвен_52).
 */
import {
  REFERENCE_CANON,
  filterReferenceContour,
  refFramesToPoints,
  type ReferenceFilterOptions,
  type ReferenceSamplePoint,
} from '../../sandbox702/pitch/reference-line';
import type { Frame } from './contract';
import { DEV_DIAGNOSTICS, diagnosticHas } from '../../sandbox702/pitchline/dev-diagnostics';

export type ReferenceLinePath = 'bridge' | 'stem';

export interface ReferenceLineFeedStats {
  /** Что реально ушло в канон: всегда med7, unwrap выключен. */
  mode: string;
  jumpCents: number;
  gapMs: number;
  markerThresholdCents: number;
  framesIn: number;
  framesOut: number;
  voicedIn: number;
  voicedOut: number;
  points: number;
  jumpsBefore: number;
  jumpsAfter: number;
  rejected: number;
  gaps: number;
  elapsedMs: number;
  appliedAt: number;
  source: 'med7nc';
}

export interface ReferenceLineFeedResult {
  frames: Frame[];
  stats: ReferenceLineFeedStats;
  /** t в секундах от начала переданного буфера — для отладки разрывов. */
  gapTimes: number[];
}

/** 600 ¢ — порог, на котором заморожены числа 33/16 и 56/37. */
export const LIVE_REFERENCE_OPTIONS: ReferenceFilterOptions = {
  mode: REFERENCE_CANON.mode,
  jumpCents: 600,
  gapMs: REFERENCE_CANON.gapMs,
  markerThresholdCents: REFERENCE_CANON.markerThresholdCents,
};

let _last: ReferenceLineFeedStats | null = null;
let _feedMs: number | null = null;
let _uiMs: number | null = null;
let _path: ReferenceLinePath | null = null;

const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Сырые кадры эталона → кадры с канонической линией med7nc.
 * Длина и `tContent` НЕ меняются: полотно, швы и якоря остаются на месте.
 */
export function applyReferenceLine(
  frames: readonly Frame[],
  sr: number,
  options: ReferenceFilterOptions = LIVE_REFERENCE_OPTIONS,
): ReferenceLineFeedResult {
  const t0 = nowMs();
  if (frames.length === 0) {
    const stats: ReferenceLineFeedStats = {
      mode: options.mode,
      jumpCents: options.jumpCents ?? 600,
      gapMs: options.gapMs ?? REFERENCE_CANON.gapMs,
      markerThresholdCents: options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents,
      framesIn: 0, framesOut: 0, voicedIn: 0, voicedOut: 0, points: 0,
      jumpsBefore: 0, jumpsAfter: 0, rejected: 0, gaps: 0,
      elapsedMs: +(nowMs() - t0).toFixed(3), appliedAt: Date.now(), source: 'med7nc',
    };
    _last = stats;
    return { frames: [], stats, gapTimes: [] };
  }

  const safeSr = Number.isFinite(sr) && sr > 0 ? sr : 44100;
  const tContent0 = frames[0].tContent;
  const voicedIndex: number[] = [];
  for (let i = 0; i < frames.length; i += 1) {
    if (frames[i].f0Cents !== null && Number.isFinite(frames[i].f0Cents)) { voicedIndex.push(i); }
  }
  const points = refFramesToPoints(frames as Frame[], safeSr, tContent0);
  const res = filterReferenceContour(points, options);

  // gap-маркер стоит ПЕРЕД sample-точкой; его `frame` — индекс в `points`.
  // Выставляем разрыв на первом озвученном кадре после паузы: честный шов,
  // а не «тишина» (voiced сохраняем — звук был, высоты не стали).
  const gapAtPoint = new Set<number>();
  for (let i = 0; i < res.line.length; i += 1) {
    const p = res.line[i];
    const next = res.line[i + 1];
    if (p.gap && next && !next.gap) { gapAtPoint.add(next.frame) }
  }

  const byPoint = res.line.filter((p): p is ReferenceSamplePoint => !p.gap);
  const out: Frame[] = frames.map((f) => ({ ...f }));
  for (let k = 0; k < byPoint.length && k < voicedIndex.length; k += 1) {
    const p = byPoint[k];
    const idx = voicedIndex[p.frame];
    if (idx === undefined) { continue }
    const frame = out[idx];
    if (gapAtPoint.has(p.frame)) {
      frame.f0Cents = null;
      frame.source = 'none';
      frame.vetoReason = 'line-gap';
    } else {
      frame.f0Cents = p.c;
      frame.source = 'ref';
      if (frame.vetoReason === 'line-gap') { frame.vetoReason = null; }
    }
  }

  const stats: ReferenceLineFeedStats = {
    mode: options.mode,
    jumpCents: res.stats.jumpCents,
    gapMs: res.stats.gapMs,
    markerThresholdCents: res.stats.markerThresholdCents,
    framesIn: frames.length,
    framesOut: out.length,
    voicedIn: voicedIndex.length,
    voicedOut: out.filter((f) => f.f0Cents !== null).length,
    points: res.stats.points,
    jumpsBefore: res.stats.jumpsBefore,
    jumpsAfter: res.stats.jumpsAfter,
    rejected: res.stats.rejected,
    gaps: gapAtPoint.size,
    elapsedMs: +(nowMs() - t0).toFixed(3),
    appliedAt: Date.now(),
    source: 'med7nc',
  };
  _last = stats;
  return { frames: out, stats, gapTimes: [...gapAtPoint].map((k) => points[k]?.t ?? 0) };
}

/** Пометить путь и время, затраченное до next paint. Не меняет данные. */
export function markReferenceLineFeed(path: ReferenceLinePath, startedAt: number): void {
  _path = path;
  _feedMs = +(nowMs() - startedAt).toFixed(3);
  if (typeof requestAnimationFrame !== 'function') { return }
  requestAnimationFrame(() => { _uiMs = +(nowMs() - startedAt).toFixed(3) });
}

/** Зонд для браузера: только под `?s702=1`. */
export function installReferenceLineProbe(): void {
  if (typeof window === 'undefined') { return }
  if (!diagnosticHas(DEV_DIAGNOSTICS, new URLSearchParams(window.location.search), 's702')) { return }
  const w = window as unknown as Record<string, unknown>;
  if (w.__s702RefLine) { return }
  // Зонд обязан отвечать объектом сразу: `null` в консоли выглядит как поломка,
  // хотя это просто «кадров эталона ещё не было».
  if (!_last) { applyReferenceLine([], 44100) }
  w.__s702RefLine = {
    stats: (): ReferenceLineFeedStats | null => (_last ? { ..._last } : null),
    feedMs: (): number | null => _feedMs,
    uiMs: (): number | null => _uiMs,
    path: (): ReferenceLinePath | null => _path,
  };
}

export function lastReferenceLineStats(): ReferenceLineFeedStats | null {
  return _last ? { ..._last } : null;
}
