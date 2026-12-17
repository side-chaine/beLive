import fs from 'node:fs';
import { goertzel, hannCopy } from './scratch/build/entry.mjs';
const buf = fs.readFileSync('/home/nikit/projects/beLive/team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-01_104_slice.f32');
const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
for (const tAbs of [64.6, 64.8]) {
  const off = Math.round((tAbs - 59) * 48000 - 1024);
  const w = hannCopy(pcm.subarray(off, off + 2048));
  const peaks = [];
  for (let f = 150; f <= 900; f += 3) {
    const e = goertzel(w, 48000, f);
    peaks.push([f, e]);
  }
  peaks.sort((a, b) => b[1] - a[1]);
  console.log('t', tAbs, 'top30:', peaks.slice(0, 30).map(([f, e]) => `${f}:${e.toFixed(3)}`).join(' '));
}
