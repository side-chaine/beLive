// 006 · UPPER-BRANCHES probe for BTH-2M10 (2:10) — read-only diagnostics, baseline (post-revert) only.
// Fresh browser+context; slice.wav SHA vs slice-meta; analyzeVocalsFrames(blob,{chunkSec:0.25,octMode:'off',octaveDipLift:false})
// + direct detectFrameMidi(octDebug:true) with diagnostic probes (preferHarmonicOctave:false, tolerance:0) + stabilizeFrames.
// No product edits; no URL flags; no new thresholds/arms.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const OUT = path.join(HERE, 'out', 'BTH-2M10');
const BASE_URL = 'http://localhost:3000';
const SLICE_DIR = path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/bth-2m10');
const META = JSON.parse(fs.readFileSync(path.join(SLICE_DIR, 'slice-meta.json'), 'utf8'));
const WAV = path.join(SLICE_DIR, 'slices', 'BTH-2M10-slice.wav');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
function sh(cmd) { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; } }
const treeSnap = () => ({ branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'), dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0, srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0 });
const treeBefore = treeSnap();
const wavSha = shaFile(WAV);
const sliceShaOk = wavSha === META.slice.sha256.wav;
const wavB64 = fs.readFileSync(WAV).toString('base64');
fs.mkdirSync(OUT, { recursive: true });
let browser = null;
const meta = { case: 'BTH-2M10', layer: 'UPPER-BRANCHES-PROBE', runner: 'upper_probe_runner.mjs', scriptSha: SCRIPT_SHA, sliceMetaSha256: shaFile(path.join(SLICE_DIR, 'slice-meta.json')), slice: { start_s: META.slice.start_s, dur_s: META.slice.dur_s, wavSha256: wavSha, expectedWavSha256: META.slice.sha256.wav, sliceShaOk }, optsRequested: { chunkSec: 0.25, octMode: 'off', octaveDipLift: false }, freshBrowser: true, freshContext: true, tree: { before: treeBefore, after: null }, errors: [] };
try {
  browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const pageErrors = []; const consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  await page.goto(`${BASE_URL}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(700);
  const res = await page.evaluate(async ({ wavB64 }) => {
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
    const baseOpts = { octMode: 'off', octaveDipLift: false };
    const direct = [];
    for (let off = 0; off + 2048 <= pcm.length; off += 1024) {
      const frame = pcm.subarray(off, off + 2048);
      const r = up.detectFrameMidi(frame, 48000, { ...baseOpts, octDebug: true });
      const rh = up.detectFrameMidi(frame, 48000, { ...baseOpts, preferHarmonicOctave: false, octDebug: true });
      const rt = up.detectFrameMidi(frame, 48000, { ...baseOpts, tolerance: 0, octDebug: true });
      direct.push({ timeSec: (off + 1024) / 48000, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? null, tauPick: r.tauPick ?? null,
        probeHarm: { midi: rh.midi, midiF: rh.midiF ?? null, tauPick: rh.tauPick ?? null, depth: rh.depth }, probeTol0: { midi: rt.midi, midiF: rt.midiF ?? null, tauPick: rt.tauPick ?? null, depth: rt.depth } });
    }
    const rawRows = rows.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
    const stabRows = up.stabilizeFrames(rawRows, { octaveDipLift: false }).map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
    const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
    const frames = f1.f1RowsToFrames(rawRows, 48000);
    const params = av.variantContourParams(f1.f1Params(48000, 1024), 'Y');
    const contour = bc.buildContour(frames, params);
    return { rows: rawRows, direct, stabRows, contour: { points: contour.points, segments: contour.segments, notes: contour.notes },
      identity: { optionsKeyRaw: up.analyzeOptionsKey(reqOpts) }, algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, variant, clears, locationSearch: location.search, href: location.href, pcm: { length: pcm.length } };
  }, { wavB64 });
  await ctx.close().catch(() => {});
  fs.writeFileSync(path.join(OUT, 'raw-rows.json'), JSON.stringify(res.rows));
  fs.writeFileSync(path.join(OUT, 'stab-rows.json'), JSON.stringify(res.stabRows));
  const lines = [];
  for (let i = 0; i < res.direct.length; i++) {
    const dr = res.direct[i], rw = res.rows[i] || null, st = res.stabRows[i] || null, pt = res.contour.points[i] || null;
    lines.push(JSON.stringify({ i, timeSec: dr.timeSec, tAbs: Number((META.slice.start_s + dr.timeSec).toFixed(6)),
      midi: dr.midi, midiF: dr.midiF, rms: dr.rms, depth: dr.depth, amb: dr.amb, octFlag: dr.octFlag, tauPick: dr.tauPick,
      probeHarm: dr.probeHarm, probeTol0: dr.probeTol0,
      rawRow: rw ? { midi: rw.midi, midiF: rw.midiF, rms: rw.rms, depth: rw.depth, amb: rw.amb, octFlag: rw.octFlag } : null,
      stab: st ? { midi: st.midi, midiF: st.midiF, depth: st.depth, amb: st.amb } : null,
      contour: pt ? { tSec: pt.tSec, cents: pt.cents, conf: pt.conf, voiced: pt.voiced } : null }));
  }
  fs.writeFileSync(path.join(OUT, 'frames.ndjson'), lines.join('\n') + '\n');
  meta.rowsLen = res.rows.length; meta.directLen = res.direct.length;
  meta.identity = res.identity; meta.algorithmVersion = res.algorithmVersion; meta.variant = res.variant; meta.clears = res.clears;
  meta.urlFlags = { search: res.locationSearch, href: res.href };
  meta.pcm = res.pcm; meta.pageErrors = pageErrors; meta.consoleErrors = consoleErrors;
  meta.sha256 = { 'raw-rows.json': shaFile(path.join(OUT, 'raw-rows.json')), 'stab-rows.json': shaFile(path.join(OUT, 'stab-rows.json')), 'frames.ndjson': shaFile(path.join(OUT, 'frames.ndjson')) };
} catch (e) { meta.errors.push(String(e).slice(0, 500)); }
finally { await browser?.close().catch(() => {}); }
meta.tree.after = treeSnap();
meta.tree.same = JSON.stringify(meta.tree.before) === JSON.stringify(meta.tree.after);
fs.writeFileSync(path.join(OUT, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('DONE upper-probe BTH-2M10', JSON.stringify({ rows: meta.rowsLen, direct: meta.directLen, sliceShaOk, search: meta.urlFlags?.search, algo: meta.algorithmVersion, key: meta.identity?.optionsKeyRaw?.slice(0, 200), errors: meta.errors.length, treeSame: meta.tree.same, src: meta.tree.after.srcPorcelain }));
