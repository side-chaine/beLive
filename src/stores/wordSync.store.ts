import { create } from 'zustand';
import type {
  AlignmentResult,
  AudioSource,
  LineTiming,
  WordTiming,
} from '../sync/word-sync/types';
import type { LineMapEntry } from '../sync/word-sync/line-map.types';
import { shouldEnableWordHighlight } from '../sync/word-sync/confidence';
import { useMarkersStore } from './markers.store';

const ACTIVE_WORD_EPSILON = 0.03;
const ACTIVE_WORD_TIME_OFFSET = 0.18;
// Crowd-sourced word timings often give 20–100 ms to function words. At 60 fps
// those spans flicker or never reach full opacity, so only the long last word
// appears highlighted. Keep the source timing, extend only the display hold.
const MIN_WORD_VISIBLE_SEC = 0.16;

type WordSyncStatus = 'idle' | 'ready' | 'missing' | 'loading' | 'error';

interface WordSyncState {
  lineMap: LineMapEntry[];
  alignmentData: AlignmentResult | null;
  lyricsHash: string | null;
  audioSource: AudioSource | null;
  status: WordSyncStatus;
  error: string | null;
  degraded: boolean;

  setLineMap: (lineMap: LineMapEntry[]) => void;
  setAlignmentData: (alignmentData: AlignmentResult | null) => void;
  setLyricsHash: (lyricsHash: string | null) => void;
  setAudioSource: (audioSource: AudioSource | null) => void;
  setStatus: (status: WordSyncStatus) => void;
  setError: (error: string | null) => void;
  setDegraded: (degraded: boolean) => void;
  clear: () => void;

  getLineTiming: (rawLineIndex: number) => LineTiming | null;
  getWordsForLine: (rawLineIndex: number) => WordTiming[];
  hasUsableWordSyncForLine: (rawLineIndex: number) => boolean;
  getActiveWordForLine: (rawLineIndex: number, currentTime: number) => WordTiming | null;
  getFillWordForLine: (rawLineIndex: number, currentTime: number) => WordTiming | null;
  getLineTimeOffset: (rawLineIndex: number) => number;
  getLineStartTime: (rawLineIndex: number) => number | null;
}

export const useWordSyncStore = create<WordSyncState>((set, get) => ({
  lineMap: [],
  alignmentData: null,
  lyricsHash: null,
  audioSource: null,
  status: 'idle',
  error: null,
  degraded: false,

  setLineMap: (lineMap) => set({ lineMap }),
  setAlignmentData: (alignmentData) => set({ alignmentData }),
  setLyricsHash: (lyricsHash) => set({ lyricsHash }),
  setAudioSource: (audioSource) => set({ audioSource }),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),
  setDegraded: (degraded) => set({ degraded }),

  clear: () =>
    set({
      lineMap: [],
      alignmentData: null,
      lyricsHash: null,
      audioSource: null,
      status: 'idle',
      error: null,
      degraded: false,
    }),

  getLineTiming: (rawLineIndex) => {
    const alignmentData = get().alignmentData;
    if (!alignmentData) {return null;}
    return alignmentData.lines.find((line) => line.rawLineIndex === rawLineIndex) ?? null;
  },

  getWordsForLine: (rawLineIndex) => {
    const line = get().getLineTiming(rawLineIndex);
    return line?.words ?? [];
  },

  hasUsableWordSyncForLine: (rawLineIndex) => {
    const line = get().getLineTiming(rawLineIndex);
    if (!line) {return false;}
    return line.words.length > 0 && shouldEnableWordHighlight(line.confidence);
  },

  // Cue-style early selector — uses lookahead for responsive highlighting
  getActiveWordForLine: (rawLineIndex, currentTime) => {
    const line = get().getLineTiming(rawLineIndex);
    if (!line) {return null;}
    if (!shouldEnableWordHighlight(line.confidence)) {return null;}
    if (!line.words.length) {return null;}

    const adjustedTime = currentTime + ACTIVE_WORD_TIME_OFFSET;

    for (const word of line.words) {
      if (
        adjustedTime >= word.start - ACTIVE_WORD_EPSILON &&
        adjustedTime < word.end + ACTIVE_WORD_EPSILON
      ) {
        return word;
      }
    }

    return null;
  },

  // Selector for progress/fill effects — no lookahead, source timing kept.
  // The last word whose start has passed wins, so extended holds of earlier
  // short words never block the following word.
  getFillWordForLine: (rawLineIndex, currentTime) => {
    const line = get().getLineTiming(rawLineIndex);
    if (!line) {return null;}
    if (!shouldEnableWordHighlight(line.confidence)) {return null;}
    if (!line.words.length) {return null;}

    let selected: WordTiming | null = null;
    for (const word of line.words) {
      if (currentTime < word.start) {continue;}
      const displayEnd = Math.max(word.end, word.start + MIN_WORD_VISIBLE_SEC);
      if (currentTime < displayEnd + ACTIVE_WORD_EPSILON) {
        selected = { ...word, end: displayEnd };
      }
    }

    return selected;
  },

  /**
   * Runtime VOC shifts markers (+0.770s on Papercut), but lrclib word timings
   * stay in the raw audio base. Normalise the query time by that delta so both
   * Rehearsal and SyncEditor select the right word without mutating the artifact.
   */
  getLineTimeOffset: (rawLineIndex) => {
    const st = get();
    if (st.status === 'ready' || st.alignmentData?.timebaseSource === 'word-sync') { return 0; }
    const line = st.getLineTiming(rawLineIndex);
    if (!line?.words?.length) {return 0;}
    const markers = useMarkersStore.getState().markers as Array<{
      lineIndex: number; time: number; markerType?: string;
    }>;
    const marker = markers.find(
      (m) => m.lineIndex === rawLineIndex && m.markerType !== 'M2'
        && Number.isFinite(m.time),
    );
    if (!marker) {return 0;}
    const delta = marker.time - line.words[0].start;
    return Number.isFinite(delta) && Math.abs(delta) <= 3 ? delta : 0;
  },

  getLineStartTime: (rawLineIndex) => {
    const line = get().getLineTiming(rawLineIndex);
    if (!line || line.origin === 'line-only' || !line.words?.length) { return null; }
    return line.words[0].start;
  },
}));
