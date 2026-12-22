import { describe, it, expect } from 'vitest';
const { readFileSync } = (await import('node:fs' as string)) as { readFileSync: (p: string, enc: 'utf8') => string };
const { resolve } = (await import('node:path' as string)) as { resolve: (...p: string[]) => string };
const css = (): string => { const cwd = (globalThis as unknown as { process: { cwd(): string } }).process.cwd(); return readFileSync(resolve(cwd, 'src/catalog/components/CatalogLayout.css'), 'utf8'); };


const ruleOf = (source: string, selector: string): string => {
  const m = source.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  return m ? m[1] : '';
};

describe('C1.1 ADD21 · Камелот = только колесо (CSS-контракт)', () => {
  it('блок без рамки/фона/padding; колесо 244 (≤1024 — 200)', () => {
    const s = css();
    const block = ruleOf(s, '.bl-camelot-block');
    expect(block).toContain('padding: 0');
    expect(block).toContain('border: 0');
    expect(block).toContain('background: none');
    const wheel = ruleOf(s, '.bl-camelot-wheel');
    expect(wheel).toContain('--wheel: min(100cqw, 244px)');
    expect(wheel).toContain('max-width: 244px');
    expect(s).toMatch(/@media \(max-width: 1024px\)[\s\S]*?\.bl-camelot-wheel\s*\{[^}]*--wheel:\s*min\(100cqw, 200px\)/);
  });

  it('нет шапки/углов/заголовков в CSS (grep-критерий аддендума)', () => {
    const s = css();
    expect(s).not.toContain('.bl-camelot-head');
    expect(s).not.toContain('.bl-camelot-corners');
    expect(s).not.toContain('.bl-camelot-title');
  });

  it('подпись: центр, 13px, #c9c9c9, ellipsis', () => {
    const caption = ruleOf(css(), '.bl-camelot-caption');
    expect(caption).toContain('font-size: 13px');
    expect(caption).toContain('color: #c9c9c9');
    expect(caption).toContain('text-align: center');
    expect(caption).toContain('text-overflow: ellipsis');
    expect(caption).toContain('margin-top: 4px');
  });

  it('сектор: fill от --sector-fill, базовая обводка, hover-осветление', () => {
    const s = css();
    const sector = ruleOf(s, '.bl-camelot-sector');
    expect(sector).toContain('fill: var(--sector-fill, transparent)');
    expect(sector).toContain('stroke: rgba(255, 255, 255, 0.10)');
    expect(s).toContain('.bl-camelot-cell:hover .bl-camelot-sector { filter: brightness(1.12); }');
  });

  it('состояния: empty без заливки, selected amber, filtered/совместимые', () => {
    const s = css();
    expect(ruleOf(s, '.bl-camelot-cell--empty .bl-camelot-sector')).toContain('fill: none');
    expect(ruleOf(s, '.bl-camelot-cell--selected .bl-camelot-sector')).toContain('stroke: #FF8C00');
    expect(ruleOf(s, '.bl-camelot-cell--filtered .bl-camelot-sector')).toContain('stroke: #e2e2e2');
    expect(ruleOf(s, '.bl-camelot-cell--compatible .bl-camelot-sector')).toContain('stroke: #81ecec');
  });

  it('шрифты секторов: B 5.6 · A 5.2; счётчика-текста нет', () => {
    const s = css();
    expect(ruleOf(s, '.bl-camelot-cell-code')).toContain('font-size: 5.6px');
    expect(ruleOf(s, '.bl-camelot-cell[data-camelot-ring="A"] .bl-camelot-cell-code')).toContain('font-size: 5.2px');
    expect(ruleOf(s, '.bl-camelot-cell-count')).toBe('');
  });

  it('ADD13-сетка сохранена: COL0 26% (26% 1fr 24%), container-type у блока', () => {
    const s = css();
    expect(s).toContain('grid-template-columns: 26% 1fr 24%');
    expect(ruleOf(s, '.bl-camelot-block')).toContain('container-type: inline-size');
  });

  it('ADD21 · практика и мета читаемы: значение 19/500 #dcded7, мета 11px #9b9b9b', () => {
    const s = css();
    const value = ruleOf(s, '.bl-practice-value');
    expect(value).toContain('font-size: 19px');
    expect(value).toContain('#dcded7');
    expect(ruleOf(s, '.bl-practice-label')).toContain('#9b9b9b');
    const meta = ruleOf(s, '.bl-track-meta');
    expect(meta).toContain('font-size: 11px');
    expect(meta).toContain('#9b9b9b');
  });

  it('ADD27 · по высоте экрана колесо адаптируется: ≤660 → 196, ≤580 → 156', () => {
    const s = css();
    expect(s).toMatch(/@media \(max-height: 660px\)[\s\S]*?\.bl-camelot-wheel\s*\{[^}]*--wheel:\s*min\(100cqw, 196px\)/);
    expect(s).toMatch(/@media \(max-height: 580px\)[\s\S]*?\.bl-camelot-wheel\s*\{[^}]*--wheel:\s*min\(100cqw, 156px\)/);
  });
});
