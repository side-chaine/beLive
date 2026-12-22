import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const queueState = vi.hoisted(() => ({ pending: false }));
const statsState = vi.hoisted(() => ({
  value: null as null | { minutes: number; runs: number; lastAt: number | null; lastDay: string | null; blocksDone: number | null; blocksTotal: number; blockRuns: number },
  blockIds: [] as string[],
}));

vi.mock('../../hooks/useTrackStats', () => ({
  useTrackStats: (_trackId: string | null, blockIds: string[]) => {
    statsState.blockIds = blockIds;
    return statsState.value;
  },
}));

vi.mock('../../../avatar/AvatarEngine', () => ({
  AvatarEngine: () => <div data-testid="avatar" />,
}));

vi.mock('../../../services/audio-analysis-queue.service', () => ({
  subscribeAnalysisQueue: () => () => {},
  isTrackAnalysisPending: () => queueState.pending,
}));

vi.mock('../BackSplitControl', () => ({
  BackSplitControl: ({ meta, backRunning }: { meta: { id: string }; backRunning?: boolean }) => (
    <div
      data-testid="back-split-mock"
      data-track={meta.id}
      data-running={backRunning ? '1' : '0'}
    />
  ),
}));

import { TrackCard } from '../TrackCard';
import { useTrackStore } from '../../../stores/track.store';
import type { TrackMeta } from '../../../stores/track.store';
import { useMvsepStore } from '../../../stores/mvsep.store';
import { useCatalogStore } from '../../store/catalog.store';
import { buildCamelotLibrary, emptyCamelotLibrary } from '../../camelot-wheel';

const track = (over: Partial<TrackMeta> = {}): TrackMeta => ({
  id: '7',
  title: 'Artist - Song',
  index: 0,
  ...over,
});

describe('C1.0 · TrackCard', () => {
  beforeEach(() => {
    queueState.pending = false;
    statsState.value = null;
    statsState.blockIds = [];
    useTrackStore.setState({ tracksMeta: [] });
    useMvsepStore.setState({ activeJobs: new Map() });
    useCatalogStore.setState({
      camelotFilter: { key: null, mode: 'exact' },
      camelotLibrary: emptyCamelotLibrary(),
    });
  });

  it('пустое состояние: аватар + подсказка', () => {
    render(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    expect(screen.getByTestId('track-card-empty').textContent).toContain('Выбери трек в каталоге');
    expect(screen.getByTestId('avatar')).toBeTruthy();
  });

  it('выбранный трек: название, аватара нет', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('track-card')).toBeTruthy();
    expect(screen.getByTestId('track-card-title').textContent).toBe('Artist — Song');
    expect(screen.queryByTestId('avatar')).toBeNull();
  });

  it('id не найден → пустое состояние', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={99} onDelete={vi.fn()} />);
    expect(screen.getByTestId('track-card-empty')).toBeTruthy();
  });

  it('нет метаданных (пустой список) → пустое состояние', () => {
    render(<TrackCard selectedTrackId={5} onDelete={vi.fn()} />);
    expect(screen.getByTestId('track-card-empty')).toBeTruthy();
  });

  it('× в строке названия → onDelete(id, label), aria-label с названием', () => {
    const onDelete = vi.fn();
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={onDelete} />);
    const del = screen.getByTestId('track-card-delete');
    expect(del.textContent).toBe('×');
    expect(del.getAttribute('aria-label')).toBe('Удалить трек: Artist — Song');
    expect(del.getAttribute('title')).toBe('Удалить трек');
    expect(del.closest('.bl-track-card--selected')).toBeTruthy();
    fireEvent.click(del);
    expect(onDelete).toHaveBeenCalledWith(7, 'Artist — Song');
  });

  it('C1.1: блок Камелота — первый элемент карточки; в пустом состоянии (ADD8) — карта библиотеки', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([{ id: 7, trackMeta: { key: 'G major' } }]),
    });
    const { rerender } = render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const card = screen.getByTestId('track-card');
    expect(card.firstElementChild?.getAttribute('data-testid')).toBe('camelot-block');
    expect(card.firstElementChild?.getAttribute('data-camelot-mode')).toBe('selected');
    expect(screen.getByTestId('camelot-wheel')).toBeTruthy();

    rerender(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    const emptyCard = screen.getByTestId('track-card-empty');
    expect(emptyCard.firstElementChild?.getAttribute('data-testid')).toBe('camelot-block');
    expect(emptyCard.firstElementChild?.getAttribute('data-camelot-mode')).toBe('map');
    expect(screen.getByTestId('camelot-wheel')).toBeTruthy();
    expect(document.querySelectorAll('.bl-camelot-cell--selected')).toHaveLength(0);
  });

  it('C1.1: тональность выбранного трека из индекса → центр 9B / G major + RU-подпись', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'G major', analysisEngine: '@libraz/libsonare@1.1.0' } },
      ]),
    });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-wheel').textContent).toContain('G major');
    expect(screen.getByTestId('camelot-caption').textContent).toBe('соль мажор');
    expect(screen.getByTestId('camelot-caption').getAttribute('title')).toBe('соль мажор · аудио-анализ');
  });

  it('ADD8 · нет тональности у выбранного трека → круг на месте, центр «— / не определена», amber нет', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-wheel')).toBeTruthy();
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('—');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('не определена');
    expect(document.querySelectorAll('.bl-camelot-cell--selected')).toHaveLength(0);
  });

  it('C1.3: Back-блок — последний элемент карточки (sticky-обёртка), в пустом состоянии нет', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    const { rerender } = render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const card = screen.getByTestId('track-card');
    expect(card.lastElementChild?.getAttribute('data-testid')).toBe('track-card-back');
    expect(screen.getByTestId('back-split-mock').getAttribute('data-track')).toBe('7');

    rerender(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    expect(screen.queryByTestId('track-card-back')).toBeNull();
    expect(screen.queryByTestId('back-split-mock')).toBeNull();
  });

  it('C1.3: backRunning из activeJobs (kind=back, тот же trackId)', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('back-split-mock').getAttribute('data-running')).toBe('0');

    act(() => {
      useMvsepStore.getState().addJob('h1', 99, 'other.mp3', 'none', Date.now(), 'back');
    });
    expect(screen.getByTestId('back-split-mock').getAttribute('data-running')).toBe('0');

    act(() => {
      useMvsepStore.getState().addJob('h2', 7, 'song.mp3', 'none', Date.now(), 'back');
    });
    expect(screen.getByTestId('back-split-mock').getAttribute('data-running')).toBe('1');
  });

  it('ADD8 · map: без выбранного трека — карта библиотеки + аватар и подсказка, без «Удалить» и Back', () => {
    useTrackStore.setState({ tracksMeta: [track(), track({ id: '8', title: 'Other - Tune', index: 1 })] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'G major' } },
        { id: 8, trackMeta: { key: 'Am' } },
      ]),
    });
    render(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    const empty = screen.getByTestId('track-card-empty');
    expect(empty.firstElementChild?.getAttribute('data-camelot-mode')).toBe('map');
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('2');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('выбери трек');
    expect(screen.getByTestId('camelot-cell-9B').getAttribute('data-camelot-count')).toBe('1');
    expect(screen.getByTestId('avatar')).toBeTruthy();
    expect(empty.textContent).toContain('Выбери трек в каталоге');
    expect(screen.queryByTestId('track-card-delete')).toBeNull();
    expect(screen.queryByTestId('track-card-back')).toBeNull();
  });

  it('ADD8 · empty: библиотека пуста → «Нет треков», без круга, аватар и подсказка на месте', () => {
    render(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-block').getAttribute('data-camelot-mode')).toBe('empty');
    expect(screen.getByTestId('camelot-empty').textContent).toContain('Нет треков');
    expect(screen.queryByTestId('camelot-wheel')).toBeNull();
    expect(screen.getByTestId('avatar')).toBeTruthy();
    expect(screen.getByTestId('track-card-empty').textContent).toContain('Выбери трек в каталоге');
  });

  it('ADD8 · map: клик по ячейке включает фильтр, повторный — сбрасывает (фильтр не зависит от выбора трека)', () => {
    useTrackStore.setState({ tracksMeta: [track(), track({ id: '8', title: 'Other - Tune', index: 1 })] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'G major' } },
        { id: 8, trackMeta: { key: 'Am' } },
      ]),
    });
    render(<TrackCard selectedTrackId={null} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByTestId('camelot-cell-8A'));
    expect(useCatalogStore.getState().camelotFilter).toEqual({ key: '8A', mode: 'exact' });
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('camelot-cell-8A'));
    expect(useCatalogStore.getState().camelotFilter.key).toBeNull();
  });

  it('ADD9 · статус «анализирую…»: трек в очереди анализа без тональности → центр «анализирую…», после — «не определена»', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    queueState.pending = true;
    const { rerender } = render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('—');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('анализирую…');
    queueState.pending = false;
    rerender(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('не определена');
  });

  it('ADD13 · центр Камелота — 2 строки (BPM уходит в полосу под блоком)', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([{ id: 7, trackMeta: { key: 'G major', bpm: 92 } }]),
    });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('9B');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('G major');
    expect(screen.queryByTestId('camelot-center-bpm')).toBeNull();
  });

  it('ADD17 · «Моя практика»: 2×2 плитки с «—» и подпись, без выдуманных чисел', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const block = screen.getByTestId('practice-block');
    expect(block.textContent).toContain('МОЯ ПРАКТИКА');
    for (const id of ['practice-minutes', 'practice-runs', 'practice-blocks', 'practice-last']) {
      expect(screen.getByTestId(id).textContent).toBe('—');
    }
    expect(screen.getByTestId('practice-hint').textContent).toBe('Статистика появится после первой репетиции');
    expect(block.textContent).not.toMatch(/\d/);
  });

  it('ADD26 · «Моя практика» с данными: минуты/прогоны/блоки/последний раз, hint скрыт', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    statsState.value = { minutes: 2, runs: 1, lastAt: Date.now(), lastDay: '2020-03-05', blocksDone: 2, blocksTotal: 5, blockRuns: 3 };
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.getByTestId('practice-minutes').textContent).toBe('2');
    expect(screen.getByTestId('practice-runs').textContent).toBe('1');
    expect(screen.getByTestId('practice-blocks').textContent).toBe('3');
    expect(screen.getByText('минут с треком')).toBeTruthy();
    expect(screen.getByText('Блок Loop')).toBeTruthy();
    expect(screen.getByTestId('practice-last').textContent).toBe('05.03');
    expect(screen.getByTestId('practice-hint').textContent).toBe('');
  });

  it('ADD18 · × доступен с клавиатуры (button) и не выбивает название', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const del = screen.getByTestId('track-card-delete') as HTMLButtonElement;
    expect(del.tagName).toBe('BUTTON');
    expect(del.getAttribute('type')).toBe('button');
    const row = del.parentElement as HTMLElement;
    expect(row.querySelector('[data-testid="track-card-title"]')?.textContent).toBe('Artist — Song');
  });

  it('ADD17 · порядок Track Card: Камелот → трек → Удалить → практика → Back (Back — последний)', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const card = screen.getByTestId('track-card');
    const order = [...card.children].map((el) => el.getAttribute('data-testid'));
    expect(order[0]).toBe('camelot-block');
    expect(order).not.toContain('track-card-delete');
    expect(order.indexOf('practice-block')).toBeGreaterThan(0);
    expect(order[order.length - 1]).toBe('track-card-back');
  });

  it('ADD21 · мета-строка под названием: только BPM (тональность не дублируется)', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([
        { id: 7, trackMeta: { key: 'G major', bpm: 92, analysisEngine: '@libraz/libsonare@1.1.0' } },
      ]),
    });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    const meta = screen.getByTestId('track-card-meta');
    expect(meta.textContent).toBe('92 BPM');
    expect(meta.getAttribute('title')).toBe('92 BPM · аудио-анализ');
    expect(meta.textContent).not.toContain('мажор');
    expect(screen.getByTestId('camelot-caption').textContent).toBe('соль мажор');
  });

  it('ADD21 · мета-строка не рисуется без BPM', () => {
    useTrackStore.setState({ tracksMeta: [track()] });
    useCatalogStore.setState({
      camelotLibrary: buildCamelotLibrary([{ id: 7, trackMeta: { key: 'G major' } }]),
    });
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(screen.queryByTestId('track-card-meta')).toBeNull();
  });

  it('ADD25 · blockIds выбранного трека уходят в useTrackStats; 0 из 6 и «—» без блоков', () => {
    useTrackStore.setState({ tracksMeta: [track({ blockIds: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] })] });
    statsState.value = { minutes: 0, runs: 0, lastAt: null, lastDay: null, blocksDone: 0, blocksTotal: 6, blockRuns: 0 };
    const { unmount } = render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(statsState.blockIds).toEqual(['b1', 'b2', 'b3', 'b4', 'b5', 'b6']);
    expect(screen.getByTestId('practice-blocks').textContent).toBe('—');
    unmount();

    useTrackStore.setState({ tracksMeta: [track()] });
    statsState.value = { minutes: 0, runs: 0, lastAt: null, lastDay: null, blocksDone: null, blocksTotal: 0, blockRuns: 0 };
    render(<TrackCard selectedTrackId={7} onDelete={vi.fn()} />);
    expect(statsState.blockIds).toEqual([]);
    expect(screen.getByTestId('practice-blocks').textContent).toBe('—');
  });

});
