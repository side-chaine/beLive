// UPPER-FIX-8: peak-lattice harmonic fit scores per stab frame for octave candidates (f-12, f, f+12).
import fs from 'node:fs';
const ROOT='/home/nikit/projects/beLive';
const hzOf=(m)=>440*Math.pow(2,(m-69)/12);
function fft(re,im){const n=re.length; for(let i=1,j=0;i<n;i++){let bit=n>>1; for(;j&bit;bit>>=1) j^=bit; j^=bit; if(i<j){let t=re[i];re[i]=re[j];re[j]=t; t=im[i];im[i]=im[j];im[j]=t;}}
 for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len; const wr=Math.cos(ang), wi=Math.sin(ang);
  for(let i=0;i<n;i+=len){let cr=1,ci=0; for(let k=0;k<len/2;k++){const ur=re[i+k], ui=im[i+k]; const vr=re[i+k+len/2]*cr - im[i+k+len/2]*ci; const vi=re[i+k+len/2]*ci + im[i+k+len/2]*cr; re[i+k]=ur+vr; im[i+k]=ui+vi; re[i+k+len/2]=ur-vr; im[i+k+len/2]=ui-vi; const ncr=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=ncr;}}}}
function spectrum(pcm,off){const N=2048; const re=new Float64Array(N), im=new Float64Array(N);
 for(let i=0;i<N;i++){const x=pcm[off+i]||0; const w=0.5-0.5*Math.cos(2*Math.PI*i/N); re[i]=x*w;}
 fft(re,im); const mag=new Float64Array(N/2); for(let i=0;i<N/2;i++) mag[i]=Math.sqrt(re[i]*re[i]+im[i]*im[i]);
 return mag;}
const sr=48000, bin=sr/2048;
function peaksOf(mag){const out=[]; const lo=Math.max(3,Math.ceil(80/bin)), hi=Math.min(mag.length-2,Math.floor(4000/bin));
 // local floor via median of all mags in band
 const arr=[]; for(let i=lo;i<=hi;i++) arr.push(mag[i]); arr.sort((a,b)=>a-b); const floor=arr[Math.floor(arr.length/2)];
 for(let i=lo;i<=hi;i++){ if(mag[i]>mag[i-1]&&mag[i]>=mag[i+1]&&mag[i]>6*floor){ out.push({f:i*bin,m:mag[i]}); } }
 out.sort((a,b)=>b.m-a.m); const top=out.slice(0,14);
 // normalize magnitudes relative to sum
 const sum=top.reduce((s,p)=>s+p.m,0)||1; return top.map(p=>({f:p.f,m:p.m/sum}));
}
function score(peaks, f0){let exp=0, unexp=0; for(const p of peaks){ let k=Math.round(p.f/f0); let expl=false;
 if(k>=1 && k<=12){ const cents=1200*Math.log2(p.f/(k*f0)); if(Math.abs(cents)<=45){ expl=true; exp += p.m/k; } }
 if(!expl) unexp += p.m; } return {score: exp - 0.5*unexp, exp, unexp};}
const BTH='team-m/reports/bug-profiles/bth-full-2026-12-17', E3='team-m/reports/research-detector-2026-12-17/e3e5', P2='team-m/reports/pilot-sublift-2026-12-17';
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
    const off=Math.round(r.timeSec*48000-1024); const mag=spectrum(pcm,Math.max(0,off));
    const pk=peaksOf(mag);
    const f=hzOf(r.midiF);
    const s={};
    for(const d of [-12,0,12]){ const sc=score(pk, hzOf(r.midiF+d)); s[d]=+sc.score.toFixed(4); }
    return [s[-12],s[0],s[12]];
  });
  out[c.id]={ds:c.ds,s0:c.s0,feats}; console.log('lat',c.id);
}
fs.writeFileSync('out/feat-lattice.json',JSON.stringify(out));
console.log('WROTE');
