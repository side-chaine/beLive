// 006 · QG F1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · DESIGN v0.2 · R1 (Chrome, primary) — CANONICAL RERUN
// Playwright headless Chromium, dev app http://localhost:3000/beLive/ , served dev modules as-is (no product edits).
// Per case: fresh browser context (clean module realm); explicit clearF1Source()/clearVocalsFramesCache()/clearDecodedCache();
// unique trackId f1rt-<SYN-xx>-<runId>, generation:1, opts {chunkSec:0.25};
// CALL ORDER: fetch WAV -> analyzeVocalsFrames(blobUrl,{chunkSec:0.25}) [RAW, BEFORE ensureF1Source] ->
//             ensureF1Source #1 -> ensureF1Source #2 (same args, cache-check: same object, no extra stabilize pause).
// stabilizeFrames call counter: CDP breakpoint in served upcoming-notes.ts (body line) — expected 1/case.
// Provenance: scriptSha (== sha256 of this file), tree snapshot (branch/head/dirty/src porcelain) before+after,
//             pageUrl/locationSearch/UA, served vs source SHA separately, D1 base comparison (only 3 modules have D1 base).
// Mechanical asserts per case: wavSha256 == manifest, rawLen==framesLen==pointsLen==manifest.frames, stabilizeHits==1,
//             pauseFunctions==['stabilizeFrames'], cacheCheckSameObject, keysEqual, identity 48000/1024/2048/gen1/Y,
//             trackUrlsReady null, belive:track-urls-ready events==0.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const DIR = path.dirname(SCRIPT_PATH);
const OUT = path.join(DIR, 'out');
const ROOT = path.resolve(DIR, '../../../..');
const BASE = 'http://localhost:3000';
const ALL = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);
const ONLY = process.env.F1RT_CASES ? process.env.F1RT_CASES.split(',') : null;
const CASES = ONLY ? ALL.filter((c) => ONLY.includes(c)) : ALL;
const RUN_ID = process.env.F1RT_RUN_ID || '20261216b';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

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
for (const rel of SRC_FILES) sourceShas[rel] = sha(fs.readFileSync(path.join(ROOT, rel)));

const servedShas = {};
for (const rel of SRC_FILES) {
  const t = await (await fetch(`${BASE}/beLive/${rel}`)).text();
  servedShas[rel] = sha(Buffer.from(t, 'utf8'));
}

// D1 base: only the 3 modules recorded in Phase 3a D1 (syn/out/capture-run.json servedShas)
const d1Doc = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'syn', 'out', 'capture-run.json'), 'utf8'));
const d1Map = d1Doc.servedShas || {};
const d1Comparison = {};
const d1BaseModules = [];
const d1MatchModules = [];
const d1NoBaseModules = [];
for (const rel of SRC_FILES) {
  const base = path.basename(rel);
  if (Object.prototype.hasOwnProperty.call(d1Map, base)) {
    const match = servedShas[rel] === d1Map[base];
    d1Comparison[rel] = { d1Base: true, expected: d1Map[base], match };
    d1BaseModules.push(rel);
    if (match) d1MatchModules.push(rel);
  } else {
    d1Comparison[rel] = { d1Base: false, note: 'no D1 base' };
    d1NoBaseModules.push(rel);
  }
}

// served upcoming-notes.ts: locate stabilizeFrames body line for the CDP breakpoint counter
const servedUp = await (await fetch(`${BASE}/beLive/src/sandbox702/upcoming-notes.ts`)).text();
const upLines = servedUp.split('\n');
let declLine = upLines.findIndex((l) => l.includes('export function stabilizeFrames'));
let bodyLine = declLine + 1;
while (bodyLine < upLines.length && !upLines[bodyLine].includes('frames.map')) bodyLine++;
const bodyLineText = upLines[bodyLine];

const manifest = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'syn', 'manifest.json'), 'utf8'));
const manifestById = Object.fromEntries(manifest.cases.map((c) => [c.id, c]));

const treeBefore = treeSnap();
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const runMeta = {
  runner: 'r1_capture.mjs',
  script: 'r1_capture.mjs',
  scriptSha: SCRIPT_SHA,
  runId: RUN_ID,
  tree: { before: treeBefore, after: null },
  startedAt: new Date().toISOString(),
  endedAt: null,
  ua: null,
  pageUrl: null,
  locationSearch: null,
  callOrder: [
    'page.goto http://localhost:3000/beLive/ (fresh browser context)',
    'import served modules (upcoming-notes, f1-source, ab-variant, dev-diagnostics)',
    'clearF1Source() + clearVocalsFramesCache() + clearDecodedCache()',
    'fetch SYN WAV -> Blob URL (+ sha256 in page)',
    'analyzeVocalsFrames(blobUrl, {chunkSec:0.25})  [RAW, BEFORE ensureF1Source]',
    'ensureF1Source({url: blobUrl, trackId, generation:1, opts:{chunkSec:0.25}})  [#1]',
    'ensureF1Source(same args)  [#2 cache-check: same object, no new stabilize pause]',
  ],
  rawBeforeEnsure: true,
  breakpoint: { urlRegex: '.*sandbox702/upcoming-notes\\.ts.*', lineNumber: bodyLine, lineText: bodyLineText, declLine0: declLine },
  servedShas,
  sourceShas,
  d1: {
    base: 'team-m/reports/quality-gate/syn/out/capture-run.json servedShas',
    baseModules: d1BaseModules, matchModules: d1MatchModules, noBaseModules: d1NoBaseModules,
    comparison: d1Comparison,
    counts: { total: SRC_FILES.length, withD1Base: d1BaseModules.length, matched: d1MatchModules.length, noBase: d1NoBaseModules.length },
  },
  cases: {},
  asserts: {},
};
const toRun = ONLY ? CASES.filter((c) => ONLY.includes(c)) : CASES;
const assertFails = [];

for (const cid of toRun) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  // count belive:track-urls-ready events for the whole page lifetime (listener installed before app scripts)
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

  const trackId = `f1rt-${cid}-${RUN_ID}`;

  // ---- evaluate #1: fetch, clear, RAW (before ensure), ensureF1Source #1
  const res = await page.evaluate(async ({ caseId, trackId }) => {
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

    // RAW BEFORE ensureF1Source (R0 input)
    const tRaw0 = performance.now();
    const raw = await up.analyzeVocalsFrames(blobUrl, { chunkSec: 0.25 });
    const tRaw1 = performance.now();

    const keys = {
      raw: up.analyzeOptionsKey({ chunkSec: 0.25 }),
      ensure: up.analyzeOptionsKey({ octMode: 'off', chunkSec: 0.25, octaveDipLift: false }),
    };

    const tEns0 = performance.now();
    const src = await f1.ensureF1Source({ url: blobUrl, trackId, generation: 1, opts: { chunkSec: 0.25 } });
    const tEns1 = performance.now();

    // stash for cache-check evaluate #2 (same page/realm)
    window.__f1rt = { src, blobUrl };
    const variant = av.readAbVariant(dd.DEV_DIAGNOSTICS, new URLSearchParams(location.search));
    const identity = src ? src.identity : null;
    return {
      ok: !!src,
      cleared,
      keysEqual: keys.raw === keys.ensure,
      keys,
      wavBytes: buf.byteLength,
      wavSha256,
      rawLen: raw.length,
      rawJson: JSON.stringify(raw),
      framesJson: src ? JSON.stringify(src.frames) : null,
      contourJson: src ? JSON.stringify(src.contour) : null,
      identity,
      identityKeys: identity ? Object.keys(identity) : null,
      identityHasContentHash: !!identity && Object.prototype.hasOwnProperty.call(identity, 'contentHash'),
      identityHasAlgorithmVersion: !!identity && Object.prototype.hasOwnProperty.call(identity, 'algorithmVersion'),
      counts: src ? {
        frames: src.frames.length,
        points: src.contour.points.length,
        segments: src.contour.segments.length,
        notes: src.contour.notes.length,
      } : null,
      variant,
      devDiagnostics: dd.DEV_DIAGNOSTICS,
      locationSearch: location.search,
      href: location.href,
      ms: { fetch: Math.round(tFetch - t0), raw: Math.round(tRaw1 - tRaw0), ensure: Math.round(tEns1 - tEns0) },
    };
  }, { caseId: cid, trackId });

  const hitsAfterEnsure = hits;

  // ---- evaluate #2: cache-check ensureF1Source (same args) + isolation observations
  const cache = await page.evaluate(async ({ trackId }) => {
    const f1 = await import('/beLive/src/sandbox702/pitchline/f1-source.ts');
    const st = window.__f1rt;
    const t0 = performance.now();
    const src2 = await f1.ensureF1Source({ url: st.blobUrl, trackId, generation: 1, opts: { chunkSec: 0.25 } });
    const t1 = performance.now();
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
              const db = req.result;
              const ver = db.version;
              const stores = Array.from(db.objectStoreNames);
              const counts = {};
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
      cacheSameObject: src2 === st.src,
      cacheSameContour: !!src2 && !!st.src && src2.contour === st.src.contour,
      cacheMs: Math.round(t1 - t0),
      trackUrlsReady: twr,
      trackUrlsReadyIsNull: twr === null,
      readyEvents: window.__f1rtReadyEvents || 0,
      idbDatabases,
      idbSummary,
      locationSearch: location.search,
    };
  }, { trackId });

  const hitsAfterCache = hits;
  const stabilizeHits = hitsAfterEnsure - hitsBefore;
  const pauseFnsDuring = pauseFns.slice(pauseFnsBefore);
  const cacheExtraPauses = hitsAfterCache - hitsAfterEnsure;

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

  // ---- mechanical asserts (fail loudly, recorded)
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
    cacheSameObject: cache.cacheSameObject === true,
    cacheSameContour: cache.cacheSameContour === true,
    cacheExtraPausesZero: cacheExtraPauses === 0,
    trackUrlsReadyNull: cache.trackUrlsReadyIsNull === true,
    readyEventsZero: cache.readyEvents === 0,
    identityNoContentHash: res.identityHasContentHash === false,
    identityNoAlgorithmVersion: res.identityHasAlgorithmVersion === false,
  };
  for (const [k, ok] of Object.entries(a)) if (!ok) assertFails.push(`${cid}: assert ${k} failed`);

  const d = path.join(OUT, cid);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'raw-frames.json'), res.rawJson);
  fs.writeFileSync(path.join(d, 'f1-frames.json'), res.framesJson);
  fs.writeFileSync(path.join(d, 'f1-contour.json'), res.contourJson);

  const meta = {
    case: cid,
    runId: RUN_ID,
    trackId,
    generation: 1,
    opts: { chunkSec: 0.25 },
    optionsKey: identity.optionsKey || null,
    variant: res.variant,
    devDiagnostics: res.devDiagnostics,
    ua,
    pageUrl: res.href,
    locationSearch: res.locationSearch,
    freshContext: true,
    identity,
    identityKeys: res.identityKeys,
    identityHasContentHash: res.identityHasContentHash,
    identityHasAlgorithmVersion: res.identityHasAlgorithmVersion,
    keysEqual: res.keysEqual,
    keys: res.keys,
    cleared: res.cleared,
    rawLen: res.rawLen,
    framesLen: frames.length,
    pointsLen: contour.points ? contour.points.length : null,
    segmentsLen: contour.segments ? contour.segments.length : null,
    notesLen: contour.notes ? contour.notes.length : null,
    truthFrames,
    countsOk: a.rawLenEqFramesLen && a.framesLenEqPointsLen && a.pointsLenEqTruthFrames,
    wavBytes: res.wavBytes,
    wavSha256: res.wavSha256,
    wavShaExpected: wavShaExpected,
    wavShaOk: a.wavShaOk,
    ms: { fetch: res.ms.fetch, raw: res.ms.raw, ensure: res.ms.ensure, cacheCheck: cache.cacheMs },
    order: ['fetch', 'raw (analyzeVocalsFrames, BEFORE ensureF1Source)', 'ensureF1Source #1', 'ensureF1Source #2 (cache-check)'],
    rawBeforeEnsure: true,
    stabilizeHits,
    pauseFunctions: pauseFnsDuring,
    stabilizeHitsOk: a.stabilizeHitsOne && a.pauseFunctionsStabilize,
    cacheCheckSameObject: cache.cacheSameObject,
    cacheCheckSameContour: cache.cacheSameContour,
    cacheCheckExtraPauses: cacheExtraPauses,
    trackUrlsReady: cache.trackUrlsReady,
    trackUrlsReadyIsNull: cache.trackUrlsReadyIsNull,
    readyEvents: cache.readyEvents,
    idbDatabases: cache.idbDatabases,
    idbSummary: cache.idbSummary,
    idbTotalRecords: Array.isArray(cache.idbSummary) ? cache.idbSummary.reduce((acc, x) => acc + Object.values(x.counts || {}).reduce((a, b) => a + (typeof b === 'number' && b > 0 ? b : 0), 0), 0) : null,
    precompute: {
      snapshot: null,
      note: 'installF1Precompute() reads window.__belive.trackUrlsReady at install (f1-precompute.service.ts:257-263, readReadySnapshot :85-90); fresh context: trackUrlsReady null (never set), 0 belive:track-urls-ready events, IDB databases listed in idbDatabases -> persistent F1 cache not read',
    },
    asserts: a,
    pageErrors,
    consoleErrors,
    sha256: {
      'raw-frames.json': sha(res.rawJson),
      'f1-frames.json': sha(res.framesJson),
      'f1-contour.json': sha(res.contourJson),
    },
  };
  fs.writeFileSync(path.join(d, 'call-meta.json'), JSON.stringify(meta, null, 1) + '\n');
  runMeta.cases[cid] = meta;
  console.log(cid, 'raw', res.rawLen, 'frames', frames.length, 'pts', contour.points.length,
    'segs', contour.segments.length, 'notes', contour.notes.length,
    'ms', JSON.stringify(meta.ms), 'stabHits', stabilizeHits, 'cacheSame', cache.cacheSameObject,
    'keysEq', res.keysEqual, 'variant', res.variant, 'wavOk', a.wavShaOk, 'readyEv', cache.readyEvents, 'idb', JSON.stringify(cache.idbDatabases), 'err', pageErrors.length);
}

if (!runMeta.ua) runMeta.ua = null;
runMeta.pageUrl = Object.values(runMeta.cases)[0] ? Object.values(runMeta.cases)[0].pageUrl : null;
runMeta.locationSearch = Object.values(runMeta.cases)[0] ? Object.values(runMeta.cases)[0].locationSearch : null;
runMeta.tree.after = treeSnap();
runMeta.endedAt = new Date().toISOString();
const all_case_meta = Object.values(runMeta.cases).filter((m) => m && m.asserts);
runMeta.asserts = {
  cases: all_case_meta.length,
  wavSha12: all_case_meta.filter((m) => m.asserts.wavShaOk).length,
  countsOk: all_case_meta.filter((m) => m.asserts.rawLenEqFramesLen && m.asserts.framesLenEqPointsLen && m.asserts.pointsLenEqTruthFrames).length,
  stabilizeHitsOne: all_case_meta.filter((m) => m.asserts.stabilizeHitsOne).length,
  pauseFunctions: all_case_meta.filter((m) => m.asserts.pauseFunctionsStabilize).length,
  cacheSameObject: all_case_meta.filter((m) => m.asserts.cacheSameObject).length,
  keysEqual: all_case_meta.filter((m) => m.asserts.keysEqual).length,
  trackUrlsReadyNull: all_case_meta.filter((m) => m.asserts.trackUrlsReadyNull).length,
  readyEventsZero: all_case_meta.filter((m) => m.asserts.readyEventsZero).length,
  allPassed: assertFails.length === 0 && toRun.length === all_case_meta.length,
  failures: assertFails,
};
fs.writeFileSync(path.join(OUT, 'r1-run.json'), JSON.stringify(runMeta, null, 1) + '\n');
await browser.close();
console.log('done R1 canonical; scriptSha=', SCRIPT_SHA.slice(0, 16), 'runId=', RUN_ID, 'assertFailures=', assertFails.length);
if (assertFails.length) { console.error('ASSERT FAILURES:', assertFails.join(' | ')); process.exitCode = 1; }
