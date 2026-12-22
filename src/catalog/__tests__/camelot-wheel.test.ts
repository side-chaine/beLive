import { describe, expect, it } from 'vitest';
import {
  CAMELOT_NAMES,
  RING_A_RADII,
  RING_B_RADII,
  SECTOR_GAP_DEG,
  WHEEL_CELLS,
  WHEEL_KEYS,
  WHEEL_SECTORS,
  CAMELOT_NAMES_RU,
  CAMELOT_KEY_META,
  camelotHue,
  camelotSectorColor,
  camelotSectorRgb,
  camelotTextOn,
  contrastRatio,
  hasBpmConflict,
  sectorPath,
  tracksWord,
  buildCamelotLibrary,
  camelotSourceText,
  camelotViewMode,
  cellFillIntensity,
  cellVisualState,
  compatibleKeys,
  describeCamelotTrack,
  emptyCamelotLibrary,
  matchesCamelotFilter,
  resolveTrackBpm,
} from '../camelot-wheel';

describe('camelot-wheel · раскладка', () => {
  it('24 ячейки: 12B сверху, 3B справа, 6B снизу, 9B слева; B — снаружи, A — внутри', () => {
    expect(WHEEL_KEYS).toHaveLength(24);
    expect(WHEEL_CELLS).toHaveLength(24);
    const pos = (k: string) => WHEEL_CELLS.find((c) => c.key === k)!;
    expect(pos('12B').x).toBe(50);
    expect(pos('12B').y).toBeLessThan(10);
    expect(pos('3B').x).toBeGreaterThan(90);
    expect(pos('6B').y).toBeGreaterThan(90);
    expect(pos('9B').x).toBeLessThan(10);
    expect(pos('12A').x).toBe(50);
    expect(pos('12A').y).toBeGreaterThan(pos('12B').y);
    expect(pos('3B').ring).toBe('B');
    expect(pos('3A').ring).toBe('A');
    expect(pos('3B').x).toBeGreaterThan(pos('3A').x);
  });

  it('у всех 24 ячеек есть имя тональности; 9B → G major', () => {
    for (const key of WHEEL_KEYS) {
      expect(CAMELOT_NAMES[key]).toBeTruthy();
    }
    expect(CAMELOT_NAMES['9B']).toBe('G major');
    expect(CAMELOT_NAMES['9A']).toBe('E minor');
  });
});

describe('camelot-wheel · индекс библиотеки', () => {
  it('счётчики по trackMeta: конфликт и отсутствие key не считаются', () => {
    const lib = buildCamelotLibrary([
      { id: 1, trackMeta: { key: 'G major', camelot: '9B' } },
      { id: 2, trackMeta: { camelot: '9B' } },
      { id: 3, trackMeta: { key: 'Am' } },
      { id: 4, trackMeta: {} },
      { id: 5, trackMeta: null },
      { id: 6, trackMeta: { camelot: '9B', facts: { camelot: [
        { value: '9B', source: 'getsong', status: 'reported' },
        { value: '8A', source: 'audio', status: 'conflicting' },
      ] } } },
    ]);
    expect(lib.index.counts['9B']).toBe(2);
    expect(lib.index.counts['8A']).toBe(1);
    expect(lib.index.total).toBe(3);
    expect(lib.index.withoutKey).toBe(2);
    expect(lib.index.conflicting).toBe(1);
    expect(lib.byTrack[1].key).toBe('9B');
    expect(lib.byTrack[4].key).toBeNull();
    expect(lib.byTrack[6].status).toBe('conflicting');
    expect(lib.byTrack[6].key).toBeNull();
  });

  it('derived-from-key приоритетнее сохранённого camelot', () => {
    const lib = buildCamelotLibrary([{ id: 1, trackMeta: { key: 'Gm', camelot: '3B' } }]);
    expect(lib.byTrack[1].key).toBe('6A');
  });

  it('facts: confirmed снимает конфликт', () => {
    const info = describeCamelotTrack({
      facts: { camelot: [
        { value: '9B', source: 'getsong', status: 'conflicting' },
        { value: '9B', source: 'user', status: 'confirmed' },
      ] },
    });
    expect(info.key).toBe('9B');
    expect(info.status).toBe('ok');
  });

  it('пустая библиотека → нули', () => {
    const lib = emptyCamelotLibrary();
    expect(lib.index.total).toBe(0);
    expect(lib.index.counts['12B']).toBe(0);
    expect(Object.keys(lib.byTrack)).toHaveLength(0);
  });
});

describe('camelot-wheel · источник', () => {
  it('legacy без engine → «источник не указан»; аудио-анализ → «аудио-анализ»', () => {
    expect(describeCamelotTrack({ key: 'G major' }).source).toBe('источник не указан');
    expect(describeCamelotTrack({ key: 'G major', analysisEngine: '@libraz/libsonare@1.1.0' }).source).toBe('аудио-анализ');
  });

  it('facts getsong → GetSongBPM; конфликт → «Источники расходятся»', () => {
    const gs = describeCamelotTrack({ facts: { camelot: [{ value: '9B', source: 'getsong', status: 'reported' }] } });
    expect(gs.source).toBe('GetSongBPM');
    expect(camelotSourceText(gs)).toBe('GetSongBPM');

    const conflict = describeCamelotTrack({ facts: { camelot: [
      { value: '9B', source: 'getsong', status: 'reported' },
      { value: '8A', source: 'audio', status: 'conflicting' },
    ] } });
    expect(camelotSourceText(conflict)).toBe('Источники расходятся');
    expect(camelotSourceText(null)).toBe('источник не указан');
  });
});

describe('camelot-wheel · compatible (REV2 §3.2)', () => {
  it('9B → 9B, 8B, 10B, 9A; +7 (4B) не входит', () => {
    const keys = compatibleKeys('9B');
    expect(keys).toEqual(['9B', '8B', '10B', '9A']);
    expect(keys).not.toContain('4B');
  });

  it('1B → 12B и 2B; 12A → 11A и 1A', () => {
    expect(compatibleKeys('1B')).toEqual(['1B', '12B', '2B', '1A']);
    expect(compatibleKeys('12A')).toEqual(['12A', '11A', '1A', '12B']);
  });

  it('exact — только точная тональность; compatible — соседи', () => {
    expect(matchesCamelotFilter('9B', { key: '9B', mode: 'exact' })).toBe(true);
    expect(matchesCamelotFilter('8B', { key: '9B', mode: 'exact' })).toBe(false);
    expect(matchesCamelotFilter('8B', { key: '9B', mode: 'compatible' })).toBe(true);
    expect(matchesCamelotFilter('9A', { key: '9B', mode: 'compatible' })).toBe(true);
    expect(matchesCamelotFilter('4B', { key: '9B', mode: 'compatible' })).toBe(false);
    expect(matchesCamelotFilter(null, { key: '9B', mode: 'compatible' })).toBe(false);
    expect(matchesCamelotFilter(null, { key: null, mode: 'exact' })).toBe(true);
  });

  it('cellVisualState: amber только у выбранного, teal только в compatible', () => {
    const sel = cellVisualState('9B', { selectedKey: '9B', filter: { key: null, mode: 'exact' }, count: 3 });
    expect(sel).toMatchObject({ selected: true, filtered: false, compatible: false, hasTracks: true, count: 3 });

    const filt = cellVisualState('9B', { selectedKey: '9B', filter: { key: '9B', mode: 'exact' }, count: 3 });
    expect(filt).toMatchObject({ selected: true, filtered: true, compatible: false });

    const exactNeighbor = cellVisualState('8B', { selectedKey: '9B', filter: { key: '9B', mode: 'exact' }, count: 0 });
    expect(exactNeighbor).toMatchObject({ selected: false, filtered: false, compatible: false, hasTracks: false });

    const compat = cellVisualState('8B', { selectedKey: '9B', filter: { key: '9B', mode: 'compatible' }, count: 2 });
    expect(compat).toMatchObject({ compatible: true, filtered: false });

    const compatSelf = cellVisualState('9B', { selectedKey: null, filter: { key: '9B', mode: 'compatible' }, count: 1 });
    expect(compatSelf).toMatchObject({ filtered: true, compatible: false });
  });

  it('ADD8 · cellVisualState: selectedKey = null (map) — active/selected нет ни у одной ячейки', () => {
    const map = cellVisualState('9B', { selectedKey: null, filter: { key: null, mode: 'exact' }, count: 3 });
    expect(map).toMatchObject({ selected: false, filtered: false, compatible: false, hasTracks: true, count: 3 });
    const mapFiltered = cellVisualState('9B', { selectedKey: null, filter: { key: '9B', mode: 'exact' }, count: 3 });
    expect(mapFiltered).toMatchObject({ selected: false, filtered: true });
  });

  it('ADD8 · camelotViewMode: map / selected / empty', () => {
    expect(camelotViewMode(false, 10)).toBe('map');
    expect(camelotViewMode(true, 10)).toBe('selected');
    expect(camelotViewMode(false, 0)).toBe('empty');
    expect(camelotViewMode(true, 0)).toBe('empty');
  });

  it('ADD8 · cellFillIntensity: пусто 0 · 1 трек 0.45 · максимум 1.0 · монотонно', () => {
    expect(cellFillIntensity(0, 5)).toBe(0);
    expect(cellFillIntensity(1, 1)).toBe(0.45);
    expect(cellFillIntensity(1, 5)).toBe(0.45);
    expect(cellFillIntensity(5, 5)).toBe(1);
    const mid = cellFillIntensity(3, 5);
    expect(mid).toBeGreaterThan(cellFillIntensity(2, 5));
    expect(mid).toBeLessThan(1);
  });

  it('ADD12 · resolveTrackBpm: derived, getsong-факт, confirmed; конфликт → derived primary', () => {
    expect(resolveTrackBpm({ bpm: 92 })).toBe(92);
    expect(resolveTrackBpm({ bpm: 0 })).toBeNull();
    expect(resolveTrackBpm(null)).toBeNull();
    expect(resolveTrackBpm({ facts: { bpm: [{ value: 120, source: 'getsong', status: 'reported' }] } })).toBe(120);
    expect(resolveTrackBpm({ bpm: 128, facts: { bpm: [
      { value: 128, source: 'audio', status: 'reported' },
      { value: 120, source: 'getsong', status: 'reported' },
    ] } })).toBe(128);
    expect(resolveTrackBpm({ facts: { bpm: [
      { value: 120, source: 'getsong', status: 'conflicting' },
      { value: 92, source: 'user', status: 'confirmed' },
    ] } })).toBe(92);
  });

  it('ADD12 · describeCamelotTrack: bpm попадает в info (нет bpm → null), индекс библиотеки несёт bpm', () => {
    expect(describeCamelotTrack({ key: 'G major', bpm: 92 }).bpm).toBe(92);
    expect(describeCamelotTrack({ key: 'G major' }).bpm).toBeNull();
    const lib = buildCamelotLibrary([{ id: 1, trackMeta: { key: 'G major', bpm: 92 } }]);
    expect(lib.byTrack[1].bpm).toBe(92);
  });



  it('ADD15 · WHEEL_SECTORS: 24 сектора; B снаружи, A внутри; 12B сверху', () => {
    expect(WHEEL_SECTORS).toHaveLength(24);
    expect(WHEEL_SECTORS.filter((s) => s.ring === 'B')).toHaveLength(12);
    expect(WHEEL_SECTORS.filter((s) => s.ring === 'A')).toHaveLength(12);
    expect(WHEEL_SECTORS[0].key).toBe('12B');
    expect(WHEEL_SECTORS[0].codeY).toBeLessThan(12);
    const a12 = WHEEL_SECTORS.find((s) => s.key === '12A')!;
    expect(a12.codeY).toBeGreaterThan(WHEEL_SECTORS[0].codeY);
    expect(WHEEL_SECTORS.every((s) => s.d.startsWith('M ') && s.d.endsWith(' Z'))).toBe(true);
    expect(WHEEL_SECTORS.every((s) => !s.d.includes('NaN'))).toBe(true);
  });

  it('ADD15 · sectorPath: замкнутый контур, внешняя дуга по часовой (sweep 1), большая дуга >180°', () => {
    const d = sectorPath(-14.2, 14.2, 16.5, 32.5);
    expect(d.startsWith('M ')).toBe(true);
    expect(d.endsWith(' Z')).toBe(true);
    expect(d).toContain('A 32.5 32.5 0 0 1');
    expect(d).toContain('A 16.5 16.5 0 0 0');
    expect(sectorPath(0, 200, 10, 20)).toContain('A 20 20 0 1 1');
  });

  it('ADD15 · геометрия кольца: B 33.2–49.5, A 16.5–32.5, hole 16, зазор 0.8°', () => {
    expect(SECTOR_GAP_DEG).toBe(0.8);
    expect(RING_B_RADII).toEqual({ inner: 33.2, outer: 49.5 });
    expect(RING_A_RADII).toEqual({ inner: 16.5, outer: 32.5 });
    expect(RING_B_RADII.inner).toBeGreaterThan(RING_A_RADII.outer);
    expect(RING_A_RADII.inner).toBeGreaterThan(16);
  });

  it('ADD15-B · camelotHue: 8B = 0°, шаг 30° по кругу; 9A и 9B один hue', () => {
    expect(camelotHue('8B')).toBe(0);
    expect(camelotHue('8A')).toBe(0);
    expect(camelotHue('9B')).toBe(30);
    expect(camelotHue('9A')).toBe(30);
    expect(camelotHue('1B')).toBe(150);
    expect(camelotHue('4B')).toBe(240);
    expect(camelotHue('7B')).toBe(330);
    expect(camelotHue('12B')).toBe(120);
  });

  it('ADD15-B · camelotSectorColor: hsl(H 82% 56%), A светлее (58%), 9A/9B один hue', () => {
    expect(camelotSectorColor('9B')).toBe('hsl(30 82% 56%)');
    expect(camelotSectorColor('9A')).toBe('hsl(30 82% 58%)');
    expect(camelotSectorColor('8B')).toBe('hsl(0 82% 56%)');
    expect(camelotSectorColor('4B')).toBe('hsl(240 82% 56%)');
  });

  it('ADD15-B · camelotTextOn: контраст ≥ 4.5 на всех 24; H=0 тёмный, H=240/270 светлый', () => {
    expect(contrastRatio([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 0);
    for (const key of WHEEL_KEYS) {
      const bg = camelotSectorRgb(key);
      const text = camelotTextOn(key) === '#0d0d10'
        ? [13 / 255, 13 / 255, 16 / 255] as [number, number, number]
        : [247 / 255, 247 / 255, 247 / 255] as [number, number, number];
      expect(contrastRatio(bg, text)).toBeGreaterThanOrEqual(4.5);
    }
    expect(camelotTextOn('8B')).toBe('#0d0d10');
    expect(camelotTextOn('4B')).toBe('#f7f7f7');
    expect(camelotTextOn('5B')).toBe('#f7f7f7');
  });

  it('ADD15-B · camelotSectorRgb: компоненты 0..1, 9A/9B один hue (A светлее)', () => {
    for (const key of WHEEL_KEYS) {
      const rgb = camelotSectorRgb(key);
      expect(rgb.every((v) => v >= 0 && v <= 1)).toBe(true);
    }
    const b = camelotSectorRgb('9B');
    const a = camelotSectorRgb('9A');
    expect(a[0] + a[1] + a[2]).toBeGreaterThan(b[0] + b[1] + b[2]);
  });

  it('ADD16 · CAMELOT_NAMES_RU: 24 названия, все ключи покрыты, строчными по таблице', () => {
    expect(Object.keys(CAMELOT_NAMES_RU)).toHaveLength(24);
    for (const key of WHEEL_KEYS) {
      expect(CAMELOT_NAMES_RU[key]).toBeTruthy();
      expect(CAMELOT_NAMES_RU[key]).toBe(CAMELOT_NAMES_RU[key].toLowerCase());
    }
    expect(CAMELOT_NAMES_RU['9B']).toBe('соль мажор');
    expect(CAMELOT_NAMES_RU['12A']).toBe('до-диез минор');
    expect(CAMELOT_NAMES_RU['6B']).toBe('си-бемоль мажор');
    expect(CAMELOT_NAMES_RU['1A']).toBe('соль-диез минор');
  });

  it('ADD16 · hasBpmConflict: явный конфликт или 2 разных надёжных значения → true', () => {
    expect(hasBpmConflict(null)).toBe(false);
    expect(hasBpmConflict({ bpm: 120 })).toBe(false);
    expect(hasBpmConflict({ facts: { bpm: [{ value: 120, source: 'getsong', status: 'reported' }] } })).toBe(false);
    expect(hasBpmConflict({ facts: { bpm: [
      { value: 120, source: 'getsong', status: 'reported' },
      { value: 122, source: 'audio', status: 'reported' },
    ] } })).toBe(true);
    expect(hasBpmConflict({ facts: { bpm: [
      { value: 120, source: 'getsong', status: 'conflicting' },
      { value: 120, source: 'audio', status: 'reported' },
    ] } })).toBe(true);
  });

  it('ADD17 · единство EN/RU: обе таблицы производны CAMELOT_KEY_META (диез ↔ диез, бемоль ↔ бемоль)', () => {
    const RU_NOTE: Record<string, string> = {
      C: 'до', 'C#': 'до-диез', D: 'ре', 'D#': 'ре-диез', E: 'ми', F: 'фа', 'F#': 'фа-диез',
      G: 'соль', 'G#': 'соль-диез', A: 'ля', 'A#': 'ля-диез', B: 'си',
      Db: 'ре-бемоль', Eb: 'ми-бемоль', Ab: 'ля-бемоль', Bb: 'си-бемоль',
    };
    for (const key of WHEEL_KEYS) {
      const meta = CAMELOT_KEY_META[key];
      expect(CAMELOT_NAMES[key]).toBe(`${meta.note} ${meta.mode}`);
      expect(CAMELOT_NAMES_RU[key]).toBe(`${RU_NOTE[meta.note]} ${meta.mode === 'major' ? 'мажор' : 'минор'}`);
    }
    expect(CAMELOT_NAMES['1A']).toBe('G# minor');
    expect(CAMELOT_NAMES_RU['1A']).toBe('соль-диез минор');
    expect(CAMELOT_NAMES['2A']).toBe('D# minor');
    expect(CAMELOT_NAMES_RU['2A']).toBe('ре-диез минор');
    expect(CAMELOT_NAMES['3B']).toBe('Db major');
    expect(CAMELOT_NAMES_RU['3B']).toBe('ре-бемоль мажор');
    expect(CAMELOT_NAMES['3A']).toBe('Bb minor');
    expect(CAMELOT_NAMES['4B']).toBe('Ab major');
    expect(CAMELOT_NAMES['5B']).toBe('Eb major');
    expect(CAMELOT_NAMES['6B']).toBe('Bb major');
  });

  it('ADD18 · tracksWord: 1 трек · 2–4 трека · 5+ треков (с 11–14 исключением)', () => {
    expect([1, 21, 101].map((n) => tracksWord(n))).toEqual(['трек', 'трек', 'трек']);
    expect([2, 3, 4, 22].map((n) => tracksWord(n))).toEqual(['трека', 'трека', 'трека', 'трека']);
    expect([0, 5, 10, 11, 12, 13, 14, 25].map((n) => tracksWord(n))).toEqual(['треков', 'треков', 'треков', 'треков', 'треков', 'треков', 'треков', 'треков']);
  });
});
