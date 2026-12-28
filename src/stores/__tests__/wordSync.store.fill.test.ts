import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useWordSyncStore } from '../wordSync.store';
import { useMarkersStore } from '../markers.store';
import type { AlignmentResult, WordTiming } from '../../sync/word-sync/types';

// Real lrclib id=14431 timings for "But everybody has a face that they hold inside".
const starts = [73.15, 73.2, 73.31, 73.35, 73.37, 73.46, 73.52, 73.63, 73.83];
const texts = ['But', 'everybody', 'has', 'a', 'face', 'that', 'they', 'hold', 'inside'];
const words: WordTiming[] = starts.map((start, i) => ({
  id: `lrclib-28-${i}`,
  text: texts[i],
  start,
  end: i + 1 < starts.length ? starts[i + 1] : 74.301,
  confidence: 1,
  rawLineIndex: 28,
  contentLineIndex: 28,
  wordIndex: i,
}));

const artifact: AlignmentResult = {
  source: 'lrclib',
  version: 1,
  lyricsHash: 'fnv1a:test',
  audioSource: 'vocal-stem',
  provider: 'lrclib-word-timed',
  mode: 'word-timed',
  lines: [{
    rawLineIndex: 28,
    contentLineIndex: 28,
    text: texts.join(' '),
    start: starts[0],
    end: 74.301,
    confidence: 1,
    words,
  }],
};

describe('getFillWordForLine — minimum visible word hold', () => {
  beforeEach(() => useWordSyncStore.setState({ alignmentData: artifact, status: 'ready' }));

  it('keeps a 50 ms word on screen long enough to be seen', () => {
    const selected = useWordSyncStore.getState().getFillWordForLine(28, 73.16);
    expect(selected?.id).toBe('lrclib-28-0');
    expect(selected!.end - selected!.start).toBeCloseTo(0.16, 3);
    expect(words[0].end).toBe(73.2); // source timing is untouched
  });

  it('does not let an earlier extended hold block the next word', () => {
    expect(useWordSyncStore.getState().getFillWordForLine(28, 73.36)?.text).toBe('a');
    expect(useWordSyncStore.getState().getFillWordForLine(28, 73.40)?.text).toBe('face');
    expect(useWordSyncStore.getState().getFillWordForLine(28, 73.84)?.text).toBe('inside');
  });
});

describe('getLineTimeOffset — VOC-corrected markers vs raw word timings', () => {
  const rawStarts = [25.95, 26.14, 26.26, 26.29, 26.39, 26.84];
  const rawTexts = ['Why', 'am', 'I', 'so', 'uptight', 'today?'];
  const rawWords: WordTiming[] = rawStarts.map((start, i) => ({
    id: `lrclib-2-${i}`,
    text: rawTexts[i],
    start,
    end: i + 1 < rawStarts.length ? rawStarts[i + 1] : 27.167,
    confidence: 1,
    rawLineIndex: 2,
    contentLineIndex: 2,
    wordIndex: i,
  }));
  const rawArtifact: AlignmentResult = {
    source: 'lrclib', version: 1, lyricsHash: 'fnv1a:raw', audioSource: 'vocal-stem',
    provider: 'lrclib-word-timed', mode: 'word-timed',
    lines: [{
      rawLineIndex: 2, contentLineIndex: 2, text: rawTexts.join(' '),
      start: rawStarts[0], end: 27.167, confidence: 1, words: rawWords,
    }],
  };

  beforeEach(() => {
    useWordSyncStore.setState({ alignmentData: rawArtifact, status: 'ready' });
    useMarkersStore.setState({
      markers: [{ id: 'm2', lineIndex: 2, time: 26.72, text: 'Why am I so uptight today?', markerType: 'M1' }],
    });
  });

  afterEach(() => useMarkersStore.setState({ markers: [] }));

  it('returns zero when status is ready (single word-sync timebase)', () => {
    const offset = useWordSyncStore.getState().getLineTimeOffset(2);
    expect(offset).toBe(0);
    expect(useWordSyncStore.getState().getFillWordForLine(2, 26.72)?.text).toBe('uptight');
  });

  it('keeps legacy VOC marker delta when status is not ready', () => {
    useWordSyncStore.setState({ status: 'missing' });
    const offset = useWordSyncStore.getState().getLineTimeOffset(2);
    expect(offset).toBeCloseTo(0.77, 3);
    expect(useWordSyncStore.getState().getFillWordForLine(2, 26.72 - offset)?.text).toBe('Why');
  });

  it('returns zero and keeps legacy behaviour when the line has no marker', () => {
    expect(useWordSyncStore.getState().getLineTimeOffset(28)).toBe(0);
    expect(useWordSyncStore.getState().getFillWordForLine(28, 73.16)).toBeNull();
  });
});
