// 006 · BTH-FULL LEVERS SWEEP runner (READ-ONLY exploratory; OWNER GO ~21:20 via 007).
// Existing-code levers only; no product edits; no new thresholds; defaults from modules (pi=PI_DEFAULT, theta=THETA_DEFAULT).
// Per arm × window: fresh browser process + fresh context; slice.wav (from manifest, SHA verified) -> blob URL; URL flags empty.
// Calls analyzeVocalsFrames(blob, {chunkSec:0.25, octMode:'off', octaveDipLift:false, ...arm.opts}) [raw rows]
// then stabilizeFrames(rawRows, {octaveDipLift: arm.postStabLift}) [stabilized rows]
// then buildContour variant Y from raw rows (convention E3/E5/triage) AND from stabilized rows (F1 product contour).
// octaveDipLift arm: analyzeVocalsFrames stays baseline; lever lives in stabilizeFrames(raw,{octaveDipLift:true}).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.join(HERE, '..');
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const OUT = path.join(HERE, 'out');
const BASE_URL = 'http://localhost:3000';
const RUN_ID = process.env.LEVERS_RUN_ID || '20261217a';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
function sh(cmd) {
  try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; }
}
function treeSnap() {
  return {
    branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'), headFull: sh('git rev-parse HEAD'),
    dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0,
    srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0,
  };
}
const ARMS = [
  { id: 'baseline', opts: {}, postStabLift: false, expectKey: ['|off|', '|harm1|', '|res0|', '|oct0|', '|sub0|', '|dip0|'],
    desc: 'F1 default: octMode off, preferHarmonicOctave default true, octaveEvidence off, subharmonicLift off, residueMode default legacy, octaveDipLift false (stabilize)' },
  { id: 'octaveEvidence', opts: { octaveEvidence: true }, postStabLift: false, expectKey: ['|oct1:|'],
    desc: 'octaveEvidence:true (layer D; module defaults octEvidencePi/window)', applyAt: 'analyzeVocalsFrames evidencePass' },
  { id: 'subharmonicLift', opts: { subharmonicLift: true }, postStabLift: false, expectKey: ['|sub1:|'],
    desc: 'subharmonicLift:true (post-layer; module default THETA_DEFAULT)', applyAt: 'analyzeVocalsFrames evidencePass' },
  { id: 'octaveDipLift', opts: {}, postStabLift: true, expectKey: ['|dip0|'],
    desc: 'octaveDipLift:true applied in stabilizeFrames(raw,{octaveDipLift:true}); analyzeVocalsFrames opts keep octaveDipLift:false (raw frames = baseline by design). In F1 ensureF1Source hard-off (line 145/169) — ship needs GO/micro-patch', applyAt: 'stabilizeFrames post-stage' },
  { id: 'octMode_fundamental', opts: { octMode: 'fundamental' }, postStabLift: false, expectKey: ['|fundamental|'],
    desc: 'octMode:\'fundamental\' (existing mode; raw opts override; F1 has DEV-only ?octmode=fundamental)', applyAt: 'analyzeVocalsFrames detectFrameMidi' },
  { id: 'preferHarmonicOctave_false', opts: { preferHarmonicOctave: false }, postStabLift: false, expectKey: ['|harm0|'],
    desc: 'preferHarmonicOctave:false (comparison lever; default true)', applyAt: 'analyzeVocalsFrames detectFrameMidi' },
  { id: 'evidence_plus_sublift', opts: { octaveEvidence: true, subharmonicLift: true }, postStabLift: false, expectKey: ['|oct1:|', '|sub1:|'],
    desc: 'combo of existing layers: octaveEvidence:true + subharmonicLift:true (module defaults)', applyAt: 'analyzeVocalsFrames evidencePass' },
];
const ONLY_ARMS = process.env.LEVERS_ARMS ? process.env.LEVERS_ARMS.split(',').map((s) => s.trim()).filter(Boolean) : null;
const SELECTED_ARMS = ONLY_ARMS ? ARMS.filter((a) => ONLY_ARMS.includes(a.id)) : ARMS;
const manifest = JSON.parse(fs.readFileSync(path.join(BASE, 'manifest.json'), 'utf8'));
const manifestSha = shaFile(path.join(BASE, 'manifest.json'));
const SRC_FILES = [
  'src/sandbox702/upcoming-notes.ts',
  'src/sandbox702/pitch/octave-evidence.ts',
  'src/sandbox702/pitch/subharmonic-lift.ts',
  'src/sandbox702/pitch/odd-comb.ts',
  'src/sandbox702/pitch/period-gain.ts',
  'src/sandbox702/pitchline/f1-source.ts',
  'src/sandbox702/pitchline/buildContour.ts',
  'src/sandbox702/pitchline/ab-variant.ts',
  'src/sandbox702/pitchline/dev-diagnostics.ts',
];
const sourceShas = {};
for (const rel of SRC_FILES) sourceShas[rel] = shaFile(path.join(ROOT, rel));
const servedShas = {};
for (const rel of SRC_FILES) servedShas[rel] = sha(Buffer.from(await (await fetch(`${BASE_URL}/beLive/${rel}`)).text(), 'utf8'));

const treeBefore = treeSnap();
fs.mkdirSync(OUT, { recursive: true });
const runMeta = {
  probe: 'BTH-FULL-LEVERS-SWEEP', runner: 'sweep_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
  manifest: { path: 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json', sha256: manifestSha, manifest_id: manifest.manifest_id },
  arms: ARMS.map((a) => ({ id: a.id, opts: a.opts, postStabLift: a.postStabLift, desc: a.desc, applyAt: a.applyAt || null })),
  selectedArms: SELECTED_ARMS.map((a) => a.id),
  freshBrowserPerArmWindow: true, freshContextPerArmWindow: true,
  sourceShas, servedShas, servedEqualsDisk: Object.fromEntries(SRC_FILES.map((r) => [r, sourceShas[r] === servedShas[r]])),
  tree: { before: treeBefore, after: null }, cases: {}, errors: [], assertFails: [],
};
const assertFails = runMeta.assertFails;

for (const arm of SELECTED_ARMS) {
  for (const w of manifest.windows) {
    const id = w.id;
    const wavPath = path.join(BASE, w.slice.files.wav);
    const f32Path = path.join(BASE, w.slice.files.f32);
    const wavSha = shaFile(wavPath); const f32Sha = shaFile(f32Path);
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
      const res = await page.evaluate(async ({ wavB64, armOpts, postStabLift }) => {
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
        const reqOpts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false, ...armOpts };
        const rows = await up.analyzeVocalsFrames(blobUrl, reqOpts);
        const rawRows = rows.map((r) => ({
          timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb,
          octFlag: r.octFlag ?? 0, ...(r.octLifted !== undefined ? { octLifted: r.octLifted === true } : {}),
        }));
        const stab = up.stabilizeFrames(rawRows, { octaveDipLift: postStabLift });
        const stabRows = stab.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0, ...(r.octLifted !== undefined ? { octLifted: r.octLifted === true } : {}) }));
        const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
        const params = av.variantContourParams(f1.f1Params(48000, 1024), 'Y');
        const contour = bc.buildContour(f1.f1RowsToFrames(rawRows, 48000), params);
        const contourStab = bc.buildContour(f1.f1RowsToFrames(stabRows, 48000), params);
        return {
          rawRows, stabRows,
          contour: { points: contour.points, segments: contour.segments, notes: contour.notes },
          contourStab: { points: contourStab.points, segments: contourStab.segments, notes: contourStab.notes },
          identity: { optionsKeyRaw: up.analyzeOptionsKey(reqOpts), optionsKeyDbg: up.analyzeOptionsKey({ ...reqOpts, octDebug: true }) },
          clears, algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, variant, devDiagnostics: dd.DEV_DIAGNOSTICS,
          locationSearch: location.search, href: location.href, ua: navigator.userAgent, optsRequested: reqOpts,
          stabOpts: { octaveDipLift: postStabLift }, rowsLen: rows.length,
          octFlagValues: Array.from(new Set(rawRows.map((r) => r.octFlag))),
          rawOctLifted: rawRows.filter((r) => r.octLifted === true).length,
          stabOctLifted: stabRows.filter((r) => r.octLifted === true).length,
        };
      }, { wavB64, armOpts: arm.opts, postStabLift: arm.postStabLift });
      await ctx.close().catch(() => {});
      const outD = path.join(OUT, arm.id, id);
      fs.mkdirSync(outD, { recursive: true });
      fs.writeFileSync(path.join(outD, 'raw-rows.json'), JSON.stringify(res.rawRows));
      fs.writeFileSync(path.join(outD, 'stab-rows.json'), JSON.stringify(res.stabRows));
      fs.writeFileSync(path.join(outD, 'contour.json'), JSON.stringify(res.contour));
      fs.writeFileSync(path.join(outD, 'contour-stab.json'), JSON.stringify(res.contourStab));
      const key = res.identity.optionsKeyRaw;
      const expectOk = arm.expectKey.every((s) => s === '|harm0|' ? key.includes('|harm0|') : s === '|off|' ? key.includes('|off|') : key.includes(s));
      const cmeta = {
        arm: arm.id, case: id, layer: 'BTH-FULL-LEVERS-SWEEP', runner: 'sweep_runner.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
        armDef: { opts: arm.opts, postStabLift: arm.postStabLift, desc: arm.desc, applyAt: arm.applyAt || null },
        window: { id, time: w.time, time_s: w.time_s, section: w.section, bp: w.bp, status: w.status, owner_comments: w.owner_comments },
        slice: { start_s: w.slice.start_s, dur_s: w.slice.dur_s, wavFile: w.slice.files.wav, f32File: w.slice.files.f32, wavSha256: wavSha, f32Sha256: f32Sha, expectedWavSha256: w.slice.sha256.wav, expectedF32Sha256: w.slice.sha256.f32, sliceShaOk },
        optsRequested: res.optsRequested, stabOpts: res.stabOpts, identity: res.identity, expectKeyOk: expectOk,
        urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
        clears: res.clears, algorithmVersion: res.algorithmVersion, variant: res.variant, devDiagnostics: res.devDiagnostics,
        ua: res.ua, freshBrowserPerArmWindow: true, freshContextPerArmWindow: true,
        rowsLen: res.rowsLen, octFlagValues: res.octFlagValues, rawOctLifted: res.rawOctLifted, stabOctLifted: res.stabOctLifted,
        pageErrors, consoleErrors,
        sha256: { 'raw-rows.json': shaFile(path.join(outD, 'raw-rows.json')), 'stab-rows.json': shaFile(path.join(outD, 'stab-rows.json')), 'contour.json': shaFile(path.join(outD, 'contour.json')), 'contour-stab.json': shaFile(path.join(outD, 'contour-stab.json')) },
      };
      fs.writeFileSync(path.join(outD, 'call-meta.json'), JSON.stringify(cmeta, null, 1) + '\n');
      if (res.locationSearch !== '' || !res.algorithmVersion || !sliceShaOk || !expectOk) assertFails.push(`${arm.id}/${id}: search=${res.locationSearch} sliceShaOk=${sliceShaOk} expectKeyOk=${expectOk}`);
      runMeta.cases[`${arm.id}/${id}`] = {
        arm: arm.id, case: id, rowsLen: res.rowsLen, optionsKeyRaw: key, optionsKeyDbg: res.identity.optionsKeyDbg,
        expectKeyOk: expectOk, algorithmVersion: res.algorithmVersion, variant: res.variant, clears: res.clears, sliceShaOk,
        rawOctLifted: res.rawOctLifted, stabOctLifted: res.stabOctLifted, pageErrors: pageErrors.length,
        callMetaSha256: shaFile(path.join(outD, 'call-meta.json')),
        rawSha256: shaFile(path.join(outD, 'raw-rows.json')), stabSha256: shaFile(path.join(outD, 'stab-rows.json')),
        contourSha256: shaFile(path.join(outD, 'contour.json')), contourStabSha256: shaFile(path.join(outD, 'contour-stab.json')),
      };
      console.log(arm.id, id, w.time, 'rows', res.rowsLen, 'key', key.split('|').slice(3, 5).join('|') + '…' + key.split('|').slice(17, 21).join('|'), 'expectOk', expectOk, 'lifted', res.rawOctLifted, 'stabLifted', res.stabOctLifted, 'err', pageErrors.length);
    } catch (e) {
      runMeta.errors.push({ arm: arm.id, case: id, error: String(e).slice(0, 400) });
      console.error('FAIL', arm.id, id, String(e).slice(0, 300));
    } finally {
      await browser?.close().catch(() => {});
    }
  }
}
runMeta.tree.after = treeSnap();
runMeta.tree.same = JSON.stringify(runMeta.tree.before) === JSON.stringify(runMeta.tree.after);
runMeta.asserts = { armWindowCases: Object.keys(runMeta.cases).length, errors: runMeta.errors.length, assertFailures: assertFails, servedEqualsDiskAll: Object.values(runMeta.servedEqualsDisk).every(Boolean) };
fs.writeFileSync(path.join(OUT, `run-sweep-${RUN_ID}.json`), JSON.stringify(runMeta, null, 1) + '\n');
console.log('DONE sweep; scriptSha', SCRIPT_SHA, 'cases', Object.keys(runMeta.cases).length, 'errors', runMeta.errors.length, 'assertFails', assertFails.length, 'treeSame', runMeta.tree.same);
if (assertFails.length) process.exitCode = 1;
