// Гвен_52 · R43 FIX-v2 · value-witness.ts
// MF-4: witness строит ВНЕШНИЙ код из измеренных ячеек офлайн-окна, не из проверяемого значения.
// MF-5: quantStepCents (шаг квантизации) отделён от точности детектора (detectorAccuracyCents).
// Чистый модуль: no React/DOM/node. Канон/замки/Area 2/partition/coverage/render-state не трогаются.

export type ValueProvenance = 'offline-midi' | 'live-cents' | 'held-offset' | 'absent';
export type InventVerdict =
  | 'ok' | 'no-witness' | 'out-of-cell' | 'out-of-live' | 'hold-out-of-run';

/** Измеренный офлайн-сэмпл. Это ИСТОЧНИК, а не отрисованное значение. */
export interface OfflineSample {
  midi: number | null;
  cents?: number | null;
}

export interface ValueWitness {
  /** индекс офлайн-кадра, которому принадлежит coverage */
  witnessKey: number;
  /** ячейки измеренных соседей окна; проверяемое значение сюда НЕ подмешивается */
  cells: ReadonlyArray<readonly [number, number]>;
  /** индексы источников — машинное доказательство внешнего происхождения */
  sourceIndices: readonly number[];
  liveCents: number | null;
  sameMidiRun: boolean;
  quantStepCents: number;
}

export interface RenderValue {
  key: number;
  value: number | null;
  provenance: ValueProvenance;
  /** MF-5: шаг квантизации источника, НЕ точность детектора */
  quantStepCents: number;
  /** половина шага квантизации; точность детектора этим полем НЕ заявляется */
  uncertaintyCents: number;
  /** точность детектора неизвестна ⇒ null, а не 50 */
  detectorAccuracyCents: number | null;
  witness: ValueWitness | null;
  deltaCents: number | null;
}

export const QUANT_STEP_CENTS = 100;
export const DISAGREE_CENTS = 50;
const FP = 1e-9;

export const quantize = (cents: number, step: number = QUANT_STEP_CENTS): number =>
  Math.round(cents / step) * step;

/** Ячейка вокруг КВАНТОВАННОГО центра: шаг 100 ⇒ [c−50, c+50]. */
export const cellOf = (centerCents: number, step: number = QUANT_STEP_CENTS): readonly [number, number] =>
  [centerCents - step / 2, centerCents + step / 2];

export const isDisagree = (deltaCents: number | null): boolean =>
  deltaCents !== null && Math.abs(deltaCents) > DISAGREE_CENTS;

/**
 * MF-4 · внешний построитель. Читает ТОЛЬКО offline-источник.
 * Аргумента «отрисованное значение» у функции нет вовсе — тавтология B3 снята по построению.
 * Смежные полутоны 60/61 дают непрерывное покрытие ячеек: гейт их НЕ защищает (T5, принято Центром).
 */
export function witnessFromOfflineWindow(
  offline: readonly OfflineSample[],
  center: number,
  half: number,
  step: number = QUANT_STEP_CENTS,
  liveCents: number | null = null,
): ValueWitness {
  const cells: Array<readonly [number, number]> = [];
  const idx: number[] = [];
  const midis: number[] = [];
  const lo = Math.max(0, center - half);
  const hi = Math.min(offline.length - 1, center + half);
  for (let k = lo; k <= hi; k += 1) {
    const s = offline[k];
    if (!s) continue;
    if (s.midi !== null && Number.isFinite(s.midi)) {
      cells.push(cellOf(s.midi * 100, step));
      midis.push(s.midi);
      idx.push(k);
    } else if (s.cents !== null && s.cents !== undefined && Number.isFinite(s.cents)) {
      cells.push(cellOf(quantize(s.cents, step), step));
      midis.push(Math.round(s.cents / 100));
      idx.push(k);
    }
  }
  const sameMidiRun = midis.length > 0 && midis.every((m) => m === midis[0]);
  return { witnessKey: center, cells, sourceIndices: idx, liveCents, sameMidiRun, quantStepCents: step };
}

/**
 * Граница «интерполяция vs дорисовка» — членство в ОБЪЕДИЕНИИ измеренных ячеек,
 * не в выпуклой оболочке. hull пропустил бы cross-note усреднение 6000/6200 → 6100.
 */
export function inventVerdict(p: RenderValue): InventVerdict {
  if (p.value === null) return p.provenance === 'absent' ? 'ok' : 'no-witness';
  if (p.provenance === 'absent') return 'no-witness';
  const w = p.witness;
  if (w === null || !Number.isFinite(w.witnessKey) || w.cells.length === 0) return 'no-witness';
  if (p.provenance === 'live-cents') {
    if (w.liveCents === null) return 'no-witness';
    return Math.abs(p.value - w.liveCents) <= FP ? 'ok' : 'out-of-live';
  }
  if (p.provenance === 'held-offset' && !w.sameMidiRun) return 'hold-out-of-run';
  for (const [lo, hi] of w.cells) {
    if (p.value >= lo - FP && p.value <= hi + FP) return 'ok';
  }
  return 'out-of-cell';
}

export interface InventScan {
  points: number;
  inventedPoints: number;
  byVerdict: Record<InventVerdict, number>;
  byProvenance: Record<ValueProvenance, number>;
  disagreeCount: number;
  quarantined: RenderValue[];
}

/** Гейт, а не декларация: fail-closed. Нелегальное значение не попадает в stroke-буфер. */
export function inventGate(input: readonly RenderValue[]): { legal: RenderValue[]; scan: InventScan } {
  const byVerdict: Record<InventVerdict, number> = {
    ok: 0, 'no-witness': 0, 'out-of-cell': 0, 'out-of-live': 0, 'hold-out-of-run': 0,
  };
  const byProvenance: Record<ValueProvenance, number> = {
    'offline-midi': 0, 'live-cents': 0, 'held-offset': 0, absent: 0,
  };
  const legal: RenderValue[] = [];
  const quarantined: RenderValue[] = [];
  let invented = 0;
  let disagree = 0;
  for (const p of input) {
    const v = inventVerdict(p);
    byVerdict[v] += 1;
    byProvenance[p.provenance] += 1;
    if (isDisagree(p.deltaCents)) disagree += 1;
    if (v === 'ok') { legal.push(p); continue; }
    invented += 1;
    const q: RenderValue = { ...p, value: null, provenance: 'absent', uncertaintyCents: Infinity };
    quarantined.push(q);
    legal.push(q);
  }
  return {
    legal,
    scan: { points: input.length, inventedPoints: invented, byVerdict, byProvenance, disagreeCount: disagree, quarantined },
  };
}

/** disagree — диагностический слой, НЕ render-state. */
export interface DisagreeRow { key: number; deltaCents: number; offlineCents: number; liveCents: number }
export function disagreeLedger(input: readonly RenderValue[]): DisagreeRow[] {
  const out: DisagreeRow[] = [];
  for (const p of input) {
    if (p.value === null || p.deltaCents === null || !isDisagree(p.deltaCents)) continue;
    const live = p.witness?.liveCents;
    if (live === null || live === undefined) continue;
    out.push({ key: p.key, deltaCents: p.deltaCents, offlineCents: live - p.deltaCents, liveCents: live });
  }
  return out;
}

/** MF-5: hover говорит «шаг квантизации», а не «±50¢ точность». ≤3 строк, новой кнопки нет. */
export function hoverSourceLines(p: RenderValue): string[] {
  if (p.provenance === 'absent') return ['источник: нет данных'];
  const base = p.provenance === 'live-cents'
    ? 'источник: живой тап · центы'
    : p.provenance === 'held-offset'
      ? 'источник: удержание офсета'
      : 'источник: офлайн · полутоны';
  const lines = [base];
  if (p.provenance !== 'live-cents') lines.push(`шаг квантизации ${p.quantStepCents}¢`);
  if (isDisagree(p.deltaCents)) lines.push(`расхождение ${Math.round(Math.abs(p.deltaCents as number))}¢`);
  return lines.slice(0, 3);
}

/** Канонический вклад в contentHash. provenance/quantStep — знание, поэтому контент. */
export function witnessContentKey(p: RenderValue): string {
  const w = p.witness;
  const cells = w ? w.cells.map((c) => `${c[0]}..${c[1]}`).join(',') : '';
  const src = w ? w.sourceIndices.join(',') : '';
  return [
    p.key, p.value, p.provenance, p.quantStepCents, p.uncertaintyCents,
    w ? w.witnessKey : '', cells, src, w ? w.liveCents : '', w ? (w.sameMidiRun ? 1 : 0) : '',
    p.deltaCents,
  ].join('|');
}
