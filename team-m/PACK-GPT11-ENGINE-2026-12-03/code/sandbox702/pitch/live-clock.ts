/**
 * 702 · 02.12 · R1 — детерминированная часть синхронизации.
 *
 * Важное разграничение (поправка Гвен):
 *   machine latency  = F/(2·sr) + lag·captureHop/sr + output + input
 *   performer timing = то, что певец сделал сам; НЕ вычитается и НЕ «чинится».
 *
 * Этот файл считает только первую строку. Входной latency калибруется отдельно
 * в loopback-calibration.ts и может остаться неизвестным.
 */

export interface CaptureClockSpec {
  /** Размер окна анализа в сэмплах (F). */
  frameSamples: number;
  /** Реальный шаг между кадрами на захвате (H). В живом mic-пути = F = 2048. */
  captureHopSamples: number;
  sampleRate: number;
  /** Число кадров fixed-lag Viterbi (L). */
  lagFrames: number;
}

export interface CommitLatency {
  stepSec: number;
  frameHalfSec: number;
  lagSec: number;
  /** F/(2·sr) + L·H/sr. */
  commitLatencySec: number;
}

function assertSpec(spec: CaptureClockSpec): void {
  if (!(spec.frameSamples > 0) || !(spec.captureHopSamples > 0)
    || !(spec.sampleRate > 0) || !Number.isInteger(spec.lagFrames)
    || spec.lagFrames < 0) {
    throw new Error('[live-clock] invalid capture clock spec');
  }
}

/** Детерминированная задержка от конца поступившего кадра до центра закоммиченного. */
export function commitLatency(spec: CaptureClockSpec): CommitLatency {
  assertSpec(spec);
  const stepSec = spec.captureHopSamples / spec.sampleRate;
  const frameHalfSec = spec.frameSamples / (2 * spec.sampleRate);
  const lagSec = spec.lagFrames * stepSec;
  return { stepSec, frameHalfSec, lagSec, commitLatencySec: frameHalfSec + lagSec };
}

/** Индекс кадра, который реально отдаёт Viterbi на n-м поступившем кадре. */
export function committedIndex(n: number, lagFrames: number): number {
  return n - lagFrames;
}

/** Идеальное время колбэка: конец n-го кадра (0-based) в ctx-часах. */
export function idealCallbackSec(n: number, spec: CaptureClockSpec, ctxAnchorSec = 0): number {
  assertSpec(spec);
  return ctxAnchorSec
    + (n * spec.captureHopSamples + spec.frameSamples) / spec.sampleRate;
}

/** Истинный центр содержимого закоммиченного кадра. */
export function committedFrameCenterSec(n: number, spec: CaptureClockSpec): number {
  assertSpec(spec);
  return ((n - spec.lagFrames) * spec.captureHopSamples
    + spec.frameSamples / 2) / spec.sampleRate;
}

/** Центр содержимого, выведенный из времени колбэка (как в адаптере). */
export function derivedContentCenterSec(callbackSec: number, spec: CaptureClockSpec): number {
  return callbackSec - commitLatency(spec).commitLatencySec;
}

export interface SourceFrameWindow {
  startSample: number;
  endSample: number;
  centerSample: number;
  startSec: number;
  endSec: number;
  centerSec: number;
}

export function sourceFrameWindow(index: number, spec: CaptureClockSpec): SourceFrameWindow {
  assertSpec(spec);
  const startSample = index * spec.captureHopSamples;
  const endSample = startSample + spec.frameSamples;
  const centerSample = startSample + spec.frameSamples / 2;
  return {
    startSample,
    endSample,
    centerSample,
    startSec: startSample / spec.sampleRate,
    endSec: endSample / spec.sampleRate,
    centerSec: centerSample / spec.sampleRate,
  };
}

export type ClockRank = 0 | 1 | 2 | 3;

export const CLOCK_RANK_LABEL: Record<ClockRank, string> = {
  0: 'locked',
  1: 'drifting',
  2: 'unanchored',
  3: 'unknown',
};

export interface ClockEvidence {
  sampleRateKnown: boolean;
  captureHopKnown: boolean;
  lagKnown: boolean;
  playheadAnchored: boolean;
  crossContextAnchorKnown: boolean;
  inputLatencyKnown: boolean;
  driftMs?: number;
  callbackJitterMs?: number;
}

export interface ClockStatus {
  rank: ClockRank;
  label: string;
  reason: string;
  showMilliseconds: boolean;
}

export const CLOCK_DRIFT_LIMIT_MS = 10;
export const CLOCK_JITTER_LIMIT_MS = 8;

/**
 * Ранг привязки. Ранги 2 и 3 НЕ имеют права показывать миллисекунды:
 * число без привязки выглядит точностью, которой нет.
 */
export function rankClock(ev: ClockEvidence): ClockStatus {
  if (!ev.sampleRateKnown || !ev.captureHopKnown || !ev.lagKnown) {
    return { rank: 3, label: CLOCK_RANK_LABEL[3], reason: 'sr/hop/lag неизвестны', showMilliseconds: false };
  }
  if (!ev.playheadAnchored || !ev.crossContextAnchorKnown) {
    return { rank: 2, label: CLOCK_RANK_LABEL[2], reason: 'нет якоря playhead или второго AudioContext', showMilliseconds: false };
  }
  // R1b (Гвен): неизвестная inputLatency — ранг 1 с объявленной неопределённостью,
  // а не ранг 2. Миллисекунды допустимы, но всегда с полосой неопределённости.
  if (!ev.inputLatencyKnown) {
    return { rank: 1, label: CLOCK_RANK_LABEL[1], reason: 'inputLatency не откалиброван loopback-ом', showMilliseconds: true };
  }
  const drift = Math.abs(ev.driftMs ?? 0);
  const jitter = Math.abs(ev.callbackJitterMs ?? 0);
  if (drift > CLOCK_DRIFT_LIMIT_MS || jitter > CLOCK_JITTER_LIMIT_MS) {
    return { rank: 1, label: CLOCK_RANK_LABEL[1], reason: 'якорь есть, но дрейф/джиттер выше порога', showMilliseconds: true };
  }
  return { rank: 0, label: CLOCK_RANK_LABEL[0], reason: 'якорь и калибровка есть', showMilliseconds: true };
}

/** Формат выдачи: ранги 2/3 честно говорят «нет точности», а не «149.3 мс». */
export function formatClockOffset(seconds: number, status: ClockStatus): string {
  if (!status.showMilliseconds || !Number.isFinite(seconds)) {
    return status.rank === 3 ? 'неизвестно' : 'нет привязки';
  }
  return `${(seconds * 1000).toFixed(1)} мс · ${status.label}`;
}

export interface LiveClockDumpInput {
  /** 0-based индекс поступившего кадра. */
  n: number;
  tCallbackCtx: number;
  tPerformanceNow: number;
  samplesFed: number;
  previousSamplesFed: number;
  hopParamPassed: number;
  /** Якорь ctx-часов, к которому привязаны tCallbackCtx и playheadCtx. */
  ctxAnchorSec: number;
  playheadCtx: number;
  baseLatency: number;
  outputLatency: number;
  spec: CaptureClockSpec;
  micCtxTime?: number;
  mainCtxTime?: number;
  clockStatus: ClockStatus;
}

export interface LiveClockDumpRow {
  n: number;
  tCallbackCtx: number;
  tPerformanceNow: number;
  samplesFed: number;
  captureHopActual: number;
  hopParamPassed: number;
  hopMismatch: boolean;
  committedIndex: number;
  tContentCenterDerived: number;
  tContentCenterTrue: number;
  centerErrorMs: number;
  playheadCtx: number;
  baseLatency: number;
  outputLatency: number;
  crossContextOffsetMs: number | null;
  clockRank: ClockRank;
  clockLabel: string;
}

/** Строка дампа §6 Гвен плюс контрольные поля. Ничего не мутирует. */
export function liveClockDumpRow(input: LiveClockDumpInput): LiveClockDumpRow {
  const captureHopActual = input.samplesFed - input.previousSamplesFed;
  if (!(captureHopActual > 0)) {
    throw new Error('[live-clock] samplesFed must grow between callbacks');
  }
  const derived = derivedContentCenterSec(input.tCallbackCtx, input.spec);
  const truth = input.ctxAnchorSec + committedFrameCenterSec(input.n, input.spec);
  const crossContextOffsetMs = typeof input.micCtxTime === 'number'
    && typeof input.mainCtxTime === 'number'
    ? (input.micCtxTime - input.mainCtxTime) * 1000
    : null;
  return {
    n: input.n,
    tCallbackCtx: input.tCallbackCtx,
    tPerformanceNow: input.tPerformanceNow,
    samplesFed: input.samplesFed,
    captureHopActual,
    hopParamPassed: input.hopParamPassed,
    hopMismatch: captureHopActual !== input.hopParamPassed,
    committedIndex: committedIndex(input.n, input.spec.lagFrames),
    tContentCenterDerived: derived,
    tContentCenterTrue: truth,
    centerErrorMs: (derived - truth) * 1000,
    playheadCtx: input.playheadCtx,
    baseLatency: input.baseLatency,
    outputLatency: input.outputLatency,
    crossContextOffsetMs,
    clockRank: input.clockStatus.rank,
    clockLabel: input.clockStatus.label,
  };
}
