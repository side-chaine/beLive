// 702 · 02.12 · R1c — materialized from Gwen_iss_2.
// Pure, no deps, no DOM, no module state; вход не мутируется.
// Ноль новых констант: tolerance уже есть в PITCH_V2_CONFIG и уже используется в окне.
// HMM / Beta(2,18) / Viterbi / lag не трогаются: меняется ТОЛЬКО вход наблюдения.
// Два исправления против текущего отбора в processFrame:
//   (1) строгий локальный минимум с ОБЕИХ сторон — плато не провал;
//   (2) допуск к самому глубокому провалу — как в detectFrameMidi и pickWindowV2.
// Счётчика удержания нет: решение по данным одного кадра (запрет T1-D соблюдён).

export interface Dip {
  tau: number;
  depth: number;
}

export interface DipSelectOptions {
  /** тот же допуск, что в окне; по умолчанию 0.10 из PITCH_V2_CONFIG */
  tolerance?: number;
  /** false = прежнее поведение (для A/B и байт-тождества без флага) */
  strictLocalMin?: boolean;
  /** false = без допуска к depthMin (прежнее поведение ядра) */
  useTolerance?: boolean;
}

export interface DipSelectResult {
  dips: Dip[];
  depthMin: number;
  /** сколько провалов отсеяно допуском — телеметрия, не решение */
  rejectedByTolerance: number;
  /** сколько плато отсеяно строгостью */
  rejectedPlateau: number;
}

/**
 * Отбор провалов CMND для наблюдения HMM.
 * legacy-режим (обе опции false) воспроизводит текущий код байт-в-байт:
 *   cmnd[t] < cmnd[t-1] && cmnd[t] <= cmnd[t+1] && cmnd[t] < 1, без допуска.
 */
export function selectDips(
  cmnd: Float32Array, tauMin: number, tauMax: number, opts: DipSelectOptions = {},
): DipSelectResult {
  const tol = Number.isFinite(opts.tolerance as number) ? (opts.tolerance as number) : 0.10;
  const strict = opts.strictLocalMin !== false;
  const useTol = opts.useTolerance !== false;
  const raw: Dip[] = [];
  let rejectedPlateau = 0;
  let depthMin = Number.POSITIVE_INFINITY;

  const hi = Math.min(tauMax, cmnd.length - 2);
  for (let t = Math.max(2, tauMin); t < hi; t++) {
    const c = cmnd[t], l = cmnd[t - 1], r = cmnd[t + 1];
    if (!(c < 1)) {
      continue;
    }
    const leftOk = c < l;
    const rightOk = strict ? c < r : c <= r;
    if (leftOk && !rightOk && strict) {
      rejectedPlateau++;
      continue;
    }
    if (!leftOk || !rightOk) {
      continue;
    }
    raw.push({ tau: t, depth: c });
    if (c < depthMin) {
      depthMin = c;
    }
  }
  if (!Number.isFinite(depthMin)) {
    return {
      dips: [],
      depthMin: Number.POSITIVE_INFINITY,
      rejectedByTolerance: 0,
      rejectedPlateau,
    };
  }
  if (!useTol) {
    return { dips: raw, depthMin, rejectedByTolerance: 0, rejectedPlateau };
  }
  const dips = raw.filter((d) => d.depth <= depthMin + tol);
  return {
    dips,
    depthMin,
    rejectedByTolerance: raw.length - dips.length,
    rejectedPlateau,
  };
}

/**
 * Наблюдение по отобранным провалам. Порядок порогов и веса Beta(2,18) НЕ меняются:
 * меняется только список, по которому идёт find. Первый по tau остаётся первым —
 * но теперь среди допустимых, а не среди всех.
 */
export function observationFromDips(
  dips: readonly Dip[],
  thresholds: readonly number[],
  thrWeights: readonly number[],
  sampleRate: number,
  fmin: number,
  fmax: number,
  binCents: number,
  nBins: number,
): { obs: Float64Array; voicedMass: number; noTroughMass: number } {
  const obs = new Float64Array(nBins);
  let voicedMass = 0;
  let noTroughMass = 0;
  for (let k = 0; k < thresholds.length; k++) {
    const th = thresholds[k];
    const first = dips.find((d) => d.depth < th);
    if (first) {
      const f = sampleRate / first.tau;
      if (f >= fmin && f <= fmax) {
        const b = Math.round((1200 * Math.log2(f / fmin)) / binCents);
        if (b >= 0 && b < nBins) {
          obs[b] += thrWeights[k];
          voicedMass += thrWeights[k];
        }
      }
    } else {
      noTroughMass += thrWeights[k];
    }
  }
  return { obs, voicedMass, noTroughMass };
}

/**
 * Независимая проверка метки кадра — НЕ тождество.
 * centerOk из PASS 1 выводит обе части из blockStartFrame и проверяет вычитание.
 * Здесь проверяется сам blockStartFrame против счётчика блоков.
 */
export function blockStampOk(
  rows: readonly { n: number; blockStartFrame: number; samplesFed: number }[],
  captureHopSamples: number,
): { ok: boolean; firstBadIndex: number | null; monotonic: boolean } {
  let firstBad: number | null = null;
  let monotonic = true;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.blockStartFrame !== r.n * captureHopSamples && firstBad === null) {
      firstBad = i;
    }
    if (i > 0 && rows[i].samplesFed - rows[i - 1].samplesFed !== captureHopSamples) {
      monotonic = false;
    }
  }
  return { ok: firstBad === null && monotonic, firstBadIndex: firstBad, monotonic };
}
