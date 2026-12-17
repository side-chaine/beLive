// 006 · UPPER-FIX offline runner (Node; scratch copies only; src/ untouched).
// For each variant (scratch/build/<id>.mjs) × case (BTH-9 + BTH-2M10 + A-15):
//   load f32 PCM → frame loop (2048/1024, 48k) → detectFrameMidi(opts) → raw rows; stabilizeFrames(raw) → stab rows.
// Parity: base variant must equal existing baseline rows 1:1 on all cases (field-by-field).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..', '..');
const BTH = path.join(ROOT, 'team-m/reports/bug-profiles/bth-full-2026-12-17');
const E3 = path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const P2 = path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const shaBuf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function cases() {
  const list = [];
  const manifest = JSON.parse(fs.readFileSync(path.join(BTH, 'manifest.json'), 'utf8'));
  for (const w of manifest.windows) {
    list.push({ case: w.id, dataset: 'BTH-9', time: w.time, t0: w.time_s, s0: w.slice.start_s, dur: w.slice.dur_s,
      f32: path.join(BTH, w.slice.files.f32), f32Sha: w.slice.sha256.f32, refRaw: path.join(BTH, 'levers/out/baseline', w.id, 'raw-rows.json'), refStab: path.join(BTH, 'levers/out/baseline', w.id, 'stab-rows.json') });
  }
  const m2 = JSON.parse(fs.readFileSync(path.join(P2, 'bth-2m10/slice-meta.json'), 'utf8'));
  list.push({ case: 'BTH-2M10', dataset: 'BTH-2M10', time: '2:10', t0: 130.0, s0: m2.slice.start_s, dur: m2.slice.dur_s,
    f32: path.join(P2, 'bth-2m10/slices/BTH-2M10-slice.f32'), f32Sha: m2.slice.sha256.f32, refRaw: path.join(P2, 'bth-2m10/out/baseline/raw-rows.json'), refStab: path.join(P2, 'bth-2m10/out/baseline/stab-rows.json') });
  const prereg = JSON.parse(fs.readFileSync(path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), 'utf8'));
  for (const w of prereg.selection.windows) {
    const sm = JSON.parse(fs.readFileSync(path.join(E3, 'out/slices', w.adj, 'slice-meta.json'), 'utf8'));
    list.push({ case: w.adj, dataset: 'A-15', time: w.timecode, t0: w.time_start_s, s0: sm.slice_start_s, dur: sm.slice_dur_s, track: w.track_code, direction: w.direction,
      f32: path.join(E3, 'out/slices', w.adj, 'slice.f32'), f32Sha: sm.slice_sha256?.['slice.f32'] || null,
      refRaw: path.join(E3, 'out/e3', w.adj, 'raw-rows.json'), refStab: path.join(E3, 'out/e3', w.adj, 'stab-rows.json') });
  }
  return list;
}

function runCase(mod, c, opts) {
  const buf = fs.readFileSync(c.f32);
  const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const rows = [];
  const FS = 2048, HOP = 1024, SR = 48000;
  for (let off = 0; off + FS <= pcm.length; off += HOP) {
    const r = mod.detectFrameMidi(pcm.subarray(off, off + FS), SR, opts);
    rows.push({ timeSec: (off + FS / 2) / SR, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 });
  }
  const stab = mod.stabilizeFrames(rows, { octaveDipLift: false });
  const stabRows = stab.map((r) => ({ timeSec: r.timeSec, midi: r.midi, midiF: r.midiF ?? null, rms: r.rms ?? null, depth: r.depth, amb: r.amb, octFlag: r.octFlag ?? 0 }));
  return { rows, stabRows, pcmSha: shaBuf(buf), frames: rows.length };
}

const variants = JSON.parse(fs.readFileSync(path.join(HERE, process.env.UPPER_VARIANTS_FILE || 'variants.json'), 'utf8'));
const only = process.env.UPPER_ONLY ? process.env.UPPER_ONLY.split(',').map((s) => s.trim()).filter(Boolean) : null;
const cs = cases();
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const summary = { cases: cs.map((c) => ({ case: c.case, dataset: c.dataset, time: c.time, t0: c.t0, s0: c.s0, dur: c.dur, track: c.track || null, direction: c.direction || null })), variants: {}, parity: {} };

for (const v of variants) {
  if (only && !only.includes(v.id)) continue;
  const mod = await import(pathToFileURL(path.join(ROOT, v.bundle)).href);
  const opts = { octMode: 'off', octaveDipLift: false, ...(v.opts || {}) };
  const vdir = path.join(HERE, 'out', v.id);
  fs.mkdirSync(vdir, { recursive: true });
  const vmeta = { id: v.id, opts, patches: v.patches || [], bundleSha: sha(path.join(ROOT, v.bundle)), cases: {}, errors: [] };
  for (const c of cs) {
    try {
      const res = runCase(mod, c, opts);
      const d = path.join(vdir, c.case); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'raw-rows.json'), JSON.stringify(res.rows));
      fs.writeFileSync(path.join(d, 'stab-rows.json'), JSON.stringify(res.stabRows));
      vmeta.cases[c.case] = { frames: res.frames, rawSha256: sha(path.join(d, 'raw-rows.json')), stabSha256: sha(path.join(d, 'stab-rows.json')), pcmSha: res.pcmSha, expectedPcmSha: c.f32Sha || null };
      if (v.id === 'base') {
        const ref = JSON.parse(fs.readFileSync(c.refRaw, 'utf8'));
        const refStab = fs.existsSync(c.refStab) ? JSON.parse(fs.readFileSync(c.refStab, 'utf8')) : null;
        let diff = 0, diffStab = 0; const ex = [];
        const n = Math.min(res.rows.length, ref.length);
        for (let i = 0; i < n; i++) {
          const a = res.rows[i], b = ref[i];
          for (const k of ['timeSec', 'midi', 'midiF', 'rms', 'depth', 'amb', 'octFlag']) {
            const av = a[k], bv = b[k] ?? null;
            const eq = (typeof av === 'number' && typeof bv === 'number') ? Math.abs(av - bv) <= 1e-9 * Math.max(1, Math.abs(bv)) : (av === bv || (av == null && bv == null));
            if (!eq) { diff++; if (ex.length < 5) ex.push({ i, k, av, bv }); break; }
          }
        }
        if (res.rows.length !== ref.length) diff += Math.abs(res.rows.length - ref.length);
        if (refStab) {
          const m = Math.min(res.stabRows.length, refStab.length);
          for (let i = 0; i < m; i++) {
            const a = res.stabRows[i], b = refStab[i];
            for (const k of ['midi', 'midiF', 'rms', 'depth', 'amb', 'octFlag']) {
              const av = a[k], bv = b[k] ?? null;
              const eq = (typeof av === 'number' && typeof bv === 'number') ? Math.abs(av - bv) <= 1e-9 * Math.max(1, Math.abs(bv)) : (av === bv || (av == null && bv == null));
              if (!eq) { diffStab++; break; }
            }
          }
          if (res.stabRows.length !== refStab.length) diffStab += Math.abs(res.stabRows.length - refStab.length);
        }
        summary.parity[c.case] = { dataset: c.dataset, rows: res.rows.length, refRows: ref.length, diff, diffStab, refStabRows: refStab ? refStab.length : null,
          pcmShaOk: c.f32Sha ? (res.pcmSha === c.f32Sha) : null, ok: diff === 0 && diffStab === 0, ex };
        if (diff || diffStab) console.error('PARITY FAIL', c.case, JSON.stringify({ rows: res.rows.length, ref: ref.length, diff, diffStab, ex: ex.slice(0, 3) }));
      }
    } catch (e) { vmeta.errors.push({ case: c.case, error: String(e).slice(0, 300) }); console.error('FAIL', v.id, c.case, String(e).slice(0, 200)); }
  }
  summary.variants[v.id] = vmeta;
  fs.writeFileSync(path.join(vdir, 'run-meta.json'), JSON.stringify(vmeta, null, 1) + '\n');
  console.log('DONE variant', v.id, 'cases', Object.keys(vmeta.cases).length, 'errors', vmeta.errors.length);
}
fs.writeFileSync(path.join(HERE, 'out', 'run-summary.json'), JSON.stringify(summary, null, 1) + '\n');
if (summary.parity && Object.keys(summary.parity).length) {
  const fails = Object.entries(summary.parity).filter(([, p]) => !p.ok);
  console.log('PARITY cases', Object.keys(summary.parity).length, 'fails', fails.length, fails.map(([k, p]) => k + ':diff' + p.diff + '/stab' + p.diffStab).join(' '));
}
