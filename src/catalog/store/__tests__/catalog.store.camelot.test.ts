import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ getAllTrackMetas: vi.fn() }));

vi.mock('../../../services/idb.service', async (orig) => ({
  ...(await orig<typeof import('../../../services/idb.service')>()),
  getAllTrackMetas: h.getAllTrackMetas,
}));

import { useCatalogStore } from '../catalog.store';
import { emptyCamelotLibrary } from '../../camelot-wheel';

describe('C1.1 · catalog.store · camelotFilter / camelotLibrary', () => {
  beforeEach(() => {
    h.getAllTrackMetas.mockReset();
    useCatalogStore.setState({
      selectedTrackId: null,
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
      camelotLoaded: false,
      colorMode: 'mono',
    });
  });

  it('toggleCamelotFilter: клик → фильтр, другой → смена, повторный → сброс', () => {
    const { toggleCamelotFilter } = useCatalogStore.getState();
    toggleCamelotFilter('9A');
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9A');
    toggleCamelotFilter('8B');
    expect(useCatalogStore.getState().camelotFilter.key).toBe('8B');
    toggleCamelotFilter('8B');
    expect(useCatalogStore.getState().camelotFilter.key).toBeNull();
  });

  it('фильтр и выбранный трек независимы', () => {
    const s = useCatalogStore.getState();
    s.selectTrack(7);
    s.toggleCamelotFilter('9A');
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9A');
    useCatalogStore.getState().selectTrack(8);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9A');
    useCatalogStore.getState().resetCamelotFilter();
    expect(useCatalogStore.getState().selectedTrackId).toBe(8);
  });

  it('setCamelotMode меняет только mode; сброс сохраняет mode', () => {
    const s = useCatalogStore.getState();
    s.toggleCamelotFilter('9B');
    s.setCamelotMode('compatible');
    expect(useCatalogStore.getState().camelotFilter).toEqual({ key: '9B', mode: 'compatible' });
    useCatalogStore.getState().resetCamelotFilter();
    expect(useCatalogStore.getState().camelotFilter).toEqual({ key: null, mode: 'compatible' });
    useCatalogStore.getState().setCamelotMode('exact');
    expect(useCatalogStore.getState().camelotFilter.mode).toBe('exact');
  });

  it('reloadCamelotLibrary строит индекс из getAllTrackMetas', async () => {
    h.getAllTrackMetas.mockResolvedValue([
      { id: 1, title: 'A', trackMeta: { key: 'G major' } },
      { id: 2, title: 'B', trackMeta: { key: 'Am' } },
      { id: 3, title: 'C', trackMeta: null },
    ]);
    await useCatalogStore.getState().reloadCamelotLibrary();
    const st = useCatalogStore.getState();
    expect(st.camelotLoaded).toBe(true);
    expect(st.camelotLibrary.index.counts['9B']).toBe(1);
    expect(st.camelotLibrary.index.counts['8A']).toBe(1);
    expect(st.camelotLibrary.index.withoutKey).toBe(1);
    expect(st.camelotLibrary.byTrack[1].key).toBe('9B');
    expect(st.camelotLibrary.byTrack[3].key).toBeNull();
  });

  it('reloadCamelotLibrary: ошибка IDB не роняет стор', async () => {
    h.getAllTrackMetas.mockRejectedValue(new Error('no idb'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(useCatalogStore.getState().reloadCamelotLibrary()).resolves.toBeUndefined();
    expect(useCatalogStore.getState().camelotLoaded).toBe(true);
    expect(useCatalogStore.getState().camelotLibrary.index.total).toBe(0);
    warn.mockRestore();
  });

  it('ADD21 · colorMode: mono → spectrum → mono, фильтр и выбор не меняются', () => {
    useCatalogStore.setState({ selectedTrackId: 7, camelotFilter: { key: '9B', mode: 'exact' } });
    expect(useCatalogStore.getState().colorMode).toBe('mono');
    useCatalogStore.getState().toggleColorMode();
    expect(useCatalogStore.getState().colorMode).toBe('spectrum');
    useCatalogStore.getState().toggleColorMode();
    expect(useCatalogStore.getState().colorMode).toBe('mono');
    expect(useCatalogStore.getState().selectedTrackId).toBe(7);
    expect(useCatalogStore.getState().camelotFilter.key).toBe('9B');
  });

  it('ADD22 · centerTab: catalog по умолчанию → collection → catalog', () => {
    expect(useCatalogStore.getState().centerTab).toBe('catalog');
    useCatalogStore.getState().setCenterTab('collection');
    expect(useCatalogStore.getState().centerTab).toBe('collection');
    useCatalogStore.getState().setCenterTab('catalog');
    expect(useCatalogStore.getState().centerTab).toBe('catalog');
  });
});
