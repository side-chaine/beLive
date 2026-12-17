// 006 · UPPER-FIX runner (Node/esbuild): runs variant bundles over BTH-9 + BTH-2M10 + A-15 slices;
// baseline parity check vs existing baseline rows (levers/out/baseline, bth-2m10 baseline, e3e5 e3 raw rows).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const BTH = path.join(ROOT, 'team-m/reports/bug-profiles/bth-full-2026-12-17');
const E3 = path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const PILOT = path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17');
const BUILDDIR = path.join(HERE, 'scratch', 'build');
const OUT = path.join(HERE, 'out');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const shaBuf = (b) => crypto.createHash('sha256').update(b).digest('hex');

function buildCases() {
  const cases = [];
  const man = JSON.parse(fs.readFileSync(path.join(BTH, 'manifest.json'), 'utf8'));
  for (const w of man.windows) {
    cases.push({ id: w.id, dataset: 'BTH9', time: w.time, t0: w.time_s, s0: w.slice.start_s, dur: w.slice.dur_s,
      f32: path.join(BTH, w.slice.files.f32), f32Sha: w.slice.sha256.f32,
      refRaw: path.join(BTH, 'levers/out/baseline', w.id, 'raw-rows.json'),
      refStab: path.join(BTH, 'levers/out/baseline', w.id, 'stab-rows.json') });
  }
  const sm2 = JSON.parse(fs.readFileSync(path.join(PILOT, 'bth-2m10/slice-meta.json'), 'utf8'));
  cases.push({ id: 'BTH-2M10', dataset: 'BTH-2M10', time: '2:10', t0: 130.0, s0: sm2.slice.start_s, dur: sm2.slice.dur_s,
    f32: path.join(PILOT, 'bth-2m10/slices/BTH-2M10-slice.f32'), f32Sha: sm2.slice.sha256.f32,
    refRaw: path.join(PILOT, 'bth-2m10/out/baseline/raw-rows.json'), refStab: path.join(PILOT, 'bth-2m10/out/baseline/stab-rows.json') });
  const prereg = JSON.parse(fs.readFileSync(path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), 'utf8'));
  for (const w of prereg.selection.windows) {
    const adj = w.adj;
    const sm = JSON.parse(fs.readFileSync(path.join(E3, 'out/slices', adj, 'slice-meta.json'), 'utf8'));
    cases.push({ id: adj, dataset: 'A-15', time: w.timecode, track: w.track_code, direction: w.direction, window_class: w.window_class,
      t0: w.time_start_s, s0: sm.slice_start_s, dur: sm.slice_dur_s,
      f32: path.join(E3, 'out/slices', adj, 'slice.f32'), f32Sha: (sm.slice_sha256 && sm.slice_sha256['slice.f32']) || null,
      refRaw: path.join(E3, 'out/e3', adj, 'raw-rows.json'), refStab: path.join(E3, 'out/e3', adj, 'stab-rows.json') });
  }
  return cases;
}

function runCase(mod, c, opts) {
  const buf = fs.readFileSync(c.f32);
  const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const SR = 48000, FS = 2048, HOP = 1024;
  const rows = [];
  for (let off = 0; off + FS <= pcm.length; off += HOP) {
    const r = mod.detectFrameMidi(pcm.subarray(off, off + FS), SR, opts);
    rows.push({ timeSec: (off + FS / 2) / SR, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 });
  }
  const stab = mod.stabilizeFrames(rows, { octaveDipLift: false });
  return { rows, stab };
}

function cmpRows(a, b) {
  if (a.length !== b.length) return { diff: Math.abs(a.length - b.length) + 1, first: { len: [a.length, b.length] } };
  let diff = 0; let first = null;
  const keys = ['timeSec', 'midi', 'midiF', 'rms', 'depth', 'amb', 'octFlag'];
  for (let i = 0; i < a.length; i++) {
    for (const k of keys) {
      if (!(k in b[i])) continue;
      const x = a[i][k], y = b[i][k];
      const eq = (typeof x === 'number' && typeof y === 'number') ? Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(x)) : x === y;
      if (!eq) { diff++; if (!first) first = { i, k, a: x, b: y }; break; }
    }
  }
  return { diff, first };
}

const only = process.env.UF_VARIANTS ? process.env.UF_VARIANTS.split(',').map((s) => s.trim()).filter(Boolean) : null;
const vlist = JSON.parse(fs.readFileSync(path.join(HERE, 'variants.json'), 'utf8'));
const vmeta = Object.fromEntries(vlist.map((v) => [v.id, v]));
const ids = only || Object.keys(vmeta);
const cases = buildCases();
const runMeta = { startedAt: new Date().toISOString(), tree: {}, cases: cases.map((c) => ({ id: c.id, dataset: c.dataset, time: c.time, f32Sha: sha(c.f32) })), variants: {}, parity: {} };
fs.mkdirSync(OUT, { recursive: true });
for (const vid of ids) {
  const vm = vmeta[vid];
  const mod = await import(pathToFileURL(path.join(BUILDDIR, `${vid}.mjs`)).href);
  const opts = { octMode: 'off', octaveDipLift: false, ...(vm.opts || {}) };
  for (const c of cases) {
    const { rows, stab } = runCase(mod, c, opts);
    const d = path.join(OUT, vid, c.dataset, c.id);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'raw-rows.json'), JSON.stringify(rows));
    fs.writeFileSync(path.join(d, 'stab-rows.json'), JSON.stringify(stab));
  }
  // parity vs references (baseline only meaningful; still compute for all)
  let totalDiff = 0; let totalDiffStab = 0; const failing = [];
  for (const c of cases) {
    const rp = path.join(OUT, vid, c.dataset, c.id, 'raw-rows.json');
    const sp = path.join(OUT, vid, c.dataset, c.id, 'stab-rows.json');
    const rows = JSON.parse(fs.readFileSync(rp, 'utf8'));
    const stab = JSON.parse(fs.readFileSync(sp, 'utf8'));
    const refR = JSON.parse(fs.readFileSync(c.refRaw, 'utf8'));
    const refS = JSON.parse(fs.readFileSync(c.refStab, 'utf8'));
    // ref stab rows (bth-2m10) may omit octFlag — compare only keys known in ref
    const refKeys = refS.length ? Object.keys(refS[0]) : [];
    const stabCmp = refKeys.length ? stab.map((r) => Object.fromEntries(refKeys.map((k) => [k, r[k]]))) : stab;
    const cr = cmpRows(rows, refR); const cs = cmpRows(stabCmp, refS);
    totalDiff += cr.diff; totalDiffStab += cs.diff;
    if (cr.diff || cs.diff) failing.push({ case: c.id, rawDiff: cr.diff, stabDiff: cs.diff, firstRaw: cr.first, firstStab: cs.first });
  }
  runMeta.variants[vid] = { opts, parityRawDiff: totalDiff, parityStabDiff: totalDiffStab, failing: failing.length };
  if (failing.length) console.log('PARITY MISMATCH variant', vid, JSON.stringify(failing).slice(0, 500));
  console.log('variant', vid, 'done; parity diff raw', totalDiff, 'stab', totalDiffStab);
}
fs.writeFileSync(path.join(OUT, 'run-meta.json'), JSON.stringify(runMeta, null, 1) + '\n');
console.log('DONE run', ids.join(','), 'cases', cases.length);
