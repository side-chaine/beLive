import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../CatalogContent', () => ({ CatalogContent: () => <div data-testid="catalog-content" /> }));
vi.mock('../TrackCard', () => ({ TrackCard: () => <div data-testid="track-card" /> }));
vi.mock('../PortPanel', () => ({ PortPanel: () => <div data-testid="port-panel" /> }));
vi.mock('../../../components/UploadPanel', () => ({ UploadPanel: () => <div data-testid="upload-panel" /> }));
vi.mock('../../../services/track.actions', () => ({ loadTrack: vi.fn(), deleteTrack: vi.fn() }));
vi.mock('../../../services/upload.actions', () => ({ handleZipFileSelect: vi.fn() }));
vi.mock('../../../services/idb.service', () => ({
  getMyMusicIds: async () => [],
  loadPlaylists: async () => [],
  getAllTrackMetas: async () => [],
  getAllTracks: async () => [],
}));

import { CatalogLayout } from '../CatalogLayout';
import { useUIStore } from '../../../stores/ui.store';

// flake-guard: полный render CatalogLayout под параллельной нагрузкой > 5 с
vi.setConfig({ testTimeout: 15000 });

describe('ADD19 · CatalogLayout · кнопка «+ Добавить трек» в шапке COL2', () => {
  beforeEach(() => {
    useUIStore.setState({ catalogTab: 'my-music', activeFeedColumn: 0 });
  });

  it('кнопка открывает PORT-вкладку (та же goToUpload), «МОЯ МУЗЫКА» возвращает', () => {
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    const btn = screen.getByRole('button', { name: /Добавить трек/ });
    expect(btn.getAttribute('data-bl-hint-target')).toBe('upload');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText('ЗАГРУЗКА')).toBeNull();
    const portContainer = screen.getByTestId('port-panel').parentElement as HTMLElement;
    expect(portContainer.style.display).toBe('none');

    fireEvent.click(btn);
    expect(useUIStore.getState().catalogTab).toBe('upload');
    expect(portContainer.style.display).toBe('flex');
    expect(btn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByTestId('playlists-tab'));
    expect(useUIStore.getState().catalogTab).toBe('my-music');
    expect(portContainer.style.display).toBe('none');
  });

  it('активное состояние: aria-pressed и класс пилюли; «МОЯ МУЗЫКА» приглушена', () => {
    useUIStore.setState({ catalogTab: 'upload' });
    render(<CatalogLayout color="#fff" onClose={() => {}} />);
    const btn = screen.getByTestId('add-track-btn');
    expect(btn.className).toContain('bl-add-track');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.textContent).toBe('+ Добавить трек');
    const myMusic = screen.getByTestId('playlists-tab') as HTMLElement;
    expect(btn.className).toContain('bl-add-track--dim');
    expect(myMusic.className).toContain('bl-pl-tab--return');
    fireEvent.click(btn); // повторный клик оставляет вкладку открытой
    expect(useUIStore.getState().catalogTab).toBe('upload');
    fireEvent.click(myMusic);
    expect(useUIStore.getState().catalogTab).toBe('my-music');
    expect(screen.getByTestId('add-track-btn').className).not.toContain('bl-add-track--dim');
  });
});
