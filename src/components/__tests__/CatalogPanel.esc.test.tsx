import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render } from '@testing-library/react';

vi.mock('../../catalog/components/CatalogLayout', () => ({
  CatalogLayout: () => <div data-testid="catalog-layout" />,
}));

import { CatalogPanel } from '../CatalogPanel';
import { useUIStore } from '../../stores/ui.store';

/** jsdom не считает layout: видимую модалку эмулируем ненулевым getClientRects(). */
const makeModal = (visible: boolean) => {
  const modal = document.createElement('div');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  if (visible) {
    modal.getClientRects = () => [modal.getBoundingClientRect()] as unknown as DOMRectList;
  }
  document.body.appendChild(modal);
  return modal;
};

describe('C1.0 ADD2 · CatalogPanel · Esc', () => {
  beforeEach(() => {
    useUIStore.setState({ catalogOpen: true });
    document.querySelectorAll('[role="dialog"][aria-modal="true"]').forEach(n => n.remove());
  });

  afterEach(() => {
    document.querySelectorAll('[role="dialog"][aria-modal="true"]').forEach(n => n.remove());
  });

  it('Esc без модалки закрывает каталог', () => {
    render(<CatalogPanel />);
    /** `window.dispatchEvent` в setup.ts — заглушка (no-op); шлём в body, как BackSplitControl.test. */
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(false);
  });

  it('скрытый dialog (ai-chat-window.hidden) Esc не блокирует', () => {
    makeModal(false);
    render(<CatalogPanel />);
    /** `window.dispatchEvent` в setup.ts — заглушка (no-op); шлём в body, как BackSplitControl.test. */
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(false);
  });

  it('видимая модалка (Back) блокирует Esc', () => {
    makeModal(true);
    render(<CatalogPanel />);
    /** `window.dispatchEvent` в setup.ts — заглушка (no-op); шлём в body, как BackSplitControl.test. */
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(true);
  });

  it('после закрытия модалки Esc снова закрывает каталог', () => {
    const modal = makeModal(true);
    render(<CatalogPanel />);
    /** `window.dispatchEvent` в setup.ts — заглушка (no-op); шлём в body, как BackSplitControl.test. */
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(true);
    modal.remove();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(false);
  });
});
