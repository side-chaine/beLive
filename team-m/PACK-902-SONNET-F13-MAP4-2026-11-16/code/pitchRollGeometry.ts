/**
 * 902 · Ф1.3 · геометрия полотна (чистые функции, без DOM).
 *
 * Единая часовая база: ВСЁ считается в секундах ТРЕКА (trackTimeSec), а не в
 * «секундах от открытия компонента». Раньше прошлое рисовалось в шкале
 * performance.now()−t0, а будущее — в шкале контента стема; после первой паузы
 * они расходились, и предстоящие ноты уезжали относительно маркера.
 */

export const WINDOW_SEC = 12;
/** Маркер ровно по середине: слева история, справа предстоящие ноты. */
export const MARKER_RATIO = 0.5;
/** Частота сэмплирования живых нот (мс). */
export const TICK_MS = 60;
/** Сколько секунд вперёд показываем из заранее разобранного стема. */
export const AHEAD_SEC = WINDOW_SEC * (1 - MARKER_RATIO);

export interface RollSegment {
  note: string;
  kind: 'vocal' | 'mic';
  /** ms в шкале трека */
  startMs: number;
  endMs: number;
}

export interface RollSample {
  /** секунды трека */
  tt: number;
  vocal: string | null;
  mic: string | null;
  /** отклонение от центра ноты, центы (−50..+50) — из него рисуется вибрато */
  vocalCents?: number | null;
  micCents?: number | null;
}

/**
 * Вертикальный зум полотна: на 48 полутонах и 118 px одна полутональная полоса
 * = 2.4 px, вибрато ±35 ¢ ≈ 1.7 px — читать невозможно. Поэтому полотно
 * показывает полосу вокруг реально звучащих нот (минимум октава).
 */
/**
 * 902 · Ф1-f: цель зума по «устойчивым» нотам.
 * Короткие ноты (<0.15 с) и одиночные выбросы на октаву — это артефакты детекта,
 * из-за них полотно «дёргалось». Берём только ноты ≥0.15 с и отсекаем крайние 10 %.
 */
export function zoomTarget(
  notes: { note: string; startSec: number; endSec: number }[],
  minSpan = 13,
): { base: number; span: number } {
  const solid = notes.filter(n => n.endSec - n.startSec >= 0.15);
  const pool = (solid.length ? solid : notes).map(n => noteIndex(n.note)).sort((a, b) => a - b);
  if (!pool.length) {
    const span = Math.min(48, Math.max(1, minSpan));
    return { base: Math.max(0, Math.min(48 - span, 24 - Math.floor(span / 2))), span };
  }
  const q = (p: number) => pool[Math.min(pool.length - 1, Math.max(0, Math.floor(pool.length * p)))];
  const lo = q(0.1), hi = q(0.9);
  const span = Math.max(minSpan, Math.min(48, hi - lo + 6));
  const center = (lo + hi) / 2;
  const base = Math.max(0, Math.min(48 - span, Math.round(center - span / 2)));
  return { base, span };
}

export function zoomWindow(idxList: number[], minSpan = 13): { base: number; span: number } {
  if (!idxList.length) {return { base: 12, span: 24 };}
  const lo = Math.min(...idxList);
  const hi = Math.max(...idxList);
  const span = Math.max(minSpan, Math.min(48, hi - lo + 6));
  const center = (lo + hi) / 2;
  const base = Math.max(0, Math.min(48 - span, Math.round(center - span / 2)));
  return { base, span };
}

/** Y в % по индексу ноты внутри зума (base…base+span−1). */
export function yOfIndexZoom(idx: number, base: number, span: number, padTop = 6, padBottom = 6): number {
  const k = (idx - base) / Math.max(1, span - 1);
  return padTop + (1 - Math.max(0, Math.min(1, k))) * (100 - padTop - padBottom);
}

/** Высота одной полутоновой полосы в % высоты полотна (48 полутонов на 88 %). */
export const SEMITONE_PCT = 88 / 48;

/** Y с учётом отклонения в центах: ±50 ¢ = половина полутоновой полосы. */
export function yOfCents(note: string, cents: number | null | undefined): number {
  const c = Math.max(-100, Math.min(100, cents ?? 0));
  // выше по высоте ⇒ меньше y по координате полотна
  return yOf(note) - (c / 100) * SEMITONE_PCT;
}

export interface VibratoStats {
  /** частота колебаний высоты, Гц */
  rateHz: number;
  /** амплитуда, центы (полуразмах) */
  depthCents: number;
  /** сколько сэмплов попало в замер */
  n: number;
}

/**
 * Вибрато по последним сэмплам: снимаем медленный тренд (скользящее среднее),
 * считаем полуразмах остатка и число смен знака → герцы.
 * Нужно 6+ сэмплов, иначе null («не установлено», а не ноль).
 */
export function vibratoStats(
  samples: RollSample[],
  kind: 'vocal' | 'mic',
  windowSec = 2,
  minSamples = 10,
): VibratoStats | null {
  const key = kind === 'vocal' ? 'vocalCents' : 'micCents';
  const nkey = kind === 'vocal' ? 'vocal' : 'mic';
  const last = samples.length ? samples[samples.length - 1].tt : 0;
  // берём только «середину» ноты: атака и сход сбивают замер частоты
  const pts = samples.filter((s, i) => {
    if (s.tt < last - windowSec) {return false;}
    if (s[key] === null || s[key] === undefined) {return false;}
    const prev = samples[i - 1]; const next = samples[i + 1];
    if (!prev || !next) {return false;}
    return prev[nkey] === s[nkey] && next[nkey] === s[nkey];
  });
  if (pts.length < minSamples) {return null;}
  const ts = pts.map(s => s.tt);
  const vals = pts.map(s => s[key] as number);
  const n = vals.length;
  // 1) тренд — линейная регрессия по времени (убирает «съезд» ноты, не гася вибрато)
  const mt = ts.reduce((a, b) => a + b, 0) / n;
  const mv = vals.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (ts[i] - mt) * (vals[i] - mv);
    den += (ts[i] - mt) ** 2;
  }
  const slope = den > 0 ? num / den : 0;
  const resid = vals.map((v, i) => v - (mv + slope * (ts[i] - mt)));

  // 2) частота вибрато — поиск максимума спектра в диапазоне 3…9 Гц.
  //    Счёт смен знака путался с медленным «съездом» высоты; DFT по кандидатам
  //    устойчив и сразу даёт амплитуду.
  let bestF = 0, bestPower = 0;
  for (let f10 = 30; f10 <= 90; f10++) {
    const f = f10 / 10;
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) {
      const w = 2 * Math.PI * f * ts[i];
      re += resid[i] * Math.cos(w);
      im += resid[i] * Math.sin(w);
    }
    const power = (re * re + im * im) / n;
    if (power > bestPower) {bestPower = power; bestF = f;}
  }
  const rateHz = bestF;
  // амплитуда синуса из мощности: A = 2*sqrt(P)/n... нормируем к полуразмаху
  const amp = (2 * Math.sqrt(bestPower)) / Math.sqrt(n);
  let max = -Infinity, min = Infinity;
  for (const r of resid) {max = Math.max(max, r); min = Math.min(min, r);}
  const depthCents = Math.max(amp, (max - min) / 2 * 0.85);
  return { rateHz: +rateHz.toFixed(1), depthCents: Math.round(depthCents), n: pts.length };
}

export interface UpcomingNote {
  startSec: number;
  endSec: number;
  note: string;
  /** слабая периодичность (дисторшн): 0 — чисто, 1 — периодичности нет. */
  aperiodicity?: number;
  /** @deprecated — старый алиас `aperiodicity`. */
  split?: number;
}

const NOTES_IN_ORDER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SEMI: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5,
  'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
};

/** C2 = 0 … C6 = 48. Неизвестная нота садится в середину, а не ломает полотно. */
export function noteIndex(note: string): number {
  const m = /^([A-G]#?)(-?\d+)$/.exec(note);
  if (!m) {return 24;}
  const octave = Number(m[2]);
  const idx = (octave - 2) * 12 + (SEMI[m[1]] ?? 0);
  return Math.max(0, Math.min(48, idx));
}

/** Обратное к noteIndex (домен индексов C2=0): 24 → C4. */
export function midiNameFromIndex(idx: number): string {
  const octave = Math.floor(idx / 12) + 2;
  const name = NOTES_IN_ORDER[((idx % 12) + 12) % 12];
  return `${name}${octave}`;
}

/** Y сегмента, % высоты полотна (4 % сверху и снизу — воздух). */
export function yOf(note: string): number {
  return 4 + ((48 - noteIndex(note)) / 48) * 88;
}

/**
 * Левая граница момента `tSec` в координатах полотна (0…100 %).
 * `nowSec` — текущая позиция трека: она всегда попадает ровно в MARKER_RATIO.
 */
export function xOf(tSec: number, nowSec: number): number {
  const from = nowSec - WINDOW_SEC * MARKER_RATIO;
  return ((tSec - from) / WINDOW_SEC) * 100;
}

/** Сегменты «кто что пел» из потока сэмплов (vocal и mic — независимые дорожки). */
export function buildSegments(samples: RollSample[]): RollSegment[] {
  const out: RollSegment[] = [];
  const open: { vocal: RollSegment | null; mic: RollSegment | null } = { vocal: null, mic: null };
  for (const s of samples) {
    const tMs = s.tt * 1000;
    for (const kind of ['vocal', 'mic'] as const) {
      const note = s[kind];
      const cur = open[kind];
      if (note && (!cur || cur.note !== note)) {
        if (cur) {cur.endMs = tMs;}
        const seg: RollSegment = { note, kind, startMs: tMs, endMs: tMs + TICK_MS };
        out.push(seg);
        open[kind] = seg;
      } else if (note && cur) {
        cur.endMs = tMs + TICK_MS;
      } else if (!note && cur) {
        cur.endMs = tMs;
        open[kind] = null;
      }
    }
  }
  return out;
}

/**
 * 902 · Ф2-a · свёртка будущих нот в регистр певца (слово Босса 16.11 22:3x).
 *
 * Зачем: в стеме «качели» D#4↔D#3 — по звуку это реальное чередование (двойной вокал /
 * октавный дубль), но в ДОКе оно выглядит как сломанное полотно. Свёртка показывает
 * ноту в регистре певца: `m' = m − 12·round((m − anchor)/12)`, `anchor` — медиана
 * ±windowNotes соседних нот. Класс высоты сохраняется всегда; сдвиг помечается «8va».
 *
 * Полноэкранный режим (когда появится) свёртку НЕ применяет — там видно всё как есть.
 * Если задан диапазон пользователя (`userMinMidi`/`userMaxMidi`), нота дополнительно
 * переносится октавами внутрь диапазона — «умная система под голос».
 */
export interface FoldOptions {
  windowNotes?: number;
  /** удобный диапазон пользователя в домене индексов (C2=0, C6=48) */
  userMinIdx?: number;
  userMaxIdx?: number;
  /** минимальное расстояние до якоря, при котором вообще сворачиваем (полутоны) */
  minJumpSemis?: number;
}

export interface FoldedNote<T extends { midi: number; note: string }> extends Record<string, unknown> {
  note: T;
  foldedBy: number;
}

export function foldToRegister<T extends { midi: number; note: string; startSec: number; endSec: number }>(
  notes: T[],
  opts: FoldOptions = {},
): (T & { foldedBy: number })[] {
  const win = Math.max(2, opts.windowNotes ?? 5);
  const sorted = notes.slice().sort((a, b) => a.startSec - b.startSec);
  const out: (T & { foldedBy: number })[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    const a = Math.max(0, i - win);
    const b = Math.min(sorted.length, i + win + 1);
    const mids = sorted.slice(a, b).map(x => x.midi).sort((x, y) => x - y);
    const anchor = mids[Math.floor(mids.length / 2)];
    const minJump = opts.minJumpSemis ?? 10;
    // сворачиваем только «почти октавные» расхождения; истинное мелодическое движение не трогаем
    let folded = n.midi;
    if (Math.abs(n.midi - anchor) >= minJump) {
      folded = n.midi - 12 * Math.round((n.midi - anchor) / 12);
    }
    // пол пользователя: держим ноту в его удобном диапазоне
    if (opts.userMinIdx !== undefined) {
      while (folded < opts.userMinIdx) {folded += 12;}
    }
    if (opts.userMaxIdx !== undefined) {
      while (folded > opts.userMaxIdx) {folded -= 12;}
    }
    out.push({
      ...n,
      midi: folded,
      note: n.note,      // имя класса не меняется
      foldedBy: folded - n.midi,
    });
  }
  return out;
}

/** Ноты из стема, попадающие в видимое окно [now − 6 с, now + 6 с]. */
export function pickUpcoming<T extends UpcomingNote>(
  notes: T[],
  nowSec: number,
): T[] {
  const to = nowSec + AHEAD_SEC;
  return notes.filter(n => n.endSec >= nowSec - 0.15 && n.startSec <= to + 0.15);
}

/** Идущий «хвост» истории для линий-трелей (только то, что уже спето). */
export function pickHistory(samples: RollSample[], nowSec: number): RollSample[] {
  const from = nowSec - WINDOW_SEC * MARKER_RATIO - 0.5;
  // небольшой запас вперёд: сэмпл и позиция трека не приходят атомарно
  return samples.filter(s => s.tt >= from && s.tt <= nowSec + 0.15);
}
