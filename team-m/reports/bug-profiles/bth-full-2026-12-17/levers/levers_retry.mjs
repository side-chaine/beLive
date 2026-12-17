// 006 · retry the 2 transient-failed cases of levers sweep (fresh browser/context; identical protocol as sweep_runner.mjs).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.join(HERE, '..');
const OUT = path.join(HERE, 'out');
const BASE_URL = 'http://localhost:3000';
const RUN_ID = '20261217a-retry1';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(BASE, 'manifest.json'), 'utf8'));
const manifestSha = shaFile(path.join(BASE, 'manifest.json'));
const ARM_DEFS = {
  baseline: { opts: {}, postStabLift: false, expectKey: ['|off|', '|harm1|', '|res0|', '|oct0|', '|sub0|', '|dip0|'] },
  preferHarmonicOctave_false: { opts: { preferHarmonicOctave: false }, postStabLift: false, expectKey: ['|harm0|'] },
};
const RETRY = [['baseline', 'BTH-FULL-05'], ['preferHarmonicOctave_false', 'BTH-FULL-08']];
const treeBefore = { branch: null, srcPorcelain: null };
try { const { execSync } = await import('node:child_process'); treeBefore.branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: path.resolve(HERE, '..', '..', '..', '..', '..'), encoding: 'utf8' }).trim(); } catch {}
const retryMeta = { probe: 'BTH-FULL-LEVERS-SWEEP-RETRY', runner: 'levers_retry.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID, manifest: { sha256: manifestSha, manifest_id: manifest.manifest_id }, cases: {}, errors: [], asserts: {} };
for (const [armId, caseId] of RETRY) {
  const arm = ARM_DEFS[armId];
  const w = manifest.windows.find((x) => x.id === caseId);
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
    await page.waitForTimeout(900);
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
      const rawRows = rows.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0, ...(r.octLifted !== undefined ? { octLifted: r.octLifted === true } : {}) }));
      const stab = up.stabilizeFrames(rawRows, { octaveDipLift: postStabLift });
      const stabRows = stab.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0, ...(r.octLifted !== undefined ? { octLifted: r.octLifted === true } : {}) }));
      const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
      const params = av.variantContourParams(f1.f1Params(48000, 1024), 'Y');
      const contour = bc.buildContour(f1.f1RowsToFrames(rawRows, 48000), params);
      const contourStab = bc.buildContour(f1.f1RowsToFrames(stabRows, 48000), params);
      return { rawRows, stabRows, contour: { points: contour.points, segments: contour.segments, notes: contour.notes }, contourStab: { points: contourStab.points, segments: contourStab.segments, notes: contourStab.notes },
        identity: { optionsKeyRaw: up.analyzeOptionsKey(reqOpts), optionsKeyDbg: up.analyzeOptionsKey({ ...reqOpts, octDebug: true }) },
        clears, algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null, variant, locationSearch: location.search, href: location.href, ua: navigator.userAgent, optsRequested: reqOpts, stabOpts: { octaveDipLift: postStabLift }, rowsLen: rows.length, octFlagValues: Array.from(new Set(rawRows.map((r) => r.octFlag))), rawOctLifted: rawRows.filter((r) => r.octLifted === true).length, stabOctLifted: stabRows.filter((r) => r.octLifted === true).length };
    }, { wavB64, armOpts: arm.opts, postStabLift: arm.postStabLift });
    await ctx.close().catch(() => {});
    const outD = path.join(OUT, armId, caseId);
    fs.mkdirSync(outD, { recursive: true });
    fs.writeFileSync(path.join(outD, 'raw-rows.json'), JSON.stringify(res.rawRows));
    fs.writeFileSync(path.join(outD, 'stab-rows.json'), JSON.stringify(res.stabRows));
    fs.writeFileSync(path.join(outD, 'contour.json'), JSON.stringify(res.contour));
    fs.writeFileSync(path.join(outD, 'contour-stab.json'), JSON.stringify(res.contourStab));
    const key = res.identity.optionsKeyRaw;
    const expectOk = arm.expectKey.every((s) => key.includes(s));
    const cmeta = {
      arm: armId, case: caseId, layer: 'BTH-FULL-LEVERS-SWEEP', runner: 'levers_retry.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID,
      armDef: { opts: arm.opts, postStabLift: arm.postStabLift },
      window: { id: caseId, time: w.time, time_s: w.time_s, section: w.section, bp: w.bp, status: w.status, owner_comments: w.owner_comments },
      slice: { start_s: w.slice.start_s, dur_s: w.slice.dur_s, wavFile: w.slice.files.wav, f32File: w.slice.files.f32, wavSha256: wavSha, f32Sha256: f32Sha, expectedWavSha256: w.slice.sha256.wav, expectedF32Sha256: w.slice.sha256.f32, sliceShaOk },
      optsRequested: res.optsRequested, stabOpts: res.stabOpts, identity: res.identity, expectKeyOk: expectOk,
      urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
      clears: res.clears, algorithmVersion: res.algorithmVersion, variant: res.variant, ua: res.ua,
      freshBrowserPerArmWindow: true, freshContextPerArmWindow: true, rowsLen: res.rowsLen, octFlagValues: res.octFlagValues,
      rawOctLifted: res.rawOctLifted, stabOctLifted: res.stabOctLifted, pageErrors, consoleErrors,
      sha256: { 'raw-rows.json': shaFile(path.join(outD, 'raw-rows.json')), 'stab-rows.json': shaFile(path.join(outD, 'stab-rows.json')), 'contour.json': shaFile(path.join(outD, 'contour.json')), 'contour-stab.json': shaFile(path.join(outD, 'contour-stab.json')) },
    };
    fs.writeFileSync(path.join(outD, 'call-meta.json'), JSON.stringify(cmeta, null, 1) + '\n');
    retryMeta.cases[`${armId}/${caseId}`] = { arm: armId, case: caseId, rowsLen: res.rowsLen, optionsKeyRaw: key, expectKeyOk: expectOk, sliceShaOk, rawOctLifted: res.rawOctLifted, stabOctLifted: res.stabOctLifted, pageErrors: pageErrors.length, rawSha256: shaFile(path.join(outD, 'raw-rows.json')), stabSha256: shaFile(path.join(outD, 'stab-rows.json')), callMetaSha256: shaFile(path.join(outD, 'call-meta.json')) };
    console.log('RETRY OK', armId, caseId, 'rows', res.rowsLen, 'expectOk', expectOk, 'lifted', res.rawOctLifted);
  } catch (e) {
    retryMeta.errors.push({ arm: armId, case: caseId, error: String(e).slice(0, 400) });
    console.error('RETRY FAIL', armId, caseId, String(e).slice(0, 300));
  } finally { await browser?.close().catch(() => {}); }
}
retryMeta.asserts = { cases: Object.keys(retryMeta.cases).length, errors: retryMeta.errors.length };
fs.writeFileSync(path.join(OUT, `run-sweep-${RUN_ID}.json`), JSON.stringify(retryMeta, null, 1) + '\n');
console.log('DONE retry cases', Object.keys(retryMeta.cases).length, 'errors', retryMeta.errors.length);
