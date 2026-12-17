import fs from 'node:fs';
import path from 'node:path';
import { computeCmnd } from './scratch/build/entry.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..', '..');
function pcmOf(rel) { const buf = fs.readFileSync(path.join(ROOT, rel)); return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); }
function frameAt(pcm, tRel) { const off = Math.round(tRel * 48000 - 1024); return pcm.subarray(Math.max(0, off), Math.max(0, off) + 2048); }
function dumpMinima(frame, label) {
  const sr = 48000;
  const tauMax = Math.min(Math.floor(sr / 65), frame.length - 2);
  const tauMin = Math.max(2, Math.floor(sr / 1050));
  const { cmnd } = computeCmnd(frame, tauMax, tauMin);
  let depthMin = Infinity, tauAtMin = -1;
  for (let t = tauMin; t <= tauMax; t++) if (cmnd[t] < depthMin) { depthMin = cmnd[t]; tauAtMin = t; }
  const mins = [];
  for (let t = tauMin + 1; t < tauMax; t++) if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && cmnd[t] < 0.8) mins.push({ tau: t, d: +cmnd[t].toFixed(3), f: +(sr / t).toFixed(1), midi: +(69 + 12 * Math.log2((sr / t) / 440)).toFixed(1) });
  console.log('=== ' + label, '| depthMin', depthMin.toFixed(4), 'tau@', tauAtMin, 'midi', (69 + 12 * Math.log2((sr / tauAtMin) / 440)).toFixed(2), '| mins:', JSON.stringify(mins.slice(0, 14)));
}
const pcm01 = pcmOf('team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-01_104_slice.f32'); // s0=59
for (const t of [63.8, 64.6, 63.3, 63.5, 64.5, 64.7]) dumpMinima(frameAt(pcm01, t - 59), `1:04 t=${t}`);
const pcm04 = pcmOf('team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-04_133_slice.f32'); // s0=88
for (const t of [93.1, 93.2, 91.3, 90.77]) dumpMinima(frameAt(pcm04, t - 88), `1:33 t=${t}`);
