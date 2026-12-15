/**
 * 702 · 01.12 · read-only root predicate for the octave ghost in `lengthen`.
 *
 * The legacy residue test used a rectangular window where 1%/20% thresholds
 * sit inside Hann/rect leakage: a breathy chorus with H1 < H2 satisfies both
 * conditions and the detector picks f/2 for a whole note. Gwen_iss_2 round 3
 * showed that a Hann window plus a local-floor prominence gate removes that
 * false positive without recalibrating the 1%/20% thresholds: ratios of two
 * real peaks are window-invariant, only leakage numerators change.
 *
 * Pure module, no DOM, no state. `legacy` preserves current behaviour exactly.
 */
import { goertzel, hannCopy, peakProminence } from './octave-evidence';

export type ResidueMode = 'legacy' | 'both';

/** Prominence multiplier over the local leakage floor (HANN convention). */
export const KAPPA_HANN = 9.97;

export interface ResidueEvidence {
  absent: boolean;
  ePicked: number;
  eLower: number;
  eThird: number;
  ratio: number;
  prominence: number;
  ratioGate: boolean;
  promGate: boolean;
  lowerGate: boolean;
}

/**
 * Decision "the fundamental is physically absent" for the candidate f0.
 * `mode='legacy'` keeps the original order of operations byte-for-byte.
 */
export function fundamentalAbsent(
  frame: Float32Array,
  sampleRate: number,
  f0: number,
  mode: ResidueMode = 'legacy',
  kappa: number = KAPPA_HANN,
): ResidueEvidence {
  const eP = goertzel(frame, sampleRate, f0);
  const eL = goertzel(frame, sampleRate, f0 / 2);
  const e3 = goertzel(frame, sampleRate, 1.5 * f0);
  const ratio = e3 / Math.max(eP, 1e-12);
  const lowerGate = eL < 0.2 * Math.max(eP, 1e-12);
  if (mode === 'legacy') {
    const ratioGate = ratio > 0.01;
    return {
      absent: ratioGate && lowerGate,
      ePicked: eP, eLower: eL, eThird: e3, ratio, prominence: 0,
      ratioGate, promGate: true, lowerGate,
    };
  }
  const w = hannCopy(frame);
  const hP = goertzel(w, sampleRate, f0);
  const hL = goertzel(w, sampleRate, f0 / 2);
  const h3 = goertzel(w, sampleRate, 1.5 * f0);
  const hRatio = h3 / Math.max(hP, 1e-12);
  const prominence = peakProminence(w, sampleRate, 1.5 * f0);
  const ratioGate = hRatio > 0.01;
  const promGate = h3 > kappa * Math.max(
    (() => {
      const bin = sampleRate / frame.length, p: number[] = [];
      for (const m of [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25]) {
        p.push(goertzel(w, sampleRate, 1.5 * f0 + m * bin));
      }
      p.sort((a, b) => a - b);
      return (p[2] + p[3]) / 2;
    })(),
    1e-12,
  );
  const hLower = hL < 0.2 * Math.max(hP, 1e-12);
  return {
    absent: ratioGate && promGate && hLower,
    ePicked: hP, eLower: hL, eThird: h3, ratio: hRatio, prominence,
    ratioGate, promGate, lowerGate: hLower,
  };
}

/* ────────────────────────────────────────────────────────────────────────────
 * 702 · 01.12 · odd-comb (Gwen_iss_2, раунд 2, U1) — ОДИН признак на оба
 * направления. Выше — предикат residue (решение «основного тона нет»).
 * Ниже — доказательство «у гипотезы есть свой нечётный ряд».
 *
 * Разница принципиальна и это причина, по которой блок живёт отдельно:
 *   residue  спрашивает «слаба ли основная на выбранной частоте относительно
 *            СВОИХ гармоник» — и потому ломается, когда у верной октавы H1 слаб
 *            (придыхание, фальцет): отношение падает вместе с H1, гейт проходит,
 *            октава уезжает вниз. Замер Центра: 44 сломанных против 25 починенных.
 *   odd(g)   спрашивает «стоит ли нечётная серия (g, 3g, 5g) над СВОИМ локальным
 *            полом» — нормировка на шум, а не на громкость голоса, поэтому признак
 *            почти нечувствителен к уровню H1 (при ослаблении H1 пол падает
 *            быстрее пика, и odd РАСТЁТ, а не падает).
 *
 * Инварианты (нарушение = баг):
 *  - чистые функции, вход не мутируется, состояния модуля нет, DOM нет;
 *  - конвенция медианы одна на все числа: (p[2]+p[3])/2 по шести пробам;
 *  - Гёрцель/Ханн — те же, что в octave-evidence.ts (числа сравнимы);
 *  - по умолчанию ничего не включает: потребители — только опции слоёв.
 * ──────────────────────────────────────────────────────────────────────────── */

/** Пробы вокруг частоты, в бинах. Одна конвенция с peakProminence. */
export const ODD_PROBES = [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25] as const;

/**
 * Порог π. ⚠️ Выведен Gwen_iss_2 на СИНТЕТИЧЕСКИХ популяциях (402 истины /
 * 402 призрака): sqrt(maxGhost 5.762 · minTruth 128.87) = 27.25, зазор 22.4×.
 * На нашем корпусе проверяется отдельным замером (odd-coverage); до него
 * это значение «из двух популяций», и в отчётах его нельзя звать оптимальным.
 */
export const PI_ODD = 27.25;

const ODD_F0_MIN = 60;
const ODD_F0_MAX = 1200;

/** Локальный пол: медиана шести межбинных проб по Ханн-копии. */
export function oddFloor(win: Float32Array, sampleRate: number, hz: number): number {
  const bin = sampleRate / win.length;
  const p: number[] = [];
  for (const m of ODD_PROBES) {p.push(goertzel(win, sampleRate, hz + m * bin));}
  p.sort((a, b) => a - b);
  return (p[2] + p[3]) / 2;
}

export interface OddScore {
  /** (E(g)+E(3g)+E(5g)) / (F(g)+F(3g)+F(5g)) */
  score: number;
  energy: number;
  floor: number;
  inRange: boolean;
}

/**
 * odd(g) по УЖЕ оконной копии. Единственная точка, где считается признак:
 * обе публичные обёртки ниже зовут её, поэтому числа сравнимы.
 *
 * ⚠️ Ловушка, на которой уже поймались: если передать сюда результат hannCopy,
 * а потом ещё раз вызвать обёртку с сырым кадром — окно применится дважды,
 * главный лепесток расширится, пробы ±1.25 бина попадут ВНУТРЬ него, пол
 * задерётся и score упадёт в 20 раз (замер: 273.8 → 14.1). Поэтому оконная
 * копия и сырой кадр — разные функции, а не флаг.
 */
export function oddCombScoreHann(win: Float32Array, sampleRate: number, hz: number): OddScore {
  if (!(hz > 0) || !(sampleRate > 0) || win.length < 256) {
    return { score: 0, energy: 0, floor: 0, inRange: false };
  }
  let e = 0;
  let f = 0;
  for (const k of [1, 3, 5]) {
    e += goertzel(win, sampleRate, k * hz);
    f += oddFloor(win, sampleRate, k * hz);
  }
  return {
    score: e / Math.max(f, 1e-12),
    energy: e,
    floor: f,
    inRange: hz >= ODD_F0_MIN && hz <= ODD_F0_MAX,
  };
}

/**
 * odd(g) по СЫРОМУ кадру: окно накладывается здесь.
 * Знаменатель — СВОЙ пол, не чётная серия: чётная серия меряет масштаб голоса
 * и тембр, а нам нужен масштаб шума.
 */
export function oddCombScore(frame: Float32Array, sampleRate: number, hz: number): OddScore {
  return oddCombScoreHann(hannCopy(frame), sampleRate, hz);
}

export interface LengthenVerdict {
  allow: boolean;
  target: OddScore;
  reason: string;
}

/**
 * root-v2: спуск на октаву разрешён ⇔ у НИЖНЕЙ гипотезы есть свой нечётный ряд.
 * Условия «третья >1 %» и «нижняя основная <20 %» здесь отсутствуют намеренно:
 * второе требует, чтобы нижней основной НЕ было, а у настоящей субгармоники
 * (полный ряд от 98 Гц) она есть и сильна — старый гейт блокировал верный спуск.
 */
export function lengthenAllowed(
  frame: Float32Array,
  sampleRate: number,
  f0: number,
  pi: number = PI_ODD,
): LengthenVerdict {
  const w = hannCopy(frame);
  const t = oddCombScoreHann(w, sampleRate, f0 / 2);
  if (!t.inRange) {return { allow: false, target: t, reason: 'target-out-of-range' };}
  return {
    allow: t.score >= pi,
    target: t,
    reason: t.score >= pi ? 'lower-odd-series-real' : 'lower-odd-series-absent',
  };
}

export interface LiftVerdict {
  allow: boolean;
  cur: OddScore;
  up: OddScore;
  reason: string;
}

/**
 * Вето субслоя: поднимать нельзя, если у ТЕКУЩЕГО кандидата ряд реален
 * (значит он не призрак, а верная нота со слабым H1) или у цели ряда нет.
 */
export function liftAllowed(
  frame: Float32Array,
  sampleRate: number,
  g: number,
  pi: number = PI_ODD,
): LiftVerdict {
  const w = hannCopy(frame);
  const cur = oddCombScoreHann(w, sampleRate, g);
  const up = oddCombScoreHann(w, sampleRate, 2 * g);
  if (!up.inRange) {return { allow: false, cur, up, reason: 'target-out-of-range' };}
  if (cur.score >= pi) {return { allow: false, cur, up, reason: 'own-odd-series-real' };}
  if (up.score < pi) {return { allow: false, cur, up, reason: 'target-odd-series-absent' };}
  return { allow: true, cur, up, reason: 'ghost-confirmed' };
}

export interface GuardVerdict {
  veto: boolean;
  bestK: number;
  best: number;
}

/**
 * guardUp: если под выбранным g лежит гипотеза с реальным нечётным рядом,
 * то g — возможно гармоника. Высота не меняется, кадр помечается спорным.
 * Порог тот же π, отдельной калибровки не требует.
 */
export function guardUp(
  frame: Float32Array,
  sampleRate: number,
  g: number,
  pi: number = PI_ODD,
): GuardVerdict {
  const w = hannCopy(frame);
  let bestK = 0;
  let best = 0;
  for (const k of [2, 3, 4, 5, 7]) {
    const h = g / k;
    if (h < ODD_F0_MIN) {continue;}
    const s = oddCombScoreHann(w, sampleRate, h).score;
    if (s > best) {best = s; bestK = k;}
  }
  return { veto: best >= pi, bestK, best };
}
