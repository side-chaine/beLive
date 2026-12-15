import { describe, expect, it } from 'vitest';
import { analyzeOptionsKey } from '../../upcoming-notes';

describe('MP-F1-00 options key completeness', () => {
  it('is deterministic for equal options', () => {
    expect(analyzeOptionsKey({})).toBe(analyzeOptionsKey({}));
    expect(analyzeOptionsKey({ octMode: 'off' })).toBe(analyzeOptionsKey({}));
  });

  it('changes on sampleRate', () => {
    expect(analyzeOptionsKey({ sampleRate: 48000 })).not.toBe(analyzeOptionsKey({ sampleRate: 44100 }));
  });

  it('changes on octMode default collision', () => {
    expect(analyzeOptionsKey({ octMode: 'off' })).not.toBe(analyzeOptionsKey({ octMode: 'both' }));
    expect(analyzeOptionsKey({ octMode: 'off' })).not.toBe(analyzeOptionsKey({ octMode: 'fundamental' }));
  });

  it('changes on octMargin', () => {
    expect(analyzeOptionsKey({ octMargin: 0.15 })).not.toBe(analyzeOptionsKey({ octMargin: 0.25 }));
  });

  it('changes on octDebug', () => {
    expect(analyzeOptionsKey({ octDebug: true })).not.toBe(analyzeOptionsKey({ octDebug: false }));
  });

  it('changes on segmentation options', () => {
    expect(analyzeOptionsKey({ hystCents: 70 })).not.toBe(analyzeOptionsKey({ hystCents: 90 }));
    expect(analyzeOptionsKey({ confirmFrames: 2 })).not.toBe(analyzeOptionsKey({ confirmFrames: 3 }));
    expect(analyzeOptionsKey({ bridgeFrames: 4 })).not.toBe(analyzeOptionsKey({ bridgeFrames: 6 }));
    expect(analyzeOptionsKey({ displayMinLenSec: 0.07 })).not.toBe(analyzeOptionsKey({ displayMinLenSec: 0.10 }));
  });

  it('keeps explicit defaults equivalent to omitted values', () => {
    expect(analyzeOptionsKey({})).toBe(analyzeOptionsKey({
      sampleRate: 48000, frameSize: 2048, hopSize: 1024, octMode: 'off',
      preferHarmonicOctave: true,
      octMargin: 0.15, minRms: 0.012, maxDepth: 0.8, tolerance: 0.10,
      minLenSec: 0.10, hystCents: 70, confirmFrames: 2, bridgeFrames: 4,
      displayMinLenSec: 0.07,
    }));
  });

  it('changes on preferHarmonicOctave (default true)', () => {
    expect(analyzeOptionsKey({ preferHarmonicOctave: false })).not.toBe(analyzeOptionsKey({}));
    expect(analyzeOptionsKey({ preferHarmonicOctave: true })).toBe(analyzeOptionsKey({}));
  });
});
