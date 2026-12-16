// 006 · SYN-01..12 · Chrome-runner capture (Playwright headless, dev app :3000)
// Same producer as Phase 3a: analyzeVocalsFrames(url, {chunkSec:0.25}) -> rows (layer-R);
// rows -> toOfflineFrames mapping (same as useLivePitchFeed.ts) -> applyReferenceLine(frames, 1000, LIVE_REFERENCE_OPTIONS) -> layer-L.
// No product code changes. WAVs are fetched from the Vite dev server (/beLive/team-m/reports/quality-gate/syn/SYN-xx.wav).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(DIR, 'out');
const BASE = 'http://localhost:3000';
const ALL_CASES = Array.from({ length: 12 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`);
const ONLY = process.env.SYN_CASES ? process.env.SYN_CASES.split(',') : null;
const CASES = ONLY ? ALL_CASES.filter((c) => ONLY.includes(c)) : ALL_CASES;
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 200)));
await page.goto(BASE + '/beLive/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(1500);

const ua = await page.evaluate(() => navigator.userAgent);
const servedShas = await page.evaluate(async () => {
  const files = {
    'upcoming-notes.ts': '/beLive/src/sandbox702/upcoming-notes.ts',
    'reference-line-feed.ts': '/beLive/src/components/pitchviz/reference-line-feed.ts',
    'useLivePitchFeed.ts': '/beLive/src/components/pitchviz/useLivePitchFeed.ts',
  };
  const out = {};
  for (const [k, u] of Object.entries(files)) {
    const buf = await (await fetch(u)).arrayBuffer();
    const h = await crypto.subtle.digest('SHA-256', buf);
    out[k] = Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return out;
});

const runMeta = { runner: 'capture_syn.mjs', ua, pageUrl: page.url(), servedShas, startedAt: new Date().toISOString(), cases: {} };

for (const cid of CASES) {
  const res = await page.evaluate(async (caseId) => {
    const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
    const rl = await import('/beLive/src/components/pitchviz/reference-line-feed.ts');
    const t0 = performance.now();
    const resp = await fetch(`/beLive/team-m/reports/quality-gate/syn/${caseId}.wav`);
    const buf = await resp.arrayBuffer();
    const blobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    const rows = await up.analyzeVocalsFrames(blobUrl, { chunkSec: 0.25 });
    const t1 = performance.now();
    const cframes = rows.map((r) => {
      const voiced = r.midi !== null;
      return {
        tContent: Math.round(r.timeSec * 1000),
        f0Cents: voiced ? r.midi * 100 : null,
        source: voiced ? 'ref' : 'none',
        unconfirmed: false,
        conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
        depth: r.depth,
        rms: 0,
        octUp: false,
        kStar: null,
        vetoReason: voiced ? null : 'no-ref',
        creak: false,
        residue: false,
        voiced,
      };
    });
    const lres = rl.applyReferenceLine(cframes.map((f) => ({ ...f })), 1000, rl.LIVE_REFERENCE_OPTIONS);
    const t2 = performance.now();
    const num = (v) => (Object.is(v, -0) ? 0 : v);
    const serR = rows.map((r, i) => JSON.stringify({
      i, timeSec: num(r.timeSec),
      midiF: r.midiF === undefined ? null : (r.midiF === null ? null : num(r.midiF)),
      midi: r.midi === undefined ? null : r.midi,
      rms: r.rms === undefined ? null : num(r.rms),
      depth: r.depth === undefined ? null : num(r.depth),
      amb: r.amb === undefined ? null : num(r.amb),
      octFlag: r.octFlag === undefined ? null : r.octFlag,
      octProven: r.octProven === undefined ? null : r.octProven,
    })).join('\n') + '\n';
    const serF = (arr) => arr.map((f, i) => JSON.stringify({
      i, tContent: f.tContent,
      f0Cents: f.f0Cents === undefined ? null : f.f0Cents,
      source: f.source, unconfirmed: f.unconfirmed, conf: f.conf, depth: f.depth, rms: f.rms,
      octUp: f.octUp, kStar: f.kStar === undefined ? null : f.kStar,
      vetoReason: f.vetoReason === undefined ? null : f.vetoReason,
      creak: f.creak, residue: f.residue,
      voiced: f.voiced === undefined ? null : f.voiced,
    })).join('\n') + '\n';
    const st = lres.stats;
    const stats = {
      mode: st.mode, jumpCents: st.jumpCents, gapMs: st.gapMs, markerThresholdCents: st.markerThresholdCents,
      framesIn: st.framesIn, framesOut: st.framesOut, voicedIn: st.voicedIn, voicedOut: st.voicedOut,
      points: st.points, jumpsBefore: st.jumpsBefore, jumpsAfter: st.jumpsAfter, rejected: st.rejected,
      gaps: st.gaps, source: st.source,
    };
    return { R: serR, C: serF(cframes), L: serF(lres.frames), stats, rowsLen: rows.length, framesLen: lres.frames.length, wavBytes: buf.byteLength, msAnalyze: Math.round(t1 - t0), msTotal: Math.round(t2 - t0) };
  }, cid);

  const d = path.join(OUT, cid);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'layer-R.ndjson'), res.R);
  fs.writeFileSync(path.join(d, 'layer-C.ndjson'), res.C);
  fs.writeFileSync(path.join(d, 'layer-L.ndjson'), res.L);
  fs.writeFileSync(path.join(d, 'layer-L-stats.det.json'), JSON.stringify(res.stats) + '\n');
  const meta = {
    case: cid, wavBytes: res.wavBytes, rowsLen: res.rowsLen, framesLen: res.framesLen,
    msAnalyze: res.msAnalyze, msTotal: res.msTotal,
    sha256: {
      'layer-R.ndjson': sha(res.R), 'layer-C.ndjson': sha(res.C), 'layer-L.ndjson': sha(res.L),
      'layer-L-stats.det.json': sha(JSON.stringify(res.stats) + '\n'),
    },
  };
  fs.writeFileSync(path.join(d, 'capture-meta.json'), JSON.stringify(meta, null, 1) + '\n');
  runMeta.cases[cid] = meta;
  console.log(cid, 'rows', res.rowsLen, 'frames', res.framesLen, 'ms', res.msTotal, 'R', meta.sha256['layer-R.ndjson'].slice(0, 12), 'L', meta.sha256['layer-L.ndjson'].slice(0, 12));
}

runMeta.endedAt = new Date().toISOString();
runMeta.pageErrors = pageErrors;
fs.writeFileSync(path.join(OUT, 'capture-run.json'), JSON.stringify(runMeta, null, 1) + '\n');
await browser.close();
console.log('done; ua=', ua);
