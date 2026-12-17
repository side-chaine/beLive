// 006 · E3/E5 runner (READ-ONLY diagnostics) per E3-E5-PREREG-2026-12-17 (58e9f5c5…).
// Fresh browser process per window; fresh context; slice.wav → blob URL; raw path analyzeVocalsFrames
// + direct detectFrameMidi(octDebug:true) on the same PCM frames + diagnostic probes (preferHarmonicOctave:false,
// tolerance:0) + stabilizeFrames + buildContour variant Y. No product edits; no URL flags.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const SLICES = path.join(HERE, 'out/slices');
const OUTE3 = path.join(HERE, 'out/e3');
const BASE = 'http://localhost:3000';
const SEL = ['ADJ-11', 'ADJ-26', 'ADJ-27', 'ADJ-28', 'ADJ-29', 'ADJ-33', 'ADJ-38', 'ADJ-55', 'ADJ-59', 'ADJ-71',
  'ADJ-75', 'ADJ-76', 'ADJ-80', 'ADJ-92', 'ADJ-93'];
const RUN_ID = process.env.E3E5_RUN_ID || '20261217a';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
function sh(cmd) {
  try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; }
}
function treeSnap() {
  return {
    branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'),
    headFull: sh('git rev-parse HEAD'), dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0,
    srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0,
  };
}
const treeBefore = treeSnap();
fs.mkdirSync(OUTE3, { recursive: true });
const runMeta = {
  probe: 'E3/E5', runner: 'e3_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
  prereg: { md: 'team-m/reports/research-detector-2026-12-17/e3e5/E3-E5-PREREG-2026-12-17.md', mdSha256: shaFile(path.join(HERE, 'E3-E5-PREREG-2026-12-17.md')), jsonSha256: shaFile(path.join(HERE, 'E3-E5-PREREG-2026-12-17.json')) },
  optionsRequested: { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, octDebug: true },
  fixed: { sampleRateHz: 48000, frameSize: 2048, hopSize: 1024, octMode: 'off', octaveDipLift: false, variant: 'Y', preferHarmonicOctave: 'default true', tolerance: 'default 0.10', octaveEvidence: 'default off', subharmonicLift: 'default off' },
  freshBrowserPerWindow: true, freshContextPerWindow: true,
  tree: { before: treeBefore, after: null }, cases: {}, errors: [],
};
const assertFails = [];

for (const aid of SEL) {
  const d = path.join(SLICES, aid);
  const meta = JSON.parse(fs.readFileSync(path.join(d, 'slice-meta.json'), 'utf8'));
  const wavB64 = fs.readFileSync(path.join(d, 'slice.wav')).toString('base64');
  let browser = null;
  try {
    browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const pageErrors = []; const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
    await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(700);
    const res = await page.evaluate(async ({ wavB64, aid }) => {
      const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
      const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
      const av = await import('/beLive/src/sandbox702/pitchline/ab-variant.ts');
      const bc = await import('/beLive/src/sandbox702/pitchline/buildContour.ts');
      const dd = await import('/beLive/src/sandbox702/pitchline/dev-diagnostics.ts');
      try { f1.clearF1Source?.(); } catch (e) {}
      up.clearVocalsFramesCache(); up.clearDecodedCache();
      const bytes = Uint8Array.from(atob(wavB64), (c) => c.charCodeAt(0));
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
      const reqOpts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false };
      const rows = await up.analyzeVocalsFrames(blobUrl, reqOpts);
      // PCM decode for direct detectFrameMidi on the same samples
      const ab = bytes.buffer.slice(0);
      const octx = new OfflineAudioContext(1, 1, 48000);
      const audio = await octx.decodeAudioData(ab);
      const pcm = audio.getChannelData(0);
      const sr = audio.sampleRate;
      const baseOpts = { octMode: 'off', octaveDipLift: false };
      const direct = [];
      for (let off = 0; off + 2048 <= pcm.length; off += 1024) {
        const frame = pcm.subarray(off, off + 2048);
        const r = up.detectFrameMidi(frame, 48000, { ...baseOpts, octDebug: true });
        const rh = up.detectFrameMidi(frame, 48000, { ...baseOpts, preferHarmonicOctave: false, octDebug: true });
        const rt = up.detectFrameMidi(frame, 48000, { ...baseOpts, tolerance: 0, octDebug: true });
        direct.push({
          timeSec: (off + 1024) / 48000,
          midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb,
          octFlag: r.octFlag ?? null, tauPick: r.tauPick ?? null,
          probeHarm: { midi: rh.midi, midiF: rh.midiF ?? null, tauPick: rh.tauPick ?? null, depth: rh.depth },
          probeTol0: { midi: rt.midi, midiF: rt.midiF ?? null, tauPick: rt.tauPick ?? null, depth: rt.depth },
        });
      }
      // parity analyzeVocalsFrames rows vs direct detectFrameMidi frames
      const parity = { rowsLen: rows.length, directLen: direct.length, mismatch: 0, maxAbsDiff: { midiF: 0, rms: 0, depth: 0 }, timeMaxDiff: 0, examples: [] };
      if (rows.length !== direct.length) parity.mismatch++;
      const n = Math.min(rows.length, direct.length);
      for (let i = 0; i < n; i++) {
        const a = rows[i], b = direct[i];
        const dt = Math.abs((a.timeSec ?? 0) - (b.timeSec ?? 0));
        if (dt > parity.timeMaxDiff) parity.timeMaxDiff = dt;
        let bad = false;
        if (a.midi !== b.midi) bad = true;
        if ((a.midiF ?? null) !== (b.midiF ?? null)) { bad = true; parity.maxAbsDiff.midiF = Math.max(parity.maxAbsDiff.midiF, Math.abs((a.midiF ?? 0) - (b.midiF ?? 0))); }
        if ((a.rms ?? null) !== (b.rms ?? null)) { bad = true; parity.maxAbsDiff.rms = Math.max(parity.maxAbsDiff.rms, Math.abs((a.rms ?? 0) - (b.rms ?? 0))); }
        if (a.depth !== b.depth) { bad = true; parity.maxAbsDiff.depth = Math.max(parity.maxAbsDiff.depth, Math.abs((a.depth ?? 0) - (b.depth ?? 0))); }
        if ((a.amb ?? null) !== (b.amb ?? null)) bad = true;
        if ((a.octFlag ?? 0) !== (b.octFlag ?? 0)) bad = true;
        if (dt > 1e-12) bad = true;
        if (bad) { parity.mismatch++; if (parity.examples.length < 5) parity.examples.push({ i, a: { t: a.timeSec, midi: a.midi, midiF: a.midiF, rms: a.rms, depth: a.depth, amb: a.amb, octFlag: a.octFlag }, b: { t: b.timeSec, midi: b.midi, midiF: b.midiF, rms: b.rms, depth: b.depth, amb: b.amb, octFlag: b.octFlag } }); }
      }
      const rawRows = rows.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
      const stab = up.stabilizeFrames(rawRows, { octaveDipLift: false });
      const stabRows = stab.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
      const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
      const frames = f1.f1RowsToFrames(rawRows, 48000);
      const params = av.variantContourParams(f1.f1Params(48000, 1024), 'Y');
      const contour = bc.buildContour(frames, params);
      return {
        rows: rawRows, direct, parity, stabRows, contour: { points: contour.points, segments: contour.segments, notes: contour.notes },
        identity: { optionsKeyRaw: up.analyzeOptionsKey(reqOpts), optionsKeyDbg: up.analyzeOptionsKey({ ...reqOpts, octDebug: true }), optionsKeyEffective: up.analyzeOptionsKey({ octMode: 'off', ...reqOpts, octaveDipLift: false }) },
        algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, variant, devDiagnostics: dd.DEV_DIAGNOSTICS,
        pcm: { length: pcm.length, sampleRate: sr },
        locationSearch: location.search, href: location.href, ua: navigator.userAgent, optsRequested: reqOpts,
        octFlagValues: Array.from(new Set(rawRows.map((r) => r.octFlag))),
        octDebugPresent: direct.filter((r) => r.tauPick !== null).length,
      };
    }, { wavB64, aid });
    await ctx.close().catch(() => {});
    const outD = path.join(OUTE3, aid);
    fs.mkdirSync(outD, { recursive: true });
    fs.writeFileSync(path.join(outD, 'raw-rows.json'), JSON.stringify(res.rows));
    fs.writeFileSync(path.join(outD, 'direct-frames.json'), JSON.stringify(res.direct));
    fs.writeFileSync(path.join(outD, 'stab-rows.json'), JSON.stringify(res.stabRows));
    fs.writeFileSync(path.join(outD, 'contour.json'), JSON.stringify(res.contour));
    // frames.ndjson: merged per frame (direct + raw row + probe + stab + contour point)
    const lines = [];
    for (let i = 0; i < res.direct.length; i++) {
      const dr = res.direct[i], rw = res.rows[i] || null, st = res.stabRows[i] || null, pt = res.contour.points[i] || null;
      lines.push(JSON.stringify({ i, timeSec: dr.timeSec, tAbs: Number((meta.slice_start_s + dr.timeSec).toFixed(6)),
        midi: dr.midi, midiF: dr.midiF, rms: dr.rms, depth: dr.depth, amb: dr.amb, octFlag: dr.octFlag, tauPick: dr.tauPick,
        probeHarm: dr.probeHarm, probeTol0: dr.probeTol0,
        rawRow: rw ? { midi: rw.midi, midiF: rw.midiF, rms: rw.rms, depth: rw.depth, amb: rw.amb, octFlag: rw.octFlag } : null,
        stab: st ? { midi: st.midi, midiF: st.midiF, depth: st.depth, amb: st.amb } : null,
        contour: pt ? { tSec: pt.tSec, cents: pt.cents, conf: pt.conf, voiced: pt.voiced } : null }));
    }
    fs.writeFileSync(path.join(outD, 'frames.ndjson'), lines.join('\n') + '\n');
    const cmeta = {
      case: aid, layer: 'E3/E5', runner: 'e3_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
      slice: { start_s: meta.slice_start_s, dur_s: meta.slice_dur_s, wavSha256: meta.slice_sha256['slice.wav'], f32Sha256: meta.slice_sha256['slice.f32'], mp3Sha256: meta.mp3_sha256, mp3ShaOk: meta.mp3_sha_ok },
      optsRequested: res.optsRequested, identity: res.identity, urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
      algorithmVersion: res.algorithmVersion, variant: res.variant, devDiagnostics: res.devDiagnostics,
      ua: res.ua, freshBrowserPerWindow: true, freshContextPerWindow: true,
      pcm: res.pcm, rowsLen: res.rows.length, directLen: res.direct.length, parity: res.parity,
      octFlagValues: res.octFlagValues, tauPickPresent: res.octDebugPresent,
      stabRowsLen: res.stabRows.length, contourPoints: res.contour.points.length, contourSegments: res.contour.segments.length, contourNotes: res.contour.notes.length,
      pageErrors, consoleErrors, ms: null,
      sha256: { 'raw-rows.json': shaFile(path.join(outD, 'raw-rows.json')), 'direct-frames.json': shaFile(path.join(outD, 'direct-frames.json')), 'frames.ndjson': shaFile(path.join(outD, 'frames.ndjson')), 'contour.json': shaFile(path.join(outD, 'contour.json')), 'stab-rows.json': shaFile(path.join(outD, 'stab-rows.json')) },
    };
    fs.writeFileSync(path.join(outD, 'call-meta.json'), JSON.stringify(cmeta, null, 1) + '\n');
    if (res.parity.mismatch !== 0 || res.locationSearch !== '' || !res.algorithmVersion) assertFails.push(`${aid}: parity=${res.parity.mismatch} search=${res.locationSearch}`);
    runMeta.cases[aid] = { parityMismatch: res.parity.mismatch, rowsLen: res.rows.length, directLen: res.direct.length, octFlagValues: res.octFlagValues, tauPickPresent: res.octDebugPresent, contourPoints: res.contour.points.length, contourSegments: res.contour.segments.length, optsKeyRaw: res.identity.optionsKeyRaw, pageErrors: pageErrors.length, callMetaSha256: shaFile(path.join(outD, 'call-meta.json')), sliceStart: meta.slice_start_s };
    console.log(aid, 'frames', res.rows.length, 'parityMismatch', res.parity.mismatch, 'octFlag', JSON.stringify(res.octFlagValues), 'tauPick', res.octDebugPresent, 'pts', res.contour.points.length, 'segs', res.contour.segments.length, 'err', pageErrors.length);
  } catch (e) {
    runMeta.errors.push({ case: aid, error: String(e).slice(0, 400) });
    console.error('FAIL', aid, String(e).slice(0, 300));
  } finally {
    await browser?.close().catch(() => {});
  }
}
runMeta.tree.after = treeSnap();
runMeta.asserts = { cases: Object.keys(runMeta.cases).length, errors: runMeta.errors.length, parityAllZero: Object.values(runMeta.cases).every((c) => c.parityMismatch === 0), failures: assertFails };
fs.writeFileSync(path.join(HERE, 'out', `run-e3-${RUN_ID}.json`), JSON.stringify(runMeta, null, 1) + '\n');
console.log('DONE E3 runner; scriptSha', SCRIPT_SHA, 'cases', Object.keys(runMeta.cases).length, 'errors', runMeta.errors.length, 'assertFails', assertFails.length);
if (assertFails.length) process.exitCode = 1;
