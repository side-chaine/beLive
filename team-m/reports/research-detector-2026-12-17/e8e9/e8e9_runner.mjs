// 006 · E9 runner (Playwright, product raw path) — pre-reg E8-E9-PREREG-2026-12-17 (b4997781…/0ed1e247…).
// Two arms: harm1_baseline (preferHarmonicOctave:true) and harm0 (preferHarmonicOctave:false), 15 signed slices.
// Fresh chromium process + fresh context per (window, arm) = 30; caches cleared before call; URL flags empty.
// Read-only slices e3e5/out/slices/ADJ-xx/slice.wav (SHA slice-meta checked); no new slices/audio extraction.
// Outputs under e8e9/out/e9/ADJ-xx/ + out/run-e9-20261217b.json.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const E3E5 = path.resolve(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const OUT = path.resolve(HERE, 'out');
const BASE = 'http://localhost:3000';
const SEL = ['ADJ-11','ADJ-26','ADJ-27','ADJ-28','ADJ-29','ADJ-33','ADJ-38','ADJ-55','ADJ-59','ADJ-71','ADJ-75','ADJ-76','ADJ-80','ADJ-92','ADJ-93'];
const ARMS = [
  { id: 'harm1_baseline', preferHarmonicOctave: true, optionsKeyExpected: '48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0' },
  { id: 'harm0', preferHarmonicOctave: false, optionsKeyExpected: '48000|2048|1024|off|harm0|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0' },
];
const F1_ALGORITHM_VERSION_EXPECTED = 'f1-v2-2026-12-11-ab';
const RUN_ID = process.env.E8E9_RUN_ID || '20261217b';
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
function sh(cmd) { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; } }
function treeSnap() {
  return { branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'), headFull: sh('git rev-parse HEAD'),
    dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0, srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0 };
}
const treeBefore = treeSnap();
fs.mkdirSync(path.join(OUT, 'e9'), { recursive: true });
const runMeta = {
  probe: 'E9', runId: RUN_ID, runner: 'e8e9_runner.mjs', scriptSha: SCRIPT_SHA,
  prereg: { md: 'team-m/reports/research-detector-2026-12-17/e8e9/E8-E9-PREREG-2026-12-17.md', mdSha256: 'b4997781381d9882762d721c08b0bc5052875d5303560d20b33367f3eb8cc3aa', jsonSha256: '0ed1e2474f5ee897165a579148714301b640863b1547ab1f3dc5bc63bc450855' },
  ownerGo: { file: 'e8e9/OWNER-GO-2026-12-17.md', sha256: shaFile(path.resolve(HERE, 'OWNER-GO-2026-12-17.md')) },
  fixed: { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, tolerance: 'default 0.10', minRms: 'default 0.012', maxDepth: 'default 0.8', frameSize: 2048, hopSize: 1024, sampleRateHz: 48000, variant: 'Y', full_prog: 'absent' },
  freshBrowserPerWindowArm: true, freshContextPerWindowArm: true,
  tree: { before: treeBefore, after: null }, slices: {}, cases: {}, baselineParity: { frames: 0, mismatches: 0, details: [] }, assertFailures: [], errors: [],
};
const evalPage = async ({ wavB64, preferHarmonicOctave }) => {
  const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
  const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
  const av = await import('/beLive/src/sandbox702/pitchline/ab-variant.ts');
  const bc = await import('/beLive/src/sandbox702/pitchline/buildContour.ts');
  const dd = await import('/beLive/src/sandbox702/pitchline/dev-diagnostics.ts');
  const cleared = { clearVocalsFramesCache: typeof up.clearVocalsFramesCache === 'function', clearDecodedCache: typeof up.clearDecodedCache === 'function', clearF1Source: typeof f1.clearF1Source === 'function' };
  try { f1.clearF1Source?.(); } catch (e) {}
  up.clearVocalsFramesCache(); up.clearDecodedCache();
  const bytes = Uint8Array.from(atob(wavB64), (c) => c.charCodeAt(0));
  const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
  const opts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, preferHarmonicOctave };
  const rowsRaw = await up.analyzeVocalsFrames(blobUrl, opts);
  const rows = rowsRaw.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
  const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
  const f1frames = f1.f1RowsToFrames(rows, 48000);
  const contour = bc.buildContour(f1frames, av.variantContourParams(f1.f1Params(48000, 1024), 'Y'));
  const contourPts = contour.points.map((p) => ({ tSec: p.tSec, cents: p.cents, conf: p.conf, voiced: p.voiced }));
  const stabRaw = up.stabilizeFrames(rows, { octaveDipLift: false });
  const stab = stabRaw.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
  return {
    rowsJson: JSON.stringify(rows), contourJson: JSON.stringify(contourPts), stabJson: JSON.stringify(stab),
    optsRequested: opts, optionsKeyRaw: up.analyzeOptionsKey(opts), algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null,
    variant, devDiagnostics: dd.DEV_DIAGNOSTICS, cleared, locationSearch: location.search, href: location.href, ua: navigator.userAgent,
    rowsLen: rows.length, contourMeta: { points: contour.points.length, segments: contour.segments.length, notes: contour.notes.length },
  };
};
for (const aid of SEL) {
  const sm = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/slices', aid, 'slice-meta.json'), 'utf8'));
  const wavBuf = fs.readFileSync(path.join(E3E5, 'out/slices', aid, 'slice.wav'));
  const wavSha = sha(wavBuf);
  if (wavSha !== sm.slice_sha256['slice.wav']) throw new Error(aid + ' slice.wav SHA mismatch');
  runMeta.slices[aid] = { wavSha256: wavSha, f32Sha256: sm.slice_sha256['slice.f32'], start: sm.slice_start_s, dur: sm.slice_dur_s };
  const outD = path.join(OUT, 'e9', aid); fs.mkdirSync(outD, { recursive: true });
  const baselineSigned = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/e3', aid, 'raw-rows.json'), 'utf8'));
  runMeta.cases[aid] = {};
  for (const arm of ARMS) {
    let res = null, pageErrors = [], attempts = 0;
    for (let a = 1; a <= 3 && !res; a++) {
      attempts = a;
      let browser = null;
      try {
        browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
        const ctx = await browser.newContext(); const page = await ctx.newPage();
        page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
        await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(400);
        res = await page.evaluate(evalPage, { wavB64: wavBuf.toString('base64'), preferHarmonicOctave: arm.preferHarmonicOctave });
        await ctx.close().catch(() => {});
      } catch (e) {
        console.error('retry', aid, arm.id, a, String(e).slice(0, 160));
        res = null; await new Promise((r) => setTimeout(r, 800));
      } finally { await browser?.close().catch(() => {}); }
    }
    if (!res) { runMeta.errors.push({ aid, arm: arm.id, error: '3 attempts failed' }); continue; }
    const rows = JSON.parse(res.rowsJson); const contour = JSON.parse(res.contourJson); const stab = JSON.parse(res.stabJson);
    fs.writeFileSync(path.join(outD, `${arm.id}-rows.json`), res.rowsJson);
    fs.writeFileSync(path.join(outD, `${arm.id}-contour.json`), res.contourJson);
    fs.writeFileSync(path.join(outD, `${arm.id}-stab.json`), res.stabJson);
    const checks = {
      rowsLen467: rows.length === 467,
      optionsKeyExpected: res.optionsKeyRaw === arm.optionsKeyExpected,
      algorithmVersionExpected: res.algorithmVersion === F1_ALGORITHM_VERSION_EXPECTED,
      variantY: res.variant === 'Y',
      urlSearchEmpty: res.locationSearch === '',
      clearedAll: res.cleared.clearVocalsFramesCache && res.cleared.clearDecodedCache && res.cleared.clearF1Source,
      freshProcess: attempts >= 1,
    };
    // baseline parity harm1 vs signed e3e5 raw-rows.json all fields exact
    let parityInfo = null;
    if (arm.id === 'harm1_baseline') {
      const fields = ['timeSec', 'midi', 'midiF', 'rms', 'depth', 'amb', 'octFlag'];
      let mm = 0; const examples = [];
      for (let i = 0; i < Math.max(rows.length, baselineSigned.length); i++) {
        const arow = rows[i], brow = baselineSigned[i];
        if (!arow || !brow) { mm++; if (examples.length < 3) examples.push({ i, a: !!arow, b: !!brow }); continue; }
        for (const f of fields) {
          const av = arow[f] === undefined ? null : arow[f]; const bv = brow[f] === undefined ? null : brow[f];
          if (av !== bv) { mm++; if (examples.length < 5) examples.push({ i, f, av, bv }); }
        }
      }
      parityInfo = { frames: rows.length, fields, mismatches: mm, examples };
      runMeta.baselineParity.frames += rows.length;
      runMeta.baselineParity.mismatches += mm;
      if (mm > 0) runMeta.baselineParity.details.push({ aid, ...parityInfo });
      if (rows.length !== 467 || mm > 0) checks.baselineParityOk = false; else checks.baselineParityOk = true;
      if (mm > 0 || rows.length !== 467) { runMeta.assertFailures.push(`${aid}/${arm.id}: baseline parity mismatch ${mm}`); }
    }
    for (const [k, ok] of Object.entries(checks)) if (!ok) runMeta.assertFailures.push(`${aid}/${arm.id}: ${k}`);
    const callMeta = {
      case: aid, arm: arm.id, layer: 'E9', runner: 'e8e9_runner.mjs', runId: RUN_ID, scriptSha: SCRIPT_SHA, attempts,
      preregMdSha: runMeta.prereg.mdSha256, preregJsonSha: runMeta.prereg.jsonSha256,
      optsRequested: res.optsRequested, optionsKey: res.optionsKeyRaw, optionsKeyExpected: arm.optionsKeyExpected,
      algorithmVersion: res.algorithmVersion, variant: res.variant, devDiagnostics: res.devDiagnostics,
      urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null }, ua: res.ua,
      freshBrowserProcess: true, freshContext: true, cachesCleared: res.cleared, slice: { path: `e3e5/out/slices/${aid}/slice.wav`, wavSha256: wavSha, start: sm.slice_start_s, dur: sm.slice_dur_s },
      rowsLen: rows.length, contourMeta: res.contourMeta, baselineParity: parityInfo,
      asserts: checks, pageErrors,
      sha256: { [`${arm.id}-rows.json`]: shaFile(path.join(outD, `${arm.id}-rows.json`)), [`${arm.id}-contour.json`]: shaFile(path.join(outD, `${arm.id}-contour.json`)), [`${arm.id}-stab.json`]: shaFile(path.join(outD, `${arm.id}-stab.json`)) },
    };
    fs.writeFileSync(path.join(outD, `call-meta-${arm.id}.json`), JSON.stringify(callMeta, null, 1) + '\n');
    runMeta.cases[aid][arm.id] = { rowsLen: rows.length, optionsKey: res.optionsKeyRaw, algorithmVersion: res.algorithmVersion, variant: res.variant, attempts, pageErrors: pageErrors.length, baselineParity: parityInfo, callMetaSha256: shaFile(path.join(outD, `call-meta-${arm.id}.json`)) };
    console.log(aid, arm.id, 'rows', rows.length, 'opt', res.optionsKeyRaw.split('|')[4], 'alg', res.algorithmVersion, 'var', res.variant, 'att', attempts, 'err', pageErrors.length, 'parity', parityInfo ? `${parityInfo.frames}/${parityInfo.mismatches}` : '-', 'ok', Object.values(checks).every(Boolean));
  }
}
runMeta.tree.after = treeSnap();
runMeta.asserts = { cases: Object.keys(runMeta.cases).length, errors: runMeta.errors.length, baselineParityFrames: runMeta.baselineParity.frames, baselineParityMismatches: runMeta.baselineParity.mismatches, allPassed: runMeta.assertFailures.length === 0 };
fs.writeFileSync(path.join(OUT, `run-e9-${RUN_ID}.json`), JSON.stringify(runMeta, null, 1) + '\n');
console.log('DONE E9 runner; scriptSha', SCRIPT_SHA, 'cases', Object.keys(runMeta.cases).length, 'errors', runMeta.errors.length, 'assertFails', runMeta.assertFailures.length, 'parityFrames', runMeta.baselineParity.frames, 'parityMM', runMeta.baselineParity.mismatches);
if (runMeta.assertFailures.length || runMeta.errors.length) process.exitCode = 3;
