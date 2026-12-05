/**
 * TASK A · Честная сводка.
 *
 * chance печатается ВСЕГДА рядом с hit; n — рядом с каждым числом.
 * Знаменатели разные и не подменяют друг друга:
 *   hit25         = nHit25 / nScoreable
 *   refCovSinging = nRefSinging / nSinging      (rms ≥ 0.05)
 *   refOnSilence  = nRefOnSilence / nGated      (VAD-hysteresis) — по построению 0
 */
import {
  HIT25_CENTS, HIT50_CENTS, CHANCE_SPAN_CENTS,
  SINGING_GATE, VAD_GATE, VAD_EXIT_GATE,
} from './types';
import type { PitchTruthFrame } from './truth-frame';
import type { OctK } from './octave-shift';

/** Непрерывная модель: доля окна 2·tol внутри сетки span. */
export function chanceRate(tolCents: number, spanCents: number = CHANCE_SPAN_CENTS): number {
  return Math.min(1, (2 * tolCents) / spanCents);
}

/** Как реализовано в midiToCents (Math.round): границы +0.5 ¢ с каждой стороны. */
export function chanceRateRounded(tolCents: number, spanCents: number = CHANCE_SPAN_CENTS): number {
  return Math.min(1, (2 * tolCents + 1) / spanCents);
}

export function wilson(k: number, n: number, z: number = 1.96): [number, number] {
  if (n <= 0) { return [0, 1]; }
  const p = k / n;
  const z2 = z * z;
  const den = 1 + z2 / n;
  const c = (p + z2 / (2 * n)) / den;
  const m = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
  return [Math.max(0, c - m), Math.min(1, c + m)];
}

/** Нормальная полоса шанса. Печатать вместе с n. */
export function chanceBand(n: number, p: number = 0.5, z: number = 1.96): [number, number] {
  if (n <= 0) { return [0, 1]; }
  const h = z * Math.sqrt((p * (1 - p)) / n);
  return [p - h, p + h];
}

export interface TruthSummary {
  n: number;
  nRef: number;
  nBlind: number;
  nUnconfirmed: number;
  nNone: number;
  nSinging: number;
  nGated: number;
  nScoreable: number;
  nHit25: number;
  nHit50: number;
  nRefSinging: number;
  nRefOnSilence: number;
  nOctMismatch: number;
  /** Octave mismatches split by reference provenance (additive; gate denominator stays n). */
  nOctMismatchRef: number;
  nOctMismatchBlind: number;
  octMismatchShareVsRef: number | null;
  octMismatchShareBlind: number | null;
  octMismatchCiVsRef: [number, number];
  octMismatchCiBlind: [number, number];
  /** Integrity check: ref + blind + unconfirmed + none must equal n. */
  sourcePartitionOk: boolean;
  nAdaptiveApplied: number;
  hit25: number | null;
  hit50: number | null;
  chance25: number;
  chance25Rounded: number;
  chance50: number;
  hit25Ci: [number, number];
  /** 51 CORRECTIONS №8: hit50 пуст над chance — главная метрика hit25 − chance25(rounded). */
  primaryMetric: 'hit25-vs-chance25';
  primaryExcess25: number | null;
  refCovSinging: number | null;
  refOnSilence: number | null;
  octMismatchRate: number | null;
  octShiftK: OctK;
}

export class TruthAccumulator {
  private n = 0;
  private nRef = 0;
  private nBlind = 0;
  private nUnconfirmed = 0;
  private nNone = 0;
  private nSinging = 0;
  private nGated = 0;
  private nScoreable = 0;
  private nHit25 = 0;
  private nHit50 = 0;
  private nRefSinging = 0;
  private nRefOnSilence = 0;
  private nOctMismatch = 0;
  private nOctMismatchRef = 0;
  private nOctMismatchBlind = 0;
  private nAdaptiveApplied = 0;
  private k: OctK = null;

  reset(): void {
    this.n = 0; this.nRef = 0; this.nBlind = 0; this.nUnconfirmed = 0; this.nNone = 0;
    this.nSinging = 0; this.nGated = 0; this.nScoreable = 0; this.nHit25 = 0; this.nHit50 = 0;
    this.nRefSinging = 0; this.nRefOnSilence = 0; this.nOctMismatch = 0;
    this.nOctMismatchRef = 0; this.nOctMismatchBlind = 0; this.nAdaptiveApplied = 0;
    this.k = null;
  }

  push(f: PitchTruthFrame): void {
    if (f.source === 'none' && f.rms === 0 && f.micMidi === null && f.tAudible === 0) {
      /* 'ready' sentinel — не кадр, в знаменатели не идёт. */
      return;
    }
    this.n++;
    this.k = f.octShiftK;
    if (f.source === 'ref') { this.nRef++; }
    else if (f.source === 'blind') { this.nBlind++; }
    else if (f.source === 'unconfirmed') { this.nUnconfirmed++; }
    else { this.nNone++; }
    if (f.rms >= SINGING_GATE) { this.nSinging++; }
    if (f.gated) { this.nGated++; }
    if (f.isScoreable) { this.nScoreable++; }
    if (f.hit25) { this.nHit25++; }
    if (f.hit50) { this.nHit50++; }
    if (f.source === 'ref' && f.rms >= SINGING_GATE) { this.nRefSinging++; }
    if (f.source === 'ref' && f.gated) { this.nRefOnSilence++; }
    if (f.octaveMismatch) {
      this.nOctMismatch++;
      if (f.source === 'ref') { this.nOctMismatchRef++; }
      else if (f.source === 'blind') { this.nOctMismatchBlind++; }
    }
    if (f.adaptiveApplied) { this.nAdaptiveApplied++; }
  }

  summary(): TruthSummary {
    const n = this.n;
    return {
      n,
      nRef: this.nRef,
      nBlind: this.nBlind,
      nUnconfirmed: this.nUnconfirmed,
      nNone: this.nNone,
      nSinging: this.nSinging,
      nGated: this.nGated,
      nScoreable: this.nScoreable,
      nHit25: this.nHit25,
      nHit50: this.nHit50,
      nRefSinging: this.nRefSinging,
      nRefOnSilence: this.nRefOnSilence,
      nOctMismatch: this.nOctMismatch,
      nOctMismatchRef: this.nOctMismatchRef,
      nOctMismatchBlind: this.nOctMismatchBlind,
      octMismatchShareVsRef: this.nRef > 0 ? this.nOctMismatchRef / this.nRef : null,
      octMismatchShareBlind: this.nBlind > 0 ? this.nOctMismatchBlind / this.nBlind : null,
      octMismatchCiVsRef: wilson(this.nOctMismatchRef, this.nRef),
      octMismatchCiBlind: wilson(this.nOctMismatchBlind, this.nBlind),
      sourcePartitionOk: this.nRef + this.nBlind + this.nUnconfirmed + this.nNone === n,
      nAdaptiveApplied: this.nAdaptiveApplied,
      hit25: this.nScoreable > 0 ? this.nHit25 / this.nScoreable : null,
      hit50: this.nScoreable > 0 ? this.nHit50 / this.nScoreable : null,
      chance25: chanceRate(HIT25_CENTS),
      chance25Rounded: chanceRateRounded(HIT25_CENTS),
      chance50: chanceRate(HIT50_CENTS),
      hit25Ci: wilson(this.nHit25, this.nScoreable),
      primaryMetric: 'hit25-vs-chance25' as const,
      primaryExcess25: this.nScoreable > 0
        ? this.nHit25 / this.nScoreable - chanceRateRounded(HIT25_CENTS)
        : null,
      refCovSinging: this.nSinging > 0 ? this.nRefSinging / this.nSinging : null,
      refOnSilence: this.nGated > 0 ? this.nRefOnSilence / this.nGated : null,
      octMismatchRate: n > 0 ? this.nOctMismatch / n : null,
      octShiftK: this.k,
    };
  }
}

export function summarize(frames: PitchTruthFrame[]): TruthSummary {
  const acc = new TruthAccumulator();
  for (const f of frames) { acc.push(f); }
  return acc.summary();
}

function pct(v: number | null): string {
  return v === null ? 'n/a' : `${(100 * v).toFixed(1)}%`;
}

/** Экспорт в лог: каждая строка несёт свой знаменатель. */
export function formatTruth(s: TruthSummary): string {
  const band = chanceBand(s.n);
  return [
    `frames        n=${s.n}  ref=${s.nRef} blind=${s.nBlind} unconfirmed=${s.nUnconfirmed} none=${s.nNone}`,
    `vad(${VAD_GATE}/${VAD_EXIT_GATE}) gated n=${s.nGated}   singing(>=${SINGING_GATE}) n=${s.nSinging}   scoreable n=${s.nScoreable}`,
    `hit25         ${pct(s.hit25)} (${s.nHit25}/${s.nScoreable})  CI95 [${pct(s.hit25Ci[0])}; ${pct(s.hit25Ci[1])}]`,
    `chance25      ${pct(s.chance25)} (cont) / ${pct(s.chance25Rounded)} (rounded, как в midiToCents)  band@n=${s.n} [${pct(band[0])}; ${pct(band[1])}]`,
    `primary       hit25 − chance25(rounded) = ${pct(s.primaryExcess25)}  ← главная метрика`,
    `hit50         ${pct(s.hit50)} (${s.nHit50}/${s.nScoreable})   chance50 ${pct(s.chance50)} [не хуже; round ⇒ 100% по построению]`,
    `refCovSinging ${pct(s.refCovSinging)} (${s.nRefSinging}/${s.nSinging})`,
    `refOnSilence  ${pct(s.refOnSilence)} (${s.nRefOnSilence}/${s.nGated})`,
    `octaveMismatch ${pct(s.octMismatchRate)} (${s.nOctMismatch}/${s.n})  adaptiveApplied=${s.nAdaptiveApplied}`,
    `octBySource  ref ${pct(s.octMismatchShareVsRef)} (${s.nOctMismatchRef}/${s.nRef}) CI95 [${pct(s.octMismatchCiVsRef[0])}; ${pct(s.octMismatchCiVsRef[1])}]`,
    `              blind ${pct(s.octMismatchShareBlind)} (${s.nOctMismatchBlind}/${s.nBlind}) CI95 [${pct(s.octMismatchCiBlind[0])}; ${pct(s.octMismatchCiBlind[1])}]`,
    `sourcePartition ${s.sourcePartitionOk ? 'OK' : 'FAIL'} (ref+blind+unconfirmed+none === n)`,
    `octShiftK     ${s.octShiftK === null ? 'null (строгая оценка)' : String(s.octShiftK)}`,
  ].join('\n');
}
