import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  savePlaylists: vi.fn(),
  loadTrack: vi.fn(),
  tracks: [] as Array<{ id: number; title: string }>,
}));

vi.mock('../../../services/idb.service', async (orig) => ({
  ...(await orig<typeof import('../../../services/idb.service')>()),
  savePlaylists: h.savePlaylists,
}));

vi.mock('../../../services/track.actions', async (orig) => ({
  ...(await orig<typeof import('../../../services/track.actions')>()),
  loadTrack: h.loadTrack,
  getTracksArray: () => h.tracks,
}));

vi.mock('../../../services/mode-switch.service', () => ({ switchMode: vi.fn() }));

import { isNaturalTrackEnd, useCatalogStore } from '../catalog.store';

const entry = (trackId: number, title: string) => ({ trackId, title, addedAt: '2026-12-21T00:00:00.000Z' });

describe('C1.2 ADD19 · catalog.store · плейлисты (editingPlaylistId)', () => {
  beforeEach(() => {
    h.savePlaylists.mockReset().mockResolvedValue(undefined);
    h.loadTrack.mockReset().mockResolvedValue(undefined);
    h.tracks = [{ id: 1, title: 'A' }, { id: 2, title: 'B' }];
    useCatalogStore.setState({
      playlists: [],
      isBuilding: false,
      editingPlaylistId: null,
      buildingName: '',
      buildingTracks: [],
    });
  });

  it('startBuildingPlaylist сбрасывает editingPlaylistId', () => {
    useCatalogStore.setState({ editingPlaylistId: 42 });
    useCatalogStore.getState().startBuildingPlaylist('X');
    const s = useCatalogStore.getState();
    expect(s.isBuilding).toBe(true);
    expect(s.editingPlaylistId).toBeNull();
    expect(s.buildingName).toBe('X');
    expect(s.buildingTracks).toEqual([]);
  });

  it('startEditingPlaylist заполняет имя/треки/id', () => {
    const tracks = [entry(1, 'A'), entry(2, 'B')];
    useCatalogStore.setState({ playlists: [{ id: 5, name: 'Мой сет', tracks }] });
    useCatalogStore.getState().startEditingPlaylist(5);
    const s = useCatalogStore.getState();
    expect(s.isBuilding).toBe(true);
    expect(s.editingPlaylistId).toBe(5);
    expect(s.buildingName).toBe('Мой сет');
    expect(s.buildingTracks).toEqual(tracks);
    useCatalogStore.getState().startEditingPlaylist(999); // нет такого — без изменений
    expect(useCatalogStore.getState().editingPlaylistId).toBe(5);
  });

  it('cancelBuilding сбрасывает editingPlaylistId', () => {
    useCatalogStore.setState({ isBuilding: true, editingPlaylistId: 7, buildingName: 'X', buildingTracks: [entry(1, 'A')] });
    useCatalogStore.getState().cancelBuilding();
    const s = useCatalogStore.getState();
    expect(s.isBuilding).toBe(false);
    expect(s.editingPlaylistId).toBeNull();
    expect(s.buildingName).toBe('');
    expect(s.buildingTracks).toEqual([]);
  });

  it('savePlaylist при editingPlaylistId обновляет существующий (id тот же, без нового), persist вызван', () => {
    useCatalogStore.setState({
      playlists: [
        { id: 5, name: 'Старое', tracks: [entry(1, 'A')] },
        { id: 6, name: 'Другой', tracks: [entry(3, 'C')] },
      ],
      isBuilding: true,
      editingPlaylistId: 5,
      buildingName: 'Новое имя',
      buildingTracks: [entry(1, 'A'), entry(2, 'B')],
    });
    useCatalogStore.getState().savePlaylist();
    const s = useCatalogStore.getState();
    expect(s.playlists).toHaveLength(2);
    expect(s.playlists.find(p => p.id === 5)).toMatchObject({ name: 'Новое имя' });
    expect(s.playlists.find(p => p.id === 5)?.tracks.map(t => t.trackId)).toEqual([1, 2]);
    expect(s.isBuilding).toBe(false);
    expect(s.editingPlaylistId).toBeNull();
    expect(h.savePlaylists).toHaveBeenCalledTimes(1);
    expect(h.savePlaylists.mock.calls[0][0]).toHaveLength(2);
  });

  it('removeTrackFromPlaylist убирает только указанный трек и persists', () => {
    useCatalogStore.setState({
      playlists: [
        { id: 5, name: 'A', tracks: [entry(1, 'A'), entry(2, 'B')] },
        { id: 6, name: 'B', tracks: [entry(1, 'A')] },
      ],
    });
    useCatalogStore.getState().removeTrackFromPlaylist(5, 1);
    const s = useCatalogStore.getState();
    expect(s.playlists.find(p => p.id === 5)?.tracks.map(t => t.trackId)).toEqual([2]);
    expect(s.playlists.find(p => p.id === 6)?.tracks.map(t => t.trackId)).toEqual([1]);
    expect(h.savePlaylists).toHaveBeenCalledTimes(1);
  });

  it('isNaturalTrackEnd: конец трека распознаётся; пауза/старт/нет данных — нет', () => {
    expect(isNaturalTrackEnd({ isPlaying: false, currentTime: 100, duration: 100 })).toBe(true);
    expect(isNaturalTrackEnd({ isPlaying: false, currentTime: 99.8, duration: 100 })).toBe(true);
    expect(isNaturalTrackEnd({ isPlaying: true, currentTime: 100, duration: 100 })).toBe(false);
    expect(isNaturalTrackEnd({ isPlaying: false, currentTime: 12, duration: 100 })).toBe(false);
    expect(isNaturalTrackEnd({ isPlaying: false, currentTime: 0, duration: 0 })).toBe(false);
    expect(isNaturalTrackEnd(null)).toBe(false);
  });

  it('loadPlaylist ставит активный плейлист и грузит первый трек', () => {
    useCatalogStore.setState({ playlists: [{ id: 5, name: 'Сет', tracks: [entry(1, 'A'), entry(2, 'B')] }] });
    useCatalogStore.getState().loadPlaylist(5);
    expect(h.loadTrack).toHaveBeenCalledWith(0, { autoplay: true, openSyncEditor: false });
    expect(useCatalogStore.getState()._activePlaylist?.id).toBe(5);
    expect(useCatalogStore.getState()._activePlaylistIndex).toBe(0);
    useCatalogStore.setState({ _activePlaylist: null, _activePlaylistIndex: 0 });
  });

  it('ADD22 · collectionEdit взаимоисключающий с набором плейлиста; Готово → вкладка «Коллекции»', () => {
    useCatalogStore.getState().startCollectionEdit();
    expect(useCatalogStore.getState().collectEdit).toBe(true);
    expect(useCatalogStore.getState().centerTab).toBe('catalog');
    useCatalogStore.getState().startBuildingPlaylist('X');
    expect(useCatalogStore.getState().collectEdit).toBe(false);
    expect(useCatalogStore.getState().isBuilding).toBe(true);
    useCatalogStore.getState().startCollectionEdit();
    expect(useCatalogStore.getState().isBuilding).toBe(false);
    expect(useCatalogStore.getState().buildingTracks).toEqual([]);
    useCatalogStore.getState().finishCollectionEdit();
    expect(useCatalogStore.getState().collectEdit).toBe(false);
    expect(useCatalogStore.getState().centerTab).toBe('collection');
  });
});
