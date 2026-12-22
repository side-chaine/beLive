import { describe, expect, it } from 'vitest';
import type { Frame } from './contract';
import {
  LIVE_REFERENCE_OPTIONS,
  applyReferenceLine,
  lastReferenceLineStats,
} from './reference-line-feed';

function frame(tContent: number, f0Cents: number | null): Frame {
  return {
    tContent,
    f0Cents,
    source: f0Cents === null ? 'none' : 'ref',
    unconfirmed: false,
    conf: 0.8,
    depth: null,
    rms: 0.01,
    octUp: false,
    kStar: null,
    vetoReason: f0Cents === null ? 'low-conf' : null,
    creak: false,
    residue: false,
    voiced: true,
  };
}

describe('reference-line-feed · med7nc на живом контуре', () => {
  it('убирает одиночный октавный выброс, не меняя число и время кадров', () => {
    const raw = Array.from({ length: 9 }, (_, i) => frame(i * 100, i === 4 ? 7200 : 6000));
    const r = applyReferenceLine(raw, 1000);

    expect(LIVE_REFERENCE_OPTIONS.mode).toBe('med7');
    expect(r.frames).toHaveLength(9);
    expect(r.frames.map((f) => f.tContent)).toEqual(raw.map((f) => f.tContent));
    expect(r.frames.map((f) => f.f0Cents)).toEqual(Array(9).fill(6000));
    expect(r.stats.points).toBe(9);
    expect(r.stats.jumpsBefore).toBe(2);
    expect(r.stats.jumpsAfter).toBe(0);
    expect(r.stats.framesIn).toBe(9);
    expect(r.stats.framesOut).toBe(9);
    expect(r.stats.voicedIn).toBe(9);
    expect(r.stats.voicedOut).toBe(9);
    expect(r.stats.source).toBe('med7nc');
  });

  it('не каскадирует: два выброса рядом не портят соседние кадры', () => {
    const raw = Array.from({ length: 11 }, (_, i) => frame(i * 100, i === 3 || i === 7 ? 7200 : 6000));
    const r = applyReferenceLine(raw, 1000);
    expect(r.stats.jumpsAfter).toBeLessThan(r.stats.jumpsBefore);
    expect(r.frames[2].f0Cents).toBe(6000);
    expect(r.frames[8].f0Cents).toBe(6000);
  });

  it('ставит честный разрыв после паузы, не превращая звук в тишину', () => {
    const raw = [0, 100, 200, 1000, 1100].map((t) => frame(t, 6000));
    const r = applyReferenceLine(raw, 1000);

    expect(r.stats.gaps).toBe(1);
    expect(r.gapTimes).toHaveLength(1);
    expect(r.gapTimes[0]).toBeCloseTo(1, 5);
    expect(r.frames[3].f0Cents).toBeNull();
    expect(r.frames[3].source).toBe('none');
    expect(r.frames[3].vetoReason).toBe('line-gap');
    expect(r.frames[3].voiced).toBe(true);
    expect(r.frames[2].f0Cents).toBe(6000);
    expect(r.frames[4].f0Cents).toBe(6000);
  });

  it('пустой буфер не падает и обновляет счётчики', () => {
    const r = applyReferenceLine([], 1000);
    expect(r.frames).toEqual([]);
    expect(r.stats.framesIn).toBe(0);
    expect(r.stats.jumpsAfter).toBe(0);
    expect(lastReferenceLineStats()?.framesIn).toBe(0);
  });
});
