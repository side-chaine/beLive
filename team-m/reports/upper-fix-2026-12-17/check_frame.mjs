import fs from 'node:fs';
import { detectFrameMidi, goertzel, hannCopy, computeCmnd } from './scratch/build/entry.mjs';
const buf = fs.readFileSync('/home/nikit/projects/beLive/team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-01_104_slice.f32');
const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
for (const tRel of [5.589, 5.6, 5.611, 5.589333]) {
  const off = Math.round(tRel * 48000 - 1024);
  const fr = pcm.subarray(off, off + 2048);
  const r = detectFrameMidi(fr, 48000, { octMode: 'off', octaveDipLift: false });
  const w = hannCopy(fr);
  const E = (f) => +goertzel(w, 48000, f).toFixed(3);
  console.log('tRel', tRel, '->', r.midiF?.toFixed(2), 'midi', r.midi, 'depth', r.depth?.toFixed(3), 'E(329.6)', E(329.6), 'E(659.2)', E(659.2), 'E(783.9)', E(783.9), 'E(164.8)', E(164.8));
}
