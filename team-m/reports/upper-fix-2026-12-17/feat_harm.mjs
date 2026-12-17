// UPPER-FIX-7: harmonic features on STAB rows for all 25 cases (odd-comb scores at f/2, f, 2f + peak prominence)
import fs from 'node:fs';
import { goertzel, hannCopy, peakProminence, oddCombScoreHann } from './scratch/build/entry.mjs';
const ROOT='/home/nikit/projects/beLive';
const hzOf=(m)=>440*Math.pow(2,(m-69)/12);
const BTH='team-m/reports/bug-profiles/bth-full-2026-12-17';
const E3='team-m/reports/research-detector-2026-12-17/e3e5';
const P2='team-m/reports/pilot-sublift-2026-12-17';
const man=JSON.parse(fs.readFileSync(`${ROOT}/${BTH}/manifest.json`,'utf8'));
const prereg=JSON.parse(fs.readFileSync(`${ROOT}/${E3}/E3-E5-PREREG-2026-12-17.json`,'utf8'));
const cases=[];
for(const w of man.windows) cases.push({id:w.id,ds:'BTH9',s0:w.slice.start_s,f32:`${ROOT}/${BTH}/${w.slice.files.f32}`});
cases.push({id:'BTH-2M10',ds:'BTH-2M10',s0:125.0,f32:`${ROOT}/${P2}/bth-2m10/slices/BTH-2M10-slice.f32`});
for(const w of prereg.selection.windows){const sm=JSON.parse(fs.readFileSync(`${ROOT}/${E3}/out/slices/${w.adj}/slice-meta.json`,'utf8'));cases.push({id:w.adj,ds:'A-15',s0:sm.slice_start_s,f32:`${ROOT}/${E3}/out/slices/${w.adj}/slice.f32`});}
const out={};
for(const c of cases){
  const buf=fs.readFileSync(c.f32); const pcm=new Float32Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
  const rows=JSON.parse(fs.readFileSync(`out/base/${c.ds}/${c.id}/stab-rows.json`,'utf8'));
  const feats=rows.map((r)=>{
    if(r.midiF==null) return null;
    const off=Math.round(r.timeSec*48000-1024);
    const fr=pcm.subarray(Math.max(0,off),Math.max(0,off)+2048); const w=hannCopy(fr);
    const f=hzOf(r.midiF);
    const oF=oddCombScoreHann(w,48000,f).score, oH=oddCombScoreHann(w,48000,f/2).score, oU=oddCombScoreHann(w,48000,f*2).score;
    const pF=peakProminence(w,48000,f), pH=peakProminence(w,48000,f/2), pU=peakProminence(w,48000,f*2);
    return [oF,oH,oU,pF,pH,pU];
  });
  out[c.id]={ds:c.ds,s0:c.s0,feats}; console.log('h',c.id);
}
fs.writeFileSync('out/feat-stab-harm.json',JSON.stringify(out));
console.log('WROTE out/feat-stab-harm.json');
