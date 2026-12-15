/**
 * 902 · телеметрия питча (песок, ?s702=1).
 *
 * Один маленький pub/sub: PianoRoll/PitchTab публикуют отклонение от ноты в центах,
 * левая колонка (телеметрия) подписывается. Никаких сторов приложения — только песок.
 */

export interface PitchSample {
  /** performance.now() мс */
  t: number;
  /** микрофон: отклонение от центра ноты, центы (−50..+50) */
  micCents: number | null;
  /** эталон (вокальный стем): то же */
  vocalCents: number | null;
  /** нота микрофона (для подписи), если известна */
  micNote: string | null;
  /** нота эталона */
  vocalNote: string | null;
}

export interface TelemetryStats {
  /** средний |отклонение| микрофона, центы */
  avgCents: number;
  /** доля кадров в строю (±25 ¢), % */
  inTunePct: number;
  /** сколько кадров в окне */
  n: number;
  /** последние точки для «осциллографа» */
  series: { t: number; c: number }[];
  /** текущая нота микрофона */
  note: string | null;
}

const MAX_MS = 12_000;
let buf: PitchSample[] = [];
const subs = new Set<(s: PitchSample) => void>();
let lastPush = 0;

/** Публикация с троттлингом ~50 мс: чаще для UI не нужно. */
export function publishPitchSample(s: Omit<PitchSample, 't'> & { t?: number }): void {
  const now = s.t ?? performance.now();
  if (now - lastPush < 50) {return;}
  lastPush = now;
  const sample: PitchSample = { ...s, t: now };
  buf.push(sample);
  if (buf.length > 2000) {buf = buf.slice(-1200);}
  const cutoff = now - MAX_MS;
  if (buf.length && buf[0].t < cutoff) {buf = buf.filter(x => x.t >= cutoff);}
  subs.forEach(cb => cb(sample));
}

export function subscribePitch(cb: (s: PitchSample) => void): () => void {
  subs.add(cb);
  return () => {subs.delete(cb);};
}

export function getPitchBuffer(): PitchSample[] {
  return buf;
}

/** Статистика по микрофону за окно (по умолчанию 4 с). */
export function getTelemetryStats(windowSec = 4): TelemetryStats {
  const now = performance.now();
  const from = now - windowSec * 1000;
  const pts = buf.filter(s => s.t >= from);
  const mic = pts.filter(s => s.micCents !== null);
  const series = mic.slice(-120).map(s => ({ t: s.t, c: s.micCents as number }));
  const n = mic.length;
  const avgCents = n ? mic.reduce((a, s) => a + Math.abs(s.micCents as number), 0) / n : 0;
  const inTune = n ? mic.filter(s => Math.abs(s.micCents as number) <= 25).length : 0;
  const last = [...mic].reverse()[0] ?? null;
  return {
    avgCents: +avgCents.toFixed(1),
    inTunePct: n ? Math.round((inTune / n) * 100) : 0,
    n,
    series,
    note: last?.micNote ?? null,
  };
}

/**
 * Цвет по величине отклонения: зелёный → жёлтый → оранжевый → красный.
 * Непрерывно (hue 140 → 0), чтобы «полутонами», как просил Босс.
 */
export function centsColor(absCents: number, alpha = 1): string {
  const c = Math.max(0, Math.min(60, absCents));
  const hue = 140 - (c / 60) * 140;
  return `hsla(${hue.toFixed(0)}, 78%, 55%, ${alpha})`;
}
