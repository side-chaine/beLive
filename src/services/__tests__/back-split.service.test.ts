/**
 * P1 back-split (lead/back) — сервис поверх MVSEP.
 *
 * MVSEP-слой и IDB замоканы: проверяем логику самого сервиса (флаг, статусы
 * манифеста, отмену, resume, таймаут), а не сеть/IndexedDB.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── моки MVSEP-слоя ──────────────────────────────────────────
const submitLeadBackSplit = vi.fn();
const downloadLeadBackStems = vi.fn();
const pollStatusDetailed = vi.fn();
const isWithinDailyLimitMock = vi.fn(() => true);
vi.mock('../mvsep.service', async (orig) => ({
  ...(await orig<typeof import('../mvsep.service')>()),
  submitLeadBackSplit: (...a: unknown[]) => submitLeadBackSplit(...a),
  downloadLeadBackStems: (...a: unknown[]) => downloadLeadBackStems(...a),
  pollStatusDetailed: (...a: unknown[]) => pollStatusDetailed(...a),
  isWithinDailyLimit: () => isWithinDailyLimitMock(),
}));

// ── in-memory фейк IDB ──────────────────────────────────────
import type { TrackRecord } from '../idb.service';

const tracks = new Map<number, TrackRecord>();
const getTrack = vi.fn(async (id: number) => tracks.get(id));
const updateTrackField = vi.fn(async (id: number, updates: Partial<TrackRecord>) => {
  const t = tracks.get(id);
  if (!t) {return;}
  tracks.set(id, { ...t, ...updates });
});
const getBackSplitResumableTracks = vi.fn(async (): Promise<TrackRecord[]> =>
  [...tracks.values()].filter((t) => {
    const s = t.backSplit?.status;
    return s === 'queued' || s === 'waiting_lock' || s === 'processing';
  }),
);
vi.mock('../idb.service', async (orig) => ({
  ...(await orig<typeof import('../idb.service')>()),
  getTrack: (id: number) => getTrack(id),
  updateTrackField: (id: number, updates: Partial<TrackRecord>) => updateTrackField(id, updates),
  getBackSplitResumableTracks: () => getBackSplitResumableTracks(),
}));

import {
  BACK_SPLIT_RMS_MIN,
  isBackSplitAvailable,
  maybeStartBackSplit,
  startBackSplit,
  completeBackSplit,
  cancelBackSplit,
  resumeBackSplitJobs,
} from '../back-split.service';
import { MvsepError } from '../mvsep.service';
import { useMvsepStore } from '../../stores/mvsep.store';
import { useMvsepKeyStore } from '../../stores/mvsep-key.store';

const NOW = new Date('2026-12-20T12:00:00Z').getTime();
const ID = 7;

function makeTrack(over: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id: ID,
    title: 'Song',
    instrumentalData: new ArrayBuffer(2),
    instrumentalType: 'audio/mpeg',
    vocalsData: new ArrayBuffer(3),
    vocalsType: 'audio/mpeg',
    dateAdded: '2026-01-01T00:00:00.000Z',
    lastModified: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

const manifest = (id = ID) => tracks.get(id)?.backSplit ?? null;

/** Фейковый OfflineAudioContext: decodeAudioData отдаёт заданные сэмплы. */
function stubCtx(samples: number[]) {
  class FakeOfflineAudioContext {
    constructor(_channels: number, _length: number, _sampleRate: number) {}
    async decodeAudioData(_data: ArrayBuffer) {
      return { numberOfChannels: 1, getChannelData: () => new Float32Array(samples) };
    }
    async close() {}
  }
  vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
}

const enable = () => localStorage.setItem('belive:back-split', 'on');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  localStorage.clear();
  tracks.clear();
  getTrack.mockClear();
  updateTrackField.mockClear();
  getBackSplitResumableTracks.mockClear();
  submitLeadBackSplit.mockReset();
  downloadLeadBackStems.mockReset();
  pollStatusDetailed.mockReset();
  isWithinDailyLimitMock.mockReturnValue(true);
  useMvsepStore.setState({ activeJobs: new Map() });
  useMvsepKeyStore.getState().clearApiKey();
  // jsdom-крипто может не иметь subtle — подменяем только digest.
  vi.stubGlobal('crypto', { subtle: { digest: async () => new Uint8Array(32).buffer } });
});

afterEach(async () => {
  // `active` живёт на уровне модуля: снимаем незавершённые джобы между тестами.
  for (const id of [ID, 8]) {
    await cancelBackSplit(id);
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ─── 1. Доступность (kill-switch) ──────────────────────────

describe('доступность back-split (kill-switch)', () => {
  it('P8: по умолчанию доступно; localStorage off → недоступно', () => {
    expect(isBackSplitAvailable()).toBe(true);
    localStorage.setItem('belive:back-split', 'off');
    expect(isBackSplitAvailable()).toBe(false);
  });

  it('P8: kill-switch off — startBackSplit и maybeStartBackSplit не отправляют', async () => {
    localStorage.setItem('belive:back-split', 'off');
    tracks.set(ID, makeTrack());
    expect(await startBackSplit(ID)).toBe('unavailable');
    await maybeStartBackSplit(ID, new Blob(['x']));
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
    expect(updateTrackField).not.toHaveBeenCalled();
  });
});

// ─── 2. Happy path ─────────────────────────────────────────

describe('maybeStartBackSplit → poll → complete', () => {
  it('queued → processing → done: backing и leadData есть, vocalsData не тронут, track-saved нет', async () => {
    enable();
    const vocals = new ArrayBuffer(3);
    tracks.set(ID, makeTrack({ vocalsData: vocals }));
    const dispatch = vi.spyOn(document, 'dispatchEvent');

    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h1', keySource: 'beLive' });
    pollStatusDetailed.mockResolvedValue({ status: 'done' });
    downloadLeadBackStems.mockResolvedValueOnce({
      lead: new Blob([new Uint8Array([1])], { type: 'audio/flac' }),
      back: new Blob([new Uint8Array([2])], { type: 'audio/flac' }),
    });
    stubCtx([0.5, -0.5]);

    await maybeStartBackSplit(ID, new Blob(['x']));

    const job = useMvsepStore.getState().activeJobs.get(`back:${ID}`);
    expect(job?.kind).toBe('back');
    expect(job?.status).toBe('processing');
    expect(manifest()?.status).toBe('processing');
    expect(manifest()?.hash).toBe('h1');

    await vi.advanceTimersByTimeAsync(10_000);

    const t = tracks.get(ID)!;
    expect(t.backSplit?.status).toBe('done');
    expect(t.backSplit!.rmsBack!).toBeGreaterThan(BACK_SPLIT_RMS_MIN);
    expect(t.stemsData?.backing).toBeDefined();
    expect(t.leadData).toBeDefined();
    expect(t.vocalsData).toBe(vocals); // не тронут
    expect(useMvsepStore.getState().activeJobs.has(`back:${ID}`)).toBe(false);

    const events = dispatch.mock.calls.map((c) => c[0]);
    expect(events.some((e) => e.type === 'tracks-changed' && (e as CustomEvent).detail?.source === 'back-split-complete')).toBe(true);
    expect(events.some((e) => e.type === 'track-saved')).toBe(false);
  });
});

// ─── 3. Empty / RMS failed ─────────────────────────────────

describe('completeBackSplit', () => {
  it('back=null → empty, backing нет, leadData сохранён, rmsBack=null', async () => {
    tracks.set(ID, makeTrack());
    const status = await completeBackSplit(
      ID,
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      null,
      { hash: 'h' },
    );
    expect(status).toBe('empty');
    const t = tracks.get(ID)!;
    expect(t.backSplit?.status).toBe('empty');
    expect(t.backSplit?.rmsBack).toBeNull();
    expect(t.stemsData?.backing).toBeUndefined();
    expect(t.leadData).toBeDefined();
  });

  it('тихий back (rms ≤ 1e-4) → empty, backing нет, rmsBack числом', async () => {
    tracks.set(ID, makeTrack());
    stubCtx([0, 0]);
    const status = await completeBackSplit(
      ID,
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      { hash: 'h' },
    );
    expect(status).toBe('empty');
    const t = tracks.get(ID)!;
    expect(t.backSplit?.rmsBack).toBe(0);
    expect(t.stemsData?.backing).toBeUndefined();
  });

  it('RMS не декодируется → failed RMS_DECODE_FAILED, stems не меняются', async () => {
    tracks.set(ID, makeTrack({ stemsData: null }));
    const status = await completeBackSplit(
      ID,
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      { hash: 'h' },
    );
    expect(status).toBe('failed');
    const t = tracks.get(ID)!;
    expect(t.backSplit?.status).toBe('failed');
    expect(t.backSplit?.errorCode).toBe('RMS_DECODE_FAILED');
    expect(t.stemsData?.backing).toBeUndefined();
  });
});

// ─── 4. Лок / квота ────────────────────────────────────────

describe('лок и квота на submit', () => {
  it('CONCURRENT_LIMIT ×4: waiting_lock → ретраи 5s/15s/30s → failed', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockRejectedValue(new MvsepError('CONCURRENT_LIMIT'));

    await maybeStartBackSplit(ID, new Blob(['x']));
    expect(manifest()?.status).toBe('waiting_lock');
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(4);

    expect(manifest()?.status).toBe('failed');
    expect(manifest()?.errorCode).toBe('CONCURRENT_LIMIT');
    expect(useMvsepStore.getState().activeJobs.has(`back:${ID}`)).toBe(false);
  });

  it('MVSEP_LIMIT_REACHED на submit → skipped_quota, без throw', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockRejectedValueOnce(new MvsepError('MVSEP_LIMIT_REACHED'));

    await expect(maybeStartBackSplit(ID, new Blob(['x']))).resolves.toBeUndefined();
    expect(manifest()?.status).toBe('skipped_quota');
    expect(manifest()?.errorCode).toBe('MVSEP_LIMIT_REACHED');
  });
});

// ─── 5. Отмена ────────────────────────────────────────────

describe('cancelBackSplit', () => {
  it('до submit (waiting_lock) → cancelled, повторного submit нет', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockRejectedValueOnce(new MvsepError('CONCURRENT_LIMIT'));
    await maybeStartBackSplit(ID, new Blob(['x']));
    expect(manifest()?.status).toBe('waiting_lock');

    await expect(cancelBackSplit(ID)).resolves.toBe('cancelled');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(1);
    expect(manifest()?.status).toBe('cancelled');
  });

  it('после submit (есть hash) → cancelled_after_submit, джоба снята, поллинга нет', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h1', keySource: 'beLive' });
    await maybeStartBackSplit(ID, new Blob(['x']));
    expect(manifest()?.hash).toBe('h1');

    await expect(cancelBackSplit(ID)).resolves.toBe('cancelled_after_submit');
    expect(useMvsepStore.getState().activeJobs.has(`back:${ID}`)).toBe(false);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(pollStatusDetailed).not.toHaveBeenCalled();
    expect(manifest()?.status).toBe('cancelled_after_submit');
    expect(manifest()?.hash).toBe('h1');
  });
});

// ─── 6. Resume ────────────────────────────────────────────

describe('resumeBackSplitJobs', () => {
  const iso = new Date(NOW).toISOString();

  it('свежий hash → джоба в сторе и поллинг; без hash → interrupted', async () => {
    enable();
    tracks.set(ID, makeTrack({
      backSplit: { status: 'processing', hash: 'h-r', rmsBack: null, createdAt: iso, updatedAt: iso },
    }));
    tracks.set(8, makeTrack({
      id: 8,
      backSplit: { status: 'processing', rmsBack: null, createdAt: iso, updatedAt: iso },
    }));
    pollStatusDetailed.mockResolvedValue({ status: 'processing' });

    await resumeBackSplitJobs();

    expect(useMvsepStore.getState().activeJobs.get(`back:${ID}`)?.kind).toBe('back');
    expect(tracks.get(8)?.backSplit?.status).toBe('interrupted');

    await vi.advanceTimersByTimeAsync(3_000);
    expect(pollStatusDetailed).toHaveBeenCalledWith('h-r');
  });

  it('updatedAt старше 24ч → interrupted, поллинга нет', async () => {
    enable();
    const old = new Date(NOW - 25 * 60 * 60 * 1000).toISOString();
    tracks.set(ID, makeTrack({
      backSplit: { status: 'processing', hash: 'h-old', rmsBack: null, createdAt: old, updatedAt: old },
    }));

    await resumeBackSplitJobs();
    expect(manifest()?.status).toBe('interrupted');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(pollStatusDetailed).not.toHaveBeenCalled();
  });

  it('P8: kill-switch off → resumeBackSplitJobs no-op', async () => {
    localStorage.setItem('belive:back-split', 'off');
    tracks.set(ID, makeTrack({
      backSplit: { status: 'processing', hash: 'h-r', rmsBack: null, createdAt: iso, updatedAt: iso },
    }));
    await resumeBackSplitJobs();
    expect(getBackSplitResumableTracks).not.toHaveBeenCalled();
  });
});

// ─── 7. Таймаут ───────────────────────────────────────────

describe('таймаут', () => {
  it('3 часа тишины → failed BACK_SPLIT_TIMEOUT', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h1', keySource: 'beLive' });
    await maybeStartBackSplit(ID, new Blob(['x']));

    // Прыжок времени без прогона таймеров: следующий тик видит 4ч тишины.
    vi.setSystemTime(NOW + 4 * 60 * 60 * 1000);
    await vi.advanceTimersByTimeAsync(10_000);

    expect(manifest()?.status).toBe('failed');
    expect(manifest()?.errorCode).toBe('BACK_SPLIT_TIMEOUT');
  });
});

// ─── 8. Отмена не пишет результат (LOW, 009) ────────────────

describe('отмена не пишет результат', () => {
  it('completeBackSplit с isCancelled → cancelled, без записи и tracks-changed', async () => {
    tracks.set(ID, makeTrack());
    const dispatch = vi.spyOn(document, 'dispatchEvent');

    const status = await completeBackSplit(
      ID,
      { data: new ArrayBuffer(4), type: 'audio/flac' },
      null,
      { hash: 'h', isCancelled: () => true },
    );

    expect(status).toBe('cancelled');
    expect(updateTrackField).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('отмена во время скачивания: манифест cancelled_after_submit, результат не записан', async () => {
    enable();
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h1', keySource: 'beLive' });
    pollStatusDetailed.mockResolvedValueOnce({ status: 'done' });
    // Отмена приходит, пока идёт download: мок отменяет и лишь потом отдаёт блобы.
    downloadLeadBackStems.mockImplementationOnce(async () => {
      await cancelBackSplit(ID);
      return { lead: new Blob([new Uint8Array([1])]), back: null };
    });

    await maybeStartBackSplit(ID, new Blob(['x']));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(manifest()?.status).toBe('cancelled_after_submit');
    expect(tracks.get(ID)?.leadData).toBeUndefined();
    expect(useMvsepStore.getState().activeJobs.has(`back:${ID}`)).toBe(false);
  });
});

// ─── 10. P8: startBackSplit / userInitiated / dispatches ────

describe('P8 · startBackSplit / userInitiated / dispatches', () => {
  it('startBackSplit: нет vocalsData → no_vocals', async () => {
    tracks.set(ID, makeTrack({ vocalsData: null }));
    expect(await startBackSplit(ID)).toBe('no_vocals');
  });

  it('startBackSplit: status done / empty → terminal, submit не зовётся', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'done', rmsBack: 0.1, createdAt: 'x', updatedAt: 'y' } }));
    expect(await startBackSplit(ID)).toBe('terminal');
    tracks.set(ID, makeTrack({ backSplit: { status: 'empty', rmsBack: null, createdAt: 'x', updatedAt: 'y' } }));
    expect(await startBackSplit(ID)).toBe('terminal');
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
  });

  it('startBackSplit: P5-ZIP-импорт (stemsData.backing) или leadData → terminal', async () => {
    tracks.set(ID, makeTrack({ stemsData: { backing: { data: new ArrayBuffer(2), type: 'audio/mpeg' } } }));
    expect(await startBackSplit(ID)).toBe('terminal');
    tracks.set(ID, makeTrack({ leadData: new ArrayBuffer(2) }));
    expect(await startBackSplit(ID)).toBe('terminal');
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
  });

  it('startBackSplit: уже идёт → running', async () => {
    tracks.set(ID, makeTrack());
    submitLeadBackSplit.mockReturnValueOnce(new Promise(() => {})); // submit висит
    void maybeStartBackSplit(ID, new Blob(['x']));
    await vi.advanceTimersByTimeAsync(0); // дать active.set произойти
    expect(await startBackSplit(ID)).toBe('running');
  });

  it('startBackSplit: квота исчерпана → skipped_quota и манифест НЕ пишется', async () => {
    isWithinDailyLimitMock.mockReturnValue(false);
    useMvsepKeyStore.getState().clearApiKey();
    tracks.set(ID, makeTrack());
    expect(await startBackSplit(ID)).toBe('skipped_quota');
    expect(updateTrackField).not.toHaveBeenCalled();
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
  });

  it('startBackSplit: failed + userInitiated → повторный submit', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'failed', rmsBack: null, createdAt: 'x', updatedAt: 'y' } }));
    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h-retry', keySource: 'beLive' });
    expect(await startBackSplit(ID)).toBe('started');
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(1);
    expect(manifest()?.status).toBe('processing');
  });

  it('maybeStartBackSplit: failed без userInitiated → no-op', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'failed', rmsBack: null, createdAt: 'x', updatedAt: 'y' } }));
    await maybeStartBackSplit(ID, new Blob(['x']));
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
  });

  it('maybeStartBackSplit: failed с userInitiated → старт', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'failed', rmsBack: null, createdAt: 'x', updatedAt: 'y' } }));
    submitLeadBackSplit.mockResolvedValueOnce({ hash: 'h2', keySource: 'beLive' });
    await maybeStartBackSplit(ID, new Blob(['x']), { userInitiated: true });
    expect(submitLeadBackSplit).toHaveBeenCalledTimes(1);
  });

  it('maybeStartBackSplit: done терминален даже с userInitiated', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'done', rmsBack: 0.1, createdAt: 'x', updatedAt: 'y' } }));
    await maybeStartBackSplit(ID, new Blob(['x']), { userInitiated: true });
    expect(submitLeadBackSplit).not.toHaveBeenCalled();
  });

  it('cancelBackSplit диспатчит tracks-changed (back-split-status)', async () => {
    tracks.set(ID, makeTrack({ backSplit: { status: 'processing', hash: 'h', rmsBack: null, createdAt: 'x', updatedAt: 'y' } }));
    const dispatch = vi.spyOn(document, 'dispatchEvent');
    await cancelBackSplit(ID);
    const events = dispatch.mock.calls.map((c) => c[0]);
    expect(events.some((e) => e.type === 'tracks-changed' && (e as CustomEvent).detail?.source === 'back-split-status')).toBe(true);
  });

  it('resumeBackSplitJobs при interrupted (нет hash) диспатчит tracks-changed', async () => {
    const iso2 = new Date(NOW).toISOString();
    tracks.set(ID, makeTrack({
      backSplit: { status: 'processing', rmsBack: null, createdAt: iso2, updatedAt: iso2 },
    }));
    const dispatch = vi.spyOn(document, 'dispatchEvent');
    await resumeBackSplitJobs();
    expect(manifest()?.status).toBe('interrupted');
    const events = dispatch.mock.calls.map((c) => c[0]);
    expect(events.some((e) => e.type === 'tracks-changed' && (e as CustomEvent).detail?.source === 'back-split-status')).toBe(true);
  });
});
