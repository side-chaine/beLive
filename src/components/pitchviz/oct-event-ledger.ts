// Гвен_52 · R43 FIX-v2 · oct-event-ledger.ts
// MF-2: сравнение возврата/плато с допуском в центах; голое === на непрерывных центах запрещено.
//       базлайн ЗАМОРАЖИВАЕТСЯ на старте события; RETURN-GUARD снимает ложный второй залп.
//       потолок события = 6 кадров (пин Центра), W=13 не раздувается.
// MF-3: familyKey → матч по пересечению интервалов ±1 кадр; eatenByStabilize считается по матчу.
// R3 Центра: границы i0/i1 убраны из contentHash, добавлен stabilizeVersion; границы живут в boundaryHash.
// Чистый модуль: no React/DOM/node. stabilizeFrames НЕ реимплементируется (B2).

export type OctLayer = 'raw' | 'decision';
export type OctKind = 'SHORT_GLITCH' | 'TRUE_MOVE' | 'INTERVAL';
export type OctClaim = 'glitch' | 'move' | 'long-kept' | 'unresolved' | 'needs-ear';
export type MainDirection = 'backward' | 'forward' | 'centered';

export interface OctEvent {
  layer: OctLayer;
  i0: number;
  i1: number;
  lenFrames: number;
  deltaCents: number;
  k: number;
  residualCents: number;
  octaveForm: boolean;
  kind: OctKind;
  claim: OctClaim;
  foldEligible: boolean;
  applied: boolean;
  /** отображаемый id; для матчинга НЕ используется (B4) */
  familyKey: string;
}

export interface OctOpts {
  tauCents: number;
  minDeviationCents: number;
  localMainW: number;
  nullGapG: number;
  /** пин Центра: потолок события 6 кадров, а не Lmax=8 */
  eventCeilingFrames: number;
  plateauMin: number;
  slopeFloorStPerSec: number;
  dtSec: number;
  /** MF-2: допуск сравнения возврата/плато; 0 допустим только на квантованном входе */
  tolCents: number;
  mainDirection: MainDirection;
  allowDoubleOctaveFold: boolean;
  /** R3: версия stabilize фиксируется в contentHash вместо границ */
  stabilizeVersion: string;
}

export const OCT_DEFAULT: OctOpts = {
  tauCents: 50,
  minDeviationCents: 600,
  localMainW: 13,
  nullGapG: 4,
  eventCeilingFrames: 6,
  plateauMin: 3,
  slopeFloorStPerSec: 0.5,
  dtSec: 0.023197,
  tolCents: 25,
  mainDirection: 'backward',
  allowDoubleOctaveFold: false,
  stabilizeVersion: 'none',
};

const med = (a: readonly number[]): number | null => {
  if (a.length === 0) return null;
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1];
};

const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol;

export function octaveForm(
  deltaCents: number, tauCents: number,
): { k: number; residualCents: number; isForm: boolean } {
  const k = Math.round(deltaCents / 1200);
  const residualCents = Math.abs(deltaCents - 1200 * k);
  return { k, residualCents, isForm: k !== 0 && residualCents <= tauCents };
}

/** backward — канон v1.1. forward/centered существуют только чтобы T8 мог их убить. */
export function localMain(
  vals: readonly (number | null)[], W: number, G: number, dir: MainDirection = 'backward',
): (number | null)[] {
  const n = vals.length;
  if (dir === 'backward') {
    const out: (number | null)[] = [];
    const hist: number[] = [];
    let gap = 0;
    for (const v of vals) {
      if (v === null) {
        gap += 1;
        if (gap > G) hist.length = 0;
        out.push(med(hist));
        continue;
      }
      gap = 0;
      out.push(med(hist));
      hist.push(v);
      if (hist.length > W) hist.shift();
    }
    return out;
  }
  const half = W >> 1;
  const out: (number | null)[] = [];
  for (let i = 0; i < n; i += 1) {
    const w: number[] = [];
    const lo = dir === 'forward' ? i + 1 : Math.max(0, i - half);
    const hi = dir === 'forward' ? Math.min(n - 1, i + W) : Math.min(n - 1, i + half);
    for (let k = lo; k <= hi; k += 1) {
      const v = vals[k];
      if (v !== null) w.push(v);
    }
    out.push(med(w));
  }
  return out;
}

/**
 * Один слой = один замер. layer='raw' — READ-ONLY: foldEligible/applied всегда false.
 * Базлайн события берётся один раз на i0 и НЕ дрейфует вместе с медианой.
 */
export function octLedger(
  vals: readonly (number | null)[], layer: OctLayer, o: OctOpts = OCT_DEFAULT,
): OctEvent[] {
  const main = localMain(vals, o.localMainW, o.nullGapG, o.mainDirection);
  const ev: OctEvent[] = [];
  const n = vals.length;
  let i = 0;
  let lastBase: number | null = null;
  while (i < n) {
    const vi = vals[i];
    const mi = main[i];
    if (vi === null || mi === null || Math.abs(vi - mi) < o.minDeviationCents) { i += 1; continue; }
    // RETURN-GUARD (B5): после залпа >6 кадров backward-медиана ещё держит высоту залпа,
    // а значение уже вернулось на прежнее плато. Без стража возврат читается как второй залп
    // и событие делится надвое. Страж сравнивает с базой ПРЕДЫДУЩЕГО события.
    if (lastBase !== null && near(vi, lastBase, o.tolCents) && !near(mi, lastBase, o.tolCents)) {
      i += 1; continue;
    }
    const base = mi;
    let j = i + 1;
    while (j < n) {
      const vj = vals[j];
      if (vj === null) break;
      if (Math.abs(vj - base) < o.minDeviationCents) break;
      j += 1;
    }
    const run = vals.slice(i, j).filter((x): x is number => x !== null);
    const m = med(run);
    const deltaCents = (m === null ? base : m) - base;
    const { k, residualCents, isForm } = octaveForm(deltaCents, o.tauCents);

    let returns = false;
    for (let q = j; q < Math.min(n, j + o.plateauMin + 2); q += 1) {
      const vq = vals[q];
      if (vq !== null && near(vq, base, o.tolCents)) { returns = true; break; }
    }
    let pb = 0;
    for (let q = i - 1; q >= 0; q -= 1) {
      const vq = vals[q];
      if (vq === null || !near(vq, base, o.tolCents)) break;
      pb += 1;
    }
    let pa = 0;
    for (let q = j; q < n; q += 1) {
      const vq = vals[q];
      if (vq === null || !near(vq, base, o.tolCents)) break;
      pa += 1;
    }

    const lenFrames = j - i;
    const slope = Math.abs(deltaCents / 100) / Math.max(lenFrames * o.dtSec, 1e-9);
    const withinCeiling = lenFrames <= o.eventCeilingFrames;

    let kind: OctKind;
    let claim: OctClaim;
    let eligible: boolean;
    if (!isForm) {
      kind = 'INTERVAL'; claim = 'unresolved'; eligible = false;
    } else if (Math.abs(k) >= 2 && !o.allowDoubleOctaveFold) {
      kind = withinCeiling && returns ? 'SHORT_GLITCH' : 'TRUE_MOVE';
      claim = 'needs-ear'; eligible = false;
    } else if (returns && withinCeiling && pb >= o.plateauMin && pa >= o.plateauMin) {
      kind = 'SHORT_GLITCH'; claim = 'glitch'; eligible = true;
    } else if (!returns && !withinCeiling && slope >= o.slopeFloorStPerSec) {
      kind = 'TRUE_MOVE'; claim = 'move'; eligible = false;
    } else {
      kind = 'TRUE_MOVE'; claim = 'long-kept'; eligible = false;
    }

    const readOnly = layer === 'raw';
    ev.push({
      layer, i0: i, i1: j, lenFrames, deltaCents, k, residualCents, octaveForm: isForm,
      kind, claim, foldEligible: readOnly ? false : eligible, applied: false,
      familyKey: `${i}:${j}:${k}`,
    });
    lastBase = base;
    i = j;
  }
  return ev;
}

/** ?a8octfix меняет ТОЛЬКО applied; реестр и счётчики событий не переписываются. */
export function applyFolds(decision: readonly OctEvent[], on: boolean): OctEvent[] {
  return decision.map((e) => ({ ...e, applied: on && e.foldEligible }));
}

/** MF-3: пересечение интервалов с допуском ±slack кадров. */
export function intervalsOverlap(
  a: { i0: number; i1: number }, b: { i0: number; i1: number }, slack = 1,
): boolean {
  return a.i0 - slack < b.i1 && b.i0 - slack < a.i1;
}

export interface OctLedgerSummary {
  rawFragments: number;
  decisionFragments: number;
  rawFoldEligible: number;
  decisionFoldEligible: number;
  decisionFoldedFrames: number;
  /** число физических событий = компонент связности по пересечению ±1 */
  families: number;
  /** raw-события БЕЗ пересечения ни с одним decision-событием */
  eatenByStabilize: number;
  overlapMatched: number;
  doubleCountOk: boolean;
  needsEar: number;
  unresolved: number;
  byKind: Record<OctKind, number>;
}

/**
 * families/eaten считаются по ПЕРЕСЕЧЕНИЮ, не по i:j:k (B4).
 * doubleCountOk пересчитывается независимо через Set — тождество «families = decision + eaten»
 * больше не используется: оно арифметически верно, но смысл «съеденного» завышало.
 */
export function summarize(
  raw: readonly OctEvent[], decision: readonly OctEvent[], slack = 1,
): OctLedgerSummary {
  const all = [...raw, ...decision].map((e) => ({ i0: e.i0, i1: e.i1 })).sort((a, b) => a.i0 - b.i0);
  let families = 0;
  let curEnd = -Infinity;
  for (const s of all) {
    if (s.i0 - slack >= curEnd) { families += 1; curEnd = s.i1; }
    else curEnd = Math.max(curEnd, s.i1);
  }
  let eaten = 0;
  let matched = 0;
  for (const r of raw) {
    const hit = decision.some((d) => intervalsOverlap(r, d, slack));
    if (hit) matched += 1; else eaten += 1;
  }
  const foldedIdx = new Set<number>();
  let foldedSum = 0;
  for (const e of decision) {
    if (!e.applied) continue;
    foldedSum += e.lenFrames;
    for (let k = e.i0; k < e.i1; k += 1) foldedIdx.add(k);
  }
  const rawFolds = raw.filter((e) => e.foldEligible || e.applied).length;
  const byKind: Record<OctKind, number> = { SHORT_GLITCH: 0, TRUE_MOVE: 0, INTERVAL: 0 };
  for (const e of decision) byKind[e.kind] += 1;
  return {
    rawFragments: raw.length,
    decisionFragments: decision.length,
    rawFoldEligible: rawFolds,
    decisionFoldEligible: decision.filter((e) => e.foldEligible).length,
    decisionFoldedFrames: foldedIdx.size,
    families,
    eatenByStabilize: eaten,
    overlapMatched: matched,
    doubleCountOk: rawFolds === 0 && foldedSum === foldedIdx.size,
    needsEar: decision.filter((e) => e.claim === 'needs-ear').length,
    unresolved: decision.filter((e) => e.claim === 'unresolved').length,
    byKind,
  };
}

function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/**
 * R3 Центра · выбор ЗАДОКУМЕНТИРОВАН: границы i0/i1/lenFrames УБРАНЫ из contentHash,
 * вместо них фиксируется stabilizeVersion. Смена stabilize меняет хэш через версию,
 * а сдвиг границ на кадр при той же версии хэш НЕ ломает.
 */
export function contentHash(events: readonly OctEvent[], stabilizeVersion: string): string {
  return fnv(`${stabilizeVersion}|${events.map((e) => [
    e.layer, e.k, Math.round(e.residualCents), e.deltaCents.toFixed(3),
    e.kind, e.claim, e.foldEligible ? 1 : 0, e.applied ? 1 : 0,
  ].join(':')).join('|')}`);
}

/** Границы живут отдельно: их сдвиг обязан быть виден, но не в contentHash. */
export function boundaryHash(events: readonly OctEvent[]): string {
  return fnv(events.map((e) => `${e.layer}:${e.i0}:${e.i1}:${e.lenFrames}`).join('|'));
}
