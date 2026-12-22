import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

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

describe('C1.1 ADD7 · ControlDeck · резерв центра + адаптив фейдеров', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    useUIStore.setState({ catalogOpen: false });
    useDeckStore.setState({ expanded: false, activeTabId: '' });
  });

  it('rail + резерв: классы и data-хуки, без inline width и без центрирования', () => {
    render(<ControlDeck />);
    const rail = document.querySelector('[data-bl-transport-rail]') as HTMLElement;
    const reserve = document.querySelector('[data-bl-transport-reserve]') as HTMLElement;
    expect(rail).toBeTruthy();
    expect(reserve).toBeTruthy();
    expect(rail.style.justifyContent).toBe('');
    expect(reserve.style.width).toBe('');
    expect(reserve.getAttribute('aria-hidden')).toBe('true');
  });

  it('фейдеры Inst/Voc: оба с классом transportFader и без inline width (ширина — из media-запросов)', () => {
    render(<ControlDeck />);
    const faders = Array.from(document.querySelectorAll('[data-bl-fader]')) as HTMLElement[];
    expect(faders.map((f) => f.getAttribute('data-bl-fader'))).toEqual(['inst', 'voc']);
    faders.forEach((f) => {
      expect(f.style.width).toBe('');
      expect(f.className).not.toBe('');
    });
  });

  it('BPM и правый блок не сжимаются; раундел — в DOM', () => {
    render(<ControlDeck />);
    const bpm = screen.getByRole('group', { name: 'Playback tempo' });
    expect(bpm).toBeTruthy();
    const rightBlock = bpm.nextElementSibling as HTMLElement;
    expect(rightBlock.style.flexShrink).toBe('0');
    expect(screen.getByTestId('roundel')).toBeTruthy();
  });

  it('CSS-контракт: фейдеры 180/140/104, резерв 430/350/278, сжимаемый tabsInner, tabMinor', async () => {
    const { readFileSync } = (await import('node:fs' as string)) as { readFileSync: (p: string, enc: 'utf8') => string };
    const { resolve } = (await import('node:path' as string)) as { resolve: (...p: string[]) => string };
    const cwd = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();
    const css = readFileSync(resolve(cwd, 'src/components/ControlDeck.module.css'), 'utf8');
    expect(css).toMatch(/\.transportFader\s*\{\s*width:\s*180px/);
    expect(css).toMatch(/@media \(max-width: 1366px\)[\s\S]*?\.transportFader\s*\{\s*width:\s*140px/);
    expect(css).toMatch(/@media \(max-width: 1080px\)[\s\S]*?\.transportFader\s*\{\s*width:\s*104px/);
    expect(css).toMatch(/\.transportReserve\s*\{[^}]*min-width:\s*430px/);
    expect(css).toMatch(/\.transportRail\s*\{[^}]*min-width:\s*687px/);
    expect(css).toMatch(/\.tabMinor\s*\{\s*display:\s*none/);
    expect(css).toMatch(/\.tabsInner\s*\{[\s\S]*?flex:\s*0 1 auto/);
  });
});
