import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { TransportBar } from '../TransportBar';
import { useAudioStore } from '../../stores/audio.store';
import { useLoopStore } from '../../stores/loop.store';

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
    useLoopStore.getState().clearLoop();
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


describe('TransportBar · активная петля: клик по прогресс-бару вне лупа не двигает плейхед', () => {
  beforeEach(() => {
    seekMock.mockClear();
    (window as unknown as Record<string, any>).__v3Active = true;
    useAudioStore.setState({ currentTime: 0, duration: 100 });
    useLoopStore.setState({
      isLooping: true,
      loopBlockIds: ['chorus1'],
      loopSubBlockKeys: ['chorus1:0'],
      loopStartTime: 40,
      loopEndTime: 60,
      loopStartLine: null,
      loopEndLine: null,
      loopOrigin: 'ui',
    });
  });
  afterEach(() => {
    cleanup();
    useLoopStore.getState().clearLoop();
    (window as unknown as Record<string, any>).__v3Active = false;
    vi.restoreAllMocks();
  });

  function renderBar() {
    const { container } = render(<TransportBar />);
    const outer = container.firstChild as HTMLElement;
    const bar = container.querySelector('[data-testid="transport-progress-track"]') as HTMLElement;
    bar.getBoundingClientRect = () =>
      ({ left: 100, width: 500, right: 600, top: 0, bottom: 3, height: 3, x: 100, y: 0, toJSON: () => ({}) } as DOMRect);
    return { outer };
  }

  it('клик вне лупа (10%) → НЕ вызывает seek и шлёт loop-blink', () => {
    const blink = vi.fn();
    document.addEventListener('loop-blink', blink);
    const { outer } = renderBar();
    fireEvent.click(outer, { clientX: 150 }); // 10% = 10s < 40
    expect(seekMock).not.toHaveBeenCalled();
    expect(blink).toHaveBeenCalledTimes(1);
    document.removeEventListener('loop-blink', blink);
  });

  it('клик вне лупа справа (90%) → НЕ вызывает seek и шлёт loop-blink', () => {
    const blink = vi.fn();
    document.addEventListener('loop-blink', blink);
    const { outer } = renderBar();
    fireEvent.click(outer, { clientX: 550 }); // 90% = 90s >= 60
    expect(seekMock).not.toHaveBeenCalled();
    expect(blink).toHaveBeenCalledTimes(1);
    document.removeEventListener('loop-blink', blink);
  });

  it('клик ВНУТРИ лупа (50%) → seek ровно в 50s', () => {
    const { outer } = renderBar();
    fireEvent.click(outer, { clientX: 350 }); // 50% = 50s in [40,60)
    expect(seekMock).toHaveBeenCalledTimes(1);
    expect(seekMock.mock.calls[0][0]).toBeCloseTo(50, 5);
  });
});
