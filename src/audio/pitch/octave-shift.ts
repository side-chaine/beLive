/**
 * TASK A · Оценщик октавного сдвига k.
 *
 * Решение Босса 16.11: строгая октава по умолчанию + явный профиль под пользователя.
 * k ≠ 0 — метка «поёшь на октаву ниже/выше», НЕ послабление зачёта по умолчанию.
 * Непоследовательный певец → k = null → строгая оценка без послабления.
 *
 * Окно ≥3 с кадров source='ref'; d = median(micMidi − refMidi);
 * |d − 12k| ≤ 2 пт и ≥70 % согласных кадров → фиксируем k ∈ {−1,0,+1}.
 * Смена уже зафиксированного k — только после ≥2 с противоположного согласия.
 */
export type OctK = -1 | 0 | 1 | null;

export interface OctaveShiftConfig {
  windowSec: number;
  agreeMin: number;
  tolPt: number;
  switchSec: number;
}

export const OCTAVE_SHIFT_CFG: OctaveShiftConfig = {
  windowSec: 3,
  agreeMin: 0.70,
  tolPt: 2,
  switchSec: 2,
};

function median(xs: number[]): number {
  if (xs.length === 0) { return NaN; }
  const a = xs.slice().sort((x, y) => x - y);
  const n = a.length;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}

export class OctaveShiftEstimator {
  private buf: Array<{ t: number; d: number }> = [];
  private cur: OctK = null;
  private cand: OctK = null;
  private candSince: number | null = null;
  private badSince: number | null = null;
  private firstT: number | null = null;
  private readonly cfg: OctaveShiftConfig;
  private readonly pinned: OctK;

  constructor(cfg: OctaveShiftConfig = OCTAVE_SHIFT_CFG, pinned: OctK = null) {
    this.cfg = cfg;
    this.pinned = pinned;
    this.cur = pinned;
  }

  get k(): OctK { return this.cur; }
  get candidate(): OctK { return this.cand; }

  reset(): void {
    this.buf = [];
    this.cur = this.pinned;
    this.cand = null;
    this.candSince = null;
    this.badSince = null;
    this.firstT = null;
  }

  /** Вызывается только на кадрах, где есть эталон и певец поёт. */
  push(t: number, micMidi: number, refMidi: number): OctK {
    if (this.pinned !== null) { return this.pinned; }
    if (this.firstT === null) { this.firstT = t; }
    this.buf.push({ t, d: micMidi - refMidi });
    const from = t - this.cfg.windowSec;
    while (this.buf.length > 0 && this.buf[0].t < from) { this.buf.shift(); }
    if (this.buf.length < 2) { return this.cur; }

    const span = t - (this.firstT ?? t);
    const ds = this.buf.map((x) => x.d);
    const med = median(ds);
    const kRaw = Math.round(med / 12);
    let cand: OctK = null;
    if (kRaw >= -1 && kRaw <= 1 && Math.abs(med - 12 * kRaw) <= this.cfg.tolPt) {
      const agree = ds.filter((d) => Math.abs(d - 12 * kRaw) <= this.cfg.tolPt).length / ds.length;
      if (agree >= this.cfg.agreeMin) { cand = kRaw as -1 | 0 | 1; }
    }

    if (cand === null) {
      if (this.badSince === null) { this.badSince = t; }
      if (this.cur !== null && t - this.badSince >= this.cfg.switchSec) { this.cur = null; }
      this.cand = null;
      this.candSince = null;
      return this.cur;
    }

    this.badSince = null;
    if (cand === this.cur) {
      this.cand = null;
      this.candSince = null;
      return this.cur;
    }
    if (this.cand !== cand) {
      this.cand = cand;
      this.candSince = t;
    }
    /* Первое назначение — как только окно набрано. Смена — гистерезис switchSec. */
    const ready = this.cur === null
      ? span >= this.cfg.windowSec - 1e-9
      : this.candSince !== null && t - this.candSince >= this.cfg.switchSec;
    if (ready) {
      this.cur = cand;
      this.cand = null;
      this.candSince = null;
    }
    return this.cur;
  }
}
