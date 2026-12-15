import { beforeEach, describe, expect, it } from 'vitest';
import { useWordSyncStore } from '../wordSync.store';
import type { AlignmentResult, LineTiming, WordTiming } from '../../sync/word-sync/types';

const word: WordTiming = {
  id: 'w0', text: 'x', start: 10, end: 10.5, confidence: 1,
  rawLineIndex: 0, contentLineIndex: 0, wordIndex: 0,
};

function line(over: Partial<LineTiming>): LineTiming {
  return {
    rawLineIndex: 0, contentLineIndex: 0, text: 'x',
    start: 10, end: 11, confidence: 0.9, words: [], ...over,
  };
}

function artifact(lines: LineTiming[]): AlignmentResult {
  return {
    source: 'lrclib', version: 1, lyricsHash: 'fnv1a:cg7',
    audioSource: 'vocal-stem', provider: 'lrclib-word-timed',
    mode: 'word-timed', lines,
  };
}

function usable(lineOverride: Partial<LineTiming>): boolean {
  useWordSyncStore.setState({ alignmentData: artifact([line(lineOverride)]), status: 'ready' });
  return useWordSyncStore.getState().hasUsableWordSyncForLine(0);
}

describe('C-G7 — hasUsableWordSyncForLine', () => {
  beforeEach(() => useWordSyncStore.setState({ alignmentData: null }));

  it('L0 words>0 + conf 0.90 -> true', () => {
    expect(usable({ words: [word], confidence: 0.9 })).toBe(true);
  });

  it('L1 words=0 + conf 0.72 -> false', () => {
    expect(usable({ words: [], confidence: 0.72 })).toBe(false);
  });

  it('L3 words=0 + conf 0.92 + no timing -> false', () => {
    expect(usable({ words: [], confidence: 0.92, start: null, end: null })).toBe(false);
  });

  it('L4 words=2 + conf 0.40 + timing -> false', () => {
    expect(usable({ words: [word, { ...word, id: 'w1', wordIndex: 1 }], confidence: 0.4 })).toBe(false);
  });
});
