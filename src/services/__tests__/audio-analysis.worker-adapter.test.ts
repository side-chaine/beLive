import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const idb = vi.hoisted(() => ({
  getTrack: vi.fn(),
  updateTrackField: vi.fn(),
}));

vi.mock('../idb.service', () => ({
  getTrack: idb.getTrack,
  updateTrackField: idb.updateTrackField,
}));

vi.mock('@libraz/libsonare', () => ({
  init: vi.fn().mockResolvedValue(undefined),
  analyze: vi.fn(() => ({ bpm: 128, key: { name: 'E minor' } })),
}));

import { ANALYSIS_SR, AUTO_ANALYSIS_MAX_SECONDS, sliceForScope } from '../audio-analysis.pure';

class FakeOfflineAudioContext {
  async decodeAudioData() {
    return { sampleRate: 22050, numberOfChannels: 1, getChannelData: () => new Float32Array(64) };
  }
}

class FakeWorker {
  static last: FakeWorker | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: Event) => void) | null = null;
  posted: Array<Record<string, unknown>> = [];
  transfers: unknown[][] = [];
  constructor() { FakeWorker.last = this; }
  postMessage(msg: Record<string, unknown>, transfer?: unknown[]) {
    this.posted.push(msg);
    this.transfers.push(transfer || []);
    const id = msg.id as number;
    const scope = msg.scope as string;
    setTimeout(() => {
      this.onmessage?.({ data: { id, ok: true, result: {
        bpm: 128, key: 'E minor', camelot: '9A', energy: 0.5, danceability: null, mood: 'melancholic',
        analysedAt: new Date().toISOString(), analysisEngine: '@libraz/libsonare@1.1.0', analysisScope: scope,
      } } } as MessageEvent);
    }, 0);
  }
  terminate() {}
}

async function loadService(): Promise<typeof import('../audio-analysis.service')> {
  vi.resetModules();
  return await import('../audio-analysis.service');
}

const track = () => ({
  id: 7,
  title: 'Artist - Song',
  instrumentalData: new ArrayBuffer(8),
  instrumentalType: 'audio/mpeg',
  trackMeta: null,
});

describe('C1.2 ADD11 · audio-analysis · worker-адаптер + fallback', () => {
  beforeEach(() => {
    vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
    idb.getTrack.mockReset();
    idb.updateTrackField.mockReset().mockResolvedValue(undefined);
    FakeWorker.last = null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sliceForScope: first90s → первые 90 c, full → весь трек', () => {
    const big = new Float32Array(ANALYSIS_SR * (AUTO_ANALYSIS_MAX_SECONDS + 30));
    expect(sliceForScope(big, 'first90s').length).toBe(ANALYSIS_SR * AUTO_ANALYSIS_MAX_SECONDS);
    expect(sliceForScope(big, 'full').length).toBe(big.length);
    const small = new Float32Array(1024);
    expect(sliceForScope(small, 'first90s').length).toBe(1024);
  });

  it('worker-адаптер: samples уходят transfer в воркер, результат → persist (analysisScope first90s + факты)', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const svc = await loadService();
    expect(svc.isAnalysisWorkerSupported()).toBe(true);
    idb.getTrack.mockResolvedValue(track());

    const res = await svc.analyzeAndPersist(7, { scope: 'first90s' });
    expect(res).not.toBeNull();
    expect(FakeWorker.last).toBeTruthy();
    expect(FakeWorker.last!.posted).toHaveLength(1);
    const msg = FakeWorker.last!.posted[0];
    expect(msg.scope).toBe('first90s');
    expect(msg.samples instanceof Float32Array).toBe(true);
    expect(FakeWorker.last!.transfers[0]).toHaveLength(1);

    const [, patch] = idb.updateTrackField.mock.calls[0] as [number, { trackMeta: Record<string, any> }];
    const meta = patch.trackMeta;
    expect(meta.bpm).toBe(128);
    expect(meta.key).toBe('E minor');
    expect(meta.camelot).toBe('9A');
    expect(meta.analysisScope).toBe('first90s');
    expect(meta.facts.bpm[0]).toMatchObject({ value: 128, source: 'audio', status: 'reported', scope: 'first90s' });
  });

  it('fallback без Worker: main-thread путь (WASM mocked) — результат, analysisScope full', async () => {
    vi.stubGlobal('Worker', undefined);
    const svc = await loadService();
    expect(svc.isAnalysisWorkerSupported()).toBe(false);
    idb.getTrack.mockResolvedValue(track());

    const res = await svc.analyzeAndPersist(7);
    expect(res).not.toBeNull();
    expect(res!.bpm).toBe(128);
    expect(res!.analysisScope).toBe('full');
    const [, patch] = idb.updateTrackField.mock.calls[0] as [number, { trackMeta: Record<string, any> }];
    expect(patch.trackMeta.analysisScope).toBe('full');
    expect(patch.trackMeta.analysisEngine).toBe('@libraz/libsonare@1.1.0');
  });

  it('ошибка воркера (ok:false) → null, ничего не пишется', async () => {
    class FailingWorker extends FakeWorker {
      postMessage(msg: Record<string, unknown>, transfer?: unknown[]) {
        this.posted.push(msg);
        this.transfers.push(transfer || []);
        const id = msg.id as number;
        setTimeout(() => {
          this.onmessage?.({ data: { id, ok: false, error: 'wasm boom' } } as MessageEvent);
        }, 0);
      }
    }
    vi.stubGlobal('Worker', FailingWorker);
    const svc = await loadService();
    idb.getTrack.mockResolvedValue(track());

    const res = await svc.analyzeAndPersist(7, { scope: 'first90s' });
    expect(res).toBeNull();
    expect(idb.updateTrackField).not.toHaveBeenCalled();
  });

  it('worker.onerror → воркер помечен сломанным (isAnalysisWorkerSupported → false)', async () => {
    class CrashingWorker extends FakeWorker {
      postMessage(msg: Record<string, unknown>, transfer?: unknown[]) {
        this.posted.push(msg);
        this.transfers.push(transfer || []);
        setTimeout(() => { this.onerror?.({} as Event); }, 0);
      }
    }
    vi.stubGlobal('Worker', CrashingWorker);
    const svc = await loadService();
    idb.getTrack.mockResolvedValue(track());

    const res = await svc.analyzeAndPersist(7, { scope: 'first90s' });
    expect(res).toBeNull();
    expect(svc.isAnalysisWorkerSupported()).toBe(false);
  });
});
