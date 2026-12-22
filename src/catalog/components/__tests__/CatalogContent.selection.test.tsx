import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

vi.mock('../BackSplitControl', () => ({
  BackSplitControl: () => null,
}));
vi.mock('../../../services/auth.service', () => ({
  authService: {
    refreshSession: vi.fn().mockResolvedValue(null),
    applySession: vi.fn(),
  },
}));

import { CatalogContent } from '../CatalogContent';
import { useTrackStore } from '../../../stores/track.store';
import type { TrackMeta } from '../../../stores/track.store';
import { useCatalogStore } from '../../store/catalog.store';
import { buildCamelotLibrary, emptyCamelotLibrary } from '../../camelot-wheel';

const tracks: TrackMeta[] = [
  { id: '7', title: 'Artist - Song', index: 0 },
  { id: '8', title: 'Other - Tune', index: 1 },
];

const props = (play = vi.fn()) => ({
  color: '#fff',
  handleZip: async () => {},
  play,
  del: () => {},
});

describe('C1.0 · CatalogContent · выбор ≠ запуск', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', {
      value: vi.fn(), writable: true, configurable: true,
    });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
    });
  });

  it('клик по строке: выбор, play НЕ вызван', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    fireEvent.click(screen.getByLabelText('Выбрать Artist — Song'));
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(play).not.toHaveBeenCalled();
  });

  it('GO вызывает play(index) своей строки', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    fireEvent.click(screen.getAllByTestId('track-go-btn')[1]);
    expect(play).toHaveBeenCalledWith(1);
  });

  it('клик по GO не меняет выбор строки (stopPropagation)', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    fireEvent.click(screen.getAllByTestId('track-go-btn')[0]);
    expect(useCatalogStore.getState().selectedTrackId).toBeNull();
  });

  it('Enter по строке = выбор, без play', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    fireEvent.keyDown(screen.getByLabelText('Выбрать Other — Tune'), { key: 'Enter' });
    expect(useCatalogStore.getState().selectedTrackId).toBe(8);
    expect(play).not.toHaveBeenCalled();
  });

  it('выбранная строка помечена aria-pressed и классом', () => {
    useCatalogStore.setState({ selectedTrackId: 7 });
    render(<CatalogContent {...props()} />);
    const row = screen.getByLabelText('Выбрать Artist — Song');
    expect(row.getAttribute('aria-pressed')).toBe('true');
    expect(row.className).toContain('bl-track-row-selected');
  });

  it('C1.1 ADD6: выделенная строка — без оранжевого фона и без ▶ в тексте', () => {
    useCatalogStore.setState({ selectedTrackId: 7 });
    render(<CatalogContent {...props()} />);
    const row = screen.getByLabelText('Выбрать Artist — Song');
    expect(row.className).toContain('bl-track-row-selected');
    expect(row.getAttribute('aria-pressed')).toBe('true');
    expect(row.style.background).not.toContain('255, 140, 0');
    expect(row.style.border).not.toContain('255, 140, 0');
    const title = screen.getByText('Artist — Song');
    expect(title.style.color).not.toContain('255, 140, 0');
    expect(row.textContent).not.toContain('▶ Artist');
    expect(row.textContent).toContain('Artist — Song');
  });

  it('в строке есть GO и нет ✕', () => {
    render(<CatalogContent {...props()} />);
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(2);
    expect(screen.queryByText('✕')).toBeNull();
  });

  it('pending-трек: GO disabled', () => {
    useTrackStore.setState({
      tracksMeta: [{ id: '7', title: 'Artist - Song', index: 0, mvsepStatus: 'processing' }],
      currentTrackIndex: -1,
    });
    render(<CatalogContent {...props()} />);
    const go = screen.getByTestId('track-go-btn') as HTMLButtonElement;
    expect(go.disabled).toBe(true);
  });

  it('в строке нет бейджа стемов даже при vocalsData в trackCatalog', () => {
    vi.stubGlobal('trackCatalog', { tracks: [{ id: '7', vocalsData: {}, stemsData: { a: 1, b: 2 } }] });
    render(<CatalogContent {...props()} />);
    const row = screen.getByLabelText('Выбрать Artist — Song');
    expect(row.textContent).not.toContain('‹');
    vi.stubGlobal('trackCatalog', undefined);
  });
});

describe('C1.1 · CatalogContent · Camelot-фильтр', () => {
  beforeEach(() => {
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
    });
  });

  it('exact: в списке только треки этой тональности', () => {
    useCatalogStore.setState({
      camelotFilter: { key: '9A', mode: 'exact' },
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'Am' } },
        { id: 8, trackMeta: { key: 'Em' } },
      ]),
    });
    render(<CatalogContent {...props()} />);
    expect(screen.queryByLabelText('Выбрать Artist — Song')).toBeNull();
    expect(screen.getByLabelText('Выбрать Other — Tune')).toBeTruthy();
  });

  it('треки без тональности скрыты с подписью «Скрыто: N»', () => {
    useCatalogStore.setState({
      camelotFilter: { key: '9A', mode: 'exact' },
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: null },
        { id: 8, trackMeta: { key: 'Em' } },
      ]),
    });
    render(<CatalogContent {...props()} />);
    expect(screen.getByTestId('camelot-hidden-note').textContent).toBe('Скрыто: 1');
    expect(screen.queryByLabelText('Выбрать Artist — Song')).toBeNull();
    expect(screen.getByLabelText('Выбрать Other — Tune')).toBeTruthy();
  });

  it('пустое состояние фильтра: «В тональности 4A пока нет треков» + сброс', () => {
    useCatalogStore.setState({
      camelotFilter: { key: '4A', mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
    });
    render(<CatalogContent {...props()} />);
    expect(screen.getByTestId('camelot-empty-filter').textContent).toContain('В тональности 4A пока нет треков');
    expect(screen.getByTestId('camelot-hidden-note').textContent).toBe('Скрыто: 2');
    fireEvent.click(screen.getByTestId('camelot-empty-reset'));
    expect(useCatalogStore.getState().camelotFilter.key).toBeNull();
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(2);
  });

  it('чип «Сбросить фильтр» снимает фильтр и возвращает все треки', () => {
    useCatalogStore.setState({
      camelotFilter: { key: '9A', mode: 'exact' },
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'Em' } },
        { id: 8, trackMeta: { key: 'Am' } },
      ]),
    });
    render(<CatalogContent {...props()} />);
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(1);
    fireEvent.click(screen.getByTestId('camelot-reset-chip'));
    expect(useCatalogStore.getState().camelotFilter.key).toBeNull();
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(2);
  });

  it('compatible: соседи входят; exact: только сама', () => {
    const lib = buildCamelotLibrary([
      { id: 7, trackMeta: { key: 'Em' } },
      { id: 8, trackMeta: { key: 'Am' } },
    ]);
    useCatalogStore.setState({ camelotFilter: { key: '9A', mode: 'compatible' }, camelotLibrary: lib });
    const { unmount } = render(<CatalogContent {...props()} />);
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(2);
    unmount();

    useCatalogStore.setState({ camelotFilter: { key: '9A', mode: 'exact' }, camelotLibrary: lib });
    render(<CatalogContent {...props()} />);
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(1);
  });

  it('выбор трека в отфильтрованном списке не сбрасывает фильтр', () => {
    useCatalogStore.setState({
      camelotFilter: { key: '9B', mode: 'exact' },
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'G major' } },
        { id: 8, trackMeta: { key: 'Am' } },
      ]),
    });
    render(<CatalogContent {...props()} />);
    fireEvent.click(screen.getByLabelText('Выбрать Artist — Song'));
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9B');
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(1);
  });
});

describe('C1.1 ADD4 · CatalogContent · кнопка «+» в строке', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', {
      value: vi.fn(), writable: true, configurable: true,
    });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      isBuilding: true,
      buildingName: '',
      buildingTracks: [],
    });
  });

  it('кнопка «+»: класс bl-track-add, aria-label, data-testid', () => {
    render(<CatalogContent {...props()} />);
    const btns = screen.getAllByTestId('track-add-btn');
    expect(btns).toHaveLength(2);
    expect(btns[0].className).toContain('bl-track-add');
    expect(btns[0].textContent).toBe('+');
    expect(btns[0].getAttribute('aria-label')).toBe('Добавить в плейлист: Artist — Song');
    expect(btns[1].getAttribute('aria-label')).toBe('Добавить в плейлист: Other — Tune');
  });

  it('клик «+» добавляет трек в набор; строка не выбрана, play не вызван (stopPropagation)', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    fireEvent.click(screen.getAllByTestId('track-add-btn')[0]);
    expect(useCatalogStore.getState().buildingTracks.map((e) => e.trackId)).toEqual([7]);
    expect(useCatalogStore.getState().selectedTrackId).toBeNull();
    expect(play).not.toHaveBeenCalled();
  });

  it('трек уже в наборе → «✓» (зелёный активный), клик убирает из набора', () => {
    useCatalogStore.setState({ buildingTracks: [{ trackId: 7, title: 'Artist — Song', addedAt: '2026-12-21T00:00:00.000Z' }] });
    render(<CatalogContent {...props()} />);
    const btns = screen.getAllByTestId('track-add-btn');
    expect(btns).toHaveLength(2);
    expect(btns[0].textContent).toBe('✓');
    expect(btns[0].getAttribute('aria-pressed')).toBe('true');
    expect(btns[0].getAttribute('aria-label')).toBe('Убрать из плейлиста: Artist — Song');
    expect(btns[0].className).toContain('bl-track-add--in');
    expect(btns[1].textContent).toBe('+');
    fireEvent.click(btns[0]);
    expect(useCatalogStore.getState().buildingTracks).toEqual([]);
  });
});

describe('C1.1 ADD5 · CatalogContent · тултип «+»', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', {
      value: vi.fn(), writable: true, configurable: true,
    });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      isBuilding: true,
      buildingName: '',
      buildingTracks: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('hover 150ms → тултип сверху, текст и aria-describedby; mouseleave скрывает', () => {
    vi.useFakeTimers();
    render(<CatalogContent {...props()} />);
    const btn = screen.getAllByTestId('track-add-btn')[0];
    btn.getBoundingClientRect = () => ({
      top: 200, bottom: 230, left: 100, right: 130, width: 30, height: 30, x: 100, y: 200,
      toJSON: () => ({}),
    } as DOMRect);
    fireEvent.mouseEnter(btn);
    expect(screen.queryByTestId('track-add-tooltip')).toBeNull();
    act(() => { vi.advanceTimersByTime(150); });
    const tip = screen.getByTestId('track-add-tooltip');
    expect(tip.textContent).toBe('Добавить в плейлист');
    expect(tip.className).toContain('bl-track-add-tip--top');
    expect(tip.getAttribute('role')).toBe('tooltip');
    expect(btn.getAttribute('aria-describedby')).toBe('track-add-tooltip');
    fireEvent.mouseLeave(btn);
    expect(screen.queryByTestId('track-add-tooltip')).toBeNull();
  });

  it('первая строка у верха (top < 56) → flip вниз', () => {
    vi.useFakeTimers();
    render(<CatalogContent {...props()} />);
    const btn = screen.getAllByTestId('track-add-btn')[0];
    btn.getBoundingClientRect = () => ({
      top: 10, bottom: 40, left: 100, right: 130, width: 30, height: 30, x: 100, y: 10,
      toJSON: () => ({}),
    } as DOMRect);
    fireEvent.mouseEnter(btn);
    act(() => { vi.advanceTimersByTime(150); });
    expect(screen.getByTestId('track-add-tooltip').className).toContain('bl-track-add-tip--bottom');
  });

  it('focus показывает, клик скрывает', () => {
    vi.useFakeTimers();
    render(<CatalogContent {...props()} />);
    const btn = screen.getAllByTestId('track-add-btn')[0];
    btn.getBoundingClientRect = () => ({
      top: 200, bottom: 230, left: 100, right: 130, width: 30, height: 30, x: 100, y: 200,
      toJSON: () => ({}),
    } as DOMRect);
    fireEvent.focus(btn);
    act(() => { vi.advanceTimersByTime(150); });
    expect(screen.getByTestId('track-add-tooltip')).toBeTruthy();
    fireEvent.click(btn);
    expect(screen.queryByTestId('track-add-tooltip')).toBeNull();
  });

  it('вне режима набора «+» в строках нет', () => {
    useCatalogStore.setState({ isBuilding: false });
    render(<CatalogContent {...props()} />);
    expect(screen.queryAllByTestId('track-add-btn')).toHaveLength(0);
    expect(screen.getAllByTestId('track-go-btn')).toHaveLength(2);
  });

  it('бар набора: текст/счётчик, Сохранить disabled при 0, Отмена сбрасывает режим', () => {
    render(<CatalogContent {...props()} />);
    const bar = screen.getByTestId('playlist-builder-bar');
    expect(bar).toBeTruthy();
    expect(screen.getByTestId('playlist-builder-text').textContent).toBe('● Набор в плейлист «новый плейлист» · 0 треков');
    expect((screen.getByTestId('playlist-builder-save') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getAllByTestId('track-add-btn')[0]);
    expect(screen.getByTestId('playlist-builder-text').textContent).toBe('● Набор в плейлист «новый плейлист» · 1 треков');
    expect((screen.getByTestId('playlist-builder-save') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByTestId('playlist-builder-cancel'));
    expect(useCatalogStore.getState().isBuilding).toBe(false);
    expect(screen.queryByTestId('playlist-builder-bar')).toBeNull();
  });
});

describe('C1.1 ADD10 · CatalogContent · Publish убран', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', {
      value: vi.fn(), writable: true, configurable: true,
    });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      myMusicIds: [],
    });
  });

  it('в каталоге нет Publish; вкладки центра «Каталог 2» / «Коллекции 0»', () => {
    useCatalogStore.setState({ myMusicIds: [] });
    render(<CatalogContent {...props()} />);
    expect(screen.queryByText(/Publish/i)).toBeNull();
    expect(screen.queryByTestId('track-publish-btn')).toBeNull();
    expect(screen.getByTestId('center-tab-catalog').textContent).toBe('Каталог2');
    expect(screen.getByTestId('center-tab-collection').textContent).toBe('Коллекции0');
  });
});

describe('ADD21 · CatalogContent · инструменты Камелота в шапке списка', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', {
      value: vi.fn(), writable: true, configurable: true,
    });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: 7,
      searchQuery: '',
      camelotFilter: { key: '9B', mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      colorMode: 'mono',
    });
  });

  it('± и Спектр в .bl-center-tabs: режимы переключаются, выбор и фильтр не сбрасываются', () => {
    render(<CatalogContent {...props()} />);
    expect(document.querySelector('.bl-center-tabs')).toBeTruthy();
    const plus = screen.getByTestId('camelot-compatible-toggle');
    const spectrum = screen.getByTestId('camelot-spectrum-toggle');
    expect(plus.closest('.bl-center-tabs')).toBeTruthy();
    expect(spectrum.closest('.bl-center-tabs')).toBeTruthy();
    expect(plus.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(plus);
    expect(useCatalogStore.getState().camelotFilter.mode).toBe('compatible');
    expect(plus.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(spectrum);
    expect(useCatalogStore.getState().colorMode).toBe('spectrum');
    expect(spectrum.getAttribute('aria-pressed')).toBe('true');
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9B');
  });

  it('вкладки центра: «Коллекции» скрывает ±/Спектр, состояние не сбрасывается; ←/→ возвращают', () => {
    render(<CatalogContent {...props()} />);
    const catalogTab = screen.getByTestId('center-tab-catalog');
    const collTab = screen.getByTestId('center-tab-collection');
    expect(catalogTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('camelot-spectrum-toggle')).toBeTruthy();
    fireEvent.click(collTab);
    expect(collTab.getAttribute('aria-selected')).toBe('true');
    expect(useCatalogStore.getState().centerTab).toBe('collection');
    expect(screen.queryByTestId('camelot-compatible-toggle')).toBeNull();
    expect(screen.queryByTestId('camelot-spectrum-toggle')).toBeNull();
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9B');
    fireEvent.keyDown(collTab, { key: 'ArrowLeft' });
    expect(useCatalogStore.getState().centerTab).toBe('catalog');
    expect(screen.getByTestId('camelot-spectrum-toggle')).toBeTruthy();
  });
});

describe('ADD22 · CatalogContent · вкладка «Коллекции»', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'scrollTo', { value: vi.fn(), writable: true, configurable: true });
    useTrackStore.setState({ tracksMeta: tracks, currentTrackIndex: -1 });
    useCatalogStore.setState({
      selectedTrackId: null,
      searchQuery: '',
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      centerTab: 'collection',
      collectEdit: false,
      myMusicIds: [7],
      addToMyMusic: vi.fn().mockResolvedValue(undefined),
      removeFromMyMusic: vi.fn().mockResolvedValue(undefined),
    });
  });

  it('Коллекции: голова «Моя коллекция · 1 треков», строка трека, клик = выбор, × убирает, GO играет', () => {
    const play = vi.fn();
    render(<CatalogContent {...props(play)} />);
    expect(screen.getByTestId('collection-head')).toBeTruthy();
    expect(screen.getByTestId('collection-count').textContent).toBe('1 треков');
    expect(screen.getByTestId('collection-row-7')).toBeTruthy();
    fireEvent.click(screen.getByTestId('collection-row-7'));
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    fireEvent.click(screen.getByTestId('collection-remove-7'));
    expect(useCatalogStore.getState().removeFromMyMusic).toHaveBeenCalledWith(7);
    fireEvent.click(screen.getByTestId('track-go-btn'));
    expect(play).toHaveBeenCalledWith(0);
  });

  it('+ Добавить треки → collectionEdit: +/✓ в строках, бар; Готово возвращает в «Коллекции»', () => {
    render(<CatalogContent {...props()} />);
    fireEvent.click(screen.getByTestId('collection-add-btn'));
    expect(useCatalogStore.getState().collectEdit).toBe(true);
    expect(useCatalogStore.getState().centerTab).toBe('catalog');
    expect(screen.getByTestId('collection-edit-bar')).toBeTruthy();
    expect(screen.getByTestId('collection-edit-text').textContent).toContain('Добавление в коллекцию');
    expect(screen.getAllByTestId('track-add-btn')).toHaveLength(2);
    expect(screen.getByTestId('collection-edit-done')).toBeTruthy();
    fireEvent.click(screen.getByTestId('collection-edit-done'));
    expect(useCatalogStore.getState().collectEdit).toBe(false);
    expect(useCatalogStore.getState().centerTab).toBe('collection');
  });
});

