import { useMemo, type CSSProperties } from 'react';
import { getBlockTypeConfig } from '../blocks/types';
import { useBlocksStore } from '../stores/blocks.store';
import { useLyricsStore } from '../stores/lyrics.store';
import { useLoopStore } from '../stores/loop.store';
import { useUIStore } from '../stores/ui.store';
import { getActiveBlock } from '../utils/block-utils';
import { interruptPracticeSession } from '../exercises/exercise.interruption';
import s from './LoopBlockButton.module.css';

type LoopState = 'idle' | 'replace' | 'in-loop' | 'in-loop-inner';

/**
 * «∞ Зациклить Блок» на верхней кромке плашки сцены (RehearsalLyrics.plateRim).
 * Функциональный дубль ∞ на блоках TrackMap (WagonTrain) для активного блока:
 * работает только с useLoopStore, плейхед не двигает, воспроизведение не трогает.
 * Синхронизация с движком уже живёт в loop-events.ts — здесь её не дублируем.
 */
export function LoopBlockButton() {
  const blocks = useBlocksStore((s) => s.blocks);
  const activeLineIndex = useLyricsStore((s) => s.activeLineIndex);
  const isLooping = useLoopStore((s) => s.isLooping);
  const loopBlockIds = useLoopStore((s) => s.loopBlockIds);
  const appMode = useUIStore((s) => s.appMode);

  const activeBlock = useMemo(
    () => getActiveBlock(activeLineIndex, blocks),
    [activeLineIndex, blocks]
  );

  // Та же формула, что WagonTrain.getLoopToggleState (:163-175), но только для
  // одного активного блока: край петли / середина / перенос / покой.
  const loopState: LoopState = useMemo(() => {
    if (!activeBlock) {return 'idle';}
    const loopIndices: number[] = [];
    blocks.forEach((b, i) => {
      if (loopBlockIds.includes(b.id)) {loopIndices.push(i);}
    });
    const leftEdge = loopIndices.length ? Math.min(...loopIndices) : -1;
    const rightEdge = loopIndices.length ? Math.max(...loopIndices) : -1;
    const blockIdx = blocks.findIndex((b) => b.id === activeBlock.id);
    if (loopBlockIds.includes(activeBlock.id)) {
      return (blockIdx === leftEdge || blockIdx === rightEdge) ? 'in-loop' : 'in-loop-inner';
    }
    if (isLooping) {return 'replace';}
    return 'idle';
  }, [activeBlock, blocks, loopBlockIds, isLooping]);

  if (!activeBlock || appMode === 'feed') {return null;}

  const inLoop = loopState === 'in-loop' || loopState === 'in-loop-inner';
  // Полоски в цвет активного блока TrackMap (BLOCK_TYPE_CONFIG), НО пока блок
  // зациклен — остаются оранжевыми (язык активной петли).
  const blockCfg = activeBlock ? getBlockTypeConfig(activeBlock.type) : null;
  const seamColor = inLoop || !blockCfg
    ? 'var(--seam-amber)'
    : `var(${blockCfg.cssVar}, ${blockCfg.color})`;
  const label = loopState === 'in-loop'
    ? 'Снять с петли'
    : loopState === 'in-loop-inner'
      ? 'Снять петлю'
      : 'Зациклить Блок';

  const handleClick = () => {
    interruptPracticeSession(() => {
      const loopStore = useLoopStore.getState();
      if (loopState === 'idle') {
        loopStore.toggleBlock(activeBlock);
      } else if (loopState === 'replace') {
        loopStore.replaceLoop(activeBlock);
      } else if (loopState === 'in-loop') {
        loopStore.toggleBlock(activeBlock);
      } else {
        // in-loop-inner: краевого ∞ у блока в середине петли нет — осознанное
        // дополнительное удобство шапки, снимаем всю петлю.
        loopStore.clearLoop();
      }
    });
  };

  return (
    <button
      type="button"
      className={s.loopBtn}
      style={{ '--seam-line-color': seamColor } as CSSProperties}
      data-testid="loop-block-button"
      data-loop-state={loopState}
      aria-pressed={inLoop}
      aria-label={label}
      title={label}
      onClick={handleClick}
    >
      <span className={s.detail} aria-hidden="true">
        <span className={s.lead} />
        <span className={s.caption}>{label}</span>
        <span className={s.trail} />
      </span>
    </button>
  );
}
