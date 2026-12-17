// 006 · UPPER-FIX offline harness (READ-ONLY relative to src/; scratch copies in scratch/srcbase + scratch/variants).
// Node + esbuild: bundles scratch copies of upcoming-notes.ts (+pitch deps) per variant; runs detectFrameMidi over slice PCM
// (f32) + stabilizeFrames; writes out/<variant>/<case>/{raw-rows.json,stab-rows.json}; parity check baseline vs existing baseline rows.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(HERE, 'out');
const BUILD = path.join(HERE, 'scratch', 'build');
const SRCBASE = path.join(HERE, 'scratch', 'srcbase');
const BTH = path.join(ROOT, 'team-m/reports/bug-profiles/bth-full-2026-12-17');
const E3 = path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const B2 = path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/bth-2m10');
const ESRUN = path.join(ROOT, 'node_modules/.bin/esbuild');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
export function loadF32(p) {
  const buf = fs.readFileSync(p);
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}
export function cases() {
  const manifest = JSON.parse(fs.readFileSync(path.join(BTH, 'manifest.json'), 'utf8'));
  const list = [];
  for (const w of manifest.windows) {
    list.push({ case: w.id, dataset: 'BTH-9', id: w.id, t0: w.time_s, s0: w.slice.start_s, dur: w.slice.dur_s, f32: path.join(BTH, w.slice.files.f32), refRaw: path.join(BTH, 'levers/out/baseline', w.id, 'raw-rows.json'), time: w.time });
  }
  const sm2 = JSON.parse(fs.readFileSync(path.join(B2, 'slice-meta.json'), 'utf8'));
  list.push({ case: 'BTH-2M10', dataset: 'BTH-2M10', id: 'BTH-2M10', t0: 130.0, s0: sm2.slice.start_s, dur: sm2.slice.dur_s, f32: path.join(B2, 'slices/BTH-2M10-slice.f32'), refRaw: path.join(B2, 'out/baseline/raw-rows.json'), time: '2:10' });
  const prereg = JSON.parse(fs.readFileSync(path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), 'utf8'));
  for (const w of prereg.selection.windows) {
    const sm = JSON.parse(fs.readFileSync(path.join(E3, 'out/slices', w.adj, 'slice-meta.json'), 'utf8'));
    list.push({ case: w.adj, dataset: 'A-15', id: w.adj, t0: w.time_start_s, s0: sm.slice_start_s, dur: sm.slice_dur_s, f32: path.join(E3, 'out/slices', w.adj, 'slice.f32'), refRaw: path.join(E3, 'out/e3', w.adj, 'raw-rows.json'), time: w.timecode, track: w.track_code, direction: w.direction });
  }
  return list;
}
export function buildVariant(name, patchFn, esbuildDefines = []) {
  const dir = path.join(HERE, 'scratch', 'variants', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'pitch'), { recursive: true });
  for (const f of ['upcoming-notes.ts']) fs.copyFileSync(path.join(SRCBASE, f), path.join(dir, f));
  for (const f of fs.readdirSync(path.join(SRCBASE, 'pitch'))) fs.copyFileSync(path.join(SRCBASE, 'pitch', f), path.join(dir, 'pitch', f));
  if (patchFn) patchFn(dir);
  fs.mkdirSync(BUILD, { recursive: true });
  const outfile = path.join(BUILD, name + '.mjs');
  const args = [path.join(dir, 'upcoming-notes.ts'), '--bundle', '--format=esm', '--platform=node', '--outfile=' + outfile, '--log-level=warning'];
  for (const d of esbuildDefines) args.push('--define:' + d);
  execFileSync(ESRUN, args, { cwd: ROOT });
  return outfile;
}
export function patchFile(dir, rel, fn) {
  const p = path.join(dir, rel);
  const src = fs.readFileSync(p, 'utf8');
  const out = fn(src);
  if (out === src) throw new Error('patch no-op: ' + rel + ' in ' + dir);
  fs.writeFileSync(p, out);
  return out.length - src.length;
}
export function runCaseModule(mod, c, opts) {
  const pcm = loadF32(c.f32);
  const FS = 2048, HOP = 1024;
  const rows = [];
  for (let off = 0; off + FS <= pcm.length; off += HOP) {
    const r = mod.detectFrameMidi(pcm.subarray(off, off + FS), 48000, opts);
    rows.push({ timeSec: (off + FS / 2) / 48000, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 });
  }
  const stab = mod.stabilizeFrames(rows, { octaveDipLift: false });
  return { rows, stab };
}
export async function runVariant(name, modFile, opts = {}) {
  const mod = await import(pathToFileURL(modFile).href);
  const vdir = path.join(OUT, name);
  fs.mkdirSync(vdir, { recursive: true });
  const meta = { variant: name, opts, bundle: path.relative(ROOT, modFile), bundleSha256: sha(modFile), cases: {} };
  for (const c of cases()) {
    const res = runCaseModule(mod, c, opts);
    const d = path.join(vdir, c.case); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'raw-rows.json'), JSON.stringify(res.rows));
    fs.writeFileSync(path.join(d, 'stab-rows.json'), JSON.stringify(res.stab));
    meta.cases[c.case] = { rows: res.rows.length, rawSha256: sha(path.join(d, 'raw-rows.json')), stabSha256: sha(path.join(d, 'stab-rows.json')) };
  }
  fs.writeFileSync(path.join(vdir, 'run-meta.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const what = process.argv[2] || 'parity';
  if (what === 'parity') {
    const modFile = path.join(BUILD, 'base.mjs');
    const mod = await import(pathToFileURL(modFile).href);
    const rep = { bundleSha256: sha(modFile), cases: {}, total: { cases: 0, diffRows: 0, diffFrames: 0 } };
    for (const c of cases()) {
      const res = runCaseModule(mod, c, { octMode: 'off', octaveDipLift: false });
      const ref = JSON.parse(fs.readFileSync(c.refRaw, 'utf8'));
      let diff = 0; const ex = [];
      const n = Math.min(res.rows.length, ref.length);
      for (let i = 0; i < n; i++) {
        const a = res.rows[i], b = ref[i];
        let bad = false;
        for (const k of ['timeSec', 'midi', 'midiF', 'rms', 'depth', 'amb', 'octFlag']) {
          const av = a[k], bv = b[k] ?? null;
          const eq = (typeof av === 'number' && typeof bv === 'number') ? Math.abs(av - bv) <= 1e-9 * Math.max(1, Math.abs(bv)) : (av === bv || (av == null && bv == null));
          if (!eq) { bad = true; if (ex.length < 3) ex.push({ i, k, av, bv }); break; }
        }
        if (bad) diff++;
      }
      const ok = diff === 0 && res.rows.length === ref.length;
      rep.cases[c.case] = { dataset: c.dataset, rows: res.rows.length, refRows: ref.length, diff, ok, ex };
      rep.total.cases++; if (!ok) rep.total.diffRows++; rep.total.diffFrames += diff;
      if (!ok) console.error('PARITY FAIL', c.case, { rows: res.rows.length, ref: ref.length, diff, ex });
    }
    fs.writeFileSync(path.join(OUT, 'parity-baseline.json'), JSON.stringify(rep, null, 1) + '\n');
    console.log('PARITY', rep.total.cases, 'cases; failed', rep.total.diffRows, '; diffFrames', rep.total.diffFrames);
  }
}
