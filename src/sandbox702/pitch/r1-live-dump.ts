/**
 * 702 · 02.12 · R1b — разработческий коллектор живого дампа §7 Гвен.
 * Одна строка на блок. Ничего не компенсирует: receiveJitter публикуется,
 * но НЕ входит в бюджет — центр считается от currentFrame ворклета.
 */

import { blockStampOk } from './dip-select';

export interface R1LiveDumpRow {
  n: number;
  samplesFed: number;
  blockStartFrame: number | null;
  currentFrameAtPost: number | null;
  srActual: number;
  captureHopActual: number;
  hopParamPassed: number;
  committedIndex: number;
  contentCenterSamples: number | null;
  contentCenterSec: number;
  mainCtxNowAtReceive: number;
  receiveJitterMs: number;
  outputLatencySec: number;
  inputLatencySec: number;
  inputKnown: boolean;
  crossContextOffsetSec: number;
  anchorUncertaintySec: number;
  rank: number;
  offlineHzAtContentCenter: number | null;
  referenceHzAtContentCenter: number | null;
  admissible: boolean;
  coreF0: number;
  coreBin: number;
  coreConf: number;
  winPickTau: number;
  winPickedF0: number;
  winHalfTau: number;
  winHalfF0: number;
  winDepth: number;
  winHalfDepth: number;
  winOctUpRaw: boolean;
  winOctUpAccepted: boolean;
  depthMin: number;
  dipsAll: number;
  dipsAdmissible: number;
  rejectedByTolerance: number;
  rejectedPlateau: number;
  holdState: string;
  liveHz: number;
  liveSource: string;
  liveEdge: number;
}

const COLUMNS = [
  'n', 'samplesFed', 'blockStartFrame', 'currentFrameAtPost', 'srActual', 'captureHopActual',
  'hopParamPassed', 'committedIndex', 'contentCenterSamples', 'contentCenterSec',
  'mainCtxNowAtReceive', 'receiveJitterMs', 'outputLatencySec', 'inputLatencySec',
  'inputKnown', 'crossContextOffsetSec', 'anchorUncertaintySec', 'rank',
  'offlineHzAtContentCenter', 'referenceHzAtContentCenter', 'admissible',
  'coreF0', 'coreBin', 'coreConf',
  'winPickTau', 'winPickedF0', 'winHalfTau', 'winHalfF0',
  'winDepth', 'winHalfDepth', 'winOctUpRaw', 'winOctUpAccepted',
  'depthMin', 'dipsAll', 'dipsAdmissible', 'rejectedByTolerance', 'rejectedPlateau',
  'holdState',
  'liveHz', 'liveSource', 'liveEdge',
] as const;

const lines: string[] = [];
const MAX_LINES = 2000;

function fmt(v: unknown): string {
  if (v === null || v === undefined) { return '-'; }
  if (typeof v === 'number') {
    return Number.isFinite(v) ? v.toFixed(6) : String(v);
  }
  return String(v);
}

/** Добавить строку дампа. Ничего не мутирует переданную строку. */
export function pushR1LiveDump(row: R1LiveDumpRow): void {
  const values = COLUMNS.map((k) => fmt(row[k]));
  lines.push(values.join(','));
  if (lines.length > MAX_LINES) { lines.shift(); }
}

export function r1DumpLines(): string[] {
  return lines.slice();
}

export function r1DumpText(): string {
  return COLUMNS.join(',') + '\n' + lines.join('\n') + '\n';
}

interface DumpApi {
  columns: readonly string[];
  lines: () => string[];
  /** Распаренные строки: ключи — имена колонок, значения — строки CSV. */
  objects: () => Array<Record<string, string>>;
  /** Независимая проверка метки: blockStartFrame === n·2048, а не тождество вычитания. */
  blockStamp: () => ReturnType<typeof blockStampOk>;
  text: () => string;
  download: () => void;
  clear: () => void;
}

function parsedRows(): Array<Record<string, string>> {
  return lines.map((line) => {
    const v = line.split(',');
    return Object.fromEntries(COLUMNS.map((k, i) => [k, v[i] ?? '']));
  });
}

/** Идемпотентная установка window.__s702R1Dump (только DEV-путь). */
export function installR1Dump(): void {
  if (typeof window === 'undefined') { return; }
  const w = window as unknown as { __s702R1Dump?: DumpApi };
  if (w.__s702R1Dump) { return; }
  w.__s702R1Dump = {
    columns: COLUMNS,
    lines: r1DumpLines,
    objects: parsedRows,
    blockStamp: () => blockStampOk(
      parsedRows().map((r) => ({
        n: Number(r.n),
        blockStartFrame: Number(r.blockStartFrame),
        samplesFed: Number(r.samplesFed),
      })),
      2048,
    ),
    text: r1DumpText,
    download: () => {
      const blob = new Blob([r1DumpText()], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'r1-live-clock-dump.csv';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 0);
    },
    clear: () => { lines.length = 0; },
  };
}
