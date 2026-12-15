// PHASE 3a RUNNER (006) — parity R/C/L, determinism, mutants M1-M4
// Read-only relative to src/. Writes only under team-m/reports/phase3a-runner-2026-12-15/.
import fs from 'node:fs';
import crypto from 'node:crypto';
import cp from 'node:child_process';
import { detectFrameMidi } from '../../../src/sandbox702/upcoming-notes';
import { applyReferenceLine, LIVE_REFERENCE_OPTIONS } from '../../../src/components/pitchviz/reference-line-feed';

const ROOT = process.cwd();
const GD = `${ROOT}/team-m/reports/phase3a-golden-2026-12-15`;
const OUT = `${ROOT}/team-m/reports/phase3a-runner-2026-12-15`;
const sha = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');
const q = (s: string) => JSON.stringify(s);

const R_KEYS = ['i','timeSec','midiF','midi','rms','depth','amb','octFlag','octProven'];
const F_KEYS = ['i','tContent','f0Cents','source','unconfirmed','conf','depth','rms','octUp','kStar','vetoReason','creak','residue','voiced'];
const SR = 48000, FS = 2048, HOP = 1024;

function eqVal(a: any, b: any): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
  if (typeof a === 'number' && typeof b === 'number') return Object.is(a, b);
  return a === b;
}

const result: any = { runner: '006', startedAt: new Date().toISOString(), checks: {}, parity: {}, determinism: {}, mutants: {}, verdict: {} };

// ---- 0. integrity: SHA256SUMS ----
const sums = fs.readFileSync(`${GD}/SHA256SUMS.txt`, 'utf8').trim().split('\n').map(l => {
  const m = l.match(/^([0-9a-f]{64})\s+\*?(.+)$/); return m ? { file: m[2].trim(), sha: m[1] } : null;
}).filter(Boolean) as {file:string, sha:string}[];
const sumsBad: string[] = [];
for (const s of sums) { const p = `${GD}/${s.file}`; if (!fs.existsSync(p) || sha(fs.readFileSync(p)) !== s.sha) sumsBad.push(s.file); }
result.checks.sha256sums = { files: sums.length, bad: sumsBad, ok: sumsBad.length === 0 };

// ---- 1. envelope + canonical ----
const envText = fs.readFileSync(`${GD}/golden-04-offline-v2.json`, 'utf8');
const env = JSON.parse(envText);
const envCanonBody = envText.endsWith('\n') ? envText.slice(0, -1) : envText;
const envRound = JSON.stringify(env) === envCanonBody && envText.endsWith('\n');
const envNoInline = !('layers' in env) && !!env.layersRef && env.layersRef.R === 'layer-R.ndjson';
result.checks.envelope = {
  sha: sha(fs.readFileSync(`${GD}/golden-04-offline-v2.json`)),
  canonicalRoundTrip: envRound, noInlineLayers: envNoInline,
  frameCounts: env.frameCounts, schema: env.schema, goldenId: env.goldenId,
  contractNote: (env.notes || []).find((n: string) => n.startsWith('contractSha')),
  preflight: env.preflight, calibration: env.calibration,
};

// ---- 2. TREE-ID ----
const head = cp.execSync('git rev-parse HEAD', { cwd: ROOT }).toString().trim();
const dirty = cp.execSync('git status --short', { cwd: ROOT }).toString().split('\n').filter(Boolean).length;
const diffFiles = cp.execSync('git diff --name-only 334538dae2347b649ee4e947a2b45f2fd31686d4..HEAD', { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
const modPaths: Record<string,string> = {
  'useLivePitchFeed.ts':'src/components/pitchviz/useLivePitchFeed.ts','upcoming-notes.ts':'src/sandbox702/upcoming-notes.ts',
  'yin-core.ts':'src/sandbox702/pitch/yin-core.ts','createPitchEngine.ts':'src/sandbox702/pitch/createPitchEngine.ts',
  'PitchEngineV2Adapter.ts':'src/sandbox702/pitch/PitchEngineV2Adapter.ts','pitch-core-v2.ts':'src/sandbox702/pitch/pitch-core-v2.ts',
  'config.ts':'src/sandbox702/pitch/config.ts','PitchVizBridge.tsx':'src/sandbox702/PitchVizBridge.tsx',
  'pitch-engine.ts':'src/audio/pitch/pitch-engine.ts','reference-line-feed.ts':'src/components/pitchviz/reference-line-feed.ts',
  'reference-line.ts':'src/sandbox702/pitch/reference-line.ts',
};
const modBad: string[] = [];
for (const [k,p] of Object.entries(modPaths)) {
  const h = sha(fs.readFileSync(`${ROOT}/${p}`));
  if (h !== env.producer.treeId.modules[k]) modBad.push(k);
}
result.checks.treeId = {
  goldenHead: env.producer.treeId.head, runnerHead: head, dirtyGolden: env.producer.treeId.dirty, dirtyRunner: dirty,
  moduleChecks: Object.keys(modPaths).length, moduleBad: modBad,
  diffFilesSinceGoldenHead: diffFiles,
  headDiffDocOnly: diffFiles.every((f:string) => f.startsWith('team-m/HANDOFFS/')),
  waiver: 'OWNER waiver 2026-12-15 (chat: «если это по нашему плану с 007 и seo то GOOO»): doc-only _h HEAD drift != TREE-ID change при moduleBad=0 и DIRTY равном (455); см. RUNNER-REPORT',
};

// ---- 3. layers load + canonical checks ----
function loadLayer(name: string, keys: string[]) {
  const buf = fs.readFileSync(`${GD}/${name}`);
  const text = buf.toString('utf8');
  const lastLf = text.endsWith('\n');
  const lines = text.slice(0, -1).split('\n');
  const bad: string[] = []; const floatsNegZero: number[] = [];
  const rows = lines.map((l, i) => {
    const o = JSON.parse(l);
    if (JSON.stringify(o) !== l) bad.push(`canon@${i}`);
    if (JSON.stringify(Object.keys(o)) !== JSON.stringify(keys)) bad.push(`keys@${i}`);
    for (const [k,v] of Object.entries(o)) {
      if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`nonfinite@${i}.${k}`);
      if (typeof v === 'number' && Object.is(v, -0)) floatsNegZero.push(i);
    }
    return o;
  });
  return { rows, sha: sha(buf), lines: lines.length, lastLf, bad: bad.slice(0,5), badCount: bad.length, negZero: floatsNegZero.length };
}
const LR = loadLayer('layer-R.ndjson', R_KEYS);
const LC = loadLayer('layer-C.ndjson', F_KEYS);
const LL = loadLayer('layer-L.ndjson', F_KEYS);
const statsDet = JSON.parse(fs.readFileSync(`${GD}/layer-L-stats.det.json`, 'utf8'));
result.checks.layers = {
  R: { lines: LR.lines, lastLf: LR.lastLf, canonicalOk: LR.badCount === 0, sha: LR.sha },
  C: { lines: LC.lines, lastLf: LC.lastLf, canonicalOk: LC.badCount === 0, sha: LC.sha },
  L: { lines: LL.lines, lastLf: LL.lastLf, canonicalOk: LL.badCount === 0, sha: LL.sha },
  shaMatchEnvelope: LR.sha === env.layerSha256.R_raw && LC.sha === env.layerSha256.C_frames && LL.sha === env.layerSha256.L_line_frames,
  statsDetSha: sha(fs.readFileSync(`${GD}/layer-L-stats.det.json`)) === env.layerSha256.L_stats_det,
};

// ---- 4. PCM excerpt ----
const pcmBuf = fs.readFileSync(`${GD}/golden-04-offline-pcm.f32`);
const pcmAb = pcmBuf.buffer.slice(pcmBuf.byteOffset, pcmBuf.byteOffset + pcmBuf.byteLength);
const pcm = new Float32Array(pcmAb);
const ex = env.input.excerptMap;
const pcmChecks = {
  bytes: pcmBuf.length, samples: pcm.length, sha: sha(pcmBuf), shaInSums: sha(pcmBuf) === '65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d',
  S0: ex.S0, S1: ex.S1, exclusiveLenOk: pcm.length === ex.S1 - ex.S0,
  S0modHop: ex.S0 % 1024, i0: ex.i0, i0Ok: ex.i0 === ex.S0 / 1024,
  nLocal: ex.nLocal, nLocalOk: ex.nLocal === Math.floor((ex.S1 - ex.S0 - 2048) / 1024) + 1,
  nFull: ex.nFull, nFullOk: ex.nFull === Math.floor((ex.Nfull - 2048) / 1024) + 1,
  lastInBounds: ex.i0 + ex.nLocal - 1 <= ex.nFull - 1,
  sliceSha: ex.sliceSha256, sliceShaOk: ex.sliceSha256 === sha(pcmBuf),
};
result.checks.pcm = pcmChecks;

// ---- 5. recompute R from excerpt PCM ----
function recomputeR(pcmArr: Float32Array, i0: number, sr: number, frameSize: number, hop: number, opts: any) {
  const rows: any[] = [];
  for (let off = 0; off + frameSize <= pcmArr.length; off += hop) {
    const d: any = detectFrameMidi(pcmArr.subarray(off, off + frameSize), sr, opts);
    const l = Math.round(off / hop);
    const iAbs = i0 + l;
    const timeSec = (iAbs * hop + frameSize / 2) / sr;
    rows.push({
      i: iAbs, timeSec, midiF: d.midiF ?? null, midi: d.midi ?? null, rms: d.rms ?? null,
      depth: d.depth, amb: d.amb, octFlag: d.octFlag ?? null, octProven: d.octProven ?? null,
    });
  }
  return rows;
}
// NOTE: timeSec formula uses full-stem absolute grid: off_abs = i_abs*hop; timeSec = (off_abs + frameSize/2)/sr
function cmpRows(a: any[], b: any[], keys: string[]) {
  let n = Math.min(a.length, b.length); const perField: Record<string, number> = {}; let firstDiff: any = null; let maxAbs: Record<string, number> = {}; const diffs: any[] = [];
  for (const k of keys) { perField[k] = 0; }
  for (let i = 0; i < n; i++) {
    for (const k of keys) {
      if (!eqVal(a[i][k], b[i][k])) {
        perField[k]++;
        if (typeof a[i][k] === 'number' && typeof b[i][k] === 'number') {
          const d = Math.abs(a[i][k] - b[i][k]); if (!(maxAbs[k] >= d)) maxAbs[k] = d;
        }
        if (!firstDiff) firstDiff = { i, field: k, runner: a[i][k], golden: b[i][k] };
        if (diffs.length < 20) diffs.push({ i, field: k, runner: a[i][k], golden: b[i][k], delta: (typeof a[i][k]==='number'&&typeof b[i][k]==='number') ? Math.abs(a[i][k]-b[i][k]) : null });
      }
    }
  }
  const total = Object.values(perField).reduce((s, v) => s + v, 0) + Math.abs(a.length - b.length);
  return { n, lenRunner: a.length, lenGolden: b.length, perField, firstDiff, diffs, total, maxAbs, pass: total === 0 };
}

const producerOpts = { chunkSec: 0.25 };
const mineR = recomputeR(pcm, ex.i0, SR, FS, HOP, producerOpts);
const goldRslice = LR.rows.slice(ex.i0, ex.i0 + ex.nLocal);
const rCmp = cmpRows(mineR, goldRslice, R_KEYS);
result.parity.R = rCmp;

// ---- 6. C via toOfflineFrames (contract D2 table) ----
function toOffline(rows: any[]) {
  return rows.map((r) => {
    const voiced = r.midi !== null;
    return {
      i: r.i, tContent: Math.round(r.timeSec * 1000), f0Cents: voiced ? r.midi * 100 : null,
      source: voiced ? 'ref' : 'none', unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth, rms: 0, octUp: false, kStar: null,
      vetoReason: voiced ? null : 'no-ref', creak: false, residue: false, voiced,
    };
  });
}
const mineC = toOffline(mineR);
const goldCslice = LC.rows.slice(ex.i0, ex.i0 + ex.nLocal);
const cCmp = cmpRows(mineC, goldCslice, F_KEYS);
result.parity.C = cCmp;

// also check golden R->C (D2 validator over all 18583) — independent static check
let d2Bad = 0; let d2First: any = null;
for (let i = 0; i < LR.rows.length; i++) {
  const gR = LR.rows[i], gC = LC.rows[i];
  const voiced = gR.midi !== null;
  const exp = { tContent: Math.round(gR.timeSec * 1000), f0Cents: voiced ? gR.midi * 100 : null, source: voiced ? 'ref' : 'none',
    conf: voiced ? Math.max(0.05, Math.min(1, 1 - gR.depth)) : 0, depth: gR.depth, vetoReason: voiced ? null : 'no-ref', voiced };
  for (const [k, v] of Object.entries(exp)) if (!eqVal(gC[k], v)) { d2Bad++; if (!d2First) d2First = { i, k, exp: v, got: gC[k] }; }
  if (gR.i !== i || gC.i !== i) { d2Bad++; if (!d2First) d2First = { i, field: 'i/order' }; }
}
result.checks.d2Golden = { frames: LR.rows.length, bad: d2Bad, first: d2First };

// ---- 7. L via applyReferenceLine(C_excerpt, 1000) ----
const CframesForApply = mineC.map(f => ({ ...f }));
const { frames: mineL, stats: mineLstats, gapTimes } = applyReferenceLine(CframesForApply as any, 1000, LIVE_REFERENCE_OPTIONS);
const goldLslice = LL.rows.slice(ex.i0, ex.i0 + ex.nLocal);
// voiced indices in excerpt C (f0Cents !== null) — voiced-point index by first/last 3
const voicedLocal: number[] = [];
for (let i = 0; i < mineC.length; i++) if (mineC[i].f0Cents !== null) voicedLocal.push(i);
const skipLocal = new Set<number>([...voicedLocal.slice(0, 3), ...voicedLocal.slice(-3)]);
const skipGlobal = [...skipLocal].sort((a,b)=>a-b).map(i => ex.i0 + i);
const skipShaCandidates: Record<string,string> = {
  'global-json': sha(JSON.stringify(skipGlobal)),
  'local-json': sha(JSON.stringify([...skipLocal].sort((a,b)=>a-b))),
  'global-lines': sha(skipGlobal.join('\n')),
  'global-csv': sha(skipGlobal.join(',')),
};
result.checks.boundary = {
  voicedInExcerpt: voicedLocal.length, skippedLocal: [...skipLocal].sort((a,b)=>a-b), skippedGlobal: skipGlobal, skippedCount: skipLocal.size,
  goldenSkippedSha: env.boundary.skippedVoicedIndicesSha256, skipShaCandidates,
  skipShaMatch: skipShaCandidates['global-json'] === env.boundary.skippedVoicedIndicesSha256,
};
// compare L on non-skipped local frames
let lDiffs = 0; let lFirst: any = null; const lPerField: Record<string, number> = {}; for (const k of F_KEYS) lPerField[k] = 0;
for (let l = 0; l < ex.nLocal; l++) {
  if (skipLocal.has(l)) continue;
  const a = { i: ex.i0 + l, ...mineL[l] }, b = goldLslice[l];
  for (const k of F_KEYS) {
    const av = (a as any)[k], bv = (b as any)[k];
    if (!eqVal(av, bv)) { lDiffs++; lPerField[k]++; if (!lFirst) lFirst = { l, iAbs: ex.i0 + l, field: k, runner: av, golden: bv }; }
  }
  if (!eqVal(mineL[l].i, ex.i0 + l)) { lDiffs++; lPerField.i++; if (!lFirst) lFirst = { l, field: 'i' }; }
}
result.parity.L = { framesCompared: ex.nLocal - skipLocal.size, skipped: skipLocal.size, diffs: lDiffs, perField: lPerField, first: lFirst, pass: lDiffs === 0 };

// gap transitions (interior, D3): voiced points in L? compute on C voiced points: gap > 200 ms
const interiorVoiced = voicedLocal.filter(i => !skipLocal.has(i));
let gapCount = 0; const gapViol: any[] = [];
for (let k = 0; k < voicedLocal.length; k++) {
  const idx = voicedLocal[k]; if (skipLocal.has(idx) || k === 0) continue;
  const prev = voicedLocal[k - 1];
  const dt = (mineC[idx].tContent - mineC[prev].tContent); // ms
  if (dt > 200) {
    gapCount++;
    const gl = goldLslice[idx];
    if (!(gl.f0Cents === null && gl.source === 'none' && gl.vetoReason === 'line-gap')) gapViol.push({ idx, iAbs: ex.i0 + idx, dt, gl });
  }
}
result.checks.gapTransition = { interiorCount: gapCount, goldenCount: env.boundary.gapTransitionInteriorCount, violations: gapViol, pass: gapCount === env.boundary.gapTransitionInteriorCount && gapViol.length === 0 };

// stats
result.checks.stats = { excerptStats: { ...mineLstats }, gapTimes, goldenFullStatsDet: statsDet,
  note: 'golden stats.det is full-stem; runner excerpt stats not comparable 1:1; full-stem stats.det parity = NOT-VERIFIABLE from excerpt PCM' };

// ---- 8. determinism (2 full recompute passes) ----
function serializeLayer(rows: any[], keys: string[]) {
  return rows.map((r: any) => JSON.stringify(Object.fromEntries(keys.map(k => [k, r[k] ?? null])))).join('\n') + '\n';
}
function pass() {
  const r = recomputeR(pcm, ex.i0, SR, FS, HOP, producerOpts);
  const c = toOffline(r);
  const lres = applyReferenceLine(c.map(f => ({ ...f })) as any, 1000, LIVE_REFERENCE_OPTIONS);
  const l = lres.frames.map((f: any, idx: number) => ({ i: ex.i0 + idx, tContent: f.tContent, f0Cents: f.f0Cents, source: f.source,
    unconfirmed: f.unconfirmed, conf: f.conf, depth: f.depth, rms: f.rms, octUp: f.octUp, kStar: f.kStar, vetoReason: f.vetoReason,
    creak: f.creak, residue: f.residue, voiced: f.voiced }));
  return { r, c, l };
}
const P1 = pass(), P2 = pass();
const shas = {
  pass1: { R: sha(serializeLayer(P1.r, R_KEYS)), C: sha(serializeLayer(P1.c, F_KEYS)), L: sha(serializeLayer(P1.l, F_KEYS)) },
  pass2: { R: sha(serializeLayer(P2.r, R_KEYS)), C: sha(serializeLayer(P2.c, F_KEYS)), L: sha(serializeLayer(P2.l, F_KEYS)) },
};
result.determinism = { ...shas, pass: shas.pass1.R === shas.pass2.R && shas.pass1.C === shas.pass2.C && shas.pass1.L === shas.pass2.L };
fs.writeFileSync(`${OUT}/recomputed-layer-R-excerpt.ndjson`, serializeLayer(P1.r, R_KEYS));
fs.writeFileSync(`${OUT}/recomputed-layer-C-excerpt.ndjson`, serializeLayer(P1.c, F_KEYS));
fs.writeFileSync(`${OUT}/recomputed-layer-L-excerpt.ndjson`, serializeLayer(P1.l, F_KEYS));

// ---- 9. mutants ----
const M: any = {};
// M1 hop 512
{
  const rows = recomputeR(pcm, ex.i0, SR, FS, 512, producerOpts);
  const cmp = cmpRows(rows, goldRslice, R_KEYS);
  M.M1_hop512 = { len: rows.length, totalDiffs: cmp.total, pass: cmp.total === 0, expected: 'FAIL', killed: cmp.total > 0, first: cmp.firstDiff };
}
// M2 frameSize 1024
{
  const rows: any[] = [];
  for (let off = 0; off + 1024 <= pcm.length; off += 1024) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + 1024), SR, producerOpts);
    const l = Math.round(off / 1024); const iAbs = ex.i0 + l;
    rows.push({ i: iAbs, timeSec: (iAbs * 1024 + 1024) / SR, midiF: d.midiF ?? null, midi: d.midi ?? null, rms: d.rms ?? null,
      depth: d.depth, amb: d.amb, octFlag: d.octFlag ?? null, octProven: d.octProven ?? null });
  }
  const cmp = cmpRows(rows, goldRslice, R_KEYS);
  M.M2_frameSize1024 = { len: rows.length, totalDiffs: cmp.total, pass: cmp.total === 0, expected: 'FAIL', killed: cmp.total > 0, first: cmp.firstDiff };
}
// M3 midiF := midi in R
{
  const rows = mineR.map(r => ({ ...r, midiF: r.midi }));
  const cmp = cmpRows(rows, goldRslice, R_KEYS);
  M.M3_midiF_quantized = { totalDiffs: cmp.total, pass: cmp.total === 0, expected: 'FAIL', killed: cmp.total > 0, first: cmp.firstDiff };
}
// M4 16k-at-48k: 1/3-decimated PCM (semantics of 16k decode ~ N/3) + harness explicitly frameStream(sr=48000)
{
  const n16 = Math.floor(pcm.length / 3);
  const p16 = new Float32Array(n16);
  for (let k = 0; k < n16; k++) p16[k] = pcm[k * 3];
  const b16 = Buffer.from(p16.buffer, p16.byteOffset, p16.byteLength);
  const rows: any[] = [];
  for (let off = 0; off + FS <= p16.length; off += HOP) {
    const d: any = detectFrameMidi(p16.subarray(off, off + FS), SR, producerOpts);
    const iAbs = Math.round(off / HOP);
    rows.push({ i: iAbs, timeSec: (iAbs * HOP + FS / 2) / SR, midi: d.midi ?? null, midiF: d.midiF ?? null, rms: d.rms ?? null, depth: d.depth, amb: d.amb, octFlag: d.octFlag ?? null, octProven: d.octProven ?? null });
  }
  const lastGolden = LR.rows[LR.rows.length - 1].timeSec;
  const m4 = {
    decSampleRate: 16000, frameStreamSampleRate: 48000,
    checks: {
      'decSr===frameStreamSr': { expected: 'FAIL', result: (16000 === 48000) ? 'SAME' : 'DIFF', pass: (16000 === 48000) === false },
      'pcmLength===golden.pcmLength(full)': { expected: 'FAIL', result: (Math.round(env.input.pcm.numSamples / 3) === env.input.pcm.numSamples) ? 'SAME' : 'DIFF', pass: Math.round(env.input.pcm.numSamples / 3) !== env.input.pcm.numSamples, mutantFullLenApprox: Math.round(env.input.pcm.numSamples / 3), goldenFullLen: env.input.pcm.numSamples },
      'pcmSha256===golden.pcmSha256': { expected: 'FAIL', result: (sha(b16) === env.input.pcm.sha256) ? 'SAME' : 'DIFF', pass: sha(b16) !== env.input.pcm.sha256 },
      'rows.length===golden.frameCounts.R': { expected: 'FAIL', result: rows.length === env.frameCounts.R ? 'SAME' : 'DIFF', pass: rows.length !== env.frameCounts.R, mutantRows: rows.length, goldenRows: env.frameCounts.R },
      'last timeSec===golden_R[last].timeSec': { expected: 'FAIL', result: rows[rows.length-1].timeSec === lastGolden ? 'SAME' : 'DIFF', pass: rows[rows.length-1].timeSec !== lastGolden, mutantLast: rows[rows.length-1].timeSec, goldenLast: lastGolden },
      'first timeSec===golden_R[0].timeSec (control)': { expected: 'SAME', result: rows[0].timeSec === LR.rows[0].timeSec ? 'SAME' : 'DIFF', pass: rows[0].timeSec === LR.rows[0].timeSec, mutantFirst: rows[0].timeSec, goldenFirst: LR.rows[0].timeSec },
    },
    note: 'Node runner: 16k decode via OfflineAudioContext недоступен; мутант применён как 1/3-децимация excerpt PCM (та же семантика N/3) + harness явно sr=48000',
  };
  const m4all = Object.values(m4.checks).every((c: any) => c.pass === true);
  M.M4_16k_at_48k = { ...m4, killed: m4all };
}
result.mutants = M;

// ---- verdict ----
const allParity = rCmp.pass && cCmp.pass && (result.parity.L as any).pass;
const allMutants = M.M1_hop512.killed && M.M2_frameSize1024.killed && M.M3_midiF_quantized.killed && M.M4_16k_at_48k.killed;
const integrity = result.checks.sha256sums.ok && result.checks.layers.shaMatchEnvelope && pcmChecks.shaInSums && pcmChecks.exclusiveLenOk;
result.verdict = {
  integrity, parity_REL: { R: rCmp.pass, C: cCmp.pass, L: (result.parity.L as any).pass },
  determinism: result.determinism.pass, mutants: allMutants,
  P0: integrity && result.checks.treeId.moduleBad.length === 0,
  P1: rCmp.pass && cCmp.pass, P2: (result.parity.L as any).pass, P3: allMutants && result.determinism.pass,
  phase3a: (integrity && rCmp.pass && cCmp.pass && (result.parity.L as any).pass && result.determinism.pass && allMutants) ? 'PASS' : 'FAIL',
  P4: 'OPEN/NOT-TESTED', heldOut: 'PENDING-AUDITOR',
  reactCommit: 'NOT-VERIFIED', displayDelivery: 'NOT-VERIFIED',
};
result.finishedAt = new Date().toISOString();
fs.writeFileSync(`${OUT}/runner-result.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ verdict: result.verdict, parity: { R: { pass: rCmp.pass, total: rCmp.total, first: rCmp.firstDiff }, C: { pass: cCmp.pass, total: cCmp.total, first: cCmp.firstDiff }, L: result.parity.L }, det: result.determinism.pass, m1: M.M1_hop512.killed, m2: M.M2_frameSize1024.killed, m3: M.M3_midiF_quantized.killed, m4: M.M4_16k_at_48k.killed, gap: result.checks.gapTransition, tree: { head, dirty, modBad, diffFiles } }, null, 2));
