/**
 * Track Meta — technical & contextual data for Track Info Board
 * Sources: MusicBrainz API, Last.fm API, Essentia.js (Phase 2)
 */

/** C1.2 ADD9: provenance — кто утверждает музыкальный факт. */
export type FactSource = 'getsong' | 'audio' | 'user';
export type FactStatus = 'reported' | 'confirmed' | 'conflicting';

/** C1.2 ADD11: какой участок трека анализировался ('first90s' — авто-анализ, 'full' — ручной). */
export type AnalysisScope = 'first90s' | 'full';

export interface MusicalFact<T> {
  value: T;
  source: FactSource;
  status: FactStatus;
  /** epoch ms момента наблюдения факта */
  observedAt: number;
  /** для audio: '@libraz/libsonare@1.1.0' и т.п. */
  analyzerVersion?: string;
  /** C1.2 ADD11: скоуп аудио-факта */
  scope?: AnalysisScope;
}

export interface TrackMetaFacts {
  bpm?: MusicalFact<number>[];
  key?: MusicalFact<string>[];
  camelot?: MusicalFact<string>[];
  energy?: MusicalFact<number>[];
}

export interface TrackMeta {
  // MusicBrainz API
  genre: string[] | null;
  label: string | null;
  releaseDate: string | null;
  isrc: string | null;
  mbid: string | null;

  // Last.fm API
  tags: string[] | null;
  listeners: number | null;
  playcount: number | null;
  similarTracks: SimilarTrack[] | null;

  // Essentia.js (Phase 2 — null until integrated)
  bpm: number | null;
  key: string | null;
  camelot: string | null;
  energy: number | null;
  danceability: number | null;
  mood: string | null;

  // Metadata
  analysedAt: string | null;
  analysisEngine: string | null;

  // C1.2 ADD9: provenance (аддитивно; старые записи без facts — источник задним числом не придумываем)
  facts?: TrackMetaFacts | null;

  // C1.2 ADD11: скоуп последнего аудио-анализа ('first90s' — авто, 'full' — ручной)
  analysisScope?: AnalysisScope | null;
}

export interface SimilarTrack {
  name: string;
  artist: string;
  url: string | null;
}

export type AiExpert = 'vocal-coach' | 'track-analyst' | 'structure-expert' | 'harmonic-match';

/** Future: Track Comparison for Obsidian-like graph */
export interface TrackComparison {
  trackA: { id: number; title: string; meta: TrackMeta | null };
  trackB: { id: number; title: string; meta: TrackMeta | null };
  compatibility: {
    keyMatch: boolean;
    camelotDistance: number;
    bpmDiff: number;
    bpmCompatible: boolean;
    genreMatch: boolean;
    sameArtist: boolean;
  };
}

export type TrackMetaPartial = Partial<TrackMeta>;