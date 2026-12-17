// 006 · E2-SYN · diagnostic capture (F1RT layer) · arms A1/A2/A3 + offline A4 (deepest-min raw diagnostic)
// Pre-reg manifest: team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json
//   SHA a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951 (read-only canon).
// READ-ONLY diagnostics: served product modules used AS-IS (no product edits, no ?octmode/?variant URL flags).
// Per arm: fresh browser process; per SYN: fresh browser context (clean module realm) — retry (up to 3 attempts)
// on transient module fetch error, each attempt in a new fresh context; attempts recorded.
// Call order per case (F1RT arms): clear caches -> fetch WAV (+sha) -> analyzeVocalsFrames(blob, reqOpts) [RAW]
//   -> ensureF1Source({url, trackId, generation:1, opts:reqOpts}) [stabilizeFrames 1x + contour].
// CDP breakpoint in served upcoming-notes.ts counts stabilizeFrames hits (expect 1 per case for F1RT arms).
// Arms (ensureF1Source opts override; octMode:'off' fixed, octaveDipLift:false fixed, variant Y, chunkSec 0.25 fixed):
//   A1 preferHarmonicOctave:false        -> optionsKey[4]==='harm0' (tolerance default 0.10)
//   A2 tolerance:0.05                    -> optionsKey[11]==='0.05' (preferHarmonicOctave default true)
//   A3 tolerance:0.07                    -> optionsKey[11]==='0.07' (preferHarmonicOctave default true)
//   A4 offline raw diagnostic (separate from F1RT; no thresholds/criteria applied):
//      analyzeVocalsFrames(blob, {chunkSec:0.25, preferHarmonicOctave:false, tolerance:0})
//      = first local CMND min with cmnd <= depthMin+0 -> deepest local minimum (tie: earliest);
//      raw rows only, no stabilizeFrames, no contour.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const DIR = path.dirname(SCRIPT_PATH);
const OUT = process.env.E2E7_OUT || path.join(DIR, 'out');
const ROOT = path.resolve(DIR, '../../../..');
const BASE = 'http://localhost:3000';
const ALL = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);
const ONLY = process.env.E2E7_CASES ? process.env.E2E7_CASES.split(',') : null;
const CASES = ONLY ? ALL.filter((c) => ONLY.includes(c)) : ALL;
const RUN_ID = process.env.E2E7_RUN_ID || '20261217a';
const ARMS_ENV = process.env.E2E7_ARMS || 'A1,A2,A3,A4';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaStr = (s) => sha(Buffer.from(s, 'utf8'));
const SCRIPT_SHA = sha(fs.readFileSync(SCRIPT_PATH));

const ARM_DEF = {
  A1: { id: 'A1', layer: 'F1RT', override: { preferHarmonicOctave: false },
        desc: 'preferHarmonicOctave:false (tolerance default 0.10)' },
  A2: { id: 'A2', layer: 'F1RT', override: { tolerance: 0.05 },
        desc: 'tolerance:0.05 (preferHarmonicOctave default true)' },
  A3: { id: 'A3', layer: 'F1RT', override: { tolerance: 0.07 },
        desc: 'tolerance:0.07 (preferHarmonicOctave default true)' },
  A4: { id: 'A4', layer: 'offline raw diagnostic (deepest-min; no stabilize/contour; no criteria)',
        override: { preferHarmonicOctave: false, tolerance: 0 },
        desc: 'offline deepest-min diagnostic: first local min <= depthMin+0 (tolerance:0), preferHarmonicOctave:false' },
};
const ARMS = ARMS_ENV.split(',').map((s) => s.trim()).filter(Boolean);

function sh(cmd) {
  try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch (e) { return null; }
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
  'src/sandbox702/pitch/yin-core.ts',
  'src/sandbox702/pitch/octave-evidence.ts',
  'src/sandbox702/pitch/subharmonic-lift.ts',
  'src/sandbox702/pitch/period-gain.ts',
  'src/sandbox702/pitch/odd-comb.ts',
  'src/sandbox702/pitchline/f1-source.ts',
  'src/sandbox702/pitchline/buildContour.ts',
  'src/sandbox702/pitchline/ab-variant.ts',
  'src/sandbox702/pitchline/dev-diagnostics.ts',
  'src/sandbox702/pitchline/contract.ts',
  'src/components/pitchviz/useLivePitchFeed.ts',
  'src/components/pitchviz/reference-line-feed.ts',
];
const sourceShas = {};
for (const rel of SRC_FILES) sourceShas[rel] = sha(fs.readFileSync(path.join(ROOT, rel)));
const servedShas = {};
for (const rel of SRC_FILES) {
  const t = await (await fetch(`${BASE}/beLive/${rel}`)).text();
  servedShas[rel] = shaStr(t);
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/reports/quality-gate/syn/manifest.json'), 'utf8'));
const manifestById = Object.fromEntries(manifest.cases.map((c) => [c.id, c]));
const truthById = Object.fromEntries(CASES.map((c) => [c, JSON.parse(fs.readFileSync(
  path.join(ROOT, `team-m/reports/quality-gate/syn/truth/${c}.truth.json`), 'utf8'))]));

// served upcoming-notes.ts: locate stabilizeFrames body line for CDP breakpoint counter
const servedUp = await (await fetch(`${BASE}/beLive/src/sandbox702/upcoming-notes.ts`)).text();
const upLines = servedUp.split('\n');
const declLine = upLines.findIndex((l) => l.includes('export function stabilizeFrames'));
let bodyLine = declLine + 1;
while (bodyLine < upLines.length && !upLines[bodyLine].includes('frames.map')) bodyLine++;
const bodyLineText = upLines[bodyLine];

const treeBefore = treeSnap();
fs.mkdirSync(OUT, { recursive: true });
const assertFails = [];

async function attemptCase(browser, armId, arm, cid, trackId) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  await page.addInitScript(() => {
    window.__e2e7ReadyEvents = 0;
    window.addEventListener('belive:track-urls-ready', () => { window.__e2e7ReadyEvents = (window.__e2e7ReadyEvents || 0) + 1; });
  });
  await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1000);
  const ua = await page.evaluate(() => navigator.userAgent);

  let stabilizeHits = null; let pauseFns = []; let cdp = null; let hits = 0; const pf = [];
  if (arm.kind !== 'a4') {
    cdp = await ctx.newCDPSession(page);
    await cdp.send('Debugger.enable');
    cdp.on('Debugger.paused', (ev) => {
      hits++;
      try { pf.push((ev.callFrames && ev.callFrames[0] && ev.callFrames[0].functionName) || ''); } catch (e) {}
      cdp.send('Debugger.resume').catch(() => {});
    });
    await cdp.send('Debugger.setBreakpointByUrl', {
      urlRegex: '.*sandbox702/upcoming-notes\\.ts.*', lineNumber: bodyLine, columnNumber: 0,
    });
  }

  let res;
  if (arm.kind === 'a4') {
    res = await page.evaluate(async ({ caseId, reqOverride }) => {
      const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
      const dd = await import('/beLive/src/sandbox702/pitchline/dev-diagnostics.ts');
      const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
      up.clearVocalsFramesCache(); up.clearDecodedCache();
      const resp = await fetch(`/beLive/team-m/reports/quality-gate/syn/${caseId}.wav`);
      const buf = await resp.arrayBuffer();
      const wavSha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)))
        .map((b) => b.toString(16).padStart(2, '0')).join('');
      const blobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      const reqOpts = { chunkSec: 0.25, ...reqOverride };
      const t0 = performance.now();
      const raw = await up.analyzeVocalsFrames(blobUrl, reqOpts);
      const ms = Math.round(performance.now() - t0);
      return {
        rawJson: JSON.stringify(raw), wavSha256, wavBytes: buf.byteLength, ms,
        optsKey: up.analyzeOptionsKey(reqOpts), optsRequested: reqOpts,
        algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null,
        devDiagnostics: dd.DEV_DIAGNOSTICS,
        locationSearch: location.search, href: location.href,
      };
    }, { caseId: cid, reqOverride: arm.override });
  } else {
    res = await page.evaluate(async ({ caseId, trackId, reqOverride }) => {
      const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
      const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
      const av = await import('/beLive/src/sandbox702/pitchline/ab-variant.ts');
      const dd = await import('/beLive/src/sandbox702/pitchline/dev-diagnostics.ts');
      const cleared = {
        clearF1Source: typeof f1.clearF1Source === 'function',
        clearVocalsFramesCache: typeof up.clearVocalsFramesCache === 'function',
        clearDecodedCache: typeof up.clearDecodedCache === 'function',
      };
      f1.clearF1Source(); up.clearVocalsFramesCache(); up.clearDecodedCache();
      const resp = await fetch(`/beLive/team-m/reports/quality-gate/syn/${caseId}.wav`);
      const buf = await resp.arrayBuffer();
      const wavSha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)))
        .map((b) => b.toString(16).padStart(2, '0')).join('');
      const blobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      const reqOpts = { chunkSec: 0.25, ...reqOverride };
      const tRaw0 = performance.now();
      const raw = await up.analyzeVocalsFrames(blobUrl, reqOpts);
      const tRaw1 = performance.now();
      // effective opts as ensureF1Source builds them (f1-source.ts:142-152): octMode off, ...opts, octaveDipLift false
      const effectiveOpts = { octMode: 'off', ...reqOpts, octaveDipLift: false };
      const keyEffective = up.analyzeOptionsKey(effectiveOpts);
      const optsKeyRaw = up.analyzeOptionsKey(reqOpts);
      const tEns0 = performance.now();
      const src = await f1.ensureF1Source({ url: blobUrl, trackId, generation: 1, opts: reqOpts });
      const tEns1 = performance.now();
      const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
      return {
        rawJson: JSON.stringify(raw),
        framesJson: src ? JSON.stringify(src.frames) : null,
        contourJson: src ? JSON.stringify(src.contour) : null,
        identity: src ? src.identity : null,
        algorithmVersion: f1.F1_ALGORITHM_VERSION ?? null,
        variant, devDiagnostics: dd.DEV_DIAGNOSTICS,
        cleared, wavSha256, wavBytes: buf.byteLength,
        reqOpts, effectiveOpts, keyEffective, optsKeyRaw,
        locationSearch: location.search, href: location.href,
        ms: { raw: Math.round(tRaw1 - tRaw0), ensure: Math.round(tEns1 - tEns0) },
      };
    }, { caseId: cid, trackId, reqOverride: arm.override });
    stabilizeHits = hits; pauseFns = pf;
  }
  const readyEvents = await page.evaluate(() => window.__e2e7ReadyEvents || 0).catch(() => null);
  await cdp?.send('Debugger.disable').catch(() => {});
  await ctx.close().catch(() => {});
  return { res, ua, stabilizeHits, pauseFns, readyEvents, pageErrors, consoleErrors };
}

for (const armId of ARMS) {
  const arm = { ...(ARM_DEF[armId] || {}), kind: armId === 'A4' ? 'a4' : 'e2' };
  if (!arm.id) { assertFails.push(`unknown arm ${armId}`); continue; }
  const armOut = armId === 'A4' ? path.join(OUT, 'a4') : path.join(OUT, 'e2', armId);
  fs.mkdirSync(armOut, { recursive: true });
  const runMeta = {
    runner: 'e2_capture.mjs', scriptSha: SCRIPT_SHA, runId: RUN_ID, arm,
    tree: { before: treeBefore, after: null },
    startedAt: new Date().toISOString(), endedAt: null,
    sourceShas, servedShas,
    servedEqualSource: Object.fromEntries(SRC_FILES.map((r) => [r, servedShas[r] === sourceShas[r]])),
    freshBrowserPerArm: true, freshContextPerCase: true,
    breakpoint: { urlRegex: '.*sandbox702/upcoming-notes\\.ts.*', lineNumber: bodyLine, lineText: bodyLineText, declLine0: declLine },
    cases: {}, asserts: {},
  };
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const cid of CASES) {
    const trackId = `e2e7-${armId}-${cid}-${RUN_ID}`;
    let attempt = null;
    let attempts = 0;
    for (let a = 1; a <= 3; a++) {
      attempts = a;
      try {
        attempt = await attemptCase(browser, armId, arm, cid, trackId);
        if (arm.kind === 'e2' && (!attempt.res.framesJson || !attempt.res.contourJson)) throw new Error('ensureF1Source null');
        break;
      } catch (e) {
        console.error(`retry ${armId}/${cid} attempt ${a}: ${String(e).slice(0, 200)}`);
        attempt = null;
        if (a < 3) await new Promise((r) => setTimeout(r, 1500));
      }
    }
    if (!attempt) {
      assertFails.push(`${armId}/${cid}: 3 attempts failed`);
      runMeta.cases[cid] = { error: '3 attempts failed' };
      continue;
    }
    const { res, ua, stabilizeHits, pauseFns, readyEvents, pageErrors, consoleErrors } = attempt;
    const truthN = truthById[cid].frames.length;
    const wavShaExpected = manifestById[cid] ? manifestById[cid].wavSha256 : null;
    const d = path.join(armOut, cid);
    fs.mkdirSync(d, { recursive: true });

    if (arm.kind === 'a4') {
      fs.writeFileSync(path.join(d, 'deepest-raw.json'), res.rawJson);
      const rows = JSON.parse(res.rawJson);
      const parts = res.optsKey.split('|');
      const checks = {
        wavShaOk: res.wavSha256 === wavShaExpected,
        framesLenEqTruth: rows.length === truthN,
        locationSearchEmpty: res.locationSearch === '',
        optsKeyHarm0: parts[4] === 'harm0',
        optsKeyTolerance0: parts[11] === '0',
        optsKeyOctModeOff: parts[3] === 'off',
        optsKeyDip0: parts[20] === 'dip0',
      };
      for (const [k, ok] of Object.entries(checks)) if (!ok) assertFails.push(`${armId}/${cid}: ${k}`);
      const meta = {
        case: cid, arm: armId, layer: arm.layer, runId: RUN_ID, trackId: null, generation: null,
        desc: arm.desc, attempts,
        optsRequested: res.optsRequested, optsKey: res.optsKey, optsKeyParts: parts,
        urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
        devDiagnostics: res.devDiagnostics, algorithmVersion: res.algorithmVersion,
        freshBrowserPerArm: true, freshContextPerCase: true, ua,
        wavSha256: res.wavSha256, wavShaExpected, wavBytes: res.wavBytes,
        framesLen: rows.length, truthFrames: truthN, ms: { raw: res.ms },
        asserts: checks, pageErrors, consoleErrors,
        sha256: { 'deepest-raw.json': shaStr(res.rawJson) },
      };
      fs.writeFileSync(path.join(d, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
      runMeta.cases[cid] = meta;
      console.log(armId, cid, 'raw', rows.length, 'optsKey', res.optsKey, 'harm0', checks.optsKeyHarm0,
        'tol0', checks.optsKeyTolerance0, 'ms', res.ms, 'att', attempts, 'err', pageErrors.length);
      continue;
    }

    const frames = JSON.parse(res.framesJson);
    const contour = JSON.parse(res.contourJson);
    const identity = res.identity || {};
    const parts = (identity.optionsKey || '').split('|');
    const keyExpected = (armId === 'A1') ? { idx: 4, val: 'harm0' }
      : (armId === 'A2') ? { idx: 11, val: '0.05' }
        : { idx: 11, val: '0.07' };
    const a = {
      wavShaOk: res.wavSha256 === wavShaExpected,
      framesLenEqPointsLen: frames.length === (contour.points ? contour.points.length : -1),
      pointsLenEqTruthFrames: contour.points ? contour.points.length === truthN : false,
      identitySampleRate: identity.sampleRateHz === 48000,
      identityHop: identity.hopSamples === 1024,
      identityFrameSize: identity.frameSize === 2048,
      identityGeneration: identity.generation === 1,
      variantY: res.variant === 'Y',
      locationSearchEmpty: res.locationSearch === '',
      clearedAll: res.cleared.clearF1Source === true && res.cleared.clearVocalsFramesCache === true && res.cleared.clearDecodedCache === true,
      optionsKeyMatchesEffective: identity.optionsKey === res.keyEffective,
      optionsKeyMatchesRaw: identity.optionsKey === res.optsKeyRaw,
      overrideApplied: parts[keyExpected.idx] === keyExpected.val,
      optModeOctOff: parts[3] === 'off',
      optDip0: parts[20] === 'dip0',
      stabilizeHitsOne: stabilizeHits === 1,
      pauseFunctionsStabilize: pauseFns.length === 1 && pauseFns[0] === 'stabilizeFrames',
      readyEventsZero: readyEvents === 0,
    };
    for (const [k, ok] of Object.entries(a)) if (!ok) assertFails.push(`${armId}/${cid}: assert ${k} failed`);
    fs.writeFileSync(path.join(d, 'raw-frames.json'), res.rawJson);
    fs.writeFileSync(path.join(d, 'f1-frames.json'), res.framesJson);
    fs.writeFileSync(path.join(d, 'f1-contour.json'), res.contourJson);
    const meta = {
      case: cid, arm: armId, layer: arm.layer, runId: RUN_ID, trackId, generation: 1,
      desc: arm.desc, attempts,
      optsRequested: res.reqOpts, optsEffective: res.effectiveOpts,
      optionsKey: identity.optionsKey || null, optionsKeyParts: parts,
      optionsKeyExpected: keyExpected,
      overrideCheck: { index: keyExpected.idx, expected: keyExpected.val, actual: parts[keyExpected.idx], ok: a.overrideApplied },
      urlFlags: { search: res.locationSearch, href: res.href, octmode: null, variant: null },
      algorithmVersion: res.algorithmVersion, variant: res.variant, devDiagnostics: res.devDiagnostics,
      identity, identityKeys: identity ? Object.keys(identity) : null,
      identityHasContentHash: Object.prototype.hasOwnProperty.call(identity, 'contentHash'),
      identityHasAlgorithmVersion: Object.prototype.hasOwnProperty.call(identity, 'algorithmVersion'),
      cleared: res.cleared, freshBrowserPerArm: true, freshContextPerCase: true, ua,
      rawLen: JSON.parse(res.rawJson).length, framesLen: frames.length,
      pointsLen: contour.points ? contour.points.length : null,
      segmentsLen: contour.segments ? contour.segments.length : null,
      notesLen: contour.notes ? contour.notes.length : null,
      truthFrames: truthN, wavSha256: res.wavSha256, wavShaExpected, wavShaOk: a.wavShaOk,
      ms: res.ms, rawBeforeEnsure: true,
      stabilizeHits, pauseFunctions: pauseFns, readyEvents,
      asserts: a, pageErrors, consoleErrors,
      sha256: {
        'raw-frames.json': shaStr(res.rawJson),
        'f1-frames.json': shaStr(res.framesJson),
        'f1-contour.json': shaStr(res.contourJson),
      },
    };
    fs.writeFileSync(path.join(d, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
    runMeta.cases[cid] = meta;
    console.log(armId, cid, 'raw', meta.rawLen, 'frames', frames.length, 'pts', meta.pointsLen,
      'seg', meta.segmentsLen, 'note', meta.notesLen, 'stabHits', stabilizeHits, 'pause', pauseFns[0],
      'key', identity.optionsKey, 'override', parts[keyExpected.idx], 'variant', res.variant,
      'alg', res.algorithmVersion, 'wavOk', a.wavShaOk, 'ms', JSON.stringify(res.ms), 'att', attempts, 'err', pageErrors.length);
  }
  await browser.close().catch(() => {});
  runMeta.tree.after = treeSnap();
  runMeta.endedAt = new Date().toISOString();
  const vals = Object.values(runMeta.cases).filter((m) => m && m.asserts && !m.error);
  const a4vals = Object.values(runMeta.cases).filter((m) => m && m.asserts && m.sha256 && m.sha256['deepest-raw.json']);
  runMeta.asserts = {
    cases: vals.length + (arm.kind === 'a4' ? 0 : 0),
    a4Cases: arm.kind === 'a4' ? a4vals.length : null,
    wavSha: [...vals, ...a4vals].filter((m) => m.asserts.wavShaOk).length,
    overrideApplied: arm.kind === 'e2' ? vals.filter((m) => m.asserts.overrideApplied).length : null,
    a4OptsKey: arm.kind === 'a4' ? a4vals.filter((m) => m.asserts.optsKeyHarm0 && m.asserts.optsKeyTolerance0).length : null,
    stabilizeHitsOne: arm.kind === 'e2' ? vals.filter((m) => m.asserts.stabilizeHitsOne).length : null,
    pauseFunctionsStabilize: arm.kind === 'e2' ? vals.filter((m) => m.asserts.pauseFunctionsStabilize).length : null,
    allPassed: assertFails.length === 0,
    failures: [...assertFails],
  };
  fs.writeFileSync(path.join(armOut, `run-${armId}.json`), JSON.stringify(runMeta, null, 1) + '\n');
}

console.log('done E2 capture; scriptSha=', SCRIPT_SHA.slice(0, 16), 'runId=', RUN_ID, 'assertFailures=', assertFails.length);
if (assertFails.length) { console.error('ASSERT FAILURES:', assertFails.join(' | ')); process.exitCode = 1; }
