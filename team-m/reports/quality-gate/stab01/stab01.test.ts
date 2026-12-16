import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import {
  stabilizeFrames,
} from '../../../../src/sandbox702/upcoming-notes';
import {
  buildF1Source,
  f1Params,
  f1RowsToFrames,
} from '../../../../src/sandbox702/pitchline/f1-source';
import { variantContourParams } from '../../../../src/sandbox702/pitchline/ab-variant';
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour';

const ROOT = process.cwd();
const GOLDEN = resolve(ROOT, 'team-m/reports/phase3a-golden-2026-12-15');
const OUT_DIR = resolve(ROOT, 'team-m/reports/quality-gate/stab01');

function sha256File(p: string): string {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

function readNdjson(p: string): any[] {
  return readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
}

function median(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function p95NearestRank(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  const rank = Math.ceil(0.95 * n);
  return sorted[Math.max(0, Math.min(n - 1, rank - 1))];
}

function r4(x: number): number {
  return Math.round(x * 10000) / 10000;
}

function r3(x: number): number {
  return Math.round(x * 1000) / 1000;
}

describe('STAB-01 (offline ↔ F1 boundary)', () => {
  it('measures F1 tail vs layer-L on golden #1 raw/R.json', () => {
    // ---------- inputs ----------
    const inputSpec: Record<string, string> = {
      'raw/R.json': '9fcb9f569bc845ce',
      'layer-R.ndjson': '74dbf93827502f8b',
      'layer-L.ndjson': 'dd5e37e933a38024',
      'layer-L-stats.det.json': '9a5759654b916420',
      'raw/meta.json': '4f73d7cdd4e456d8',
      'golden-04-offline-v2.json': '0417a74fb6922811',
    };
    const inputSha: Record<string, { sha256: string; prefix16: string; expected16: string; ok: boolean }> = {};
    for (const [rel, expected] of Object.entries(inputSpec)) {
      const sha = sha256File(resolve(GOLDEN, rel));
      inputSha[rel] = { sha256: sha, prefix16: sha.slice(0, 16), expected16: expected, ok: sha.startsWith(expected) };
    }

    const R: any[] = JSON.parse(readFileSync(resolve(GOLDEN, 'raw/R.json'), 'utf8'));
    const LR: any[] = readNdjson(resolve(GOLDEN, 'layer-R.ndjson'));
    const L: any[] = readNdjson(resolve(GOLDEN, 'layer-L.ndjson'));
    const meta: any = JSON.parse(readFileSync(resolve(GOLDEN, 'raw/meta.json'), 'utf8'));
    const statsDet: any = JSON.parse(readFileSync(resolve(GOLDEN, 'layer-L-stats.det.json'), 'utf8'));

    const rawIdentity = (() => {
      let t = 0, m = 0, mf = 0;
      const n = Math.min(R.length, LR.length);
      for (let i = 0; i < n; i++) {
        if (R[i].timeSec !== LR[i].timeSec) t++;
        if (R[i].midi !== LR[i].midi) m++;
        if ((R[i].midiF ?? null) !== (LR[i].midiF ?? null)) mf++;
      }
      return { nRaw: R.length, nLayerR: LR.length, nLayerL: L.length, timeSecMismatch: t, midiMismatch: m, midiFMismatch: mf, identityOk: R.length === LR.length && t + m + mf === 0 };
    })();

    // ---------- (a) F1 tail ----------
    const rawBefore = JSON.stringify(R);
    const st: any[] = stabilizeFrames(R, { octaveDipLift: false });
    const rawUnmutated = JSON.stringify(R) === rawBefore;

    const identity = {
      trackId: 'golden-1', url: 'golden://raw-R', optionsKey: 'stab01',
      sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1,
    };
    const params = variantContourParams(f1Params(48000, 1024), 'Y');
    const src = buildF1Source(st, identity, params);
    const frames: any[] = src.frames as any[];
    const contour: any = src.contour;
    const framesDirect = f1RowsToFrames(st, 48000);
    const contourDirect = buildContour(framesDirect, params);

    const N = R.length;
    const timeControl = (() => {
      let maxAbs = 0;
      let violations = 0;
      for (let i = 0; i < N; i++) {
        const f1ms = frames[i].tContent / 48; // 48000 / 1000
        const d = Math.abs(f1ms - L[i].tContent);
        if (d > maxAbs) maxAbs = d;
        if (d > 0.5) violations++;
      }
      return { maxAbsMs: r4(maxAbs), toleranceMs: 0.5, violations };
    })();

    const rawMF = (i: number): number | null => (typeof R[i].midiF === 'number' ? R[i].midiF : null);
    const stMF = (i: number): number | null => (typeof st[i].midiF === 'number' ? st[i].midiF : null);
    function lVoicedAt(i: number): boolean {
      return L[i].voiced === true && L[i].f0Cents !== null;
    }
    function f1CentsAt(i: number): number | null {
      const c = frames[i].f0Cents;
      return c === null ? null : c;
    }

    type Cls = 'gap_fill' | 'median_smooth' | 'midiF_snap' | 'voiced_mismatch' | 'quantization_only' | 'other' | 'unchanged';
    const CLS_ORDER: Cls[] = ['gap_fill', 'median_smooth', 'midiF_snap', 'voiced_mismatch', 'quantization_only', 'other', 'unchanged'];

    function classify(i: number): { cls: Cls; exact: boolean; quant: boolean; delta: number | null; f1V: boolean; lV: boolean; snapDelta: number | null } {
      const r = R[i], s = st[i], l = L[i];
      const f1V = s.midi !== null;
      const lV = lVoicedAt(i);
      const f1c = f1CentsAt(i);
      const exact = f1V && lV && f1c !== null && f1c === l.f0Cents;
      const quant = f1V && lV && f1c !== null && Math.round(f1c / 100) * 100 === l.f0Cents;
      const delta = f1V && lV && f1c !== null ? f1c - l.f0Cents : null;
      let sd: number | null = null;
      if (rawMF(i) !== null && stMF(i) !== null) sd = (stMF(i) as number) - (rawMF(i) as number);
      let cls: Cls;
      if (r.midi === null && s.midi !== null) cls = 'gap_fill';
      else if (s.midi !== r.midi) cls = 'median_smooth';
      else if (sd !== null && Math.abs(sd) > 1e-9) {
        const k = Math.abs(sd) / 12;
        cls = Math.abs(k - Math.round(k)) < 1e-6 && Math.round(k) >= 1 ? 'midiF_snap' : 'other';
      } else if (f1V !== lV) cls = 'voiced_mismatch';
      else if (quant && !exact) cls = 'quantization_only';
      else if (!f1V && !lV) cls = 'unchanged';
      else if (exact) cls = 'unchanged';
      else cls = 'other';
      return { cls, exact, quant, delta, f1V, lV, snapDelta: sd };
    }

    const classes = new Array<Cls>(N);
    const per = new Array<{ exact: boolean; quant: boolean; delta: number | null; f1V: boolean; lV: boolean }>(N);
    for (let i = 0; i < N; i++) {
      const c = classify(i);
      classes[i] = c.cls;
      per[i] = { exact: c.exact, quant: c.quant, delta: c.delta, f1V: c.f1V, lV: c.lV };
    }

    function regionMetrics(indices: number[], withExamples: boolean) {
      const counts: Record<string, number> = {};
      for (const c of CLS_ORDER) counts[c] = 0;
      const firstT: Record<string, number[]> = {};
      const examples: Record<string, any[]> = {};
      for (const c of CLS_ORDER) { firstT[c] = []; examples[c] = []; }
      let f1Voiced = 0, lVoiced = 0, bothVoiced = 0, f1Only = 0, lOnly = 0, bothUnvoiced = 0;
      let equalExact = 0, equalQuant = 0;
      const absDeltas: number[] = [];
      let octaveLike = 0, octaveUp = 0, octaveDown = 0;
      for (const i of indices) {
        const c = classes[i];
        counts[c]++;
        if (firstT[c].length < 5) firstT[c].push(r3(R[i].timeSec));
        if (withExamples && examples[c].length < 5) {
          examples[c].push({
            i, tSec: r3(R[i].timeSec),
            rawMidi: R[i].midi, stMidi: st[i].midi,
            rawMidiF: rawMF(i) === null ? null : r4(rawMF(i) as number),
            stMidiF: stMF(i) === null ? null : r4(stMF(i) as number),
            f1Cents: f1CentsAt(i) === null ? null : r4(f1CentsAt(i) as number),
            lF0Cents: L[i].f0Cents === null ? null : r4(L[i].f0Cents),
            lVoiced: lVoicedAt(i),
          });
        }
        const p = per[i];
        if (p.f1V) f1Voiced++;
        if (p.lV) lVoiced++;
        if (p.f1V && p.lV) bothVoiced++;
        else if (p.f1V) f1Only++;
        else if (p.lV) lOnly++;
        else bothUnvoiced++;
        if (p.exact) equalExact++;
        if (p.quant) equalQuant++;
        if (p.delta !== null) {
          const a = Math.abs(p.delta);
          absDeltas.push(a);
          if (a >= 950 && a <= 1450) { octaveLike++; if (p.delta > 0) octaveUp++; else octaveDown++; }
        }
      }
      absDeltas.sort((a, b) => a - b);
      return {
        n: indices.length,
        frameRange: indices.length ? [indices[0], indices[indices.length - 1]] : null,
        voiced: {
          f1Voiced, lVoiced,
          bothVoiced, f1OnlyVoiced: f1Only, lOnlyVoiced: lOnly, bothUnvoiced,
          agreementPct: indices.length ? r4(((bothVoiced + bothUnvoiced) / indices.length) * 100) : null,
        },
        cents: {
          pairs: absDeltas.length,
          equalExact, equalQuant,
          absDeltaMedian: absDeltas.length ? r4(median(absDeltas)) : null,
          absDeltaP95NearestRank: absDeltas.length ? r4(p95NearestRank(absDeltas)) : null,
          octaveLike950_1450c: octaveLike, octaveLikeUp: octaveUp, octaveLikeDown: octaveDown,
        },
        classes: CLS_ORDER.map((c) => ({ cls: c, count: counts[c], first5T: firstT[c], ...(withExamples ? { examples: examples[c] } : {}) })),
      };
    }

    const allIdx = Array.from({ length: N }, (_, i) => i);
    const excerptIdx: number[] = [];
    for (let i = 9797; i <= 11061; i++) excerptIdx.push(i);

    // (a) contour summary
    const contourSummary = (() => {
      const pts = contour.points as any[];
      const segs = contour.segments as any[];
      const notes = contour.notes as any[];
      const voicedPoints = pts.filter((p) => p.voiced === true).length;
      let centsNonNull = 0;
      for (const p of pts) if (p.cents !== null) centsNonNull++;
      let segGapsOver = 0;
      // longest unvoiced gap between voiced points (informative)
      let maxUnvoicedRun = 0, cur = 0;
      for (const p of pts) { if (p.voiced) { if (cur > maxUnvoicedRun) maxUnvoicedRun = cur; cur = 0; } else cur++; }
      if (cur > maxUnvoicedRun) maxUnvoicedRun = cur;
      segGapsOver = maxUnvoicedRun;
      return {
        points: pts.length,
        pointsVoiced: voicedPoints,
        pointsCentsNonNull: centsNonNull,
        segments: segs.length,
        notes: notes.length,
        notesMinTargetMidi: notes.length ? Math.min(...notes.map((n) => n.targetMidi)) : null,
        notesMaxTargetMidi: notes.length ? Math.max(...notes.map((n) => n.targetMidi)) : null,
        maxUnvoicedRunFrames: segGapsOver,
        layerLStatsDet: statsDet,
        directCallSameAsSource: JSON.stringify(contourDirect.points.length) === JSON.stringify(pts.length) && contourDirect.segments.length === segs.length && contourDirect.notes.length === notes.length,
        voicedCriterion: 'point.voiced = cents !== null && conf >= lineConfFloor(0.5); conf = clamp(1 − depth, .05, 1) from f1RowsToFrames',
        compare: {
          f1ContourPoints: pts.length,
          f1ContourVoicedPoints: voicedPoints,
          f1ContourSegments: segs.length,
          f1ContourGapsMinus1: segs.length - 1,
          f1ContourNotes: notes.length,
          layerLPoints: statsDet.points,
          layerLVoicedOut: statsDet.voicedOut,
          layerLGaps: statsDet.gaps,
          layerLJumpsAfter: statsDet.jumpsAfter,
          note: 'L — med7nc detector stats (jumpCents 600, gapMs 200), НЕ F1-contour (jumpCents 300, gapBreakMs 32, minNoteMs 128); числа зафиксированы как измерено, различия ожидаемы',
        },
      };
    })();

    // raw changed stats (help interpret)
    let rawVoiced = 0;
    for (const r of R) if (r.midi !== null) rawVoiced++;
    let stVoiced = 0;
    for (const s of st) if (s.midi !== null) stVoiced++;
    const rawMidiChanged = (() => { let n = 0; for (let i = 0; i < N; i++) if (st[i].midi !== R[i].midi) n++; return n; })();
    const rawMidiFChanged = (() => { let n = 0; for (let i = 0; i < N; i++) if (stMF(i) !== rawMF(i)) n++; return n; })();
    const snapDeltas: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const a = rawMF(i), b = stMF(i);
      if (a !== null && b !== null && a !== b) {
        const d = r4(b - a);
        snapDeltas[String(d)] = (snapDeltas[String(d)] || 0) + 1;
      }
    }

    // ---------- (b) regions ----------
    const REG = [
      { id: 'REG-01', start: 372.67, end: 373.10, truth: 59 },
      { id: 'REG-02', start: 148.16, end: 148.44, truth: 59 },
      { id: 'REG-03', start: 302.93, end: 303.17, truth: 61 },
      { id: 'REG-04', start: 117.08, end: 117.38, truth: 61 },
      { id: 'REG-05', start: 212.20, end: 212.37, truth: 63 },
      { id: 'REG-06', start: 230.30, end: 230.40, truth: 59 },
    ];
    const GUARD = 0.25;
    function indicesInWindow(lo: number, hi: number): number[] {
      const out: number[] = [];
      for (let i = 0; i < N; i++) {
        const t = R[i].timeSec;
        if (t >= lo - 1e-9 && t <= hi + 1e-9) out.push(i);
      }
      return out;
    }

    const excerpt = regionMetrics(excerptIdx, false);
    const regRegions = REG.map((w) => {
      const idx = indicesInWindow(w.start - GUARD, w.end + GUARD);
      const base = regionMetrics(idx, false);
      return {
        id: w.id,
        timeRange: [w.start, w.end],
        guardSec: GUARD,
        window: [r3(w.start - GUARD), r3(w.end + GUARD)],
        ...base,
      };
    });

    // ---------- (c) idempotency ----------
    const st2: any[] = stabilizeFrames(st, { octaveDipLift: false });
    let idempMidiChanged = 0, idempMidiFChanged = 0;
    const idempMidiSamples: any[] = [];
    for (let i = 0; i < N; i++) {
      const dm = st2[i].midi !== st[i].midi;
      const df = (typeof st2[i].midiF === 'number' ? st2[i].midiF : null) !== (typeof st[i].midiF === 'number' ? st[i].midiF : null);
      if (dm) { idempMidiChanged++; if (idempMidiSamples.length < 5) idempMidiSamples.push({ i, tSec: r3(R[i].timeSec), before: st[i].midi, after: st2[i].midi }); }
      if (df) idempMidiFChanged++;
    }
    const idempotency = {
      pass1: { vsRaw: { midiChanged: rawMidiChanged, midiFChanged: rawMidiFChanged } },
      pass2: { vsPass1: { midiChanged: idempMidiChanged, midiFChanged: idempMidiFChanged }, samples: idempMidiSamples },
      layerLAction: 'N/A — L is not F1Row (f0Cents instead of midi/midiF)',
    };

    // ---------- (d) OWNER windows ----------
    const ownerWindows = REG.map((w) => {
      const lo = w.start - GUARD, hi = w.end + GUARD;
      const idx = indicesInWindow(lo, hi);
      const coreIdx = indicesInWindow(w.start, w.end);
      const evalSource = (vals: (number | null)[], isL: boolean) => {
        let voiced = 0, errTotal = 0, errUp = 0, errDown = 0;
        let viaRoundOnly = 0, viaEOnly = 0;
        const errValues: Record<string, number> = {};
        const errPositions: number[] = [];
        for (let k = 0; k < idx.length; k++) {
          const v = vals[k];
          if (v === null) continue;
          voiced++;
          const e = v - w.truth;
          const absE = Math.abs(e);
          const roundMidi = Math.round(v);
          const condRound = Math.abs(roundMidi - w.truth) >= 9.5;
          const condE = absE >= 9.5;
          if (condRound || condE) {
            errTotal++;
            errPositions.push(k);
            if (e > 0) errUp++; else if (e < 0) errDown++;
            if (condRound && !condE) viaRoundOnly++;
            if (condE && !condRound) viaEOnly++;
            const key = isL ? r3(v).toFixed(2) : String(v);
            errValues[key] = (errValues[key] || 0) + 1;
          }
        }
        return { voiced, errTotal, errUp, errDown, errRatePctOfVoiced: voiced ? r4((errTotal / voiced) * 100) : null, errValues, errPositions, viaRoundOnly, viaEOnly };
      };
      const rawVals = idx.map((i) => (R[i].midi === null ? null : R[i].midi));
      const stVals = idx.map((i) => (st[i].midi === null ? null : st[i].midi));
      const lVals = idx.map((i) => (L[i].voiced === true && L[i].f0Cents !== null ? L[i].f0Cents / 100 : null));
      const rawEval = evalSource(rawVals, false);
      const stEval = evalSource(stVals, false);
      const lEval = evalSource(lVals, true);
      const isErr = (v: number | null) => (v === null ? false : Math.abs(v - w.truth) >= 9.5 || Math.abs(Math.round(v) - w.truth) >= 9.5);
      let rawErrFrames = 0, stErrFrames = 0, fixedBySt = 0, newBySt = 0, keptBySt = 0;
      for (let k = 0; k < idx.length; k++) {
        const re = isErr(rawVals[k]);
        const se = isErr(stVals[k]);
        if (re) rawErrFrames++;
        if (se) stErrFrames++;
        if (re && !se) fixedBySt++;
        if (!re && se) newBySt++;
        if (re && se) keptBySt++;
      }
      // core (без guard) as info
      const core = {
        n: coreIdx.length,
        raw: evalSource(coreIdx.map((i) => (R[i].midi === null ? null : R[i].midi)), false),
        st: evalSource(coreIdx.map((i) => (st[i].midi === null ? null : st[i].midi)), false),
        l: evalSource(coreIdx.map((i) => (L[i].voiced === true && L[i].f0Cents !== null ? L[i].f0Cents / 100 : null)), true),
      };
      return {
        id: w.id,
        truthMidi: w.truth,
        rangeSec: [w.start, w.end],
        guardSec: GUARD,
        windowSec: [r3(lo), r3(hi)],
        nFrames: idx.length,
        frameIndexRange: idx.length ? [idx[0], idx[idx.length - 1]] : null,
        raw: rawEval,
        stabilized: stEval,
        layerL: lEval,
        rawVsStabilized: { rawErrFrames, stErrFrames, fixedBySt, keptBySt, newBySt },
        coreNoGuard: core,
      };
    });

    // midiF snap detail (priority note: st.midiF != raw.midiF)
    const midiFChangedDetail = (() => {
      let total = 0, coMedian = 0, coGap = 0, standalone = 0;
      const deltaHist: Record<string, number> = {};
      for (let i = 0; i < N; i++) {
        const a = rawMF(i), b = stMF(i);
        if (a === null && b === null) continue;
        if (a === b) continue;
        total++;
        const d = a !== null && b !== null ? r4(b - a) : NaN;
        deltaHist[String(d)] = (deltaHist[String(d)] || 0) + 1;
        if (st[i].midi !== R[i].midi) {
          if (R[i].midi === null && st[i].midi !== null) coGap++; else coMedian++;
        } else standalone++;
      }
      return { total, coMedianSmooth: coMedian, coGapFill: coGap, standaloneMidiUnchanged: standalone, deltaHist, note: 'class midiF_snap by priority = standaloneMidiUnchanged with |Δ|≈12k; raw |midiF−midi|>6 count = 0 so standalone=0' };
    })();

    // breakdown of 'other' class by |Δ| buckets (informative)
    const otherBuckets = (() => {
      const buckets: Record<string, number> = { lt50c: 0, from50to950c: 0, octaveLike950to1450c: 0, gt1450c: 0, noPair: 0 };
      const dir: Record<string, number> = { up: 0, down: 0 };
      for (let i = 0; i < N; i++) {
        if (classes[i] !== 'other') continue;
        const p = per[i];
        if (p.delta === null) { buckets.noPair++; continue; }
        const a = Math.abs(p.delta);
        if (a < 50) buckets.lt50c++;
        else if (a < 950) buckets.from50to950c++;
        else if (a <= 1450) buckets.octaveLike950to1450c++;
        else buckets.gt1450c++;
        if (p.delta > 0) dir.up++; else if (p.delta < 0) dir.down++;
      }
      return { ...buckets, direction: dir };
    })();

    const definitions = {
      timeControlMs: 'F1.tContent = round(timeSec*48000); F1 t in ms = tContent/48; compare |t − L.tContent| ≤ 0.5 ms; max measured + violations',
      voiced: 'F1 voiced = st.midi !== null (f1RowsToFrames voiced = midi !== null); L voiced = L.voiced && L.f0Cents !== null (11315 из 11355 L.voiced)',
      delta: 'Δ = F1 cents − L.f0Cents по обоим voiced; |Δ| median (среднее при чётном n) и p95 (nearest-rank ceil(0.95n)-1); octave-like |Δ|∈[950,1450]¢ = 9.5…14.5 st',
      equal_exact: 'F1 cents === L.f0Cents (строго)',
      equal_quant: 'Math.round(F1 cents/100)*100 === L.f0Cents',
      classes_priority: [
        'gap_fill: raw.midi === null && st.midi !== null',
        'median_smooth: st.midi !== raw.midi (после gap_fill)',
        'midiF_snap: st.midiF − raw.midiF ≠ 0 и кратно 12 (|Δ|≈12k); raw |midiF−midi|>6 нет ⇒ standalone=0',
        'voiced_mismatch: (F1 voiced) !== (L voiced)',
        'quantization_only: equal_quant && !equal_exact',
        'unchanged: нет изменений vs raw и (оба unvoiced || equal_exact)',
        'other: оба voiced, не exact и не quant — любой остальной random/сглаживающий остаток',
      ],
      excerpt: 'i0=9797, nLocal=1265 → i=9797..11061 включительно (1265 кадров)',
      regWindows: 'окно = [start−0.25, end+0.25] с (guard ±0.25 с вокруг границ окна по QG F1 v0.2.2 §5.2; границы из §5.1 REG-таблицы), отбор кадров по raw timeSec вкл.; coreNoGuard в (d) — без guard (отдельно, инфо)',
      ownerError: '|round(v) − truth| ≥ 9.5 st ИЛИ |v − truth| ≥ 9.5; v=midi (raw/st), v=f0Cents/100 (L); направление sign(v − truth)',
    };

    const result = {
      probe: 'STAB-01',
      author: '006',
      date: '2026-12-16',
      mode: 'offline Node (vitest, environment node, no DOM) — read-only runtime/production code untouched',
      treeId: {
        head: process.env.STAB01_HEAD ?? null,
        dirty: process.env.STAB01_DIRTY ? Number(process.env.STAB01_DIRTY) : null,
        srcPorcelain: process.env.STAB01_SRC_PORCELAIN ? Number(process.env.STAB01_SRC_PORCELAIN) : null,
        inputs: inputSha,
      },
      inputCounts: rawIdentity,
      meta: {
        sampleRateHz: meta.pcm?.sampleRate ?? null,
        hopSamplesDerivedFromTimeSecStep: Math.round((R[1].timeSec - R[0].timeSec) * 48000),
        hopSamples: 1024,
        frameSize: 2048,
        opts: meta.opts ?? null,
        excerpt: meta.excerpt ?? null,
        statsDetFromMeta: meta.statsDet ?? null,
      },
      params,
      identity,
      rawUnmutated,
      rawVoiced,
      stVoiced,
      rawMidiChanged,
      rawMidiFChanged,
      snapDeltas,
      midiFChangedDetail,
      timeControl,
      contour: contourSummary,
      scenarioA: { ...regionMetrics(allIdx, true), otherBreakdown: otherBuckets },
      definitions,
      excerpt: { i0: 9797, iEnd: 11061, nLocal: 1265, ...excerpt },
      regWindows: regRegions,
      scenarioC: idempotency,
      scenarioD: ownerWindows,
      guardDefinition: '±0.25 s вокруг границ окна REG (lo = start − 0.25, hi = end + 0.25) per QG F1 v0.2.2 §5.2; core без guard приведён отдельно (coreNoGuard)',
    };

    writeFileSync(resolve(OUT_DIR, 'stab01-result.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');

    // sanity assertions (base numbers from protocol)
    expect(R.length).toBe(18583);
    expect(L.length).toBe(18583);
    expect(frames.length).toBe(18583);
    expect(contour.points.length).toBe(18583);
    expect(rawIdentity.identityOk).toBe(true);
    expect(timeControl.violations).toBe(0);
    expect(rawUnmutated).toBe(true);
    // basic protocol numbers
    expect(statsDet.framesIn).toBe(18583);
    expect(statsDet.voicedOut).toBe(11315);
    expect(statsDet.points).toBe(11355);
    expect(per.filter((p) => p.lV).length).toBe(11315);
    for (const s of Object.values(inputSha)) expect(s.ok).toBe(true);
  });
});
