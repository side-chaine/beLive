/**
 * Track Meta Service — fetches track metadata from MusicBrainz + Last.fm
 * Stateless, functional pattern (like cover-art.service.ts)
 * 
 * MusicBrainz: two-step (search → lookup) because
 * search endpoint does NOT support `inc` parameter
 */

import type { TrackMeta, TrackMetaPartial, TrackMetaFacts, MusicalFact } from '../types/track-meta.types';
import { updateTrackField, getTrack } from './idb.service';
import { hasAudioAnalysis } from './audio-analysis.service';
import { parseTrackName } from '../catalog/types';

// Concurrency guard: tracks currently being fetched (prevents duplicate API calls)
export const _inFlight = new Set<number>();

// ─── MusicBrainz API (CORS-friendly, free, rate-limit: 1 req/sec) ───
const MB_USER_AGENT = 'beLive/1.0 (https://belive.app)';

export async function fetchMusicBrainz(
  artist: string,
  title: string,
): Promise<TrackMetaPartial | null> {
  try {
    const query = [artist, title].filter(Boolean).join(' AND ');
    if (!query.trim()) {return null;}

    // Step 1: Search — get MBID (no `inc` parameter)
    const searchUrl = `https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(query)}&fmt=json&limit=1`;
    const searchResp = await fetch(searchUrl, {
      headers: { 'User-Agent': MB_USER_AGENT },
    });
    if (!searchResp.ok) {return null;}

    const searchData = await searchResp.json();
    const rec = searchData.recordings?.[0];
    if (!rec) {return null;}

    const result: TrackMetaPartial = { mbid: rec.id };

    // Basic tags from search (no counts)
    if (rec.tags?.length) {
      result.genre = rec.tags.filter((t: any) => t.count > 0)
        .sort((a: any, b: any) => b.count - a.count)
        .slice(0, 5)
        .map((t: any) => t.name);
    }

    // Step 2: Lookup — get full details
    if (rec.id) {
      try {
        const lookupUrl = `https://musicbrainz.org/ws/2/recording/${rec.id}?inc=releases+tags+isrcs&fmt=json`;
        const lookupResp = await fetch(lookupUrl, {
          headers: { 'User-Agent': MB_USER_AGENT },
        });
        if (lookupResp.ok) {
          const detail = await lookupResp.json();
          if (detail.isrcs?.length) {result.isrc = detail.isrcs[0];}
          if (detail.tags?.length) {
            result.genre = detail.tags.sort((a: any, b: any) => b.count - a.count)
              .slice(0, 5)
              .map((t: any) => t.name);
          }
          if (detail.releases?.length) {
            const rel = detail.releases[0];
            if (rel.date) {result.releaseDate = rel.date;}
            if (rel['label-info']?.[0]?.label?.name) {
              result.label = rel['label-info'][0].label.name;
            }
          }
        }
      } catch {
        // Lookup failed — search data still usable
      }
    }

    // Diagnostic: log lookup results
    if (import.meta.env.DEV) {console.log('[TrackMeta] MusicBrainz lookup:', {
      mbid: rec.id,
      hasGenre: !!result.genre?.length,
      genreCount: result.genre?.length || 0,
      hasRelease: !!result.releaseDate,
      hasLabel: !!result.label,
      releaseDate: result.releaseDate || 'none',
      label: result.label || 'none',
    });}

    return result;
  } catch {
    return null;
  }
}

// ─── Last.fm API ───
const LASTFM_API_KEY = import.meta.env.VITE_LASTFM_API_KEY || ''; // secret-ok: публичные клиентские ключи (Last.fm / GetSongBPM) — решение Никиты 08.11

async function fetchLastFm(
  artist: string,
  title: string,
): Promise<TrackMetaPartial | null> {
  try {
    const url = `https://ws.audioscrobbler.com/2.0/?method=track.getInfo&api_key=${LASTFM_API_KEY}&artist=${encodeURIComponent(artist || ' ')}&track=${encodeURIComponent(title)}&format=json`;
    const resp = await fetch(url);
    if (!resp.ok) {return null;}

    const data = await resp.json();
    const track = data.track;
    if (!track) {return null;}

    // Diagnostic: log raw response structure
    if (import.meta.env.DEV) {console.log('[TrackMeta] Last.fm response:', {
      artist,
      title,
      httpStatus: resp.status,
      hasTrack: !!data.track,
      hasTags: !!(data.track?.toptags?.tag?.length),
      tagCount: data.track?.toptags?.tag?.length || 0,
      hasSimilar: !!(data.track?.similar?.track?.length),
      similarCount: data.track?.similar?.track?.length || 0,
      listeners: data.track?.listeners || 'none',
      playcount: data.track?.playcount || 'none',
      similarRaw: data.track?.similar?.track?.slice(0, 2) || 'none',
    });}
    if (import.meta.env.DEV) {console.log('[TrackMeta] Last.fm similar raw:', JSON.stringify(data.track?.similar)?.slice(0, 300));}

    const result: TrackMetaPartial = {};

    if (track.toptags?.tag?.length) {
      result.tags = track.toptags.tag.slice(0, 8).map((t: any) => t.name);
    }
    if (track.listeners) {result.listeners = Number(track.listeners);}
    if (track.playcount) {result.playcount = Number(track.playcount);}
    if (track.similar?.track?.length) {
      result.similarTracks = track.similar.track.slice(0, 5).map((t: any) => ({
        name: t.name,
        artist: t.artist?.name || '',
        url: t.url || null,
      }));
    }

    return result;
  } catch {
    return null;
  }
}

// ─── Open Key → Camelot Conversion ─────────────────────
// Open Key: d и m с одним номером — относительная пара, и в Camelot у неё один номер
// (8B = C major ↔ 8A = A minor). Мажоры идут по квинтовому кругу (1d=C, 2d=G, 3d=D, …).

export const OPEN_KEY_TO_CAMELOT: Record<string, string> = {
  '1d': '8B', '2d': '9B', '3d': '10B', '4d': '11B', '5d': '12B', '6d': '1B',
  '7d': '2B', '8d': '3B', '9d': '4B', '10d': '5B', '11d': '6B', '12d': '7B',
  '1m': '8A', '2m': '9A', '3m': '10A', '4m': '11A', '5m': '12A', '6m': '1A',
  '7m': '2A', '8m': '3A', '9m': '4A', '10m': '5A', '11m': '6A', '12m': '7A',
};

export function openKeyToCamelot(openKey: string): string | null {
  const key = openKey.trim().toLowerCase();
  return OPEN_KEY_TO_CAMELOT[key] || null;
}

// ─── GetSongBPM API ───
const GETSONGBPM_KEY = import.meta.env.VITE_GETSONGBPM_KEY || ''; // secret-ok: публичные клиентские ключи (Last.fm / GetSongBPM) — решение Никиты 08.11

async function fetchGetSongBPM(
  artist: string,
  title: string,
): Promise<TrackMetaPartial | null> {
  if (!GETSONGBPM_KEY) {return null;}
  try {
    const query = [artist, title].filter(Boolean).join(' ');
    if (!query.trim()) {return null;}

    const url = `https://api.getsong.co/search/?api_key=${GETSONGBPM_KEY}&type=both&lookup=song:${encodeURIComponent(title)}+artist:${encodeURIComponent(artist)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!resp.ok) {return null;}

    const data = await resp.json();
    const track = data.search?.[0];
    if (!track) {return null;}

    // DEBUG: log raw track to see API response format
    if (import.meta.env.DEV) {console.log('[TrackMeta] GetSongBPM raw:', JSON.stringify(track));}

    const result: TrackMetaPartial = {};
    if (track.tempo) {result.bpm = Number(track.tempo);}
    if (track.key_of) {result.key = track.key_of;}
    // Prefer direct camelot from API if available, else convert open_key
    if (track.camelot) {
      result.camelot = track.camelot;
    } else if (track.open_key) {
      result.camelot = openKeyToCamelot(track.open_key);
    }

    if (import.meta.env.DEV) {console.log('[TrackMeta] GetSongBPM:', {
      artist,
      title,
      bpm: result.bpm ?? 'none',
      key: result.key ?? 'none',
      camelot: result.camelot ?? 'none',
    });}

    return result;
  } catch {
    return null;
  }
}

// ─── Main: fetch + save to IDB ───
function createEmptyMeta(): TrackMeta {
  return {
    genre: null,
    label: null,
    releaseDate: null,
    isrc: null,
    mbid: null,
    tags: null,
    listeners: null,
    playcount: null,
    similarTracks: null,
    bpm: null,
    key: null,
    camelot: null,
    energy: null,
    danceability: null,
    mood: null,
    analysedAt: new Date().toISOString(),
    analysisEngine: null,
    facts: null,
  };
}

export async function fetchTrackMeta(
  trackId: number,
  trackTitle: string,
): Promise<TrackMeta | null> {
  const parsed = parseTrackName(trackTitle);
  const artist = parsed.artist || '';
  const title = parsed.title;

  if (!title.trim() || title.trim().length < 2) {return null;}

  // Read existing meta from IDB to preserve analysis data (bpm, key, energy etc.)
  const existingTrack = await getTrack(trackId);
  const existingMeta = existingTrack?.trackMeta;

  // Start from existing meta or create empty — preserves audio analysis results!
  let merged: TrackMeta = existingMeta || createEmptyMeta();

  // Update analysedAt only if this is a fresh meta
  if (!existingMeta) {
    merged.analysedAt = new Date().toISOString();
  }

  // Parallel: MusicBrainz + Last.fm + GetSongBPM
  const [mbResult, lfResult, gsbResult] = await Promise.allSettled([
    fetchMusicBrainz(artist, title),
    fetchLastFm(artist, title),
    fetchGetSongBPM(artist, title),
  ]);

  // Merge API results — ONLY overwrite with non-null values
  // This preserves existing analysis fields (bpm, key, camelot, energy, etc.)
  const mergeNonNull = (target: TrackMeta, source: TrackMetaPartial) => {
    for (const [k, v] of Object.entries(source)) {
      if (v != null) {(target as any)[k] = v;}
    }
  };

  if (mbResult.status === 'fulfilled' && mbResult.value) {
    mergeNonNull(merged, mbResult.value);
  }
  if (lfResult.status === 'fulfilled' && lfResult.value) {
    mergeNonNull(merged, lfResult.value);
  }
  if (gsbResult.status === 'fulfilled' && gsbResult.value) {
    const gsb = gsbResult.value;
    // C1.2 ADD9: provenance — GetSongBPM пишется как альтернатива (source:'getsong');
    // если аудио-анализ уже есть (primary) — derived-поля bpm/key/camelot им не перезаписываем.
    const audioPrimary = hasAudioAnalysis(existingMeta);
    const gsbDerived: TrackMetaPartial = audioPrimary
      ? { ...gsb, bpm: undefined, key: undefined, camelot: undefined }
      : gsb;
    mergeNonNull(merged, gsbDerived);

    const observedAt = Date.now();
    const gsbFact = <T,>(value: T): MusicalFact<T> => ({ value, source: 'getsong', status: 'reported', observedAt });
    const upsert = <T,>(list: MusicalFact<T>[] | undefined, fact: MusicalFact<T>): MusicalFact<T>[] =>
      [fact, ...(list ?? []).filter((f) => !(f.source === fact.source && f.value === fact.value))];
    const facts: TrackMetaFacts = { ...(merged.facts ?? {}) };
    if (gsb.bpm != null) {facts.bpm = upsert(facts.bpm, gsbFact(gsb.bpm));}
    if (gsb.key != null) {facts.key = upsert(facts.key, gsbFact(gsb.key));}
    if (gsb.camelot != null) {facts.camelot = upsert(facts.camelot, gsbFact(gsb.camelot));}
    merged.facts = facts;
  }

  // Diagnostic: log merged result
  if (import.meta.env.DEV) {console.log('[TrackMeta] Merged result:', {
    trackId,
    artist,
    title,
    hasGenre: !!merged.genre?.length,
    genreCount: merged.genre?.length || 0,
    hasTags: !!merged.tags?.length,
    tagCount: merged.tags?.length || 0,
    hasSimilar: !!merged.similarTracks?.length,
    similarCount: merged.similarTracks?.length || 0,
    hasRelease: !!merged.releaseDate,
    hasLabel: !!merged.label,
    hasBpm: !!merged.bpm,
    hasKey: !!merged.key,
    releaseDate: merged.releaseDate || 'none',
    label: merged.label || 'none',
    bpm: merged.bpm ?? 'none',
    key: merged.key ?? 'none',
  });}

  // Save to IDB (fire and forget)
  updateTrackField(trackId, { trackMeta: merged }).catch(err => {
    console.warn('[TrackMeta] Failed to save to IDB:', err);
  });

  return merged;
}

/** Load cached meta from IDB */
export async function loadCachedTrackMeta(
  trackId: number,
): Promise<TrackMeta | null> {
  try {
    const track = await getTrack(trackId);
    return track?.trackMeta || null;
  } catch {
    return null;
  }
}