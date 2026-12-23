/**
 * Upload Service — stateless upload helpers
 * F58-TC-002: Exact port from catalog-v2.js handleFileSelect + utilities
 * F59: Module-level uploadSession = source of truth
 */

import { buildLineMap } from '../sync/word-sync/line-map.builder';
import type { PersistedTextBlock, PersistedSyncMarker } from '../types/persistence.types';
import { isPersistedSyncMarkerArray, isPersistedTextBlockArray } from '../types/persistence.types';
import type { AlignmentResult } from '../sync/word-sync/types';
import type { StemDataEntry } from './idb.service';
import { fetchCoverArtAndUpdate } from './cover-art.service';
import { parseLrcString, lrcToMarkers } from './auto-lyrics.service';
import { useTrackStore } from '../stores/track.store';
import { loadTrack } from './track.actions';
import { showToast } from '../utils/notification';

// W6.2: Stem classification keywords (filename substring → stem slot)
// Instrumental is NEVER matched here — it's the file with NO stem keyword
// (because instrumentals are named after the track, not after a stem type)
const STEM_CLASSIFICATION_KEYWORDS: Readonly<Record<string, string[]>> = {
  vocals:  ['_vocals_', '_vocal', 'vocals', 'vocal', '_vox_', ' vox', 'lead_vox', 'lead_vocal'],
  drums:   ['drums', 'drum', 'drm'],
  bass:    ['bass', 'bass_'],
  keys:    ['keys', 'key_', '_key', 'piano', 'kys', 'synth'],
  guitar:  ['guitar', 'gtr', 'guit'],
  backing: ['back_voc', 'bgvoc', 'bvoc', 'backing_vocal', '_bv', 'bv_', 'back_vox', 'backing'],
  other:   ['_other_', '_other.', 'other_[mvsep'],  // W9-UX-005: 2-stem promote via promote block, not bare keyword
};

// Backing vocal patterns — if matched, it's NOT lead vocal even if 'vocal' substring present
const BACKING_VOCAL_PATTERNS = ['back_voc', 'bgvoc', 'bvoc', 'backing_vocal', '_bv', 'bv_', 'back_vox'];

/** Classify a filename into a stem slot using keyword matching. Returns null = instrumental */
export function classifyStemFromFilename(baseName: string): string | null {
  const lower = baseName.toLowerCase();

  // Check backing vocal FIRST — if matched, it's backing stem, not lead vocal
  const isBackingVocal = BACKING_VOCAL_PATTERNS.some(p => lower.includes(p));
  if (isBackingVocal) {return 'backing';}

  // Check all stem slots (including 'vocals')
  for (const [stemId, keywords] of Object.entries(STEM_CLASSIFICATION_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return stemId;
    }
  }
  return null; // No keyword match = instrumental
}

/**
 * P5: в ZIP-экспорте бэк лежит как `stems/Back.<ext>` (экспорт: backing → Back).
 * Файл из папки `stems/` — уже стем, а не имя трека, поэтому отдаём классификатору
 * 'backing'. Легаси `stems/backing.*` и раньше классифицировался по keyword.
 */
export function normalizeZipStemBaseName(rawBase: string, relPath: string): string {
  if (/(^|\/)stems\//i.test(relPath) && rawBase.trim().toLowerCase() === 'back') {
    return 'backing';
  }
  return rawBase;
}

/** W7.2: MVSEP bundles name the real instrumental with "instrum" in the filename. */
export function isExplicitInstrumentalName(baseName: string): boolean {
  return baseName.toLowerCase().includes('instrum');
}

export type ZipInstrumentalSlot = 'explicit' | 'residual' | 'other' | 'skip';

/**
 * Order-independent instrument slot resolution.
 * A residual file like "Artist - Title_other.mp3" must NOT steal the
 * instrumental slot when a real "Artist - Title_instrumental.mp3" exists
 * later in the ZIP. In that case it becomes an additional 'other' stem.
 */
export function resolveZipInstrumentalSlot(
  baseName: string,
  hasExplicitInstrumental: boolean,
  instrumentalAlreadySet: boolean,
): ZipInstrumentalSlot {
  if (isExplicitInstrumentalName(baseName)) {
    return (!instrumentalAlreadySet && hasExplicitInstrumental) ? 'explicit' : 'skip';
  }
  if (!instrumentalAlreadySet && !hasExplicitInstrumental) {return 'residual';}
  return 'other';
}

/** Normalize dashes in track titles: add spaces around unspaced separators */
function normalizeTitleDashes(title: string): string {
  // Left ≥3 letters, right ≥2 letters — avoids rock-n-roll, a-ha, dates
  return title.replace(
    /([A-Za-zА-Яа-яЁё]{3,})([-–—])([A-Za-zА-Яа-яЁё]{2,})/g,
    '$1 $2 $3'
  );
}

/**
 * Strip a trailing stem suffix from a filename-derived title, so the track is
 * named after the song, not after the stem file.
 *   "Linkin Park - Numb_other"        → "Linkin Park - Numb"
 *   "Artist - Title (vocals)"         → "Artist - Title"
 *   "Artist - Title_bass [mvsep.com]" → "Artist - Title"
 * Only a separator-delimited or bracketed stem token is removed, so ordinary
 * titles that merely end in a stem word (e.g. "Alicia Keys") stay intact.
 */
function stripStemSuffix(name: string): string {
  const original = name.trim();
  if (!original) {return original;}
  const STEM = '(?:other|vocals?|vox|backing[\\s_-]?vocals?|bgvoc|bvoc|bv|drums?|drm|bass|keys?|piano|synth|guitars?|gtr|guit|instrumental|instrum|acap+ella|lead[\\s_-]?vocal)';
  const stripped = original
    // drop trailing mvsep tags: "[mvsep.com]", "(mvsep.com)", "[mvsep]"
    .replace(/\s*[([]\s*mvsep(?:\.com)?\s*[)\]]\s*$/i, '')
    .trim()
    // "…_other" / "…-bass" / "…–vocals"
    .replace(new RegExp(`[\\s]*[-_\u2013\u2014][\\s]*${STEM}\\s*$`, 'i'), '')
    // "… (vocals)" / "…[drums]"
    .replace(new RegExp(`[\\s]*[\\[(]\\s*${STEM}\\s*[\\])]\\s*$`, 'i'), '')
    .trim();
  return stripped || original;
}

// Upload session types
export interface UploadSession {
  instrumental: File | null;
  vocal: File | null;
  lyrics: File | null;
  json: File | null;
  zip: File | null;
  parsedLyricsContent: string | null;
  jsonMarkers: PersistedSyncMarker[] | null;
  jsonTextBlocks: PersistedTextBlock[] | null;
  alignmentArtifact?: { name: string; data: AlignmentResult } | null;
  lyricsHash?: string | null;
  /** TC-COVER-01: Cover art URL restored from ZIP export */
  coverArtUrl?: string | null;
  /** TC-COVER-06: Cover art blob from ZIP for offline use */
  coverArtBlob?: Blob | null;
  /** TC-CBG-08: Custom background blob from ZIP */
  customBgBlob?: Blob;
  /** TC-COVER-01: Cover theme restored from ZIP export */
  coverTheme?: import('../types/cover-theme.types').CoverArtTheme | null;
  /** TC-LRC-05: Original lyrics with structural tags for LRC Picker */
  lyricsOriginalContent?: string | null;
  /** W6: Additional stems from ZIP (drums, bass, keys, etc.) */
  additionalStems?: Record<string, File> | null;
  /** W7: Override track title from ZIP filename (mvsep bundles) */
  overrideTitle?: string | null;
  /** TC-29-09: Block scenes metadata from ZIP export.json */
  jsonScenes?: Array<{
    blockIndex: number;
    lineIndex: number | null;
    blockId?: string;
    file: string;
    theme: import('../types/cover-theme.types').CoverArtTheme;
  }> | null;
}

function createFreshSession(): UploadSession {
  return {
    instrumental: null,
    vocal: null,
    lyrics: null,
    json: null,
    zip: null,
    parsedLyricsContent: null,
    jsonMarkers: null,
    jsonTextBlocks: null,
    additionalStems: null,  // W6: Initialize additional stems
    overrideTitle: null,  // W7: Initialize override title
  };
}

let uploadSession: UploadSession = createFreshSession();

function detachUploadSession(): UploadSession {
  const old = uploadSession;
  uploadSession = createFreshSession();
  return old;
}

// Upload file types
export type UploadFileType = 'instrumental' | 'vocal' | 'lyrics' | 'json' | 'zip';

/**
 * Read file as text
 */
export async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });
}

/**
 * Read file as ArrayBuffer
 */
export async function readFileAsArrayBuffer(file: File, onProgress?: (pct: number) => void): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as ArrayBuffer);
    reader.onerror = (e) => reject(e);
    reader.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Get base name from path
 */
export function getBaseNameFromPath(fullPath: string): string {
  if (!fullPath) {return '';}
  const lastSlashIndex = fullPath.lastIndexOf('/');
  return lastSlashIndex !== -1 ? fullPath.substring(lastSlashIndex + 1) : fullPath;
}

/**
 * Get file name without extension
 */
export function getFileNameWithoutExtension(fileName: string): string {
  if (!fileName) {return '';}
  const baseName = getBaseNameFromPath(fileName);
  const lastDotIndex = baseName.lastIndexOf('.');
  return lastDotIndex !== -1 ? baseName.substring(0, lastDotIndex) : baseName;
}

/**
 * Get file extension
 */
export function getFileExtension(fileName: string): string {
  if (!fileName) {return '';}
  const baseName = getBaseNameFromPath(fileName);
  const lastDotIndex = baseName.lastIndexOf('.');
  return lastDotIndex !== -1 ? baseName.substring(lastDotIndex + 1) : '';
}

/**
 * Check if file is an alignment artifact
 * Matches: alignment.json, *-alignment.json
 */
function isAlignmentFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  const baseName = getBaseNameFromPath(lower);
  return baseName === 'alignment.json' || baseName.endsWith('-alignment.json');
}

/**
 * Validate alignment artifact shape
 * Expected: { lines: Array, source: string, version: number }
 */
function isValidAlignmentArtifact(data: any): data is AlignmentResult {
  if (!data || typeof data !== 'object') {return false;}
  const hasLines = Array.isArray(data.lines);
  const hasSource = typeof data.source === 'string';
  const hasVersion = typeof data.version === 'number';
  return hasLines && hasSource && hasVersion;
}

/**
 * Show notification via window.showAppNotification
 */
export function showNotification(type: 'info' | 'success' | 'error', message: string): void {
  const w = window as any;
  if (w.showAppNotification) {
    w.showAppNotification(message, type);
  }
}

/**
 * Handle file selection — stateless, stores in uploadSession
 */

  // LYRICS-JSON-DROP: extract plain lyrics text from export.json (zip-export writes data.lyrics).
  // txt (already in parsedLyricsContent) wins; non-string lyrics ignored.
  export function extractExportJsonLyrics(data: any, current: string | null): string | null {
    if (data?.lyrics && typeof data.lyrics === 'string' && !current) {return data.lyrics;}
    return current;
  }

export async function handleFileSelect(
  type: UploadFileType,
  file: File,
  _fromZip = false
): Promise<void> {
  switch (type) {
    case 'instrumental':
      uploadSession.instrumental = file;
      // Безымянный тост не нужен: каталог + прогресс-полоса сами показывают результат
      break;

    case 'vocal':
      uploadSession.vocal = file;
      break;

    case 'lyrics':
      uploadSession.lyrics = file;
      const isRtf = file.name.toLowerCase().endsWith('.rtf') || file.type === 'application/rtf';
      try {
        const rawText = await readFileAsText(file);
        let processedText = rawText;
        if (isRtf) {
          try {
            const rtfService = (window as any).rtfService;
            if (rtfService?.parseRtf) {
              processedText = await rtfService.parseRtf(rawText);
              if (!processedText) {
                console.warn('UploadService: RTF parser returned empty content. Using raw text as fallback.');
                processedText = rawText;
              }
            }
          } catch (e) {
            console.error('UploadService: RTF parsing error, using raw text. Error:', e);
            processedText = rawText;
          }
        }
        uploadSession.parsedLyricsContent = processedText;
      } catch (e) {
        console.error('UploadService: Error reading lyrics file:', e);
        showNotification('error', '❌ Ошибка чтения файла лирики');
        uploadSession.lyrics = null;
        uploadSession.parsedLyricsContent = null;
      }
      break;

    case 'json':
      // Guard: skip alignment files - they are handled separately in ZIP processing
      if (isAlignmentFile(file.name)) {
        if (import.meta.env.DEV) {console.log('UploadService: Skipping alignment file in handleFileSelect:', file.name);}
        break;
      }
      uploadSession.json = file;
      try {
        const text = await readFileAsText(file);
        const data = JSON.parse(text);
        uploadSession.parsedLyricsContent = extractExportJsonLyrics(data, uploadSession.parsedLyricsContent);
        if (Array.isArray(data)) {
          // Validate markers array shape
          if (isPersistedSyncMarkerArray(data)) {
            uploadSession.jsonMarkers = data;
            uploadSession.jsonTextBlocks = [];
          } else {
            showNotification('error', '❌ JSON массив содержит некорректные маркеры');
            uploadSession.jsonMarkers = null;
            uploadSession.jsonTextBlocks = null;
          }
        } else if (data && Array.isArray(data.markers)) {
          // Validate markers array shape
          if (!isPersistedSyncMarkerArray(data.markers)) {
            showNotification('error', '❌ JSON поле markers содержит некорректные маркеры');
            uploadSession.jsonMarkers = null;
            uploadSession.jsonTextBlocks = null;
            break;
          }
          uploadSession.jsonMarkers = data.markers;
          
          // Validate textBlocks array shape if present
          if (data.textBlocks && Array.isArray(data.textBlocks)) {
            if (!isPersistedTextBlockArray(data.textBlocks)) {
              showNotification('error', '❌ JSON поле textBlocks содержит некорректные блоки');
              uploadSession.jsonTextBlocks = null;
              break;
            }
            uploadSession.jsonTextBlocks = data.textBlocks;
          } else {
            uploadSession.jsonTextBlocks = [];
          }
          // Extract lyricsHash for roundtrip word-sync compatibility
          if (data.lyricsHash && typeof data.lyricsHash === 'string') {
            uploadSession.lyricsHash = data.lyricsHash;
            if (import.meta.env.DEV) {console.log('[Upload] lyricsHash extracted from export.json:', data.lyricsHash.slice(0, 16) + '...');}
          }
          // TC-COVER-01: Extract cover art from ZIP metadata
          if (data.coverArtUrl && typeof data.coverArtUrl === 'string') {
            uploadSession.coverArtUrl = data.coverArtUrl;
          }
          if (data.coverTheme && typeof data.coverTheme === 'object') {
            uploadSession.coverTheme = data.coverTheme;
          }
          // TC-LRC-05: Restore original lyrics content with structural tags
          if (data.lyricsOriginalContent && typeof data.lyricsOriginalContent === 'string') {
            uploadSession.lyricsOriginalContent = data.lyricsOriginalContent;
          }
          // TC-29-09: Block scenes metadata
          if (data.scenes && Array.isArray(data.scenes)) {
            uploadSession.jsonScenes = data.scenes;
          }
        } else {
          if (!uploadSession.parsedLyricsContent) {
            showNotification('error', '❌ JSON должен содержать массив markers');
            uploadSession.jsonMarkers = null;
            uploadSession.jsonTextBlocks = null;
          }
        }
      } catch (e) {
        console.error('UploadService: JSON parse error:', e);
        showNotification('error', '❌ Некорректный JSON файл');
        uploadSession.jsonMarkers = null;
        uploadSession.jsonTextBlocks = null;
      }
      break;

    case 'zip':
      uploadSession.zip = file;
      break;
  }
}

/**
 * Clear specific file type from upload session
 */
export function clearFile(type: UploadFileType): void {
  uploadSession[type] = null;
  if (type === 'lyrics') {
    uploadSession.parsedLyricsContent = null;
  }
  if (type === 'json') {
    uploadSession.jsonMarkers = null;
    uploadSession.jsonTextBlocks = null;
  }
}

/**
 * Reset entire upload session
 */
export function resetUploadSession(): void {
  uploadSession = createFreshSession();
}

/**
 * Check if instrumental is present (minimum requirement for save)
 */
export function canSave(): boolean {
  return uploadSession.instrumental !== null;
}

/**
 * Get track title from instrumental file name
 */
export function getTrackTitle(): string | null {
  const instrumental = uploadSession.instrumental;
  if (!instrumental) {return null;}
  return getFileNameWithoutExtension(instrumental.name);
}

/**
 * Save track to database — strict exact port from legacy
 * F58-TC-005v2: All 5 corrections from 007 included
 */
export async function saveTrack(): Promise<void> {
  const w = window as any;

  if (!uploadSession.instrumental) {
    console.error('💾 CatalogV2: Отмена сохранения - инструментал отсутствует.');
    showNotification('error', '❌ Выберите инструментальную дорожку');
    return;
  }

  const session = detachUploadSession();

  // ── lrclib word sync: auto-attach word timings for a newly uploaded track ──
  // Only when the upload already carries lyrics: hash the same raw source the
  // loader uses (lyricsOriginalContent || lyrics), else the verdict is stale.
  if (!session.alignmentArtifact && session.instrumental && session.parsedLyricsContent) {
    try {
      const rawTitle = session.overrideTitle?.trim()
        || getFileNameWithoutExtension(session.instrumental.name);
      const { parseTitleToArtistTrack } = await import('./auto-lyrics.service');
      const { ensureLrclibWordSync } = await import('./lrclib-word-alignment.service');
      const { artist, track } = parseTitleToArtistTrack(rawTitle);
      if (artist && track) {
        const artifact = await ensureLrclibWordSync({
          artist,
          title: track,
          hashSourceLyrics: session.lyricsOriginalContent || session.parsedLyricsContent,
          audioSource: session.vocal ? 'vocal-stem' : 'instrumental',
          existingAlignment: null, // !session.alignmentArtifact guard above guarantees no existing artifact
        });
        if (artifact) {
          session.alignmentArtifact = { name: 'alignment.json', data: artifact };
          session.lyricsHash = artifact.lyricsHash;
        }
      }
    } catch (err) {
      console.warn('[Upload] lrclib word alignment skipped:', (err as Error)?.message);
    }
  }

  // cancelUpload before branch split — exact legacy order


  try {
    // Read instrumental + vocals — parallel (TC-003)
    const [instrumentalData, vocalsResult] = await Promise.all([
      readFileAsArrayBuffer(session.instrumental!),
      session.vocal
        ? readFileAsArrayBuffer(session.vocal).then(d => ({ data: d, type: session.vocal!.type }))
        : Promise.resolve(null),
    ]);
    const instrumentalType = session.instrumental!.type;
    const trackTitle = session.overrideTitle?.trim()
      || getFileNameWithoutExtension(session.instrumental!.name);
    let vocalsData: ArrayBuffer | null = vocalsResult?.data ?? null;
    let vocalsType: string | null = vocalsResult?.type ?? null;

    // Read lyrics — exact null defaults
    let lyricsOriginalContent: string | null = null;
    let lyricsFileName: string | null = null;
    if (session.lyrics) {
      lyricsFileName = session.lyrics.name;
      lyricsOriginalContent = session.parsedLyricsContent
        || await readFileAsText(session.lyrics);
    }

    // Read json — exact contract parity: the read stays (legacy behaviour),
    // the values themselves are unused as in legacy.
    if (session.json) {
      await readFileAsText(session.json);
    }

    // Build trackData — EXACT LEGACY SCHEMA
    const trackData: any = {
      id: Date.now(),
      title: trackTitle,
      instrumentalData,
      instrumentalType,
      vocalsData,
      vocalsType,
      lyricsFileName,
      dateAdded: new Date().toISOString(),
      lyricsOriginalContent: session.parsedLyricsContent || lyricsOriginalContent,
      blocksData: Array.isArray(session.jsonTextBlocks) ? session.jsonTextBlocks : [],
      lyrics: session.parsedLyricsContent || lyricsOriginalContent,
      lastModified: new Date().toISOString(),
      syncMarkers: Array.isArray(session.jsonMarkers) ? session.jsonMarkers : [],
    };

    // ─── LRC Auto-Sync: parse LRC locally, save clean lyrics + valid markers ───
    // If parsedLyricsContent is LRC format AND no JSON markers from export.json,
    // parse it locally to produce clean display text and timestamped markers.
    // This prevents the INDEX MISMATCH bug where _processLyrics strips empty lines
    // but markers still reference pre-strip line numbers.
    const isLrcContent = session.parsedLyricsContent && /\d{2}:\d{2}[.:]\d{2,3}/.test(session.parsedLyricsContent);

    if (isLrcContent) {
      try {
        const lrcResult = parseLrcString(session.parsedLyricsContent!);
        const { markers: lrcMarkers, lyricsLines } = lrcToMarkers(lrcResult);

        // Overwrite lyrics with clean display text (no timestamps, no empty lines)
        trackData.lyrics = lyricsLines.join('\n');
        // Keep original LRC for future migration needs
        // trackData.lyricsOriginalContent already set to raw LRC above
        // Only overwrite markers if no JSON markers from export.json
        // (JSON markers are usually user-verified and higher quality)
        if (!Array.isArray(session.jsonMarkers) || session.jsonMarkers.length === 0) {
          trackData.syncMarkers = lrcMarkers;
          trackData.blocksData = []; // No blocks without Genius text
          if (import.meta.env.DEV) {console.log(
            `[AutoLyrics] LRC parsed locally: ${lyricsLines.length} clean lines, ${lrcMarkers.length} markers`
          );}
        } else {
          if (import.meta.env.DEV) {console.log(
            `[AutoLyrics] LRC detected but JSON markers present (${session.jsonMarkers.length}). Keeping JSON markers.`
          );}
        }
        // Mark as processed — prevents double-parsing in loadTrack()
        trackData.dataVersion = 2;
      } catch (e) {
        console.warn('[AutoLyrics] LRC parse failed, saving raw:', e);
      }
    }

    // TC-COVER-01: Save cover art to IDB if present in ZIP
    if (session.coverArtUrl) {
      trackData.coverArtUrl = session.coverArtUrl;
    }
    // TC-COVER-06: Save cover art blob to IDB for offline use
    if (session.coverArtBlob) {
      trackData.coverArtBlob = session.coverArtBlob;
    }
    // TC-CBG-08: Custom background + theme extraction
    if (session.customBgBlob) {
      trackData.customBgBlob = session.customBgBlob;
      try {
        const { extractThemeFromBlob } = await import('../services/cover-art.service');
        const theme = await extractThemeFromBlob(session.customBgBlob);
        if (theme) {trackData.customBgTheme = theme;}
      } catch (e) {
        console.warn('[Upload] Custom bg theme extraction failed:', e);
      }
    }
    if (session.coverTheme) {
      trackData.coverTheme = session.coverTheme;
    }
    // TC-LRC-05: Save original lyrics content for LRC Picker
    if (session.lyricsOriginalContent) {
      trackData.lyricsOriginalContent = session.lyricsOriginalContent;
    }

    // Add alignment data if present
    if (session.alignmentArtifact) {
      trackData.alignmentData = session.alignmentArtifact.data;
      // Build and persist lineMap for cache verdict compatibility
      const lyrics = session.parsedLyricsContent || '';
      if (lyrics) {
        const { lineMap } = buildLineMap(lyrics);
        trackData.lineMap = lineMap;
      }
      // Persist lyricsHash from export.json for roundtrip compatibility
      if (session.lyricsHash) {
        trackData.lyricsHash = session.lyricsHash;
      }
    }

    // Save to IDB
    const savedTrack = await w.idbService.saveTrack(trackData);

    // W6: Save additional stems to IDB — parallel with concurrency 2 (TC-003)
    if (session.additionalStems && Object.keys(session.additionalStems).length > 0) {
      const stemsData: Record<string, StemDataEntry> = {};
      const stemEntries = Object.entries(session.additionalStems);
      // Batch in chunks of 2 to avoid OOM on MBP 2013
      for (let i = 0; i < stemEntries.length; i += 2) {
        const batch = stemEntries.slice(i, i + 2);
        const results = await Promise.all(
          batch.map(async ([stemId, file]) => {
            const data = await readFileAsArrayBuffer(file);
            return { stemId, data, type: file.type };
          })
        );
        for (const r of results) {
          stemsData[r.stemId] = { data: r.data, type: r.type };
        }
      }
      await w.idbService.updateTrackField(savedTrack.id, { stemsData, stemsMode: true });
      // Patch the in-memory savedTrack so trackCatalog gets stemsData too
      savedTrack.stemsData = stemsData;
      savedTrack.stemsMode = true;
      if (import.meta.env.DEV) {console.log(`[Upload] W6: saved ${Object.keys(stemsData).length} additional stems to IDB`);}
    }

    // Sync to trackCatalog.tracks — dedup guard (TC-004)
    if (w.trackCatalog?.tracks) {
      if (!w.trackCatalog.tracks.find((t: any) => t.id === savedTrack.id)) {
        w.trackCatalog.tracks.push(savedTrack);
      }
    }

    // TC-COVER-01: Skip API if cover art restored from ZIP
    if (session.coverArtBlob || session.coverArtUrl) {
      if (import.meta.env.DEV) {console.log('[CoverArt] Restored from ZIP (skip API)');}
      // Apply theme synchronously
      if (session.coverTheme) {
        useTrackStore.getState().setCurrentCoverTheme?.(session.coverTheme);
      }
    } else {
      fetchCoverArtAndUpdate(savedTrack.id, trackTitle).catch(err => {
        console.warn('[CoverArt] fetch failed:', err);
      });
    }

    // Load lyrics — EXACT: 3 args with trackDuration
    if (w.lyricsDisplay && savedTrack.lyrics) {
      const trackDuration = savedTrack.duration || (w.audioEngine?.duration || 0);
      w.lyricsDisplay.loadLyrics(savedTrack.lyrics, trackDuration, false);
    }

    // Set markers — exact try/catch from legacy
    try {
      if (savedTrack.syncMarkers?.length > 0 && w.markerManager) {
        w.markerManager.setMarkers(savedTrack.syncMarkers);
      }
    } catch (e) {
      console.warn('Не удалось применить маркеры из JSON сразу:', e);
    }

    // JSON branch — exact try/catch + exact order
    const hasJsonMarkers = Array.isArray(savedTrack?.syncMarkers)
      && savedTrack.syncMarkers.length > 0;

    if (hasJsonMarkers) {
      try {
        if (w.markerManager?.updateMarkerColors) {
          w.markerManager.updateMarkerColors();
        }
        if (
          w.lyricsDisplay &&
          Array.isArray(w.lyricsDisplay.textBlocks) &&
          w.lyricsDisplay.textBlocks.length > 0
        ) {
          if (typeof w.lyricsDisplay.activateRehearsalDisplay === 'function') {
            w.lyricsDisplay.activateRehearsalDisplay();
          }
        }
        document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'track-import' } }));
      } catch (e) {
        console.warn('Ошибка при применении JSON маркеров:', e);
      }
      // Dispatch track-saved so CatalogLayout can open lyrics modal if needed
      const hasLyrics = !!(savedTrack.lyrics);
      document.dispatchEvent(new CustomEvent('track-saved', {
        detail: { trackId: savedTrack.id, title: savedTrack.title, hasJson: true, hasLyrics }
      }));
      return;
    }

    // Non-JSON branch — delegate to legacy block editor tail
    
    const hasLyrics = !!(session.lyrics || session.parsedLyricsContent);
    document.dispatchEvent(new CustomEvent('track-saved', {
      detail: {
        trackId: savedTrack.id,
        title: savedTrack.title,
        hasLyrics,
      }
    }));
    
    // ═══ TC-FLOW-01: lrclib-зависимая логика без автооткрытия редакторов ═══
    if (hasLyrics && savedTrack.id) {
      import('./auto-lyrics.service').then(async ({ shouldSkipEditorsForTrack, waitForCache }) => {
        // Если auto-sync уже применился — ничего не делаем
        if (shouldSkipEditorsForTrack(savedTrack.id)) {
          if (import.meta.env.DEV) {
            if (import.meta.env.DEV) {console.log('[AutoLyrics] Block Editor skipped in saveTrack — auto-sync applied for track', savedTrack.id);}
          }
          return;
        }

        // Ждём lrclib максимум 5 секунд
        const title = savedTrack.title || '';
        const lrcResult = title ? await waitForCache(title, 5000) : null;

        if (lrcResult) {
          // lrclib нашёл данные — трек уже получит auto-sync через UploadPanel
          if (import.meta.env.DEV) {
            if (import.meta.env.DEV) {console.log('[TC-FLOW] lrclib data cached for', title, '— no editor needed');}
          }
          return;
        }

        // lrclib не нашёл — открываем sync editor
        if (import.meta.env.DEV) {
          if (import.meta.env.DEV) {console.log('[TC-FLOW] lrclib NOT found for', title, '— opening sync editor');}
        }
        const trackIndex = useTrackStore.getState().tracksMeta
          .findIndex(t => String(t.id) === String(savedTrack.id));
        if (trackIndex >= 0) {
          loadTrack(trackIndex, { autoplay: false, openSyncEditor: true });
        }
      }).catch(() => {
        // fallback — ничего не открываем, трек в каталоге
      });
    }

  } catch (err: any) {
    console.error('💾 saveTrack error:', err);
    showNotification('error', `❌ Ошибка сохранения: ${err.message}`);
    // RE-THROW: вызывающие (ZIP-флоу, UploadPanel) должны знать, что трек НЕ сохранён —
    // иначе ZIP показывал «успешно распакован» при провалившемся сохранении (IDB blocked).
    throw err;
  }
}

/**
 * Handle ZIP file selection — exact port without legacy DOM dependencies
 * F58-TC-007: Calls TS handleFileSelect + saveTrack
 */
export async function handleZipFileSelect(file: File, onProgress?: (pct: number) => void): Promise<void> {
  try {
    // ⚡ TC-BUG-02: Очищаем стемы перед каждым ZIP — предотвращает "stem slot already taken"
    // при повторной загрузке до вызова saveTrack()
    uploadSession.additionalStems = null;
    // W7: Capture ZIP filename for overrideTitle (mvsep bundles)
    const zipFileName = file.name;
    // ⚡ macOS AppleDouble metadata («._foo.zip») и прочий мусор вместо архива
    if (file.name.startsWith('._')) {
      const realName = file.name.replace(/^\.(_)/, '');
      throw new Error(
        `«${realName}» — это скрытый служебный файл macOS (начинается с «._»), а не архив. Выбери настоящий ZIP — тот в десятки раз больше по размеру.`
      );
    }
    if (file.size < 22) {
      throw new Error(`«${file.name}» — файл слишком мал (${file.size} Б), это не ZIP-архив.`);
    }
    const zipHead = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const isZipSignature = zipHead.length === 4
      && zipHead[0] === 0x50 && zipHead[1] === 0x4B
      && ((zipHead[2] === 0x03 && zipHead[3] === 0x04)
        || (zipHead[2] === 0x05 && zipHead[3] === 0x06)
        || (zipHead[2] === 0x07 && zipHead[3] === 0x08));
    if (!isZipSignature) {
      throw new Error(`«${file.name}» — расширение .zip, но внутри не архив. Скачай архив заново и попробуй ещё раз.`);
    }
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(
      await readFileAsArrayBuffer(file, (pct) => onProgress?.(Math.round(pct * 0.30)))
    );
    onProgress?.(33);

    let instrumentalFile: File | null = null;
    let vocalFile: File | null = null;
    let lyricsFile: File | null = null;
    let jsonFile: File | null = null;
    let alignmentArtifact: { name: string; data: any } | null = null;

    const entries: Array<{ name: string; zipEntry: any }> = [];

    zip.forEach((relativePath: string, zipEntry: any) => {
      if (zipEntry.dir) {return;}
      if (relativePath.includes('__MACOSX/')) {return;}
      if (relativePath.split('/').pop()?.startsWith('._')) {return;}
      entries.push({ name: relativePath, zipEntry });
    });

    // W6.1: Two-pass audio classification — collect first, then classify with priorities
    const audioFiles: Array<{ file: File; baseNameNoExt: string }> = [];
    let processedEntries = 0;
    const totalEntries = entries.length || 1;

    for (const { name, zipEntry } of entries) {
      const ext = getFileExtension(name);
      const isAudio = ['mp3','wav','ogg','flac','aac','m4a'].includes(ext);
      const isLyrics = ['lrc','rtf'].includes(ext) || (ext === 'txt' && !name.match(/readme|info|about|notes?|help/i));
      const isJson = ext === 'json';

      if (isAudio) {
        const buffer = await zipEntry.async('arraybuffer');
        const mimeMap: Record<string, string> = {
          mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
          flac: 'audio/flac', aac: 'audio/aac', m4a: 'audio/mp4',
        };
        const mime = mimeMap[ext] || 'audio/mpeg';
        const audioFile = new File([buffer], getBaseNameFromPath(name), { type: mime });
        const baseNameNoExt = normalizeZipStemBaseName(
          getFileNameWithoutExtension(getBaseNameFromPath(name)), name);
        audioFiles.push({ file: audioFile, baseNameNoExt });
      }

      if (isLyrics && !lyricsFile) {
        const text = await zipEntry.async('string');
        lyricsFile = new File([text], getBaseNameFromPath(name), { type: 'text/plain' });
      }

      if (isJson) {
        // Check alignment first — independent of jsonFile guard
        if (isAlignmentFile(name)) {
          try {
            const text = await zipEntry.async('string');
            const parsed = JSON.parse(text);
            if (isValidAlignmentArtifact(parsed)) {
              alignmentArtifact = { name: getBaseNameFromPath(name), data: parsed };
              if (import.meta.env.DEV) {console.log('[Upload] alignment artifact found:', name);}
            } else {
              console.warn('[Upload] alignment file invalid shape:', name);
            }
          } catch (e) {
            console.warn('[Upload] alignment file parse error:', name);
          }
        } else if (!jsonFile) {
          // Only take first non-alignment JSON as markers file
          const text = await zipEntry.async('string');
          jsonFile = new File([text], getBaseNameFromPath(name), { type: 'application/json' });
        }
      }

      processedEntries++;
      onProgress?.(33 + Math.round((processedEntries / totalEntries) * 37));
    }

    // W7.2/W6.2: decide once whether the ZIP has an explicit instrumental.
    // Without this pre-scan, a residual "_other" earlier in the archive could
    // claim the instrumental slot and silently drop the real instrumental.
    const hasExplicitInstrumental = audioFiles.some((entry) =>
      isExplicitInstrumentalName(entry.baseNameNoExt));

    // W6.2: Residual classification — file with NO stem keyword = instrumental
    // Logic: instrumentals are named after the track (e.g., "Linkin Park - In the End"),
    //        they never have stem keywords like "drums", "vocals", "bass" etc.
    //        So the unmatched file is naturally the instrumental.
    for (const { file, baseNameNoExt } of audioFiles) {
      const stemSlot = classifyStemFromFilename(baseNameNoExt);

      if (stemSlot === 'vocals') {
        // Lead vocal — primary slot
        if (!vocalFile) {
          vocalFile = file;
          if (import.meta.env.DEV) {console.log(`[Upload] W6.2: classified as vocal ← ${file.name}`);}
        } else {
          if (!uploadSession.additionalStems) {uploadSession.additionalStems = {};}
          if (!uploadSession.additionalStems['backing']) {
            uploadSession.additionalStems['backing'] = file;
            if (import.meta.env.DEV) {console.log(`[Upload] W6.2: vocal slot taken → backing ← ${file.name}`);}
          } else {
            console.warn(`[Upload] W6.2: vocal+backing taken, skipping: ${file.name}`);
          }
        }
      } else if (stemSlot) {
        // Stem slot (drums, bass, keys, guitar, backing)
        if (!uploadSession.additionalStems) {uploadSession.additionalStems = {};}
          if (!uploadSession.additionalStems[stemSlot]) {
            uploadSession.additionalStems[stemSlot] = file;
            if (import.meta.env.DEV) {console.log(`[Upload] W6.2: classified stem: ${stemSlot} ← ${file.name}`);}
        } else {
          console.warn(`[Upload] W6.2: stem slot '${stemSlot}' already taken, skipping: ${file.name}`);
        }
      } else {
        // No keyword match = residual / explicit-instrumental block
        const slot = resolveZipInstrumentalSlot(
          baseNameNoExt,
          hasExplicitInstrumental,
          !!instrumentalFile,
        );

        if (slot === 'explicit') {
          // W7.2: the real instrumental wins even if a residual file was seen earlier.
          instrumentalFile = file;
          uploadSession.overrideTitle = normalizeTitleDashes(zipFileName
            .replace(/\.zip$/i, '')
            .replace(/\.(flac|mp3|wav|aac|m4a|ogg)$/i, '')
            .trim());
          if (import.meta.env.DEV) {console.log(`[Upload] W7.2: mvsep instrum detected, title="${uploadSession.overrideTitle}" ← ${file.name}`);}
          // W11: fire-and-forget lrclib prefetch (параллельно с загрузкой аудио)
          const _prefetchTitle = uploadSession.overrideTitle;
          if (_prefetchTitle) {
            import('./auto-lyrics.service').then(({ prefetch }) => {
              if (import.meta.env.DEV) {console.log('[W11] prefetch called, title:', _prefetchTitle);}
              prefetch(_prefetchTitle);
            }).catch(() => {});
          }
        } else if (slot === 'residual') {
          // True instrumental (no stem keyword, no 'instrum' in name)
          instrumentalFile = file;
          if (import.meta.env.DEV) {console.log(`[Upload] W6.2: classified as instrumental (no stem keyword) ← ${file.name}`);}
          // TC-ZIP-06 + BUGFIX: the instrumental here can be a residual stem file
          // (e.g. "Artist - Title_other.mp3"). Strip the trailing stem suffix so the
          // track is titled after the song, not after the stem file.
          const rawTitle = getFileNameWithoutExtension(file.name);
          const cleanTitle = stripStemSuffix(rawTitle);
          if (!uploadSession.overrideTitle) {
            if (cleanTitle && (cleanTitle.includes(' - ') || cleanTitle.includes(' – '))) {
              uploadSession.overrideTitle = normalizeTitleDashes(cleanTitle);
              if (import.meta.env.DEV) {console.log(`[Upload] TC-ZIP-06: overrideTitle from file: "${uploadSession.overrideTitle}" ← "${rawTitle}"`);}
            } else {
              uploadSession.overrideTitle = normalizeTitleDashes(zipFileName.replace(/\.zip$/i, '').trim());
              if (import.meta.env.DEV) {console.log(`[Upload] TC-ZIP-06: overrideTitle from ZIP: "${uploadSession.overrideTitle}" ← "${rawTitle}"`);}
            }
          }
          // TC-ZIP-05: fire-and-forget lrclib prefetch for 2-stem ZIP (no 'instrum' in name)
          const _pfTitle = uploadSession.overrideTitle || cleanTitle;
          if (_pfTitle) {
            import('./auto-lyrics.service').then(({ prefetch }) => {
              if (import.meta.env.DEV) {console.log('[W11] prefetch called (2-stem), title:', _pfTitle);}
              prefetch(_pfTitle);
            }).catch(() => {});
          }
        } else if (slot === 'other') {
          // Residual "_other" in a bundle WITH a real instrumental → keep it as
          // an additional stem instead of dropping it or stealing the main slot.
          if (!uploadSession.additionalStems) {uploadSession.additionalStems = {};}
          if (!uploadSession.additionalStems['other']) {
            uploadSession.additionalStems['other'] = file;
            if (import.meta.env.DEV) {console.log(`[Upload] W6.2: unclassified → other ← ${file.name}`);}
          } else {
            console.warn(`[Upload] W6.2: 'other' slot already taken, skipping: ${file.name}`);
          }
        }
        // 'skip' — duplicate explicit instrumental, nothing to do
      }
    }

    // W9-UX-005: 2-stem ZIP (vocal + other) → promote 'other' → instrumental
    // Guard: only promote when there's exactly 1 additional stem ('other') AND vocal exists
    if (!instrumentalFile && vocalFile && uploadSession.additionalStems) {
      const stemKeys = Object.keys(uploadSession.additionalStems);
      if (stemKeys.length === 1 && stemKeys[0] === 'other') {
        instrumentalFile = uploadSession.additionalStems['other'];
        delete uploadSession.additionalStems['other'];

        // Clean overrideTitle from vocal filename (FM-1 guard: vocalFile exists here)
        if (!uploadSession.overrideTitle) {
          const vocalName = getFileNameWithoutExtension(vocalFile.name);
          const cleanTitle = vocalName
            .replace(/[_-]vocals?[_-]?(?:\[mvsep\.com\])?/gi, '')
            .replace(/\[mvsep\.com\]/gi, '')
            .replace(/\s+/g, ' ')
            .trim();
          // Если vocal filename содержит MVSEP-таймстамп (14 цифр в начале) —
          // cleanTitle это машинный хэш, а не название. Берём из ZIP.
          const isMvsepHash = /^\d{14}/.test(vocalName);
          uploadSession.overrideTitle = normalizeTitleDashes(
            (!isMvsepHash && cleanTitle)
              ? cleanTitle
              : zipFileName.replace(/\.zip$/i, '').trim()
          );
        }

        // W11 lrclib prefetch (TC-ZIP-05 mirror for promoted 2-stem tracks)
        const _promoteTitle = uploadSession.overrideTitle || getFileNameWithoutExtension(instrumentalFile.name);
        if (_promoteTitle) {
          import('./auto-lyrics.service').then(({ prefetch }) => {
            if (import.meta.env.DEV) {console.log('[W11] prefetch called (2-stem promote), title:', _promoteTitle);}
            prefetch(_promoteTitle);
          }).catch(() => {});
        }

        if (import.meta.env.DEV) {console.log(`[Upload] W9-UX-005: promoted 'other' → instrumental, title="${uploadSession.overrideTitle}"`);}
      }
    }

    if (!instrumentalFile) {
      showNotification('error', '❌ В ZIP архиве не найдена инструментальная дорожка');
      return;
    }

    // Populate session via TS handleFileSelect
    // W6.2 fix: preserve additionalStems across session reset
    // W7: Also preserve overrideTitle
    const preservedStems = uploadSession.additionalStems;
    const preservedTitle = uploadSession.overrideTitle;
    uploadSession = createFreshSession();
    uploadSession.additionalStems = preservedStems;
    uploadSession.overrideTitle = preservedTitle;

    await handleFileSelect(instrumentalFile.name.split('.').pop() === 'json'
      ? 'json' : 'instrumental', instrumentalFile, true);

    if (vocalFile) {await handleFileSelect('vocal', vocalFile, true);}
    if (lyricsFile) {await handleFileSelect('lyrics', lyricsFile, true);}
    if (jsonFile) {await handleFileSelect('json', jsonFile, true);}

    // Attach alignment artifact if found
    if (alignmentArtifact) {
      uploadSession.alignmentArtifact = alignmentArtifact;
    }

    // TC-COVER-06-FIX: Extract cover art file from ZIP (offline-ready)
    // Must be here — zip object is only available in handleZipFileSelect scope
    // V-1: glob search — case-insensitive, multiple common names
    const COVER_NAMES = ['cover', 'folder', 'artwork', 'front'];
    const COVER_EXTS = ['.jpg', '.jpeg', '.png'];
    const coverEntry = Object.values(zip.files).find((entry: any) => {
      if (entry.dir) {return false;}
      const name = entry.name.toLowerCase().replace(/.*\//, '');
      const dot = name.lastIndexOf('.');
      if (dot === -1) {return false;}
      const base = name.slice(0, dot);
      const ext = name.slice(dot);
      return COVER_NAMES.some(cn => base === cn) && COVER_EXTS.some(ce => ext === ce);
    });
    if (coverEntry) {
      try {
        const ab = await coverEntry.async('arraybuffer');
        const name = (coverEntry as any).name?.toLowerCase() || '';
        const isPng = name.endsWith('.png');
        const coverBlob = new Blob([ab], { type: isPng ? 'image/png' : 'image/jpeg' });
        uploadSession.coverArtBlob = coverBlob;
        if (import.meta.env.DEV) {console.log('[CoverArt] Extracted from ZIP:', coverBlob.type, Math.round(coverBlob.size / 1024) + 'KB');}
      } catch (e) {
        console.warn('[Upload] Failed to extract cover art from ZIP:', e);
      }
    }

      // TC-CBG-08: Extract custom background from ZIP
      const bgFolder = zip.folder('backgrounds');
      if (bgFolder) {
        const bgEntries: Array<{ path: string; file: any }> = [];
        bgFolder.forEach((path: string, file: any) => {
          if (!file.dir) {bgEntries.push({ path, file });}
        });
        if (bgEntries.length > 0) {
          try {
            const first = bgEntries[0];
            const ab = await first.file.async('arraybuffer');
            const isPng = first.path.toLowerCase().endsWith('.png');
            uploadSession.customBgBlob = new Blob([ab], {
              type: isPng ? 'image/png' : 'image/jpeg',
            });
            if (import.meta.env.DEV) {console.log('[CustomBg] Extracted from ZIP:', Math.round(ab.byteLength / 1024) + 'KB');}
          } catch (e) {
            console.warn('[Upload] Failed to extract custom bg:', e);
          }
        }
      }

    // TC-29-09: Capture scenes before detachUploadSession() inside saveTrack()
    const sessionScenes = uploadSession.jsonScenes;

    onProgress?.(75);
    // TC-BUG-IDB: saveTrack сам показывает тост ошибки и пробрасывает её —
    // глотаем здесь (return), чтобы не спамить вторым тостом и не показывать «успех»
    try {
      await saveTrack();
    } catch {
      return;
    }
    onProgress?.(85);

    // ── TC-29-09: Import block scenes from ZIP ──
    let importedCount = 0;
    if (sessionScenes && sessionScenes.length > 0) {
      try {
        const { saveScene } = await import('./idb.service');
        const { resizeImage } = await import('../utils/image-resize');
        const savedTrack = (window as any).trackCatalog?.tracks?.[
          (window as any).trackCatalog?.tracks?.length - 1
        ];
        const newTrackId = savedTrack?.id;

        if (newTrackId) {
          let importedScenes = 0;
          const totalScenes = sessionScenes.length || 1;
          for (const sceneMeta of sessionScenes) {
            try {
              const sceneZipEntry = zip.file(sceneMeta.file);
              if (!sceneZipEntry) {
                console.warn(`[SceneImport] File not found in ZIP: ${sceneMeta.file}`);
                continue;
              }
              const ab = await sceneZipEntry.async('arraybuffer');
              const isPng = sceneMeta.file.toLowerCase().endsWith('.png');
              const rawBlob = new Blob([ab], { type: isPng ? 'image/png' : 'image/jpeg' });

              // Resize — same as manual upload (max 1920px)
              const resized = await resizeImage(rawBlob);

              const sceneId = sceneMeta.lineIndex != null
                ? `${newTrackId}_${sceneMeta.blockIndex}_${sceneMeta.lineIndex}`
                : `${newTrackId}_${sceneMeta.blockIndex}`;

              await saveScene({
                id: sceneId,
                trackId: newTrackId,
                blockIndex: sceneMeta.blockIndex,
                lineIndex: sceneMeta.lineIndex ?? null,
                blockId: sceneMeta.blockId,
                blob: resized,
                theme: sceneMeta.theme,
                addedAt: new Date().toISOString(),
              });
              importedCount++;
              importedScenes++;
            } catch (sceneErr) {
              console.warn(`[SceneImport] Failed: block=${sceneMeta.blockIndex} line=${sceneMeta.lineIndex}`, sceneErr);
            }
            onProgress?.(85 + Math.round((importedScenes / totalScenes) * 14));
          }
          if (import.meta.env.DEV) {console.log(`[SceneImport] Imported ${importedCount}/${sessionScenes.length} scenes for trackId=${newTrackId}`);}

          // Trigger scene reload — preload ran before import completed
          if (importedCount > 0) {
            document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'scene-crud' } }));
          }
        }
      } catch (sceneImportErr) {
        console.warn('[SceneImport] Scene import failed:', sceneImportErr);
        // Non-critical — track is already saved
      }
    }

  } catch (err: any) {
    console.error('handleZipFileSelect error:', err);
    // ОДИНОЧНЫЙ тост (UI-статус больше не дублирует): ошибки формата — единственные,
    // о которых пользователь хочет слышать явно.
    showToast(`❌ ${err.message}`, 'error');
  }
}

// ─── MVSEP Track Lifecycle ──────────────────────────────────

/**
 * Create a placeholder track in IDB for MVSEP processing.
 * Track appears in catalog with "Processing..." badge.
 * NOT playable until completeMvsepTrack() is called.
 */
export async function createMvsepPlaceholder(
  fileName: string,
  hash: string,
  keySource?: 'user' | 'beLive' | 'none'
): Promise<number> {
  const w = window as any;
  const idb = w.idbService;
  if (!idb) {throw new Error('idbService not available');}

  const trackTitle = getFileNameWithoutExtension(fileName);

  // TODO(Phase 2): Replace with crypto.randomUUID()
  const trackId = Date.now();

  const trackData: any = {
    id: trackId,
    title: trackTitle,
    instrumentalData: new ArrayBuffer(0), // placeholder — not playable
    instrumentalType: 'audio/mpeg',
    dateAdded: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    mvsepStatus: 'processing' as const,
    mvsepHash: hash,
    mvsepSubmittedAt: new Date().toISOString(),
    mvsepKeySource: keySource ?? null,
    lyrics: '',
    blocksData: [],
    syncMarkers: [],
  };

  const saved = await idb.saveTrack(trackData);

  document.dispatchEvent(
    new CustomEvent('tracks-changed', {
      detail: { source: 'mvsep-placeholder' },
    })
  );

  document.dispatchEvent(
    new CustomEvent('mvsep-placeholder-created', {
      detail: { trackId: saved.id, title: trackTitle, fileName },
    })
  );

  return saved.id;
}

/**
 * Complete MVSEP track with downloaded stems.
 * Updates the placeholder with real audio data.
 * StemsMap keys: 'instrumental', 'vocals', 'drums', 'bass', 'keys', 'guitar', 'other'
 */
export async function completeMvsepTrack(
  trackId: number,
  stemsMap: Map<string, Blob>
): Promise<void> {
  const w = window as any;
  const idb = w.idbService;
  if (!idb) {throw new Error('idbService not available');}

  // Read blobs as ArrayBuffers
  const instrumentalBlob = stemsMap.get('instrumental');
  if (!instrumentalBlob) {
    throw new Error('No instrumental stem from MVSEP');
  }

  const instrumentalData = await instrumentalBlob.arrayBuffer();
  const vocalsBlob = stemsMap.get('vocals');
  const vocalsData = vocalsBlob ? await vocalsBlob.arrayBuffer() : null;

  // Build stemsData for additional stems
  const stemsData: Record<string, import('./idb.service').StemDataEntry> = {};
  const stemOrder = ['drums', 'bass', 'keys', 'guitar', 'other'] as const;
  const stemDisplayOrder: Array<{ stemId: string; label: string }> = [];

  for (const stemId of stemOrder) {
    const blob = stemsMap.get(stemId);
    if (blob) {
      stemsData[stemId] = {
        data: await blob.arrayBuffer(),
        type: blob.type || 'audio/mpeg',
      };
      const labels: Record<string, string> = {
        drums: '🥁 Drums',
        bass: '🎸 Bass',
        keys: '🎹 Keys',
        guitar: '🎸 Guitar',
        other: '🎵 Other',
      };
      stemDisplayOrder.push({ stemId, label: labels[stemId] || stemId });
    }
  }

  // Count received stems for notification
  const totalExpected = 7;
  const totalReceived = 1 + (vocalsData ? 1 : 0) + Object.keys(stemsData).length;

  // Update track in IDB
  const updates: any = {
    instrumentalData,
    instrumentalType: 'audio/mpeg',
    vocalsData,
    vocalsType: vocalsData ? 'audio/mpeg' : null,
    mvsepStatus: 'done' as const,
    mvsepErrorCode: null,
    lastModified: new Date().toISOString(),
  };

  if (Object.keys(stemsData).length > 0) {
    updates.stemsData = stemsData;
    updates.stemDisplayOrder = stemDisplayOrder;
    updates.stemsMode = true;
  }

  await idb.updateTrackField(trackId, updates);

  document.dispatchEvent(
    new CustomEvent('tracks-changed', {
      detail: { source: 'mvsep-complete' },
    })
  );

  // ─── ZIP Pipeline Parity ────────────────────────────────────

  // Block 1: Sync in-memory trackCatalog with IDB
  try {
    if (w.trackCatalog && idb?.getAllTracks) {
      const freshTracks = await idb.getAllTracks();
      w.trackCatalog.tracks.length = 0;
      w.trackCatalog.tracks.push(...freshTracks);
    }
  } catch {
    // non-critical
  }

  // Block 2: Dispatch track-saved to trigger lyrics modal (🔥 KEY)
  const trackForLyrics = await idb.getTrack(trackId);
  const trackTitle = trackForLyrics?.title || '';
  const hasLyrics = !!(trackForLyrics?.lyrics && trackForLyrics.lyrics.trim().length > 0);
  document.dispatchEvent(new CustomEvent('track-saved', {
    detail: { trackId, title: trackTitle, hasLyrics }
  }));

  // Block 3: Stem count notification
  const totalStems = stemsMap.size;
  showNotification('info', `✅ Разделение завершено: ${totalStems} из 7 стемов`);

  // Notification
  if (totalReceived < totalExpected) {
    const { showNotification } = await import('./upload.service');
    showNotification(
      'info',
      `✅ Разделение завершено: ${totalReceived} из ${totalExpected} стемов`
    );
  } else {
    const { showNotification } = await import('./upload.service');
    showNotification('info', '✅ Разделение завершено: все стемы получены');
  }

  // Fire-and-forget enrichment
  try {
    const track = await idb.getTrack(trackId);
    if (track?.title) {
      const { fetchCoverArtAndUpdate } = await import('./cover-art.service');
      fetchCoverArtAndUpdate(trackId, track.title).catch(() => {});
      // Prefetch lrclib so waitForCache finds it when user pastes lyrics
      const { prefetch } = await import('./auto-lyrics.service');
      prefetch(track.title);
    }
  } catch {
    // enrichment is optional
  }
}

/**
 * Cancel and delete a MVSEP placeholder track.
 * Used when user cancels processing or deletes failed placeholder.
 */
export async function cancelMvsepPlaceholder(trackId: number): Promise<void> {
  const w = window as any;
  const idb = w.idbService;
  if (!idb) {return;}

  await idb.deleteTrack(trackId);

  document.dispatchEvent(
    new CustomEvent('tracks-changed', {
      detail: { source: 'mvsep-cancel' },
    })
  );
}
