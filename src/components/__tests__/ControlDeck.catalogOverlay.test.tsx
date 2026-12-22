import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

vi.mock('../../deck/registry', () => ({
  getModulesForMode: () => [],
  getLazyComponent: () => null,
}));
vi.mock('../../deck/modules', () => ({}));
vi.mock('../TransportBar', () => ({ TransportBar: () => <div data-testid="transport" /> }));
vi.mock('../DeckPlayPause', () => ({ DeckPlayPause: () => <div data-testid="roundel" /> }));
vi.mock('../CoverArt', () => ({ CoverArt: () => null }));

import { ControlDeck } from '../ControlDeck';
import { useUIStore } from '../../stores/ui.store';
import { useDeckStore } from '../../stores/deck.store';

describe('C1.1 ADD5 · ControlDeck · оверлей дока при открытом каталоге', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    useUIStore.setState({ catalogOpen: false });
    useDeckStore.setState({ expanded: false, activeTabId: '' });
  });

  it('каталог открыт → оверлей есть; закрыт → исчезает', () => {
    useUIStore.setState({ catalogOpen: true });
    render(<ControlDeck />);
    expect(screen.getByTestId('deck-catalog-overlay')).toBeTruthy();
    act(() => { useUIStore.setState({ catalogOpen: false }); });
    expect(screen.queryByTestId('deck-catalog-overlay')).toBeNull();
  });

  it('оверлей — ребёнок [data-bl-deck]; раундел остаётся в DOM', () => {
    useUIStore.setState({ catalogOpen: true });
    render(<ControlDeck />);
    const root = document.querySelector('[data-bl-deck]');
    const overlay = screen.getByTestId('deck-catalog-overlay');
    expect(root).toBeTruthy();
    expect(overlay.parentElement).toBe(root);
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByTestId('roundel')).toBeTruthy();
  });

  it('каталог закрыт при монтировании → оверлея нет', () => {
    render(<ControlDeck />);
    expect(screen.queryByTestId('deck-catalog-overlay')).toBeNull();
  });
});
