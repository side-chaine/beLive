import { afterEach, describe, expect, it, vi } from 'vitest';
import { backfillLrclibWordSync } from '../lrclib-word-backfill.service';
import { ensureLrclibWordSync } from '../lrclib-word-alignment.service';
import { computeLyricsHash } from '../../sync/word-sync/hash';
import { useWordSyncStore } from '../../stores/wordSync.store';
import { prepareWordSyncLayer } from '../../sync/word-sync/services/ai-lyrics-sync.service';
import { buildLineMap } from '../../sync/word-sync/line-map.builder';
import { parseTitleToArtistTrack } from '../auto-lyrics.service';
import type { AlignmentResult } from '../../sync/word-sync/types';

const RAW = 'Line one here\nLine two here';
const DISPLAY = 'Line one here\nLine two here';

type Updates = Record<string, unknown>;
type EnsureOpts = Record<string, unknown>;

function makeArtifact(overrides: Partial<AlignmentResult> = {}): AlignmentResult {
  return {
    source: 'lrclib',
    version: 1,
    lyricsHash: computeLyricsHash(RAW),
    audioSource: 'instrumental',
    provider: 'lrclib-word-timed',
    providerVersion: 'lrclib-id:42',
    mode: 'word-timed',
    lines: [
      {
        rawLineIndex: 0, contentLineIndex: 0, text: 'Line one here',
        start: 1, end: 2, confidence: 1,
        words: ['Line', 'one', 'here'].map((text, i) => ({
          id: `lrclib-0-${i}`, text, start: 1 + i * 0.3, end: 1 + (i + 1) * 0.3,
          confidence: 1, rawLineIndex: 0, contentLineIndex: 0, wordIndex: i,
        })),
      },
    ],
    ...overrides,
  };
}

function baseParams(overrides: Record<string, unknown> = {}) {
  return {
    trackId: 101,
    title: 'Linkin Park - Papercut',
    duration: 210,
    hashSourceLyrics: RAW,
    displayLyrics: DISPLAY,
    audioSource: 'instrumental' as const,
    isActive: () => true,
    ...overrides,
  };
}

function mockEnsure(result: AlignmentResult | null) {
  return vi.fn(async (_opts: EnsureOpts) => result);
}

function mockUpdate() {
  return vi.fn(async (_id: number, _updates: Updates) => {});
}

afterEach(() => {
  vi.restoreAllMocks();
  useWordSyncStore.getState().clear();
});

describe('SyncWord 1.2.1 — LRCLIB backfill', () => {
  it('1. alignmentData = null: persists artifact and hydrates store immediately', async () => {
    const artifact = makeArtifact();
    const ensure = mockEnsure(artifact);
    const updateTrackField = mockUpdate();
    prepareWordSyncLayer({
      displayLyrics: DISPLAY, hashSourceLyrics: RAW,
      audioSource: 'instrumental', cachedLineMap: null, cachedAlignmentData: null,
    });
    expect(useWordSyncStore.getState().status).toBe('missing');

    const result = await backfillLrclibWordSync(baseParams({
      deps: { ensureLrclibWordSync: ensure, updateTrackField },
    }));

    expect(result).toBe(artifact);
    expect(updateTrackField).toHaveBeenCalledTimes(1);
    const [id, updates] = updateTrackField.mock.calls[0];
    expect(id).toBe(101);
    expect(updates.alignmentData).toBe(artifact);
    expect(updates.lyricsHash).toBe(artifact.lyricsHash);
    expect((updates.lineMap as unknown[]).length).toBeGreaterThan(0);
    expect(useWordSyncStore.getState().status).toBe('ready');
    expect(useWordSyncStore.getState().hasUsableWordSyncForLine(0)).toBe(true);
  });

  it('2. valid ai-aligner artifact wins: LRCLIB is never called', async () => {
    const aiArtifact = makeArtifact({ source: 'ai-aligner', provider: 'mms_fa' });
    const ensure = mockEnsure(makeArtifact());
    const updateTrackField = mockUpdate();

    const result = await backfillLrclibWordSync(baseParams({
      existingAlignment: aiArtifact,
      deps: { ensureLrclibWordSync: ensure, updateTrackField },
    }));

    expect(result).toBeNull();
    expect(ensure).not.toHaveBeenCalled();
    expect(updateTrackField).not.toHaveBeenCalled();

    // Same priority at the shared entry point.
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const direct = await ensureLrclibWordSync({
      artist: 'Linkin Park', title: 'Papercut',
      hashSourceLyrics: RAW, audioSource: 'instrumental',
      existingAlignment: aiArtifact,
    });
    expect(direct).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('3. hasWordSync: false (fetch -> null): silent, store stays missing', async () => {
    const ensure = mockEnsure(null);
    const updateTrackField = mockUpdate();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    prepareWordSyncLayer({
      displayLyrics: DISPLAY, hashSourceLyrics: RAW,
      audioSource: 'instrumental', cachedLineMap: null, cachedAlignmentData: null,
    });

    const result = await backfillLrclibWordSync(baseParams({
      deps: { ensureLrclibWordSync: ensure, updateTrackField },
    }));

    expect(result).toBeNull();
    expect(updateTrackField).not.toHaveBeenCalled();
    expect(useWordSyncStore.getState().status).toBe('missing');
    expect(warn).not.toHaveBeenCalled();
  });

  it('4. artist empty (title without separator): no fetch', async () => {
    expect(parseTitleToArtistTrack('Papercut').artist).toBe('');
    const ensure = mockEnsure(makeArtifact());
    const updateTrackField = mockUpdate();

    const result = await backfillLrclibWordSync(baseParams({
      title: 'Papercut',
      deps: { ensureLrclibWordSync: ensure, updateTrackField },
    }));

    expect(result).toBeNull();
    expect(ensure).not.toHaveBeenCalled();
    expect(updateTrackField).not.toHaveBeenCalled();
  });

  it('5. race: track/generation switches before response -> nothing written', async () => {
    let active = true;
    const artifact = makeArtifact();
    const ensure = vi.fn(async (_opts: EnsureOpts) => { active = false; return artifact; });
    const updateTrackField = mockUpdate();
    const hydrate = vi.fn();

    const result = await backfillLrclibWordSync(baseParams({
      isActive: () => active,
      deps: {
        ensureLrclibWordSync: ensure,
        updateTrackField,
        prepareWordSyncLayer: hydrate,
      },
    }));

    expect(result).toBeNull();
    expect(updateTrackField).not.toHaveBeenCalled();
    expect(hydrate).not.toHaveBeenCalled();
  });

  it('6. hash/display/audioSource consistency with loader verdict', async () => {
    const artifact = makeArtifact({ audioSource: 'vocal-stem' });
    const ensure = mockEnsure(artifact);
    const captured: Updates[] = [];
    const updateTrackField = vi.fn(async (_id: number, updates: Updates) => {
      captured.push(updates);
    });
    const hydrate = vi.fn();

    await backfillLrclibWordSync(baseParams({
      title: 'Amy Winehouse - Back To Black',
      hashSourceLyrics: RAW,
      displayLyrics: DISPLAY,
      audioSource: 'vocal-stem',
      deps: {
        ensureLrclibWordSync: ensure,
        updateTrackField,
        prepareWordSyncLayer: hydrate,
      },
    }));

    const sent = ensure.mock.calls[0][0];
    expect(sent.artist).toBe('Amy Winehouse');
    expect(sent.title).toBe('Back To Black');
    expect(sent.hashSourceLyrics).toBe(RAW);
    expect(sent.displayLyrics).toBe(DISPLAY);
    expect(sent.audioSource).toBe('vocal-stem');
    expect(artifact.lyricsHash).toBe(computeLyricsHash(RAW));
    expect(captured.length).toBe(1);
    expect((captured[0].lineMap as unknown[]).length).toBe(buildLineMap(DISPLAY).lineMap.length);
    expect(hydrate).toHaveBeenCalledWith(expect.objectContaining({
      cachedAlignmentData: artifact,
      hashSourceLyrics: RAW,
      audioSource: 'vocal-stem',
    }));
  });
});
