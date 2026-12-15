import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../../src/components/pitchviz/a8-raw-source'
const ROOT=path.resolve('..','..','..','..','..'),SR=48000,N=2048,HOP=1024,SHIFT=-0.05
const ref=JSON.parse(fs.readFileSync(ROOT+'/team-m/zones/pitch/measure-2026-12-01/phase1/bth-melody.json','utf8')).notes
const b=fs.readFileSync(ROOT+'/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm')
const pcm=new Float32Array(b.buffer,b.byteOffset,Math.floor(b.byteLength/4))
function rows(mode:any){const o:any[]=[];for(let x=0;x+N<=pcm.length;x+=HOP){const d:any=detectFrameMidi(pcm.subarray(x,x+N),SR,{residueMode:mode});if(d.midi!==null)o.push({timeSec:(x+N/2)/SR,midi:d.midi,midiF:d.midiF,depth:d.depth,amb:d.amb})}return o}
function ghostFrac(rows:any[],t0:number,t1:number,key:'midi'|'midiF'){let n=0,h=0;for(const r of rows){if(r.timeSec<t0||r.timeSec>t1)continue;const t=r.timeSec+SHIFT;const rr=ref.find((q:any)=>t>=q.t0&&t<=q.t1);if(!rr)continue;n++;const v=key==='midi'?r.midi:Math.round(r.midiF??r.midi);if(Math.abs(v-(rr.midi-12))<=1)h++}return n?[+(h/n).toFixed(3),n]:[NaN,0]}
const A=rows('legacy'),B=rows('both'),C=applySubharmonicLift(B,pcm,SR,N).rows,D=C.map((r:any)=>{const c={...r};delete c.octLifted;return c})
const out:any={}
for(const [name,t0,t1] of [['C1',47.94,77.61],['C2',105.5,130.66],['C3',148.65,196]] as any){
 const r:any={}
 for(const [bn,rs] of [['A',A],['B',B],['C',C],['D',D]] as any){const st=stabilizeFrames(rs as any,{octaveDipLift:true}) as any[];const cl=classifyOctFragments(st as any,{W:13,G:4,Lmax:8,dtSec:1024/44100,glissMinStPerSec:0.5} as any) as any;const di=smoothDisplayRows(cl.rows as any[]) as any[];r[bn]={raw:ghostFrac(rs,t0,t1,'midi'),stab:ghostFrac(st,t0,t1,'midi'),cls:ghostFrac(cl.rows,t0,t1,'midi'),display:ghostFrac(di,t0,t1,'midiF')}}
 out[name]=r
}
fs.writeFileSync(ROOT+'/team-m/zones/pitch/measure-2026-12-01/phase1/e1-gwen-chorus.json',JSON.stringify(out,null,1))
console.log(JSON.stringify(out,null,1))
