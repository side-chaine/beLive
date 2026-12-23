/**
 * SyncWord 1.2.1 - LRCLIB backfill for already-loaded tracks.
 *
 * loadTrack only reads track.alignmentData from IDB; tracks uploaded before
 * SyncWord 1.2 have no artifact and stay without word highlighting. This service
 * fetches LRCLIB word timings asynchronously, persists the artifact to IDB and
 * re-hydrates the word-sync layer immediately - no page/track reload required.
 */
import { buildLineMap } from '../sync/word-sync/line-map.builder';
import { prepareWordSyncLayer } from '../sync/word-sync/services/ai-lyrics-sync.service';
import type { AlignmentResult, AudioSource } from '../sync/word-sync/types';
import { parseTitleToArtistTrack } from './auto-lyrics.service';
import { updateTrackField, type TrackRecord } from './idb.service';
import { ensureLrclibWordSync } from './lrclib-word-alignment.service';

export interface LrclibWordBackfillDeps {
  parseTitleToArtistTrack: typeof parseTitleToArtistTrack;
  ensureLrclibWordSync: typeof ensureLrclibWordSync;
  updateTrackField: typeof updateTrackField;
  prepareWordSyncLayer: typeof prepareWordSyncLayer;
  buildLineMap: typeof buildLineMap;
}

const defaultDeps: LrclibWordBackfillDeps = {
  parseTitleToArtistTrack,
  ensureLrclibWordSync,
  updateTrackField,
  prepareWordSyncLayer,
  buildLineMap,
};

export interface LrclibWordBackfillParams {
  trackId: number;
  title: string;
  duration?: number;
  /** Exact raw source the loader hashes: track.lyricsOriginalContent || track.lyrics. */
  hashSourceLyrics: string;
  /** Clean display lyrics. */
  displayLyrics: string;
  audioSource: AudioSource;
  existingAlignment?: AlignmentResult | null;
  /** Race guard: returns false if the active track/generation changed while awaiting. */
  isActive: () => boolean;
  deps?: Partial<LrclibWordBackfillDeps>;
}

/**
 * Fire-and-forget backfill. Never throws; returns the hydrated artifact or null.
 * Caller gates on verdict.ok === false and absence of an ai-aligner artifact.
 */
export async function backfillLrclibWordSync(
  params: LrclibWordBackfillParams,
): Promise<AlignmentResult | null> {
  const d = { ...defaultDeps, ...params.deps };
  try {
    if (!params.isActive()) { return null; }
    if (!params.displayLyrics.trim()) { return null; }
    if (
      params.existingAlignment?.source === 'ai-aligner'
      && Array.isArray(params.existingAlignment.lines)
      && params.existingAlignment.lines.length > 0
    ) { return null; }

    const { artist, track } = d.parseTitleToArtistTrack(params.title || '');
    if (!artist || !track) { return null; }

    const artifact = await d.ensureLrclibWordSync({
      artist,
      title: track,
      duration: params.duration,
      hashSourceLyrics: params.hashSourceLyrics,
      displayLyrics: params.displayLyrics,
      audioSource: params.audioSource,
      existingAlignment: params.existingAlignment,
    });
    if (!artifact || !params.isActive()) { return null; }

    const { lineMap } = d.buildLineMap(params.displayLyrics);
    // lyricsHash lives on IDB records (written by UploadPanel) but is not on TrackRecord.
    // A typed variable avoids adding new explicit-any casts to the ratchet.
    const updates: Partial<TrackRecord> & { lyricsHash?: string } = {
      alignmentData: artifact,
      lyricsHash: artifact.lyricsHash,
      lineMap,
    };
    await d.updateTrackField(params.trackId, updates);
    if (!params.isActive()) { return null; }

    d.prepareWordSyncLayer({
      displayLyrics: params.displayLyrics,
      hashSourceLyrics: params.hashSourceLyrics,
      audioSource: params.audioSource,
      cachedLineMap: lineMap,
      cachedAlignmentData: artifact,
    });
    return artifact;
  } catch (err) {
    console.warn('[Orchestrator] lrclib word-sync backfill failed:', (err as Error)?.message);
    return null;
  }
}
