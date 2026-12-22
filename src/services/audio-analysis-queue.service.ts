/**
 * Очередь локального аудио-анализа (C1.2 ADD9 + ADD11).
 *
 * - concurrency = 1, строго последовательно; между треками уступаем UI (setTimeout 0);
 * - ADD11: не стартуем новый трек, пока идёт воспроизведение (useAudioStore.isPlaying) — ждём паузу;
 * - ADD11: без Web Worker авто-очередь выключена (fallback на main — только ручной Analyze в DNA);
 * - ADD11: scanLibraryForAnalysis — debounce 400ms + in-flight guard (tracks-changed после каждого persist);
 * - дубли не ставятся (idempotent enqueue; за сессию трек не ставится повторно);
 * - ошибка одного трека — skip + DEV-лог, очередь продолжает;
 * - только локальный WASM (@libraz/libsonare → IDB), без сети и MVSep;
 * - авто-анализ пишет срез первых 90 c (analysisScope: 'first90s').
 */

import { getAllTrackMetas } from './idb.service';
import { analyzeAndPersist, hasAudioAnalysis, isAnalysisWorkerSupported } from './audio-analysis.service';
import { useAudioStore } from '../stores/audio.store';

type QueueListener = () => void;

/** C1.2 ADD11: авто-анализ — срез первых 90 c (≈3–5 s в воркере). */
const AUTO_ANALYSIS_SCOPE = 'first90s' as const;
/** ADD11: как часто проверяем, закончилось ли воспроизведение (пауза очереди, пока играет трек). */
const PLAYBACK_PAUSE_POLL_MS = 1000;
/** ADD11: debounce скана библиотеки (серия tracks-changed → один скан). */
const SCAN_DEBOUNCE_MS = 400;

const pending: number[] = [];
const queued = new Set<number>();
const done = new Set<number>();
const failed = new Set<number>();
const listeners = new Set<QueueListener>();
let activeId: number | null = null;
let pumping = false;

let scanTimer: ReturnType<typeof setTimeout> | null = null;
let scanWaiters: Array<() => void> = [];
let scanInFlight = false;
let scanAgain = false;

const sleep = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

function emit(): void {
  listeners.forEach((listener) => {
    try { listener(); } catch { /* listener must not break the queue */ }
  });
}

/** Подписка на изменение состояния очереди (для useSyncExternalStore в Track Card). */
export function subscribeAnalysisQueue(listener: QueueListener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Трек в очереди или прямо сейчас анализируется (статус «анализирую…»). */
export function isTrackAnalysisPending(trackId: number): boolean {
  return activeId === trackId || queued.has(trackId);
}

/** C1.2 ADD11: не конкурируем за CPU с воспроизведением — ждём паузу. */
function isPlaybackActive(): boolean {
  try {
    return Boolean(useAudioStore.getState().isPlaying);
  } catch {
    return false;
  }
}

/** Поставить трек в очередь (идемпотентно; повторно в рамках сессии — нет). */
export function enqueueTrackAnalysis(trackId: number): void {
  if (!Number.isFinite(trackId) || trackId <= 0) {return;}
  // ADD11: без Web Worker автоматически пачкой не анализируем (main thread не морозим) — только кнопка в DNA
  if (!isAnalysisWorkerSupported()) {return;}
  if (activeId === trackId || queued.has(trackId) || done.has(trackId) || failed.has(trackId)) {return;}
  pending.push(trackId);
  queued.add(trackId);
  emit();
  void pump();
}

async function runScan(): Promise<void> {
  if (scanInFlight) {scanAgain = true; return;}
  scanInFlight = true;
  try {
    const rows = await getAllTrackMetas();
    for (const row of rows) {
      if (hasAudioAnalysis(row.trackMeta)) {continue;}
      enqueueTrackAnalysis(Number(row.id));
    }
  } catch (e) {
    if (import.meta.env.DEV) {console.warn('[AudioAnalysisQueue] scan failed:', e);}
  } finally {
    scanInFlight = false;
    if (scanAgain) {
      scanAgain = false;
      await runScan();
    }
  }
}

/**
 * Дозаполнить библиотеку: все треки без аудио-факта → в очередь (GSB-bpm не считается).
 * ADD11: debounce 400ms + in-flight guard — tracks-changed после каждого persist не даёт лишних пересканов.
 */
export function scanLibraryForAnalysis(): Promise<void> {
  if (!isAnalysisWorkerSupported()) {return Promise.resolve();}
  return new Promise<void>((resolve) => {
    scanWaiters.push(resolve);
    if (scanTimer) {clearTimeout(scanTimer);}
    scanTimer = setTimeout(() => {
      scanTimer = null;
      const waiters = scanWaiters;
      scanWaiters = [];
      void runScan().finally(() => { waiters.forEach((w) => { w(); }); });
    }, SCAN_DEBOUNCE_MS);
  });
}

async function pump(): Promise<void> {
  if (pumping) {return;}
  pumping = true;
  try {
    while (pending.length > 0) {
      // ADD11: пока играет трек — ждём паузу (проверка раз в 1 s), воркер не конкурирует за CPU с аудио
      while (isPlaybackActive()) {
        await sleep(PLAYBACK_PAUSE_POLL_MS);
      }
      const id = pending.shift() as number;
      queued.delete(id);
      activeId = id;
      emit();
      let ok = false;
      try {
        const result = await analyzeAndPersist(id, { scope: AUTO_ANALYSIS_SCOPE });
        ok = result !== null;
      } catch (e) {
        if (import.meta.env.DEV) {console.warn('[AudioAnalysisQueue] analyze failed for track', id, e);}
      }
      activeId = null;
      if (ok) {done.add(id);} else {failed.add(id);}
      emit();
      await sleep(0);
    }
  } finally {
    pumping = false;
    if (pending.length > 0) {void pump();}
  }
}

/**
 * Триггеры авто-анализа (C1.2 ADD9):
 *  - track-saved (импорт/загрузка/zip/TG/MVSEP) → enqueueTrackAnalysis(trackId);
 *  - tracks-changed (без trackId) → scanLibraryForAnalysis() (дозаполнить недостающее).
 * Возвращает отписку.
 */
export function initAudioAnalysisTriggers(): () => void {
  const onEvent = (e: Event) => {
    const detail = (e as CustomEvent).detail as { trackId?: number | string } | undefined;
    const id = Number(detail?.trackId);
    if (e.type === 'track-saved' && Number.isFinite(id) && id > 0) {
      enqueueTrackAnalysis(id);
      return;
    }
    void scanLibraryForAnalysis();
  };
  document.addEventListener('track-saved', onEvent);
  document.addEventListener('tracks-changed', onEvent);
  return () => {
    document.removeEventListener('track-saved', onEvent);
    document.removeEventListener('tracks-changed', onEvent);
  };
}

/** Только для тестов: сбросить состояние очереди. */
export function resetAnalysisQueueForTests(): void {
  pending.length = 0;
  queued.clear();
  done.clear();
  failed.clear();
  listeners.clear();
  activeId = null;
  pumping = false;
  if (scanTimer) {clearTimeout(scanTimer);}
  scanTimer = null;
  scanWaiters = [];
  scanInFlight = false;
  scanAgain = false;
}
