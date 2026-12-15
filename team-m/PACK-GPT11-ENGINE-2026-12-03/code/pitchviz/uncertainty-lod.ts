// Гвен_52 · R43 FIX-v2 · uncertainty-lod.ts
// MF-6: неопределённость НЕ кодируется альфой линии. Линия всегда α=1 (vocalPx не падает),
//       квантизация живёт в ОТДЕЛЬНОМ слое band со своим ядром и своим ожиданием.
//       Дана аналитическая нижняя граница α для core-детекции — B6 объяснён числом, а не вкусом.
// MF-7: каждое нарушение notAMess — своя красная ветка (checks), чтобы M10/M11/M12/M17 умирали.
// Render-only: partition/coverage/contentHash не трогаются. LOD — параметр вида.

export type UncClass = 'exact' | 'quantized' | 'unknown';
export const uncClass = (u: number): UncClass => (u === 0 ? 'exact' : u === 50 ? 'quantized' : 'unknown');

export type RGB = readonly [number, number, number];
/** Ядро синей вокальной линии — источник B6. */
export const VOCAL_CORE: RGB = [96, 165, 250];
/** Ядро полосы квантизации — отдельный hue, не совпадает с линией и не с C.ref. */
export const BAND_CORE: RGB = [154, 139, 176];
/** Фон полотна: тёмный градиент .03→.12 поверх почти чёрного. */
export const BG_DARK: RGB = [7, 10, 16];
export const BG_LIGHT: RGB = [30, 41, 58];
export const CORE_TOL = 24;

/**
 * Композитинг: out = α·c + (1−α)·bg. Core-детектор с допуском tol ловит пиксель,
 * пока (1−α)·max|c−bg| ≤ tol ⇒ α ≥ 1 − tol / max|c−bg|.
 * Это и есть механизм B6: при α=0.55 ядро выпадает из корзины, vocalPx падает.
 */
export function alphaFloorForCore(color: RGB, bg: RGB, tol: number = CORE_TOL): number {
  const d = Math.max(
    Math.abs(color[0] - bg[0]), Math.abs(color[1] - bg[1]), Math.abs(color[2] - bg[2]),
  );
  return d <= tol ? 0 : 1 - tol / d;
}

/** Доля каналов, остающихся в core-корзине при данной α (0..1). */
export function coreRetention(alpha: number, color: RGB, bg: RGB, tol: number = CORE_TOL): number {
  let hit = 0;
  for (let k = 0; k < 3; k += 1) {
    const out = alpha * color[k] + (1 - alpha) * bg[k];
    if (Math.abs(out - color[k]) <= tol) hit += 1;
  }
  return hit / 3;
}

/** Альфа ЛИНИИ зафиксирована: неопределённость её не модулирует. */
export const LINE_ALPHA = 1;

export interface LodInput {
  widthPx: number;
  heightPx: number;
  spanSec: number;
  dtSec: number;
  rangeCents: number;
  pxPerFrameFloor: number;
  bandPxFloor: number;
}
export interface LodDecision {
  pxPerFrame: number;
  bandPx: number;
  mode: 'band' | 'alpha-only';
  /** линия — всегда 1 */
  alphaExact: number;
  /** альфа ПОЛОСЫ, не линии; обязана быть < 1, иначе слой не отличим от линии */
  alphaQuantized: number;
  lineCore: RGB;
  bandCore: RGB;
}

export const BAND_ALPHA_DEFAULT = 0.55;

export function lodDecide(i: LodInput): LodDecision {
  const frames = i.spanSec / i.dtSec;
  const pxPerFrame = i.widthPx / Math.max(frames, 1e-9);
  const bandPx = 100 * i.heightPx / Math.max(i.rangeCents, 1e-9);
  const band = pxPerFrame >= i.pxPerFrameFloor && bandPx >= i.bandPxFloor;
  return {
    pxPerFrame, bandPx, mode: band ? 'band' : 'alpha-only',
    alphaExact: LINE_ALPHA, alphaQuantized: BAND_ALPHA_DEFAULT,
    lineCore: VOCAL_CORE, bandCore: BAND_CORE,
  };
}

/** M17: α полосы = 1 ⇒ полоса неотличима от линии ⇒ слой не существует. */
export function bandSeparable(d: LodDecision): boolean {
  if (d.alphaQuantized >= 1) return false;
  const dh = Math.max(
    Math.abs(d.lineCore[0] - d.bandCore[0]),
    Math.abs(d.lineCore[1] - d.bandCore[1]),
    Math.abs(d.lineCore[2] - d.bandCore[2]),
  );
  return dh > CORE_TOL;
}

/** T6: отношение vocalPx(α)/vocalPx(1) по всем рядам y. Линия α=1 ⇒ 1.0 в каждом ряду. */
export function vocalPxRatio(rows: readonly RGB[]): number[] {
  return rows.map((bg) => coreRetention(LINE_ALPHA, VOCAL_CORE, bg) / coreRetention(1, VOCAL_CORE, bg));
}

export interface UncBand { t0: number; t1: number; loCents: number; hiCents: number; frames: number }

/** Склейка в ПРОБЕГИ: один прямоугольник на пробег, не на кадр. O(runs). */
export function mergeBands(
  pts: readonly { t: number; v: number; u: number }[], mergeGapSec: number,
): UncBand[] {
  const out: UncBand[] = [];
  let cur: { t0: number; t1: number; lo: number; hi: number; n: number } | null = null;
  const flush = (): void => {
    if (cur) out.push({ t0: cur.t0, t1: cur.t1, loCents: cur.lo - 50, hiCents: cur.hi + 50, frames: cur.n });
    cur = null;
  };
  for (const p of pts) {
    if (uncClass(p.u) !== 'quantized') { flush(); continue; }
    if (cur && p.t - cur.t1 <= mergeGapSec) {
      cur.t1 = p.t; cur.lo = Math.min(cur.lo, p.v); cur.hi = Math.max(cur.hi, p.v); cur.n += 1;
    } else { flush(); cur = { t0: p.t, t1: p.t, lo: p.v, hi: p.v, n: 1 }; }
  }
  flush();
  return out;
}

export interface ReadabilityInput {
  widthPx: number;
  heightPx: number;
  bands: readonly { x0: number; x1: number; y0: number; y1: number }[];
  strokeSegmentsBefore: number;
  strokeSegmentsAfter: number;
  vocalPxBefore: number;
  vocalPxAfter: number;
  refPx: number;
  debugPx: number;
  seamPx: number;
  columnInk: readonly number[];
  /** альфа полосы; M17 ставит 1 и обязан покраснеть */
  bandAlpha: number;
}

export interface ReadChecks {
  overlapOk: boolean;
  bandShareOk: boolean;
  columnInkOk: boolean;
  strokeOk: boolean;
  soloOk: boolean;
  vocalGrowthOk: boolean;
  bandSeparableOk: boolean;
}
export interface Readability {
  bandOverlapMax: number;
  bandPixelShare: number;
  columnInkMax: number;
  strokeUnchanged: boolean;
  soloInterference: number;
  vocalGrowth: number;
  checks: ReadChecks;
  notAMess: boolean;
}

export const READ_LIMITS = {
  overlapMax: 1, bandShare: 0.18, columnInk: 0.35, vocalGrowth: 0.35,
} as const;

export function readability(i: ReadabilityInput): Readability {
  const cols = new Int16Array(Math.max(1, Math.round(i.widthPx)));
  let area = 0;
  for (const b of i.bands) {
    const x0 = Math.max(0, Math.floor(b.x0));
    const x1 = Math.min(cols.length - 1, Math.ceil(b.x1));
    const h = Math.max(0, b.y1 - b.y0);
    for (let x = x0; x <= x1; x += 1) { cols[x] += 1; area += h; }
  }
  let overlapMax = 0;
  for (const c of cols) if (c > overlapMax) overlapMax = c;
  const bandPixelShare = area / Math.max(i.widthPx * i.heightPx, 1);
  const columnInkMax = i.columnInk.length ? Math.max(...i.columnInk) : 0;
  const vocalGrowth = i.vocalPxBefore > 0 ? (i.vocalPxAfter - i.vocalPxBefore) / i.vocalPxBefore : 0;
  const soloInterference = i.refPx + i.debugPx + i.seamPx;
  const strokeUnchanged = i.strokeSegmentsBefore === i.strokeSegmentsAfter;
  const checks: ReadChecks = {
    overlapOk: overlapMax <= READ_LIMITS.overlapMax,
    bandShareOk: bandPixelShare <= READ_LIMITS.bandShare,
    columnInkOk: columnInkMax <= READ_LIMITS.columnInk,
    strokeOk: strokeUnchanged,
    soloOk: soloInterference === 0,
    vocalGrowthOk: vocalGrowth <= READ_LIMITS.vocalGrowth,
    bandSeparableOk: bandSeparable({
      pxPerFrame: 0, bandPx: 0, mode: 'band',
      alphaExact: LINE_ALPHA, alphaQuantized: i.bandAlpha,
      lineCore: VOCAL_CORE, bandCore: BAND_CORE,
    }),
  };
  const notAMess = checks.overlapOk && checks.bandShareOk && checks.columnInkOk
    && checks.strokeOk && checks.soloOk && checks.vocalGrowthOk && checks.bandSeparableOk;
  return {
    bandOverlapMax: overlapMax, bandPixelShare, columnInkMax, strokeUnchanged,
    soloInterference, vocalGrowth, checks, notAMess,
  };
}

/** Минимальный decision-контракт: partition/coverage не импортируются и не меняются. */
export interface RenderDecision {
  inLine: boolean;
  renderState: 'SOLID' | 'DASHED' | 'GREY_BAND' | 'GAP';
}
export interface LinePoint { t: number; state: 'SOLID' | 'DASHED' | 'GREY_BAND' | 'GAP' }
export interface LineSegment { pts: LinePoint[] }
export interface SegResult { segs: LineSegment[]; dots: LinePoint[] }

export interface SoloExpectation { line: number; band: number; grey: number; gap: number; dots: number }
export function expectationFrom(recs: readonly RenderDecision[], sr: SegResult): SoloExpectation {
  let line = 0; let band = 0; let grey = 0; let gap = 0;
  for (const r of recs) {
    if (r.inLine) line += 1;
    else if (r.renderState === 'GREY_BAND') grey += 1;
    else gap += 1;
  }
  return { line, band, grey, gap, dots: sr.dots.length };
}

export interface SoloObservation {
  violetSolidPx: number;
  violetDashedPx: number;
  /** отдельное ядро полосы: MF-6 — полоса не съедает vocalPx */
  bandPx: number;
  greyPx: number;
  gapPx: number;
  dotPx: number;
  orangePx: number;
  bluePx: number;
  marksPx: number;
}
export type SoloVerdict = 'PASS' | 'PASS_EMPTY' | 'FAIL' | 'WAIT';

export function soloVerdict(
  flag: boolean, coverage: number, e: SoloExpectation, o: SoloObservation,
): SoloVerdict {
  if (!flag) return 'WAIT';
  if (coverage === 0) return 'WAIT';
  if (o.orangePx !== 0 || o.bluePx !== 0 || o.marksPx !== 0) return 'FAIL';
  const violet = o.violetSolidPx + o.violetDashedPx;
  if (e.line === 0 && e.band === 0 && e.grey === 0) {
    return violet === 0 && o.bandPx === 0 && o.greyPx === 0 && (e.gap === 0 || o.gapPx > 0)
      ? 'PASS_EMPTY' : 'FAIL';
  }
  if (e.line > 0 && violet === 0) return 'FAIL';
  if (e.band > 0 && o.bandPx === 0) return 'FAIL';
  if (e.band === 0 && o.bandPx > 0) return 'FAIL';
  if (e.grey > 0 && o.greyPx === 0) return 'FAIL';
  if (e.grey === 0 && o.greyPx > 0) return 'FAIL';
  if (e.gap > 0 && o.gapPx === 0) return 'FAIL';
  if (e.dots > 0 && o.dotPx === 0) return 'FAIL';
  return 'PASS';
}

/** Диапазоны по состоянию КАЖДОЙ точки, не segs[0]. Лишние параметры сняты (F1). */
export function runXRanges(
  sr: SegResult, X: (t: number) => number,
): { solid: [number, number][]; dashed: [number, number][] } {
  const solid: [number, number][] = [];
  const dashed: [number, number][] = [];
  for (const s of sr.segs) {
    for (let i = 1; i < s.pts.length; i += 1) {
      const r: [number, number] = [X(s.pts[i - 1].t), X(s.pts[i].t)];
      (s.pts[i].state === 'DASHED' ? dashed : solid).push(r);
    }
  }
  return { solid, dashed };
}
