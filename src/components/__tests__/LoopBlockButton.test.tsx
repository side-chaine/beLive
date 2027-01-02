import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { LoopBlockButton } from '../LoopBlockButton';
import { useBlocksStore, type TextBlock } from '../../stores/blocks.store';
import { useLyricsStore } from '../../stores/lyrics.store';
import { useLoopStore } from '../../stores/loop.store';
import { useMarkersStore } from '../../stores/markers.store';
import { useUIStore } from '../../stores/ui.store';

const BLOCKS: TextBlock[] = [
  { id: 'verse1', lineIndices: [0, 1], type: 'verse' },
  { id: 'chorus1', lineIndices: [2, 3], type: 'chorus' },
  { id: 'verse2', lineIndices: [4, 5], type: 'verse' },
  { id: 'bridge', lineIndices: [6, 7], type: 'bridge' },
] as unknown as TextBlock[];

const MARKERS = [0, 2, 4, 6, 8].map((lineIndex, i) => ({
  id: `m${i}`,
  lineIndex,
  time: i * 10,
  text: `line ${lineIndex}`,
  markerType: 'M1' as const,
}));

function resetStores() {
  useBlocksStore.setState({ blocks: BLOCKS } as any);
  useLyricsStore.setState({
    lines: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    activeLineIndex: 2, // chorus1
  });
  useMarkersStore.setState({ markers: MARKERS } as any);
  useUIStore.setState({ appMode: 'studio' } as any);
  useLoopStore.getState().clearLoop();
}

describe('LoopBlockButton · кнопка «∞ Зациклить Блок» в шапке', () => {
  beforeEach(resetStores);
  afterEach(() => {
    cleanup();
    useLoopStore.getState().clearLoop();
  });

  it('нет activeBlock → компонент не рендерится', () => {
    useLyricsStore.setState({ activeLineIndex: -1 });
    const { queryByTestId } = render(<LoopBlockButton />);
    expect(queryByTestId('loop-block-button')).toBeNull();
  });

  it('idle, петли нет → клик ставит петлю на активном блоке', () => {
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    expect(btn.getAttribute('data-loop-state')).toBe('idle');
    expect(btn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(btn);
    const s = useLoopStore.getState();
    expect(s.isLooping).toBe(true);
    expect(s.loopBlockIds).toContain('chorus1');
  });

  it('replace: петля на другом блоке → клик переносит петлю на активный блок', () => {
    useLoopStore.setState({
      isLooping: true,
      loopBlockIds: ['verse1'],
      loopSubBlockKeys: ['verse1:0'],
      loopStartTime: 0,
      loopEndTime: 10,
    });
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    expect(btn.getAttribute('data-loop-state')).toBe('replace');

    fireEvent.click(btn);
    const s = useLoopStore.getState();
    expect(s.loopBlockIds).toEqual(['chorus1']);
    expect(s.isLooping).toBe(true);
  });

  it('in-loop: активный блок — край петли → data-loop-state="in-loop", aria-pressed="true", клик снимает блок', () => {
    useLoopStore.setState({
      isLooping: true,
      loopBlockIds: ['chorus1'],
      loopSubBlockKeys: ['chorus1:0'],
      loopStartTime: 20,
      loopEndTime: 30,
    });
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    expect(btn.getAttribute('data-loop-state')).toBe('in-loop');
    expect(btn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(btn);
    const s = useLoopStore.getState();
    expect(s.isLooping).toBe(false);
    expect(s.loopBlockIds).not.toContain('chorus1');
  });

  it('in-loop-inner: активный блок в середине много-блочной петли → клик clearLoop()', () => {
    useLoopStore.setState({
      isLooping: true,
      loopBlockIds: ['verse1', 'chorus1', 'verse2'],
      loopSubBlockKeys: ['verse1:0', 'chorus1:0', 'verse2:0'],
      loopStartTime: 0,
      loopEndTime: 40,
    });
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    expect(btn.getAttribute('data-loop-state')).toBe('in-loop-inner');
    expect(btn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(btn);
    const s = useLoopStore.getState();
    expect(s.isLooping).toBe(false);
    expect(s.loopBlockIds).toEqual([]);
  });

  it('idle: полоски в цвет активного блока TrackMap (chorus → --bl-block-chorus)', () => {
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    const style = btn.getAttribute('style') ?? '';
    expect(style).toContain('--bl-block-chorus');
  });

  it('in-loop: полоски остаются оранжевыми (--seam-amber), не цветом блока', () => {
    useLoopStore.setState({
      isLooping: true,
      loopBlockIds: ['chorus1'],
      loopSubBlockKeys: ['chorus1:0'],
      loopStartTime: 20,
      loopEndTime: 30,
    });
    const { getByTestId } = render(<LoopBlockButton />);
    const btn = getByTestId('loop-block-button');
    const style = btn.getAttribute('style') ?? '';
    expect(style).toContain('--seam-amber');
    expect(style).not.toContain('--bl-block-chorus');
  });

  it('appMode === "feed" → компонент не рендерится', () => {
    useUIStore.setState({ appMode: 'feed' } as any);
    const { queryByTestId } = render(<LoopBlockButton />);
    expect(queryByTestId('loop-block-button')).toBeNull();
  });
});
