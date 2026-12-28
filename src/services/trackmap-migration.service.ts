import { TRACKMAP_VERSION } from '../blocks/parser/block-taxonomy';
import { blockFirstLineSync } from './auto-lyrics.service';
import type { PersistedTextBlock, PersistedSyncMarker } from '../types/persistence.types';

export interface TrackMapMigrationResult {
  blocks: PersistedTextBlock[];
  migrated: boolean;
  reason: string;
}

/** Оффлайн-пересчёт blocksData для старых треков (без сети).
 *  Вызывается в track.loader Step 8 до loadImportedBlocks. */
export function migrateTrackMapBlocks(
  blocksData: PersistedTextBlock[] | null | undefined,
  lyricsOriginalContent: string | null | undefined,
  syncMarkers: PersistedSyncMarker[] | null | undefined,
): TrackMapMigrationResult | null {
  if (!blocksData || blocksData.length === 0) { return null; }
  const outdated = blocksData.some(
    (b) => typeof b.trackMapVersion !== 'number' || b.trackMapVersion < TRACKMAP_VERSION,
  );
  if (!outdated) { return null; }
  if (!lyricsOriginalContent || !Array.isArray(syncMarkers) || syncMarkers.length === 0) {
    return { blocks: blocksData, migrated: false, reason: 'no-source-for-offline-recompute' };
  }
  const lrcLines = syncMarkers
    .filter((m) => m && Number.isFinite(m.time) && typeof m.text === 'string')
    .map((m) => ({ time: m.time, text: m.text }));
  try {
    const res = blockFirstLineSync(lyricsOriginalContent, {
      lines: lrcLines, rawSynced: '', fetchedAt: 0,
    });
    const rebuilt = (res.blocks || []) as PersistedTextBlock[];
    if (rebuilt.length === 0) {
      return { blocks: blocksData, migrated: false, reason: 'rebuilt-empty' };
    }
    // Не ухудшаем покрытие: число замапленных строк не должно упасть
    const before = blocksData.reduce((s, b) => s + (b.lineIndices?.length ?? 0), 0);
    const after = rebuilt.reduce((s, b) => s + (b.lineIndices?.length ?? 0), 0);
    if (after < before) {
      return { blocks: blocksData, migrated: false, reason: `coverage-drop ${before}->${after}` };
    }
    for (const b of rebuilt) { b.trackMapVersion = TRACKMAP_VERSION; }
    return { blocks: rebuilt, migrated: true, reason: `recomputed v${TRACKMAP_VERSION} (${before}->${after} lines)` };
  } catch (e) {
    return { blocks: blocksData, migrated: false, reason: `error: ${String(e)}` };
  }
}
