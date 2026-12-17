import fs from 'node:fs';
import path from 'node:path';
import { computeCmnd, goertzel, hannCopy, peakProminence, oddCombScoreHann, guardUp, lengthenAllowed, PI_ODD, PI_DEFAULT } from './scratch/build/entry.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..', '..');
const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
function pcmOf(rel) { const buf = fs.readFileSync(path.join(ROOT, rel)); return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); }
function frameAt(pcm, tRel) { const off = Math.round(tRel * 48000 - 1024); return pcm.subarray(Math.max(0, off), Math.max(0, off) + 2048); }

const CASES = [
  { id: 'BTH-FULL-01', f32: 'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-01_104_slice.f32', s0: 59.0 },
  { id: 'BTH-FULL-02', f32: 'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-02_120_slice.f32', s0: 75.0 },
  { id: 'BTH-FULL-03', f32: 'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-03_127_slice.f32', s0: 82.0 },
  { id: 'BTH-FULL-04', f32: 'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-04_133_slice.f32', s0: 88.0 },
  { id: 'BTH-FULL-05', f32: 'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-05_201_slice.f32', s0: 116.0 },
  { id: 'BTH-2M10', f32: 'team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slices/BTH-2M10-slice.f32', s0: 125.0 },
];
// features per frame: chosen midiF from base rows
const out = {};
for (const c of CASES) {
  const pcm = pcmOf(c.f32);
  const rows = JSON.parse(fs.readFileSync(`out/base/${c.id === 'BTH-2M10' ? 'BTH-2M10' : 'BTH9'}/${c.id}/raw-rows.json`, 'utf8'));
  const feats = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.midiF == null) { feats.push(null); continue; }
    const tAbs = c.s0 + r.timeSec;
    const frame = frameAt(pcm, r.timeSec);
    const w = hannCopy(frame);
    const f = hzOf(r.midiF);
    const pr = peakProminence(w, 48000, f);
    const prHalf = peakProminence(w, 48000, f / 2);
    const oddF = oddCombScoreHann(w, 48000, f).score;
    const oddHalf = oddCombScoreHann(w, 48000, f / 2).score;
    const gUp = guardUp(frame, 48000, f);
    const lg = lengthenAllowed(frame, 48000, f);
    feats.push({ tAbs: +tAbs.toFixed(4), midiF: +r.midiF.toFixed(3), depth: +r.depth.toFixed(3), pr: +pr.toFixed(1), prHalf: +prHalf.toFixed(1), oddF: +oddF.toFixed(1), oddHalf: +oddHalf.toFixed(1), guardVeto: gUp.veto, guardK: gUp.bestK, guardBest: +gUp.best.toFixed(1), lengthenAllow: lg.allow, lenScore: +lg.target.score.toFixed(1) });
  }
  out[c.id] = { s0: c.s0, feats };
}
fs.writeFileSync('out/feat-dump.json', JSON.stringify(out));
console.log('wrote feat-dump', Object.keys(out).map((k) => k + ':' + out[k].feats.length).join(' '));
