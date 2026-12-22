/**
 * 902 · 01.12 · пост-слой октавного доказательства (по ответу Gwen_iss_2, T1-D).
 *
 * Идея: октавная ошибка = детектор выбрал частоту, на которой НЕТ пика.
 * Признак — prominence = E(f) / медиана(шести межбинных проб вокруг f).
 * Если на выбранной частоте пика нет, а на октаву выше он есть (и соседние
 * кадры это подтверждают) — высота поднимается ровно на 12 полутонов.
 *
 * Почему Ханн, а не прямоугольное окно: у прямоугольного окна дальние боковые
 * лепестки сильной гармоники (12+ бинов) задирают «пол», и prominence верной
 * нижней ноты падает до ~2.7 (замер Gwen_iss_2: SCR@370 rect 2.74 против
 * hann 239.59). С Ханном этого не происходит ценой одной копии кадра.
 *
 * Инварианты (нарушение = баг):
 *  - чистая функция: вход не мутируется, состояния модуля нет, DOM нет;
 *  - по умолчанию слой выключен (включается опцией `octaveEvidence`);
 *  - подъём только ВВЕРХ, максимум на 2 октавы, и только при доказательстве:
 *    нет пика на текущей + есть подтверждение сверху в сырых кадрах;
 *  - без доказательства returns исходный midi (verdict 'keep'/'abstain').
 */

/** Строка кадра: минимум, который нужен слою. Совместимо с `Frame` из upcoming-notes. */
export interface EvidenceRow {
  timeSec: number;
  midi: number | null;
  midiF?: number;
  octFlag?: 0 | 1 | 2;
  octLifted?: boolean;
}

export type EvidenceVerdict = 'keep' | 'lift' | 'abstain';

export interface EvidenceResult {
  verdict: EvidenceVerdict;
  /** midi после слоя (равен исходному, если подъёма нет) */
  midi: number;
  steps: number;
  prominence: number;
  reason: string;
}

export interface EvidenceOptions {
  /** порог: пик считается настоящим при prominence >= pi. По умолчанию PI_DEFAULT. */
  pi?: number;
  /** сколько кадров в каждую сторону считается «соседством» для поддержки сверху */
  window?: number;
  /** максимум шагов на октаву (1 или 2) */
  maxSteps?: number;
}

/** Пробы вокруг частоты, в бинах. Конвенция зафиксирована: шесть точек. */
const PROBES = [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25] as const;

/**
 * Порог по умолчанию. ⚠️ Выведен Gwen_iss_2 по ДВУМ канарейкам
 * (max P на E × min P на модели скрима), не по распределению нашего корпуса.
 * Пока калибровка на 9 треках не сделана — это значение «из двух точек»,
 * и в отчётах его нельзя называть оптимальным.
 */
export const PI_DEFAULT = 6.6;
const WINDOW_DEFAULT = 8;

const hzOf = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Одна оконная копия на кадр: 2048 умножений вместо семи повторных окон. */
export function hannCopy(frame: Float32Array): Float32Array {
  const n = frame.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {out[i] = frame[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));}
  return out;
}

/**
 * Гёрцель — дословно как `energyAt` в upcoming-notes.ts (включая guard и /length),
 * чтобы числа слоя и детектора были сравнимы байт-в-байт.
 */
export function goertzel(x: Float32Array, sampleRate: number, hz: number): number {
  if (!(hz > 20) || hz > sampleRate / 2.2) {return 0;}
  const c = 2 * Math.cos((2 * Math.PI * hz) / sampleRate);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const s0 = x[i] + c * s1 - s2;
    s2 = s1; s1 = s0;
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / x.length;
}

/**
 * Prominence пика на частоте `hz` по уже оконной копии.
 * Пол = среднее двух средних проб (не верхняя медиана) — конвенция зафиксирована,
 * иначе числа расходятся с отчётом Gwen_iss_2 на 4-м знаке.
 */
export function peakProminence(win: Float32Array, sampleRate: number, hz: number): number {
  const bin = sampleRate / win.length;
  const p: number[] = [];
  for (const m of PROBES) {p.push(goertzel(win, sampleRate, hz + m * bin));}
  p.sort((a, b) => a - b);
  const floor = (p[2] + p[3]) / 2;
  return goertzel(win, sampleRate, hz) / Math.max(floor, 1e-12);
}

/**
 * Слой D для одного кадра.
 *
 * @param frame кадр PCM (тот же, что видел детектор)
 * @param rows  все сырые кадры трека (поддержка берётся из них, не из нот)
 * @param index индекс текущего кадра в `rows`
 */
export function octaveEvidenceAt(
  frame: Float32Array,
  rows: readonly EvidenceRow[],
  index: number,
  sampleRate: number,
  opts: EvidenceOptions = {},
): EvidenceResult {
  const pi = opts.pi ?? PI_DEFAULT;
  const win = Math.max(0, Math.round(opts.window ?? WINDOW_DEFAULT));
  const maxSteps = Math.max(1, Math.min(2, Math.round(opts.maxSteps ?? 1)));
  const src = index >= 0 && index < rows.length ? rows[index] : undefined;
  const base = src && src.midi !== null ? src.midi : null;
  if (base === null) {return { verdict: 'keep', midi: 0, steps: 0, prominence: 0, reason: 'no-candidate' };}
  if (!(sampleRate > 0) || frame.length < 256) {
    return { verdict: 'keep', midi: base, steps: 0, prominence: 0, reason: 'bad-input' };
  }
  const bin = sampleRate / frame.length;
  // Ниже трёх бинов пробы уходят под 20 Гц → energyAt вернёт 0, пол занижен,
  // prominence завышен. Честнее воздержаться, чем поднимать на мусоре.
  if (hzOf(base) < 3 * bin) {
    return { verdict: 'abstain', midi: base, steps: 0, prominence: 0, reason: 'probes-out-of-band' };
  }
  const w = hannCopy(frame);
  let m = base, steps = 0;
  let p = peakProminence(w, sampleRate, hzOf(m));
  for (;;) {
    if (p >= pi) {break;} // пик на текущей частоте есть → высота настоящая, не трогаем
    if (steps >= maxSteps) {
      return { verdict: 'abstain', midi: base, steps: 0, prominence: p, reason: 'no-evidence-at-target' };
    }
    // Поддержка — по СЫРЫМ кадрам, не по выходным нотам: выход зависит от сегментации,
    // и на E «уехавшие» кадры идут серией, а верные соседи остаются.
    let sup = false;
    for (let j = Math.max(0, index - win); j <= Math.min(rows.length - 1, index + win); j++) {
      if (j === index) {continue;}
      const mj = rows[j].midi;
      if (mj !== null && Math.abs(mj - (m + 12)) <= 1) {sup = true; break;}
    }
    if (!sup) {
      return { verdict: 'abstain', midi: base, steps: 0, prominence: p, reason: 'no-octave-support' };
    }
    m += 12; steps++;
    p = peakProminence(w, sampleRate, hzOf(m));
  }
  if (steps === 0) {return { verdict: 'keep', midi: base, steps: 0, prominence: p, reason: 'fundamental-present' };}
  return { verdict: 'lift', midi: m, steps, prominence: p, reason: 'absent-and-supported' };
}

export interface ApplyResult<T extends EvidenceRow> {
  rows: T[];
  /** сколько кадров поднято */
  lifted: number;
  /** сколько кадров воздержались (нет доказательства) */
  abstained: number;
  /** гистограмма причин — для телеметрии, не для решений */
  reasons: Record<string, number>;
}

/**
 * Прогнать слой по всем кадрам трека. Возвращает НОВЫЙ массив; вход не мутируется.
 * Смещение кадра вычисляется из `timeSec` и `frameSize` (контракт frameStream:
 * `timeSec = (off + frameSize / 2) / sampleRate`).
 */
export function applyOctaveEvidence<T extends EvidenceRow>(
  rows: readonly T[],
  pcm: Float32Array,
  sampleRate: number,
  frameSize = 2048,
  opts: EvidenceOptions = {},
): ApplyResult<T> {
  const out: T[] = [];
  let lifted = 0, abstained = 0;
  const reasons: Record<string, number> = {};
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.midi === null) {out.push({ ...r }); continue;}
    const off = Math.round(r.timeSec * sampleRate - frameSize / 2);
    if (off < 0 || off + frameSize > pcm.length) {out.push({ ...r }); continue;}
    const res = octaveEvidenceAt(pcm.subarray(off, off + frameSize), rows, i, sampleRate, opts);
    reasons[res.reason] = (reasons[res.reason] ?? 0) + 1;
    if (res.verdict === 'lift') {
      lifted++;
      out.push({
        ...r,
        midi: res.midi,
        midiF: typeof r.midiF === 'number' ? r.midiF + 12 * res.steps : r.midiF,
        octLifted: true,
      });
    } else {
      if (res.verdict === 'abstain') {abstained++;}
      out.push({ ...r });
    }
  }
  return { rows: out, lifted, abstained, reasons };
}
