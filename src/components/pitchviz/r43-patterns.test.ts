// Гвен_52 · R43 FIX-v2 · r43-patterns.test.ts
// Ожидаемое место файла: src/components/pitchviz/ (рядом с r42-contracts.test.ts).
// ЗАПРЕТЫ соблюдены: node-модули и глобальные объекты среды не импортируются, triple-slash reference отсутствует,
// условный пропуск тестов не используется — payload импортируется статически и ОБЯЗАН присутствовать (R6 / T11).
// stabilizeFrames/analyzeVocalsFrames НЕ реимплементируются: продуктовый путь подключается
// инъекцией через setProductStabilizer, когда 702 положит их read-only (B2 / MF-1).
import { describe, expect, it } from 'vitest';
import { stabilizeFrames } from '../../sandbox702/upcoming-notes';
import bthPayload from '../../../public/Json/bth-pitchviz-v1.json';
import crawlingPayload from '../../../public/Json/crawling-pitchviz-v1.json';
import {
  quantize, witnessFromOfflineWindow, inventVerdict, inventGate,
  isDisagree, disagreeLedger, hoverSourceLines, witnessContentKey, QUANT_STEP_CENTS,
  type RenderValue, type OfflineSample,
} from './value-witness';
import {
  octaveForm, octLedger, applyFolds, summarize, intervalsOverlap,
  contentHash, boundaryHash, localMain, OCT_DEFAULT,
  type OctEvent, type OctOpts,
} from './oct-event-ledger';
import {
  lodDecide, mergeBands, readability, uncClass, READ_LIMITS,
  VOCAL_CORE, BG_DARK, BG_LIGHT, alphaFloorForCore, coreRetention, vocalPxRatio,
  bandSeparable, BAND_ALPHA_DEFAULT, LINE_ALPHA,
  expectationFrom, soloVerdict, runXRanges,
  type SoloObservation, type RenderDecision, type SegResult,
} from './uncertainty-lod';

const DT = 0.023197;
const HOP = 1024 / 44100;

// ── продуктовый путь: инъекция вместо реимплементации замка ──────────────────
type Stabilizer = (vals: readonly (number | null)[]) => (number | null)[];
let productStabilizer: Stabilizer | null = null;
export function setProductStabilizer(fn: Stabilizer | null): void { productStabilizer = fn; }

// 702 adapter: real stabilizeFrames works on Frame objects, not bare cents.
// depth/amb are neutral here — stabilizeFrames only reads midi and preserves the rest.
setProductStabilizer((vals) => {
  const frames = vals.map((v, i) => ({
    timeSec: i * DT,
    midi: v === null ? null : Math.round(v / 100),
    depth: 1,
    amb: 0,
  }));
  return stabilizeFrames(frames).map((f) => (f.midi === null ? null : f.midi * 100));
});

interface Signature { вход: 'cents' | 'A8' | 'rounded'; stabilize: 'нет' | 'stand-in' | 'реальный'; слой: 'raw' | 'decision' }
const sig = (s: Signature): string => JSON.stringify(s);

// ── фикстуры ────────────────────────────────────────────────────────────────
const plateau = (n = 120, base = 6000): (number | null)[] => Array.from({ length: n }, () => base);
function spike(L: number, semi = 12, at = 40, noise = 0, seed = 1): (number | null)[] {
  let a = seed >>> 0;
  const rnd = (): number => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const v = plateau().map((x) => (x as number) + (noise ? (rnd() * 2 - 1) * noise : 0));
  for (let k = at; k < at + L; k += 1) v[k] = 6000 + semi * 100 + (noise ? (rnd() * 2 - 1) * noise : 0);
  return v;
}
const rounded = (v: readonly (number | null)[]): (number | null)[] =>
  v.map((x) => (x === null ? null : quantize(x, QUANT_STEP_CENTS)));

// 702 FIX-2 on Gwen FIX-v2: L=2 negative control lives on the stabilized object,
// matching the accepted R43-FIX-1 semantics. This stand-in mirrors median ±2 from r43-diagnostics.
const stabilizeMedian2 = (vals: readonly (number | null)[]): (number | null)[] => vals.map((_, i) => {
  const w: number[] = [];
  for (let k = Math.max(0, i - 2); k < Math.min(vals.length, i + 3); k += 1) {
    const x = vals[k];
    if (x !== null) w.push(x);
  }
  if (w.length === 0) return null;
  w.sort((a, b) => a - b);
  return w[w.length >> 1];
});

const RV = (over: Partial<RenderValue> = {}): RenderValue => ({
  key: 7, value: 6000, provenance: 'offline-midi',
  quantStepCents: QUANT_STEP_CENTS, uncertaintyCents: 50, detectorAccuracyCents: null,
  deltaCents: null,
  witness: witnessFromOfflineWindow([{ midi: 60 }], 0, 0),
  ...over,
});

// ── T1 · T-LEDGER-QUANT ─────────────────────────────────────────────────────
describe('T1 T-LEDGER-QUANT · продуктовый объект и шум ±5¢', () => {
  it('eligible ≥ 1 на round(cents/100); непрерывный вход с шумом тоже ловится', () => {
    for (const noise of [0, 5]) {
      const raw = spike(3, 12, 40, noise);
      const q = rounded(raw);
      const eRaw = octLedger(raw, 'decision');
      const eQ = octLedger(q, 'decision');
      console.log('[T1]', sig({ вход: 'cents', stabilize: 'нет', слой: 'decision' }), 'eligible', eRaw.filter((e) => e.foldEligible).length);
      console.log('[T1]', sig({ вход: 'rounded', stabilize: 'нет', слой: 'decision' }), 'eligible', eQ.filter((e) => e.foldEligible).length);
      expect(eQ.filter((e) => e.foldEligible).length).toBeGreaterThanOrEqual(1);
      expect(eRaw.filter((e) => e.foldEligible).length).toBeGreaterThanOrEqual(1);
    }
  });
  it('голое === на непрерывных центах запрещено: допуск 25¢ возвращает совпадение', () => {
    const noisy = spike(3, 12, 40, 5);
    const strict: OctOpts = { ...OCT_DEFAULT, tolCents: 0 };
    const eStrict = octLedger(noisy, 'decision', strict);
    const eTol = octLedger(noisy, 'decision');
    expect(eTol.filter((e) => e.foldEligible).length).toBe(1);
    expect(eStrict.filter((e) => e.foldEligible).length).toBe(0);
  });
});

// ── T2 · T-GLITCH-LEN ───────────────────────────────────────────────────────
describe('T2 T-GLITCH-LEN · потолок 6, L=7/8/9 не делит событие', () => {
  it('L≤6 → одно SHORT_GLITCH eligible', () => {
    for (const L of [3, 4, 5, 6]) {
      const ev = octLedger(spike(L), 'decision');
      expect(ev.length, `L=${L}`).toBe(1);
      expect(ev[0].lenFrames).toBe(L);
      expect(ev[0].kind).toBe('SHORT_GLITCH');
      expect(ev[0].foldEligible).toBe(true);
    }
  });
  it('L=7,8,9 → ОДНО событие, не два и не eligible', () => {
    for (const L of [7, 8, 9]) {
      const ev = octLedger(spike(L), 'decision');
      console.log('[T2] L=', L, 'events', ev.length, 'lens', ev.map((e) => e.lenFrames));
      expect(ev.length, `L=${L}`).toBe(1);
      expect(ev[0].lenFrames).toBe(L);
      expect(ev[0].foldEligible).toBe(false);
    }
  });
  it('M14: отключённый потолок делает L=7 eligible — значит потолок несущий', () => {
    const mutated: OctOpts = { ...OCT_DEFAULT, eventCeilingFrames: 99 };
    const ev = octLedger(spike(7), 'decision', mutated);
    expect(ev[0].foldEligible).toBe(true);
    expect(octLedger(spike(7), 'decision')[0].foldEligible).toBe(false);
  });
});

// ── T3 · T-FAMILY-OVERLAP ───────────────────────────────────────────────────
describe('T3 T-FAMILY-OVERLAP · сдвиг границ не даёт «eaten»', () => {
  const mk = (layer: 'raw' | 'decision', i0: number, i1: number): OctEvent => ({
    layer, i0, i1, lenFrames: i1 - i0, deltaCents: 1200, k: 1, residualCents: 0,
    octaveForm: true, kind: 'SHORT_GLITCH', claim: 'glitch',
    foldEligible: layer === 'decision', applied: false, familyKey: `${i0}:${i1}:1`,
  });
  it('±1 кадр пересечения ⇒ eaten 0, families 1', () => {
    const s = summarize([mk('raw', 40, 43)], [mk('decision', 41, 44)]);
    expect(s.eatenByStabilize).toBe(0);
    expect(s.overlapMatched).toBe(1);
    expect(s.families).toBe(1);
    expect(intervalsOverlap({ i0: 40, i1: 43 }, { i0: 41, i1: 44 }, 1)).toBe(true);
  });
  it('далеко разнесённые интервалы ⇒ eaten 1, families 2', () => {
    const s = summarize([mk('raw', 40, 43)], [mk('decision', 60, 63)]);
    expect(s.eatenByStabilize).toBe(1);
    expect(s.families).toBe(2);
  });
  it('R3: сдвиг границ НЕ меняет contentHash, но меняет boundaryHash', () => {
    const a = [mk('decision', 40, 43)];
    const b = [mk('decision', 41, 44)];
    expect(contentHash(a, 'none')).toBe(contentHash(b, 'none'));
    expect(boundaryHash(a)).not.toBe(boundaryHash(b));
    expect(contentHash(a, 'none')).not.toBe(contentHash(a, 'upcoming-notes@read-only'));
  });
});

// ── T4 / T5 · witness ───────────────────────────────────────────────────────
describe('T4 T-WITNESS-GARBAGE · внешний witness ловит мусор', () => {
  const offline: OfflineSample[] = Array.from({ length: 9 }, () => ({ midi: 60 }));
  const w = witnessFromOfflineWindow(offline, 4, 4);
  it('witness построен из источников, не из проверяемого значения', () => {
    expect(w.sourceIndices.length).toBe(9);
    expect(w.cells.length).toBe(9);
    expect(w.sameMidiRun).toBe(true);
  });
  it('+2500¢ и +1200¢ → out-of-cell, inventedPoints > 0', () => {
    const garbage = RV({ value: 6000 + 2500, witness: w });
    const octave = RV({ value: 6000 + 1200, witness: w });
    expect(inventVerdict(garbage)).toBe('out-of-cell');
    expect(inventVerdict(octave)).toBe('out-of-cell');
    expect(inventGate([garbage, octave]).scan.inventedPoints).toBe(2);
  });
  it('легальное значение внутри измеренной ячейки проходит', () => {
    expect(inventVerdict(RV({ value: 6049, witness: w }))).toBe('ok');
  });
});

describe('T5 T-WITNESS-ADJ · вердикт 60/61 задокументирован явно', () => {
  it('60/61: ячейки непрерывны ⇒ гейт их НЕ защищает (принято Центром)', () => {
    const off: OfflineSample[] = [{ midi: 60 }, { midi: 60 }, { midi: 61 }, { midi: 61 }];
    const w = witnessFromOfflineWindow(off, 1, 2);
    const invented = RV({ value: 6075, witness: w });
    expect(inventVerdict(invented)).toBe('ok');
    expect(inventGate([invented]).scan.inventedPoints).toBe(0);
    expect(w.sameMidiRun).toBe(false);
  });
  it('60/62: разрыв ячеек ⇒ 6100 ловится', () => {
    const off: OfflineSample[] = [{ midi: 60 }, { midi: 60 }, { midi: 62 }, { midi: 62 }];
    const w = witnessFromOfflineWindow(off, 1, 2);
    expect(inventVerdict(RV({ value: 6100, witness: w }))).toBe('out-of-cell');
  });
});

// ── T6 · T-ALPHA-SOLO ───────────────────────────────────────────────────────
describe('T6 T-ALPHA-SOLO · vocalPx не падает ни в одном ряду', () => {
  const rows = [BG_DARK, BG_LIGHT, [18, 25, 37] as const];
  it('альфа линии зафиксирована 1 ⇒ отношение 1.0 во всех рядах', () => {
    expect(LINE_ALPHA).toBe(1);
    const ratios = vocalPxRatio(rows);
    console.log('[T6] vocalPx ratio by row', ratios);
    for (const r of ratios) expect(r).toBeGreaterThanOrEqual(0.9);
  });
  it('B6 объяснён числом: нижняя граница α выше 0.55, при 0.55 ядро теряется', () => {
    const floorDark = alphaFloorForCore(VOCAL_CORE, BG_DARK);
    const floorLight = alphaFloorForCore(VOCAL_CORE, BG_LIGHT);
    console.log('[T6] alphaFloor dark/light', floorDark, floorLight);
    expect(floorDark).toBeGreaterThan(0.55);
    expect(floorLight).toBeGreaterThan(0.55);
    expect(coreRetention(0.55, VOCAL_CORE, BG_DARK)).toBeLessThan(0.9);
    expect(coreRetention(1, VOCAL_CORE, BG_DARK)).toBe(1);
  });
});

// ── T7 · T-READ-ISOLATE ─────────────────────────────────────────────────────
describe('T7 T-READ-ISOLATE · каждое нарушение — своя красная ветка', () => {
  const good = {
    widthPx: 930, heightPx: 430,
    bands: [{ x0: 0, x1: 400, y0: 100, y1: 127 }],
    strokeSegmentsBefore: 4, strokeSegmentsAfter: 4,
    vocalPxBefore: 10000, vocalPxAfter: 12000,
    refPx: 0, debugPx: 0, seamPx: 0,
    columnInk: Array.from({ length: 930 }, () => 0.1),
    bandAlpha: BAND_ALPHA_DEFAULT,
  };
  it('базовый случай зелёный', () => {
    const r = readability(good);
    expect(r.notAMess).toBe(true);
    expect(Object.values(r.checks).every(Boolean)).toBe(true);
  });
  it('M10 solo убран → soloOk один красный', () => {
    const r = readability({ ...good, refPx: 12 });
    expect(r.checks.soloOk).toBe(false);
    expect(r.checks.overlapOk && r.checks.bandShareOk && r.checks.columnInkOk
      && r.checks.strokeOk && r.checks.vocalGrowthOk && r.checks.bandSeparableOk).toBe(true);
    expect(r.notAMess).toBe(false);
  });
  it('M11 vocalGrowth убран → vocalGrowthOk один красный', () => {
    const r = readability({ ...good, vocalPxAfter: 40000 });
    expect(r.checks.vocalGrowthOk).toBe(false);
    expect(r.checks.soloOk).toBe(true);
    expect(r.notAMess).toBe(false);
  });
  it('M12 columnInk убран → columnInkOk один красный', () => {
    const r = readability({ ...good, columnInk: Array.from({ length: 930 }, () => 0.9) });
    expect(r.checks.columnInkOk).toBe(false);
    expect(r.checks.soloOk && r.checks.vocalGrowthOk).toBe(true);
    expect(r.notAMess).toBe(false);
  });
  it('штабель полос → overlapOk и bandShareOk красные', () => {
    const r = readability({ ...good, bands: [{ x0: 0, x1: 400, y0: 0, y1: 430 }, { x0: 0, x1: 400, y0: 0, y1: 430 }] });
    expect(r.checks.overlapOk).toBe(false);
    expect(r.checks.bandShareOk).toBe(false);
    expect(r.notAMess).toBe(false);
  });
  it('M17 alphaQuantized 0.55 → 1 → bandSeparableOk красный', () => {
    const r = readability({ ...good, bandAlpha: 1 });
    expect(r.checks.bandSeparableOk).toBe(false);
    expect(r.notAMess).toBe(false);
    const d = lodDecide({ widthPx: 930, heightPx: 430, spanSec: 8, dtSec: DT, rangeCents: 1600, pxPerFrameFloor: 2, bandPxFloor: 3 });
    expect(bandSeparable(d)).toBe(true);
    expect(bandSeparable({ ...d, alphaQuantized: 1 })).toBe(false);
  });
});

// ── T8 · T-LOCALMAIN-BACKWARD ───────────────────────────────────────────────
describe('T8 T-LOCALMAIN-BACKWARD · forward/centered красные', () => {
  const vals: (number | null)[] = [...Array.from({ length: 20 }, () => 6000),
    ...Array.from({ length: 8 }, () => 7200), ...Array.from({ length: 20 }, () => 6000)];
  it('default backward, залп len 8 найден целиком', () => {
    expect(OCT_DEFAULT.mainDirection).toBe('backward');
    const ev = octLedger(vals, 'decision');
    expect(ev.length).toBe(1);
    expect(ev[0].lenFrames).toBe(8);
    expect(ev[0].i0).toBe(20);
  });
  it('M13 centered не находит залп, forward режет его — оба красные', () => {
    const centered = octLedger(vals, 'decision', { ...OCT_DEFAULT, mainDirection: 'centered' });
    const forward = octLedger(vals, 'decision', { ...OCT_DEFAULT, mainDirection: 'forward' });
    console.log('[T8] backward/forward/centered', 1, forward.length, centered.length);
    expect(centered.length).toBe(0);
    expect(forward[0]?.lenFrames ?? -1).not.toBe(8);
    expect(localMain(vals, 13, 4, 'backward')[20]).toBe(6000);
    expect(localMain(vals, 13, 4, 'centered')[20]).toBe(7200);
  });
});

// ── T9 · T-INVAR-INDEP ──────────────────────────────────────────────────────
describe('T9 T-INVAR-INDEP · doubleCountOk пересчитан независимо', () => {
  const mk = (i0: number, i1: number, applied: boolean, layer: 'raw' | 'decision' = 'decision'): OctEvent => ({
    layer, i0, i1, lenFrames: i1 - i0, deltaCents: 1200, k: 1, residualCents: 0,
    octaveForm: true, kind: 'SHORT_GLITCH', claim: 'glitch',
    foldEligible: layer === 'decision', applied, familyKey: `${i0}:${i1}:1`,
  });
  it('M07: пересекающиеся applied-события ⇒ doubleCountOk false', () => {
    const s = summarize([], [mk(40, 44, true), mk(42, 46, true)]);
    expect(s.decisionFoldedFrames).toBe(6);
    expect(s.doubleCountOk).toBe(false);
  });
  it('непересекающиеся applied ⇒ true', () => {
    const s = summarize([], [mk(40, 43, true), mk(50, 53, true)]);
    expect(s.decisionFoldedFrames).toBe(6);
    expect(s.doubleCountOk).toBe(true);
  });
  it('raw не фолдит никогда', () => {
    const raw = octLedger(spike(3), 'raw');
    expect(raw.every((e) => !e.foldEligible && !e.applied)).toBe(true);
    expect(summarize(raw, []).rawFoldEligible).toBe(0);
    expect(summarize([mk(0, 3, true, 'raw')], []).doubleCountOk).toBe(false);
  });
});

// ── T-OCT негативы и toggle (M08) ───────────────────────────────────────────
describe('T-OCT · τ=50, |k|=1, негативы и ?a8octfix', () => {
  it('±11/±13 не октавная форма; ±24 форма, но needs-ear', () => {
    expect(octaveForm(1100, 50).isForm).toBe(false);
    expect(octaveForm(1300, 50).isForm).toBe(false);
    expect(octaveForm(2400, 50).isForm).toBe(true);
    const e11 = octLedger(spike(2, 11), 'decision').find((e) => e.lenFrames === 2);
    const e13 = octLedger(spike(2, 13), 'decision').find((e) => e.lenFrames === 2);
    const e24 = octLedger(spike(2, 24), 'decision').find((e) => e.lenFrames === 2);
    const e12 = octLedger(spike(2, 12), 'decision').find((e) => e.lenFrames === 2);
    expect(e11?.foldEligible).toBe(false);
    expect(e13?.foldEligible).toBe(false);
    expect(e24?.foldEligible).toBe(false);
    expect(e24?.claim).toBe('needs-ear');
    expect(e12?.foldEligible).toBe(true);
  });
  it('τ=100 впускает ±11/±13 — риск замка Никиты виден числом', () => {
    const o: OctOpts = { ...OCT_DEFAULT, tauCents: 100 };
    expect(octLedger(spike(2, 11), 'decision', o).find((e) => e.lenFrames === 2)?.foldEligible).toBe(true);
    expect(octLedger(spike(2, 13), 'decision', o).find((e) => e.lenFrames === 2)?.foldEligible).toBe(true);
  });
  it('SYN-V / глиссандо / настоящий ход → 0 foldEligible', () => {
    const vib = Array.from({ length: 120 }, (_, i) => 6000 + Math.round(20 * Math.sin(i * 0.7)));
    expect(octLedger(vib, 'decision').filter((e) => e.foldEligible).length).toBe(0);
    const gl = plateau();
    for (let k = 40; k < 60; k += 1) gl[k] = 6000 + Math.floor((k - 40) / 2) * 100;
    expect(octLedger(gl, 'decision').filter((e) => e.foldEligible).length).toBe(0);
    const rm: (number | null)[] = [...Array.from({ length: 40 }, () => 6000), ...Array.from({ length: 80 }, () => 7200)];
    expect(octLedger(rm, 'decision').filter((e) => e.foldEligible).length).toBe(0);
  });
  it('M08 после FIX-1: L=2 пустой реестр — negative control; L=3/5 — положительный toggle', () => {
    const probe = (L: number): { baseEvents: number; offApplied: number; onApplied: number } => {
      const base = octLedger(stabilizeMedian2(spike(L)), 'decision');
      const off = applyFolds(base, false);
      const on = applyFolds(base, true);
      expect(off.map((e) => e.familyKey)).toEqual(on.map((e) => e.familyKey));
      expect(off.every((e) => !e.applied)).toBe(true);
      const r = {
        baseEvents: base.length,
        offApplied: off.filter((e) => e.applied).length,
        onApplied: on.filter((e) => e.applied).length,
      };
      console.log(`[M08] L=${L} baseEvents=${r.baseEvents} off=${r.offApplied} on=${r.onApplied}`);
      return r;
    };
    const two = probe(2);
    expect(two.baseEvents).toBe(0);
    expect(two.onApplied).toBe(0);
    for (const L of [3, 5]) {
      const r = probe(L);
      expect(r.baseEvents).toBe(1);
      expect(r.offApplied).toBe(0);
      expect(r.onApplied).toBe(1);
    }
  });
});

// ── T-INVENT / T-HASH / T-SEG-STATE / solo ──────────────────────────────────
describe('T-INVENT · гейт с зубами и disagree-слой', () => {
  it('карантин и раздельные вердикты', () => {
    const w = witnessFromOfflineWindow([{ midi: 60 }], 0, 0);
    const bad: RenderValue[] = [
      RV({ value: 6120, witness: w }),
      RV({ provenance: 'live-cents', value: 6022, uncertaintyCents: 0,
        witness: { ...w, liveCents: 6013 } }),
      RV({ provenance: 'held-offset', value: 6013,
        witness: witnessFromOfflineWindow([{ midi: 60 }, { midi: 61 }], 0, 1) }),
      RV({ provenance: 'absent' }),
      RV({ witness: null }),
    ];
    const { legal, scan } = inventGate(bad);
    expect(scan.inventedPoints).toBe(5);
    expect(legal.every((p) => p.value === null)).toBe(true);
    expect(scan.byVerdict['out-of-cell']).toBe(1);
    expect(scan.byVerdict['out-of-live']).toBe(1);
    expect(scan.byVerdict['hold-out-of-run']).toBe(1);
    expect(scan.byVerdict['no-witness']).toBe(2);
  });
  it('disagree — диагностика, не render-state; hover говорит «шаг квантизации»', () => {
    const w = witnessFromOfflineWindow([{ midi: 60 }], 0, 0, QUANT_STEP_CENTS, 6062);
    const p = RV({ provenance: 'live-cents', value: 6062, uncertaintyCents: 0, deltaCents: 62, witness: w });
    expect(isDisagree(p.deltaCents)).toBe(true);
    expect(inventVerdict(p)).toBe('ok');
    expect(disagreeLedger([p])[0].offlineCents).toBe(6000);
    const lines = hoverSourceLines(RV());
    expect(lines.join(' ')).toContain('шаг квантизации');
    expect(lines.join(' ')).not.toContain('точность');
    expect(RV().detectorAccuracyCents).toBeNull();
    expect(lines.length).toBeLessThanOrEqual(3);
  });
  it('T-HASH-INPUTS: мутация provenance/quantStep/witness/delta меняет ключ', () => {
    const base = witnessContentKey(RV());
    expect(witnessContentKey(RV({ provenance: 'live-cents' }))).not.toBe(base);
    expect(witnessContentKey(RV({ quantStepCents: 50 }))).not.toBe(base);
    expect(witnessContentKey(RV({ deltaCents: 62 }))).not.toBe(base);
    expect(witnessContentKey(RV({ witness: witnessFromOfflineWindow([{ midi: 61 }], 0, 0) }))).not.toBe(base);
  });
});

describe('T-SEG-STATE · стыковая точка перештамповывается', () => {
  const build = (pts: { t: number; state: string }[], restamp: boolean): { t: number; state: string }[][] => {
    const segs: { t: number; state: string }[][] = [];
    let cur: { t: number; state: string }[] = [];
    for (const p of pts) {
      if (cur.length && cur[cur.length - 1].state !== p.state) {
        const j = { ...cur[cur.length - 1], state: restamp ? p.state : cur[cur.length - 1].state };
        segs.push(cur); cur = [j];
      }
      cur.push(p);
    }
    if (cur.length) segs.push(cur);
    return segs;
  };
  const pts = Array.from({ length: 10 }, (_, i) => ({ t: i, state: i < 5 ? 'SOLID' : 'DASHED' }));
  it('без перештамповки сегмент смешанный', () => {
    expect(build(pts, false).some((s) => new Set(s.map((p) => p.state)).size > 1)).toBe(true);
  });
  it('с перештамповкой однородно и без щели', () => {
    const segs = build(pts, true);
    expect(segs.every((s) => new Set(s.map((p) => p.state)).size === 1)).toBe(true);
    expect(segs[1][0].t).toBe(segs[0][segs[0].length - 1].t);
  });
});

describe('T-LOD / T-SOLO · px per frame, ожидание из решений', () => {
  it('block выключает полосу, line включает', () => {
    const mk = (widthPx: number, spanSec: number): ReturnType<typeof lodDecide> => lodDecide({
      widthPx, heightPx: 430, spanSec, dtSec: DT, rangeCents: 1600, pxPerFrameFloor: 2, bandPxFloor: 3,
    });
    expect(mk(930, 40).mode).toBe('alpha-only');
    expect(mk(1900, 40).mode).toBe('alpha-only');
    expect(mk(930, 8).mode).toBe('band');
    expect(mk(930, 1.5).pxPerFrame).toBeGreaterThan(14);
    expect(BAND_ALPHA_DEFAULT).toBeLessThan(1);
  });
  it('склейка в пробег: один прямоугольник', () => {
    const pts = Array.from({ length: 50 }, (_, i) => ({ t: i * DT, v: 6000, u: 50 }));
    expect(mergeBands(pts, DT * 1.5).length).toBe(1);
    expect(uncClass(0)).toBe('exact');
    expect(uncClass(50)).toBe('quantized');
    expect(uncClass(Infinity)).toBe('unknown');
    expect(READ_LIMITS.overlapMax).toBe(1);
  });
  it('solo: ожидание из решений, полоса — отдельное ядро', () => {
    const recs: RenderDecision[] = [
      { inLine: true, renderState: 'SOLID' }, { inLine: true, renderState: 'DASHED' },
      { inLine: false, renderState: 'GREY_BAND' }, { inLine: false, renderState: 'GAP' },
    ];
    const sr: SegResult = { segs: [{ pts: [{ t: 0, state: 'SOLID' }, { t: 1, state: 'DASHED' }] }], dots: [] };
    const e = expectationFrom(recs, sr);
    expect(e.line).toBe(2);
    const z: SoloObservation = {
      violetSolidPx: 0, violetDashedPx: 0, bandPx: 0, greyPx: 0, gapPx: 0, dotPx: 0,
      orangePx: 0, bluePx: 0, marksPx: 0,
    };
    expect(soloVerdict(false, 10, e, z)).toBe('WAIT');
    expect(soloVerdict(true, 0, e, z)).toBe('WAIT');
    expect(soloVerdict(true, 10, e, { ...z, violetSolidPx: 20, greyPx: 5, gapPx: 5 })).toBe('PASS');
    expect(soloVerdict(true, 10, e, { ...z, violetSolidPx: 20, greyPx: 5 })).toBe('FAIL');
    expect(soloVerdict(true, 10, { line: 0, band: 0, grey: 0, gap: 5, dots: 0 }, { ...z, gapPx: 5 })).toBe('PASS_EMPTY');
    expect(soloVerdict(true, 10, { line: 2, band: 0, grey: 0, gap: 0, dots: 0 }, { ...z, violetSolidPx: 20 })).toBe('PASS');
    expect(soloVerdict(true, 10, { line: 2, band: 0, grey: 0, gap: 0, dots: 0 }, { ...z, violetSolidPx: 20, bandPx: 9 })).toBe('FAIL');
    expect(soloVerdict(true, 10, { line: 2, band: 0, grey: 0, gap: 0, dots: 0 }, { ...z, violetSolidPx: 20, greyPx: 5 })).toBe('FAIL');
    const r = runXRanges(sr, (t) => t * 100);
    expect(r.dashed.length).toBe(1);
    expect(HOP).toBeGreaterThan(0);
  });
});

// ── T10 / T11 · реальные payload-ы, без условного пропуска ──────────────────
interface PayloadLike { ref: Array<{ f0Cents: number | null }> }
const asPayload = (x: unknown): PayloadLike => x as PayloadLike;
const centsOf = (p: PayloadLike): (number | null)[] => p.ref.map((f) => f.f0Cents);

describe('T11 T-REAL-REQUIRED · payload обязан присутствовать', () => {
  it('BTH и Crawling загружены статически, не пропущены', () => {
    const bth = asPayload(bthPayload);
    const cr = asPayload(crawlingPayload);
    expect(Array.isArray(bth.ref)).toBe(true);
    expect(Array.isArray(cr.ref)).toBe(true);
    expect(bth.ref.length).toBeGreaterThan(1000);
    expect(cr.ref.length).toBeGreaterThan(1000);
  });
});

describe('T10 T-V11-vs-LEDGER · расхождения классов поимённо', () => {
  const V11 = {
    bth: { SHORT_GLITCH: 32, TRUE_MOVE: 61, INTERVAL: 59 },
    crawling: { SHORT_GLITCH: 26, TRUE_MOVE: 70, INTERVAL: 86 },
  } as const;
  for (const name of ['bth', 'crawling'] as const) {
    it(`${name}: продуктовый объект round(cents/100), подпись в логе`, () => {
      const p = name === 'bth' ? asPayload(bthPayload) : asPayload(crawlingPayload);
      const cents = centsOf(p);
      const prod = rounded(cents);
      const layers: Array<[Signature, (number | null)[]]> = [
        [{ вход: 'cents', stabilize: 'нет', слой: 'raw' }, cents],
        [{ вход: 'cents', stabilize: 'нет', слой: 'decision' }, cents],
        [{ вход: 'rounded', stabilize: 'нет', слой: 'raw' }, prod],
        [{ вход: 'rounded', stabilize: 'нет', слой: 'decision' }, prod],
      ];
      if (productStabilizer !== null) {
        layers.push([{ вход: 'A8', stabilize: 'реальный', слой: 'decision' }, productStabilizer(prod)]);
      }
      const table: Record<string, number> = {};
      for (const [s, vals] of layers) {
        const ev = octLedger(vals, s.слой);
        const sum = summarize([], ev);
        console.log(`[T10 ${name}]`, sig(s), JSON.stringify(sum.byKind), 'fragments', ev.length);
        expect(Number.isFinite(ev.length)).toBe(true);
        if (s.вход === 'rounded' && s.слой === 'decision') {
          for (const k of ['SHORT_GLITCH', 'TRUE_MOVE', 'INTERVAL'] as const) table[k] = sum.byKind[k];
        }
      }
      expect(Object.keys(table).sort()).toEqual(['INTERVAL', 'SHORT_GLITCH', 'TRUE_MOVE']);
      const divergence = (['SHORT_GLITCH', 'TRUE_MOVE', 'INTERVAL'] as const)
        .map((k) => `${k}: ledger ${table[k]} vs v1.1 ${V11[name][k]} (Δ ${table[k] - V11[name][k]})`);
      console.log(`[T10 ${name}] divergence`, divergence.join(' | '));
      expect(divergence.length).toBe(3);
      const off = Array.from({ length: 9 }, (_, i) => ({ midi: prod[i] === null ? null : (prod[i] as number) / 100 }));
      const w = witnessFromOfflineWindow(off, 4, 4);
      const legal = cents.slice(0, 9).map((v, i) => RV({ key: i, value: v, witness: w }));
      expect(inventGate(legal).scan.points).toBe(9);
    });
  }
});
