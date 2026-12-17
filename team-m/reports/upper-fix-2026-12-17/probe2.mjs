import fs from 'node:fs';
import { computeCmnd } from './scratch/build/entry.mjs';
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function load(rel){const b=fs.readFileSync(rel);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
function dump(pcm,s0,tAbs){
  const off=Math.round((tAbs-s0)*48000-1024); const fr=pcm.subarray(off,off+2048);
  const tauMax=Math.min(Math.floor(48000/65),fr.length-2), tauMin=Math.max(2,Math.floor(48000/1050));
  const {cmnd}=computeCmnd(fr,tauMax,tauMin);
  let dm=Infinity,ta=0; for(let t=tauMin;t<=tauMax;t++) if(cmnd[t]<dm){dm=cmnd[t];ta=t;}
  const mins=[]; for(let t=tauMin+1;t<tauMax;t++) if(cmnd[t]<=cmnd[t-1]&&cmnd[t]<=cmnd[t+1]&&cmnd[t]<0.8) mins.push([t,+cmnd[t].toFixed(3),+(69+12*Math.log2((48000/t)/440)).toFixed(1)]);
  console.log(`t=${tAbs} depthMin ${dm.toFixed(3)}@${ta}(${(69+12*Math.log2((48000/ta)/440)).toFixed(1)})`, JSON.stringify(mins.slice(0,10)));
}
const B='/home/nikit/projects/beLive/team-m/reports/bug-profiles/bth-full-2026-12-17/slices/';
const pcm1=load(B+'BTH-FULL-01_104_slice.f32');
for(const t of [61.155,61.219,62.243,62.904,63.075]) dump(pcm1,59.0,t);
const pcm2=load(B+'BTH-FULL-02_120_slice.f32');
for(const t of [79.309,81.677]) dump(pcm2,75.0,t);
