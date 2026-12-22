/**
 * Камелот-колесо (C1.1) — чистая модель Harmonic Catalog.
 *
 *  - 24 ячейки: внешнее кольцо B (мажор), внутреннее A (минор); 12 сверху, по часовой.
 *  - Индекс библиотеки из trackMeta: без key и conflicting не считаются.
 *  - Фильтр exact / compatible: выбранная + ±1 по кругу + A↔B (то же число); +7 не входит.
 *  - Визуальное состояние ячейки — чистая функция cellVisualState().
 */
import { normalizeCamelot, parseKeyToCamelot, resolveTrackCamelot } from './camelot-keys';
import type { CamelotKey } from './camelot-keys';

export type CamelotMode = 'exact' | 'compatible';

export interface CamelotFilter {
  key: CamelotKey | null;
  mode: CamelotMode;
}

export type CamelotSourceLabel = 'GetSongBPM' | 'аудио-анализ' | 'источник не указан';

/** Режим блока Камелота: map — старт (трек не выбран), selected — трек выбран, empty — в библиотеке 0 треков. */
export type CamelotViewMode = 'map' | 'selected' | 'empty';

export function camelotViewMode(trackSelected: boolean, totalTracks: number): CamelotViewMode {
  if (totalTracks <= 0) {return 'empty';}
  return trackSelected ? 'selected' : 'map';
}

export interface CamelotFactLike {
  value: string;
  source?: string;
  status?: 'reported' | 'confirmed' | 'conflicting';
}

export interface CamelotBpmFactLike {
  value: number;
  source?: string;
  status?: 'reported' | 'confirmed' | 'conflicting';
}

/** Структурный срез TrackMeta, нужный колесу (facts появится в C1.2 — читаем defensively). */
export interface CamelotMetaLike {
  key?: string | null;
  camelot?: string | null;
  analysisEngine?: string | null;
  /** C1.2 ADD12: BPM выбранного трека для центра круга. */
  bpm?: number | null;
  facts?: {
    camelot?: CamelotFactLike[] | null;
    bpm?: CamelotBpmFactLike[] | null;
  } | null;
}

export type CamelotTrackStatus = 'ok' | 'conflicting' | 'none';

export interface CamelotTrackInfo {
  key: CamelotKey | null;
  status: CamelotTrackStatus;
  source: CamelotSourceLabel;
  /** C1.2 ADD12: BPM (надёжный факт или derived primary); null — нет значения. */
  bpm: number | null;
  /** C1.1 ADD16: у BPM расходятся надёжные источники (маркер ≠). */
  bpmConflict: boolean;
}

export interface CamelotIndex {
  counts: Record<CamelotKey, number>;
  total: number;
  withoutKey: number;
  conflicting: number;
}

export interface CamelotLibrary {
  index: CamelotIndex;
  byTrack: Record<number, CamelotTrackInfo>;
}

/** Номера по часовой стрелке от 12 часов. */
export const WHEEL_ORDER = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export const WHEEL_KEYS: CamelotKey[] = [
  ...WHEEL_ORDER.map((n) => `${n}B` as CamelotKey),
  ...WHEEL_ORDER.map((n) => `${n}A` as CamelotKey),
];

/** C1.1 ADD17: единственный источник названий тональностей (нота + лад). */
export type CamelotNote = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B' | 'Db' | 'Eb' | 'Ab' | 'Bb';
export type CamelotKeyMode = 'major' | 'minor';

/** Канон: минимальные знаки альтерации (классическое колесо). EN и RU — производные. */
export const CAMELOT_KEY_META: Record<CamelotKey, { note: CamelotNote; mode: CamelotKeyMode }> = {
  '1B': { note: 'B', mode: 'major' }, '1A': { note: 'G#', mode: 'minor' },
  '2B': { note: 'F#', mode: 'major' }, '2A': { note: 'D#', mode: 'minor' },
  '3B': { note: 'Db', mode: 'major' }, '3A': { note: 'Bb', mode: 'minor' },
  '4B': { note: 'Ab', mode: 'major' }, '4A': { note: 'F', mode: 'minor' },
  '5B': { note: 'Eb', mode: 'major' }, '5A': { note: 'C', mode: 'minor' },
  '6B': { note: 'Bb', mode: 'major' }, '6A': { note: 'G', mode: 'minor' },
  '7B': { note: 'F', mode: 'major' }, '7A': { note: 'D', mode: 'minor' },
  '8B': { note: 'C', mode: 'major' }, '8A': { note: 'A', mode: 'minor' },
  '9B': { note: 'G', mode: 'major' }, '9A': { note: 'E', mode: 'minor' },
  '10B': { note: 'D', mode: 'major' }, '10A': { note: 'B', mode: 'minor' },
  '11B': { note: 'A', mode: 'major' }, '11A': { note: 'F#', mode: 'minor' },
  '12B': { note: 'E', mode: 'major' }, '12A': { note: 'C#', mode: 'minor' },
};

const NOTE_RU: Record<CamelotNote, string> = {
  'C': 'до', 'C#': 'до-диез', 'D': 'ре', 'D#': 'ре-диез', 'E': 'ми', 'F': 'фа', 'F#': 'фа-диез',
  'G': 'соль', 'G#': 'соль-диез', 'A': 'ля', 'A#': 'ля-диез', 'B': 'си',
  'Db': 'ре-бемоль', 'Eb': 'ми-бемоль', 'Ab': 'ля-бемоль', 'Bb': 'си-бемоль',
};

/** EN-названия (центр) — производные `CAMELOT_KEY_META`. */
export const CAMELOT_NAMES: Record<CamelotKey, string> = Object.fromEntries(
  WHEEL_KEYS.map((key) => {
    const meta = CAMELOT_KEY_META[key];
    return [key, `${meta.note} ${meta.mode}`];
  }),
) as Record<CamelotKey, string>;

/** RU-названия (углы, aria-label) — производные той же таблицы (одно написание: диез ↔ диез). */
export const CAMELOT_NAMES_RU: Record<CamelotKey, string> = Object.fromEntries(
  WHEEL_KEYS.map((key) => {
    const meta = CAMELOT_KEY_META[key];
    return [key, `${NOTE_RU[meta.note]} ${meta.mode === 'major' ? 'мажор' : 'минор'}`];
  }),
) as Record<CamelotKey, string>;

export interface WheelCell {
  key: CamelotKey;
  ring: 'B' | 'A';
  number: number;
  x: number;
  y: number;
}

// C1.1 ADD13 REV4: кольца — hole 0.32R, A 0.32–0.65R (центр 0.485R = 24.3), B 0.66–1.0R (центр 0.83R = 41.5)
const OUTER_R = 41.5;
const INNER_R = 24.3;

/** Координаты центров ячеек в процентах (12B сверху, по часовой; B — снаружи, A — внутри). */
export const WHEEL_CELLS: WheelCell[] = WHEEL_KEYS.map((key, i) => {
  const ring: 'B' | 'A' = i < 12 ? 'B' : 'A';
  const pos = i % 12;
  const angle = (pos * 30 * Math.PI) / 180;
  const r = ring === 'B' ? OUTER_R : INNER_R;
  const number = WHEEL_ORDER[pos];
  return {
    key,
    ring,
    number,
    x: Math.round((50 + r * Math.sin(angle)) * 100) / 100,
    y: Math.round((50 - r * Math.cos(angle)) * 100) / 100,
  };
});

// ─── Сектора кольца (C1.1 ADD15) ───────────────────────
// hole 16.0; кольцо A 16.5–32.5; кольцо B 33.2–49.5; зазор 0.8° с каждой стороны (сектор 28.4°).
export const SECTOR_GAP_DEG = 0.8;
export const RING_A_RADII = { inner: 16.5, outer: 32.5 } as const;
export const RING_B_RADII = { inner: 33.2, outer: 49.5 } as const;

function polarPoint(radius: number, deg: number): { x: number; y: number } {
  const angle = (deg * Math.PI) / 180;
  return { x: 50 + radius * Math.sin(angle), y: 50 - radius * Math.cos(angle) };
}

/** SVG-path аннулярного сектора (углы в градусах от 12 часов, по часовой; viewBox 0 0 100 100). */
export function sectorPath(startDeg: number, endDeg: number, rInner: number, rOuter: number): string {
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const oS = polarPoint(rOuter, startDeg);
  const oE = polarPoint(rOuter, endDeg);
  const iE = polarPoint(rInner, endDeg);
  const iS = polarPoint(rInner, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${r2(iS.x)} ${r2(iS.y)}`,
    `L ${r2(oS.x)} ${r2(oS.y)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${r2(oE.x)} ${r2(oE.y)}`,
    `L ${r2(iE.x)} ${r2(iE.y)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${r2(iS.x)} ${r2(iS.y)}`,
    'Z',
  ].join(' ');
}

export interface WheelSector {
  key: CamelotKey;
  ring: 'B' | 'A';
  number: number;
  /** SVG path сектора. */
  d: string;
  codeX: number;
  codeY: number;
}

/** 24 аннулярных сектора (12B сверху, по часовой; B снаружи, A внутри) — с текстовыми точками. */
export const WHEEL_SECTORS: WheelSector[] = WHEEL_KEYS.map((key, i) => {
  const ring: 'B' | 'A' = i < 12 ? 'B' : 'A';
  const pos = i % 12;
  const center = pos * 30;
  const start = center - 15 + SECTOR_GAP_DEG;
  const end = center + 15 - SECTOR_GAP_DEG;
  const radii = ring === 'B' ? RING_B_RADII : RING_A_RADII;
  const mid = polarPoint((radii.inner + radii.outer) / 2, center);
  return {
    key,
    ring,
    number: WHEEL_ORDER[pos],
    d: sectorPath(start, end, radii.inner, radii.outer),
    // ADD18 (§1): код по центру сектора (счётчика-текста больше нет)
    codeX: Math.round(mid.x * 100) / 100,
    codeY: Math.round(mid.y * 100) / 100,
  };
});

// ─── Живые цвета «Спектр» (C1.1 ADD15-B; маппинг A из ADD14: hue = позиция на круге) ───
export type CamelotColorMode = 'mono' | 'spectrum';

/** hue = позиция на круге: 8B (C major) = 0°, шаг 30° (9A и 9B — один hue). */
export function camelotHue(key: CamelotKey): number {
  const n = Number(key.slice(0, -1));
  return ((n - 8) * 30 + 360) % 360;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) { [r, g, b] = [c, x, 0]; }
  else if (hp < 2) { [r, g, b] = [x, c, 0]; }
  else if (hp < 3) { [r, g, b] = [0, c, x]; }
  else if (hp < 4) { [r, g, b] = [0, x, c]; }
  else if (hp < 5) { [r, g, b] = [x, 0, c]; }
  else { [r, g, b] = [c, 0, x]; }
  const m = l - c / 2;
  return [r + m, g + m, b + m];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Контраст двух sRGB-цветов (компоненты 0..1) по WCAG: (Lmax + 0.05) / (Lmin + 0.05). */
export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

const SPECTRUM_SAT = 0.82;
/** Светлота «Спектра»: B 56%, A чуть светлее (58% — min max-contrast по 12 hue = 4.77 ≥ 4.5; 60% давал 4.42 у 5A). */
export const SPECTRUM_LIGHTNESS = { B: 0.56, A: 0.58 } as const;
/** Цвета текста на секторах. */
export const SPECTRUM_TEXT = { dark: '#0d0d10', light: '#f7f7f7' } as const;

/** sRGB-компоненты (0..1) живого цвета сектора. */
export function camelotSectorRgb(key: CamelotKey): [number, number, number] {
  const l = key.endsWith('A') ? SPECTRUM_LIGHTNESS.A : SPECTRUM_LIGHTNESS.B;
  return hslToRgb(camelotHue(key), SPECTRUM_SAT, l);
}

/** Живой цвет сектора в режиме «Спектр»: hsl(H 82% 56%), кольцо A светлее. */
export function camelotSectorColor(key: CamelotKey): string {
  const l = key.endsWith('A') ? SPECTRUM_LIGHTNESS.A : SPECTRUM_LIGHTNESS.B;
  return `hsl(${camelotHue(key)} 82% ${Math.round(l * 100)}%)`;
}

/** Адаптивный цвет текста на цветном секторе: тёмный, если контраст с ним не хуже белого. */
export function camelotTextOn(key: CamelotKey): '#0d0d10' | '#f7f7f7' {
  const bg = camelotSectorRgb(key);
  const dark = contrastRatio(bg, [13 / 255, 13 / 255, 16 / 255]);
  const light = contrastRatio(bg, [247 / 255, 247 / 255, 247 / 255]);
  return dark >= light ? SPECTRUM_TEXT.dark : SPECTRUM_TEXT.light;
}

function toCamelot(raw: string | null | undefined): CamelotKey | null {
  return normalizeCamelot(raw) ?? parseKeyToCamelot(raw);
}

function sourceOfFact(source: string | undefined): CamelotSourceLabel {
  if (source === 'audio') {return 'аудио-анализ';}
  if (source === 'getsong') {return 'GetSongBPM';}
  return 'источник не указан';
}

/**
 * C1.2 ADD12: BPM для центра круга — по provenance:
 * confirmed → значение; один надёжный факт → он; конфликт/нет фактов → derived primary (meta.bpm).
 */
export function resolveTrackBpm(meta: CamelotMetaLike | null | undefined): number | null {
  if (!meta) {return null;}
  const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
  const facts = Array.isArray(meta.facts?.bpm) ? meta.facts?.bpm ?? [] : [];
  const confirmed = facts.find((f) => f.status === 'confirmed' && isNum(f.value));
  if (confirmed && isNum(confirmed.value)) {return Math.round(confirmed.value);}
  const reliable = facts.filter((f) => f.status !== 'conflicting' && isNum(f.value));
  const distinct = new Set(reliable.map((f) => f.value));
  if (reliable.length > 0 && distinct.size === 1) {return Math.round(reliable[0].value);}
  const derived = meta.bpm;
  return isNum(derived) ? Math.round(derived) : null;
}

/** C1.1 ADD16: конфликт BPM-источников (явный conflicting или несколько надёжных значений). */
export function hasBpmConflict(meta: CamelotMetaLike | null | undefined): boolean {
  const facts = Array.isArray(meta?.facts?.bpm) ? meta?.facts?.bpm ?? [] : [];
  if (facts.some((f) => f.status === 'conflicting')) {return true;}
  const reliable = new Set(
    facts.filter((f) => f.status !== 'conflicting' && typeof f.value === 'number').map((f) => f.value),
  );
  return reliable.size > 1;
}

/** Тональность + статус достоверности + источник для одного трека. */
export function describeCamelotTrack(meta: CamelotMetaLike | null | undefined): CamelotTrackInfo {
  const bpm = resolveTrackBpm(meta);
  const bpmConflict = hasBpmConflict(meta);
  if (!meta) {return { key: null, status: 'none', source: 'источник не указан', bpm, bpmConflict };}

  const facts = Array.isArray(meta.facts?.camelot) ? meta.facts?.camelot ?? [] : [];
  if (facts.length > 0) {
    const parsed = facts.map((f) => ({ fact: f, key: toCamelot(f.value) }));
    const confirmed = parsed.find((p) => p.fact.status === 'confirmed' && p.key);
    if (confirmed && confirmed.key) {
      return { key: confirmed.key, status: 'ok', source: sourceOfFact(confirmed.fact.source), bpm, bpmConflict };
    }
    const hasConflict = parsed.some((p) => p.fact.status === 'conflicting');
    const reliable = parsed.filter((p) => p.fact.status !== 'conflicting' && p.key);
    const distinct = new Set(reliable.map((p) => p.key));
    if (hasConflict || distinct.size > 1 || reliable.length === 0) {
      return { key: null, status: 'conflicting', source: 'источник не указан', bpm, bpmConflict };
    }
    return { key: reliable[0].key as CamelotKey, status: 'ok', source: sourceOfFact(reliable[0].fact.source), bpm, bpmConflict };
  }

  const key = resolveTrackCamelot(meta);
  if (!key) {return { key: null, status: 'none', source: 'источник не указан', bpm, bpmConflict };}
  return {
    key,
    status: 'ok',
    source: meta.analysisEngine ? 'аудио-анализ' : 'источник не указан',
    bpm,
    bpmConflict,
  };
}

export function emptyCamelotCounts(): Record<CamelotKey, number> {
  const counts = {} as Record<CamelotKey, number>;
  for (const key of WHEEL_KEYS) {counts[key] = 0;}
  return counts;
}

export function emptyCamelotLibrary(): CamelotLibrary {
  return {
    index: { counts: emptyCamelotCounts(), total: 0, withoutKey: 0, conflicting: 0 },
    byTrack: {},
  };
}

export interface CamelotRowLike {
  id: number;
  trackMeta?: CamelotMetaLike | null;
}

/** Индекс библиотеки + карта trackId → CamelotTrackInfo. */
export function buildCamelotLibrary(rows: ReadonlyArray<CamelotRowLike>): CamelotLibrary {
  const counts = emptyCamelotCounts();
  const byTrack: Record<number, CamelotTrackInfo> = {};
  let withoutKey = 0;
  let conflicting = 0;
  let total = 0;

  for (const row of rows) {
    const info = describeCamelotTrack(row.trackMeta);
    byTrack[row.id] = info;
    if (info.status === 'ok' && info.key) {
      counts[info.key] += 1;
      total += 1;
    } else if (info.status === 'conflicting') {
      conflicting += 1;
    } else {
      withoutKey += 1;
    }
  }

  return { index: { counts, total, withoutKey, conflicting }, byTrack };
}

/** Совместимые: сама тональность + ±1 по кругу + A↔B (то же число). +7 не входит. */
export function compatibleKeys(key: CamelotKey): CamelotKey[] {
  const letter = key.endsWith('A') ? 'A' : 'B';
  const n = Number(key.slice(0, -1));
  const prev = n === 1 ? 12 : n - 1;
  const next = n === 12 ? 1 : n + 1;
  const other: 'A' | 'B' = letter === 'A' ? 'B' : 'A';
  const keys: CamelotKey[] = [
    key,
    `${prev}${letter}` as CamelotKey,
    `${next}${letter}` as CamelotKey,
    `${n}${other}` as CamelotKey,
  ];
  return Array.from(new Set(keys));
}

export function matchesCamelotFilter(trackKey: CamelotKey | null, filter: CamelotFilter): boolean {
  if (filter.key === null) {return true;}
  if (trackKey === null) {return false;}
  if (filter.mode === 'compatible') {return compatibleKeys(filter.key).includes(trackKey);}
  return trackKey === filter.key;
}

export interface CellStateInput {
  selectedKey: CamelotKey | null;
  filter: CamelotFilter;
  count: number;
}

export interface CellVisualState {
  selected: boolean;
  filtered: boolean;
  compatible: boolean;
  hasTracks: boolean;
  count: number;
}

export function cellVisualState(key: CamelotKey, input: CellStateInput): CellVisualState {
  const filterKey = input.filter.key;
  const isCompatible = filterKey !== null
    && input.filter.mode === 'compatible'
    && filterKey !== key
    && compatibleKeys(filterKey).includes(key);
  return {
    selected: input.selectedKey === key,
    filtered: filterKey === key,
    compatible: isCompatible,
    hasTracks: input.count > 0,
    count: input.count,
  };
}

/** Интенсивность заливки ячейки (map/selected): 0 — пусто; 1 трек ≈ 0.45; максимум ≈ 1.0. */
export function cellFillIntensity(count: number, maxCount: number): number {
  if (count <= 0) {return 0;}
  const max = Math.max(1, maxCount);
  if (max <= 1) {return 0.45;}
  return Math.round((0.45 + 0.55 * ((count - 1) / (max - 1))) * 1000) / 1000;
}

/** ADD18 (§1): русское склонение для числа треков в aria-label (1 трек · 2 трека · 5 треков). */
export function tracksWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) {return 'трек';}
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {return 'трека';}
  return 'треков';
}

/** Подпись источника для карточки: конфликт → «Источники расходятся». */
export function camelotSourceText(info: CamelotTrackInfo | null | undefined): string {
  if (!info || info.status === 'none') {return 'источник не указан';}
  if (info.status === 'conflicting') {return 'Источники расходятся';}
  return info.source;
}

