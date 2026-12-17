import fs from 'node:fs';
import { detectFrameMidi, goertzel, hannCopy } from './scratch/build/entry.mjs';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function dump(file, s0, tAbs, refMidi) {
  const buf = fs.readFileSync(file);
  const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const off = Math.round((tAbs - s0) * 48000 - 1024);
  const fr = pcm.subarray(off, off + 2048);
  const r = detectFrameMidi(fr, 48000, { octMode: 'off', octaveDipLift: false });
  const w = hannCopy(fr);
  console.log(`t=${tAbs} det midiF ${r.midiF?.toFixed(2)} (ref ${refMidi}) | E(ref) ${goertzel(w,48000,hz(refMidi)).toFixed(3)} E(det) ${goertzel(w,48000,hz(r.midiF)).toFixed(3)} E(ref+12) ${goertzel(w,48000,hz(refMidi+12)).toFixed(3)} E(det+12) ${goertzel(w,48000,hz(r.midiF+12)).toFixed(3)}`);
}
const BTH='team-m/reports/bug-profiles/bth-full-2026-12-17/slices/';
dump(BTH+'BTH-FULL-02_120_slice.f32', 75.0, 79.523, 52);
dump(BTH+'BTH-FULL-02_120_slice.f32', 75.0, 83.96, 54);
dump(BTH+'BTH-FULL-04_133_slice.f32', 88.0, 93.099, 55);
dump(BTH+'BTH-FULL-04_133_slice.f32', 88.0, 91.264, 55);
dump(BTH+'BTH-FULL-03_127_slice.f32', 82.0, 85.797, 52);
dump(BTH+'BTH-FULL-05_201_slice.f32', 116.0, 121.419, 66);
