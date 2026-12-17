import fs from 'node:fs';
import path from 'node:path';
import { goertzel, hannCopy } from './scratch/build/entry.mjs';
const buf = fs.readFileSync('/home/nikit/projects/beLive/team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-01_104_slice.f32');
const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
for (const tAbs of [64.5, 64.6, 64.7, 64.8, 64.9]) {
  const off = Math.round((tAbs - 59) * 48000 - 1024);
  const w = hannCopy(pcm.subarray(off, off + 2048));
  const E = (m) => +goertzel(w, 48000, hz(m)).toFixed(3);
  console.log('t', tAbs, 'E(45)', E(45), 'E(52)', E(52), 'E(57)', E(57), 'E(64)', E(64), 'E(66)', E(66), 'E(76)', E(76), 'E(69)', E(69));
}
