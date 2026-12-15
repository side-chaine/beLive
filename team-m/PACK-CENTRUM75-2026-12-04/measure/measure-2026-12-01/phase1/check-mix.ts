import fs from 'node:fs'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
const b=fs.readFileSync('team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm')
const pcm=new Float32Array(b.buffer,b.byteOffset,Math.floor(b.byteLength/4))
const SR=48000,N=2048,H=1024
const raw:any[]=[]
for(let o=0;o+N<=pcm.length;o+=H){const d:any=detectFrameMidi(pcm.subarray(o,o+N),SR);if(d.midi!==null)raw.push({timeSec:(o+N/2)/SR,midi:d.midi,midiF:d.midiF,depth:d.depth,amb:d.amb})}
const sub=applySubharmonicLift(raw,pcm,SR,N).rows
for(const [name,rows] of [['base',raw],['both+sub',sub]] as any){
 const w=rows.filter((r:any)=>r.timeSec>=33.045&&r.timeSec<=34.517)
 const c:any={};for(const r of w)c[r.midi]=(c[r.midi]||0)+1
 console.log(name,JSON.stringify(c))
}
