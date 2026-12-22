/**
 * P8-1 + C1.3: кнопка «Back» в Track Card + модалка подтверждения.
 * Prod-like: `window.trackCatalog` НЕ задаём — матрица читает только TrackMeta.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const startBackSplit = vi.fn();
const isBackSplitAvailableMock = vi.fn(() => true);
vi.mock('../../../services/back-split.service', () => ({
  startBackSplit: (...a: unknown[]) => startBackSplit(...a),
  isBackSplitAvailable: () => isBackSplitAvailableMock(),
}));

const isWithinDailyLimit = vi.fn(() => true);
vi.mock('../../../services/mvsep.service', () => ({
  isWithinDailyLimit: () => isWithinDailyLimit(),
}));

vi.mock('../../../stores/mvsep-key.store', () => ({
  useMvsepKeyStore: { getState: () => ({ apiKey: null }) },
}));

import { BackSplitControl } from '../BackSplitControl';
import { backButtonMode } from '../../back-split-ui';
import type { TrackMeta } from '../../../stores/track.store';

const baseMeta = (over: Partial<TrackMeta> = {}): TrackMeta => ({
  id: '7',
  title: 'Song',
  index: 0,
  hasVocals: true,
  hasLead: false,
  hasBacking: false,
  backSplitStatus: null,
  mvsepStatus: null,
  ...over,
});

describe('C1.3 · backButtonMode (чистая матрица)', () => {
  it('hidden: main делится / нет вокала', () => {
    expect(backButtonMode(baseMeta({ mvsepStatus: 'processing' }))).toBe('hidden');
    expect(backButtonMode(baseMeta({ hasVocals: false }))).toBe('hidden');
  });

  it('active: hasLead / hasBacking / done', () => {
    expect(backButtonMode(baseMeta({ hasLead: true }))).toBe('active');
    expect(backButtonMode(baseMeta({ hasBacking: true }))).toBe('active');
    expect(backButtonMode(baseMeta({ backSplitStatus: 'done' }))).toBe('active');
  });

  it('running: backRunning / queued / waiting_lock / processing', () => {
    expect(backButtonMode(baseMeta(), { backRunning: true })).toBe('running');
    expect(backButtonMode(baseMeta({ backSplitStatus: 'queued' }))).toBe('running');
    expect(backButtonMode(baseMeta({ backSplitStatus: 'waiting_lock' }))).toBe('running');
    expect(backButtonMode(baseMeta({ backSplitStatus: 'processing' }))).toBe('running');
  });

  it('empty', () => {
    expect(backButtonMode(baseMeta({ backSplitStatus: 'empty' }))).toBe('empty');
  });

  it('retry для всех повторяемых статусов', () => {
    const retry: NonNullable<TrackMeta['backSplitStatus']>[] = [
      'failed', 'interrupted', 'cancelled', 'cancelled_after_submit', 'skipped_quota',
    ];
    for (const st of retry) {
      expect(backButtonMode(baseMeta({ backSplitStatus: st }))).toBe('retry');
    }
  });

  it('ready: манифеста нет', () => {
    expect(backButtonMode(baseMeta())).toBe('ready');
  });
});

describe('C1.3 · BackSplitControl', () => {
  beforeEach(() => {
    startBackSplit.mockReset();
    isBackSplitAvailableMock.mockReset().mockReturnValue(true);
    isWithinDailyLimit.mockReset().mockReturnValue(true);
  });

  it('kill-switch off → ни кнопки, ни active-индикатора, ни empty-подписи', () => {
    isBackSplitAvailableMock.mockReturnValue(false);
    const { rerender } = render(<BackSplitControl meta={baseMeta()} />);
    expect(screen.queryByTestId('back-split-btn')).toBeNull();
    rerender(<BackSplitControl meta={baseMeta({ hasBacking: true })} />);
    expect(screen.queryByTestId('back-split-active')).toBeNull();
    expect(screen.queryByTestId('back-split-empty')).toBeNull();
  });

  it('ready → спокойная кнопка «Разделить вокал на Back» (без active-класса)', () => {
    render(<BackSplitControl meta={baseMeta()} />);
    const btn = screen.getByTestId('back-split-btn');
    expect(btn.textContent).toBe('Разделить вокал на Back');
    expect(btn.className).toContain('bl-back-btn');
    expect(btn.className).not.toContain('bl-back-btn--active');
  });

  it('retry → «Повторить Back»', () => {
    render(<BackSplitControl meta={baseMeta({ backSplitStatus: 'failed' })} />);
    expect(screen.getByTestId('back-split-btn').textContent).toBe('Повторить Back');
  });

  it('empty → подпись без кнопки', () => {
    render(<BackSplitControl meta={baseMeta({ backSplitStatus: 'empty' })} />);
    expect(screen.getByTestId('back-split-empty').textContent).toBe('Модель не выделила Back');
    expect(screen.queryByTestId('back-split-btn')).toBeNull();
  });

  it('active (hasBacking): «Back ✓», aria-pressed=true, glow-класс, клик без модалки/старта', () => {
    render(<BackSplitControl meta={baseMeta({ hasBacking: true })} />);
    const btn = screen.getByTestId('back-split-active');
    expect(btn.textContent).toBe('Back ✓');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.className).toContain('bl-back-btn--active');
    fireEvent.click(btn);
    expect(screen.queryByTestId('back-split-modal')).toBeNull();
    expect(startBackSplit).not.toHaveBeenCalled();
  });

  it('active (done): «Back ✓» вместо hidden', () => {
    render(<BackSplitControl meta={baseMeta({ backSplitStatus: 'done' })} />);
    expect(screen.getByTestId('back-split-active').textContent).toBe('Back ✓');
    expect(screen.queryByTestId('back-split-btn')).toBeNull();
  });

  it('running (backRunning): disabled, «Back…», класс --running', () => {
    render(<BackSplitControl meta={baseMeta()} backRunning />);
    const btn = screen.getByTestId('back-split-running') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('Back…');
    expect(btn.className).toContain('bl-back-btn--running');
    expect(screen.queryByTestId('back-split-btn')).toBeNull();
  });

  it('running (статус queued): disabled-кнопка', () => {
    render(<BackSplitControl meta={baseMeta({ backSplitStatus: 'queued' })} />);
    expect((screen.getByTestId('back-split-running') as HTMLButtonElement).disabled).toBe(true);
  });

  it('hidden (нет вокала) → рендер пуст', () => {
    const { container } = render(<BackSplitControl meta={baseMeta({ hasVocals: false })} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByTestId('back-split-btn')).toBeNull();
    expect(screen.queryByTestId('back-split-empty')).toBeNull();
    expect(screen.queryByTestId('back-split-active')).toBeNull();
  });

  it('клик → модалка с предупреждением; confirm зовёт startBackSplit(7) и закрывает', async () => {
    startBackSplit.mockResolvedValueOnce('started');
    render(<BackSplitControl meta={baseMeta()} />);
    fireEvent.click(screen.getByTestId('back-split-btn'));

    const modal = screen.getByTestId('back-split-modal');
    expect(modal.textContent).toContain('MVSep');
    expect(modal.textContent).toContain('Оригинал вокала сохраняется');

    fireEvent.click(screen.getByTestId('back-split-confirm'));
    await waitFor(() => expect(startBackSplit).toHaveBeenCalledWith(7));
    await waitFor(() => expect(screen.queryByTestId('back-split-modal')).toBeNull());
  });

  it('Escape / оверлей / Отмена закрывают модалку', () => {
    render(<BackSplitControl meta={baseMeta()} />);
    /** `window.dispatchEvent` в setup.ts подменён заглушкой — шлём в обход. */
    const escape = () =>
      fireEvent.keyDown(document.body, { key: 'Escape' });

    fireEvent.click(screen.getByTestId('back-split-btn'));
    escape();
    expect(screen.queryByTestId('back-split-modal')).toBeNull();

    fireEvent.click(screen.getByTestId('back-split-btn'));
    fireEvent.click(screen.getByTestId('back-split-overlay'));
    expect(screen.queryByTestId('back-split-modal')).toBeNull();

    fireEvent.click(screen.getByTestId('back-split-btn'));
    fireEvent.click(screen.getByTestId('back-split-cancel'));
    expect(screen.queryByTestId('back-split-modal')).toBeNull();
    expect(startBackSplit).not.toHaveBeenCalled();
  });

  it('дневной лимит исчерпан → confirm disabled, предупреждение, клик не стартует', () => {
    isWithinDailyLimit.mockReturnValueOnce(false);
    render(<BackSplitControl meta={baseMeta()} />);
    fireEvent.click(screen.getByTestId('back-split-btn'));

    expect(screen.getByText(/Дневной лимит MVSep исчерпан/)).toBeTruthy();
    const confirm = screen.getByTestId('back-split-confirm') as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(confirm);
    expect(startBackSplit).not.toHaveBeenCalled();
  });

  it('startBackSplit вернул skipped_quota → модалка открыта, confirm disabled', async () => {
    startBackSplit.mockResolvedValueOnce('skipped_quota');
    render(<BackSplitControl meta={baseMeta()} />);
    fireEvent.click(screen.getByTestId('back-split-btn'));
    fireEvent.click(screen.getByTestId('back-split-confirm'));

    await waitFor(() => expect(screen.getByText(/Дневной лимит MVSep исчерпан/)).toBeTruthy());
    expect(screen.getByTestId('back-split-modal')).toBeTruthy();
    expect((screen.getByTestId('back-split-confirm') as HTMLButtonElement).disabled).toBe(true);
  });

  it('stopPropagation: клик по кнопке не всплывает к контейнеру', () => {
    const parentSpy = vi.fn();
    render(<div onClick={parentSpy}><BackSplitControl meta={baseMeta()} /></div>);
    fireEvent.click(screen.getByTestId('back-split-btn'));
    expect(parentSpy).not.toHaveBeenCalled();
  });

  it('stopPropagation: клик по оверлею закрывает модалку и не всплывает к контейнеру', () => {
    const parentSpy = vi.fn();
    render(<div onClick={parentSpy}><BackSplitControl meta={baseMeta()} /></div>);
    fireEvent.click(screen.getByTestId('back-split-btn'));
    parentSpy.mockClear();
    fireEvent.click(screen.getByTestId('back-split-overlay'));
    expect(screen.queryByTestId('back-split-modal')).toBeNull();
    expect(parentSpy).not.toHaveBeenCalled();
  });
});
