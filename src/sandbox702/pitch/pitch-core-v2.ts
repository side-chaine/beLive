/**
 * 702 · песок · PitchEngineV2 — порт канона (прототип 702-pitch-FINAL +
 * Fix-A из SONNET-REPRO). Ядро НЕ меняем: YIN-CMND + Beta(2,18) + HMM +
 * fixed-lag Viterbi (lag 3 @ hop 512).
 *
 * Отличия от исходного прототипа (все — канон HANDOFF-702 §5):
 *  - P2: Fix-A (noise floor растёт ТОЛЬКО на тихих кадрах) + floor₀ в yin-core;
 *  - P3: nBins + 1, чтобы hzToBin(fmax) не вылезал за массив.
 * Октавная/квинтовая политика живёт ТОЛЬКО здесь и в окне v2, не в _octLock.
 */

import { computeCmnd, parabolicTau, rms } from './yin-core';
import { observationFromDips, selectDips } from './dip-select';

export interface PitchFrameV2 {
  /** 0 when unvoiced */
  f0: number;
  /** smoothed voiced probability from the HMM (0..1) */
  conf: number;
  voiced: boolean;
  midi: number;
  /** cents deviation from nearest equal-tempered note (-50..+50) */
  cents: number;
  /** raw RMS of the frame (diagnostics) */
  rms: number;
  /** lag-0 estimate, used by callers during warmup */
  currentF0?: number;
  currentVoiced?: boolean;
  /** R1c: индекс бина закоммиченного состояния — чтобы отличить ядро от окна. */
  bin?: number;
  /** R1c: телеметрия отбора провалов CMND. */
  dipStats?: {
    depthMin: number;
    dipsAll: number;
    dipsAdmissible: number;
    rejectedByTolerance: number;
    rejectedPlateau: number;
  };
}

export interface CoreOptions {
  fmin?: number;
  fmax?: number;
  binCents?: number;
  nThresholds?: number;
  switchProb?: number;
  noTroughProb?: number;
  lag?: number;
  absGate?: number;
  floorFactor?: number;
  maxSemitonesCap?: number;
  /** R1c: legacy = байт-в-байт старый отбор; admissible = допуск к depthMin. */
  dipSelectMode?: 'legacy' | 'admissible';
  /** Тот же допуск, что в pickWindowV2; по умолчанию 0.10. */
  tolerance?: number;
}

/** Beta(2,18) CDF in closed form (a=2, b=18 integers) */
function beta2_18_cdf(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - t, 19) - 19 * t * Math.pow(1 - t, 18);
}

export class PitchEngineV2 {
  private opts: Required<CoreOptions>;
  private nBins: number;
  private thresholds: number[];
  private thrWeights: number[];
  private maxJumpBins: number;
  private localT: Float32Array;
  private alpha: Float32Array;
  private scratchDelta: Float32Array;
  private obsScratch: Float64Array;
  private backptr: Int32Array[] = [];
  private noiseFloor = 0.003;
  private initialized = false;

  constructor(o: CoreOptions = {}) {
    this.opts = {
      fmin: o.fmin ?? 65.4,
      fmax: o.fmax ?? 1046.5,
      binCents: o.binCents ?? 10,
      nThresholds: o.nThresholds ?? 16,
      switchProb: o.switchProb ?? 0.01,
      noTroughProb: o.noTroughProb ?? 0.01,
      lag: o.lag ?? 3,
      absGate: o.absGate ?? 0.003,
      floorFactor: o.floorFactor ?? 2.5,
      maxSemitonesCap: o.maxSemitonesCap ?? 12,
      dipSelectMode: o.dipSelectMode ?? 'legacy',
      tolerance: o.tolerance ?? 0.10,
    };
    const { fmin, fmax, binCents, nThresholds } = this.opts;
    // P3: +1, иначе hzToBin(fmax) == nBins и obs[b] вылезает за границу.
    this.nBins = Math.max(8, Math.round((1200 * Math.log2(fmax / fmin)) / binCents)) + 1;
    this.thresholds = [];
    this.thrWeights = [];
    for (let k = 0; k < nThresholds; k++) {
      const t0 = k / nThresholds, t1 = (k + 1) / nThresholds;
      this.thresholds.push(t1 === 1 ? 0.999 : t1);
      this.thrWeights.push(beta2_18_cdf(t1) - beta2_18_cdf(t0));
    }
    this.maxJumpBins = 0;
    this.localT = new Float32Array(0);
    this.alpha = new Float32Array(2 * this.nBins);
    this.scratchDelta = new Float32Array(2 * this.nBins);
    this.obsScratch = new Float64Array(this.nBins);
  }

  private binToHz(b: number): number {
    return this.opts.fmin * Math.pow(2, (b * this.opts.binCents) / 1200);
  }

  private hzToBin(f: number): number {
    return Math.round((1200 * Math.log2(f / this.opts.fmin)) / this.opts.binCents);
  }

  /**
   * Process one frame (trailing-edge convention: frame covers [t, t+F)).
   * sr + hop determine HMM max jump. Returns the COMMITTED frame (lag L behind).
   */
  processFrame(frame: Float32Array, sr: number, hop = frame.length): PitchFrameV2 {
    const r = rms(frame);
    // FIX-A (Z3): the floor may only RISE on frames that FAIL the current gate.
    // Loud/voiced frames never pump the floor, so a steady tone cannot self-gate.
    const gatePre = Math.max(this.opts.absGate, this.noiseFloor * this.opts.floorFactor);
    if (r < gatePre) {
      this.noiseFloor = Math.max(1e-6, r);
    }
    const gate = Math.max(this.opts.absGate, this.noiseFloor * this.opts.floorFactor);
    const passesVad = r >= gate;

    let obs: Float64Array = this.obsScratch;
    obs.fill(0);
    let voicedMass = 0;
    let noTroughMass = 0;
    let dipStats = {
      depthMin: Number.POSITIVE_INFINITY,
      dipsAll: 0,
      dipsAdmissible: 0,
      rejectedByTolerance: 0,
      rejectedPlateau: 0,
    };
    if (passesVad) {
      const tauMax = Math.min(Math.floor(sr / this.opts.fmin), frame.length - 1);
      const { cmnd } = computeCmnd(frame, tauMax, 1);
      const tauMin = Math.max(2, Math.floor(sr / this.opts.fmax) - 2);
      const admissible = this.opts.dipSelectMode === 'admissible';
      const selection = selectDips(
        cmnd, tauMin, tauMax,
        admissible
          ? { tolerance: this.opts.tolerance }
          : { strictLocalMin: false, useTolerance: false },
      );
      dipStats = {
        depthMin: selection.depthMin,
        dipsAll: selection.rejectedByTolerance + selection.dips.length,
        dipsAdmissible: selection.dips.length,
        rejectedByTolerance: selection.rejectedByTolerance,
        rejectedPlateau: selection.rejectedPlateau,
      };
      // Параболическое уточнение сохраняет старую сетку Tau в обоих режимах.
      const dips = selection.dips.map((d) => ({
        tau: parabolicTau(cmnd, Math.round(d.tau)),
        depth: d.depth,
      }));
      if (admissible) {
        const o = observationFromDips(
          dips, this.thresholds, this.thrWeights,
          sr, this.opts.fmin, this.opts.fmax, this.opts.binCents, this.nBins,
        );
        obs = o.obs;
        voicedMass = o.voicedMass;
        noTroughMass = o.noTroughMass;
      } else {
        for (let k = 0; k < this.thresholds.length; k++) {
          const th = this.thresholds[k];
          const first = dips.find((d) => d.depth < th);
          if (first) {
            const f = sr / first.tau;
            if (f >= this.opts.fmin && f <= this.opts.fmax) {
              const b = this.hzToBin(f);
              obs[b] += this.thrWeights[k];
              voicedMass += this.thrWeights[k];
            }
          } else {
            noTroughMass += this.thrWeights[k];
          }
        }
      }
    }
    const unvoicedMass = Math.max(0, Math.min(1,
      1 - voicedMass + noTroughMass * this.opts.noTroughProb));
    if (!passesVad) { obs.fill(0); }

    const nB = this.nBins;
    const nStates = 2 * nB;
    const maxSemis = Math.min(
      this.opts.maxSemitonesCap,
      Math.max(2, Math.round(35.92 * 12 * (hop / sr))),
    );
    this.maxJumpBins = Math.max(1, Math.round((maxSemis * 100) / this.opts.binCents));
    if (this.localT.length !== nStates) {
      this.localT = new Float32Array(nStates);
      this.alpha = new Float32Array(nStates);
    }

    const alpha = this.alpha;
    const obsV = obs, obsU = unvoicedMass / nB;
    if (!this.initialized) {
      const init = 1 / nStates;
      for (let s = 0; s < nStates; s++) {alpha[s] = init;}
      this.initialized = true;
    }

    const W = this.maxJumpBins;
    const sw = this.opts.switchProb;
    const stay = 1 - sw;
    const newDelta = this.scratchDelta;
    const bp = new Int32Array(nStates);
    bp.fill(-1);

    for (let b2 = 0; b2 < nB; b2++) {
      let bestV = -1, bestVP = -1;
      const lo = Math.max(0, b2 - W), hi = Math.min(nB - 1, b2 + W);
      for (let b1 = lo; b1 <= hi; b1++) {
        const dist = Math.abs(b1 - b2);
        const w = 1 - dist / (W + 1);
        const p = alpha[b1] * w * stay;
        if (p > bestVP) { bestVP = p; bestV = b1; }
      }
      const pU = alpha[nB + b2] * sw;
      const obsP = obsV[b2] > 0 ? obsV[b2] : 1e-12;
      if (bestVP >= pU) {
        newDelta[b2] = bestVP * obsP;
        bp[b2] = bestV;
      } else {
        newDelta[b2] = pU * obsP;
        bp[b2] = nB + b2;
      }
      const fromV = alpha[b2] * sw;
      const fromU = alpha[nB + b2] * stay;
      const obsUw = obsU > 0 ? obsU : 1e-12;
      if (fromV >= fromU) { newDelta[nB + b2] = fromV * obsUw; bp[nB + b2] = b2; }
      else { newDelta[nB + b2] = fromU * obsUw; bp[nB + b2] = nB + b2; }
    }
    let ssum = 0;
    for (let s = 0; s < nStates; s++) {ssum += newDelta[s];}
    if (ssum <= 0) {ssum = 1;}
    for (let s = 0; s < nStates; s++) {alpha[s] = newDelta[s] / ssum;}

    this.backptr.push(bp);
    if (this.backptr.length > this.opts.lag + 1) {this.backptr.shift();}

    let vmass = 0;
    for (let b = 0; b < nB; b++) {vmass += alpha[b];}
    const conf = Math.min(1, vmass);

    let cur = 0, curP = -1;
    for (let s = 0; s < nStates; s++) {if (alpha[s] > curP) { curP = alpha[s]; cur = s; }}
    const currentVoiced = cur < nB;
    const currentF0 = currentVoiced ? this.binToHz(cur) : 0;

    let committed = cur;
    for (let i = this.backptr.length - 1; i > 0; i--) {
      committed = this.backptr[i][committed] >= 0 ? this.backptr[i][committed] : committed;
    }

    if (committed < nB) {
      const f0 = this.binToHz(committed);
      const midi = 69 + 12 * Math.log2(f0 / 440);
      return {
        f0, conf, voiced: true,
        midi, cents: (midi - Math.round(midi)) * 100, rms: r,
        currentF0, currentVoiced,
        bin: committed,
        dipStats,
      };
    }
    return {
      f0: 0, conf, voiced: false, midi: 0, cents: 0, rms: r, currentF0, currentVoiced,
      bin: committed,
      dipStats,
    };
  }

  reset(): void {
    this.initialized = false;
    this.backptr = [];
    this.noiseFloor = this.opts.absGate;
  }
}
