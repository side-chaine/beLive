import { describe, it, expect, vi, beforeEach } from 'vitest';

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

import { analyzeAndPersist, hasAudioAnalysis } from '../audio-analysis.service';
import { buildCamelotLibrary, describeCamelotTrack } from '../../catalog/camelot-wheel';

class FakeOfflineAudioContext {
  async decodeAudioData() {
    return { sampleRate: 22050, numberOfChannels: 1, getChannelData: () => new Float32Array(64) };
  }
}

const baseTrack = (trackMeta: unknown = null) => ({
  id: 7,
  title: 'Artist - Song',
  instrumentalData: new ArrayBuffer(8),
  instrumentalType: 'audio/mpeg',
  trackMeta,
});

describe('C1.2 ADD9 · audio-analysis · guard + provenance + реактивность', () => {
  beforeEach(() => {
    vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
    idb.getTrack.mockReset();
    idb.updateTrackField.mockReset().mockResolvedValue(undefined);
  });

  it('hasAudioAnalysis: engine libsonare или факт source:audio; GSB-bpm — нет', () => {
    expect(hasAudioAnalysis(null)).toBe(false);
    expect(hasAudioAnalysis({ bpm: 120 } as never)).toBe(false);
    expect(hasAudioAnalysis({ facts: { bpm: [{ value: 120, source: 'getsong', status: 'reported', observedAt: 1 }] } } as never)).toBe(false);
    expect(hasAudioAnalysis({ analysisEngine: '@libraz/libsonare@1.1.0' } as never)).toBe(true);
    expect(hasAudioAnalysis({ facts: { camelot: [{ value: '9A', source: 'audio', status: 'reported', observedAt: 1 }] } } as never)).toBe(true);
  });

  it('GSB-bpm (120) НЕ блокирует аудио-анализ: пишутся audio-значения + analysisEngine libsonare + facts', async () => {
    idb.getTrack.mockResolvedValue(baseTrack({ bpm: 120, key: 'C major', camelot: '8B', analysisEngine: null, facts: null }));
    const res = await analyzeAndPersist(7);
    expect(res).not.toBeNull();
    expect(idb.updateTrackField).toHaveBeenCalledTimes(1);
    const [, patch] = idb.updateTrackField.mock.calls[0] as [number, { trackMeta: Record<string, any> }];
    const meta = patch.trackMeta;
    expect(meta.bpm).toBe(128);
    expect(meta.key).toBe('E minor');
    expect(meta.camelot).toBe('9A');
    expect(meta.analysisEngine).toBe('@libraz/libsonare@1.1.0');
    expect(meta.facts.bpm[0]).toMatchObject({ value: 128, source: 'audio', status: 'reported' });
    expect(meta.facts.bpm[0].analyzerVersion).toBe('@libraz/libsonare@1.1.0');
    expect(typeof meta.facts.bpm[0].observedAt).toBe('number');
    expect(meta.facts.camelot[0]).toMatchObject({ value: '9A', source: 'audio' });
  });

  it('повторный вызов: analysisEngine libsonare → skip (updateTrackField не зовётся)', async () => {
    idb.getTrack.mockResolvedValue(baseTrack({ bpm: 128, analysisEngine: '@libraz/libsonare@1.1.0' }));
    const res = await analyzeAndPersist(7);
    expect(res).toBeNull();
    expect(idb.updateTrackField).not.toHaveBeenCalled();
  });

  it('повторный вызов: факт source:audio без engine → skip', async () => {
    idb.getTrack.mockResolvedValue(baseTrack({ facts: { camelot: [{ value: '9A', source: 'audio', status: 'reported', observedAt: 1 }] } }));
    const res = await analyzeAndPersist(7);
    expect(res).toBeNull();
    expect(idb.updateTrackField).not.toHaveBeenCalled();
  });

  it('нет instrumentalData → null, ничего не пишется', async () => {
    idb.getTrack.mockResolvedValue({ id: 7, title: 'X', instrumentalData: null, trackMeta: null });
    const res = await analyzeAndPersist(7);
    expect(res).toBeNull();
    expect(idb.updateTrackField).not.toHaveBeenCalled();
  });

  it('конфликт provenance: audio 9A + getsong 9B → conflicting (не усредняется), getsong сохраняется как альтернатива', async () => {
    const gsbFact = { value: '9B', source: 'getsong', status: 'reported', observedAt: 1 };
    idb.getTrack.mockResolvedValue(baseTrack({
      bpm: 120, key: 'G major', camelot: '9B', analysisEngine: null,
      facts: { camelot: [gsbFact], bpm: [{ value: 120, source: 'getsong', status: 'reported', observedAt: 1 }] },
    }));
    await analyzeAndPersist(7);
    const [, patch] = idb.updateTrackField.mock.calls[0] as [number, { trackMeta: Record<string, any> }];
    const meta = patch.trackMeta;

    expect(meta.camelot).toBe('9A');
    expect(meta.facts.camelot.map((f: { value: string }) => f.value)).toEqual(['9A', '9B']);
    expect(meta.facts.bpm.map((f: { value: number }) => f.value)).toEqual([128, 120]);

    const info = describeCamelotTrack(meta);
    expect(info.status).toBe('conflicting');
    expect(info.key).toBeNull();

    const lib = buildCamelotLibrary([{ id: 7, trackMeta: meta }]);
    expect(lib.index.counts['9A']).toBe(0);
    expect(lib.index.counts['9B']).toBe(0);
    expect(lib.index.conflicting).toBe(1);
  });

  it('после анализа — событие tracks-changed (source: audio-analysis)', async () => {
    idb.getTrack.mockResolvedValue(baseTrack(null));
    const sources: string[] = [];
    const onChanged = (e: Event) => { sources.push(String((e as CustomEvent).detail?.source)); };
    document.addEventListener('tracks-changed', onChanged);
    await analyzeAndPersist(7);
    document.removeEventListener('tracks-changed', onChanged);
    expect(sources).toContain('audio-analysis');
  });

  it('интеграция: счётчик ячейки растёт после анализа (9A: 0 → 1)', async () => {
    idb.getTrack.mockResolvedValue(baseTrack(null));
    expect(buildCamelotLibrary([{ id: 7, trackMeta: null }]).index.counts['9A']).toBe(0);
    await analyzeAndPersist(7);
    const [, patch] = idb.updateTrackField.mock.calls[0] as [number, { trackMeta: Record<string, any> }];
    const after = buildCamelotLibrary([{ id: 7, trackMeta: patch.trackMeta }]);
    expect(after.index.counts['9A']).toBe(1);
  });
});
