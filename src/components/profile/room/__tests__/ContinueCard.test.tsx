import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ContinueCard } from '../ContinueCard';
import type { ContinueTarget } from '../../../../services/practice-journal/aggregate';

const target = (over: Partial<ContinueTarget>): ContinueTarget => ({
  trackId: '7', trackTitle: 'Artist — Song', scenarioId: 'sc1', blockId: 'b1', blockType: 'text', rate: 0.8, at: Date.now(), ...over,
});

describe('C2.1 · ContinueCard', () => {
  it('сценарий: кнопка требует тот же трек', () => {
    const onContinue = vi.fn();
    render(<ContinueCard target={target({})} currentTrackId={null} onContinue={onContinue} />);
    const btn = screen.getByRole('button', { name: /ВЕРНУТЬСЯ/ });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(btn);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('репетиция (scenarioId null): кнопка активна, мета «репетиция»', () => {
    const onContinue = vi.fn();
    render(<ContinueCard target={target({ scenarioId: null, blockId: null, blockType: null })} currentTrackId={null} onContinue={onContinue} />);
    expect(screen.getByText('репетиция')).toBeTruthy();
    const btn = screen.getByRole('button', { name: /ВЕРНУТЬСЯ/ });
    expect((btn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(btn);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
