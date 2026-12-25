// PitchLine · «контур по ступеням тональности» (локальный прототип, render-only).
// Не меняет детектор, не пишет в сторы, не трогает drawnRef / selfTest / RenderProjection.
// Палитра и правила визуализации перенесены с согласованного HTML-макета (2026-12-23):
//  - зелёные горизонтальные ступени лада (±band центов вокруг диатонического полутона),
//  - горизонтальные полосы целевых нот,
//  - единый синий контур (подсветка выхода вне тональности — отдельная будущая настройка),
//  - светящаяся подпись активной ноты наSTATIC левой полосе при проезде плейхеда,
//  - run-based фильтр коротких октавных отскоков (без «нарезания хвоста»).
// Никаких вертикальных «игл» / min-max ореолов: только горизонтальная музыкальная фраза.

import { CAMELOT_MAP } from '../../services/audio-analysis.pure';
import { analyzeOctaveBounces, type BounceEvent } from '../../sandbox702/pitchline/octave-bounce-analyzer';
import type { F1ReferenceInput } from '../../sandbox702/pitchline/f1-source';
import type { Contour, ContourPoint } from '../../sandbox702/pitchline/contract';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAJ_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MIN_STEPS = [0, 2, 3, 5, 7, 8, 10];
const CAMELOT_RE = /^(1[0-2]|[1-9])[AB]$/i;
const KEY_RE = /^([A-Ga-g][#b]?)\s*(minor|min|maj|major|m)?$/i;

/** Пороги run-based фильтра октавных отскоков (ярус 1 = канонический анализ, ярус 2 = клубки). */
export const BOUNCE_DELTA_CENTS = 220;
export const BOUNCE_MAX_DUR_MS = 180;
/** Ярус 2: вылет ≥7 п.т. от локальной мелодии, возврат ≤200 ц, длительность ≤450 мс. */
export const BOUNCE_CLUSTER_DEV_CENTS = 700;
export const BOUNCE_CLUSTER_MAX_MS = 450;
/** Глубина контекста до/после вылета (в валидных кадрах), коридор возврата и допуск эталона. */
export const BOUNCE_CONTEXT_RADIUS = 10;
export const BOUNCE_RETURN_BAND_CENTS = 300;
export const BOUNCE_RETURN_TOL_CENTS = 260;

/** Ярус 3: изолированные иглы между боковыми опорами (медиана 17 озвученных кадров, R=8). */
export const BOUNCE_WIDE_RADIUS_VOICED = 8;
export const BOUNCE_WIDE_CONTEXT_SEC = 0.4;
export const BOUNCE_WIDE_DEV_CENTS = 650;
export const BOUNCE_WIDE_CONT_CENTS = 540;
export const BOUNCE_WIDE_MAX_VOICED = 8;
export const BOUNCE_WIDE_MAX_SPAN_MS = 300;
export const BOUNCE_WIDE_SIDE_RADIUS = 5;
export const BOUNCE_WIDE_SIDE_SEC = 0.65;

export interface KeyScale {
  rootPc: number;
  minor: boolean;
  steps: readonly number[];
  label: string;
}

export interface ScaleLadderOptions {
  enabled: boolean;
  bandCents: number;
  filterBounces: boolean;
  connectPhrase: boolean;
  pauseMs: number;
}

export const DEFAULT_SCALE_LADDER: ScaleLadderOptions = {
  enabled: true,
  bandCents: 32,
  filterBounces: true,
  connectPhrase: true,
  pauseMs: 220,
};

export interface BounceRun {
  i0: number;
  i1: number;
  noteIdx: number;
  durMs: number;
}

export interface BlobSpan {
  i0: number;
  i1: number;
  t0: number;
  t1: number;
  cents: number;
  midi: number;
}

export interface PreparedContour {
  /** Медиана-3 по озвученным кадрам; NaN для неозвученных/невалидных точек. */
  med: Float64Array;
  ts: Float64Array;
  noteIdx: Int32Array;
  hidden: Uint8Array;
  bounceRuns: readonly BounceRun[];
  hopSec: number;
  /** Блобы из ОЧИЩЕННОГО контура (без скрытых отскоков), не из NoteSpan нотариуса. */
  blobs: readonly BlobSpan[];
  /** Блобы сырого контура (для режима «Фильтр выкл»). */
  blobsRaw: readonly BlobSpan[];
}

export interface ScaleLadderView {
  enabled: boolean;
  scale: KeyScale | null;
  opts: ScaleLadderOptions;
}

export interface ScaleLadderPaintArgs {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  input: F1ReferenceInput;
  view: { w0: number; w1: number; lo: number; hi: number };
  nowSec: number;
  scale: KeyScale | null;
  opts: ScaleLadderOptions;
}

function parseRootPc(token: string): number | null {
  const letters = 'CDEFGAB';
  const step = [0, 2, 4, 5, 7, 9, 11];
  const idx = letters.indexOf(token[0].toUpperCase());
  if (idx < 0) {
    return null;
  }
  let pc = step[idx];
  const rest = token.slice(1);
  if (rest.startsWith('#')) {
    pc += 1;
  } else if (rest.startsWith('b')) {
    pc += 11;
  }
  return pc % 12;
}

function parseKeyString(raw: string): { rootPc: number; minor: boolean; rootLabel: string } | null {
  const match = KEY_RE.exec(raw.trim());
  if (!match) {
    return null;
  }
  const rootPc = parseRootPc(match[1]);
  if (rootPc === null) {
    return null;
  }
  const q = (match[2] ?? '').toLowerCase();
  const minor = q === 'm' || q === 'min' || q === 'minor';
  const rootLabel = `${NOTE_NAMES[rootPc]}${match[1].includes('b') ? 'b' : match[1].includes('#') ? '#' : ''}`;
  return { rootPc, minor, rootLabel };
}

// Обратная таблица Camelot → ступень строится один раз из канонической карты проекта.
const CAMELOT_TO_SCALE = new Map<string, KeyScale>();
for (const [keyName, code] of Object.entries(CAMELOT_MAP)) {
  if (CAMELOT_TO_SCALE.has(code)) {
    continue;
  }
  const parsed = parseKeyString(keyName);
  if (parsed) {
    CAMELOT_TO_SCALE.set(code, {
      rootPc: parsed.rootPc,
      minor: parsed.minor,
      steps: parsed.minor ? MIN_STEPS : MAJ_STEPS,
      label: parsed.minor ? `${parsed.rootLabel}m` : parsed.rootLabel,
    });
  }
}

/**
 * Тональность трека из реальных данных (TrackMeta.key / camelot + CAMELOT_MAP проекта).
 * Если данных нет — возвращает null, и слой честно рисует контур синим без выдуманного лада.
 */
export function resolveKeyScale(input: { key?: string | null; camelot?: string | null } | null | undefined): KeyScale | null {
  if (!input) {
    return null;
  }
  const fromKey = parseKeyString(input.key ?? '');
  if (fromKey) {
    return {
      rootPc: fromKey.rootPc,
      minor: fromKey.minor,
      steps: fromKey.minor ? MIN_STEPS : MAJ_STEPS,
      label: fromKey.minor ? `${fromKey.rootLabel}m` : fromKey.rootLabel,
    };
  }
  const rawCamelot = (input.camelot ?? '').trim();
  const code = CAMELOT_RE.test(rawCamelot) ? rawCamelot.toUpperCase() : '';
  if (code) {
    return CAMELOT_TO_SCALE.get(code) ?? null;
  }
  return null;
}

export function noteNameFromMidi(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Ближайшая диатоническая ступень лада на расстоянии не дальше ±band центов. */
export function isInLadZone(cents: number, scale: KeyScale, bandCents: number): boolean {
  const m0 = Math.round(cents / 100);
  let best = Infinity;
  for (let m = m0 - 2; m <= m0 + 2; m += 1) {
    const pc = ((m - scale.rootPc) % 12 + 12) % 12;
    if (!scale.steps.includes(pc)) {
      continue;
    }
    best = Math.min(best, Math.abs(cents - m * 100));
  }
  return best <= bandCents;
}

function median(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const s = values.slice().sort((a, b) => a - b);
  return s[s.length >> 1];
}

/**
 * Единая маска скрытия октавных отскоков — ОДИН источник истины для контура,
 * таймлайна и JSON-экспорта. Два яруса, оба сегментируют ЦЕЛЫМИ сериями (runs):
 *  Ярус 1: канонические события analyzeOctaveBounces (те самые 16/13, что в отчёте),
 *          плюс рампы входа/выхода (±1 кадр) — гарантия «маркер = скрыто» 1:1.
 *  Ярус 2: клубки на ВСЮ дорожку (не по нотам): непрерывный вылет ≥7 п.т. от
 *          стабильной высоты, возвращающийся к той же высоте (≤120 ц) за ≤450 мс
 *          с ≥3 стабильными кадрами по краям. Ловит «вниз→вверх→вниз» длиннее
 *          Lmax=8, который канонический детектор не может доказать как 1 событие.
 * Чистая функция, вызывается один раз на контур и кэшируется по объекту Contour.
 */
export function computeBounceFilter(
  contour: Contour, med: Float64Array, ts: Float64Array, hopSec: number,
  events: readonly BounceEvent[],
): { hidden: Uint8Array; runs: BounceRun[] } {
  const n = contour.points.length;
  const hidden = new Uint8Array(n);
  const hopMs = hopSec * 1000;
  const frameAt = (t: number): number => {
    if (n === 0) { return 0; }
    const k = Math.round((t - (ts[0] ?? 0)) / Math.max(1e-4, hopSec));
    return Math.max(0, Math.min(n - 1, k));
  };
  const nearestValid = (from: number, dir: -1 | 1): number => {
    for (let k = from; k >= 0 && k < n; k += dir) {
      if (!Number.isNaN(med[k])) { return k; }
    }
    return -1;
  };

  // Ярус 1: канонические события + рампы
  for (const ev of events) {
    const ctxC = (ev.ctx[0] + ev.ctx[1]) * 50; // средний MIDI * 100 = центы
    let i0 = nearestValid(frameAt(ev.tStart), -1);
    let i1 = nearestValid(frameAt(ev.tEnd), 1);
    if (i0 < 0 || i1 < 0) { continue; }
    // Расширяем на рампы входа/выхода: кадры, всё ещё далеко от контекстной высоты
    for (let k = i0 - 1; k >= 0 && k >= i0 - 3; k -= 1) {
      if (Number.isNaN(med[k]) || Math.abs(med[k] - ctxC) < 150) { break; }
      i0 = k;
    }
    for (let k = i1 + 1; k < n && k <= i1 + 3; k += 1) {
      if (Number.isNaN(med[k]) || Math.abs(med[k] - ctxC) < 150) { break; }
      i1 = k;
    }
    for (let k = i0; k <= i1; k += 1) {
      if (!Number.isNaN(med[k])) { hidden[k] = 1; }
    }
  }

  // Ярус 2: провалы/клубки на ВСЮ дорожку (run-based, без нарезки хвоста).
  // Идём по стабильному «эталону» мелодии: до 10 валидных кадров до текущей точки дают
  // lMed; если кадр ушёл ≥700 ц от lMed — тянем ЦЕЛЫЙ вылет до возврата в полосу lMed
  // (или до лимита 450 мс), затем проверяем rMed после вылета: возврат к lMed ≤200 ц
  // подтверждает провал. Эталон НЕ сдвигается самим вылетом → ловит и узкие иглы, и клубки.
  const R = BOUNCE_CONTEXT_RADIUS;
  const half0 = BOUNCE_DELTA_CENTS / 2;
  const retBand = BOUNCE_RETURN_BAND_CENTS;
  const maxFrames = Math.max(1, Math.floor(BOUNCE_CLUSTER_MAX_MS / Math.max(1e-4, hopMs)));
  let i = 0;
  while (i < n) {
    if (Number.isNaN(med[i])) { i += 1; continue; }
    const lVals: number[] = [];
    for (let k = i - 1; k >= 0 && lVals.length < R; k -= 1) {
      if (!Number.isNaN(med[k]) && !hidden[k]) { lVals.push(med[k]); }
    }
    if (lVals.length < 3) { i += 1; continue; }
    // Убираем выбросы из самого эталона (чтобы граница предыдущего провала не сдвинула lMed)
    const lMedRaw = median(lVals);
    const lClean = lVals.filter((v) => Math.abs(v - lMedRaw) <= half0);
    const lMed = median(lClean.length >= 3 ? lClean : lVals);
    if (Math.abs(med[i] - lMed) <= BOUNCE_CLUSTER_DEV_CENTS) { i += 1; continue; }

    // Начался вылет: тянем до возврата в полосу lMed (±retBand) или до лимита длительности
    let j = i;
    let returned = false;
    while (j + 1 < n && (j - i + 1) < maxFrames) {
      const cn = med[j + 1];
      if (Number.isNaN(cn)) { break; }
      if (Math.abs(cn - lMed) <= retBand) { returned = true; break; }
      j += 1;
    }
    if (returned) {
      const rVals: number[] = [];
      for (let k = j + 1; k < n && rVals.length < R; k += 1) {
        const v = med[k];
        if (Number.isNaN(v)) { continue; }
        if (Math.abs(v - lMed) > retBand) { break; }
        rVals.push(v);
      }
      if (rVals.length >= 3 && Math.abs(median(rVals) - lMed) <= BOUNCE_RETURN_TOL_CENTS) {
        for (let k = i; k <= j; k += 1) { hidden[k] = 1; }
      }
    }
    // Перепрыгиваем через весь вылет: теперь lMed снова на стабильной мелодии
    i = j + 1;
  }

  // Ярус 3: изолированные иглы/всплески, которые не ловят ярусы 1–2:
  //  - скачок БОЛЬШЕ 13 п.т. (+18…+24 п.т. на 4-ю гармонику — вне окна 11–13 п.т. канонического анализатора);
  //  - внутри иглы неозвученные кадры (NaN) — ярус 2 обрывал на них серию;
  //  - после иглы нота реально меняется (pre != post) — ярус 2 требовал возврата к lMed.
  // Однопроходный детерминированный алгоритм (без мутации маски внутри цикла, независим от порядка):
  //  1) wide[k] = медиана до 13 ближайших НЕ скрытых озвученных кадров (индексы k-6..k+6 в списке озвученных,
  //     не дальше 250 мс по времени). У серии из m ≤ 6 кадров в любом окне из 13 ≤ 6 кадров серии →
  //     минимум 7 соседей снаружи → wide[k] гарантированно остаётся мелодией для ВСЕХ кадров такой серии
  //     (серия не рвётся на куски изнутри, а честная нота ≥7 кадров получает wide == своя высота).
  //  2) Находим максимальные серии подряд идущих озвученных позиций с отклонением |med - wide| > CONT.
  //  3) Серия гасится ЦЕЛИКОМ, только если её длина 1..6 кадров, ширина по времени (с паузами) ≤ 220 мс
  //     и она далека (>540 ц каждый кадр, медиана >720 ц) от обеих боковых опор lMed (до серии) и rMed (после).
  for (let pass = 0; pass < 2; pass += 1) {
    const uIdx: number[] = [];
    for (let i = 0; i < n; i += 1) {
      if (Number.isFinite(med[i]) && !hidden[i]) { uIdx.push(i); }
    }
    const uN = uIdx.length;
    if (uN === 0) { break; }
    const wide = new Float64Array(uN);
    for (let k = 0; k < uN; k += 1) {
      const refT = ts[uIdx[k] as number] as number;
      const vals: number[] = [];
      for (let j = Math.max(0, k - BOUNCE_WIDE_RADIUS_VOICED); j <= Math.min(uN - 1, k + BOUNCE_WIDE_RADIUS_VOICED); j += 1) {
        if (Math.abs((ts[uIdx[j] as number] as number) - refT) > BOUNCE_WIDE_CONTEXT_SEC) { continue; }
        vals.push(med[uIdx[j] as number] as number);
      }
      wide[k] = median(vals);
    }
    const flank = (fromPos: number, dir: -1 | 1, refT: number): number | null => {
      const vals: number[] = [];
      for (let p = fromPos; p >= 0 && p < uN && vals.length < BOUNCE_WIDE_SIDE_RADIUS; p += dir) {
        const t = ts[uIdx[p] as number] as number;
        if (Math.abs(t - refT) > BOUNCE_WIDE_SIDE_SEC) { break; }
        vals.push(med[uIdx[p] as number] as number);
      }
      if (vals.length < 3) { return null; }
      return median(vals);
    };

    const accepted: number[] = [];
    let p = 0;
    while (p < uN) {
      const idx = uIdx[p] as number;
      if (Math.abs((med[idx] as number) - (wide[p] as number)) <= BOUNCE_WIDE_CONT_CENTS) { p += 1; continue; }
      const startP = p;
      let endP = p;
      while (endP + 1 < uN) {
        const nIdx = uIdx[endP + 1] as number;
        if (Math.abs((med[nIdx] as number) - (wide[endP + 1] as number)) <= BOUNCE_WIDE_CONT_CENTS) { break; }
        endP += 1;
      }
      // Максимальная серия [startP..endP] может включить низкие кадры узкой перемычки или чужого
      // уровня, если wide сел на одну из опор. Ядро kept — кадры серии, далёкие от доступных опор.
      if (startP >= 1 && endP <= uN - 2 && endP - startP + 1 <= BOUNCE_WIDE_MAX_VOICED * 3) {
        const firstIdx = uIdx[startP] as number;
        const lastIdx = uIdx[endP] as number;
        if (((ts[lastIdx] as number) - (ts[firstIdx] as number)) * 1000 <= BOUNCE_WIDE_MAX_SPAN_MS * 4) {
          const lMed = flank(startP - 1, -1, ts[firstIdx] as number);
          const rMed = flank(endP + 1, 1, ts[lastIdx] as number);
          if (lMed !== null || rMed !== null) {
            const kept: number[] = [];
            for (let q = startP; q <= endP; q += 1) {
              const qi = uIdx[q] as number;
              const v = med[qi] as number;
              const farL = lMed === null || Math.abs(v - lMed) > BOUNCE_WIDE_CONT_CENTS;
              const farR = rMed === null || Math.abs(v - rMed) > BOUNCE_WIDE_CONT_CENTS;
              if (farL && farR) { kept.push(qi); }
            }
            // Внутри слитной серии режем kept на подгруппы: разрыв индексов >4 кадров (~85 мс)
            // или скачок высоты >540 ц = отдельная игла/всплеск.
            const groups: number[][] = [];
            let curGroup: number[] = [];
            for (const qi of kept) {
              const prevQ = curGroup.length > 0 ? (curGroup[curGroup.length - 1] as number) : -1;
              if (
                curGroup.length > 0 &&
                (qi - prevQ > 4 || Math.abs((med[qi] as number) - (med[prevQ] as number)) > BOUNCE_WIDE_CONT_CENTS)
              ) {
                groups.push(curGroup);
                curGroup = [];
              }
              curGroup.push(qi);
            }
            if (curGroup.length > 0) { groups.push(curGroup); }
            for (const grp of groups) {
              if (grp.length < 1 || grp.length > BOUNCE_WIDE_MAX_VOICED) { continue; }
              const kFirst = grp[0] as number;
              const kLast = grp[grp.length - 1] as number;
              const spanMs = ((ts[kLast] as number) - (ts[kFirst] as number)) * 1000;
              if (spanMs > BOUNCE_WIDE_MAX_SPAN_MS) { continue; }
              const grpVals = grp.map((qi) => med[qi] as number);
              const coreMed = median(grpVals);
              const farFromFlanks = (lMed === null || Math.abs(coreMed - lMed) > BOUNCE_WIDE_DEV_CENTS)
                && (rMed === null || Math.abs(coreMed - rMed) > BOUNCE_WIDE_DEV_CENTS);
              if (!farFromFlanks) { continue; }
              if (lMed !== null && rMed !== null) {
                for (const qi of grp) { accepted.push(qi); }
                continue;
              }
              // Граница фразы / пауза: доступна только одна опора. Принимаем только явный глюк:
              //  - совсем короткий всплеск (≤3 озвученных кадров и ≤120 мс), или
              //  - внутренне нестабильная группа (разброс >400 ц — живая нота так не дрожит), или
              //  - отрыв от опоры больше октавы (>1200 ц) при длине ≤5 кадров и ≤160 мс:
              //    живая нота на границе фразы не прыгает на 2+ октавы ради 150 мс.
              const spread = Math.max(...grpVals) - Math.min(...grpVals);
              const shortGlitch = grp.length <= 3 && spanMs <= 120;
              const hugeLeap = Math.abs(coreMed - (lMed ?? rMed ?? coreMed)) > 1200 && grp.length <= 5 && spanMs <= 160;
              if (shortGlitch || spread > 400 || hugeLeap) {
                for (const qi of grp) { accepted.push(qi); }
              }
            }
          }
        }
      }
      p = endP + 1;
    }
    if (accepted.length === 0) { break; }
    for (const idx of accepted) { hidden[idx] = 1; }
  }

  // Ярус 3b: изолированные октавные плато длиной 9..14 озвученных кадров (~190–300 мс).
  // Их не видит широкая медиана R=8 (серия длиннее 8 кадров становится для неё «нотой»),
  // а Тир 2 обрывается на NaN-паузах внутри. Гасим только когда:
  //  - обе боковые опоры существуют и СОГЛАСНЫ друг с другом (|lMed - rMed| <= 250 ц — одна нота вокруг),
  //  - плато ушло от них в октавный диапазон (900..1500 ц) — типичная октавная ошибка детектора,
  //  - длина 9..14 кадров и ширина по времени (с паузами) <= 360 мс.
  // Длинные реальные высокие ноты (3 с на A5 и т.п.) не трогаются — они вне лимитов.
  {
    const uIdx: number[] = [];
    for (let i = 0; i < n; i += 1) {
      if (Number.isFinite(med[i]) && !hidden[i]) { uIdx.push(i); }
    }
    const uN = uIdx.length;
    const sideMed = (fromPos: number, dir: -1 | 1, refT: number): number | null => {
      const vals: number[] = [];
      for (let p = fromPos; p >= 0 && p < uN && vals.length < 5; p += dir) {
        const t = ts[uIdx[p] as number] as number;
        if (Math.abs(t - refT) > 0.6) { break; }
        vals.push(med[uIdx[p] as number] as number);
      }
      if (vals.length < 3) { return null; }
      return median(vals);
    };
    const octAccepted: number[] = [];
    let k = 0;
    while (k < uN) {
      const first = uIdx[k] as number;
      const baseC = med[first] as number;
      let e = k;
      while (e + 1 < uN) {
        const ni = uIdx[e + 1] as number;
        if (Math.abs((med[ni] as number) - baseC) > 350) { break; }
        if (((ts[ni] as number) - (ts[first] as number)) * 1000 > 520) { break; }
        e += 1;
      }
      const m = e - k + 1;
      if (m >= 9 && m <= 14) {
        const last = uIdx[e] as number;
        const spanMs = ((ts[last] as number) - (ts[first] as number)) * 1000;
        if (spanMs <= 520) {
          const lMed = sideMed(k - 1, -1, ts[first] as number);
          const rMed = sideMed(e + 1, 1, ts[last] as number);
          if (lMed !== null && rMed !== null && Math.abs(lMed - rMed) <= 350) {
            const plateauVals: number[] = [];
            for (let p = k; p <= e; p += 1) { plateauVals.push(med[uIdx[p] as number] as number); }
            const pMed = median(plateauVals);
            const flank = (lMed + rMed) / 2;
            const dev = Math.abs(pMed - flank);
            if (dev >= 900 && dev <= 1500) {
              for (let p = k; p <= e; p += 1) { octAccepted.push(uIdx[p] as number); }
            }
          }
        }
      }
      k = e + 1;
    }
    for (const idx of octAccepted) { hidden[idx] = 1; }
  }

  // Собираем слитные скрытые серии (для янтарных меток на оси времени)
  const runs: BounceRun[] = [];
  let s = -1;
  for (let k = 0; k <= n; k += 1) {
    if (k < n && hidden[k]) {
      if (s < 0) { s = k; }
    } else if (s >= 0) {
      runs.push({ i0: s, i1: k - 1, noteIdx: -1, durMs: (k - s) * hopMs });
      s = -1;
    }
  }
  return { hidden, runs };
}

/**
 * Пороги блобов из очищенного контура. Отличаются от NoteSpan нотариуса
 * (`jumpCents=300`, `minNoteMs=6 кадров`): музыкальные шаги 100–200 ц дают свои
 * блобы (Ми и Ре не сливаются в «До»), а скрытые отскоки не порождают блобов.
 */
export const BLOB_STEP_CENTS = 85;
/** Пауза продолжения блоба согласована с мостом линии (pauseMs=220 мс): скрытые глитчи и
 *  короткие неозвученные паузы внутри одной ноты не дробят блоб. */
export const BLOB_GAP_SEC = 0.22;
export const BLOB_MIN_MS = 40;
export const BLOB_PERSIST_FRAMES = 3;
/** Сколько последних значений блоба держим для устойчивой опоры (вибрато/подъезд). */
export const BLOB_ANCHOR_TAIL = 7;

/** Устойчивая шкала по распределению видимого контура, а не по экстремумам NoteSpan. */
export const Y_QUANTILE_LOW = 0.04;
export const Y_QUANTILE_HIGH = 0.96;
export const Y_INLIER_SPAN_CENTS = 450;
export const Y_PAD_CENTS = 200;
export const Y_MIN_SPAN_CENTS = 1400;
export const Y_BUCKET_SEC = 0.5;

const isFrameUsable = (prep: PreparedContour, i: number, filterBounces: boolean): boolean =>
  Number.isFinite(prep.med[i]) && !(filterBounces && prep.hidden[i] === 1);

/**
 * Сегментация видимого (после фильтра отскоков) контура на ноты-блобы.
 * Новый блоб начинается, когда высота уходит >BLOB_STEP_CENTS от локальной медианы
 * И этот новый уровень подтверждается ещё кадрами (портаменто не дробит ноту на
 * каждом кадре, потому что опора — скользящая медиана последних 5 кадров блоба).
 * Центр блоба = медиана реальных видимых кадров (не округлённый targetMidi).
 */
export function buildContourBlobs(prep: PreparedContour, filterBounces: boolean): BlobSpan[] {
  const n = prep.med.length;
  const us: number[] = [];
  for (let i = 0; i < n; i += 1) {
    if (isFrameUsable(prep, i, filterBounces)) { us.push(i); }
  }
  const out: BlobSpan[] = [];
  let vals: number[] = [];
  let firstK = -1, lastK = -1, lastT = -99;

  const close = (): void => {
    if (firstK >= 0 && lastK >= firstK && vals.length >= 2) {
      const t0 = prep.ts[us[firstK]];
      const iLast = us[lastK];
      const t1 = prep.ts[iLast] + prep.hopSec;
      const durMs = (t1 - t0) * 1000;
      if (durMs >= BLOB_MIN_MS) {
        const cents = median(vals);
        out.push({ i0: us[firstK], i1: iLast, t0, t1, cents, midi: Math.round(cents / 100) });
      }
    }
    vals = [];
    firstK = -1;
    lastK = -1;
  };

  for (let k = 0; k < us.length; k += 1) {
    const idx = us[k];
    const t = prep.ts[idx];
    const c = prep.med[idx];
    if (firstK < 0 || t - lastT > BLOB_GAP_SEC) {
      close();
      firstK = k;
      lastK = k;
      lastT = t;
      vals = [c];
      continue;
    }
    const tail = vals.slice(Math.max(0, vals.length - BLOB_ANCHOR_TAIL));
    const anchor = median(tail);
    if (Math.abs(c - anchor) > BLOB_STEP_CENTS) {
      // Проверка подтверждения: следующие кадры тоже остаются на новом уровне
      let confirmed = 0;
      for (let j = k + 1; j < Math.min(us.length, k + 1 + BLOB_PERSIST_FRAMES); j += 1) {
        const jt = prep.ts[us[j]];
        if (jt - t > BLOB_GAP_SEC) { break; }
        if (Math.abs(prep.med[us[j]] - anchor) > BLOB_STEP_CENTS * 0.9) { confirmed += 1; }
        else { break; }
      }
      if (confirmed >= BLOB_PERSIST_FRAMES) {
        close();
        firstK = k;
        lastK = k;
        lastT = t;
        vals = [c];
        continue;
      }
      // Неподтверждённый выброс внутри ноты: время охватываем, но центр не сдвигаем
      lastK = k;
      lastT = t;
      continue;
    }
    vals.push(c);
    lastK = k;
    lastT = t;
  }
  close();
  return out;
}

/**
 * Устойчивый диапазон шкалы Y по распределению видимых кадров контура (4..96%),
 * на окне, привязанном к сетке 0.5 с (без непрерывного дрожания на каждом кадре).
 * Мелкий глюк на долю секунды не сдвигает ни lo, ни hi.
 */
export function computeContourRange(
  prep: PreparedContour, w0: number, w1: number, filterBounces: boolean,
  fallback: { lo: number; hi: number },
): { lo: number; hi: number } {
  const qw0 = Math.floor(w0 / Y_BUCKET_SEC) * Y_BUCKET_SEC;
  const qw1 = Math.ceil(w1 / Y_BUCKET_SEC) * Y_BUCKET_SEC;
  const vals: number[] = [];
  for (let i = 0; i < prep.med.length; i += 1) {
    if (prep.ts[i] < qw0 || prep.ts[i] > qw1) { continue; }
    if (isFrameUsable(prep, i, filterBounces)) { vals.push(prep.med[i]); }
  }
  const norm = (lo: number, hi: number): { lo: number; hi: number } => {
    const mid = (lo + hi) / 2;
    if (hi - lo < Y_MIN_SPAN_CENTS) { return { lo: mid - Y_MIN_SPAN_CENTS / 2, hi: mid + Y_MIN_SPAN_CENTS / 2 }; }
    return { lo, hi };
  };
  if (vals.length < 6) {
    const flo = Number.isFinite(fallback.lo) ? fallback.lo : 5600;
    const fhi = Number.isFinite(fallback.hi) ? fallback.hi : 7000;
    return norm(flo, fhi);
  }
  // Главный регистр = медиана (робастна до 50% мусора). Если инлайеры ±450 ц покрывают
  // подавляющую часть кадров (малый зум, локальная фраза) — берём перцентили инлайеров:
  // мелкий вылет на октаву не раздувает окно. Если же вне инлайеров остаётся значимая доля
  // (далёкий зум / припев с широким диапазоном голоса, напр. 5200–8100) — инлайеры ошибочно
  // отрезали бы верхний регистр, поэтому берём полные квантили P1..P99 всего видимого контура.
  const center = median(vals);
  const inliers = vals.filter((v) => Math.abs(v - center) <= Y_INLIER_SPAN_CENTS);
  const sortedAll = vals.slice().sort((a, b) => a - b);
  const useInliers = inliers.length >= 6 && inliers.length >= vals.length * 0.75;
  const pool = useInliers ? inliers.sort((a, b) => a - b) : sortedAll;
  const qLo = useInliers ? Y_QUANTILE_LOW : 0.01;
  const qHi = useInliers ? Y_QUANTILE_HIGH : 0.99;
  const at = (q: number): number => pool[Math.min(pool.length - 1, Math.max(0, Math.floor(q * (pool.length - 1))))];
  let loOut = at(qLo) - Y_PAD_CENTS;
  let hiOut = at(qHi) + Y_PAD_CENTS;
  // Все реально видимые блобы в окне обязаны попасть на экран (не обрезаться верхом/низом).
  // В сыром режиме (Фильтр выкл) шкалу блобами не расширяем — только очищенные видимые блобы.
  const blobsForRange = filterBounces ? prep.blobs : [];
  for (const b of blobsForRange) {
    if (b.t1 < qw0 || b.t0 > qw1) { continue; }
    if (b.cents - Y_PAD_CENTS < loOut) { loOut = b.cents - Y_PAD_CENTS; }
    if (b.cents + Y_PAD_CENTS > hiOut) { hiOut = b.cents + Y_PAD_CENTS; }
  }
  return norm(loOut, hiOut);
}

/** Реальная высота контура у плейхеда (медиана видимых кадров за последние ~60 мс + 20 мс вперёд). */
export function activeContourCents(prep: PreparedContour, nowSec: number, filterBounces: boolean): number | null {
  const vals: number[] = [];
  for (let i = 0; i < prep.med.length; i += 1) {
    const t = prep.ts[i];
    if (t < nowSec - 0.06) { continue; }
    if (t > nowSec + 0.02) { break; }
    if (isFrameUsable(prep, i, filterBounces)) { vals.push(prep.med[i]); }
  }
  return vals.length > 0 ? median(vals) : null;
}

const preparedCache = new WeakMap<Contour, PreparedContour>();

/** Мед-3 + маска отскоков считаются один раз на контур, не на каждый RAF-кадр. */
export function getPreparedContour(input: F1ReferenceInput): PreparedContour {
  const contour = input.contour;
  const cached = preparedCache.get(contour);
  if (cached) {
    return cached;
  }
  const n = contour.points.length;
  const med = new Float64Array(n);
  med.fill(NaN);
  const ts = new Float64Array(n);
  const noteIdx = new Int32Array(n);
  noteIdx.fill(-1);
  for (let i = 0; i < n; i += 1) {
    ts[i] = contour.points[i]?.tSec ?? 0;
  }
  // med-3 по ВСЕМ озвученным кадрам (не по нотам), чтобы клубок через границу ноты не рвался на NaN.
  const voicedIds: number[] = [];
  const voicedCs: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const p = contour.points[i];
    if (p && p.voiced && p.cents !== null && Number.isFinite(p.cents)) {
      voicedIds.push(i);
      voicedCs.push(p.cents);
    }
  }
  for (let k = 0; k < voicedIds.length; k += 1) {
    const a = voicedCs[k - 1] ?? voicedCs[k];
    const b = voicedCs[k + 1] ?? voicedCs[k];
    med[voicedIds[k]] = [a, voicedCs[k], b].sort((x, y) => x - y)[1];
  }
  for (let ni = 0; ni < contour.notes.length; ni += 1) {
    const note = contour.notes[ni];
    if (!note) {
      continue;
    }
    for (let i = Math.max(0, note.pointIndexStart); i < Math.min(n, note.pointIndexEndExclusive); i += 1) {
      noteIdx[i] = ni;
    }
  }
  const hopSec = input.identity.hopSamples > 0 && input.identity.sampleRateHz > 0
    ? input.identity.hopSamples / input.identity.sampleRateHz
    : 0.01;
  const events = analyzeOctaveBounces(contour).events;
  const { hidden, runs } = computeBounceFilter(contour, med, ts, hopSec, events);
  const prepared: PreparedContour = { med, ts, noteIdx, hidden, bounceRuns: runs, hopSec, blobs: [], blobsRaw: [] };
  const blobs = buildContourBlobs(prepared, true);
  const blobsRaw = buildContourBlobs(prepared, false);
  const ready: PreparedContour = { ...prepared, blobs, blobsRaw };
  preparedCache.set(contour, ready);
  return ready;
}

export const BUCKET_FRAMES_PER_PX_MAX = 1.5;

/** Бакетная отрисовка нужна только на дальнем зуме, когда кадров на пиксель < 1.5. */
export function shouldUseBuckets(hopSec: number, stageW: number, spanSec: number): boolean {
  return (hopSec * stageW) / Math.max(1e-6, spanSec) < BUCKET_FRAMES_PER_PX_MAX;
}

/**
 * Далёкий зум: гасим ТОЛЬКО одиночный бакет-выброс — когда соседи близки друг к другу
 * (|prev-next| <= 400 ц, одна нота/плато), а сам бакет ушёл от их середины >600 ц.
 * Считаем по исходным значениям (никакого каскада: подмена одного бакета не влияет на соседние).
 * Реальные ступени между разными нотами (соседи далеко друг от друга) не трогаем.
 */
export function stabilizeBucketCents(cents: readonly number[]): number[] {
  const out = cents.slice();
  for (let i = 1; i < cents.length - 1; i += 1) {
    const prev = cents[i - 1] as number;
    const next = cents[i + 1] as number;
    const cur = cents[i] as number;
    if (Math.abs(prev - next) > 400) { continue; }
    const nb = (prev + next) / 2;
    if (Math.abs(cur - nb) > 600) { out[i] = nb; }
  }
  return out;
}

interface ScreenPoint {
  x: number;
  y: number;
  t: number;
  note: number;
  cents: number;
}

/** Отрисовка изолированным слоем поверх канваса: полная заливка фона скрывает legacy-слой. */
export function paintScaleLadderF1(args: ScaleLadderPaintArgs): void {
  const { ctx, W, H, input, view, nowSec, scale, opts } = args;
  if (W <= 0 || H <= 0) {
    return;
  }
  const prep = getPreparedContour(input);
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    (window as unknown as { __pitchLineContour?: unknown }).__pitchLineContour = input.contour;
  }
  const padL = 64, padR = 14, padT = 22, padB = 26;
  const stageW = Math.max(1, W - padL - padR), stageH = Math.max(1, H - padT - padB);
  const spanSec = Math.max(0.001, view.w1 - view.w0);
  const X = (t: number): number => padL + (t - view.w0) / spanSec * stageW;
  const band = Math.max(16, Math.min(60, opts.bandCents));

  // Ось Y — по распределению видимого контура, а не по экстремумам NoteSpan.
  const { lo: loC, hi: hiC } = computeContourRange(prep, view.w0, view.w1, opts.filterBounces, { lo: view.lo, hi: view.hi });
  const Y = (c: number): number => padT + stageH - (c - loC) / (hiC - loC) * stageH;

  // Активная нота — реальная высота контура у плейхеда, а не targetMidi сегмента нотариуса.
  const actC = activeContourCents(prep, nowSec, opts.filterBounces);
  const actMidi = actC !== null ? Math.round(actC / 100) : null;
  const activeLabels: { midi: number; label: string }[] =
    actMidi !== null ? [{ midi: actMidi, label: noteNameFromMidi(actMidi) }] : [];
  const activeMidis = new Set<number>(actMidi !== null ? [actMidi] : []);

  const blobs = opts.filterBounces ? prep.blobs : prep.blobsRaw;
  const isNoteInLad = (m: number): boolean => {
    if (!scale) { return false; }
    const pc = ((m - scale.rootPc) % 12 + 12) % 12;
    return scale.steps.includes(pc);
  };
  const chromaticWithBlobs = new Set<number>();
  for (const b of blobs) {
    if (b.t1 >= view.w0 && b.t0 <= view.w1 && !isNoteInLad(b.midi)) { chromaticWithBlobs.add(b.midi); }
  }

  ctx.save();
  // 0) Непрозрачный фон: перекрывает legacy-сетку, швы и старую кривую.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#121722');
  bg.addColorStop(1, '#0b0d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 1) Фоновые ступени лада + статичная левая рейка (в т.ч. ступени хроматики, реально звучащие в окне)
  ctx.font = '11.5px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'alphabetic';
  for (let m = Math.floor(loC / 100) - 1; m <= Math.ceil(hiC / 100) + 1; m += 1) {
    const yTop = Y(m * 100 + band), yBot = Y(m * 100 - band);
    if (yBot < padT || yTop > padT + stageH) {
      continue;
    }
    if (isNoteInLad(m)) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.022)';
      ctx.fillRect(padL, yTop, stageW, Math.max(2, yBot - yTop));
    }
    if ((isNoteInLad(m) || chromaticWithBlobs.has(m)) && !activeMidis.has(m)) {
      ctx.fillStyle = isNoteInLad(m) ? 'rgba(167, 243, 208, 0.72)' : 'rgba(147, 197, 253, 0.70)';
      ctx.textAlign = 'right';
      const ly = Math.min(padT + stageH - 2, Math.max(padT + 12, (yTop + yBot) / 2 + 4));
      ctx.fillText(noteNameFromMidi(m), padL - 12, ly);
      ctx.textAlign = 'left';
    }
  }

  // 2) Полосы-блобы нот — из очищенного контура, центр = реальная медиана видимых кадров
  for (const b of blobs) {
    if (b.t1 < view.w0 || b.t0 > view.w1) {
      continue;
    }
    // Полоса на строке своей ноты (как зелёная ступень и ярлык рейки); отклонение видно по контуру
    const c = b.midi * 100;
    const yTop = Y(c + band), yBot = Y(c - band);
    const x0 = Math.max(padL, X(b.t0)), x1 = Math.min(padL + stageW, X(b.t1));
    const bw = Math.max(2, x1 - x0), bh = Math.max(3, yBot - yTop);
    const inLad = isNoteInLad(b.midi);
    const active = nowSec >= b.t0 && nowSec <= b.t1;
    ctx.save();
    ctx.fillStyle = inLad ? 'rgba(52, 211, 153, 0.16)' : 'rgba(96, 165, 250, 0.14)';
    ctx.strokeStyle = inLad ? 'rgba(110, 231, 183, 0.42)' : 'rgba(96, 165, 250, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x0, yTop, bw, bh, Math.min(6, bh / 2));
    } else {
      ctx.rect(x0, yTop, bw, bh);
    }
    ctx.fill();
    ctx.stroke();
    if (active) {
      ctx.fillStyle = inLad ? 'rgba(62, 230, 168, 0.12)' : 'rgba(96, 165, 250, 0.10)';
      ctx.fill();
    }
    ctx.restore();
  }

  // 3) Метки времени — короткие штрихи на нижней оси, без вертикальных линий через сцену
  const stepT = [0.5, 1, 2, 5, 10, 20].find((t) => spanSec / t <= 8) ?? 20;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.fillStyle = 'rgba(230,236,245,0.42)';
  ctx.font = '10.5px ui-sans-serif, system-ui';
  ctx.lineWidth = 1;
  for (let tt = Math.ceil(view.w0 / stepT) * stepT; tt <= view.w1; tt += stepT) {
    const x = X(tt);
    ctx.beginPath();
    ctx.moveTo(x, padT + stageH);
    ctx.lineTo(x, padT + stageH - 5);
    ctx.stroke();
    ctx.fillText(`${tt.toFixed(stepT < 1 ? 1 : 0)}с`, Math.min(W - 28, x + 3), H - 8);
  }

  // 4) Янтарные штрихи скрытых отскоков на оси времени
  if (opts.filterBounces) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 176, 32, 0.88)';
    for (const r of prep.bounceRuns) {
      const t0 = prep.ts[r.i0], t1 = prep.ts[r.i1];
      if (t1 < view.w0 || t0 > view.w1) {
        continue;
      }
      const x0 = Math.max(padL, X(t0)), x1 = Math.min(padL + stageW, X(t1));
      const bw = Math.max(6, x1 - x0), bx = Math.max(padL, Math.min(padL + stageW - bw, (x0 + x1) / 2 - bw / 2));
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, padT + stageH + 4, bw, 3.5, 2);
      } else {
        ctx.rect(bx, padT + stageH + 4, bw, 3.5);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  // 5) Контур — единый синий
  const pts: ScreenPoint[] = [];
  const points: readonly ContourPoint[] = input.contour.points;
  // Бакеты нужны только когда кадров на пиксель < 1.5 (дальний зум, «вся партия»).
  // Порог по spanSec > 8 ломался на плавающей точке (69.6-61.6=7.999999999999993,
  // 68.9-60.9=8.000000000000007) и переключал ветку отрисовки при сдвиге окна.
  if (shouldUseBuckets(prep.hopSec, stageW, spanSec)) {
    const buckets = new Map<number, { vals: number[]; firstT: number; lastT: number; note: number }>();
    for (let i = 0; i < points.length; i += 1) {
      const t = prep.ts[i];
      if (t < view.w0 || t > view.w1 || Number.isNaN(prep.med[i])) {
        continue;
      }
      if (opts.filterBounces && prep.hidden[i]) {
        continue;
      }
      const x = Math.floor(X(t));
      let b = buckets.get(x);
      if (!b) {
        b = { vals: [], firstT: t, lastT: t, note: prep.noteIdx[i] };
        buckets.set(x, b);
      }
      b.vals.push(prep.med[i]);
      b.lastT = t;
      b.note = prep.noteIdx[i];
    }
    const xs = Array.from(buckets.keys()).sort((a, b) => a - b);
    const bucketPts: ScreenPoint[] = [];
    for (const k of xs) {
      const b = buckets.get(k);
      if (!b) {
        continue;
      }
      const cents = median(b.vals);
      bucketPts.push({ x: k + 0.5, y: Y(cents), t: (b.firstT + b.lastT) / 2, note: b.note, cents });
    }
    // Далёкий зум: одиночный бакет-выброс гасим чистым хелпером (см. stabilizeBucketCents).
    const stableCents = stabilizeBucketCents(bucketPts.map((bp) => bp.cents));
    for (let i = 0; i < bucketPts.length; i += 1) {
      const bp = bucketPts[i] as ScreenPoint;
      const sc = stableCents[i] as number;
      if (sc !== bp.cents) {
        bp.cents = sc;
        bp.y = Y(sc);
      }
    }
    for (const bp of bucketPts) { pts.push(bp); }
  } else {
    for (let i = 0; i < points.length; i += 1) {
      const t = prep.ts[i];
      if (t < view.w0 || t > view.w1 || Number.isNaN(prep.med[i])) {
        continue;
      }
      if (opts.filterBounces && prep.hidden[i]) {
        continue;
      }
      const c = prep.med[i];
      pts.push({ x: X(t), y: Y(c), t, note: prep.noteIdx[i], cents: c });
    }
  }

  const runs: ScreenPoint[][] = [];
  let run: ScreenPoint[] = [];
  const pauseSec = opts.pauseMs / 1000;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    if (run.length === 0) {
      run.push(p);
      continue;
    }
    const prev = pts[i - 1];
    const gap = p.t - prev.t;
    const sameNote = p.note >= 0 && p.note === prev.note;
    const bridgeLimit = opts.connectPhrase ? Math.max(0.05, pauseSec) : sameNote && opts.filterBounces ? 0.28 : 0.05;
    const brk = (!opts.connectPhrase && !sameNote) || gap > bridgeLimit;
    if (brk) {
      runs.push(run);
      run = [];
    }
    run.push(p);
  }
  if (run.length > 0) {
    runs.push(run);
  }

  const strokeSub = (sub: ScreenPoint[], color: string, width: number): void => {
    if (sub.length < 2) {
      return;
    }
    const trace = (): void => {
      ctx.beginPath();
      ctx.moveTo(sub[0].x, sub[0].y);
      for (let i = 1; i < sub.length - 1; i += 1) {
        const mx = (sub[i].x + sub[i + 1].x) / 2, my = (sub[i].y + sub[i + 1].y) / 2;
        ctx.quadraticCurveTo(sub[i].x, sub[i].y, mx, my);
      }
      ctx.lineTo(sub[sub.length - 1].x, sub[sub.length - 1].y);
      ctx.stroke();
    };
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = width + 5;
    trace();
    ctx.restore();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    trace();
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT - 3, stageW, stageH + 3);
  ctx.clip();
  const width = spanSec > 20 ? 2.6 : 3.0;
  for (const r of runs) {
    if (r.length >= 2) {
      strokeSub(r, '#60A5FA', width);
    }
  }
  ctx.restore();

  // 6) Светящаяся подпись активной ноты на левой рейке
  for (const a of activeLabels) {
    const c = a.midi * 100;
    const yTop = Y(c + band), yBot = Y(c - band);
    const ly = Math.min(padT + stageH - 3, Math.max(padT + 12, (yTop + yBot) / 2 + 4));
    ctx.save();
    ctx.font = '600 12.5px ui-sans-serif, system-ui';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const tw = ctx.measureText(a.label).width;
    const px = padL - 15 - tw - 9, py = ly - 11, pw = tw + 17, ph = 21;
    ctx.shadowColor = 'rgba(62, 230, 168, 0.75)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(62, 230, 168, 0.26)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(px, py, pw, ph, 9);
    } else {
      ctx.rect(px, py, pw, ph);
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(130, 255, 205, 0.92)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#f2fff9';
    ctx.fillText(a.label, padL - 14, ly);
    ctx.fillStyle = '#3ee6a8';
    ctx.fillRect(padL - 4, yTop + 1, 4, Math.max(6, yBot - yTop - 2));
    ctx.restore();
  }

  // 7) Плейхед — сплошной нейтральный белый
  if (nowSec >= view.w0 && nowSec <= view.w1) {
    const xp = X(nowSec);
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xp, padT - 5);
    ctx.lineTo(xp, padT + stageH);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.moveTo(xp - 5, padT - 5);
    ctx.lineTo(xp + 5, padT - 5);
    ctx.lineTo(xp, padT + 1);
    ctx.closePath();
    ctx.fill();
  }

  // 8) Подпись источника тональности
  ctx.font = '10.5px ui-sans-serif, system-ui';
  ctx.fillStyle = 'rgba(230,236,245,0.48)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    scale ? `Лад: ${scale.label}` : 'Тональность не определена',
    padL + 8, padT + 13,
  );
  ctx.restore();
}
