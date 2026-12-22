import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

const h = vi.hoisted(() => ({ loadTrack: vi.fn(), deleteTrack: vi.fn() }));

vi.mock('../CatalogContent', () => ({ CatalogContent: () => <div data-testid="catalog-content" /> }));
vi.mock('../TrackCard', () => ({ TrackCard: () => <div data-testid="track-card" /> }));
vi.mock('../PortPanel', () => ({ PortPanel: () => <div data-testid="port-panel" /> }));
vi.mock('../../../components/UploadPanel', () => ({ UploadPanel: () => <div data-testid="upload-panel" /> }));
vi.mock('../../../services/track.actions', () => ({ loadTrack: h.loadTrack, deleteTrack: h.deleteTrack }));
vi.mock('../../../services/upload.actions', () => ({ handleZipFileSelect: vi.fn() }));
vi.mock('../../../services/idb.service', () => ({
  getMyMusicIds: async () => [],
  loadPlaylists: async () => [],
  savePlaylists: vi.fn().mockResolvedValue(undefined),
  getAllTrackMetas: async () => [],
  getAllTracks: async () => [],
}));

import { CatalogLayout } from '../CatalogLayout';
import { useUIStore } from '../../../stores/ui.store';
import { useCatalogStore } from '../../store/catalog.store';
import { useTrackStore } from '../../../stores/track.store';

// flake-guard: полный render CatalogLayout под параллельной нагрузкой > 5 с
vi.setConfig({ testTimeout: 15000 });

const entry = (trackId: number, title: string) => ({ trackId, title, addedAt: '2026-12-21T00:00:00.000Z' });

describe('ADD21-C · CatalogLayout · колонка ПЛЕЙЛИСТЫ', () => {
  beforeEach(() => {
    h.loadTrack.mockReset();
    h.deleteTrack.mockReset();
    useUIStore.setState({ catalogTab: 'my-music', activeFeedColumn: 0 });
    useCatalogStore.setState({
      playlists: [],
      isBuilding: false,
      editingPlaylistId: null,
      buildingName: '',
      buildingTracks: [],
      loadPlaylist: useCatalogStore.getState().loadPlaylist,
    });
    useTrackStore.setState({ tracksMeta: [] });
  });

  it('шапка «ПЛЕЙЛИСТЫ (N)»; «МОЯ МУЗЫКА» нет; пустое состояние', () => {
    useCatalogStore.setState({ playlists: [{ id: 1, name: 'Сет', tracks: [] }, { id: 2, name: 'Другой', tracks: [] }] });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    expect(screen.getByTestId('playlists-tab').textContent).toBe('ПЛЕЙЛИСТЫ2');
    expect(screen.getByTestId('playlists-count').textContent).toBe('2');
    expect(screen.queryByText('МОЯ МУЗЫКА')).toBeNull();
    expect(screen.queryByText(/Пока нет плейлистов/)).toBeNull();
    act(() => { useCatalogStore.setState({ playlists: [] }); });
    expect(screen.getByText(/Пока нет плейлистов/)).toBeTruthy();
  });

  it('«+ Новый плейлист» → карточка; Save disabled при 0; с треком создаёт плейлист', () => {
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    fireEvent.click(screen.getByTestId('new-playlist-btn'));
    expect(screen.getByTestId('playlist-editor-status').textContent).toBe('Новый плейлист · 0 треков');
    expect((screen.getByTestId('playlist-editor-save') as HTMLButtonElement).disabled).toBe(true);

    act(() => { useCatalogStore.setState({ buildingName: 'Мой сет', buildingTracks: [entry(1, 'A')] }); });
    expect(screen.getByTestId('playlist-editor-status').textContent).toBe('Новый плейлист · 1 треков');
    expect((screen.getByTestId('playlist-editor-save') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByTestId('playlist-editor-save'));
    const s = useCatalogStore.getState();
    expect(s.playlists).toHaveLength(1);
    expect(s.playlists[0]).toMatchObject({ name: 'Мой сет' });
    expect(s.isBuilding).toBe(false);
  });

  it('✎ → карточка «Редактирование» с именем и треками; Save обновляет, не плодит', () => {
    useCatalogStore.setState({ playlists: [{ id: 5, name: 'Мой сет', tracks: [entry(1, 'A')] }] });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    const group = screen.getByTestId('playlist-group-5');
    fireEvent.click(within(group).getByText('✎'));
    expect(screen.getByTestId('playlist-editor-status').textContent).toBe('Редактирование · 1 треков');
    const input = screen.getByPlaceholderText('Название плейлиста') as HTMLInputElement;
    expect(input.value).toBe('Мой сет');
    fireEvent.change(input, { target: { value: 'Переименован' } });
    fireEvent.click(screen.getByTestId('playlist-editor-save'));
    const s = useCatalogStore.getState();
    expect(s.playlists).toHaveLength(1);
    expect(s.playlists[0]).toMatchObject({ id: 5, name: 'Переименован' });
  });

  it('▶ грузит плейлист, ✎ редактирует, строка раскрывает треки, ✕ у трека убирает его', () => {
    const loadPlaylist = vi.fn();
    useCatalogStore.setState({ playlists: [{ id: 5, name: 'Мой сет', tracks: [entry(1, 'A'), entry(2, 'B')] }], loadPlaylist });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    const group = screen.getByTestId('playlist-group-5');
    fireEvent.click(within(group).getByRole('button', { name: /Загрузить плейлист/ }));
    expect(loadPlaylist).toHaveBeenCalledWith(5);
    fireEvent.click(screen.getByTestId('playlist-row-5'));
    expect(within(group).getByText('A', { selector: 'span' })).toBeTruthy();
    fireEvent.click(screen.getByTestId('playlist-track-remove-5-1'));
    expect(useCatalogStore.getState().playlists[0].tracks.map(t => t.trackId)).toEqual([2]);
    fireEvent.click(within(group).getByRole('button', { name: /Редактировать плейлист/ }));
    expect(screen.getByTestId('playlist-editor-status').textContent).toBe('Редактирование · 1 треков');
  });

  it('мозаика: 1/2/3/4+ обложек, 3-й во всю ширину; мета «N трек/трека/треков»', () => {
    useTrackStore.setState({
      tracksMeta: [
        { id: '1', title: 'A', index: 0, coverArtUrl: 'a.jpg' },
        { id: '2', title: 'B', index: 1, coverArtUrl: 'b.jpg' },
        { id: '3', title: 'C', index: 2, coverArtUrl: 'c.jpg' },
        { id: '4', title: 'D', index: 3, coverArtUrl: 'd.jpg' },
      ],
    });
    useCatalogStore.setState({
      playlists: [
        { id: 11, name: 'Один', tracks: [entry(1, 'A')] },
        { id: 12, name: 'Три', tracks: [entry(1, 'A'), entry(2, 'B'), entry(3, 'C')] },
        { id: 13, name: 'Четыре', tracks: [entry(1, 'A'), entry(2, 'B'), entry(3, 'C'), entry(4, 'D')] },
      ],
    });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    expect(screen.getByTestId('playlist-mosaic-11').children).toHaveLength(1);
    expect(screen.getByTestId('playlist-mosaic-11').className).toContain('bl-pl-mosaic--1');
    expect(screen.getByTestId('playlist-mosaic-12').children).toHaveLength(3);
    expect(screen.getByTestId('playlist-mosaic-12').className).toContain('bl-pl-mosaic--3');
    expect(screen.getByTestId('playlist-mosaic-13').children).toHaveLength(4);
    expect(screen.getByTestId('playlist-meta-12').textContent).toBe('3 трека');
    expect(screen.getByTestId('playlist-meta-11').textContent).toBe('1 трек');
  });

  it('✕ Удалить в редакторе удаляет плейлист и закрывает режим', () => {
    useCatalogStore.setState({ playlists: [{ id: 5, name: 'Мой сет', tracks: [entry(1, 'A')] }] });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    fireEvent.click(within(screen.getByTestId('playlist-group-5')).getByRole('button', { name: /Редактировать плейлист/ }));
    fireEvent.click(screen.getByTestId('playlist-editor-delete'));
    expect(useCatalogStore.getState().playlists).toHaveLength(0);
    expect(useCatalogStore.getState().isBuilding).toBe(false);
  });
});
