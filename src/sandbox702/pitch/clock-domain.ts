// 702 · 02.12 · R1b — materialized from Gwen_iss_2.
// Pure, no deps, no DOM, no module state; вход не мутируется.
// НИ ОДНОГО нового зонда. Три вещи:
//  (1) content-center из currentFrame ворклета — точно в сэмплах, без performance.now;
//  (2) разделение machine / performer — performer НЕ вычитается никогда;
//  (3) якорь между двумя контекстами, если один контекст невозможен, с полом неопределённости.
// physFactor удалён: незнание inputLatency выражается рангом, а не коэффициентом 0.8.

export interface CadenceConfig {
  sampleRate: number;
  frameSamples: number;
  /** ФАКТИЧЕСКИЙ шаг захвата. Измерен = 2048; config.hop 512 в mic-пути не используется. */
  captureHopSamples: number;
  lagFrames: number;
}

/** F/(2·sr) + lag·H/sr. Подтверждено дампом: 149.333 / 162.540 / 53.333 мс. */
export function commitLatencySec(cfg: CadenceConfig): number {
  const sr = cfg.sampleRate;
  if (!(sr > 0) || !(cfg.frameSamples > 0) || !(cfg.captureHopSamples > 0)) {
    return NaN;
  }
  return cfg.frameSamples / (2 * sr)
    + Math.max(0, cfg.lagFrames) * cfg.captureHopSamples / sr;
}

export interface WorkletBlockStamp {
  /** AudioWorkletGlobalScope.currentFrame на ПЕРВОМ кванте блока-аккумулятора. */
  blockStartFrame: number;
  /** Индекс блока (n). */
  blockIndex: number;
}

export interface ContentCenter {
  /** Центр содержимого коммиченного кадра, в сэмплах часов ЭТОГО контекста. */
  samples: number;
  sec: number;
  contentIndex: number;
  /** Отрицательный во время разогрева (lag ещё не набран) — кадр не выдавать. */
  warmup: boolean;
}

/**
 * Точная арифметика вместо момента приёма сообщения.
 * blockStartFrame + F/2 − lag·H — центр того кадра, который Viterbi закоммитил.
 * Никакого performance.now(): домен один, счётчик сэмплов точный.
 */
export function contentCenterOfBlock(st: WorkletBlockStamp, cfg: CadenceConfig): ContentCenter {
  const lag = Math.max(0, cfg.lagFrames);
  const s = st.blockStartFrame + cfg.frameSamples / 2 - lag * cfg.captureHopSamples;
  return {
    samples: s,
    sec: cfg.sampleRate > 0 ? s / cfg.sampleRate : NaN,
    contentIndex: st.blockIndex - lag,
    warmup: st.blockIndex < lag || s < 0,
  };
}

export interface LatencySplit {
  /** Вычитается: commit + output + input. */
  machineTotalSec: number;
  commitSec: number;
  outputSec: number;
  inputSec: number;
  inputKnown: boolean;
  /** НЕ вычитается. Реакция певца, синкопа, раш — показания прибора. */
  performerSec: number;
  /** Верхняя граница неопределённости machineTotal. */
  uncertaintySec: number;
}

/**
 * physFactor отсутствует намеренно. 0.8·бюджет даёт недокомпенсацию 29.867 мс
 * (1.40 офлайн-кадра) и сам проваливает гейт «в пределах 1 кадра».
 * tauReactSec не входит в machineTotal ни при каких условиях.
 */
export function splitLatency(
  cfg: CadenceConfig,
  io: { outputLatencySec?: number; inputLatencySec?: number; performerSec?: number },
): LatencySplit {
  const commitSec = commitLatencySec(cfg);
  const outputSec = Number.isFinite(io.outputLatencySec as number)
    ? (io.outputLatencySec as number) : 0;
  const inputKnown = Number.isFinite(io.inputLatencySec as number);
  const inputSec = inputKnown ? (io.inputLatencySec as number) : 0;
  const performerSec = Number.isFinite(io.performerSec as number)
    ? (io.performerSec as number) : 0;
  return {
    machineTotalSec: commitSec + outputSec + inputSec,
    commitSec,
    outputSec,
    inputSec,
    inputKnown,
    performerSec,
    uncertaintySec: (inputKnown ? 0 : 0.020)
      + cfg.frameSamples / (2 * cfg.sampleRate),
  };
}

/**
 * Адаптер штампует УЖЕ content-center (blockStart + F/2 − lag·H).
 * Поэтому мост вычитает только output+input: commit в штампе уже учтён.
 * Использовать здесь machineTotalSec = двойная компенсация на 149.333 мс.
 */
export function contentCenterPlaybackOffset(split: LatencySplit): number {
  return split.outputSec + split.inputSec;
}

export interface AnchorSample {
  /** mainCtx.currentTime ДО отправки пинга. */
  mainBeforeSec: number;
  /** mainCtx.currentTime ПОСЛЕ получения ответа ворклета. */
  mainAfterSec: number;
  /** currentFrame ворклета, делённый на его sr, в момент ответа. */
  workletSec: number;
}

export interface CrossAnchor {
  /** workletSec − mainSec. При одном контексте тождественно 0. */
  offsetSec: number;
  uncertaintySec: number;
  sameContext: boolean;
  samples: number;
}

/**
 * Если один контекст невозможен: берём пару с МИНИМАЛЬНЫМ round-trip (как NTP),
 * оценка — середина вилки, неопределённость — полвилки, но не ниже кванта 128/sr.
 * Пол: 2.6667 мс @48k, 2.9025 мс @44.1k. Это неустранимо при двух контекстах.
 */
export function anchorFromSamples(
  pairs: readonly AnchorSample[], sampleRate: number, sameContext = false,
): CrossAnchor {
  if (sameContext) {
    return { offsetSec: 0, uncertaintySec: 0, sameContext: true, samples: pairs.length };
  }
  const quantum = 128 / (sampleRate > 0 ? sampleRate : 48000);
  const usable = pairs.filter((p) =>
    Number.isFinite(p.mainBeforeSec) && Number.isFinite(p.mainAfterSec)
    && Number.isFinite(p.workletSec) && p.mainAfterSec >= p.mainBeforeSec);
  if (usable.length === 0) {
    return { offsetSec: NaN, uncertaintySec: Infinity, sameContext: false, samples: 0 };
  }
  let best = usable[0];
  for (const p of usable) {
    if (p.mainAfterSec - p.mainBeforeSec < best.mainAfterSec - best.mainBeforeSec) {
      best = p;
    }
  }
  const rtt = best.mainAfterSec - best.mainBeforeSec;
  const mid = (best.mainBeforeSec + best.mainAfterSec) / 2;
  return {
    offsetSec: best.workletSec - mid,
    uncertaintySec: Math.max(quantum, rtt / 2),
    sameContext: false,
    samples: usable.length,
  };
}

/**
 * ОТБОР КАДРОВ ДЛЯ ГЕЙТА — по эталону и офлайну, БЕЗ вердикта живого пути.
 * Фильтр по source==='ref' сделал бы тест круговым: мы отобрали бы кадры согласия.
 * Окно ±300 ¢ = ±3.00 пт (quarter = 2^0.25); класс −12 в окно не попадает вовсе.
 */
export function admissibleForGate(
  offlineHz: number | null, referenceHz: number | null, windowCents = 300,
): boolean {
  if (typeof offlineHz !== 'number' || !(offlineHz > 0)) {
    return false;
  }
  if (typeof referenceHz !== 'number' || !(referenceHz > 0)) {
    return false;
  }
  const cents = 1200 * Math.log2(offlineHz / referenceHz);
  return Math.abs(cents) <= windowCents;
}

export type ClockRank = 0 | 1 | 2 | 3;

export interface ClockVerdict {
  rank: ClockRank;
  reason: string;
  uncertaintySec: number;
  millisecondsAllowed: boolean;
}

export function clockRank(
  split: LatencySplit, anchor: CrossAnchor, hasPlayheadAnchor: boolean,
): ClockVerdict {
  if (!hasPlayheadAnchor || !Number.isFinite(anchor.offsetSec)) {
    return { rank: 2, reason: 'no-anchor', uncertaintySec: Infinity, millisecondsAllowed: false };
  }
  const u = split.uncertaintySec + anchor.uncertaintySec;
  if (!split.inputKnown) {
    return { rank: 1, reason: 'input-latency-unknown', uncertaintySec: u, millisecondsAllowed: true };
  }
  if (!anchor.sameContext && !(anchor.uncertaintySec <= 0.021333 / 2)) {
    return { rank: 1, reason: 'cross-context-jitter', uncertaintySec: u, millisecondsAllowed: true };
  }
  return { rank: 0, reason: 'locked', uncertaintySec: u, millisecondsAllowed: true };
}
