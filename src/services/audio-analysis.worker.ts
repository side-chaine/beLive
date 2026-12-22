/**
 * Web Worker: локальный WASM-анализ (C1.2 ADD11).
 *
 * Принимает Float32Array (transfer, без копии) → @libraz/libsonare WASM → AnalysisResult.
 * Decode остаётся на main thread (async decodeAudioData). Тот же бинарь, без новых зависимостей.
 * Сообщения: { id, samples, sampleRate, scope } → { id, ok, result?, error? }.
 */

import { buildAnalysisResult } from './audio-analysis.pure';
import type { AnalysisResult, RawLibsonareResult } from './audio-analysis.pure';
import type { AnalysisScope } from '../types/track-meta.types';

interface AnalysisRequest {
  id: number;
  samples: Float32Array;
  sampleRate: number;
  scope: AnalysisScope;
}

interface AnalysisResponse {
  id: number;
  ok: boolean;
  result?: AnalysisResult | null;
  error?: string;
}

type LibsonareModule = {
  init: (opts?: { locateFile?: () => string }) => Promise<unknown>;
  analyze: (samples: Float32Array, sampleRate: number) => unknown;
};

type WorkerScope = {
  onmessage: ((e: MessageEvent<AnalysisRequest>) => void) | null;
  postMessage: (message: AnalysisResponse) => void;
};

const workerScope = self as unknown as WorkerScope;

let _libsonare: LibsonareModule | null = null;

async function ensureLibsonare(): Promise<LibsonareModule> {
  if (_libsonare) {return _libsonare;}
  const libsonare = await import('@libraz/libsonare');
  try {
    await libsonare.init();
  } catch (_) {
    // Strategy 2: Vite ?url import (как в main-thread сервисе)
    const wasmModule = await import('@libraz/libsonare/wasm?url');
    await libsonare.init({ locateFile: () => wasmModule.default });
  }
  _libsonare = libsonare as unknown as LibsonareModule;
  return _libsonare;
}

workerScope.onmessage = async (e: MessageEvent<AnalysisRequest>) => {
  const msg = e.data;
  if (!msg || typeof msg.id !== 'number') {return;}
  try {
    const libsonare = await ensureLibsonare();
    const raw = libsonare.analyze(msg.samples, msg.sampleRate) as RawLibsonareResult | null;
    const result = buildAnalysisResult(raw, msg.samples, msg.scope);
    workerScope.postMessage({ id: msg.id, ok: true, result });
  } catch (err) {
    workerScope.postMessage({ id: msg.id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
