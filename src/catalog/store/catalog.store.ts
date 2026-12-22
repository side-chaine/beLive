import { create } from 'zustand';
import type { Playlist, PlaylistEntry, CenterTab, ShowcaseSection, ArtistGroup } from '../types';
import type { GhostTrack } from '../../stores/ghost.store';
import { parseTrackName } from '../types';
import { switchMode } from '../../services/mode-switch.service';
import * as idb from '../../services/idb.service';
import { useTrackStore } from '../../stores/track.store';
import { loadTrack, getTracksArray } from '../../services/track.actions';
import { emptyCamelotLibrary, buildCamelotLibrary } from '../camelot-wheel';
import type { CamelotColorMode, CamelotFilter, CamelotLibrary, CamelotMode } from '../camelot-wheel';
import type { CamelotKey } from '../camelot-keys';

/**
 * ADD25: естественный конец трека по событию транспорта playback-state-changed.
 * Пауза в середине (currentTime < duration) и любой играющий статус — не конец.
 */
export function isNaturalTrackEnd(
  detail: { isPlaying: boolean; currentTime: number; duration: number } | null | undefined,
): boolean {
  if (!detail || detail.isPlaying) {return false;}
  return detail.duration > 0 && detail.currentTime >= detail.duration - 0.25;
}

/* ═══════════════════════════════════════════
   Catalog Store — Sprint 37
   3-column catalog state
   Persistence through idb.service (F26)
   ═══════════════════════════════════════════ */

interface CatalogState {
  /* ── Column 1: My Music ── */
  myMusicIds: number[];

  /* ── Column 2: Center ── */
  playlists: Playlist[];
  activeTab: CenterTab;
  isBuilding: boolean;
  editingPlaylistId: number | null;
  buildingName: string;
  buildingTracks: PlaylistEntry[];
  /** ADD22: режим добавления треков в коллекцию (взаимоисключающий с набором плейлиста). */
  collectEdit: boolean;

  /* ── Column 3: Search ── */
  searchQuery: string;
  showUpload: boolean;

  // ADDITIVE: ghost tracks (migrated from ghostStore)
  ghosts: GhostTrack[];

  /* ── Actions: My Music ── */
  setMyMusicIds: (ids: number[]) => void;
  /** ADD22: снова в UI — вкладка «Коллекции». */
  addToMyMusic: (trackId: number) => Promise<void>;
  removeFromMyMusic: (trackId: number) => Promise<void>;
  isInMyMusic: (trackId: number) => boolean;
  syncMyMusicFromLegacy: () => void;

  /* ── Actions: Playlists ── */
  setPlaylists: (p: Playlist[]) => void;
  setActiveTab: (tab: CenterTab) => void;
  startBuildingPlaylist: (name?: string) => void;
  startEditingPlaylist: (id: number) => void;
  cancelBuilding: () => void;
  startCollectionEdit: () => void;
  cancelCollectionEdit: () => void;
  finishCollectionEdit: () => void;
  setBuildingName: (name: string) => void;
  addToBuildingPlaylist: (entry: PlaylistEntry) => void;
  removeFromBuildingPlaylist: (trackId: number) => void;
  savePlaylist: () => void;
  deletePlaylist: (id: number) => void;
  /** ADD24: убрать трек из плейлиста (не удаляя плейлист). */
  removeTrackFromPlaylist: (playlistId: number, trackId: number) => void;
  loadPlaylist: (id: number) => void;
  syncPlaylistsFromLegacy: () => void;

  /* ── Playlist playback ── */
  _activePlaylist: Playlist | null;
  _activePlaylistIndex: number;
  playNextInPlaylist: () => void;

  /* ── Showcase (Афиша) ── */
  showcaseSections: ShowcaseSection[];
  recentTrackIds: number[];
  addRecentTrack: (id: number) => void;

  /* ── Artist grouping ── */
  expandedArtists: string[];
  toggleArtist: (artist: string) => void;
  getGroupedMyMusic: () => ArtistGroup[];

  /* ── Selection (C1.0) ── */
  selectedTrackId: number | null;
  selectTrack: (id: number | null) => void;

  /* ── Camelot (C1.1) ── */
  camelotFilter: CamelotFilter;
  camelotLibrary: CamelotLibrary;
  camelotLoaded: boolean;
  /** ADD21: режим цвета колеса (mono|spectrum) — кнопка «Спектр» живёт в шапке списка. */
  colorMode: CamelotColorMode;
  /** ADD22: вкладка центра — каталог или коллекция. */
  centerTab: 'catalog' | 'collection';
  setCenterTab: (tab: 'catalog' | 'collection') => void;
  reloadCamelotLibrary: () => Promise<void>;
  toggleCamelotFilter: (key: CamelotKey) => void;
  setCamelotMode: (mode: CamelotMode) => void;
  resetCamelotFilter: () => void;
  toggleColorMode: () => void;

  /* ── Actions: Search ── */
  setSearchQuery: (q: string) => void;
  setShowUpload: (v: boolean) => void;

  // ADDITIVE: ghost track actions (migrated from ghostStore)
  addGhost: (g: GhostTrack) => void;
  updateGhost: (id: string, patch: Partial<GhostTrack>) => void;
  removeGhost: (id: string) => void;
  clearGhosts: () => void;
}

function _defaultShowcase(): ShowcaseSection[] {
  return [
    {
      id: 'welcome',
      title: 'Добро пожаловать',
      type: 'featured',
      items: [{
        id: 'welcome-1',
        title: 'Начните здесь!',
        description: 'Загрузите первый трек через ZIP или Upload',
      }],
    },
    {
      id: 'recent',
      title: 'Недавние',
      type: 'top',
      items: [],
    },
    {
      id: 'exercises',
      title: 'Упражнения: Вокал',
      type: 'exercises',
      items: [
        { id: 'ex-1', title: 'Распевка до-ре-ми', description: 'Базовая распевка для разогрева', sourceType: 'youtube' },
        { id: 'ex-2', title: 'Дыхание: основы', description: 'Диафрагмальное дыхание', sourceType: 'youtube' },
        { id: 'ex-3', title: 'Интервалы: терция и квинта', description: 'Слуховой тренинг', sourceType: 'youtube' },
      ],
    },
    {
      id: 'coming-soon',
      title: 'Скоро',
      type: 'featured',
      items: [{
        id: 'tg-promo',
        title: 'Telegram каталог',
        description: 'Альбомы, коллекции, подборки упражнений — скоро в Афише',
      }],
    },
  ];
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
  /* ── Initial state ── */
  myMusicIds: [],
  playlists: [],
  activeTab: 'playlists',
  isBuilding: false,
  editingPlaylistId: null,
  buildingName: '',
  buildingTracks: [],
  collectEdit: false,
  searchQuery: '',
  showUpload: false,
  // ADDITIVE: ghost tracks (migrated from ghostStore)
  ghosts: [],
  _activePlaylist: null,
  _activePlaylistIndex: 0,
  showcaseSections: _defaultShowcase(),
  recentTrackIds: [],
  expandedArtists: [],
  selectedTrackId: null,

  /* ── Camelot (C1.1) ── */
  camelotFilter: { key: null, mode: 'exact' },
  camelotLibrary: emptyCamelotLibrary(),
  camelotLoaded: false,
  colorMode: 'mono',
  centerTab: 'catalog',

  /* ── My Music ── */

  setMyMusicIds: (ids) => set({ myMusicIds: ids }),

  addToMyMusic: async (trackId) => {
    await idb.addToMyMusic(trackId);
    set(s => ({
      myMusicIds: s.myMusicIds.includes(trackId)
        ? s.myMusicIds
        : [...s.myMusicIds, trackId],
    }));
  },

  removeFromMyMusic: async (trackId) => {
    await idb.removeFromMyMusic(trackId);
    set(s => ({
      myMusicIds: s.myMusicIds.filter(id => id !== trackId),
    }));
  },

  isInMyMusic: (trackId) => get().myMusicIds.includes(trackId),

  syncMyMusicFromLegacy: () => {
    idb.getMyMusicIds().then(ids => set({ myMusicIds: ids }));
  },

  /* ── Playlists ── */

  setPlaylists: (p) => set({ playlists: p }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  startBuildingPlaylist: (name) => set({
    isBuilding: true,
    collectEdit: false,
    editingPlaylistId: null,
    buildingName: name !== undefined ? name : '',
    buildingTracks: [],
  }),

  /** C1.2 ADD19: редактирование существующего плейлиста (имя + треки в карточку набора). */
  startEditingPlaylist: (id) => {
    const p = get().playlists.find(x => x.id === id);
    if (!p) {return;}
    set({
      isBuilding: true,
      collectEdit: false,
      editingPlaylistId: id,
      buildingName: p.name,
      buildingTracks: [...p.tracks],
    });
  },

  cancelBuilding: () => set({
    isBuilding: false,
    editingPlaylistId: null,
    buildingName: '',
    buildingTracks: [],
  }),

  /** ADD22: вход в режим добавления треков в коллекцию (сбрасывает набор плейлиста). */
  startCollectionEdit: () => set({
    collectEdit: true,
    centerTab: 'catalog',
    isBuilding: false,
    editingPlaylistId: null,
    buildingName: '',
    buildingTracks: [],
  }),

  cancelCollectionEdit: () => set({ collectEdit: false }),

  /** ADD22: «Готово» — выйти из режима и вернуться на вкладку «Коллекции». */
  finishCollectionEdit: () => set({ collectEdit: false, centerTab: 'collection' }),

  setBuildingName: (name) => set({ buildingName: name }),

  addToBuildingPlaylist: (entry) => set(s => ({
    buildingTracks: s.buildingTracks.some(e => e.trackId === entry.trackId)
      ? s.buildingTracks
      : [...s.buildingTracks, entry],
  })),

  removeFromBuildingPlaylist: (trackId) => set(s => ({
    buildingTracks: s.buildingTracks.filter(e => e.trackId !== trackId),
  })),

  savePlaylist: () => {
    const { isBuilding, editingPlaylistId, buildingName, buildingTracks, playlists } = get();
    if (!isBuilding || buildingTracks.length === 0) {return;}

    // Auto-generate name if empty
    let name = buildingName.trim();
    if (!name) {
      const titles = buildingTracks.map(t => {
        // Shorten track title: take last part after " - "
        const parts = t.title.split(' - ');
        return parts[parts.length - 1].trim().slice(0, 20);
      });
      if (titles.length <= 2) {
        name = titles.join(' + ');
      } else {
        name = `${titles[0]} ... ${titles[titles.length - 1]} (${titles.length})`;
      }
    }

    // C1.2 ADD19: при редактировании — обновляем существующий (id сохраняется), иначе новый
    const updated = editingPlaylistId != null
      ? playlists.map(p => (p.id === editingPlaylistId ? { ...p, name, tracks: [...buildingTracks] } : p))
      : [...playlists, { id: Date.now(), name, tracks: [...buildingTracks] } as Playlist];
    set({
      playlists: updated,
      isBuilding: false,
      editingPlaylistId: null,
      buildingName: '',
      buildingTracks: [],
    });

    idb.savePlaylists(updated);
  },

  deletePlaylist: (id) => {
    const updated = get().playlists.filter(p => p.id !== id);
    set({ playlists: updated });

    idb.savePlaylists(updated);
  },

  removeTrackFromPlaylist: (playlistId, trackId) => {
    const updated = get().playlists.map(p => (p.id === playlistId
      ? { ...p, tracks: p.tracks.filter(t => t.trackId !== trackId) }
      : p));
    set({ playlists: updated });
    idb.savePlaylists(updated);
  },

  loadPlaylist: (id) => {
    const playlist = get().playlists.find(p => p.id === id);
    if (!playlist || playlist.tracks.length === 0) {return;}

    // Close catalog first
    document.dispatchEvent(new CustomEvent('catalog-close'));

    // Switch to Rehearsal + Deck(Mix)
    switchMode('rehearsal');
    document.dispatchEvent(new CustomEvent('deck-set-tab', { detail: { tab: 'mix', expanded: true } }));

    // Start sequential playback: следующий трек — по реальному событию конца
    // (playback-state-changed: !isPlaying && currentTime ≥ duration − 0.25).
    set({ _activePlaylist: playlist, _activePlaylistIndex: 0 });

    let index = 0;
    let detachEnd: (() => void) | null = null;
    const stopEndListener = () => { if (detachEnd) { detachEnd(); detachEnd = null; } };

    const playNext = () => {
      stopEndListener();
      if (index >= playlist.tracks.length) {
        set({ _activePlaylist: null, _activePlaylistIndex: 0 });
        if (import.meta.env.DEV) {console.log('[CatalogStore] Playlist finished:', playlist.name);}
        return;
      }

      const entry = playlist.tracks[index];
      const all = getTracksArray();
      // Find track by ID first, then by title match
      let candidate = all.find((x: any) => x.id === entry.trackId);
      if (!candidate) {
        candidate = all.find((x: any) => (x.title || '').includes(entry.title));
      }
      if (!candidate) {
        console.warn('[CatalogStore] Track not found, skipping:', entry.title);
        index++;
        playNext();
        return;
      }

      const trackIdx = all.indexOf(candidate);
      set({ _activePlaylistIndex: index });
      if (import.meta.env.DEV) {console.log('[CatalogStore] Playlist:', playlist.name, 'track', index + 1, '/', playlist.tracks.length, '-', candidate.title);}

      const loadPromise = loadTrack(trackIdx, { autoplay: true, openSyncEditor: false });

      Promise.resolve(loadPromise).then(() => {
        // поздний resolve от предыдущего трека не должен вешать второй слушатель
        if (index >= playlist.tracks.length) {return;}
        let advanced = false;
        const onState = (ev: Event) => {
          const d = (ev as CustomEvent<{ isPlaying: boolean; currentTime: number; duration: number }>).detail;
          if (advanced || !isNaturalTrackEnd(d)) {return;}
          advanced = true;
          stopEndListener();
          index++;
          playNext();
        };
        window.addEventListener('playback-state-changed', onState);
        detachEnd = () => window.removeEventListener('playback-state-changed', onState);
      }).catch((err: any) => {
        console.warn('[CatalogStore] loadTrack failed, skipping:', err);
        index++;
        playNext();
      });
    };

    playNext();
    if (import.meta.env.DEV) {console.log('[CatalogStore] Starting playlist:', playlist.name, playlist.tracks.length, 'tracks');}
  },

  playNextInPlaylist: () => {
    // Sequential playback is now handled by recursive onBothEnded in loadPlaylist.
    // This action is kept for potential manual "skip" feature.
    if (import.meta.env.DEV) {console.log('[CatalogStore] playNextInPlaylist — sequential handled by onBothEnded chain');}
  },

  syncPlaylistsFromLegacy: () => {
    idb.loadPlaylists().then(pl => set({ playlists: pl }));
  },

  /* ── Selection (C1.0) ── */

  selectTrack: (id) => set({ selectedTrackId: id }),

  /* ── Camelot (C1.1) ── */

  reloadCamelotLibrary: async () => {
    try {
      const rows = await idb.getAllTrackMetas();
      set({ camelotLibrary: buildCamelotLibrary(rows), camelotLoaded: true });
    } catch (err) {
      console.warn('[CatalogStore] reloadCamelotLibrary failed:', err);
      set({ camelotLoaded: true });
    }
  },

  toggleCamelotFilter: (key) => set((s) => ({
    camelotFilter: { ...s.camelotFilter, key: s.camelotFilter.key === key ? null : key },
  })),

  setCamelotMode: (mode) => set((s) => ({
    camelotFilter: { ...s.camelotFilter, mode },
  })),

  resetCamelotFilter: () => set((s) => ({
    camelotFilter: { ...s.camelotFilter, key: null },
  })),

  toggleColorMode: () => set((s) => ({
    colorMode: s.colorMode === 'spectrum' ? 'mono' : 'spectrum',
  })),

  setCenterTab: (tab) => set({ centerTab: tab }),

  /* ── Search ── */

  setSearchQuery: (q) => set({ searchQuery: q }),
  setShowUpload: (v) => set({ showUpload: v }),

  /* ── Showcase ── */

  addRecentTrack: (id) => {
    set(s => {
      const filtered = s.recentTrackIds.filter(x => x !== id);
      const updated = [id, ...filtered].slice(0, 5); // keep last 5
      return { recentTrackIds: updated };
    });
  },

  /* ── Artist grouping ── */

  toggleArtist: (artist) => set(s => ({
    expandedArtists: s.expandedArtists.includes(artist)
      ? s.expandedArtists.filter(a => a !== artist)
      : [...s.expandedArtists, artist],
  })),

  getGroupedMyMusic: () => {
    const state = get();
    const allTracks = useTrackStore.getState().tracksMeta;

    const groups: Record<string, ArtistGroup> = {};

    for (const trackId of state.myMusicIds) {
      const track = allTracks.find(t => Number(t.id) === trackId);
      if (!track) {continue;}

      const fullTitle = track.title || `Track ${trackId}`;
      const parsed = parseTrackName(fullTitle);

      if (!groups[parsed.artist]) {
        groups[parsed.artist] = {
          artist: parsed.artist,
          tracks: [],
          expanded: state.expandedArtists.includes(parsed.artist),
        };
      }
      groups[parsed.artist].tracks.push({
        id: trackId,
        title: parsed.title,
        index: track.index,
        fullTitle,
        coverArtUrl: track.coverArtUrl,
      });
    }

    // Sort: artists with most tracks first, unknown artist last
    return Object.values(groups).sort((a, b) => {
      if (!a.artist) {return 1;}
      if (!b.artist) {return -1;}
      return b.tracks.length - a.tracks.length;
    });
  },

  // ADDITIVE: ghost track actions (migrated from ghostStore)
  addGhost: (g) => set((s) => ({ ghosts: [...s.ghosts, g] })),
  updateGhost: (id, patch) => set((s) => ({
    ghosts: s.ghosts.map((g) => g.id === id ? { ...g, ...patch } : g),
  })),
  removeGhost: (id) => set((s) => ({
    ghosts: s.ghosts.filter((g) => g.id !== id),
  })),
  clearGhosts: () => set({ ghosts: [] }),
}));
