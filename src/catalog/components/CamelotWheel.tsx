import { useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import {
  CAMELOT_NAMES,
  CAMELOT_NAMES_RU,
  WHEEL_SECTORS,
  cellFillIntensity,
  cellVisualState,
  camelotSectorColor,
  camelotTextOn,
  tracksWord,
} from '../camelot-wheel';
import type { CamelotColorMode, CamelotFilter, CamelotSourceLabel, CamelotViewMode } from '../camelot-wheel';
import type { CamelotKey } from '../camelot-keys';

export interface CamelotWheelProps {
  /** map — старт без выбранного трека; selected — трек выбран; empty — в библиотеке 0 треков. */
  mode: CamelotViewMode;
  /** Всего треков в библиотеке (счётчик в центре в map). */
  totalTracks: number;
  counts: Record<CamelotKey, number>;
  selectedKey: CamelotKey | null;
  /** C1.2 ADD9: трек в очереди локального аудио-анализа — в центре «анализирую…» вместо «не определена». */
  analyzing?: boolean;
  /** ADD21: режим цвета (mono|spectrum) — переключатель в шапке списка. */
  colorMode?: CamelotColorMode;
  /** C1.1 ADD16/ADD21: письменная русская тональность (подпись под колесом). */
  keyLabelRu?: string | null;
  filter: CamelotFilter;
  source: CamelotSourceLabel;
  conflict: boolean;
  onToggleKey: (key: CamelotKey) => void;
}

export function CamelotWheel({
  mode,
  totalTracks,
  counts,
  selectedKey,
  analyzing = false,
  colorMode = 'mono',
  keyLabelRu = null,
  filter,
  source,
  conflict,
  onToggleKey,
}: CamelotWheelProps) {
  const titleId = useId();
  const descId = useId();
  const cellRefs = useRef<Partial<Record<CamelotKey, SVGGElement | null>>>({});
  const [focusKey, setFocusKey] = useState<CamelotKey | null>(null);

  const sourceText = conflict ? 'Источники расходятся' : source;
  // ADD21: блок = только колесо; режим цвета пока монохром (кнопка «Спектр» уходит в шапку списка).

  if (mode === 'empty') {
    return (
      <div className="bl-camelot-block" data-testid="camelot-block" data-camelot-mode="empty">
        <div className="bl-camelot-empty" data-testid="camelot-empty">
          <div className="bl-camelot-empty-code">—</div>
          <div className="bl-camelot-empty-text">Нет треков</div>
        </div>
      </div>
    );
  }

  const isMap = mode === 'map';
  const effectiveSelectedKey = isMap ? null : selectedKey;
  const centerCode = isMap ? String(totalTracks) : (selectedKey ?? '—');
  const centerName = isMap
    ? 'выбери трек'
    : (selectedKey ? CAMELOT_NAMES[selectedKey] : (analyzing ? 'анализирую…' : 'не определена'));
  const rovingKey: CamelotKey = focusKey ?? filter.key ?? effectiveSelectedKey ?? '12B';
  const maxCount = Math.max(1, ...Object.values(counts));

  const handleKeyDown = (e: KeyboardEvent<SVGGElement>, key: CamelotKey) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleKey(key);
      return;
    }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') {return;}
    e.preventDefault();
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const idx = WHEEL_SECTORS.findIndex((c) => c.key === key);
    const next = WHEEL_SECTORS[(idx + step + WHEEL_SECTORS.length) % WHEEL_SECTORS.length].key;
    setFocusKey(next);
    cellRefs.current[next]?.focus();
  };

  return (
    <div className="bl-camelot-block" data-testid="camelot-block" data-camelot-mode={mode} data-camelot-color={colorMode}>
      <div className="bl-camelot-wheel" data-testid="camelot-wheel">
        <svg className="bl-camelot-rings" viewBox="0 0 100 100" role="img" aria-labelledby={`${titleId} ${descId}`}>
          <title id={titleId}>Круг Камелота</title>
          <desc id={descId}>24 тональности: мажоры (B) снаружи, миноры (A) внутри, 12 сверху по часовой</desc>
          {WHEEL_SECTORS.map((cell) => {
            const state = cellVisualState(cell.key, { selectedKey: effectiveSelectedKey, filter, count: counts[cell.key] ?? 0 });
            const cls = ['bl-camelot-cell'];
            if (state.selected) {cls.push('bl-camelot-cell--selected');}
            if (state.filtered) {cls.push('bl-camelot-cell--filtered');}
            if (state.compatible) {cls.push('bl-camelot-cell--compatible');}
            if (!state.hasTracks) {cls.push('bl-camelot-cell--empty');}
            const fill = cellFillIntensity(state.count, maxCount);
            const aria = `${cell.key} · ${CAMELOT_NAMES_RU[cell.key]} · ${state.count} ${tracksWord(state.count)}${state.filtered ? ' · фильтр активен' : ''}`;
            const isSpectrum = colorMode === 'spectrum';
            const sectorFill = isSpectrum
              ? (state.hasTracks ? camelotSectorColor(cell.key) : undefined)
              : (state.selected || !state.hasTracks
                ? undefined
                : `rgba(255,255,255,${(0.12 * fill).toFixed(3)})`);
            const sectorText = isSpectrum && state.hasTracks ? camelotTextOn(cell.key) : undefined;
            return (
              <g
                key={cell.key}
                ref={(el) => { cellRefs.current[cell.key] = el; }}
                role="button"
                data-testid={`camelot-cell-${cell.key}`}
                data-camelot-key={cell.key}
                data-camelot-ring={cell.ring}
                data-camelot-count={state.count}
                aria-pressed={state.filtered}
                aria-label={aria}
                tabIndex={rovingKey === cell.key ? 0 : -1}
                className={cls.join(' ')}
                style={{ '--sector-fill': sectorFill, '--sector-text': sectorText } as CSSProperties}
                onClick={() => onToggleKey(cell.key)}
                onKeyDown={(e) => handleKeyDown(e, cell.key)}
              >
                <path className="bl-camelot-sector" d={cell.d} />
                <text className="bl-camelot-cell-code" x={cell.codeX} y={cell.codeY} textAnchor="middle" dominantBaseline="middle">{cell.key}</text>
              </g>
            );
          })}
        </svg>

        {/* C1.1 ADD13: центр — ровно 2 строки (код + имя); BPM — в полосе под блоком (ADD13-B) */}
        <div className="bl-camelot-center" aria-hidden="true" data-testid="camelot-center">
          <div className="bl-camelot-center-code" data-testid="camelot-center-code">{centerCode}</div>
          <div className="bl-camelot-center-name" data-testid="camelot-center-name">{centerName}</div>
        </div>
      </div>

      {/* ADD21/REV2: подпись RU-тональностью по центру под колесом (провенанс в title) */}
      {!isMap && keyLabelRu !== null && (
        <div
          className="bl-camelot-caption"
          data-testid="camelot-caption"
          title={`${keyLabelRu} · ${sourceText}`}
          aria-label={`${keyLabelRu} · ${sourceText}`}
        >{keyLabelRu}</div>
      )}
    </div>
  );
}
