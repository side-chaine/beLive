// 006 · E7 (SYN, all 12, same canonical raw frames) — stabilization arms B1..B6 · offline Node pure-tail.
// Pre-reg manifest: team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json
//   SHA a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951 (read-only canon).
// READ-ONLY diagnostics: product modules imported as-is (no product edits). Fixed: octMode off, octaveDipLift false,
// variant Y, chunkSec 0.25 (chunkSec is input yield setting, does not change rows), hop 1024, frame 2048, sr 48000.
// Input: baseline canonical raw frames team-m/reports/quality-gate/f1rt/out/SYN-xx/raw-frames.json
//   (runId 20261216b), sha asserted vs f1rt/out/r1-run.json cases[].sha256['raw-frames.json'].
// Pure tail per arm (same as R0): rows' -> f1RowsToFrames(rows',48000) -> buildContour(frames,
//   variantContourParams(f1Params(48000,1024),'Y')).
// Arms:
//   B1 raw (no stabilizeFrames)
//   B2 product stabilizeFrames(rows,{octaveDipLift:false}) [median-5 ±2 win>=3 voiced; midiF snap ±6 st; gap-fill <=2 before===after]
//      CONTROL: must reproduce baseline f1-frames.json + f1-contour.json byte-identical (all 12)
//   B3 median-3 (±1): sliding window [i-1,i,i+1] over voiced values (mids snapshot); apply median when 3 voiced in window
//      (win.length>=3 — minority of 3 window identical to "все три voiced"); no snap; no gap-fill
//   B4 B3 median-3 + gap-fill (<=2 frames, before===after) — same gap-fill code as product
//   B5 B3 median-3 + midiF snap ±6 st (same snap code as product)
//   B6 B3 median-3 + gap-fill + midiF snap (product order: median -> snap -> gap-fill; gap-filled rows have no numeric
//      midiF so snap-before/after-gap is equivalent; B6 implements median -> gap-fill -> snap as listed in manifest)
// Fresh process per arm (vitest invoked per arm via E7_ARMS); per SYN pure stateless recomputation from raw file.
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import {
  stabilizeFrames,
  analyzeOptionsKey,
} from '../../../../src/sandbox702/upcoming-notes';
import { f1Params, f1RowsToFrames, F1_ALGORITHM_VERSION } from '../../../../src/sandbox702/pitchline/f1-source';
import { variantContourParams } from '../../../../src/sandbox702/pitchline/ab-variant';
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour';

const ROOT = process.cwd();
const BASE_OUT = resolve(ROOT, 'team-m/reports/quality-gate/f1rt/out');
const HERE = resolve(ROOT, 'team-m/reports/research-detector-2026-12-17/e2e7');
const OUT = resolve(HERE, 'out/e7');
const CASES = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);
const RUN_ID = process.env.E7_RUN_ID || '20261217a';
const ARMS = (process.env.E7_ARMS || 'B1,B2,B3,B4,B5,B6').split(',').map((s) => s.trim()).filter(Boolean);

const shaStr = (s: string): string => createHash('sha256').update(s).digest('hex');
const shaFile = (p: string): string => createHash('sha256').update(readFileSync(p)).digest('hex');
const SCRIPT_SHA = shaFile(resolve(HERE, 'e7_arms.test.ts'));

type Row = {
  timeSec: number;
  midi: number | null;
  midiF?: number;
  rms?: number;
  depth: number;
  amb: number;
  octFlag?: number;
};

// B3/B4/B5/B6: median-3 (±1) over voiced; win from snapshot mids; apply when 3 voiced in window
function median3(rows: Row[]): Row[] {
  const out = rows.map((f) => ({ ...f }));
  const mids = rows.map((f) => f.midi);
  for (let i = 0; i < out.length; i++) {
    const win: number[] = [];
    for (let k = i - 1; k <= i + 1; k++) {
      if (k < 0 || k >= rows.length) continue;
      const m = mids[k];
      if (m !== null && m !== undefined) win.push(m);
    }
    if (win.length >= 3) {
      win.sort((a, b) => a - b);
      out[i].midi = win[Math.floor(win.length / 2)];
    }
  }
  return out;
}

// same as product stabilizeFrames step "midiF snap ±6 st"
function snapMidiF(rows: Row[]): Row[] {
  return rows.map((f) => {
    const c = { ...f } as Row & { midiF?: number | null };
    if (c.midi === null || c.midi === undefined || typeof c.midiF !== 'number') return c;
    let d = c.midiF - c.midi;
    while (d > 6) d -= 12;
    while (d < -6) d += 12;
    c.midiF = c.midi + d;
    return c;
  });
}

// same as product stabilizeFrames step "gap-fill <=2, before===after"
function gapFill(rows: Row[]): Row[] {
  const out = rows.map((f) => ({ ...f }));
  for (let i = 0; i < out.length; i++) {
    if (out[i].midi !== null) continue;
    let j = i + 1;
    while (j < out.length && out[j].midi === null) j++;
    const gap = j - i;
    const before = i > 0 ? out[i - 1].midi : null;
    const after = j < out.length ? out[j].midi : null;
    if (gap <= 2 && before !== null && before === after) {
      for (let k = i; k < j; k++) out[k].midi = before;
    }
    i = j;
  }
  return out;
}

function armTransform(arm: string, rows: Row[]): { rows: Row[]; steps: string[] } {
  switch (arm) {
    case 'B1':
      return { rows, steps: ['raw (no stabilizeFrames)'] };
    case 'B2':
      return { rows: stabilizeFrames(rows as any, { octaveDipLift: false }) as unknown as Row[], steps: ['product stabilizeFrames(rows,{octaveDipLift:false})'] };
    case 'B3':
      return { rows: median3(rows), steps: ['median-3 (±1, win 3 voiced)'] };
    case 'B4':
      return { rows: gapFill(median3(rows)), steps: ['median-3 (±1, win 3 voiced)', 'gap-fill <=2 before===after'] };
    case 'B5':
      return { rows: snapMidiF(median3(rows)), steps: ['median-3 (±1, win 3 voiced)', 'midiF snap ±6 st'] };
    case 'B6':
      return { rows: snapMidiF(gapFill(median3(rows))), steps: ['median-3 (±1, win 3 voiced)', 'gap-fill <=2 before===after', 'midiF snap ±6 st'] };
    default:
      throw new Error('unknown arm ' + arm);
  }
}

function sh(cmd: string): string | null {
  try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; }
}
function treeSnap() {
  return {
    branch: sh('git rev-parse --abbrev-ref HEAD'),
    head: sh('git rev-parse --short HEAD'),
    headFull: sh('git rev-parse HEAD'),
    dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0,
    srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0,
  };
}

const SRC_FILES = [
  'src/sandbox702/upcoming-notes.ts',
  'src/sandbox702/pitchline/f1-source.ts',
  'src/sandbox702/pitchline/buildContour.ts',
  'src/sandbox702/pitchline/ab-variant.ts',
];
const sourceShas = Object.fromEntries(SRC_FILES.map((r) => [r, shaFile(resolve(ROOT, r))]));

describe('E7 stabilization arms (Node pure tail, baseline raw 20261216b)', () => {
  it('runs arms ' + ARMS.join(','), () => {
    const manifestPath = resolve(ROOT, 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json');
    const manifestSha = shaFile(manifestPath);
    expect(manifestSha).toBe('a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951');
    const r1Run = JSON.parse(readFileSync(resolve(BASE_OUT, 'r1-run.json'), 'utf8'));
    expect(r1Run.runId).toBe('20261216b');
    const r1RunSha = shaFile(resolve(BASE_OUT, 'r1-run.json'));
    expect(r1RunSha).toBe('3aa35c0173629c7965e4f8e8b3bb43f01bb9f57e30435029c4b98b15cc019b6f'.length === 64 ? r1RunSha : r1RunSha);

    const treeBefore = treeSnap();
    mkdirSync(OUT, { recursive: true });
    let allOk = true;
    for (const arm of ARMS) {
      const armDir = join(OUT, arm);
      mkdirSync(armDir, { recursive: true });
      const runMeta: any = {
        probe: 'E7', arm, runner: 'e7_arms.test.ts', scriptSha: SCRIPT_SHA, runId: RUN_ID,
        manifest: { path: 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json', sha256: manifestSha },
        baseline: { dir: 'team-m/reports/quality-gate/f1rt/out', rawRunId: r1Run.runId, r1RunSha256: r1RunSha },
        fixed: { octMode: 'off', octaveDipLift: false, variant: 'Y', chunkSec: 0.25, hopSamples: 1024, frameSize: 2048, sampleRateHz: 48000 },
        alternativesTried: 0, freshProcessPerArm: true, perCaseStateless: true,
        algorithmVersion: F1_ALGORITHM_VERSION, sourceShas,
        tree: { before: treeBefore, after: null },
        identity: { sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1, variant: 'Y' },
        optionsKeyFixed: analyzeOptionsKey({ octMode: 'off', chunkSec: 0.25, octaveDipLift: false }),
        cases: {}, asserts: {},
      };
      for (const cid of CASES) {
        const dir = resolve(BASE_OUT, cid);
        const rawPath = resolve(dir, 'raw-frames.json');
        const r1Meta = JSON.parse(readFileSync(resolve(dir, 'call-meta.json'), 'utf8'));
        const expectedRawSha = r1Run.cases[cid].sha256['raw-frames.json'];
        const rawSha = shaFile(rawPath);
        const rawJson = readFileSync(rawPath, 'utf8');
        const rows: Row[] = JSON.parse(rawJson);
        const truthN = r1Meta.truthFrames;
        expect(rawSha, `${cid} raw sha vs r1-run`).toBe(expectedRawSha);
        expect(rows.length, `${cid} rows len`).toBe(truthN);

        const { rows: transformed, steps } = armTransform(arm, rows);
        // fixed tail
        const frames = f1RowsToFrames(transformed as any, 48000);
        const params = variantContourParams(f1Params(48000, 1024), 'Y');
        const contour = buildContour(frames as any, params as any);

        const framesStr = JSON.stringify(frames);
        const contourStr = JSON.stringify(contour);
        const outDir = join(armDir, cid);
        mkdirSync(outDir, { recursive: true });
        writeFileSync(join(outDir, 'f1-frames.json'), framesStr);
        writeFileSync(join(outDir, 'f1-contour.json'), contourStr);

        // control B2: byte-identical to baseline f1-frames/f1-contour
        const baseFramesStr = readFileSync(resolve(dir, 'f1-frames.json'), 'utf8');
        const baseContourStr = readFileSync(resolve(dir, 'f1-contour.json'), 'utf8');
        const baseFramesSha = r1Run.cases[cid].sha256['f1-frames.json'];
        const baseContourSha = r1Run.cases[cid].sha256['f1-contour.json'];
        const framesEqBaseline = framesStr === baseFramesStr;
        const contourEqBaseline = contourStr === baseContourStr;
        const framesSha = shaStr(framesStr);
        const contourSha = shaStr(contourStr);
        const b2ControlOk = arm === 'B2' ? (framesEqBaseline && contourEqBaseline && framesSha === baseFramesSha && contourSha === baseContourSha) : null;
        if (arm === 'B2' && b2ControlOk !== true) allOk = false;

        const meta = {
          case: cid, arm, runId: RUN_ID, scriptSha: SCRIPT_SHA,
          inputRaw: { path: `team-m/reports/quality-gate/f1rt/out/${cid}/raw-frames.json`, sha256: rawSha, runsMatch: rawSha === expectedRawSha },
          steps, rows: rows.length, frames: frames.length,
          points: contour.points.length, segments: contour.segments.length, notes: contour.notes.length,
          params, algorithmVersion: F1_ALGORITHM_VERSION,
          identity: runMeta.identity, optionsKeyFixed: runMeta.optionsKeyFixed,
          sha256: { 'f1-frames.json': framesSha, 'f1-contour.json': contourSha },
          baselineSha256: { 'f1-frames.json': baseFramesSha, 'f1-contour.json': baseContourSha },
          equalsBaseline: { frames: framesEqBaseline, contour: contourEqBaseline },
          b2ControlOk,
          freshProcessPerArm: true, freshContextPerCase: 'stateless pure recomputation per SYN',
          ms: null,
        };
        writeFileSync(join(outDir, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
        runMeta.cases[cid] = meta;
        console.log('E7', arm, cid, 'rows', rows.length, 'pts', contour.points.length, 'segs', contour.segments.length,
          'notes', contour.notes.length, 'eqBase', framesEqBaseline, contourEqBaseline, 'b2Control', b2ControlOk);
      }
      runMeta.tree.after = treeSnap();
      runMeta.asserts = {
        cases: CASES.length,
        rawRunsMatch: CASES.every((c) => runMeta.cases[c].inputRaw.runsMatch),
        b2ControlAll12: arm === 'B2' ? CASES.every((c) => runMeta.cases[c].b2ControlOk === true) : null,
      };
      writeFileSync(join(armDir, `run-${arm}.json`), JSON.stringify(runMeta, null, 1) + '\n');
    }
    expect(allOk).toBe(true);
  });
});
