/**
 * trackmap-v13.test.ts — Загрузка TrackMap v1.3: repaired-seam + оффлайн-миграция.
 * Fixture: реальный Genius FTI (export.json → lyricsOriginalContent) + 42 LRC-маркера.
 */
import { describe, it, expect } from 'vitest';
import { TRACKMAP_VERSION } from '../../blocks/parser/block-taxonomy';
import { blockFirstLineSync } from '../auto-lyrics.service';
import { migrateTrackMapBlocks } from '../trackmap-migration.service';
import type { PersistedTextBlock, PersistedSyncMarker } from '../../types/persistence.types';

const FTI_GENIUS = `[Verse 1: Chester Bennington & Mike Shinoda]
I don't know who to trust, no surprise
Everyone feels so far away from me
Heavy thoughts sift through dust and the lies

[Pre-Chorus: Mike Shinoda & Chester Bennington]
Tryin' not to break, but I'm so tired of this deceit
Every time I try to make myself get back up on my feet
(I) All I ever think about is this, all the tiring time between
And how trying to put my trust in you just takes so much out of me

[Chorus: Chester Bennington]
Take everything from the inside
And throw it all away
'Cause I swear, for the last time
I won't trust myself with you

[Verse 2: Chester Bennington & Mike Shinoda]
Tension is building inside, steadily
Everyone feels so far away from me
Heavy thoughts forcing their way out of me

[Pre-Chorus: Mike Shinoda & Chester Bennington]
Tryin' not to break, but I'm so tired of this deceit
Every time I try to make myself get back up on my feet
(I) All I ever think about is this, all the tiring time between
And how trying to put my trust in you just takes so much out of me

[Chorus: Chester Bennington]
Take everything from the inside
And throw it all away
'Cause I swear, for the last time
I won't trust myself with you

[Bridge: Chester Bennington]
I won't waste myself on you, you, you
Waste myself on you, you, you

[Chorus: Chester Bennington]
I'll take everything from the inside
And throw it all away
'Cause I swear, for the last time
I won't trust myself with you
Everything from the inside
And just throw it all away
'Cause I swear, for the last time
I won't trust myself with you, you, you`;

const FTI_MARKERS_42: PersistedSyncMarker[] = [
  { id: "lrc-0-1796734882914", lineIndex: 0, time: 25.0, text: "I don't know who to trust, no surprise" },
  { id: "lrc-1-1796734882914", lineIndex: 1, time: 30.78, text: "Everyone feels so far away from me" },
  { id: "lrc-2-1796734882914", lineIndex: 2, time: 33.12, text: "Heavy thoughts sift through dust and the lies" },
  { id: "lrc-3-1796734882914", lineIndex: 3, time: 38.71, text: "Trying not to break, but I'm so tired of this deceit" },
  { id: "lrc-4-1796734882914", lineIndex: 4, time: 42.46, text: "Every time I try to make myself get back up on my feet" },
  { id: "lrc-5-1796734882914", lineIndex: 5, time: 45.99, text: "All I ever think about is this" },
  { id: "lrc-6-1796734882914", lineIndex: 6, time: 48.13, text: "All the tiring time between" },
  { id: "lrc-7-1796734882914", lineIndex: 7, time: 50.1, text: "And how trying to put my trust in you" },
  { id: "lrc-8-1796734882914", lineIndex: 8, time: 52.41, text: "Just takes so much out of me" },
  { id: "lrc-9-1796734882914", lineIndex: 9, time: 54.14, text: "Take everything from the inside" },
  { id: "lrc-10-1796734882914", lineIndex: 10, time: 58.5, text: "And throw it all away" },
  { id: "lrc-11-1796734882914", lineIndex: 11, time: 63.13, text: "'Cause I swear for the last time" },
  { id: "lrc-12-1796734882914", lineIndex: 12, time: 66.28, text: "I won't trust myself with you" },
  { id: "lrc-13-1796734882914", lineIndex: 13, time: 70.68, text: "Tension is building inside, steadily" },
  { id: "lrc-14-1796734882914", lineIndex: 14, time: 75.98, text: "Everyone feels so far away from me" },
  { id: "lrc-15-1796734882914", lineIndex: 15, time: 78.5, text: "Heavy thoughts forcing their way out of me" },
  { id: "lrc-16-1796734882914", lineIndex: 16, time: 84.0, text: "Trying not to break, but I'm so tired of this deceit" },
  { id: "lrc-17-1796734882914", lineIndex: 17, time: 87.67, text: "Every time I try to make myself get back up on my feet" },
  { id: "lrc-18-1796734882914", lineIndex: 18, time: 91.4, text: "All I ever think about is this" },
  { id: "lrc-19-1796734882914", lineIndex: 19, time: 93.7, text: "All the tiring time between" },
  { id: "lrc-20-1796734882914", lineIndex: 20, time: 95.31, text: "And how trying to put my trust in you" },
  { id: "lrc-21-1796734882914", lineIndex: 21, time: 97.86, text: "Just takes so much out of me" },
  { id: "lrc-22-1796734882914", lineIndex: 22, time: 99.46, text: "Take everything from the inside" },
  { id: "lrc-23-1796734882914", lineIndex: 23, time: 104.51, text: "And throw it all away" },
  { id: "lrc-24-1796734882914", lineIndex: 24, time: 107.89, text: "'Cause I swear for the last time" },
  { id: "lrc-25-1796734882914", lineIndex: 25, time: 112.15, text: "I won't trust myself with you" },
  { id: "lrc-26-1796734882914", lineIndex: 26, time: 120.2, text: "I won't waste myself on you" },
  { id: "lrc-27-1796734882914", lineIndex: 27, time: 123.75, text: "You" },
  { id: "lrc-28-1796734882914", lineIndex: 28, time: 125.79, text: "You" },
  { id: "lrc-29-1796734882914", lineIndex: 29, time: 127.93, text: "Waste myself on you" },
  { id: "lrc-30-1796734882914", lineIndex: 30, time: 131.7, text: "You" },
  { id: "lrc-31-1796734882914", lineIndex: 31, time: 133.56, text: "You" },
  { id: "lrc-32-1796734882914", lineIndex: 32, time: 135.8, text: "I'll take everything from the inside" },
  { id: "lrc-33-1796734882914", lineIndex: 33, time: 142.49, text: "And throw it all away" },
  { id: "lrc-34-1796734882914", lineIndex: 34, time: 145.54, text: "'Cause I swear for the last time" },
  { id: "lrc-35-1796734882914", lineIndex: 35, time: 150.02, text: "I won't trust myself with you" },
  { id: "lrc-36-1796734882914", lineIndex: 36, time: 153.36, text: "Everything from the inside" },
  { id: "lrc-37-1796734882914", lineIndex: 37, time: 157.65, text: "And just throw it all away" },
  { id: "lrc-38-1796734882914", lineIndex: 38, time: 161.0, text: "'Cause I swear for the last time" },
  { id: "lrc-39-1796734882914", lineIndex: 39, time: 165.15, text: "I won't trust myself with you" },
  { id: "lrc-40-1796734882914", lineIndex: 40, time: 169.16, text: "You" },
  { id: "lrc-41-1796734882914", lineIndex: 41, time: 171.37, text: "You" }
];

const LRC_LINES = FTI_MARKERS_42.map((m) => ({ time: m.time, text: m.text }));

/** Переплетённые legacy-блоки (до repaired-seam, без trackMapVersion). */
const LEGACY_BLOCKS: PersistedTextBlock[] = [
  { id: "auto-block-0", name: "Verse 1", type: "verse", lineIndices: [0, 1, 2] },
  { id: "auto-block-1", name: "Pre-Chorus", type: "prechorus", lineIndices: [3, 4, 5, 6, 7, 8] },
  { id: "auto-block-2", name: "Chorus 1", type: "chorus", lineIndices: [9, 10, 11, 12] },
  { id: "auto-block-3", name: "Verse 2", type: "verse", lineIndices: [13, 14, 15] },
  { id: "auto-block-4", name: "Pre-Chorus", type: "prechorus", lineIndices: [16, 17, 18, 19, 20, 21] },
  { id: "auto-block-5", name: "Chorus 2", type: "chorus", lineIndices: [22, 23, 24, 25, 27, 28] },
  { id: "auto-block-6", name: "Bridge", type: "bridge", lineIndices: [26, 29, 30, 31] },
  { id: "auto-block-7", name: "Chorus 3", type: "chorus", lineIndices: [32, 33, 34, 35, 36, 37, 38, 39, 40, 41] }
];

function hasOverlap(indicesList: number[][]): boolean {
  const seen = new Set<number>();
  for (const arr of indicesList) {
    for (const idx of arr) {
      if (seen.has(idx)) { return true; }
      seen.add(idx);
    }
  }
  return false;
}

describe('Загрузка TrackMap v1.3 (FTI, 42 маркера)', () => {
  it('blockFirstLineSync: Chorus 2 [22,23,24,25], Bridge [26..31], версия и без пересечений', () => {
    const res = blockFirstLineSync(FTI_GENIUS, {
      lines: LRC_LINES, rawSynced: '', fetchedAt: 0,
    });
    const chorus2 = res.blocks.find((b) => b.name === 'Chorus 2');
    const bridge = res.blocks.find((b) => b.name === 'Bridge');
    expect(chorus2?.lineIndices).toEqual([22, 23, 24, 25]);
    expect(bridge?.lineIndices).toEqual([26, 27, 28, 29, 30, 31]);
    for (const b of res.blocks) {
      expect((b as PersistedTextBlock).trackMapVersion).toBe(TRACKMAP_VERSION);
    }
    expect(hasOverlap(res.blocks.map((b) => b.lineIndices))).toBe(false);
  });

  it('migrateTrackMapBlocks: legacy переплетённые блоки → migrated, континуально', () => {
    const mig = migrateTrackMapBlocks(LEGACY_BLOCKS, FTI_GENIUS, FTI_MARKERS_42);
    expect(mig).not.toBeNull();
    expect(mig?.migrated).toBe(true);
    const rebuilt = mig?.blocks ?? [];
    expect(rebuilt.find((b) => b.name === 'Chorus 2')?.lineIndices).toEqual([22, 23, 24, 25]);
    expect(rebuilt.find((b) => b.name === 'Bridge')?.lineIndices).toEqual([26, 27, 28, 29, 30, 31]);
    expect(hasOverlap(rebuilt.map((b) => b.lineIndices))).toBe(false);
    for (const b of rebuilt) {
      expect(b.trackMapVersion).toBe(TRACKMAP_VERSION);
    }
    const flat = rebuilt.flatMap((b) => b.lineIndices).sort((a, b) => a - b);
    expect(flat).toEqual(Array.from({ length: flat.length }, (_, i) => i));
  });

  it('migrateTrackMapBlocks: нет lyricsOriginalContent → no-source-for-offline-recompute', () => {
    const mig = migrateTrackMapBlocks(LEGACY_BLOCKS, null, FTI_MARKERS_42);
    expect(mig?.migrated).toBe(false);
    expect(mig?.reason).toBe('no-source-for-offline-recompute');
  });

  it('migrateTrackMapBlocks: актуальная версия → null', () => {
    const current = LEGACY_BLOCKS.map((b) => ({ ...b, trackMapVersion: TRACKMAP_VERSION }));
    expect(migrateTrackMapBlocks(current, FTI_GENIUS, FTI_MARKERS_42)).toBeNull();
  });
});
