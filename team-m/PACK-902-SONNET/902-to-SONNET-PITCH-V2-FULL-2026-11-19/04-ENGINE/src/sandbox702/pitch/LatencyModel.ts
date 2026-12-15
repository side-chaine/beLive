/**
 * LatencyModel — ЕДИНСТВЕННЫЙ писатель Δ (MAP-2 §4.2, N2).
 *
 * Δ — ТОЛЬКО физика + певец: out_pb + in_mic + s_певец.
 * Метки времени больше ничего не «подгоняют» — они контент-центр (S1).
 *
 * Режимы:
 *   off    — S1: Δ_used = physFactor · deltaPhys (вход не считаем: inputLatency
 *            не стандарт; S1 берёт только outputLatency).
 *   shadow — S3: оценщик пишет deltaEst, но Δ_used не меняется (сверка на логах).
 *   on     — S5: при conf ≥ порога Δ_used = deltaEst.
 *
 * Почему 0.8·phys по умолчанию: E3 показывает, что НЕДООЦЕНКА Δ дешевле
 * переоценки (P=150: Δ80 → 91, Δ250 → 84).
 */
export type TauEstMode = 'off' | 'shadow' | 'on';

export interface LatencyConfig {
  tauEstMode: TauEstMode;
  /** доля физики, когда оценщик не уверен */
  physFactor: number;
  /** нижний кламп Δ, мс (S2: ≥ lag·шаг + запас) */
  deltaClampMinMs: number;
  /** порог confidence, чтобы доверять deltaEst */
  estConfThreshold: number;
}

export const LATENCY_DEFAULTS: LatencyConfig = {
  tauEstMode: 'off',
  physFactor: 0.8,
  deltaClampMinMs: 0,
  estConfThreshold: 0.6,
};

export interface LatencySnapshot {
  deltaPhysMs: number;
  deltaEstMs: number;
  deltaConf: number;
  deltaUsedMs: number;
  mode: TauEstMode;
}

export class LatencyModel {
  private deltaPhysMs = 0;
  private deltaEstMs = 0;
  private deltaConf = 0;

  constructor(private cfg: LatencyConfig = LATENCY_DEFAULTS) {}

  /** Единственная точка записи физики. in может отсутствовать → 0. */
  setPhysics(outputLatencySec: number, inputLatencySec = 0): void {
    const out = Number.isFinite(outputLatencySec) ? outputLatencySec : 0;
    const inp = Number.isFinite(inputLatencySec) ? inputLatencySec : 0;
    this.deltaPhysMs = Math.max(0, (out + inp) * 1000);
  }

  /** Оценщик (S3+) пишет сюда; в shadow не влияет на used. */
  setEstimate(deltaMs: number, conf: number): void {
    this.deltaEstMs = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
    this.deltaConf = Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : 0;
  }

  get snapshot(): LatencySnapshot {
    const trusted =
      this.cfg.tauEstMode === 'on' &&
      this.deltaEstMs > 0 &&
      this.deltaConf >= this.cfg.estConfThreshold;
    let used = trusted ? this.deltaEstMs : this.cfg.physFactor * this.deltaPhysMs;
    used = Math.max(this.cfg.deltaClampMinMs, used);
    return {
      deltaPhysMs: this.deltaPhysMs,
      deltaEstMs: this.deltaEstMs,
      deltaConf: this.deltaConf,
      deltaUsedMs: used,
      mode: this.cfg.tauEstMode,
    };
  }

  get deltaUsedSec(): number {
    return this.snapshot.deltaUsedMs / 1000;
  }

  reset(): void {
    this.deltaPhysMs = 0;
    this.deltaEstMs = 0;
    this.deltaConf = 0;
  }
}
