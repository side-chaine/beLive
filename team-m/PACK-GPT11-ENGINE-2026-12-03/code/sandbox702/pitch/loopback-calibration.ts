/**
 * 702 · 02.12 · R1 — калибровка ВХОДНОЙ latency по loopback.
 *
 * Источник: поправка Гвен. `AudioContext.outputLatency` и `baseLatency`
 * покрывают выход, но не покрывают getUserMedia / драйвер / wireless-lav.
 * Поэтому `inputLatency` либо измеряется петлёй, либо честно помечается
 * неизвестным — и тогда интерфейс не показывает миллисекунды.
 */

import type { ClockRank } from './live-clock';

export interface LoopbackOptions {
  sampleRate: number;
  /** Во сколько раз реже считаем корреляцию. 8 @ 48k = 0.167 мс на бин. */
  stride?: number;
  minLagSec?: number;
  maxLagSec?: number;
  minPeak?: number;
  minProminence?: number;
}

export interface LoopbackResult {
  latencySec: number;
  uncertaintySec: number;
  peak: number;
  prominence: number;
  rank: ClockRank;
  note: string;
}

function peakEnvelope(input: Float32Array, stride: number): Float32Array {
  const out = new Float32Array(Math.max(1, Math.ceil(input.length / stride)));
  for (let b = 0; b < out.length; b++) {
    let best = 0;
    let bestAbs = -1;
    const from = b * stride;
    const to = Math.min(input.length, from + stride);
    for (let i = from; i < to; i++) {
      const v = input[i];
      const a = Math.abs(v);
      if (a > bestAbs) { bestAbs = a; best = v; }
    }
    out[b] = best;
  }
  return out;
}

function normalizeInPlace(a: Float32Array): void {
  let mean = 0;
  for (let i = 0; i < a.length; i++) { mean += a[i]; }
  mean /= a.length || 1;
  let sq = 0;
  for (let i = 0; i < a.length; i++) {
    a[i] -= mean;
    sq += a[i] * a[i];
  }
  const rms = Math.sqrt(sq / (a.length || 1)) || 1;
  for (let i = 0; i < a.length; i++) { a[i] /= rms; }
}

/**
 * Оценка задержки по необработанной петле: `rec[t] ≈ ref[t − latency]`.
 * Возвращает ранг 0 только при выраженном одиночном пике корреляции.
 */
export function estimateLoopbackLatency(
  ref: Float32Array,
  rec: Float32Array,
  opts: LoopbackOptions,
): LoopbackResult {
  if (!(opts.sampleRate > 0)) { throw new Error('[loopback] invalid sampleRate'); }
  const stride = Math.max(1, Math.floor(opts.stride ?? 8));
  const minLagSec = opts.minLagSec ?? 0;
  const maxLagSec = opts.maxLagSec ?? 0.5;
  const minPeak = opts.minPeak ?? 0.30;
  const minProminence = opts.minProminence ?? 0.10;

  const a = peakEnvelope(ref, stride);
  const b = peakEnvelope(rec, stride);
  normalizeInPlace(a);
  normalizeInPlace(b);

  const minLag = Math.max(0, Math.floor(minLagSec * opts.sampleRate / stride));
  const maxLag = Math.min(
    Math.max(minLag, b.length - 8),
    Math.ceil(maxLagSec * opts.sampleRate / stride),
  );
  if (maxLag <= minLag || a.length < 16) {
    return {
      latencySec: 0,
      uncertaintySec: stride / (2 * opts.sampleRate),
      peak: 0,
      prominence: 0,
      rank: 3,
      note: 'слишком короткая запись для loopback',
    };
  }

  const scores = new Float64Array(maxLag - minLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let dot = 0;
    const n = Math.min(a.length, b.length - lag);
    for (let i = 0; i < n; i++) { dot += a[i] * b[i + lag]; }
    scores[lag - minLag] = n > 0 ? dot / n : 0;
  }

  let bestIdx = 0;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > scores[bestIdx]) { bestIdx = i; }
  }
  let second = -Infinity;
  for (let i = 0; i < scores.length; i++) {
    if (Math.abs(i - bestIdx) <= 3) { continue; }
    if (scores[i] > second) { second = scores[i]; }
  }
  if (!Number.isFinite(second)) { second = 0; }

  const peak = scores[bestIdx];
  const prominence = peak - second;
  const latencySec = (minLag + bestIdx) * stride / opts.sampleRate;
  const ok = peak >= minPeak && prominence >= minProminence;
  return {
    latencySec,
    uncertaintySec: stride / (2 * opts.sampleRate),
    peak,
    prominence,
    rank: ok ? 0 : 3,
    note: ok
      ? 'loopback: одиночный пик, inputLatency измерен'
      : 'loopback: пик невыразимый, inputLatency остаётся неизвестным',
  };
}

export interface MachineLatencyInput {
  commitLatencySec: number;
  outputLatencySec: number;
  inputLatencySec: number | null;
  /** Певец реагирует на звук — это НЕ машина и НЕ вычитается. */
  performerLatencySec?: number;
}

export interface MachineLatencyBudget {
  /** Только детерминированная машина. */
  knownMachineSec: number;
  totalMachineSec: number | null;
  inputLatencySec: number | null;
  performerLatencySec: number;
  rank: ClockRank;
  note: string;
}

/**
 * Бюджет machine latency. `performerLatencySec` лежит рядом, но НЕ входит в
 * totalMachineSec: попытка «скомпенсировать» исполнение ломает ритм певца.
 */
export function machineLatencyBudget(inp: MachineLatencyInput): MachineLatencyBudget {
  const performer = Number.isFinite(inp.performerLatencySec) ? Math.max(0, inp.performerLatencySec as number) : 0;
  const known = inp.commitLatencySec + inp.outputLatencySec
    + (inp.inputLatencySec === null ? 0 : Math.max(0, inp.inputLatencySec));
  const knownInput = inp.inputLatencySec !== null && Number.isFinite(inp.inputLatencySec);
  return {
    knownMachineSec: known,
    totalMachineSec: knownInput ? known : null,
    inputLatencySec: knownInput ? inp.inputLatencySec : null,
    performerLatencySec: performer,
    rank: knownInput ? 0 : 2,
    note: knownInput
      ? 'машинная задержка полная; performer timing не вычитается'
      : 'inputLatency неизвестна: показывать milliseconds нельзя',
  };
}
