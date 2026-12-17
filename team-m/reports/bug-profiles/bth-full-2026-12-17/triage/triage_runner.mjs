// 006 · BTH-FULL TRIAGE runner (READ-ONLY diagnostics, OWNER GO 21:00).
// Fresh browser process per window; fresh context; slice.wav (BTH-FULL-xx, SHA verified vs manifest) → blob URL;
// raw path analyzeVocalsFrames(blob, {chunkSec:0.25, octMode:'off', octaveDipLift:false}) + direct
// detectFrameMidi(octDebug:true) on same PCM frames + diagnostic probes (preferHarmonicOctave:false, tolerance:0)
// + stabilizeFrames + buildContour variant Y. No product edits; no URL flags; no new thresholds/arms.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const BASE = path.join(HERE, '..');
const OUT = path.join(HERE, 'out');
const BASE_URL = 'http://localhost:3000';
const RUN_ID = process.env.BTH_TRIAGE_RUN_ID || '20261217a';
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
const manifest = JSON.parse(fs.readFileSync(path.join(BASE, 'manifest.json'), 'utf8'));
const manifestSha = shaFile(path.join(BASE, 'manifest.json'));
const treeBefore = treeSnap();
fs.mkdirSync(OUT, { recursive: true });
const runMeta = {
  probe: 'BTH-FULL-TRIAGE', runner: 'triage_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
  manifest: { path: 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json', sha256: manifestSha, manifest_id: manifest.manifest_id },
  optionsRequested: { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, octDebug: true },
  fixed: { sampleRateHz: 48000, frameSize: 2048, hopSize: 1024, octMode: 'off', octaveDipLift: false, variant: 'Y', preferHarmonicOctave: 'default true', tolerance: 'default 0.10', octaveEvidence: 'default off', subharmonicLift: 'default off' },
  freshBrowserPerWindow: true, freshContextPerWindow: true,
  tree: { before: treeBefore, after: null }, cases: {}, errors: [], assertFails: [],
};
const assertFails = runMeta.assertFails;

for (const w of manifest.windows) {
  const id = w.id;
  const wavPath = path.join(BASE, w.slice.files.wav);
  const f32Path = path.join(BASE, w.slice.files.f32);
  const wavSha = shaFile(wavPath);
  const f32Sha = shaFile(f32Path);
  const sliceShaOk = (wavSha === w.slice.sha256.wav && f32Sha === w.slice.sha256.f32);
  const wavB64 = fs.readFileSync(wavPath).toString('base64');
  let browser = null;
  try {
    browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const pageErrors = []; const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
    await page.goto(`${BASE_URL}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(700);
    const res = await page.evaluate(async ({ wavB64, id }) => {
      const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
      const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
      const av = await import('/beLive/src/sandbox702/pitchline/ab-variant.ts');
      const bc = await import('/beLive/src/sandbox702/pitchline/buildContour.ts');
      const dd = await import('/beLive/src/sandbox702/pitchline/dev-diagnostics.ts');
      const clears = {};
      try { f1.clearF1Source?.(); clears.f1Source = true; } catch (e) { clears.f1Source = false; }
      try { up.clearVocalsFramesCache(); clears.vocalsFramesCache = true; } catch (e) { clears.vocalsFramesCache = false; }
      try { up.clearDecodedCache(); clears.decodedCache = true; } catch (e) { clears.decodedCache = false; }
      const bytes = Uint8Array.from(atob(wavB64), (c) => c.charCodeAt(0));
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
      const reqOpts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false };
      const rows = await up.analyzeVocalsFrames(blobUrl, reqOpts);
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
        clears, algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, variant, devDiagnostics: dd.DEV_DIAGNOSTICS,
        pcm: { length: pcm.length, sampleRate: sr },
        locationSearch: location.search, href: location.href, ua: navigator.userAgent, optsRequested: reqOpts,
        octFlagValues: Array.from(new Set(rawRows.map((r) => r.octFlag))),
        octDebugPresent: direct.filter((r) => r.tauPick !== null).length,
      };
    }, { wavB64, id });
    await ctx.close().catch(() => {});
    const outD = path.join(OUT, id);
    fs.mkdirSync(outD, { recursive: true });
    fs.writeFileSync(path.join(outD, 'raw-rows.json'), JSON.stringify(res.rows));
    fs.writeFileSync(path.join(outD, 'direct-frames.json'), JSON.stringify(res.direct));
    fs.writeFileSync(path.join(outD, 'stab-rows.json'), JSON.stringify(res.stabRows));
    fs.writeFileSync(path.join(outD, 'contour.json'), JSON.stringify(res.contour));
    const lines = [];
    for (let i = 0; i < res.direct.length; i++) {
      const dr = res.direct[i], rw = res.rows[i] || null, st = res.stabRows[i] || null, pt = res.contour.points[i] || null;
      lines.push(JSON.stringify({ i, timeSec: dr.timeSec, tAbs: Number((w.slice.start_s + dr.timeSec).toFixed(6)),
        midi: dr.midi, midiF: dr.midiF, rms: dr.rms, depth: dr.depth, amb: dr.amb, octFlag: dr.octFlag, tauPick: dr.tauPick,
        probeHarm: dr.probeHarm, probeTol0: dr.probeTol0,
        rawRow: rw ? { midi: rw.midi, midiF: rw.midiF, rms: rw.rms, depth: rw.depth, amb: rw.amb, octFlag: rw.octFlag } : null,
        stab: st ? { midi: st.midi, midiF: st.midiF, depth: st.depth, amb: st.amb } : null,
        contour: pt ? { tSec: pt.tSec, cents: pt.cents, conf: pt.conf, voiced: pt.voiced } : null }));
    }
    fs.writeFileSync(path.join(outD, 'frames.ndjson'), lines.join('\n') + '\n');
    const cmeta = {
      case: id, layer: 'BTH-FULL-TRIAGE', runner: 'triage_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
      window: { id, time: w.time, time_s: w.time_s, section: w.section, bp: w.bp, status: w.status, owner_comments: w.owner_comments, screens: w.screens, note: w.note },
      slice: { start_s: w.slice.start_s, dur_s: w.slice.dur_s, wavFile: w.slice.files.wav, f32File: w.slice.files.f32, wavSha256: wavSha, f32Sha256: f32Sha, expectedWavSha256: w.slice.sha256.wav, expectedF32Sha256: w.slice.sha256.f32, sliceShaOk },
      optsRequested: res.optsRequested, identity: res.identity, urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
      clears: res.clears, algorithmVersion: res.algorithmVersion, variant: res.variant, devDiagnostics: res.devDiagnostics,
      ua: res.ua, freshBrowserPerWindow: true, freshContextPerWindow: true,
      pcm: res.pcm, rowsLen: res.rows.length, directLen: res.direct.length, parity: res.parity,
      octFlagValues: res.octFlagValues, tauPickPresent: res.octDebugPresent,
      stabRowsLen: res.stabRows.length, contourPoints: res.contour.points.length, contourSegments: res.contour.segments.length, contourNotes: res.contour.notes.length,
      pageErrors, consoleErrors,
      sha256: { 'raw-rows.json': shaFile(path.join(outD, 'raw-rows.json')), 'direct-frames.json': shaFile(path.join(outD, 'direct-frames.json')), 'frames.ndjson': shaFile(path.join(outD, 'frames.ndjson')), 'contour.json': shaFile(path.join(outD, 'contour.json')), 'stab-rows.json': shaFile(path.join(outD, 'stab-rows.json')) },
    };
    fs.writeFileSync(path.join(outD, 'call-meta.json'), JSON.stringify(cmeta, null, 1) + '\n');
    if (res.parity.mismatch !== 0 || res.locationSearch !== '' || !res.algorithmVersion || !sliceShaOk) assertFails.push(`${id}: parity=${res.parity.mismatch} search=${res.locationSearch} sliceShaOk=${sliceShaOk}`);
    runMeta.cases[id] = {
      parityMismatch: res.parity.mismatch, rowsLen: res.rows.length, directLen: res.direct.length,
      octFlagValues: res.octFlagValues, tauPickPresent: res.octDebugPresent,
      contourPoints: res.contour.points.length, contourSegments: res.contour.segments.length, contourNotes: res.contour.notes.length,
      optsKeyRaw: res.identity.optionsKeyRaw, optionsKeyDbg: res.identity.optionsKeyDbg, algorithmVersion: res.algorithmVersion,
      variant: res.variant, clears: res.clears, sliceShaOk, pageErrors: pageErrors.length,
      callMetaSha256: shaFile(path.join(outD, 'call-meta.json')), sliceStart: w.slice.start_s,
    };
    console.log(id, w.time, 'frames', res.rows.length, 'parityMismatch', res.parity.mismatch, 'sliceOK', sliceShaOk, 'octFlag', JSON.stringify(res.octFlagValues), 'tauPick', res.octDebugPresent, 'pts', res.contour.points.length, 'segs', res.contour.segments.length, 'err', pageErrors.length);
  } catch (e) {
    runMeta.errors.push({ case: id, error: String(e).slice(0, 400) });
    console.error('FAIL', id, String(e).slice(0, 300));
  } finally {
    await browser?.close().catch(() => {});
  }
}
runMeta.tree.after = treeSnap();
runMeta.asserts = { cases: Object.keys(runMeta.cases).length, errors: runMeta.errors.length, parityAllZero: Object.values(runMeta.cases).every((c) => c.parityMismatch === 0), sliceAllOk: Object.values(runMeta.cases).every((c) => c.sliceShaOk), failures: assertFails };
runMeta.tree.same = JSON.stringify(runMeta.tree.before) === JSON.stringify(runMeta.tree.after);
fs.writeFileSync(path.join(OUT, `run-triage-${RUN_ID}.json`), JSON.stringify(runMeta, null, 1) + '\n');
console.log('DONE BTH-FULL TRIAGE runner; scriptSha', SCRIPT_SHA, 'cases', Object.keys(runMeta.cases).length, 'errors', runMeta.errors.length, 'assertFails', assertFails.length);
if (assertFails.length) process.exitCode = 1;
