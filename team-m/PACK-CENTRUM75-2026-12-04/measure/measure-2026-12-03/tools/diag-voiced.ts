import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'
const DIR = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-03/dumps-layer'
const P: HitParams = { hopSamples:1024, sampleRateHz:48000, confFloor:0.12, zoneInCents:35.8, zoneOutCents:50, windowFrames:7, confirmFrames:2, maxGapFrames:1, depthMax:0.5, octaveCents:600 }
function otsu(values: readonly number[], bins=256){let lo=Infinity,hi=-Infinity;for(const v of values){if(v<lo)lo=v;if(v>hi)hi=v}
 const h=new Float64Array(bins),span=hi-lo;for(const v of values){let b=Math.floor(((v-lo)/span)*bins);if(b>=bins)b=bins-1;if(b<0)b=0;h[b]+=1}
 const total=values.length;let sumAll=0;for(let b=0;b<bins;b+=1)sumAll+=b*h[b];let wB=0,sumB=0,best=-1,bestT=0
 for(let b=0;b<bins;b+=1){wB+=h[b];if(wB===0)continue;const wF=total-wB;if(wF===0)break;sumB+=b*h[b];const mB=sumB/wB,mF=(sumAll-sumB)/wF;const bt=wB*wF*(mB-mF)*(mB-mF);if(bt>best){best=bt;bestT=b}}
 return lo+((bestT+1)/bins)*span}
function toS(rows:any[]):HitSample[]{return rows.map(r=>{const c=r.midiF!==null?r.midiF*100:(r.midi!==null?r.midi*100:null);const conf=r.midi!==null?Math.max(0.05,Math.min(1,1-r.depth)):0;return{frame:{tContent:r.t,f0Cents:c,source:c===null?'none':'ref',unconfirmed:false,conf,depth:r.depth,rms:r.rms,octUp:false,kStar:null,vetoReason:null,creak:false,residue:false} as Frame,targetCents:r.refCents}})}
for(const slug of process.argv.slice(2)){
 const rows:any[]=fs.readFileSync(path.join(DIR,slug+'.jsonl'),'utf8').trim().split('\n').map(l=>JSON.parse(l))
 const thr=otsu(rows.map(r=>r.rms));const v=hitTrack(toS(rows),P)
 const buckets:{jnv:number[],vj:number[],vnj:number[]}={jnv:[],vj:[],vnj:[]}
 for(let i=0;i<rows.length;i++){const vo=rows[i].rms>thr;const ju=v[i].reason==='ok'
  if(ju&&vo)buckets.vj.push(rows[i].rms);else if(ju&&!vo)buckets.jnv.push(rows[i].rms);else if(!ju&&vo)buckets.vnj.push(rows[i].rms)}
 const stat=(a:number[])=>{if(!a.length)return 'n=0';const s=[...a].sort((x,y)=>x-y);return `n=${a.length} min=${s[0].toFixed(4)} p25=${s[Math.floor(0.25*s.length)].toFixed(4)} med=${s[s.length>>1].toFixed(4)} max=${s[s.length-1].toFixed(4)}`}
 console.log(slug,'otsu',thr.toFixed(4));console.log('  voiced&judged   ',stat(buckets.vj));console.log('  judged&!voiced  ',stat(buckets.jnv));console.log('  voiced&!judged  ',stat(buckets.vnj))
}
