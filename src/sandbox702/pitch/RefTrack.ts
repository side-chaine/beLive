/**
 * RefTrack — типизированное кольцо эталона (MAP-2 §4.3, §7, N4).
 *
 * Заменяет `RefPoint[] + refHzAt`: хранит метку ВРЕМЕНИ СОДЕРЖИМОГО
 * (контент-центр) и отдаёт СОСТОЯНИЕ, а не «что нашёл».
 *
 * Почему это важно (N4): старый `refHzAt` проверял свежесть по ПОСЛЕДНЕЙ точке,
 * но возвращал точку ≤ t без проверки её возраста. Внутренний провал эталона
 * (<0.5 с: дыхание, согласная) отдавал старую ноту как «эталон».
 *
 * state:
 *   absent — тапа нет / кольцо пусто;
 *   silent — стем молчит ≥ holdMs (source='none', reason='ref-silent');
 *   hold   — точка старше 1 шага, но ≤ holdMs;
 *   live   — точка свежее 1 шага.
 */
export type RefState = 'live' | 'hold' | 'silent' | 'absent';

export interface RefLookup {
  hz: number | null;
  /** возраст найденной точки относительно tLook, мс */
  ageMs: number;
  state: RefState;
}

export interface RefTrackConfig {
  capacity?: number;
  /** граница live/hold — обычно 1 шаг кадра, мс */
  liveMs?: number;
  /** граница hold/silent, мс */
  holdMs?: number;
}

export class RefTrack {
  private t: Float64Array;
  private hz: Float32Array;
  private cf: Float32Array;
  private cap: number;
  private head = 0;
  private count = 0;
  private liveMs: number;
  private holdMs: number;

  constructor(cfg: RefTrackConfig = {}) {
    this.cap = Math.max(8, cfg.capacity ?? 600);
    this.liveMs = cfg.liveMs ?? 46;
    this.holdMs = cfg.holdMs ?? 120;
    this.t = new Float64Array(this.cap);
    this.hz = new Float32Array(this.cap);
    this.cf = new Float32Array(this.cap);
  }

  /** tContentSec — метка ЦЕНТРА содержимого кадра (не «now»). */
  push(tContentSec: number, hz: number, conf = 1): void {
    if (!(hz > 0)) return;
    const i = this.head;
    this.t[i] = tContentSec;
    this.hz[i] = hz;
    this.cf[i] = conf;
    this.head = (i + 1) % this.cap;
    if (this.count < this.cap) this.count++;
  }

  private newestIdx(): number {
    return (this.head - 1 + this.cap) % this.cap;
  }

  /**
   * @param tLookSec момент, на который ищем эталон (уже с вычтенным Δ)
   * @param tNowSec  текущее время — для оценки свежести (state)
   */
  lookup(tLookSec: number, tNowSec: number = tLookSec): RefLookup {
    if (this.count === 0) return { hz: null, ageMs: Infinity, state: 'absent' };

    const ni = this.newestIdx();
    const newestAgeMs = (tNowSec - this.t[ni]) * 1000;
    const state: RefState =
      newestAgeMs <= this.liveMs ? 'live'
        : newestAgeMs <= this.holdMs ? 'hold'
          : 'silent';

    let found = -1;
    for (let k = 0; k < this.count; k++) {
      const idx = (ni - k + this.cap) % this.cap;
      if (this.t[idx] <= tLookSec) { found = idx; break; }
    }
    if (found < 0) return { hz: null, ageMs: newestAgeMs, state };
    return { hz: this.hz[found], ageMs: (tLookSec - this.t[found]) * 1000, state };
  }

  get size(): number { return this.count; }

  clear(): void {
    this.head = 0;
    this.count = 0;
  }
}
