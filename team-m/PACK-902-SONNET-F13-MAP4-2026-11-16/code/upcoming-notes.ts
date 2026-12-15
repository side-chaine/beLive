/**
 * 702 · Ф1.3 · предстоящие ноты из вокального стема (16.11).
 * 902 · правка 16.11 13:xx — разбор больше не блокирует главный поток.
 *
 * Идея: у приложения есть blob-URL эталонного вокального стема. Если
 * проанализировать его ЗАРАНЕЕ (offline), мы знаем ноты раньше, чем их споёт
 * певец ⇒ piano-roll показывает их СПРАВА от маркера, и певец готовится,
 * а не видит только факт пения.
 *
 * Чистый модуль: decode + frame-wise CMND/YIN + midi + слияние в сегменты.
 * Никакого DOM, никаких правок FROZEN. Только под ?s702=1.
 *
 * Что изменено 902 по слову Босса 16.11:
 *  - `analyzePcmChunked` режет работу на куски ~2 с звука с уступанием
 *    событийному циклу: было 6.3 с блокировки вкладки на 3-минутный трек,
 *    стало ~70 мс на кусок и живой UI;
 *  - кэш по URL (повторный трек не разбирается заново);
 *  - `getVocalsUrl` знает больше одного источника контракта;
 *  - OfflineAudioContext больше не создаётся длиной «в байтах».
 */

import { computeCmnd, parabolicTau, rms } from './pitch/yin-core';

export interface VocalNote {
  /** секунды от начала стема */
  startSec: number;
  endSec: number;
  midi: number;
  note: string;
  depth: number;
  /**
   * 0 — периодичность сильная, 1 — слабая (дефицит периодичности).
   * Слово Босса 16.11: «расщеп» — сленг для расщепления/дисторшна, в коде и UI так нельзя.
   * Каноническое имя — `aperiodicity` (см. Карта №4 Соннета §4.4).
   */
  aperiodicity?: number;
  /** @deprecated используй `aperiodicity` (оставлено для старых данных и note-score). */
  split?: number;
  /** второй провал / первый: 1.0 = два равных кандидата. */
  amb?: number;
}

export interface AnalyzeOptions {
  sampleRate?: number;
  /** Допуск к самому глубокому провалу (как tolerance окна). */
  tolerance?: number;
  frameSize?: number;
  hopSize?: number;
  minRms?: number;
  maxDepth?: number;
  /** Сколько секунд звука обрабатывать за один кусок (по умолчанию 2). */
  chunkSec?: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiToName(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Чистое преобразование списка кадров → сегменты нот (без аудио). */
export function framesToNotes(
  frames: Array<{ timeSec: number; midi: number | null; depth: number; amb?: number }>,
  minLenSec = 0.12,
): VocalNote[] {
  type Acc = { note: VocalNote; depthSum: number; n: number; ambMax: number };
  const acc: Acc[] = [];
  let cur: Acc | null = null;
  for (const f of frames) {
    if (f.midi === null) {cur = null; continue;}
    if (cur && cur.note.midi === f.midi) {
      cur.note.endSec = f.timeSec;
      cur.depthSum += f.depth;
      cur.n++;
      cur.ambMax = Math.max(cur.ambMax, f.amb ?? 0);
    } else {
      const note: VocalNote = {
        startSec: f.timeSec,
        endSec: f.timeSec,
        midi: f.midi,
        note: midiToName(f.midi),
        depth: f.depth,
      };
      cur = { note, depthSum: f.depth, n: 1, ambMax: f.amb ?? 0 };
      acc.push(cur);
    }
  }
  const out: VocalNote[] = [];
  for (const a of acc) {
    if (a.note.endSec - a.note.startSec < minLenSec) {continue;}
    const depth = a.depthSum / a.n;
    const amb = a.ambMax;
    a.note.depth = depth;
    a.note.amb = amb;
    // 902: расщеп считаем по ГЛУБИНЕ провала (это то же, что сравнивает окно
    // с θ_win): до 0.15 — чистая нота, к 0.8 — «ноту определить нельзя».
    // «amb» (второй провал / первый) на живом голосе почти всегда ≥1, поэтому
    // как индикатор не годится — оставлен только как исследовательское поле.
    const depthScore = Math.min(1, Math.max(0, (depth - 0.15) / 0.65));
    a.note.aperiodicity = +depthScore.toFixed(3);
    a.note.split = a.note.aperiodicity; // deprecated-алиас, убрать после перехода note-score
    out.push(a.note);
  }
  return out;
}

/**
 * Найти fundamental кадра по CMND (D-17-B канон песка).
 *
 * 902: берём ПЕРВЫЙ локальный минимум ниже порога (правило YIN), а не самый
 * глубокий по всему диапазону. Иначе чистый тон даёт провалы на каждом кратном
 * периоде, и самый глубокий оказывается на октаву-две НИЖЕ голоса — предстоящие
 * ноты показывались бы не в той октаве.
 */
export function detectFrameMidi(
  frame: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): { midi: number | null; depth: number; amb: number } {
  const minRms = opts.minRms ?? 0.012;
  // 902: порог согласован с окном (θ_win), а не отдельные «0.2».
  // При 0.2 рычащие участки (Бридж: медиана depth 0.44–0.53) давали НОЛЬ нот,
  // хотя живое окно при θ=1.3 те же кадры показывало — отсюда «предстоящих нет,
  // а настоящие отрабатываются».
  const maxDepth = opts.maxDepth ?? 0.8;
  if (rms(frame) < minRms) {return { midi: null, depth: 1, amb: 0 };}

  // Голос C2–C6: 65..1050 Гц ⇒ tau от sr/1050 до sr/65
  const tauMax = Math.min(Math.floor(sampleRate / 65), frame.length - 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050));
  const { cmnd } = computeCmnd(frame, tauMax, tauMin);

  // Выбор периода = как в окне песка (`pickWindowV2`): берём ПЕРВЫЙ локальный
  // минимум, который не глупее самого глубокого более чем на `tolerance`.
  // - «самый глубокий» без допуска на рыке уезжает на субгармонику (октава вниз);
  // - «первый ниже порога» при высоком пороге (0.8) цепляет мелкие дипы на
  //   высоких частотах (нота уезжает вверх) — отсюда допуск к минимуму.
  let depthMin = Infinity;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < depthMin) {depthMin = cmnd[t];}
  }
  const tolerance = opts.tolerance ?? 0.10;
  let picked: { tau: number; depth: number } | null = null;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {
      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}
    }
  }
  // исследовательское: второй по глубине локальный минимум, отстоящий от пика
  let secondDepth = 1;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && picked && Math.abs(t - picked.tau) > 3) {
      if (cmnd[t] < secondDepth) {secondDepth = cmnd[t];}
    }
  }
  const bestDepth = picked ? picked.depth : depthMin;
  const amb = bestDepth > 1e-4 ? Math.min(9, secondDepth / bestDepth) : 0;
  if (!picked) {return { midi: null, depth: Number.isFinite(depthMin) ? depthMin : 1, amb };}

  const f0 = sampleRate / parabolicTau(cmnd, picked.tau);
  if (!Number.isFinite(f0) || f0 < 60 || f0 > 1200) {return { midi: null, depth: picked.depth, amb };}
  return { midi: Math.round(69 + 12 * Math.log2(f0 / 440)), depth: picked.depth, amb };
}

type Frame = { timeSec: number; midi: number | null; depth: number; amb: number };

/**
 * 902: стабилизация кадров перед склейкой в ноты.
 * На рыке (Бридж «From the Inside») оценка высоты прыгает каждый кадр, и без
 * этого шага одна нота рвётся на десятки обрывков, которые съедает minLenSec.
 *  - медиана по 5 кадрам убирает одиночные выбросы;
 *  - дыры до 2 кадров закрываются: короткий провал не рвёт ноту пополам.
 */
export function stabilizeFrames<T extends { timeSec: number; midi: number | null; depth: number; amb: number }>(
  frames: T[],
): T[] {
  const out = frames.map(f => ({ ...f }));
  // 1) медиана midi по окну ±2 (только голосовые кадры)
  const mids = out.map(f => f.midi);
  for (let i = 0; i < out.length; i++) {
    const win: number[] = [];
    for (let k = i - 2; k <= i + 2; k++) {
      const m = mids[k];
      if (m !== null && m !== undefined) {win.push(m);}
    }
    if (win.length >= 3) {
      win.sort((a, b) => a - b);
      out[i].midi = win[Math.floor(win.length / 2)];
    }
  }
  // 2) закрыть дыры ≤ 2 кадров, если по краям одна и та же нота
  for (let i = 0; i < out.length; i++) {
    if (out[i].midi !== null) {continue;}
    let j = i + 1;
    while (j < out.length && out[j].midi === null) {j++;}
    const gap = j - i;
    const before = i > 0 ? out[i - 1].midi : null;
    const after = j < out.length ? out[j].midi : null;
    if (gap <= 2 && before !== null && before === after) {
      for (let k = i; k < j; k++) {out[k].midi = before;}
    }
    i = j;
  }
  return out;
}

/** Кадр за кадром — общий код для синхронного и кусочного разбора. */
function* frameStream(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): Generator<Frame> {
  const frameSize = opts.frameSize ?? 2048;
  const hopSize = opts.hopSize ?? 1024;
  for (let off = 0; off + frameSize <= pcm.length; off += hopSize) {
    const frame = pcm.subarray(off, off + frameSize);
    const { midi, depth, amb } = detectFrameMidi(frame, sampleRate, opts);
    yield { timeSec: off / sampleRate, midi, depth, amb };
  }
}

/** Синхронный разбор — для тестов и для коротких фрагментов. */
export function analyzePcm(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): VocalNote[] {
  return framesToNotes(stabilizeFrames([...frameStream(pcm, sampleRate, opts)]));
}

/**
 * Кусочный разбор: одинаковый результат с analyzePcm, но между кусками
 * отдаём управление браузеру (setTimeout 0) — вкладка остаётся живой.
 * `signal` отменяет работу (уход с экрана, смена трека).
 */
export async function analyzePcmChunked(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const hopSize = opts.hopSize ?? 1024;
  const chunkSec = opts.chunkSec ?? 2; // синхронный разбор: крупные куски
  // 902 · Ф1-j: минимум 8 кадров на кусок (было 32 ⇒ 26–33 мс блокировки на кусок)
  const chunkFrames = Math.max(8, Math.round((chunkSec * sampleRate) / hopSize));
  const frames: Frame[] = [];
  let inChunk = 0;

  for (const f of frameStream(pcm, sampleRate, opts)) {
    if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
    frames.push(f);
    if (++inChunk >= chunkFrames) {
      inChunk = 0;
      const done = frames[frames.length - 1].timeSec;
      const total = pcm.length / sampleRate;
      onProgress?.(total > 0 ? Math.min(99, (done / total) * 100) : 0);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }
  if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
  onProgress?.(100);
  return framesToNotes(stabilizeFrames(frames));
}


/**
 * Разбор ОДНОГО окна стема (абсолютные секунды трека).
 * Запас по краям (`padSec`) не даёт длинной ноте разорваться на границе окна;
 * возвращаются только ноты, пересекающиеся с запрошенным диапазоном.
 */
export async function analyzeAudioRange(
  pcm: Float32Array,
  sampleRate: number,
  fromSec: number,
  toSec: number,
  opts: AnalyzeOptions = {},
  padSec = 0.35,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const a = Math.max(0, Math.floor((fromSec - padSec) * sampleRate));
  const b = Math.min(pcm.length, Math.ceil((toSec + padSec) * sampleRate));
  if (b - a < 4096) {return [];}
  const slice = pcm.subarray(a, b);
  // 902 · Ф1-j: замер 16.11 — окно 8 с = ~400 мс CPU; при куске 1 с это блокировки
  // главного потока по 33–47 мс (бюджет кадра 16 мс). Кусок 0.25 с ≈ 20 мс.
  const part = await analyzePcmChunked(slice, sampleRate, { ...opts, chunkSec: opts.chunkSec ?? 0.25 }, undefined, signal);
  const shift = a / sampleRate;
  return part
    .map(n => ({ ...n, startSec: n.startSec + shift, endSec: n.endSec + shift }))
    .filter(n => n.endSec >= fromSec && n.startSec <= toSec);
}

/** Декодированный стем держим в памяти: окна режутся из него, без повторного decode. */
const pcmCache = new Map<string, { pcm: Float32Array; sampleRate: number }>();

export function clearDecodedCache(url?: string): void {
  if (url) {pcmCache.delete(url);} else {pcmCache.clear();}
}

export async function decodeVocals(url: string, opts: AnalyzeOptions = {}): Promise<{ pcm: Float32Array; sampleRate: number } | null> {
  const cached = pcmCache.get(url);
  if (cached) {return cached;}
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!Ctx) {return null;}
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48000);
  const audio = await ctx.decodeAudioData(buf);
  const value = { pcm: audio.getChannelData(0), sampleRate: audio.sampleRate };
  pcmCache.set(url, value);
  return value;
}

/** Кэш разобранных стемов: повторный трек не разбирается заново. */
const vocalsCache = new Map<string, VocalNote[]>();

export function clearVocalsCache(url?: string): void {
  if (url) {vocalsCache.delete(url);} else {vocalsCache.clear();}
}

export function getCachedVocals(url: string): VocalNote[] | undefined {
  return vocalsCache.get(url);
}

/**
 * Браузерная обёртка: fetch blob URL → decode → (кусочно) analyze.
 * Результат кладётся в кэш по URL; отмена — через signal.
 */
export async function analyzeVocalsUrl(
  url: string,
  opts: AnalyzeOptions = {},
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const cached = vocalsCache.get(url);
  if (cached) {onProgress?.(100); return cached;}

  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = window.OfflineAudioContext
    || (window as any).webkitOfflineAudioContext;
  if (!Ctx) {return [];}
  // 902: длина контекста — в КАДРАХ и минимальная; decodeAudioData сам знает
  // длину файла. Раньше сюда передавался buf.byteLength (байты) — мусор.
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48000) as OfflineAudioContext;
  const audio = await ctx.decodeAudioData(buf);
  if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
  const pcm = audio.getChannelData(0);
  const notes = await analyzePcmChunked(pcm, audio.sampleRate, opts, onProgress, signal);
  vocalsCache.set(url, notes);
  return notes;
}

/**
 * Контракт blob-URL вокального стема. Основной источник — `trackUrls`
 * (публикует `src/boot/aetherBoot.ts` через `publishTrackUrls`), затем фасад
 * (кэш стемов), затем прямой стем в пайплайне. «Не установлено» — null.
 */
export function getVocalsUrl(): string | null {
  if (typeof window === 'undefined') {return null;}
  const w = window as any;
  const candidates = [
    w.__belive?.trackUrls?.vocalsUrl,
    w.__belive?.hybridEngine?.vocalsUrl,
    w.__belive?.pipeline?.vocalsUrl,
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.length > 0) {return c;}
  }
  return null;
}
