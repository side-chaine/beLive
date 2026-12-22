/**
 * Audio Analysis Service — WASM-based audio analysis via @libraz/libsonare
 * Layer 2: Client-side analysis of real audio data
 *
 * - Works offline / works for any track / $0 cost
 * - Reads audio from IDB ArrayBuffer (not blob URLs) — safe against revocation
 * - C1.2 ADD11: WASM-анализ вынесен в Web Worker (audio-analysis.worker.ts) — UI не замирает;
 *   decode (async decodeAudioData) остаётся на main; в jsdom/старом браузере — fallback на main thread.
 */

import type { TrackMeta, TrackMetaFacts, MusicalFact, AnalysisScope } from '../types/track-meta.types';
import { getTrack, updateTrackField } from './idb.service';
import { ANALYSIS_SR, sliceForScope, buildAnalysisResult } from './audio-analysis.pure';
import type { AnalysisResult } from './audio-analysis.pure';

export { keyToCamelot } from './audio-analysis.pure';
export type { AnalysisResult } from './audio-analysis.pure';

// ─── WASM Lifecycle (main-thread fallback) ─────────────

let _initPromise: Promise<void> | null = null;
let _analyzeFn: ((samples: Float32Array, sampleRate: number) => any) | null = null;

async function ensureInit(): Promise<void> {
  if (_initPromise) {return _initPromise;}

  _initPromise = (async () => {
    try {
      const libsonare = await import('@libraz/libsonare');

      // Strategy 1: Let libsonare find its own WASM
      try {
        await libsonare.init();
        _analyzeFn = libsonare.analyze;

        if (import.meta.env.DEV) {console.log('[AudioAnalysis] WASM initialized (auto-detect)');}
        return;
      } catch (_) {
        // auto-detect failed, try explicit path
      }

      // Strategy 2: Vite ?url import (package exports: "./wasm" → "./dist/sonare.wasm")
      try {
        const wasmModule = await import('@libraz/libsonare/wasm?url');
        await libsonare.init({ locateFile: () => wasmModule.default });
        _analyzeFn = libsonare.analyze;

        if (import.meta.env.DEV) {console.log('[AudioAnalysis] WASM initialized (explicit wasm path)');}
        return;
      } catch (e2) {
        _initPromise = null;
        _analyzeFn = null;

        console.error('[AudioAnalysis] WASM init failed (both strategies):', e2);
        throw e2;
      }
    } catch (e) {
      _initPromise = null;
      _analyzeFn = null;

      throw e;
    }
  })();

  return _initPromise;
}

// ─── Web Worker adapter (C1.2 ADD11) ───────────────────

interface AnalysisWorkerRequest {
  id: number;
  samples: Float32Array;
  sampleRate: number;
  scope: AnalysisScope;
}

interface AnalysisWorkerResponse {
  id: number;
  ok: boolean;
  result?: AnalysisResult | null;
  error?: string;
}

let _worker: Worker | null = null;
let _workerBroken = false;
let _workerJobId = 0;
const _workerPending = new Map<number, {
  resolve: (r: AnalysisResult | null) => void;
  reject: (e: Error) => void;
}>();

/** Доступен ли Web Worker (в jsdom/старом браузере — нет: анализ идёт на main, авто-очередь выключена). */
export function isAnalysisWorkerSupported(): boolean {
  return typeof Worker !== 'undefined' && !_workerBroken;
}

function failAllWorkerJobs(reason: string): void {
  _workerPending.forEach(({ reject }) => { reject(new Error(reason)); });
  _workerPending.clear();
}

function getAnalysisWorker(): Worker | null {
  if (_workerBroken || typeof Worker === 'undefined') {return null;}
  if (_worker) {return _worker;}
  try {
    const worker = new Worker(
      new URL('./audio-analysis.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.onmessage = (e: MessageEvent<AnalysisWorkerResponse>) => {
      const data = e.data;
      const job = data ? _workerPending.get(data.id) : undefined;
      if (!data || !job) {return;}
      _workerPending.delete(data.id);
      if (data.ok) {job.resolve(data.result ?? null);}
      else {job.reject(new Error(data.error || 'audio-analysis worker failed'));}
    };
    worker.onerror = () => {
      _workerBroken = true;
      try {worker.terminate();} catch { /* noop */ }
      _worker = null;
      failAllWorkerJobs('audio-analysis worker error');
    };
    _worker = worker;
    return worker;
  } catch {
    _workerBroken = true;
    return null;
  }
}

function analyzeInWorker(
  samples: Float32Array,
  sampleRate: number,
  scope: AnalysisScope,
): Promise<AnalysisResult | null> | null {
  const worker = getAnalysisWorker();
  if (!worker) {return null;}
  return new Promise<AnalysisResult | null>((resolve, reject) => {
    const id = ++_workerJobId;
    _workerPending.set(id, { resolve, reject });
    const request: AnalysisWorkerRequest = { id, samples, sampleRate, scope };
    // transfer: Float32Array уходит в воркер без копии (буфер на main детачится)
    const transfer: Transferable[] = [samples.buffer as ArrayBuffer];
    worker.postMessage(request, transfer);
  });
}

// ─── Audio Decode (ArrayBuffer → Float32Array) ─────────

async function decodeAudioFromArrayBuffer(
  arrayBuffer: ArrayBuffer,
): Promise<{ samples: Float32Array; sampleRate: number }> {
  // Copy buffer — decodeAudioData may detach it in some browsers
  const bufferCopy = arrayBuffer.slice(0);

  if (typeof OfflineAudioContext === 'undefined') {
    throw new Error('OfflineAudioContext not available');
  }

  // Decode directly at target sample rate — free downsample via Web Audio API
  const ctx = new OfflineAudioContext(1, 1, ANALYSIS_SR);
  const audioBuffer = await ctx.decodeAudioData(bufferCopy);
  const sampleRate = audioBuffer.sampleRate;

  // Mono downmix if stereo
  if (audioBuffer.numberOfChannels === 1) {
    return { samples: audioBuffer.getChannelData(0), sampleRate };
  }

  const left = audioBuffer.getChannelData(0);
  const right = audioBuffer.getChannelData(1);
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) {
    mono[i] = (left[i] + right[i]) / 2;
  }

  if (import.meta.env.DEV) {console.log(`[AudioAnalysis] Decoded at ${sampleRate}Hz, ${mono.length} samples`);}
  return { samples: mono, sampleRate };
}

// ─── Provenance (C1.2 ADD9) ────────────────────────────

/**
 * Есть ли у трека локальный аудио-анализ: engine libsonare или факт source:'audio'.
 * Только по нему пропускаем повторный анализ — GetSongBPM bpm НЕ блокирует локальный WASM.
 */
export function hasAudioAnalysis(meta: TrackMeta | null | undefined): boolean {
  if (!meta) {return false;}
  if (typeof meta.analysisEngine === 'string' && meta.analysisEngine.startsWith('@libraz/libsonare')) {return true;}
  const f = meta.facts;
  if (!f) {return false;}
  return Boolean(
    f.bpm?.some((x) => x.source === 'audio') ||
    f.key?.some((x) => x.source === 'audio') ||
    f.camelot?.some((x) => x.source === 'audio') ||
    f.energy?.some((x) => x.source === 'audio'),
  );
}

// ─── Core Analysis ─────────────────────────────────────

export interface AnalyzeOptions {
  /** 'first90s' — авто-анализ (срез 90 c), 'full' — весь трек (ручной «Analyze Audio»). По умолчанию 'full'. */
  scope?: AnalysisScope;
}

export async function analyzeTrack(
  audioData: ArrayBuffer,
  options: AnalyzeOptions = {},
): Promise<AnalysisResult | null> {
  try {
    const scope: AnalysisScope = options.scope ?? 'full';
    const { samples, sampleRate } = await decodeAudioFromArrayBuffer(audioData);
    const useSamples = sliceForScope(samples, scope);

    // C1.2 ADD11: WASM-анализ в Web Worker (UI не замирает на 7–24 c).
    const pending = analyzeInWorker(useSamples, sampleRate, scope);
    if (pending) {
      try {
        return await pending;
      } catch (e) {
        console.warn('[AudioAnalysis] worker analyze failed:', e);
        return null;
      }
    }

    // Fallback (jsdom / старый браузер): старый путь на main thread.
    await ensureInit();
    if (!_analyzeFn) {
      console.error('[AudioAnalysis] analyze function not available');
      return null;
    }
    const t0 = performance.now();
    const raw = _analyzeFn(useSamples, sampleRate);
    const elapsed = performance.now() - t0;
    if (import.meta.env.DEV) {console.log(`[AudioAnalysis] analyze() took ${elapsed.toFixed(0)}ms (main fallback)`);}
    const result = buildAnalysisResult(raw, useSamples, scope);
    if (!result) {
      console.warn('[AudioAnalysis] analyze() returned null/undefined');
      return null;
    }
    return result;
  } catch (e) {
    console.error('[AudioAnalysis] analyzeTrack failed:', e);
    return null;
  }
}

// ─── Analyze + Persist to IDB ──────────────────────────

export interface AnalyzePersistOptions {
  /** 'first90s' — авто-очередь, 'full' — ручной «Analyze Audio» в DNA (по умолчанию). */
  scope?: AnalysisScope;
}

export async function analyzeAndPersist(
  trackId: number,
  options: AnalyzePersistOptions = {},
): Promise<AnalysisResult | null> {
  try {
    // 1. Read track from IDB
    const track = await getTrack(trackId);
    if (!track?.instrumentalData) {
      console.warn('[AudioAnalysis] No instrumental data for track', trackId);
      return null;
    }

    // 2. Skip only if the audio fact already exists (C1.2 ADD9: GetSongBPM bpm не блокирует локальный анализ)
    if (hasAudioAnalysis(track.trackMeta)) {
      if (import.meta.env.DEV) {console.log('[AudioAnalysis] Track', trackId, 'already has audio analysis — skip');}
      return null;
    }

    // 3. Analyze (ADD11: scope; авто — первые 90 c, ручной — full)
    const result = await analyzeTrack(track.instrumentalData, { scope: options.scope ?? 'full' });
    if (!result) {return null;}

    // 4. Merge with existing meta and persist
    const existingMeta: TrackMeta = track.trackMeta || {
      genre: null, label: null, releaseDate: null, isrc: null, mbid: null,
      tags: null, listeners: null, playcount: null, similarTracks: null,
      bpm: null, key: null, camelot: null, energy: null,
      danceability: null, mood: null, analysedAt: null, analysisEngine: null,
    };

    // C1.2 ADD9: provenance — аудио-факт первым (primary), чужие утверждения (getsong/user) сохраняются.
    const observedAt = Date.now();
    const prevFacts: TrackMetaFacts = existingMeta.facts ?? {};
    const audioFact = <T,>(value: T): MusicalFact<T> => ({
      value,
      source: 'audio',
      status: 'reported',
      observedAt,
      analyzerVersion: result.analysisEngine,
      scope: result.analysisScope,
    });
    const withoutOldAudio = <T,>(list: MusicalFact<T>[] | undefined): MusicalFact<T>[] =>
      (list ?? []).filter((f) => f.source !== 'audio');
    const facts: TrackMetaFacts = {
      ...prevFacts,
      bpm: [audioFact(result.bpm), ...withoutOldAudio(prevFacts.bpm)],
      ...(result.key !== null ? { key: [audioFact(result.key), ...withoutOldAudio(prevFacts.key)] } : {}),
      ...(result.camelot !== null ? { camelot: [audioFact(result.camelot), ...withoutOldAudio(prevFacts.camelot)] } : {}),
      ...(result.energy !== null ? { energy: [audioFact(result.energy), ...withoutOldAudio(prevFacts.energy)] } : {}),
    };

    const mergedMeta: TrackMeta = {
      ...existingMeta,
      bpm: result.bpm,
      key: result.key,
      camelot: result.camelot,
      energy: result.energy,
      danceability: result.danceability,
      mood: result.mood,
      analysedAt: result.analysedAt,
      analysisEngine: result.analysisEngine,
      analysisScope: result.analysisScope,
      facts,
    };

    await updateTrackField(trackId, { trackMeta: mergedMeta });

    // C1.2 ADD9: реактивность — каталог/круг/карта перечитывают метаданные (tracks-changed).
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'audio-analysis', trackId } }));
    }

    if (import.meta.env.DEV) {console.log('[AudioAnalysis] Persisted for track', trackId,
      { bpm: result.bpm, key: result.key, camelot: result.camelot, energy: result.energy, scope: result.analysisScope });}

    return result;
  } catch (e) {
    console.error('[AudioAnalysis] analyzeAndPersist failed:', e);
    return null;
  }
}
