import type { LineMapEntry } from './line-map.types';

export type AlignableLine = {
  rawLineIndex: number;
  contentLineIndex: number;
  text: string;
};

export type WordOrigin = 'exact' | 'dp-remapped' | 'line-only' | 'absent';

export type WordTiming = {
  id: string;
  text: string;
  normalizedText?: string;
  start: number;
  end: number;
  confidence?: number;
  rawLineIndex: number;
  contentLineIndex: number;
  wordIndex: number;
  srcIndex?: number;
  charStart?: number;
  charEnd?: number;
  origin?: WordOrigin;
  alignmentQuality?: number | null;
  timingConfidence?: number | null;
  acousticConfidence?: number | null;
};

export type LineTiming = {
  rawLineIndex: number;
  contentLineIndex: number;
  text: string;
  start: number | null;
  end: number | null;
  confidence?: number;
  words: WordTiming[];
  anchorTime?: number;
  origin?: WordOrigin;
  alignmentQuality?: number | null;
  timingConfidence?: number | null;
  acousticConfidence?: number | null;
};

export type SeparatorTiming = {
  rawLineIndex: number;
  time: number;
  kind: 'block-close' | 'gap';
  confidence?: number;
};

export type AudioSource = 'vocal-stem' | 'mix' | 'instrumental';
export type AlignmentMode = 'full' | 'anchored' | 'repair-window' | 'word-timed';

export type AlignmentResult = {
  source: 'ai-aligner' | 'lrclib';
  version: 1;
  trackId?: number | string;
  language?: string;
  lyricsHash: string;
  audioHash?: string;
  audioSource: AudioSource;
  provider?: string;
  providerVersion?: string;
  mode?: AlignmentMode;
  lines: LineTiming[];
  separators?: SeparatorTiming[];
  mappingVersion?: number;
  timebaseSource?: 'word-sync' | 'markers';
  calibrationOffsetSec?: number;
};

export type AlignmentAnchor = {
  rawLineIndex: number;
  time: number;
  kind: 'line' | 'separator';
  hard?: boolean;
};

export type AlignmentWindow = {
  start: number;
  end: number;
  rawLineStart: number;
  rawLineEnd: number;
};

export type AlignmentJobRequest = {
  trackId?: string | number;
  mode: AlignmentMode;
  language?: string;
  lyricsHash: string;
  audioHash?: string;
  audioSource: AudioSource;
  rawLyrics: string;
  lineMap: LineMapEntry[];
  alignableLines: AlignableLine[];
  anchors?: AlignmentAnchor[];
  window?: AlignmentWindow;
};
