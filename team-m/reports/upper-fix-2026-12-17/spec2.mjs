import fs from 'node:fs';
import { goertzel, hannCopy } from './scratch/build/entry.mjs';
function pcmOf(rel){const b=fs.readFileSync('/home/nikit/projects/beLive/'+rel);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
function peaks(pcm,tRel,label){
  const off=Math.round(tRel*48000-1024); const fr=pcm.subarray(Math.max(0,off),Math.max(0,off)+2048); const w=hannCopy(fr);
  const out=[]; for(let f=80;f<=1200;f+=2){out.push([f,goertzel(w,48000,f)]);} out.sort((a,b)=>b[1]-a[1]);
  console.log(label, out.slice(0,10).map(([f,e])=>`${f}:${e.toFixed(3)}`).join(' '));
}
const p10=pcmOf('team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slices/BTH-2M10-slice.f32');
for(const t of [127.795,127.752,127.965,127.923]) peaks(p10,t-125,`2:10 ${t}`);
const p04=pcmOf('team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-04_133_slice.f32');
for(const t of [91.243,91.264,91.285,93.099,93.12]) peaks(p04,t-88,`1:33 ${t}`);
const p03=pcmOf('team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-03_127_slice.f32');
for(const t of [91.237,91.259,91.28]) peaks(p03,t-82,`1:27 ${t}`);
