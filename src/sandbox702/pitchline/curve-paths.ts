// PitchLine · Пич_з. Чистое построение полилиний кривой витрины solo:
// group → polyline. Никакого canvas — только данные, тестируется в vitest.
// Правила (гейт 702 по проволокам, ERRATUM):
//   · точка отбрасывается, если |c − med| > 600 ¢ или c вне [lo, hi];
//   · новый штрих: первая точка group, разрыв по времени >0.05 с или
//     по высоте >250 ¢ — выброшенные точки не сшиваются обратно.

export type CurveGroupPoint = { t: number; c: number; med: number };
export type CurvePolyline = Array<{ t: number; c: number }>;

const BREAK_GAP_SEC = 0.05;
const BREAK_JUMP_CENTS = 250;
const MEDIAN_WINDOW_CENTS = 600;

export function buildCurvePolylines(
  groups: readonly CurveGroupPoint[][],
  lo: number,
  hi: number,
): CurvePolyline[] {
  const polylines: CurvePolyline[] = [];
  for (const g of groups) {
    const shown: CurvePolyline = [];
    for (const p of g) {
      if (Math.abs(p.c - p.med) > MEDIAN_WINDOW_CENTS) {continue;}
      if (p.c < lo || p.c > hi) {continue;}
      shown.push({ t: p.t, c: p.c });
    }
    let cur: CurvePolyline = [];
    for (let k = 0; k < shown.length; k += 1) {
      const p = shown[k]!;
      const prev = shown[k - 1];
      const broken = prev !== undefined
        && (p.t - prev.t > BREAK_GAP_SEC || Math.abs(p.c - prev.c) > BREAK_JUMP_CENTS);
      if (k === 0 || broken) {
        if (cur.length > 0) {polylines.push(cur);}
        cur = [];
      }
      cur.push({ t: p.t, c: p.c });
    }
    if (cur.length > 0) {polylines.push(cur);}
  }
  return polylines;
}
