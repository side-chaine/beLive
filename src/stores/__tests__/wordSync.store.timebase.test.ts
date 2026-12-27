import { beforeEach, describe, expect, it } from 'vitest';
import { useWordSyncStore } from '../wordSync.store';
import { useMarkersStore } from '../markers.store';
import { effectiveLineStarts } from '../../foundation/event-bus/wrappers/lyrics-events';
import type { AlignmentResult, LineTiming, WordTiming } from '../../sync/word-sync/types';

const word = (line: number, start: number): WordTiming => ({
  id: `lrclib-${line}-0`, text: 'x', start, end: start + 0.5,
  rawLineIndex: line, contentLineIndex: line, wordIndex: 0,
});

const line = (index: number, words: WordTiming[]): LineTiming => ({
  rawLineIndex: index, contentLineIndex: index, text: 'x',
  start: words.length ? words[0].start : null,
  end: words.length ? words[words.length - 1].end : null,
  origin: words.length ? 'exact' : 'line-only',
  words,
});

const artifact = (lines: LineTiming[], extra: Partial<AlignmentResult> = {}): AlignmentResult => ({
  source: 'lrclib', version: 1, lyricsHash: 'fnv1a:timebase',
  audioSource: 'vocal-stem', provider: 'lrclib-word-timed',
  mode: 'word-timed', lines, ...extra,
});

describe('SyncWord 1.2.4 — single timebase selectors', () => {
  beforeEach(() => {
    useWordSyncStore.getState().clear();
    useMarkersStore.setState({ markers: [] });
  });

  it('getLineTimeOffset returns 0 when status is ready even with a marker delta', () => {
    useWordSyncStore.setState({
      alignmentData: artifact([line(0, [word(0, 10)])]),
      status: 'ready',
    });
    useMarkersStore.setState({
      markers: [{ id: 'm0', lineIndex: 0, time: 10.77, text: 'x', markerType: 'M1' }],
    });
    expect(useWordSyncStore.getState().getLineTimeOffset(0)).toBe(0);
  });

  it('getLineTimeOffset returns 0 when timebaseSource is word-sync even if not ready', () => {
    useWordSyncStore.setState({
      alignmentData: artifact([line(0, [word(0, 10)])], { timebaseSource: 'word-sync' }),
      status: 'missing',
    });
    useMarkersStore.setState({
      markers: [{ id: 'm0', lineIndex: 0, time: 10.77, text: 'x', markerType: 'M1' }],
    });
    expect(useWordSyncStore.getState().getLineTimeOffset(0)).toBe(0);
  });

  it('getLineStartTime returns first word start and null for line-only', () => {
    useWordSyncStore.setState({
      alignmentData: artifact([
        line(0, [word(0, 10)]),
        line(1, []),
        line(2, [word(2, 20)]),
      ]),
      status: 'ready',
    });
    const ws = useWordSyncStore.getState();
    expect(ws.getLineStartTime(0)).toBe(10);
    expect(ws.getLineStartTime(1)).toBeNull();
    expect(ws.getLineStartTime(2)).toBe(20);
  });

  it('effectiveLineStarts uses word starts, marker fallback and is monotone', () => {
    useWordSyncStore.setState({
      alignmentData: artifact([
        line(0, [word(0, 10)]),
        line(1, []),
        line(2, [word(2, 8)]),
        line(3, []),
      ]),
      status: 'ready',
    });
    useMarkersStore.setState({
      markers: [
        { id: 'm1', lineIndex: 1, time: 15, text: 'x', markerType: 'M1' },
        { id: 'm2', lineIndex: 2, time: 99, text: 'x', markerType: 'M2' },
      ],
    });
    const eff = effectiveLineStarts(
      useMarkersStore.getState().markers as any[],
      4,
    );
    expect(eff.length).toBe(4);
    expect(eff[0]).toBe(10);
    expect(eff[1]).toBe(15); // marker fallback for line-only line
    expect(eff[2]).toBeCloseTo(15.001, 6); // word start 8 clamped above previous
    expect(eff[3]).toBeCloseTo(15.002, 6); // gap filled monotonically
    for (let i = 1; i < eff.length; i++) expect(eff[i]).toBeGreaterThan(eff[i - 1]);
  });
});
