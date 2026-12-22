import { describe, it, expect, vi, beforeEach } from 'vitest';

const center = vi.hoisted(() => ({
  analyzeAndPersist: vi.fn(),
  rows: [] as Array<{ id: number; title: string; trackMeta?: unknown }>,
  inFlight: 0,
  maxInFlight: 0,
  workerSupported: true,
}));

vi.mock('../idb.service', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>;
  return { ...actual, getAllTrackMetas: async () => center.rows };
});

vi.mock('../audio-analysis.service', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>;
  return {
    ...actual,
    isAnalysisWorkerSupported: () => center.workerSupported,
    analyzeAndPersist: async (id: number) => {
      center.inFlight += 1;
      center.maxInFlight = Math.max(center.maxInFlight, center.inFlight);
      try {
        return await center.analyzeAndPersist(id);
      } finally {
        center.inFlight -= 1;
      }
    },
  };
});

async function loadQueue(): Promise<typeof import('../audio-analysis-queue.service')> {
  vi.resetModules();
  return await import('../audio-analysis-queue.service');
}

const sleep = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

/** Харденинг таймингов: ждём условие (до 2с), а не фиксированный sleep. */
async function waitUntil(cond: () => boolean, timeout = 2000): Promise<void> {
  const started = Date.now();
  while (!cond() && Date.now() - started < timeout) {
    await sleep(5);
  }
}

describe('C1.2 ADD9 · audio-analysis-queue', () => {
  beforeEach(() => {
    center.rows = [];
    center.inFlight = 0;
    center.maxInFlight = 0;
    center.workerSupported = true;
    center.analyzeAndPersist.mockReset();
  });

  it('очередь: строго последовательно (concurrency 1), порядок FIFO', async () => {
    const q = await loadQueue();
    const order: number[] = [];
    center.analyzeAndPersist.mockImplementation(async (id: number) => {
      order.push(id);
      await sleep(5);
      return { bpm: 120 };
    });
    q.enqueueTrackAnalysis(11);
    q.enqueueTrackAnalysis(12);
    q.enqueueTrackAnalysis(13);
    await waitUntil(() => order.length === 3 && center.inFlight === 0
      && !q.isTrackAnalysisPending(11) && !q.isTrackAnalysisPending(12) && !q.isTrackAnalysisPending(13));
    expect(order).toEqual([11, 12, 13]);
    expect(center.maxInFlight).toBe(1);
  });

  it('дубли не ставятся: повторный enqueue того же трека — один запуск', async () => {
    const q = await loadQueue();
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    q.enqueueTrackAnalysis(11);
    q.enqueueTrackAnalysis(11);
    q.enqueueTrackAnalysis(11);
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 1 && !q.isTrackAnalysisPending(11));
    await sleep(20);
    expect(center.analyzeAndPersist).toHaveBeenCalledTimes(1);
  });

  it('ошибка одного трека не ломает очередь: следующий анализируется', async () => {
    const q = await loadQueue();
    center.analyzeAndPersist.mockImplementation(async (id: number) => {
      if (id === 11) {throw new Error('boom');}
      return { bpm: 120 };
    });
    q.enqueueTrackAnalysis(11);
    q.enqueueTrackAnalysis(12);
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 2 && center.inFlight === 0 && !q.isTrackAnalysisPending(12));
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([11, 12]);
  });

  it('null (нет instrumentalData / не вышел анализ) — skip, очередь идёт дальше', async () => {
    const q = await loadQueue();
    center.analyzeAndPersist.mockImplementation(async (id: number) => (id === 11 ? null : { bpm: 120 }));
    q.enqueueTrackAnalysis(11);
    q.enqueueTrackAnalysis(12);
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 2 && center.inFlight === 0 && !q.isTrackAnalysisPending(12));
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([11, 12]);
  });

  it('scanLibraryForAnalysis: только треки без аудио-факта (GSB-bpm и getsong-факт не считаются защитой)', async () => {
    const q = await loadQueue();
    center.rows = [
      { id: 1, title: 'Legacy GSB bpm', trackMeta: { bpm: 120 } },
      { id: 2, title: 'Audio engine', trackMeta: { analysisEngine: '@libraz/libsonare@1.1.0' } },
      { id: 3, title: 'No meta', trackMeta: null },
      { id: 4, title: 'Audio fact', trackMeta: { facts: { camelot: [{ value: '9A', source: 'audio', status: 'reported', observedAt: 1 }] } } },
      { id: 5, title: 'GSB fact', trackMeta: { facts: { bpm: [{ value: 120, source: 'getsong', status: 'reported', observedAt: 1 }] } } },
    ];
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    await q.scanLibraryForAnalysis();
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 3 && center.inFlight === 0 && !q.isTrackAnalysisPending(5));
    await sleep(20);
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([1, 3, 5]);
  });

  it('isTrackAnalysisPending / subscribeAnalysisQueue: в очереди → true, после — false', async () => {
    const q = await loadQueue();
    let resolveAnalyze: (v: unknown) => void = () => {};
    center.analyzeAndPersist.mockImplementation(() => new Promise((r) => { resolveAnalyze = r; }));
    let calls = 0;
    const unsubscribe = q.subscribeAnalysisQueue(() => { calls += 1; });
    q.enqueueTrackAnalysis(11);
    await waitUntil(() => q.isTrackAnalysisPending(11));
    expect(q.isTrackAnalysisPending(11)).toBe(true);
    resolveAnalyze({ bpm: 120 });
    await waitUntil(() => !q.isTrackAnalysisPending(11));
    expect(q.isTrackAnalysisPending(11)).toBe(false);
    expect(calls).toBeGreaterThan(0);
    unsubscribe();
  });

  it('повторный scan не дублирует уже обработанные за сессию (done)', async () => {
    const q = await loadQueue();
    center.rows = [{ id: 1, title: 'A', trackMeta: null }];
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    await q.scanLibraryForAnalysis();
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length === 1 && !q.isTrackAnalysisPending(1));
    await sleep(20);
    await q.scanLibraryForAnalysis();
    await sleep(30);
    expect(center.analyzeAndPersist).toHaveBeenCalledTimes(1);
  });

  it('триггеры: track-saved с trackId → enqueue; tracks-changed без id → scan', async () => {
    const q = await loadQueue();
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    center.rows = [{ id: 21, title: 'A', trackMeta: null }];
    const off = q.initAudioAnalysisTriggers();
    document.dispatchEvent(new CustomEvent('track-saved', { detail: { trackId: 11, title: 'X', hasLyrics: false } }));
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 1 && !q.isTrackAnalysisPending(11));
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([11]);
    document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'zip' } }));
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 2 && !q.isTrackAnalysisPending(21), 3000);
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([11, 21]);
    off();
  });

  it('триггеры: отписка снимает реакцию на события', async () => {
    const q = await loadQueue();
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    const off = q.initAudioAnalysisTriggers();
    off();
    document.dispatchEvent(new CustomEvent('track-saved', { detail: { trackId: 11, title: 'X', hasLyrics: false } }));
    await sleep(40);
    expect(center.analyzeAndPersist).not.toHaveBeenCalled();
  });

  it('ADD11 · пауза очереди при воспроизведении: isPlaying → ждём, после паузы — анализ', async () => {
    const q = await loadQueue();
    const { useAudioStore } = await import('../../stores/audio.store');
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    useAudioStore.setState({ isPlaying: true });
    q.enqueueTrackAnalysis(11);
    await sleep(80);
    expect(center.analyzeAndPersist).not.toHaveBeenCalled();
    useAudioStore.setState({ isPlaying: false });
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 1, 4000);
    expect(center.analyzeAndPersist.mock.calls.map((c) => c[0])).toEqual([11]);
  });

  it('ADD11 · scan debounce: серия вызовов → один скан', async () => {
    const q = await loadQueue();
    center.rows = [{ id: 1, title: 'A', trackMeta: null }];
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    const p1 = q.scanLibraryForAnalysis();
    const p2 = q.scanLibraryForAnalysis();
    const p3 = q.scanLibraryForAnalysis();
    await Promise.all([p1, p2, p3]);
    await waitUntil(() => center.analyzeAndPersist.mock.calls.length >= 1);
    await sleep(30);
    expect(center.analyzeAndPersist).toHaveBeenCalledTimes(1);
  });

  it('ADD11 · без Worker авто-очередь выключена: enqueue и scan ничего не запускают', async () => {
    const q = await loadQueue();
    center.workerSupported = false;
    center.rows = [{ id: 1, title: 'A', trackMeta: null }];
    center.analyzeAndPersist.mockResolvedValue({ bpm: 120 });
    q.enqueueTrackAnalysis(11);
    await q.scanLibraryForAnalysis();
    await sleep(60);
    expect(center.analyzeAndPersist).not.toHaveBeenCalled();
  });
});
