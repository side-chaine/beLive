import { beforeEach, describe, expect, it } from 'vitest';
import { WordLineDetector } from '../word-line.detector';
import { useWordSyncStore } from '../../../stores/wordSync.store';
import { useMarkersStore } from '../../../stores/markers.store';
import { useLyricsStore } from '../../../stores/lyrics.store';
import type { AlignmentResult, WordTiming } from '../../../sync/word-sync/types';

const starts = [25.95, 26.14, 26.26, 26.29, 26.39, 26.84];
const texts = ['Why', 'am', 'I', 'so', 'uptight', 'today?'];
const words: WordTiming[] = starts.map((start, i) => ({
  id: `lrclib-2-${i}`,
  text: texts[i],
  start,
  end: i + 1 < starts.length ? starts[i + 1] : 27.167,
  confidence: 1,
  rawLineIndex: 2,
  contentLineIndex: 2,
  wordIndex: i,
}));

const artifact: AlignmentResult = {
  source: 'lrclib', version: 1, lyricsHash: 'fnv1a:test', audioSource: 'vocal-stem',
  provider: 'lrclib-word-timed', mode: 'word-timed',
  lines: [{
    rawLineIndex: 2, contentLineIndex: 2, text: texts.join(' '),
    start: 25.95, end: 27.167, confidence: 1, words,
  }],
};

describe('WordLineDetector uses the word-sync time base when ready', () => {
  beforeEach(() => {
    useWordSyncStore.setState({ alignmentData: artifact, status: 'ready' });
    useMarkersStore.setState({
      markers: [{ id: 'm2', lineIndex: 2, time: 26.72, text: texts.join(' '), markerType: 'M1' }],
    });
    useLyricsStore.setState({ activeLineIndex: 2 });
  });

  it('emits the first word at its raw start (offset 0)', () => {
    const detector = new WordLineDetector();
    detector.tick(25.94);
    const events = detector.tick(25.95);
    const wordStart = events.find((e) => e.id === 'word-start');
    expect(wordStart?.metadata?.wordText).toBe('Why');
    expect(wordStart?.metadata?.wordId).toBe('lrclib-2-0');
  });
});
