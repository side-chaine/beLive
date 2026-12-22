import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CamelotWheel } from '../CamelotWheel';
import { emptyCamelotCounts } from '../../camelot-wheel';
import type { CamelotFilter } from '../../camelot-wheel';

const counts = () => {
  const c = emptyCamelotCounts();
  c['9B'] = 3;
  c['8A'] = 1;
  return c;
};

const baseProps = (over: Partial<Parameters<typeof CamelotWheel>[0]> = {}) => ({
  mode: 'selected' as const,
  totalTracks: 4,
  counts: counts(),
  selectedKey: '9B' as const,
  filter: { key: null, mode: 'exact' } as CamelotFilter,
  source: 'источник не указан' as const,
  conflict: false,
  onToggleKey: vi.fn(),
  ...over,
});

describe('C1.1 · CamelotWheel', () => {
  it('24 ячейки, центр 9B / G major, подпись RU по центру под колесом', () => {
    render(<CamelotWheel {...baseProps({ keyLabelRu: 'соль мажор' })} />);
    expect(document.querySelectorAll('[data-camelot-key]')).toHaveLength(24);
    expect(screen.getByTestId('camelot-wheel').textContent).toContain('9B');
    expect(screen.getByTestId('camelot-wheel').textContent).toContain('G major');
    const caption = screen.getByTestId('camelot-caption');
    expect(caption.textContent).toBe('соль мажор');
    expect(caption.getAttribute('title')).toBe('соль мажор · источник не указан');
  });

  it('счётчики в ячейках: 9B → 3, 8A → 1 (data-атрибут, текст не рисуется)', () => {
    render(<CamelotWheel {...baseProps()} />);
    expect(screen.getByTestId('camelot-cell-9B').getAttribute('data-camelot-count')).toBe('3');
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('data-camelot-count')).toBe('1');
    expect(screen.getByTestId('camelot-cell-9B').querySelector('.bl-camelot-cell-count')).toBeNull();
    expect(screen.getByTestId('camelot-cell-12B').getAttribute('class')).toContain('bl-camelot-cell--empty');
  });

  it('выбранный трек — amber-класс только у его тональности', () => {
    render(<CamelotWheel {...baseProps()} />);
    expect(screen.getByTestId('camelot-cell-9B').getAttribute('class')).toContain('bl-camelot-cell--selected');
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('class')).not.toContain('bl-camelot-cell--selected');
  });

  it('активный фильтр: aria-pressed и класс filtered', () => {
    render(<CamelotWheel {...baseProps({ filter: { key: '9B', mode: 'exact' } })} />);
    const cell = screen.getByTestId('camelot-cell-9B');
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    expect(cell.getAttribute('class')).toContain('bl-camelot-cell--filtered');
    expect(screen.getByTestId('camelot-cell-8B').getAttribute('aria-pressed')).toBe('false');
  });

  it('клик по ячейке → onToggleKey(key)', () => {
    const onToggleKey = vi.fn();
    render(<CamelotWheel {...baseProps({ onToggleKey })} />);
    fireEvent.click(screen.getByTestId('camelot-cell-8A'));
    expect(onToggleKey).toHaveBeenCalledWith('8A');
  });

  it('клавиатура: стрелка → roving tabindex + focus; Enter → toggle', () => {
    const onToggleKey = vi.fn();
    render(<CamelotWheel {...baseProps({ onToggleKey })} />);
    const cell = screen.getByTestId('camelot-cell-9B');
    expect(cell.getAttribute('tabindex')).toBe('0');
    cell.focus();
    fireEvent.keyDown(cell, { key: 'ArrowRight' });
    const next = screen.getByTestId('camelot-cell-10B');
    expect(document.activeElement).toBe(next);
    expect(next.getAttribute('tabindex')).toBe('0');
    expect(cell.getAttribute('tabindex')).toBe('-1');
    fireEvent.keyDown(next, { key: 'Enter' });
    expect(onToggleKey).toHaveBeenCalledWith('10B');
  });

  it('exact: соседи не подсвечиваются teal', () => {
    render(<CamelotWheel {...baseProps({ filter: { key: '9B', mode: 'exact' } })} />);
    expect(screen.getByTestId('camelot-cell-8B').getAttribute('class')).not.toContain('bl-camelot-cell--compatible');
  });

  it('ADD8 · selected без тональности: круг и счётчики на месте, центр «— / не определена», amber и подписи нет', () => {
    render(<CamelotWheel {...baseProps({ selectedKey: null })} />);
    expect(document.querySelectorAll('[data-camelot-key]')).toHaveLength(24);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('—');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('не определена');
    expect(document.querySelectorAll('.bl-camelot-cell--selected')).toHaveLength(0);
    expect(screen.queryByTestId('camelot-caption')).toBeNull();
  });

  it('конфликт источников → «Источники расходятся» в подсказке подписи', () => {
    render(<CamelotWheel {...baseProps({ keyLabelRu: 'соль мажор', conflict: true })} />);
    expect(screen.getByTestId('camelot-caption').getAttribute('title')).toBe('соль мажор · Источники расходятся');
  });

  it('ADD8 · map: 24 ячейки со счётчиками, центр — всего треков / «выбери трек», amber нет', () => {
    render(<CamelotWheel {...baseProps({ mode: 'map', selectedKey: null, totalTracks: 4 })} />);
    expect(screen.getByTestId('camelot-block').getAttribute('data-camelot-mode')).toBe('map');
    expect(document.querySelectorAll('[data-camelot-key]')).toHaveLength(24);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('4');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('выбери трек');
    expect(document.querySelectorAll('.bl-camelot-cell--selected')).toHaveLength(0);
    expect(screen.getByTestId('camelot-cell-9B').getAttribute('data-camelot-count')).toBe('3');
  });

  it('ADD8 · map: клик по ячейке фильтрует (onToggleKey)', () => {
    const onToggleKey = vi.fn();
    render(<CamelotWheel {...baseProps({ mode: 'map', selectedKey: null, onToggleKey, filter: { key: '9B', mode: 'exact' } })} />);
    const cell = screen.getByTestId('camelot-cell-9B');
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(cell);
    expect(onToggleKey).toHaveBeenCalledWith('9B');
  });

  it('ADD8 · empty: «Нет треков», без круга и счётчиков', () => {
    render(<CamelotWheel {...baseProps({ mode: 'empty', selectedKey: null, totalTracks: 0 })} />);
    expect(screen.getByTestId('camelot-block').getAttribute('data-camelot-mode')).toBe('empty');
    expect(screen.getByTestId('camelot-empty').textContent).toContain('Нет треков');
    expect(document.querySelectorAll('[data-camelot-key]')).toHaveLength(0);
    expect(screen.queryByTestId('camelot-wheel')).toBeNull();
  });

  it('ADD9 · analyzing: центр «— / анализирую…» (значения не выдумываются)', () => {
    render(<CamelotWheel {...baseProps({ selectedKey: null, analyzing: true })} />);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('—');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('анализирую…');
  });

  it('ADD13 · центр — ровно 2 строки (код + имя)', () => {
    render(<CamelotWheel {...baseProps()} />);
    expect(screen.getByTestId('camelot-center-code').textContent).toBe('9B');
    expect(screen.getByTestId('camelot-center-name').textContent).toBe('G major');
    expect(screen.getByTestId('camelot-center').children).toHaveLength(2);
  });

  it('ADD21 · map: подписи тональности нет', () => {
    render(<CamelotWheel {...baseProps({ mode: 'map', selectedKey: null, totalTracks: 4 })} />);
    expect(screen.queryByTestId('camelot-caption')).toBeNull();
  });

  it('ADD15 · сектора: 24 <path> в SVG, ячейка — <g role="button">, кольца-окружности удалены', () => {
    render(<CamelotWheel {...baseProps()} />);
    expect(document.querySelectorAll('path.bl-camelot-sector')).toHaveLength(24);
    const cell = screen.getByTestId('camelot-cell-9B');
    expect(cell.tagName.toLowerCase()).toBe('g');
    expect(cell.getAttribute('role')).toBe('button');
    expect(cell.closest('svg')).toBeTruthy();
    expect(screen.getByRole('button', { name: /9B · соль мажор · 3 трека/ })).toBeTruthy();
    expect(document.querySelectorAll('.bl-camelot-rings circle')).toHaveLength(0);
  });

  it('ADD15 · у каждого сектора свой path; счётчик и заливка — только при наличии треков', () => {
    render(<CamelotWheel {...baseProps()} />);
    const paths = [...document.querySelectorAll('path.bl-camelot-sector')].map((p) => p.getAttribute('d'));
    expect(new Set(paths).size).toBe(24);
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('data-camelot-count')).toBe('1');
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('style') || '').toContain('--sector-fill');
    expect(screen.getByTestId('camelot-cell-12B').getAttribute('style') || '').not.toContain('--sector-fill');
  });

  it('ADD21 · блок = только колесо и подпись: нет шапки, углов, подвала и кнопок ±/Спектр', () => {
    render(<CamelotWheel {...baseProps({ keyLabelRu: 'соль мажор' })} />);
    const block = screen.getByTestId('camelot-block');
    expect(block.querySelector('.bl-camelot-head')).toBeNull();
    expect(block.querySelector('.bl-camelot-corners')).toBeNull();
    expect(block.querySelector('.bl-camelot-foot')).toBeNull();
    expect(screen.queryByTestId('camelot-compatible-toggle')).toBeNull();
    expect(screen.queryByTestId('camelot-spectrum-toggle')).toBeNull();
    expect(screen.getByTestId('camelot-caption').parentElement?.getAttribute('data-testid')).toBe('camelot-block');
  });

  it('ADD21 · colorMode="spectrum" (режим из шапки списка): сектора получают живой цвет и адаптивный текст', () => {
    render(<CamelotWheel {...baseProps({ colorMode: 'spectrum' })} />);
    expect(screen.getByTestId('camelot-block').getAttribute('data-camelot-color')).toBe('spectrum');
    const cell9B = screen.getByTestId('camelot-cell-9B');
    expect(cell9B.getAttribute('style') || '').toContain('hsl(30 82% 56%)');
    expect(cell9B.getAttribute('style') || '').toContain('--sector-text');
    expect(screen.getByTestId('camelot-cell-8A').getAttribute('style') || '').toContain('hsl(0 82% 58%)');
  });
});
