import type { SubBlock } from '../utils/block-utils';
import type { TextBlock } from '../stores/blocks.store';
import styles from './WagonTrain.module.css';

interface SubSegmentRowProps {
  block: TextBlock;
  /** 708 / 22.1x: готовый массив из WagonTrain — один расчёт на вагон. */
  subBlocks: SubBlock[];
  /** BL-050-ui: римские метки I–IV (без глифов/цветов — решение владельца). */
  roman?: string[];
  /** BL-050-ui (У13): вес ширины ∝ времени; null → fallback на число строк. */
  weights?: (number | null)[] | null;
  isActive: boolean;
  activeSubIdx: number;
  onSubClick: (block: TextBlock, subFirstLineIndex: number) => void;
}

/**
 * Ряд суб-блоков — отдельный компонент (Центр_2, 07.11).
 *
 * 708 / 23:5x · канон Никиты: «убираем квадраты». Заливки карточек больше НЕТ.
 * Раньше в регион попадала карточка целиком и превращалась в ровный янтарный
 * прямоугольник поверх тёмного блока — читалось как наклейка, а не как «блок
 * горит». Теперь регион показывает ОДИН слой — свечение вагона, обрезанное по
 * отсечке (см. .loopEdge в WagonTrain.module.css). Ряд суб-блоков остаётся
 * нейтральным: он про сегментацию и плейхед, а не про петлю.
 */
export function SubSegmentRow({
  block,
  subBlocks,
  roman,
  weights,
  isActive,
  activeSubIdx,
  onSubClick,
}: SubSegmentRowProps) {
  if (subBlocks.length <= 1) {return null;}

  // Ширина ∝ времени — только если ВСЕ веса известны (иначе смешаем единицы).
  const byTime = !!weights && weights.length === subBlocks.length &&
    weights.every((w) => w != null && w > 0);

  return (
    <div className={styles.subSegments}>
      {subBlocks.map((sub, si) => {
        const active = isActive && si === activeSubIdx;
        const flex = byTime ? weights![si]! : sub.lineIndices.length;
        return (
          <div
            key={sub.id}
            className={styles.subSegmentWrapper}
            style={{ flex }}
          >
            <div
              className={styles.subSegment}
              data-sub-active={active || undefined}
              onClick={(e) => {
                e.stopPropagation();
                onSubClick(block, sub.lineIndices[0]);
              }}
            >
              {roman?.[si] && (
                <span className={styles.subSegmentRoman} aria-hidden="true">
                  {roman[si]}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
