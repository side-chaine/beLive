import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TransportBar } from '../TransportBar';
import { useAudioStore } from '../../stores/audio.store';

const seekMock = vi.hoisted(() => vi.fn());

vi.mock('../../audio/engine-v3', () => ({
  getTransport: () => ({
    state: 'playing',
    seek: seekMock,
    orchestrator: { all: () => [{}] },
  }),
}));

describe('TransportBar · seek по геометрии полосы прогресса (не всего бара с временем)', () => {
  beforeEach(() => {
    seekMock.mockClear();
    (window as unknown as Record<string, any>).__v3Active = true;
    useAudioStore.setState({ currentTime: 0, duration: 100 });
  });
  afterEach(() => {
    cleanup();
    (window as unknown as Record<string, any>).__v3Active = false;
    vi.restoreAllMocks();
  });

  function renderWithBarRect() {
    const { container } = render(<TransportBar />);
    const bar = container.querySelector('[data-testid="transport-progress-track"]') as HTMLElement;
    expect(bar).not.toBeNull();
    bar.getBoundingClientRect = () =>
      ({ left: 100, width: 500, right: 600, top: 0, bottom: 3, height: 3, x: 100, y: 0, toJSON: () => ({}) } as DOMRect);
    return { outer: container.firstChild as HTMLElement };
  }

  it('клик в правый край полосы → seek в самый конец (duration), а не в середину', () => {
    const { outer } = renderWithBarRect();
    fireEvent.click(outer, { clientX: 600 });
    expect(seekMock).toHaveBeenCalledTimes(1);
    expect(seekMock.mock.calls[0][0]).toBeCloseTo(100, 5);
  });

  it('середина полосы → ровно 50% длительности', () => {
    const { outer } = renderWithBarRect();
    fireEvent.click(outer, { clientX: 350 });
    expect(seekMock.mock.calls[0][0]).toBeCloseTo(50, 5);
  });

  it('левый край → 0; клик правее полосы (на подписи времени) → clamp к концу', () => {
    const { outer } = renderWithBarRect();
    fireEvent.click(outer, { clientX: 100 });
    expect(seekMock.mock.calls[0][0]).toBeCloseTo(0, 5);
    seekMock.mockClear();
    fireEvent.click(outer, { clientX: 700 });
    expect(seekMock.mock.calls[0][0]).toBeCloseTo(100, 5);
  });
});
