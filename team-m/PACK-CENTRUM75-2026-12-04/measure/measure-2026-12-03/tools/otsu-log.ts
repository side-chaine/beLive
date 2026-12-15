import fs from 'node:fs'
import path from 'node:path'
const DIR='/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-03/dumps-layer'
function otsu(values: readonly number[], bins=256){let lo=Infinity,hi=-Infinity;for(const v of values){if(v<lo)lo=v;if(v>hi)hi=v}
 const h=new Float64Array(bins),span=hi-lo;for(const v of values){let b=Math.floor(((v-lo)/span)*bins);if(b>=bins)b=bins-1;if(b<0)b=0;h[b]+=1}
 const total=values.length;let sumAll=0;for(let b=0;b<bins;b+=1)sumAll+=b*h[b];let wB=0,sumB=0,best=-1,bestT=0
 for(let b=0;b<bins;b+=1){wB+=h[b];if(wB===0)continue;const wF=total-wB;if(wF===0)break;sumB+=b*h[b];const mB=sumB/wB,mF=(sumAll-sumB)/wF;const bt=wB*wF*(mB-mF)*(mB-mF);if(bt>best){best=bt;bestT=b}}
 return lo+((bestT+1)/bins)*span}
for(const slug of process.argv.slice(2)){
 const rows:any[]=fs.readFileSync(path.join(DIR,slug+'.jsonl'),'utf8').trim().split('\n').map(l=>JSON.parse(l))
 const r:number[]=rows.map(x=>x.rms)
 const lin=otsu(r)
 const lg=rows.map(x=>Math.log10(Math.max(x.rms,1e-6)))
 const thrLog=otsu(lg); const thr=Math.pow(10,thrLog)
 const share=(rs:number[],t:number)=>rs.filter(v=>v>t).length/rs.length*100
 const silence=rs_silence(r)
 console.log(`${slug}: lin ${lin.toFixed(4)} share ${share(r,lin).toFixed(2)}% | log ${thr.toFixed(4)} share ${share(r,thr).toFixed(2)}% | rms<0.005 ${silence.toFixed(2)}%`)
}
function rs_silence(r:number[]){return r.filter(v=>v<0.005).length/r.length*100}
