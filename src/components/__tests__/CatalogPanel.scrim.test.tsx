import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../catalog/components/CatalogLayout', () => ({
  CatalogLayout: () => <div data-testid="catalog-layout" />,
}));

import { CatalogPanel } from '../CatalogPanel';
import { useUIStore } from '../../stores/ui.store';

describe('C1.1 ADD5 · CatalogPanel · скрим шапки', () => {
  beforeEach(() => {
    useUIStore.setState({ catalogOpen: true });
    document.querySelectorAll('[role="dialog"][aria-modal="true"]').forEach(n => n.remove());
  });

  it('каталог открыт → скрим есть: fixed, z 999997, pointer-events none, aria-hidden', () => {
    render(<CatalogPanel />);
    const scrim = screen.getByTestId('catalog-header-scrim');
    expect(scrim.getAttribute('aria-hidden')).toBe('true');
    expect(scrim.className).toContain('bl-catalog-header-scrim');
    expect(scrim.style.position).toBe('fixed');
    expect(scrim.style.zIndex).toBe('999997');
    expect(scrim.style.pointerEvents).toBe('none');
    expect(scrim.style.background).toContain('0.55');
    expect(screen.getByTestId('catalog-layout')).toBeTruthy();
  });

  it('каталог закрыт → скрима нет', () => {
    useUIStore.setState({ catalogOpen: false });
    render(<CatalogPanel />);
    expect(screen.queryByTestId('catalog-header-scrim')).toBeNull();
  });

  it('Esc закрывает каталог → скрим исчезает', () => {
    render(<CatalogPanel />);
    expect(screen.getByTestId('catalog-header-scrim')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(useUIStore.getState().catalogOpen).toBe(false);
    expect(screen.queryByTestId('catalog-header-scrim')).toBeNull();
  });
});
