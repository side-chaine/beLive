// 006 · minimal A-slices regression check for levers candidate (15 A slices from e3e5/out/slices; READ-ONLY source).
// Fresh browser per slice; arm = subharmonicLift:true (analyzeVocalsFrames opts {chunkSec:0.25, octMode:'off', octaveDipLift:false, subharmonicLift:true});
// baseline rows are the existing E3/E5 raw rows (e3e5/out/e3/ADJ-xx/raw-rows.json, same analyze opts, read-only).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const E3 = path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const OUT = path.join(HERE, 'out/regress-a');
const BASE_URL = 'http://localhost:3000';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
function sh(cmd) { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; } }
function treeSnap() { return { branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'), headFull: sh('git rev-parse HEAD'), dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0, srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0 }; }
const prereg = JSON.parse(fs.readFileSync(path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), 'utf8'));
const WINDOWS = prereg.selection.windows;
const ARMS = { subharmonicLift: { opts: { subharmonicLift: true }, postStabLift: false } };
const treeBefore = treeSnap();
fs.mkdirSync(OUT, { recursive: true });
const meta = { probe: 'A-REGRESS-SUBLIFT', runner: 'regress_a_runner.mjs', scriptSha: SCRIPT_SHA, manifest: { slicer: 'e3e5/out/slices', preregJsonSha: shaFile(path.join(E3, 'E3-E5-PREREG-2026-12-17.json')) }, arms: ARMS, tree: { before: treeBefore, after: null }, cases: {}, errors: [], assertFails: [] };
for (const [armId, arm] of Object.entries(ARMS)) {
  for (const w of WINDOWS) {
    const aid = w['adj'];
    const sd = path.join(E3, 'out/slices', aid);
    const sm = JSON.parse(fs.readFileSync(path.join(sd, 'slice-meta.json'), 'utf8'));
    const wavPath = path.join(sd, 'slice.wav');
    const wavSha = shaFile(wavPath);
    const sliceShaOk = (wavSha === sm.slice_sha256['slice.wav']);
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
      const res = await page.evaluate(async ({ wavB64, armOpts }) => {
        const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
        const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
        const clears = {};
        try { f1.clearF1Source?.(); clears.f1Source = true; } catch (e) { clears.f1Source = false; }
        try { up.clearVocalsFramesCache(); clears.vocalsFramesCache = true; } catch (e) { clears.vocalsFramesCache = false; }
        try { up.clearDecodedCache(); clears.decodedCache = true; } catch (e) { clears.decodedCache = false; }
        const bytes = Uint8Array.from(atob(wavB64), (c) => c.charCodeAt(0));
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
        const reqOpts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, ...armOpts };
        const rows = await up.analyzeVocalsFrames(blobUrl, reqOpts);
        const rawRows = rows.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0, ...(r.octLifted !== undefined ? { octLifted: r.octLifted === true } : {}) }));
        return { rawRows, identity: { optionsKeyRaw: up.analyzeOptionsKey(reqOpts) }, clears, algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, locationSearch: location.search, href: location.href, ua: navigator.userAgent, rowsLen: rows.length };
      }, { wavB64, armOpts: arm.opts });
      await ctx.close().catch(() => {});
      const outD = path.join(OUT, armId, aid);
      fs.mkdirSync(outD, { recursive: true });
      fs.writeFileSync(path.join(outD, 'raw-rows.json'), JSON.stringify(res.rawRows));
      const cmeta = { arm: armId, case: aid, track_code: w.track_code, time_s: w.time_start_s, direction: w.direction, window_class: w.window_class,
        slice: { start_s: sm.slice_start_s, dur_s: sm.slice_dur_s, wavFile: path.relative(ROOT, wavPath), wavSha256: wavSha, expectedWavSha256: sm.slice_sha256['slice.wav'], sliceShaOk },
        optsRequested: { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, ...arm.opts }, identity: res.identity, urlFlags: { search: res.locationSearch, href: res.href },
        clears: res.clears, algorithmVersion: res.algorithmVersion, rowsLen: res.rowsLen, pageErrors, consoleErrors, sha256: { 'raw-rows.json': shaFile(path.join(outD, 'raw-rows.json')) } };
      fs.writeFileSync(path.join(outD, 'call-meta.json'), JSON.stringify(cmeta, null, 1) + '\n');
      if (res.locationSearch !== '' || !res.algorithmVersion || !sliceShaOk) meta.assertFails.push(`${armId}/${aid}`);
      meta.cases[`${armId}/${aid}`] = { arm: armId, case: aid, rowsLen: res.rowsLen, optionsKeyRaw: res.identity.optionsKeyRaw, sliceShaOk, pageErrors: pageErrors.length, rawSha256: shaFile(path.join(outD, 'raw-rows.json')), callMetaSha256: shaFile(path.join(outD, 'call-meta.json')) };
      console.log('OK', armId, aid, w.track_code, 'rows', res.rowsLen, 'key', res.identity.optionsKeyRaw.split('|').slice(16, 20).join('|'), 'err', pageErrors.length);
    } catch (e) {
      meta.errors.push({ arm: armId, case: aid, error: String(e).slice(0, 400) });
      console.error('FAIL', armId, aid, String(e).slice(0, 300));
    } finally { await browser?.close().catch(() => {}); }
  }
}
meta.tree.after = treeSnap();
meta.tree.same = JSON.stringify(meta.tree.before) === JSON.stringify(meta.tree.after);
meta.asserts = { cases: Object.keys(meta.cases).length, errors: meta.errors.length, assertFailures: meta.assertFails };
fs.writeFileSync(path.join(OUT, 'run-regress-a.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('DONE regress-a cases', Object.keys(meta.cases).length, 'errors', meta.errors.length, 'treeSame', meta.tree.same);
