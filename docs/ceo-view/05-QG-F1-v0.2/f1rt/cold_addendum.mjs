// 006 · F1 runtime known-truth validation · COLD-CONTEXT ADDENDUM (condition 1 / 702_1 verify §5.5)
// Fresh browser context per SYN case, NO raw pre-call: ONLY ensureF1Source({url: blobUrl, trackId: f1rt-cold-SYN-xx-<runId>,
// generation: 1, opts:{chunkSec:0.25}}) — inside ensure decodeVocals + analyzeVocalsFrames really execute (caches empty).
// After ensure: analyzeVocalsFrames(blobUrl,{chunkSec:0.25}) is a cache hit returning the frames ensure computed -> save as raw;
// compare SHA with warm-rerun raw/frames/contour (out/SYN-xx/...). CDP breakpoint counts stabilizeFrames (expect 1).
// Writes out/cold/SYN-xx/{raw-frames,f1-frames,f1-contour,call-meta}.json and out/cold/cold-run.json.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const DIR = path.dirname(SCRIPT_PATH);
const OUT = path.join(DIR, 'out');
const COLD = path.join(OUT, 'cold');
const ROOT = path.resolve(DIR, '../../../..');
const BASE = 'http://localhost:3000';
const ALL = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);
const ONLY = process.env.F1RT_CASES ? process.env.F1RT_CASES.split(',') : null;
const CASES = ONLY ? ALL.filter((c) => ONLY.includes(c)) : ALL;
const RUN_ID = process.env.F1RT_COLD_RUN_ID || '20261216c';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const SCRIPT_SHA = sha(fs.readFileSync(SCRIPT_PATH));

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
for (const rel of SRC_FILES) sourceShas[rel] = shaFile(path.join(ROOT, rel));
const servedShas = {};
for (const rel of SRC_FILES) {
  const t = await (await fetch(`${BASE}/beLive/${rel}`)).text();
  servedShas[rel] = sha(Buffer.from(t, 'utf8'));
}

// served upcoming-notes.ts: locate stabilizeFrames body line for CDP breakpoint
const servedUp = await (await fetch(`${BASE}/beLive/src/sandbox702/upcoming-notes.ts`)).text();
const upLines = servedUp.split('\n');
let declLine = upLines.findIndex((l) => l.includes('export function stabilizeFrames'));
let bodyLine = declLine + 1;
while (bodyLine < upLines.length && !upLines[bodyLine].includes('frames.map')) bodyLine++;
const bodyLineText = upLines[bodyLine];

const manifest = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'syn', 'manifest.json'), 'utf8'));
const manifestById = Object.fromEntries(manifest.cases.map((c) => [c.id, c]));

const treeBefore = treeSnap();
fs.mkdirSync(COLD, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const runMeta = {
  runner: 'cold_addendum.mjs',
  script: 'cold_addendum.mjs',
  scriptSha: SCRIPT_SHA,
  runId: RUN_ID,
  tree: { before: treeBefore, after: null },
  startedAt: new Date().toISOString(),
  endedAt: null,
  ua: null, pageUrl: null, locationSearch: null,
  callOrder: [
    'page.goto http://localhost:3000/beLive/ (fresh browser context, NO raw pre-call)',
    'import served modules (upcoming-notes, f1-source, ab-variant, dev-diagnostics)',
    'clearF1Source() + clearVocalsFramesCache() + clearDecodedCache() (caches are empty anyway)',
    'fetch SYN WAV -> Blob URL (+ sha256 in page)',
    'ensureF1Source({url: blobUrl, trackId: f1rt-cold-SYN-xx-<runId>, generation:1, opts:{chunkSec:0.25}})  [ONLY call; inside: decodeVocals(cold decode) -> analyzeVocalsFrames(cold analyze) -> stabilizeFrames -> buildF1Source/buildContour]',
    'analyzeVocalsFrames(blobUrl,{chunkSec:0.25}) AFTER ensure [cache-hit of the frames ensure computed -> saved as raw-frames.json]',
  ],
  rawBeforeEnsure: false,
  coldContext: true,
  breakpoint: { urlRegex: '.*sandbox702/upcoming-notes\\.ts.*', lineNumber: bodyLine, lineText: bodyLineText, declLine0: declLine },
  servedShas, sourceShas,
  cases: {}, asserts: {},
};
const toRun = ONLY ? CASES.filter((c) => ONLY.includes(c)) : CASES;
const assertFails = [];

for (const cid of toRun) {
  // warm SHAs (from canonical warm run artifacts, out/SYN-xx/)
  const warmRawSha = shaFile(path.join(OUT, cid, 'raw-frames.json'));
  const warmFramesSha = shaFile(path.join(OUT, cid, 'f1-frames.json'));
  const warmContourSha = shaFile(path.join(OUT, cid, 'f1-contour.json'));

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  await page.addInitScript(() => {
    window.__f1rtReadyEvents = 0;
    window.addEventListener('belive:track-urls-ready', () => { window.__f1rtReadyEvents = (window.__f1rtReadyEvents || 0) + 1; });
  });
  await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1000);
  const ua = await page.evaluate(() => navigator.userAgent);
  if (!runMeta.ua) runMeta.ua = ua;
  const pageUrl = page.url();

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Debugger.enable');
  let hits = 0;
  const pauseFns = [];
  cdp.on('Debugger.paused', (ev) => {
    hits++;
    try { pauseFns.push((ev.callFrames && ev.callFrames[0] && ev.callFrames[0].functionName) || ''); } catch (e) {}
    cdp.send('Debugger.resume').catch(() => {});
  });
  const bp = await cdp.send('Debugger.setBreakpointByUrl', {
    urlRegex: '.*sandbox702/upcoming-notes\\.ts.*', lineNumber: bodyLine, columnNumber: 0,
  });
  const hitsBefore = hits;
  const pauseFnsBefore = pauseFns.length;

  const trackId = `f1rt-cold-${cid}-${RUN_ID}`;

  let res = null;
  let evalAttempts = 0;
  for (;;) {
    evalAttempts++;
    try {
      res = await page.evaluate(async ({ caseId, trackId }) => {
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

    const t0 = performance.now();
    const resp = await fetch(`/beLive/team-m/reports/quality-gate/syn/${caseId}.wav`);
    const buf = await resp.arrayBuffer();
    const wavSha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)))
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    const blobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    const tFetch = performance.now();

    // ONLY call: ensureF1Source on cold caches (no raw pre-call) -> decodeVocals + analyzeVocalsFrames + stabilizeFrames + buildContour
    const tEns0 = performance.now();
    const src = await f1.ensureF1Source({ url: blobUrl, trackId, generation: 1, opts: { chunkSec: 0.25 } });
    const tEns1 = performance.now();

    // AFTER ensure: analyzeVocalsFrames must be a cache-hit of the frames ensure computed (same optsKey)
    const tRaw0 = performance.now();
    const raw = await up.analyzeVocalsFrames(blobUrl, { chunkSec: 0.25 });
    const tRaw1 = performance.now();

    const keys = {
      raw: up.analyzeOptionsKey({ chunkSec: 0.25 }),
      ensure: up.analyzeOptionsKey({ octMode: 'off', chunkSec: 0.25, octaveDipLift: false }),
    };
    const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
    const identity = src ? src.identity : null;

    const belive = window.__belive || null;
    let idbDatabases = 'no-api';
    let idbSummary = null;
    try {
      if (typeof indexedDB.databases === 'function') {
        const dbs = await indexedDB.databases();
        idbDatabases = dbs.map((d) => d.name);
        idbSummary = [];
        for (const d of dbs) {
          const info = await new Promise((resolve) => {
            const req = indexedDB.open(d.name);
            req.onerror = () => resolve({ name: d.name, error: 'open-error' });
            req.onsuccess = () => {
              const db = req.result; const ver = db.version;
              const stores = Array.from(db.objectStoreNames); const counts = {};
              if (!stores.length) { db.close(); resolve({ name: d.name, version: ver, stores, counts }); return; }
              let pending = stores.length;
              try {
                const tx = db.transaction(stores, 'readonly');
                for (const s of stores) {
                  const creq = tx.objectStore(s).count();
                  creq.onsuccess = () => { counts[s] = creq.result; if (--pending === 0) { db.close(); resolve({ name: d.name, version: ver, stores, counts }); } };
                  creq.onerror = () => { counts[s] = -1; if (--pending === 0) { db.close(); resolve({ name: d.name, version: ver, stores, counts }); } };
                }
              } catch (e) { db.close(); resolve({ name: d.name, version: ver, stores, counts, error: String(e).slice(0, 60) }); }
            };
          });
          idbSummary.push(info);
        }
      }
    } catch (e) { idbDatabases = ['ERR ' + String(e).slice(0, 60)]; }
    const twr = (belive && belive.trackUrlsReady != null) ? belive.trackUrlsReady : null;
    return {
      ok: !!src,
      cleared,
      keysEqual: keys.raw === keys.ensure, keys,
      wavBytes: buf.byteLength, wavSha256,
      rawLen: raw.length,
      rawJson: JSON.stringify(raw),
      framesJson: src ? JSON.stringify(src.frames) : null,
      contourJson: src ? JSON.stringify(src.contour) : null,
      identity, identityKeys: identity ? Object.keys(identity) : null,
      identityHasContentHash: !!identity && Object.prototype.hasOwnProperty.call(identity, 'contentHash'),
      identityHasAlgorithmVersion: !!identity && Object.prototype.hasOwnProperty.call(identity, 'algorithmVersion'),
      counts: src ? { frames: src.frames.length, points: src.contour.points.length, segments: src.contour.segments.length, notes: src.contour.notes.length } : null,
      variant, devDiagnostics: dd.DEV_DIAGNOSTICS,
      locationSearch: location.search, href: location.href,
      trackUrlsReady: twr, trackUrlsReadyIsNull: twr === null,
      readyEvents: window.__f1rtReadyEvents || 0,
      idbDatabases, idbSummary,
      ms: {
        fetch: Math.round(tFetch - t0),
        ensure: Math.round(tEns1 - tEns0),
        rawAfterEnsure: Math.round(tRaw1 - tRaw0),
      },
    };
      }, { caseId: cid, trackId });
      break;
    } catch (e) {
      const msg = String(e && e.message ? e.message : e);
      if (evalAttempts < 4 && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(msg)) {
        console.log(cid, 'import-retry', evalAttempts, msg.slice(0, 140));
        await page.waitForTimeout(1500);
        await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(1200);
        continue;
      }
      throw e;
    }
  }

  const stabilizeHits = hits - hitsBefore;
  const pauseFnsDuring = pauseFns.slice(pauseFnsBefore);
  await cdp.send('Debugger.removeBreakpoint', { breakpointId: bp.breakpointId }).catch(() => {});
  await cdp.send('Debugger.disable').catch(() => {});
  await ctx.close().catch(() => {});

  if (!res.framesJson || !res.contourJson) {
    assertFails.push(`${cid}: ensureF1Source returned null`);
    runMeta.cases[cid] = { error: 'ensureF1Source null', rawLen: res.rawLen };
    console.log(cid, 'ERROR ensureF1Source null');
    continue;
  }

  const frames = JSON.parse(res.framesJson);
  const contour = JSON.parse(res.contourJson);
  const identity = res.identity || {};
  const truthFrames = manifestById[cid] ? manifestById[cid].frames : null;
  const wavShaExpected = manifestById[cid] ? manifestById[cid].wavSha256 : null;
  const coldRawSha = sha(Buffer.from(res.rawJson, 'utf8'));
  const coldFramesSha = sha(Buffer.from(res.framesJson, 'utf8'));
  const coldContourSha = sha(Buffer.from(res.contourJson, 'utf8'));

  const a = {
    wavShaOk: res.wavSha256 === wavShaExpected,
    rawLenEqFramesLen: res.rawLen === frames.length,
    framesLenEqPointsLen: frames.length === (contour.points ? contour.points.length : -1),
    pointsLenEqTruthFrames: contour.points ? contour.points.length === truthFrames : false,
    identitySampleRate: identity.sampleRateHz === 48000,
    identityHop: identity.hopSamples === 1024,
    identityFrameSize: identity.frameSize === 2048,
    identityGeneration: identity.generation === 1,
    variantY: res.variant === 'Y',
    locationSearchEmpty: res.locationSearch === '',
    keysEqual: res.keysEqual === true,
    clearedAll: res.cleared.clearF1Source === true && res.cleared.clearVocalsFramesCache === true && res.cleared.clearDecodedCache === true,
    stabilizeHitsOne: stabilizeHits === 1,
    pauseFunctionsStabilize: pauseFnsDuring.length === 1 && pauseFnsDuring[0] === 'stabilizeFrames',
    trackUrlsReadyNull: res.trackUrlsReadyIsNull === true,
    readyEventsZero: res.readyEvents === 0,
    identityNoContentHash: res.identityHasContentHash === false,
    identityNoAlgorithmVersion: res.identityHasAlgorithmVersion === false,
    rawShaColdEqWarm: coldRawSha === warmRawSha,
    framesShaColdEqWarm: coldFramesSha === warmFramesSha,
    contourShaColdEqWarm: coldContourSha === warmContourSha,
    rawAfterEnsureCacheHitFast: res.ms.rawAfterEnsure <= 5, // synchronous cache-hit — sanity (ms-rounded)
  };
  for (const [k, ok] of Object.entries(a)) if (!ok) assertFails.push(`${cid}: assert ${k} failed`);

  const d = path.join(COLD, cid);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'raw-frames.json'), res.rawJson);
  fs.writeFileSync(path.join(d, 'f1-frames.json'), res.framesJson);
  fs.writeFileSync(path.join(d, 'f1-contour.json'), res.contourJson);

  const meta = {
    case: cid,
    mode: 'cold-context addendum: fresh context, NO raw pre-call; only ensureF1Source; raw captured AFTER ensure (cache-hit)',
    runId: RUN_ID,
    trackId,
    generation: 1,
    opts: { chunkSec: 0.25 },
    optionsKey: identity.optionsKey || null,
    variant: res.variant,
    devDiagnostics: res.devDiagnostics,
    ua, pageUrl: res.href, locationSearch: res.locationSearch,
    freshContext: true,
    evalAttempts,
    identity, identityKeys: res.identityKeys,
    identityHasContentHash: res.identityHasContentHash,
    identityHasAlgorithmVersion: res.identityHasAlgorithmVersion,
    keysEqual: res.keysEqual, keys: res.keys,
    cleared: res.cleared,
    rawLen: res.rawLen, framesLen: frames.length,
    pointsLen: contour.points ? contour.points.length : null,
    segmentsLen: contour.segments ? contour.segments.length : null,
    notesLen: contour.notes ? contour.notes.length : null,
    truthFrames,
    wavBytes: res.wavBytes, wavSha256: res.wavSha256, wavShaExpected,
    wavShaOk: a.wavShaOk,
    ms: res.ms,
    order: ['fetch', 'ensureF1Source (ONLY call; decode+analyze+stabilize+contour, cold caches)', 'analyzeVocalsFrames AFTER ensure (cache-hit of frames ensure computed)'],
    rawBeforeEnsure: false, coldContext: true,
    stabilizeHits, pauseFunctions: pauseFnsDuring,
    stabilizeHitsOk: a.stabilizeHitsOne && a.pauseFunctionsStabilize,
    trackUrlsReady: res.trackUrlsReady, trackUrlsReadyIsNull: res.trackUrlsReadyIsNull,
    readyEvents: res.readyEvents,
    idbDatabases: res.idbDatabases, idbSummary: res.idbSummary,
    idbTotalRecords: Array.isArray(res.idbSummary) ? res.idbSummary.reduce((acc, x) => acc + Object.values(x.counts || {}).reduce((q, w) => q + (typeof w === 'number' && w > 0 ? w : 0), 0), 0) : null,
    precompute: { snapshot: null, note: 'installF1Precompute reads window.__belive.trackUrlsReady at install (f1-precompute.service.ts:257-263); fresh cold context: null; 0 belive:track-urls-ready events; IDB records 0' },
    asserts: a,
    pageErrors, consoleErrors,
    sha256: {
      'raw-frames.json': coldRawSha, 'f1-frames.json': coldFramesSha, 'f1-contour.json': coldContourSha,
    },
    warmSha: { raw: warmRawSha, frames: warmFramesSha, contour: warmContourSha },
    compareWarm: { rawShaEqual: a.rawShaColdEqWarm, framesShaEqual: a.framesShaColdEqWarm, contourShaEqual: a.contourShaColdEqWarm },
  };
  fs.writeFileSync(path.join(d, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
  runMeta.cases[cid] = meta;
  console.log(cid, 'raw', res.rawLen, 'frames', frames.length, 'pts', contour.points.length,
    'ms', JSON.stringify(res.ms), 'stabHits', stabilizeHits,
    'rawEqWarm', a.rawShaColdEqWarm, 'framesEqWarm', a.framesShaColdEqWarm, 'contourEqWarm', a.contourShaColdEqWarm,
    'readyEv', res.readyEvents, 'idbTot', meta.idbTotalRecords, 'wavOk', a.wavShaOk, 'err', pageErrors.length, 'conErr', consoleErrors.length);
}

runMeta.pageUrl = Object.values(runMeta.cases)[0] ? Object.values(runMeta.cases)[0].pageUrl : null;
runMeta.locationSearch = Object.values(runMeta.cases)[0] ? Object.values(runMeta.cases)[0].locationSearch : null;
runMeta.tree.after = treeSnap();
runMeta.endedAt = new Date().toISOString();
const cand = Object.values(runMeta.cases).filter((m) => m && m.asserts);
runMeta.asserts = {
  cases: cand.length,
  wavSha12: cand.filter((m) => m.asserts.wavShaOk).length,
  countsOk: cand.filter((m) => m.asserts.rawLenEqFramesLen && m.asserts.framesLenEqPointsLen && m.asserts.pointsLenEqTruthFrames).length,
  stabilizeHitsOne: cand.filter((m) => m.asserts.stabilizeHitsOne).length,
  pauseFunctions: cand.filter((m) => m.asserts.pauseFunctionsStabilize).length,
  rawShaColdEqWarm: cand.filter((m) => m.asserts.rawShaColdEqWarm).length,
  framesShaColdEqWarm: cand.filter((m) => m.asserts.framesShaColdEqWarm).length,
  contourShaColdEqWarm: cand.filter((m) => m.asserts.contourShaColdEqWarm).length,
  trackUrlsReadyNull: cand.filter((m) => m.asserts.trackUrlsReadyNull).length,
  readyEventsZero: cand.filter((m) => m.asserts.readyEventsZero).length,
  allPassed: assertFails.length === 0 && toRun.length === cand.length,
  failures: assertFails,
};
fs.writeFileSync(path.join(COLD, 'cold-run.json'), JSON.stringify(runMeta, null, 1) + '\n');
await browser.close();
console.log('done COLD addendum; scriptSha=', SCRIPT_SHA.slice(0, 16), 'runId=', RUN_ID, 'assertFailures=', assertFails.length);
if (assertFails.length) { console.error('ASSERT FAILURES:', assertFails.join(' | ')); process.exitCode = 1; }
