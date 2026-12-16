import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { stabilizeFrames } from '../../../../src/sandbox702/upcoming-notes';
import { f1Params, f1RowsToFrames } from '../../../../src/sandbox702/pitchline/f1-source';
import { variantContourParams } from '../../../../src/sandbox702/pitchline/ab-variant';
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour';

// 006 · F1 runtime known-truth validation · R0 (Node, pure tail control) — v2
// (identity читается из out/SYN-xx/call-meta.json — не хардкодится; rawShaR1 == rawShaR0 пишется и ассертится)
// Input: R1 raw frames (out/SYN-xx/raw-frames.json) — тот же файл/SHA, что записал R1-прогон.
// pure tail: stabilizeFrames(rows,{octaveDipLift:false}) -> f1RowsToFrames(rows, identity.sampleRateHz) ->
//            buildContour(frames, variantContourParams(f1Params(identity.sampleRateHz, identity.hopSamples), meta.variant))
// Compare with R1 (f1-frames.json / f1-contour.json): framesEqual && contourEqual 12/12.

const ROOT = process.cwd();
const OUT = resolve(ROOT, 'team-m/reports/quality-gate/f1rt/out');
const SCRIPT = resolve(ROOT, 'team-m/reports/quality-gate/f1rt/r1_capture.mjs');
const CASES = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);

function shaStr(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}
function shaFile(p: string): string {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

describe('F1RT R0 (Node pure tail) vs R1 (Chrome ensureF1Source) — v2', () => {
  it('reads identity from call-meta, recomputes R0 from R1 raw frames, asserts rawShaR1==rawShaR0, compares to R1', () => {
    const r1Run = JSON.parse(readFileSync(resolve(OUT, 'r1-run.json'), 'utf8'));
    const report: any = {
      probe: 'F1RT-R0',
      version: 2,
      author: '006',
      date: '2026-12-16',
      r1RunSha256: shaFile(resolve(OUT, 'r1-run.json')),
      r1ScriptSha256: r1Run.scriptSha,
      r1RunId: r1Run.runId,
      note: 'identity read from out/SYN-xx/call-meta.json (not hardcoded); rawShaR1 taken from r1-run.json + call-meta; rawShaR0 = sha of raw-frames.json read by R0',
      cases: {},
    };
    expect(r1Run.scriptSha).toBe(shaFile(SCRIPT));
    let allOk = true;
    for (const cid of CASES) {
      const dir = resolve(OUT, cid);
      const metaPath = resolve(dir, 'call-meta.json');
      const rawPath = resolve(dir, 'raw-frames.json');
      const r1FramesPath = resolve(dir, 'f1-frames.json');
      const r1ContourPath = resolve(dir, 'f1-contour.json');
      for (const p of [metaPath, rawPath, r1FramesPath, r1ContourPath]) {
        expect(existsSync(p), `missing ${p}`).toBe(true);
      }
      const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      const identity = meta.identity || {};

      // --- identity asserts: read from call-meta, then verified against contract expectations
      expect(identity.sampleRateHz, `${cid} sampleRateHz`).toBe(48000);
      expect(identity.hopSamples, `${cid} hopSamples`).toBe(1024);
      expect(identity.frameSize, `${cid} frameSize`).toBe(2048);
      expect(identity.generation, `${cid} identity.generation`).toBe(1);
      expect(meta.generation, `${cid} meta.generation`).toBe(1);
      expect(meta.variant, `${cid} variant`).toBe('Y');
      expect(meta.keysEqual, `${cid} keysEqual`).toBe(true);
      expect(meta.trackId, `${cid} trackId`).toBe(`f1rt-${cid}-${r1Run.runId}`);

      // --- raw sha from R1 artifacts (r1-run.json + call-meta) vs R0 file
      const rawShaR1 = r1Run.cases[cid].sha256['raw-frames.json'];
      expect(meta.sha256['raw-frames.json'], `${cid} call-meta vs r1-run raw sha`).toBe(rawShaR1);
      const rawShaR0 = shaFile(rawPath);
      const rawShaEqual = rawShaR1 === rawShaR0;
      expect(rawShaEqual, `${cid} rawShaR1==rawShaR0`).toBe(true);

      const rows: any[] = JSON.parse(readFileSync(rawPath, 'utf8'));

      // --- pure tail using identity values read from call-meta
      const st = stabilizeFrames(rows as any, { octaveDipLift: false }) as any[];
      const frames = f1RowsToFrames(st as any, identity.sampleRateHz);
      const params = variantContourParams(f1Params(identity.sampleRateHz, identity.hopSamples), meta.variant);
      const contour = buildContour(frames as any, params as any);

      const r0FramesStr = JSON.stringify(frames);
      const r0ContourStr = JSON.stringify(contour);
      writeFileSync(resolve(dir, 'r0-frames.json'), r0FramesStr);
      writeFileSync(resolve(dir, 'r0-contour.json'), r0ContourStr);

      const r1FramesStr = readFileSync(r1FramesPath, 'utf8');
      const r1ContourStr = readFileSync(r1ContourPath, 'utf8');

      const framesEqual = JSON.stringify(JSON.parse(r1FramesStr)) === r0FramesStr;
      const contourEqual = JSON.stringify(JSON.parse(r1ContourStr)) === r0ContourStr;
      const r0FramesSha = shaStr(r0FramesStr);
      const r0ContourSha = shaStr(r0ContourStr);
      const framesShaEqual = r0FramesSha === meta.sha256['f1-frames.json'];
      const contourShaEqual = r0ContourSha === meta.sha256['f1-contour.json'];

      const c1 = JSON.parse(r1ContourStr);
      const c0 = JSON.parse(r0ContourStr);
      const lensEqual = c1.points.length === c0.points.length
        && c1.segments.length === c0.segments.length
        && c1.notes.length === c0.notes.length;

      const ok = rawShaEqual && framesEqual && contourEqual && lensEqual && framesShaEqual && contourShaEqual;
      if (!ok) allOk = false;
      const rec = {
        case: cid,
        identity: {
          sampleRateHz: identity.sampleRateHz, hopSamples: identity.hopSamples, frameSize: identity.frameSize,
          generation: identity.generation, variant: meta.variant, keysEqual: meta.keysEqual,
          optionsKey: identity.optionsKey, trackId: meta.trackId,
        },
        rawShaR1,
        rawShaR0,
        rawShaEqual,
        rows: rows.length,
        frames: frames.length,
        points: contour.points.length,
        segments: contour.segments.length,
        notes: contour.notes.length,
        framesEqual,
        contourEqual,
        lensEqual,
        r1FramesSha: meta.sha256['f1-frames.json'],
        r0FramesSha,
        framesShaEqual,
        r1ContourSha: meta.sha256['f1-contour.json'],
        r0ContourSha,
        contourShaEqual,
        r0Sha: { 'r0-frames.json': shaFile(resolve(dir, 'r0-frames.json')), 'r0-contour.json': shaFile(resolve(dir, 'r0-contour.json')) },
      };
      report.cases[cid] = rec;
      if (!ok) console.log('DIFF', JSON.stringify(rec));
      else console.log(cid, 'R0==R1 frames', frames.length, 'points', contour.points.length, 'segs', contour.segments.length, 'notes', contour.notes.length, 'rawSha', rawShaR0.slice(0, 16), 'id', identity.sampleRateHz, identity.hopSamples, identity.frameSize, meta.variant);
    }
    report.allEqual = allOk;
    const c1 = report.cases['SYN-01'].identity;
    report.paramsExample = variantContourParams(f1Params(c1.sampleRateHz, c1.hopSamples), c1.variant);
    writeFileSync(resolve(OUT, 'r0-compare.json'), JSON.stringify(report, null, 1) + '\n');
    expect(allOk).toBe(true);
  });
});
