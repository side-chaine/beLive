/**
 * ПичЛайн · кадровый сигнал «в зоне / выше / ниже» (R2, канон 702 от 03.12.2026).
 *
 * Что считает. На каждом кадре — отклонение спетой высоты от цели, затем медиана
 * отклонения по каузальному окну (7 кадров назад, только кадры с той же целью),
 * затем зона с гистерезисом: вход по 35.8 ц, выход по 50 ц и только если певец уже
 * был в зоне. Вердикт ничего не пишет обратно в слой: ни f0Cents, ни флаги.
 *
 * Почему порог именно такой. 50 ц — полполутона сетки 12-TET: это якорь, решение,
 * а не замер. Зазор 14.17 — p90 шага медианы по каноническому ядру девяти стемов
 * (11 266 пар, dmin = 4); вход = 50 − 14.17 = 35.83, в код ставится литерал 35.8.
 * 35.8 и 35.83 различаются на трёх кадрах корпуса и ни на одном вердикте.
 *
 * Три ловушки, заложенные в конструкцию.
 *   1. Знаменатель. `reason === 'ok'` — единственный. Кадр разрыва удерживает
 *      прошлую зону (цвет), но вердикта на нём нет, поэтому `zone !== 'unclear'`
 *      даёт на 164 кадра больше на BTH и любую долю завышает.
 *   2. Префикс среза. `hitAt` равен `hitTrack` только для последнего элемента
 *      среза: сброс ищется на позиции ≤ i − windowFrames + 1, отступ ещё на окно
 *      назад. Префикс — разогрев с неполными окнами, показывать его нельзя.
 *   3. Октава. Кадр с |dev| ≥ 600 не судится, но из окна не выбрасывается:
 *      гейт стоит второй раз на медиане. Это разные проверки, не дубль.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 * Ни одного нового порога: все константы названы и пришли из решений R2.
 */

import type { Frame, Meta } from '../../components/pitchviz/contract';

export type Zone = 'in' | 'above' | 'below' | 'unclear';

export type HitReason =
  | 'ok' | 'pending' | 'gap' | 'no-pitch' | 'no-target' | 'not-ref'
  | 'unconfirmed' | 'veto' | 'low-conf' | 'creak' | 'aperiodic' | 'octave' | 'no-window';

export interface HitSample {
  frame: Frame;
  /** Цель кадра в центах (refMidi * 100); null = эталона нет. */
  targetCents: number | null;
}

export interface HitVerdict {
  zone: Zone;
  reason: HitReason;
  devCents: number | null;
  statCents: number | null;
  n: number;
}

export interface HitParams {
  hopSamples: number;
  sampleRateHz: number;
  confFloor: number;
  zoneInCents: number;
  zoneOutCents: number;
  windowFrames: number;
  confirmFrames: number;
  maxGapFrames: number;
  depthMax: number;
  octaveCents: number;
}

/** Якорь: полполутона сетки 12-TET. Решение 702 (Q1), не замер. */
export const ZONE_ANCHOR_CENTS = 50;

/** Зазор p90 |Δstat| по каноническому ядру 9 стемов: замер 007 (11 266 пар, dmin = 4), принят 702 03.12.2026. */
export const THETA_GAP_CORPUS_V2 = 14.17;

/** Единственный вход в зону. Канон: литерал 35.8, а не 50 − 14.17. */
export const ZONE_IN_CENTS = 35.8;

const absent = (s: HitSample): boolean => s.frame.f0Cents === null || s.targetCents === null;

function unusable(s: HitSample, p: HitParams): HitReason | null {
  const f = s.frame;
  if (f.f0Cents === null) return 'no-pitch';
  if (s.targetCents === null) return 'no-target';
  if (f.source !== 'ref') return 'not-ref';
  if (f.unconfirmed) return 'unconfirmed';
  if (f.vetoReason !== null) return 'veto';
  if (!(f.conf >= p.confFloor)) return 'low-conf';
  if (f.creak) return 'creak';
  if (f.depth !== null && f.depth >= p.depthMax) return 'aperiodic';
  return null;
}

const devOf = (s: HitSample): number => (s.frame.f0Cents as number) - (s.targetCents as number);

/** Октавные кадры из окна НЕ выбрасываются: гейт стоит второй раз на статистике. */
function statAt(s: readonly HitSample[], i: number, p: HitParams): { med: number; n: number } | null {
  const t = (s[i] as HitSample).targetCents;
  const vals: number[] = [];
  for (let j = Math.max(0, i - p.windowFrames + 1); j <= i; j += 1) {
    const q = s[j] as HitSample;
    if (absent(q) || q.targetCents !== t || unusable(q, p) !== null) continue;
    vals.push(devOf(q));
  }
  if (vals.length === 0) return null;
  vals.sort((a, b) => a - b);
  return { med: vals[vals.length >> 1] as number, n: vals.length };
}

const zoneOf = (v: number, thr: number): Zone => (Math.abs(v) <= thr ? 'in' : v > 0 ? 'above' : 'below');

export function hitTrack(samples: readonly HitSample[], p: HitParams): HitVerdict[] {
  const out: HitVerdict[] = [];
  let zone: Zone = 'unclear';
  let pending: Zone | null = null;
  let run = 0;
  let gap = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i] as HitSample;
    if (absent(s)) {
      gap += 1;
      if (gap > p.maxGapFrames) {
        zone = 'unclear';
        pending = null;
        run = 0;
      }
      out.push({
        zone: gap <= p.maxGapFrames ? zone : 'unclear',
        reason: 'gap',
        devCents: null,
        statCents: null,
        n: 0,
      });
      continue;
    }
    gap = 0;
    const dev = devOf(s);
    const why = unusable(s, p) ?? (Math.abs(dev) >= p.octaveCents ? 'octave' : null);
    if (why !== null) {
      zone = 'unclear';
      pending = null;
      run = 0;
      out.push({ zone: 'unclear', reason: why, devCents: dev, statCents: null, n: 0 });
      continue;
    }
    const w = statAt(samples, i, p);
    if (w === null) {
      zone = 'unclear';
      pending = null;
      run = 0;
      out.push({ zone: 'unclear', reason: 'no-window', devCents: dev, statCents: null, n: 0 });
      continue;
    }
    if (Math.abs(w.med) >= p.octaveCents) {
      zone = 'unclear';
      pending = null;
      run = 0;
      out.push({ zone: 'unclear', reason: 'octave', devCents: dev, statCents: w.med, n: w.n });
      continue;
    }
    const cand = zoneOf(w.med, zone === 'in' ? p.zoneOutCents : p.zoneInCents);
    if (cand === zone) {
      pending = null;
      run = 0;
    } else {
      if (pending === cand) run += 1;
      else {
        pending = cand;
        run = 1;
      }
      if (run >= p.confirmFrames) {
        zone = cand;
        pending = null;
        run = 0;
      }
    }
    out.push({
      zone,
      reason: zone === 'unclear' ? 'pending' : 'ok',
      devCents: dev,
      statCents: w.med,
      n: w.n,
    });
  }
  return out;
}

/**
 * Последний кадр-сброс на позиции ≤ j0, после которого состояние заведомо
 * (unclear, null, 0). Возвращает индекс сброса, а не r + 1: смещение на единицу
 * даёт 90 расхождений из 9191 на октавных сериях.
 */
function lastReset(s: readonly HitSample[], j0: number, p: HitParams): number {
  for (let j = j0; j >= 0; j -= 1) {
    const q = s[j] as HitSample;
    if (absent(q)) {
      let g = 0;
      for (let k = j; k >= 0 && absent(s[k] as HitSample); k -= 1) g += 1;
      if (g > p.maxGapFrames) return j;
      continue;
    }
    if (unusable(q, p) !== null) return j;
    if (Math.abs(devOf(q)) >= p.octaveCents) return j;
    const w = statAt(s, j, p);
    if (w === null || Math.abs(w.med) >= p.octaveCents) return j;
  }
  return 0;
}

/**
 * Вердикт на кадре без прогона всего массива.
 * Равен потоку ТОЛЬКО для последнего элемента среза: префикс — разогрев.
 */
export function hitAt(samples: readonly HitSample[], i: number, p: HitParams): HitVerdict {
  const j0 = Math.max(0, i - p.windowFrames + 1);
  const r = lastReset(samples, j0, p);
  const from = Math.max(0, r - (p.windowFrames - 1));
  const tail = hitTrack(samples.slice(from, i + 1), p);
  return tail[i - from] as HitVerdict;
}

/** Параметры из meta. Зазор разрыва приходит снаружи: у него нет честного дефолта. */
export function hitParamsFrom(
  meta: Meta,
  gapBreakMs: number,
  zoneInCents: number = ZONE_IN_CENTS,
  zoneOutCents: number = ZONE_ANCHOR_CENTS,
): HitParams {
  const hopMs = (meta.hopSamples / meta.sr) * 1000;
  return {
    hopSamples: meta.hopSamples,
    sampleRateHz: meta.sr,
    confFloor: meta.confFloor,
    zoneInCents,
    zoneOutCents,
    windowFrames: 7,
    confirmFrames: meta.draw.confirm,
    maxGapFrames: Math.max(0, Math.floor(gapBreakMs / hopMs)),
    depthMax: 0.5,
    octaveCents: 600,
  };
}

/** Доли зон. Знаменатель — кадры с reason === 'ok', не zone !== 'unclear'. */
export interface ZoneShares {
  judged: number;
  judgedSec: number;
  in: number;
  above: number;
  below: number;
  inShare: number | null;
  aboveShare: number | null;
  belowShare: number | null;
}

export function zoneShares(v: readonly HitVerdict[], hopSec: number): ZoneShares {
  let inn = 0;
  let above = 0;
  let below = 0;
  for (const x of v) {
    if (x.reason !== 'ok') continue;
    if (x.zone === 'in') inn += 1;
    else if (x.zone === 'above') above += 1;
    else if (x.zone === 'below') below += 1;
  }
  const judged = inn + above + below;
  return {
    judged,
    judgedSec: judged * hopSec,
    in: inn,
    above,
    below,
    inShare: judged > 0 ? inn / judged : null,
    aboveShare: judged > 0 ? above / judged : null,
    belowShare: judged > 0 ? below / judged : null,
  };
}

/**
 * Три линейки R3. Не смешиваются и не выводятся одна из другой.
 * null = знаменатель не посчитан, а не ноль.
 */
export interface Denominators {
  voiced: number | null;
  judgedLayerOff: number | null;
  judgedLayerOn: number | null;
  absent: string[];
}

export function denominators(input: {
  voicedFrames: number | null;
  layerOff: readonly HitVerdict[] | null;
  layerOn: readonly HitVerdict[] | null;
}): Denominators {
  const absentKeys: string[] = [];
  const count = (v: readonly HitVerdict[] | null, key: string): number | null => {
    if (v === null) {
      absentKeys.push(key);
      return null;
    }
    let n = 0;
    for (const x of v) if (x.reason === 'ok') n += 1;
    return n;
  };
  const voiced = input.voicedFrames;
  if (voiced === null) absentKeys.push('voiced');
  return {
    voiced,
    judgedLayerOff: count(input.layerOff, 'judgedLayerOff'),
    judgedLayerOn: count(input.layerOn, 'judgedLayerOn'),
    absent: absentKeys,
  };
}
