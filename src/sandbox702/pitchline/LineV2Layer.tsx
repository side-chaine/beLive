import { useEffect, useRef, useState } from 'react';
import { useAudioStore } from '../../stores/audio.store';
import { useTrackStore } from '../../stores/track.store';
import { usePitchVizStore } from '../../stores/pitchViz.store';
import { getA8RawSource } from '../../components/pitchviz/a8-raw-source';
import { buildContour } from './buildContour';
import type { Frame } from './contract';
import { buildCurvePolylines } from './curve-paths';
import { envelope } from './envelope';
import type { Params } from './contract';

/* MICRO-PACK-01 · Б8 · transitionForm.
 * Переход существует у КАЖДОЙ пары соседних нот; порог близости не вводится.
 *   'step'  — вертикаль на x = note[i].tEndSec, затем горизонталь к note[i+1].tStartSec
 *   'slope' — от (tEnd_i, pitch_i) к (tStart_{i+1}, pitch_{i+1})
 *   'break' — связка не рисуется; transitionCount от формы НЕ зависит
 */
type TransitionForm = 'step' | 'slope' | 'break';
const F1_TRANSITION_FORM: TransitionForm = 'step';
let f1TransitionCount = 0;

/**
 * 702 · Пич_з (ZCode) · 29.11 · Полоса сравнения «старая цепочка vs Ф1» под ?linev2=1.
 *
 * Данные: офлайн-преком вокального стема `a8-raw-source` (тот же источник, что рисует
 * старое полотно под ?a8=1: analyzeVocalsFrames → stabilizeFrames → classifyOctFragments).
 * Обе дорожки строятся из ОДНИХ И ТЕХ ЖЕ кадров кэша:
 *   · верхняя — «старая цепочка»: кадры кэша как есть (stab + octfix), разрыв > 1.5 шага,
 *     одиночная точка = точка;
 *   · нижняя — buildContour (Ф1) на тех же кадрах: сегменты контура + ноты полосами.
 * Преком покрывает весь трек, поэтому слой переживает seek — в отличие от живой ленты
 * бриджа, которая после seek умирает (зона 902) и оставлена здесь одной строкой статуса.
 *
 * Границы: существующую отрисовку НЕ трогаем (аддитивный слой, pointer-events:none),
 * FROZEN / W2 / Lmax / classifyOctFragments не касаемся — только читаем их результат.
 *
 * Единицы: tContent прекома — транспортные миллисекунды (a8-raw-source.toFrames),
 * поэтому sampleRateHz = 1000, tSec = tContent / 1000. Пороги Ф1 масштабируются от
 * ИЗМЕРЕННОГО шага кадров (офлайн-сетка ≈ 23.22 мс сходится с DEFAULT_PARAMS, живой
 * YIN ≈ 46 мс — не сходился бы, и масштабировать от константы было бы ошибкой).
 * lineConfFloor переопределяется флагом ?linev2conf=0.3 — для честного A/B порога.
 */

const STRIP_H_CSS = 150;
const RAIL_SELECTOR = 'aside[data-rail="pitch-billy"] canvas';
const DATA_FLOOR = 0.12; // confFloor контракта: пол валидности данных

const OLD_COLOR = 'rgba(96,165,250,0.62)';
const V2_COLOR = 'rgba(227,162,74,0.95)';
const VIOLET_FILL = 'rgba(129,110,247,0.16)';
const VIOLET_EDGE = 'rgba(167,139,250,0.85)';
const CURVE_COLOR = 'rgba(255,244,230,0.92)';
const NOTE_FILL = 'rgba(227,162,74,0.15)';
const NOTE_EDGE = 'rgba(227,162,74,0.35)';
const LABEL_COLOR = 'rgba(255,255,255,0.55)';
const STAT_COLOR = 'rgba(255,255,255,0.78)';
const WARN_COLOR = 'rgba(255,170,80,0.9)';
const PH_COLOR = 'rgba(255,255,255,0.30)';
const BAR_BG = 'rgba(255,255,255,0.08)';
const BAR_FG = 'rgba(96,165,250,0.8)';
const BG_COLOR = 'rgba(13,13,19,0.92)';
const GRID_COLOR = 'rgba(255,255,255,0.07)';
const GRID_TEXT = 'rgba(255,255,255,0.55)';
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

/** Имя ноты для сетки полутона: центы от C-1 → «C4», «F#4»… */
function noteName(cents: number): string {
  const midi = Math.round(cents / 100);
  const name = NOTE_NAMES[((midi % 12) + 12) % 12] ?? '';
  return `${name}${Math.floor(midi / 12) - 1}`;
}

/** Нота probe-детектора (внешний эталон): t0/t1 в секундах, midi, отклонение от полутона. */
type MdNote = { t0: number; t1: number; midi: number; cents: number };

/** Блоб витрины (probe или наш Ф1): t0/t1 в секундах, pitch в центах. */
type BlobNote = { t0: number; t1: number; pitch: number };

const MD_NOTE_RE = /^\s*([\d.]+)\s+([\d.]+)\s+([A-G]#?)\s+(\d+)\s+([+-]?\d+)\s+cents\s*$/;

/** Парсер вывода внешнего probe-детектора: «t0 t1 Нота Октава ±центы». */
function parseProbeNotes(text: string): MdNote[] {
  const rows: MdNote[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = MD_NOTE_RE.exec(line);
    if (!m) {continue;}
    const idx = NOTE_NAMES.indexOf(m[3] as (typeof NOTE_NAMES)[number]);
    if (idx < 0) {continue;}
    rows.push({
      t0: Number(m[1]),
      t1: Number(m[2]),
      midi: (Number(m[4]) + 1) * 12 + idx,
      cents: Number(m[5]),
    });
  }
  return rows;
}

/** Кэш probe-данных по URL: отказы (404) запоминаются — не дёргаем сервер зря. */
type MdCacheEntry = { status: 'idle' | 'loading' | 'ready' | 'error'; notes: MdNote[]; error: string };
const mdCache = new Map<string, MdCacheEntry>();

function mdEntry(url: string): MdCacheEntry {
  let e = mdCache.get(url);
  if (!e) {
    e = { status: 'idle', notes: [], error: '' };
    mdCache.set(url, e);
  }
  return e;
}

function ensureProbe(url: string): void {
  const e = mdEntry(url);
  if (e.status === 'ready' || e.status === 'loading') {return;}
  e.status = 'loading';
  fetch(url).then((r) => {
    if (!r.ok) {throw new Error(`HTTP ${r.status}`);}
    return r.text();
  }).then((text) => {
    e.notes = parseProbeNotes(text);
    e.status = e.notes.length > 0 ? 'ready' : 'error';
    e.error = e.notes.length > 0 ? '' : 'в выводе нет ни одной ноты';
  }).catch((err: unknown) => {
    e.status = 'error';
    e.error = String(err).slice(0, 140);
  });
}

/**
 * A1 · W2-лайт (display-only, Бокс Усилений): октавные осколки нашего детектора
 * поднимаются к контексту фразы, куски одной ноты склеиваются. Данные детектора
 * не трогаются — это схема показа; измерения Ф2 считают сырое.
 * Включается осознанно &linev2clean=1, по умолчанию OFF.
 */
type RepairNote = { t0: number; t1: number; pitch: number };

function repairOctaveBlobs(src: RepairNote[]): RepairNote[] {
  if (src.length < 3) {return src;}
  const out = src.map((n) => ({ ...n }));
  // 1) октавный фолд к локальному контексту (соседи в ±2.5 с, минимум 3).
  for (let i = 0; i < out.length; i += 1) {
    const n = out[i]!;
    const neigh: number[] = [];
    for (let j = 0; j < out.length; j += 1) {
      if (j === i) {continue;}
      const m = out[j]!;
      if (Math.min(n.t1, m.t1) - Math.max(n.t0, m.t0) > -2.5) {neigh.push(m.pitch);}
    }
    if (neigh.length < 3) {continue;}
    const ctx = median(neigh);
    if (Math.abs(n.pitch - ctx) <= 600) {continue;}
    const k = Math.round((ctx - n.pitch) / 1200);
    if (k === 0 || Math.abs(k) > 2) {continue;}
    const folded = n.pitch + k * 1200;
    if (Math.abs(folded - ctx) >= Math.abs(n.pitch - ctx)) {continue;}
    // Подтверждение октавы: свёрнутая высота обязана совпасть с реальной
    // соседней нотой (±100 ¢) — октаву не выдумываем.
    if (!neigh.some((p) => Math.abs(p - folded) <= 100)) {continue;}
    n.pitch = folded;
  }
  // 2) склейка кусков одной ноты: зазор ≤120 мс, высота совпала (±60 ¢).
  const merged: RepairNote[] = [];
  for (const n of out) {
    const p = merged[merged.length - 1];
    if (p && n.t0 - p.t1 <= 0.12 && Math.abs(n.pitch - p.pitch) <= 60) {
      p.t1 = Math.max(p.t1, n.t1);
    } else {
      merged.push({ ...n });
    }
  }
  return merged;
}

function median(values: readonly number[]): number {
  if (values.length === 0) {return 0;}
  const s = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  const hi = s[mid] ?? 0;
  const lo = s[mid - 1] ?? hi;
  return s.length % 2 === 1 ? hi : (lo + hi) / 2;
}

export function LineV2Layer() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  // Чип «Ноты»: показ блобов. Состояние дублируется в ref — канвас рисуется
  // императивно и читает его на следующем тике без ре-рендера. Кривая — всегда.
  const [notesOn, setNotesOn] = useState(true);
  const showNotesRef = useRef(true);
  // Плавный зум: текущая шкала easing-ом едет к цели (см. drawMd), состояние живёт
  // между кадрами — без него шкала прыгала бы на каждой ноте, входящей в окно.
  const zoomRef = useRef<{ lo: number; hi: number; has: boolean; at: number }>({
    lo: 5700, hi: 6300, has: false, at: 0,
  });
  // Дисплейный клок: транспорт публикует время шагами ≥50 мс (V3StatePublisher) —
  // между публикациями экстраполируем по стенному времени, иначе per-rAF рисует
  // одинаковые кадры и полотно дёргается ~20 Гц. Публикации ловим в onStore.
  const pubRef = useRef({ wall: 0, t: 0 });
  // Кэш геометрии place(): стили пишутся только при изменении (layout-тишина).
  const placedRef = useRef('');
  // Круг 3 (GO 702): мемоизация по identity кадров прекома. Бенчмарк 702:
  // buildContour 9.227 мс/вызов на 18 583 кадрах — каждый кадр голодал main
  // thread. Пересчёт только на новом прекоме; per-кадр остаются окно, масштаб,
  // clipped и экстраполяция.
  const framesMemo = useRef<{
    frames: readonly unknown[];
    sr: number;
    hopMs: number;
    params: Params;
    contour: ReturnType<typeof buildContour>;
    voicedAll: number;
    voicedFloor: number;
    blobsOur: Array<{ t0: number; t1: number; pitch: number }>;
  } | null>(null);
  // Зонд производительности (GO 702, п. 2): drawMs p50/p95/max, rafMs p50/p95,
  // кадры с drawMs >16.7 мс за скользящие 5 с. На отрисовку не влияет.
  const perfRef = useRef<{ draw: Array<{ t: number; ms: number }>; raf: Array<{ t: number; ms: number }> }>({
    draw: [], raf: [],
  });
  const mdSolo = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('linev2md') === '1'
    && new URLSearchParams(window.location.search).get('linev2solo') === '1';
  const toggleNotes = (): void => {
    setNotesOn((v) => {
      showNotesRef.current = !v;
      return !v;
    });
  };

  useEffect(() => {
    const host = hostRef.current;
    const cv = cvRef.current;
    if (!host || !cv) {return;}

    // Порог линии: ?linev2conf=0.3 и т.п. Читается один раз при маунте.
    const confParam = new URLSearchParams(window.location.search).get('linev2conf');
    const lineConfFloor = Number.isFinite(Number(confParam)) && confParam !== null && confParam !== ''
      ? Math.max(0, Math.min(1, Number(confParam)))
      : 0.5;
    // ?linev2full=1 — полоса разворачивается на весь rect полотна (режим осмотра).
    const fullMode = new URLSearchParams(window.location.search).get('linev2full') === '1';
    // ?linev2solo=1 — ОДНА жёлтая линия во весь холст: основная рабочая линия Ф1.
    // Синяя (старая цепочка) остаётся только в режиме сравнения (полоса/full без solo).
    const soloMode = new URLSearchParams(window.location.search).get('linev2solo') === '1';
    // ?linev2win=15 — ширина окна соль-режима в секундах (масштаб фразы, 2/3 назад).
    const winParam = new URLSearchParams(window.location.search).get('linev2win');
    const soloWinSec = Number.isFinite(Number(winParam)) && winParam !== null && winParam !== ''
      ? Math.max(6, Math.min(30, Number(winParam)))
      : 10;
    // ?linev2md=1 — витрина с блобами+кривой. Источник блобов — ПО ТРЕКУ:
    // probe-файл внешнего эталон-детектора (`probe-<trackId>.out.txt`), если есть,
    // иначе наш Ф1-детектор (buildContour на кадрах этого же трека). Кривая
    // всегда из наших кадров (midiF). Ноты чужого трека показать невозможно:
    // источник ключуется по trackId трека.
    const mdMode = new URLSearchParams(window.location.search).get('linev2md') === '1';
    const mdSrcParam = new URLSearchParams(window.location.search).get('linev2mdsrc');
    // ?linev2minblob=110 — минимальная длина блоба, мс; короче — шум, не нота.
    const minBlobParam = new URLSearchParams(window.location.search).get('linev2minblob');
    const minBlobMs = Number.isFinite(Number(minBlobParam)) && minBlobParam !== null && minBlobParam !== ''
      ? Math.max(0, Number(minBlobParam))
      : 110;
    // A1 · W2-лайт ремонт показа — ПО УМОЛЧАНИЮ ВЫКЛ (V2.1, правка 702): медианный
    // контекст небезопасен на мелодиях, гуляющих по регистрам (FTI 0:25-0:31 —
    // легитимные C3/B2 уехали бы на октаву вверх). Правило октав — территория 702;
    // включить осознанно: &linev2clean=1. Эталонные probe-ноты не трогаются всегда.
    const cleanParam = new URLSearchParams(window.location.search).get('linev2clean');
    const cleanMode = cleanParam === '1';
    // Ф3 · Огибающая (peak-hold, sqrt) под линией и блобами. Выключить: &linev2env=0
    const envParam = new URLSearchParams(window.location.search).get('linev2env');
    const envOn = envParam !== '0';
    // Окно кривой от цели ноты: вибрато ±100 ¢ живёт, атак-глиссандо и октавы — нет.
    const CURVE_WINDOW_CENTS = 150;
    // ?linev2ph=0.3 — доля окна СЛЕВА от плейхэда (посадка вокалиста: 30% прошло /
    // 70% перспектива фразы). Референс-UI держит ~72% — их выбор; у нас параметр.
    const phParam = new URLSearchParams(window.location.search).get('linev2ph');
    const phFrac = Number.isFinite(Number(phParam)) && phParam !== null && phParam !== ''
      ? Math.max(0.1, Math.min(0.8, Number(phParam)))
      : 0.3;

    let alive = true;
    let rafPending = false;
    let lastTarget: Element | null = null;

    /** Приклейка к живому rect старого полотна: низ полотна или весь rect (fullMode). */
    const place = (): void => {
      const el = document.querySelector(RAIL_SELECTOR);
      if (!el) {return;}
      if (el !== lastTarget) {
        if (lastTarget) {(lastTarget as HTMLElement).style.visibility = '';}
        lastTarget = el;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 40) {return;}
      // Полотно под нашим непрозрачным слоем только жжёт композитинг и просвечивает:
      // в solo/full/md прячем его, при выходе из слоя возвращаем (в cleanup).
      if (fullMode || soloMode) {(el as HTMLElement).style.visibility = 'hidden';}
      // Гейт 702 (свёрнутый Coach): рельс сжимается до COLLAPSED_COACH = 56 px
      // (--s702-col-right), поэтому в solo/full ширина = max(rail, полэкрана),
      // left прижимается к правому краю. Вертикаль и высота — от rail как раньше.
      const halfScreen = Math.max(1, Math.round(window.innerWidth / 2));
      const wCss = (fullMode || soloMode)
        ? Math.max(Math.round(r.width), halfScreen)
        : Math.round(r.width);
      const leftCss = (fullMode || soloMode)
        ? Math.max(0, Math.round(window.innerWidth) - wCss)
        : Math.round(r.left);
      const hCss = (fullMode || soloMode) ? Math.max(STRIP_H_CSS, Math.round(r.height)) : STRIP_H_CSS;
      const topCss = (fullMode || soloMode)
        ? Math.max(0, Math.round(r.top))
        : Math.max(0, Math.round(r.bottom - STRIP_H_CSS));
      // Оптимизация (полная оптимизация полотна): стили пишем только при
      // изменении геометрии — каждый кадр place() читает rect, и лишние записи
      // стилей гоняли layout-pass впустую.
      const geomKey = `${leftCss}|${topCss}|${wCss}|${hCss}`;
      if (placedRef.current !== geomKey) {
        host.style.left = `${leftCss}px`;
        host.style.width = `${wCss}px`;
        host.style.top = `${topCss}px`;
        host.style.height = `${hCss}px`;
        const dpr = window.devicePixelRatio || 1;
        if (cv.width !== Math.round(wCss * dpr) || cv.height !== Math.round(hCss * dpr)) {
          cv.width = Math.round(wCss * dpr);
          cv.height = Math.round(hCss * dpr);
        }
        placedRef.current = geomKey;
      }
      host.style.visibility = 'visible';
    };

    /** Витрина md-режима: блобы по треку (probe-эталон или наш Ф1) + кривая наших кадров. */
    const drawMd = (): void => {
      const __t0 = performance.now();
      const ctx = cv.getContext('2d');
      if (!ctx) {return;}
      const dpr = window.devicePixelRatio || 1;
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, W, H);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = LABEL_COLOR;

      const now = displayNow();
      const trackId = String((useAudioStore.getState() as { trackId?: string | number }).trackId ?? 'track');
      const tm = useTrackStore.getState().currentTrack;
      const slug = (s: string): string =>
        s.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-+|-+$/g, '');
      // Кандидаты probe-файла по треку: точный trackId → slug названия (полного
      // и без префикса артиста) → фолбэк на наш Ф1-детектор. Батч-пробинг
      // каталога кладёт файлы с slug от имени вокал-стема — оба соглашения живут.
      const cands: string[] = [];
      if (mdSrcParam) {cands.push(mdSrcParam);}
      cands.push(`/beLive/probe-${trackId}.out.txt`);
      if (tm?.title) {cands.push(`/beLive/probe-${slug(tm.title)}.out.txt`);}
      if (tm?.title && tm?.artist) {
        const pfx = `${tm.artist} - `.toLowerCase();
        if (tm.title.toLowerCase().startsWith(pfx)) {
          cands.push(`/beLive/probe-${slug(tm.title.slice(pfx.length))}.out.txt`);
        }
      }
      for (const u of cands) {ensureProbe(u);}
      let probeNotes: MdNote[] | null = null;
      for (const u of cands) {
        const e = mdCache.get(u);
        if (e?.status === 'ready') {probeNotes = e.notes; break;}
      }

      const a8 = getA8RawSource();
      a8.ensure();
      const a8ready = a8.status === 'ready' && a8.frames.length > 0;

      // ── Источник блобов по треку: probe-файл, если есть; иначе наш Ф1-детектор —
      // сразу, без пустого ожидания (probe подменяет, когда догрузится).
      // Блобы и контур — из мемо (круг 3), minBlob-фильтр — дисплейный, per-кадр.
      let blobs: BlobNote[] = [];
      if (probeNotes) {
        blobs = probeNotes.map((n) => ({ t0: n.t0, t1: n.t1, pitch: n.midi * 100 + n.cents }));
      } else if (a8ready) {
        // Фолбэк: наш Ф1-детектор на сырых кадрах этого же трека (из мемо).
        // A1 · W2-лайт применён в мемо (display-only); эталонные probe-ноты
        // не трогаются никогда.
        blobs = getFramesMemo(a8.frames, 1000).blobsOur.map((n) => ({ ...n }));
      }
      blobs = blobs.filter((n) => (n.t1 - n.t0) * 1000 >= minBlobMs);
      if (blobs.length === 0) {
        // Данных ещё нет (преком считается) — прогресс-полоса; текст только на ошибку.
        const pct = a8.status === 'error' ? 100 : Math.max(0, Math.min(100, Math.round(a8.progress)));
        ctx.fillStyle = BAR_BG;
        ctx.fillRect(10, 8, W - 20, 4);
        ctx.fillStyle = a8.status === 'error' ? WARN_COLOR : BAR_FG;
        ctx.fillRect(10, 8, ((W - 20) * pct) / 100, 4);
        if (a8.status === 'error') {
          ctx.fillStyle = WARN_COLOR;
          ctx.font = '10px system-ui, sans-serif';
          ctx.fillText(`преком не удался: ${a8.error ?? ''}`, 10, 24);
        }
        return;
      }

      const w0 = now - soloWinSec * phFrac;
      const w1 = now + soloWinSec * (1 - phFrac);
      const X = (t: number): number => (t - w0) / (w1 - w0) * W;
      const inWin = blobs.filter((n) => n.t1 >= w0 && n.t0 <= w1);
      // Перспектива фразы: цель шкалы — видимое окно + весь грядущий участок
      // (до now + soloWinSec). Зум готовится к фразе до её прихода.
      const rangeEnd = now + soloWinSec;
      const inRange = blobs.filter((n) => n.t1 >= w0 && n.t0 <= rangeEnd);
      const pitches = inRange.map((n) => n.pitch).sort((a, b) => a - b);
      let targetLo = 5100;
      let targetHi = 6300;
      if (pitches.length >= 2) {
        const med = pitches[Math.floor(pitches.length / 2)] ?? 5700;
        const mad = median(pitches.map((p) => Math.abs(p - med))) * 1.4826;
        // Шкала фразы (референс-паттерн): вся мелодия в ~5-9 полутонах холста.
        const half = Math.max(250, Math.min(450, mad * 3));
        targetLo = med - half - 40;
        targetHi = med + half + 40;
      }
      // Ни одна нота окна не вылетает за шкалу: припев живёт октавными скачками,
      // компактная шкала не имеет права их обрезать (фикс «пропусков»).
      if (pitches.length > 0) {
        targetLo = Math.min(targetLo, (pitches[0] ?? targetLo) - 60);
        targetHi = Math.max(targetHi, (pitches[pitches.length - 1] ?? targetHi) + 60);
      }
      // Плавный зум: экспонента τ≈300 мс — без дёрганья, но быстро («резкий»).
      // Мёртвая зона 30 ¢ убирает микродрейф, когда фраза стоит на месте.
      const tMs = performance.now();
      const z = zoomRef.current;
      const k = z.has ? 1 - Math.exp(-Math.max(0, tMs - z.at) / 300) : 1;
      const settled = z.has && Math.abs(targetLo - z.lo) < 30 && Math.abs(targetHi - z.hi) < 30;
      const lo = settled ? z.lo : z.lo + (targetLo - z.lo) * k;
      const hi = settled ? z.hi : z.hi + (targetHi - z.hi) * k;
      z.lo = lo;
      z.hi = hi;
      z.has = true;
      z.at = tMs;
      const topPad = 20;
      const laneH = H - topPad - 14;
      const Y = (c: number): number => topPad + (1 - (c - lo) / (hi - lo)) * laneH;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topPad, W, laneH + 4);
      ctx.clip();

      // Сетка полутонов с именами нот — те же якоря, что и в нашем режиме.
      ctx.font = '9px system-ui, sans-serif';
      ctx.lineWidth = 1;
      for (let c = Math.ceil(lo / 100) * 100; c <= hi; c += 100) {
        const y = Y(c);
        ctx.strokeStyle = GRID_COLOR;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        ctx.fillStyle = GRID_TEXT;
        ctx.fillText(noteName(c), 4, y - 3);
      }

      // Ф3 · Огибающая (peak-hold per колонку, sqrt): серые колонки ПОД линией
      // и блобами. Пустые колонки не рисуются. tContent кадров — транспортные
      // мс, поэтому sampleRateHz = 1000 (tSec = tContent / 1000).
      if (envOn && a8ready) {
        const env = envelope(a8.frames, [w0, w1], Math.max(1, Math.round(W)), 1000, 'sqrt');
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        for (let i = 0; i < env.max.length; i += 1) {
          const v = env.max[i]!;
          if (v <= 0) {continue;}
          const h = v * (laneH - 6);
          ctx.fillRect(i, topPad + laneH - h, 1, h);
        }
      }

      // Кривая внутри блобов: покадровый питч наших кадров (midiF), окно
      // ±CURVE_WINDOW_CENTS от ноты — вибрато живёт, фолды не проходят.
      const curveByNote = new Map<number, Array<{ x: number; y: number }>>();
      if (a8ready) {
        const fr = a8.frames;
        let ptr = 0;
        for (let ni = 0; ni < inWin.length; ni += 1) {
          const n = inWin[ni];
          if (!n) {continue;}
          const target = n.pitch;
          const pts: Array<{ x: number; y: number }> = [];
          while (ptr < fr.length && (fr[ptr]?.tContent ?? 0) / 1000 < n.t0 - 0.02) {ptr += 1;}
          for (let i = ptr; i < fr.length; i += 1) {
            const f = fr[i];
            if (!f) {break;}
            const t = f.tContent / 1000;
            if (t > n.t1 + 0.02) {break;}
            // Без conf-фильтра: conf прекома = 1 − depth и может резать вибрато-пики.
            if (f.f0Cents === null) {continue;}
            if (Math.abs(f.f0Cents - target) > CURVE_WINDOW_CENTS) {continue;}
            pts.push({ x: X(t), y: Y(f.f0Cents) });
          }
          if (pts.length >= 2) {curveByNote.set(ni, pts);}
        }
      }

      // Блобы нот: тонкая пилюля ≈0.55 полутона (осколки отфильтрованы по minBlobMs).
      const semitonePx = Math.max(4, laneH * 100 / (hi - lo));
      const blobH = Math.min(14, semitonePx * 0.55);
      for (let ni = 0; ni < inWin.length; ni += 1) {
        const n = inWin[ni];
        if (!n) {continue;}
        if (showNotesRef.current) {
          const x0 = X(n.t0);
          const x1 = X(n.t1);
          const y = Y(n.pitch);
          ctx.fillStyle = VIOLET_FILL;
          ctx.strokeStyle = VIOLET_EDGE;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(x0, y - blobH / 2, Math.max(3, x1 - x0), blobH, blobH / 2);
          ctx.fill();
          ctx.stroke();
        }
        const pts = curveByNote.get(ni);
        ctx.strokeStyle = CURVE_COLOR;
        if (pts && pts.length >= 2) {
          // Гладкая волна: медиана-3 (срезает спайки) + квадратики через средние
          // точки — ломаная становится волной без искажения данных.
          ctx.lineWidth = 2;
          const sp = pts.map((p, i) => ({
            x: p.x,
            y: median([pts[i - 1]?.y ?? p.y, p.y, pts[i + 1]?.y ?? p.y]),
          }));
          ctx.beginPath();
          ctx.moveTo(sp[0]!.x, sp[0]!.y);
          for (let i = 1; i < sp.length - 1; i += 1) {
            const a = sp[i]!;
            const b = sp[i + 1]!;
            ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
          }
          const last = sp[sp.length - 1]!;
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        } else {
          // Кривой наших кадров нет (преком грузится или молчал) — честная черта цента.
          const x0 = X(n.t0);
          const x1 = X(n.t1);
          const yc = Y(n.pitch);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0 + 1, yc);
          ctx.lineTo(Math.max(x0 + 1, x1 - 1), yc);
          ctx.stroke();
        }
      }

      // Б8 · transitionForm. Переход у КАЖДОЙ пары соседних нот; порог близости отсутствует.
      // step: вертикаль строго на x = note[i].tEndSec, затем горизонталь к note[i+1].tStartSec.
      // break: связка не рисуется, переход считается — transitionCount от формы не зависит.
      ctx.strokeStyle = CURVE_COLOR;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';
      f1TransitionCount = 0;
      for (let ti = 1; ti < inWin.length; ti += 1) {
        const tPrev = inWin[ti - 1];
        const tCur = inWin[ti];
        if (!tPrev || !tCur) {continue;}
        f1TransitionCount += 1;
        if (F1_TRANSITION_FORM === 'break') {continue;}
        const tXEnd = X(tPrev.t1);
        const tXStart = X(tCur.t0);
        const tYPrev = Y(tPrev.pitch);
        const tYCur = Y(tCur.pitch);
        ctx.beginPath();
        if (F1_TRANSITION_FORM === 'slope') {
          ctx.moveTo(tXEnd, tYPrev);
          ctx.lineTo(tXStart, tYCur);
        } else {
          ctx.moveTo(tXEnd, tYPrev);
          ctx.lineTo(tXEnd, tYCur);
          ctx.lineTo(tXStart, tYCur);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Плейхед.
      ctx.strokeStyle = PH_COLOR;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(X(now), topPad);
      ctx.lineTo(X(now), topPad + laneH);
      ctx.stroke();
      ctx.setLineDash([]);
      perfPush('draw', performance.now() - __t0);
    };

    const draw = (): void => {
      if (mdMode) {drawMd(); return;}
      const __t0 = performance.now();
      const ctx = cv.getContext('2d');
      if (!ctx) {return;}
      const dpr = window.devicePixelRatio || 1;
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, W, H);

      const a8 = getA8RawSource();
      a8.ensure(); // дёшево при готовом кэше: сравнение ключа и выход

      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = LABEL_COLOR;
      if (a8.status === 'idle' || a8.status === 'loading') {
        const pct = Math.round(a8.progress);
        ctx.fillText(`преком вокала загружается: ${pct}% (тот же источник, что рисует старое полотно)`, 10, 18);
        ctx.fillStyle = BAR_BG;
        ctx.fillRect(10, 26, W - 20, 6);
        ctx.fillStyle = BAR_FG;
        ctx.fillRect(10, 26, (W - 20) * pct / 100, 6);
        return;
      }
      if (a8.status === 'error') {
        ctx.fillStyle = WARN_COLOR;
        ctx.fillText(`преком не загрузился: ${a8.error ?? 'неизвестно'}`, 10, 18);
        return;
      }
      const frames = a8.frames;
      if (frames.length === 0) {
        ctx.fillText('преком пуст: стем ещё не готов (нужен загруженный трек)', 10, 18);
        return;
      }

      // Круг 3 (GO 702): мемоизация по identity кадров — buildContour (9.2 мс на
      // 18k) и reduce-счётчики считаются один раз на новый преком, не каждый кадр.
      const M = getFramesMemo(frames, 1000);
      const hopMs = M.hopMs;
      const contour = M.contour;

      // Окно: роллинг вокруг транспорта. Соль — масштаб фразы (2/3 назад, 1/3 вперёд),
      // сравнение — широкий обзор 30 с. Хвост видит «что грядёт».
      const now = displayNow();
      const w0 = soloMode ? now - soloWinSec * phFrac : now - 20;
      const w1 = soloMode ? now + soloWinSec * (1 - phFrac) : now + 10;
      const X = (t: number): number => (t - w0) / (w1 - w0) * W;

      // Диапазон центов: voiced-кадры окна.
      let lo = Infinity;
      let hi = -Infinity;
      let voicedWin = 0;
      for (const f of frames) {
        if (f.f0Cents === null) {continue;}
        const t = f.tContent / 1000;
        if (t < w0 || t > w1) {continue;}
        voicedWin += 1;
        if (f.conf < DATA_FLOOR) {continue;}
        if (f.f0Cents < lo) {lo = f.f0Cents;}
        if (f.f0Cents > hi) {hi = f.f0Cents;}
      }
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) {lo = 5700; hi = 6900;}
      if (soloMode) {
        // Шкала мелодии — РОБАСТНАЯ: медиана ± MAD окна. Октавные фолды — статистические
        // выбросы, уходят за шкалу и обрезаются; счётчик «за шкалой» показывает сколько.
        const cs: number[] = [];
        for (const f of frames) {
          if (f.f0Cents === null || f.conf < lineConfFloor) {continue;}
          const t = f.tContent / 1000;
          if (t < w0 || t > w1) {continue;}
          cs.push(f.f0Cents);
        }
        if (cs.length >= 6) {
          const med = median(cs);
          const mad = median(cs.map((c) => Math.abs(c - med))) * 1.4826;
          // Шкала фразы (референс-паттерн): вся мелодия в ~5-9 полутонах холста.
          const half = Math.max(250, Math.min(450, mad * 3));
          lo = med - half;
          hi = med + half;
        } else {
          if (hi - lo < 900) {const mid = (lo + hi) / 2; lo = mid - 450; hi = mid + 450;}
        }
        lo -= 40;
        hi += 40;
      } else {
        if (hi - lo < 1200) {const mid = (lo + hi) / 2; lo = mid - 600; hi = mid + 600;}
        lo -= 100;
        hi += 100;
      }

      const topPad = 20;
      const laneH = soloMode ? H - topPad - 14 : (H - topPad - 14) / 2 - 4;
      const laneY = soloMode ? [topPad] : [topPad, topPad + laneH + 10];
      const v2Lane = soloMode ? 0 : 1;
      const Y = (c: number, lane: number): number =>
        laneY[lane] + (1 - (c - lo) / (hi - lo)) * laneH;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topPad, W, H - topPad - 10);
      ctx.clip();

      // Соль-режим: сетка по полутонам с именами нот — музыкальные якоря для глаза.
      if (soloMode) {
        ctx.font = '9px system-ui, sans-serif';
        ctx.lineWidth = 1;
        for (let c = Math.ceil(lo / 100) * 100; c <= hi; c += 100) {
          const y = Y(c, 0);
          ctx.strokeStyle = GRID_COLOR;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
          ctx.fillStyle = GRID_TEXT;
          ctx.fillText(noteName(c), 4, y - 3);
        }
      }

      // ── Дорожка 1: старая цепочка — кадры кэша как есть (stab + octfix). Только в сравнении.
      if (!soloMode) {
        ctx.strokeStyle = OLD_COLOR;
        ctx.fillStyle = OLD_COLOR;
        ctx.lineWidth = 1.5;
        const hopSec = hopMs / 1000;
        let run: Array<{ t: number; c: number }> = [];
        const flushRun = (): void => {
          if (run.length === 0) {return;}
          if (run.length === 1) {
            const p = run[0];
            if (p) {ctx.beginPath(); ctx.arc(X(p.t), Y(p.c, 0), 1.6, 0, Math.PI * 2); ctx.fill();}
          } else {
            ctx.beginPath();
            run.forEach((p, i) => { const x = X(p.t), y = Y(p.c, 0); if (i === 0) {ctx.moveTo(x, y);} else {ctx.lineTo(x, y);} });
            ctx.stroke();
          }
          run = [];
        };
        let prevT: number | null = null;
        for (const f of frames) {
          if (f.f0Cents === null || f.conf < DATA_FLOOR) {flushRun(); prevT = null; continue;}
          const t = f.tContent / 1000;
          if (t < w0 - 1 || t > w1 + 1) {continue;}
          if (prevT !== null && t - prevT > hopSec * 1.5) {flushRun();}
          run.push({ t, c: f.f0Cents });
          prevT = t;
        }
        flushRun();
      }

      // ── Дорожка Ф1: buildContour. Сегменты — ломаные по voiced-точкам, ноты — полосы медианы.
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (soloMode) {
        // Стиль референс-редактора: блобы + кривая внутри (сверено на том же треке):
        //   · нота = блоб-пилюля на целевом полутоне (NoteSpan.targetMidi), высота
        //     ≈ 0.55 полутона, тёмная заливка + канта;
        //   · поверх — светлая кривая микропитча, текущая внутри блобов;
        //   · кривая рисует только точки в ±600 ¢ от медианы своего сегмента и
        //     внутри видимой шкалы [lo, hi] — выжившие октавные фолды кривую не
        //     ломают (в данных они остаются, метрики Ф2 считают сырое; «за шкалой»
        //     их считает);
        //   · фразовая склейка: сегменты с зазором ≤50 мс и скачком медианы <250 ¢
        //     (V2.1, правка 702 — жёсткий мост: кросс-регистровые проволоки убиты).
        type SoloPt = { t: number; c: number; med: number };
        const groups: SoloPt[][] = [];
        let cur: SoloPt[] = [];
        let prevEndSec: number | null = null;
        let prevMed: number | null = null;
        for (const seg of contour.segments) {
          const vals: number[] = [];
          for (let i = seg.pointIndexStart; i < seg.pointIndexEndExclusive; i += 1) {
            const p = contour.points[i];
            if (p && p.voiced && p.cents !== null) {vals.push(p.cents);}
          }
          if (vals.length === 0) {continue;}
          const med = median(vals);
          const pts: SoloPt[] = [];
          let endSec = 0;
          let startSec = 0;
          for (let i = seg.pointIndexStart; i < seg.pointIndexEndExclusive; i += 1) {
            const p = contour.points[i];
            if (p && p.voiced && p.cents !== null) {
              pts.push({ t: p.tSec, c: p.cents, med });
              endSec = p.tSec;
              if (pts.length === 1) {startSec = p.tSec;}
            }
          }
          const bridging = prevEndSec !== null && prevMed !== null
            && (startSec - prevEndSec) <= 0.05
            && Math.abs(med - prevMed) < 250;
          if (!bridging && cur.length > 0) {
            groups.push(cur);
            cur = [];
          }
          cur = cur.concat(pts);
          prevEndSec = endSec;
          prevMed = med;
        }
        if (cur.length > 0) {groups.push(cur);}

        // ── Блобы нот: тонкая пилюля на целевом полутоне (разнарядка читаемости).
        const semitonePx = Math.max(4, laneH * 100 / (hi - lo));
        const blobH = Math.min(14, semitonePx * 0.55);
        for (const n of contour.notes) {
          const x0 = X(n.tStartSec);
          const x1 = X(n.tEndSec);
          if (x1 < 0 || x0 > W) {continue;}
          const y = Y(n.targetMidi * 100, v2Lane);
          ctx.fillStyle = VIOLET_FILL;
          ctx.strokeStyle = VIOLET_EDGE;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(x0, y - blobH / 2, Math.max(3, x1 - x0), blobH, blobH / 2);
          ctx.fill();
          ctx.stroke();
        }

        // ── Кривая микропитча: полилинии из чистой функции curve-paths
        // (ERRATUM 702: каждая group — свои beginPath/moveTo; внутри group
        // moveTo при разрыве >0.05 с или >250 ¢; точки вне ±600 ¢ от медианы
        // и вне шкалы [lo, hi] отбрасываются; медиана-3 на дисплее).
        ctx.strokeStyle = CURVE_COLOR;
        ctx.lineWidth = 2;
        const polylines = buildCurvePolylines(groups, lo, hi);
        for (const line of polylines) {
          if (line.length === 0) {continue;}
          const sp = line.map((p, i) => ({
            x: X(p.t),
            y: median([
              line[i - 1] !== undefined ? Y(line[i - 1]!.c, v2Lane) : Y(p.c, v2Lane),
              Y(p.c, v2Lane),
              line[i + 1] !== undefined ? Y(line[i + 1]!.c, v2Lane) : Y(p.c, v2Lane),
            ]),
          }));
          ctx.beginPath();
          ctx.moveTo(sp[0]!.x, sp[0]!.y);
          for (let i = 1; i < sp.length; i += 1) {
            const p = sp[i]!;
            ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      } else {
        for (const seg of contour.segments) {
          ctx.strokeStyle = V2_COLOR;
          ctx.lineWidth = 2;
          ctx.beginPath();
          let started = false;
          for (let i = seg.pointIndexStart; i < seg.pointIndexEndExclusive; i += 1) {
            const p = contour.points[i];
            if (!p || !p.voiced || p.cents === null) {continue;}
            const x = X(p.tSec);
            const y = Y(p.cents, v2Lane);
            if (!started) {ctx.moveTo(x, y); started = true;} else {ctx.lineTo(x, y);}
          }
          if (started) {ctx.stroke();}
        }
      }
      if (!soloMode) {
        const noteHalf = 4;
        for (const n of contour.notes) {
          const x0 = X(n.tStartSec);
          const x1 = X(n.tEndSec);
          const y = Y(n.pitchCents, v2Lane);
          ctx.fillStyle = NOTE_FILL;
          ctx.fillRect(x0, y - noteHalf, Math.max(1, x1 - x0), noteHalf * 2);
          ctx.strokeStyle = NOTE_EDGE;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Плейхед.
      ctx.strokeStyle = PH_COLOR;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(X(now), laneY[0]);
      ctx.lineTo(X(now), laneY[v2Lane] + laneH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Подписи дорожек.
      ctx.fillStyle = LABEL_COLOR;
      ctx.font = '10px system-ui, sans-serif';
      if (soloMode) {
        ctx.fillText(
          `основная линия · Ф1 · блобы нот + кривая · данные сырые`,
          8, laneY[0] + 10,
        );
      } else {
        ctx.fillText('старая цепочка · кадры кэша как есть (stab+octfix)', 8, laneY[0] + 10);
        ctx.fillText(`buildContour · Ф1 (voiced ≥ ${lineConfFloor})`, 8, laneY[1] + 10);
      }

      // Статистика: Ф1-счётчики + честный статус живой ленты бриджа (зона 902).
      const voicedAll = M.voicedAll;
      const voicedFloor = M.voicedFloor;
      const live = usePitchVizStore.getState().ref;
      let liveState = 'нет';
      if (live.length > 0) {
        const lastT = (live[live.length - 1]?.tContent ?? 0) / 1000;
        liveState = now - lastT > 5 ? `мертва после seek (буфер ${live.length} кадр.)` : `жива (${live.length} кадр.)`;
      }
      // Соль-режим: сколько voiced-точек окна ушло за робастную шкалу (обрезаны).
      let clipped = 0;
      if (soloMode) {
        for (const f of frames) {
          if (f.f0Cents === null || f.conf < lineConfFloor) {continue;}
          const t = f.tContent / 1000;
          if (t < w0 || t > w1) {continue;}
          if (f.f0Cents < lo || f.f0Cents > hi) {clipped += 1;}
        }
      }
      ctx.fillStyle = STAT_COLOR;
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(
        `шаг ≈ ${hopMs.toFixed(1)} мс · кадров ${frames.length} · voiced ${voicedAll}`
        + ` · ≥${lineConfFloor}: ${voicedFloor} · сегментов ${contour.segments.length} · нот ${contour.notes.length}`
        + ` · переходов ${f1TransitionCount}`
        + (soloMode ? ` · за шкалой ${clipped}` : '')
        + ` · live-лента: ${liveState}`,
        8, 13,
      );
      const title = 'linev2 · Пич_з · старая цепочка vs Ф1';
      const tw = ctx.measureText(title).width;
      ctx.fillStyle = LABEL_COLOR;
      ctx.fillText(title, W - tw - 8, 13);
      perfPush('draw', performance.now() - __t0);
    };

    // GO 702 · дефект 1 (подергивание полотна): редисоар висел на тиках стора и
    // setInterval(250) — на OBS залипания 19/9 кадров. Лечение по предписанию:
    // непрерывный per-rAF цикл активен ровно пока isPlaying и каждый кадр
    // вызывает СУЩЕСТВУЮЩИЙ schedule() (rafPending-коллапс рисует раз в кадр —
    // place/draw не дублируются); на паузе — один финальный редисоар и стоп;
    // setInterval(250) остаётся idle-фолбэком; при паузе rAF-вертушки нет.
    let loopActive = false;
    let loopRaf = 0;
    const tickLoop = (): void => {
      if (!alive) {loopActive = false; loopRaf = 0; return;}
      const __t = performance.now();
      const lastRafEntry = perfRef.current.raf[perfRef.current.raf.length - 1];
      perfPush('raf', lastRafEntry ? __t - lastRafEntry.t : 16.7);
      if (useAudioStore.getState().isPlaying) {
        schedule();
        loopRaf = requestAnimationFrame(tickLoop);
      } else {
        loopActive = false;
        loopRaf = 0;
        schedule();                          // один финальный редисоар на паузе
      }
    };
    const startLoopIfNeeded = (): void => {
      if (loopActive || !alive) {return;}
      if (!useAudioStore.getState().isPlaying) {return;}
      loopActive = true;
      loopRaf = requestAnimationFrame(tickLoop);
    };

    // Дисплейный клок: экстраполяция между публикациями транспорта.
    // isPlaying=false → точное время (кадр замирает, как вел гейт 702).
    const displayNow = (): number => {
      const st = useAudioStore.getState();
      const pub = pubRef.current;
      if (!st.isPlaying || pub.wall === 0) {return st.currentTime;}
      const rate = st.playbackRate && st.playbackRate > 0 ? st.playbackRate : 1;
      const aheadSec = Math.max(0, performance.now() - pub.wall) / 1000;
      return st.currentTime + Math.min(aheadSec * rate, 0.25);
    };

    // Круг 3: мемоизация по identity кадров — dts/median 18k, params, buildContour
    // (9.227 мс на 18 583 кадрах), reduce-счётчики, O(n²) ремонт блобов.
    const getFramesMemo = (frames: readonly unknown[], sr: number) => {
      const m = framesMemo.current;
      if (m && m.frames === frames && m.sr === sr) {return m;}
      const fArr = frames as Frame[];
      const dts: number[] = [];
      for (let i = 1; i < fArr.length; i += 1) {
        const dt = (fArr[i]?.tContent ?? 0) - (fArr[i - 1]?.tContent ?? 0);
        if (dt > 0.5 && dt < 1000) {dts.push(dt);}
      }
      const hopMs = median(dts) || 23.22;
      const params: Params = {
        sampleRateHz: 1000,
        hopSamples: hopMs,
        confFloor: DATA_FLOOR,
        lineConfFloor,
        jumpCents: 300,
        confirmFrames: 2,
        gapBreakMs: hopMs * 1.5,
        minNoteMs: hopMs * 6,
        windowMs: hopMs * 7,
        depthScale: 1,
        transitionMs: 0,
      };
      const contour = buildContour(fArr, params);
      let voicedAll = 0;
      let voicedFloor = 0;
      for (const f of fArr) {
        if (f.f0Cents === null) {continue;}
        voicedAll += 1;
        if (f.conf >= lineConfFloor) {voicedFloor += 1;}
      }
      const all: Array<{ t0: number; t1: number; pitch: number }> = [];
      for (const n of contour.notes) {
        all.push({ t0: n.tStartSec, t1: n.tEndSec, pitch: n.pitchCents });
      }
      const blobsOur = cleanMode ? repairOctaveBlobs(all) : all;
      const next = { frames, sr, hopMs, params, contour, voicedAll, voicedFloor, blobsOur };
      framesMemo.current = next;
      return next;
    };

    // Зонд производительности (GO 702, п. 2): скользящие 5 с.
    const perfPush = (kind: 'draw' | 'raf', ms: number): void => {
      const arr = kind === 'draw' ? perfRef.current.draw : perfRef.current.raf;
      arr.push({ t: performance.now(), ms });
      if (arr.length > 1200) {arr.splice(0, arr.length - 1200);}
    };
    const perfStats = (kind: 'draw' | 'raf'): unknown => {
      const cutoff = performance.now() - 5000;
      const arr = (kind === 'draw' ? perfRef.current.draw : perfRef.current.raf)
        .filter((e) => e.t >= cutoff);
      const ms = arr.map((e) => e.ms);
      const pct = (q: number): number => {
        if (ms.length === 0) {return 0;}
        const s = [...ms].sort((a, b) => a - b);
        return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
      };
      const heavy = arr.filter((e) => e.ms > 16.7);
      return {
        n: arr.length,
        p50: +pct(0.5).toFixed(2),
        p95: +pct(0.95).toFixed(2),
        max: +(ms.length > 0 ? Math.max(...ms) : 0).toFixed(2),
        heavy: heavy.length,
        heavyList: heavy.slice(-10).map((e) => ({ t: Math.round(e.t), ms: +e.ms.toFixed(2) })),
      };
    };

    const schedule = (): void => {
      if (rafPending || !alive) {return;}
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (!alive) {return;}
        place();
        draw();
      });
    };

    place();
    draw();
    const iv = window.setInterval(schedule, 250);
    window.addEventListener('resize', schedule);
    const onStore = (): void => {
      // Публикация транспорта: ловим стенное время для экстраполяции клока.
      const s = useAudioStore.getState();
      pubRef.current = { wall: performance.now(), t: s.currentTime };
      startLoopIfNeeded();
      schedule();
    };
    const unsubAudio = useAudioStore.subscribe(onStore);

    // Атомный зонд: сырые кадры прекома по диапазону — `__linev2dump(20, 26)` в консоли.
    // Возвращает t (сек), c (центы), conf — по цифрам видно, живёт ли вибрато в данных.
    const wRaw = window as unknown as Record<string, unknown>;
    wRaw.__linev2dump = (t0: number, t1: number): unknown => {
      const a8 = getA8RawSource();
      if (a8.status !== 'ready') {return { status: a8.status, progress: a8.progress };}
      return a8.frames
        .filter((f) => f.tContent / 1000 >= t0 && f.tContent / 1000 <= t1)
        .map((f) => ({ t: +(f.tContent / 1000).toFixed(3), c: f.f0Cents, conf: +f.conf.toFixed(2) }));
    };
    wRaw.__linev2md = (): unknown => ({
      probes: [...mdCache.entries()].map(([url, e]) => ({ url, status: e.status, notes: e.notes.length })),
    });
    // Зонд производительности (GO 702, круг 3): p50/p95/max за скользящие 5 с.
    wRaw.__linev2perf = (): unknown => ({
      draw: perfStats('draw'),
      raf: perfStats('raf'),
      note: 'heavy = кадры с drawMs > 16.7 мс за последние 5 с',
    });

    return () => {
      alive = false;
      if (loopRaf !== 0) {cancelAnimationFrame(loopRaf);}
      loopActive = false;
      window.clearInterval(iv);
      window.removeEventListener('resize', schedule);
      unsubAudio();
      delete wRaw.__linev2dump;
      delete wRaw.__linev2md;
      if (lastTarget) {(lastTarget as HTMLElement).style.visibility = '';}
    };
  }, []);

  return (
    <div
      ref={hostRef}
      style={{
        position: 'fixed',
        pointerEvents: 'none',
        // Рельс живёт на 999994 (RehearsalRail.module.css:19), ручки колонок — 999997:
        // слой обязан быть НАД полотном, но под ручками, иначе невидим под канвасом.
        zIndex: 999996,
        visibility: 'hidden',
      }}
    >
      <canvas ref={cvRef} aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }} />
      {mdSolo && (
        <div style={{ position: 'absolute', right: 8, top: 24, display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={toggleNotes}
            style={{
              font: '11px system-ui, sans-serif',
              padding: '3px 12px',
              borderRadius: 12,
              cursor: 'pointer',
              background: notesOn ? 'rgba(227,162,74,0.18)' : 'rgba(20,20,26,0.8)',
              border: `1px solid ${notesOn ? 'rgba(227,162,74,0.8)' : 'rgba(255,255,255,0.18)'}`,
              color: notesOn ? '#ffd9a0' : 'rgba(255,255,255,0.45)',
            }}
          >
            Ноты
          </button>
        </div>
      )}
    </div>
  );
}
