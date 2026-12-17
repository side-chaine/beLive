import fs from 'node:fs';
import { computeCmnd, goertzel, hannCopy, peakProminence, oddCombScoreHann } from './scratch/build/entry.mjs';
const hzOf=(m)=>440*Math.pow(2,(m-69)/12);
function pcmOf(rel){const b=fs.readFileSync('/home/nikit/projects/beLive/'+rel);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
function frameAt(pcm,tRel){const off=Math.round(tRel*48000-1024);return pcm.subarray(Math.max(0,off),Math.max(0,off)+2048);}
const cases={
 'BTH-2M10':{f32:'team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slices/BTH-2M10-slice.f32',s0:125.0},
 'BTH-FULL-03':{f32:'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-03_127_slice.f32',s0:82.0},
 'BTH-FULL-04':{f32:'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-04_133_slice.f32',s0:88.0},
 'BTH-FULL-05':{f32:'team-m/reports/bug-profiles/bth-full-2026-12-17/slices/BTH-FULL-05_201_slice.f32',s0:116.0},
};
const rowsOf={};
for(const c of Object.keys(cases)){const ds=c==='BTH-2M10'?'BTH-2M10':'BTH9';rowsOf[c]=JSON.parse(fs.readFileSync(`out/base/${ds}/${c}/raw-rows.json`));}
const spec=[
 ['BTH-2M10',[127.795,127.816,127.837,127.859,127.880,127.901] ],
 ['BTH-2M10',[127.752,127.773] ],
 ['BTH-FULL-03',[91.237,91.259,91.280,91.301,91.323,91.344]],
 ['BTH-FULL-04',[91.243,91.264,91.285,91.307,91.328,91.349]],
 ['BTH-FULL-04',[93.099,93.120,93.205,93.291,93.461]],
 ['BTH-FULL-05',[121.397,121.419,121.440,121.461]],
];
for(const [cid,targets] of spec){
  const c=cases[cid]; const pcm=pcmOf(c.f32); const rows=rowsOf[cid];
  for(const tAbs of targets){
    const r=rows.find(r=>Math.abs(c.s0+r.timeSec-tAbs)<0.013);
    if(!r) continue;
    const fr=frameAt(pcm,r.timeSec); const w=hannCopy(fr);
    const f=hzOf(r.midiF??r.midi);
    const oF=oddCombScoreHann(w,48000,f).score, oH=oddCombScoreHann(w,48000,f/2).score;
    const pF=peakProminence(w,48000,f), pH=peakProminence(w,48000,f/2);
    const E=(x)=>goertzel(w,48000,x);
    console.log(`${cid} t=${tAbs} midiF=${r.midiF.toFixed(1)} depth=${r.depth.toFixed(2)} amb=${r.amb?.toFixed(2)} | odd(f)=${oF.toFixed(1)} odd(f/2)=${oH.toFixed(1)} pr(f)=${pF.toFixed(1)} pr(f/2)=${pH.toFixed(1)} | E(f)=${E(f).toFixed(3)} E(f/2)=${E(f/2).toFixed(3)} E(2f)=${E(2*f).toFixed(3)} E(3f/2)=${E(1.5*f).toFixed(3)} E(3f)=${E(3*f).toFixed(3)}`);
  }
}
