import fs from 'node:fs';
function fft(re,im){const n=re.length; for(let i=1,j=0;i<n;i++){let bit=n>>1; for(;j&bit;bit>>=1) j^=bit; j^=bit; if(i<j){let t=re[i];re[i]=re[j];re[j]=t; t=im[i];im[i]=im[j];im[j]=t;}}
 for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len; const wr=Math.cos(ang), wi=Math.sin(ang);
  for(let i=0;i<n;i+=len){let cr=1,ci=0; for(let k=0;k<len/2;k++){const ur=re[i+k], ui=im[i+k]; const vr=re[i+k+len/2]*cr - im[i+k+len/2]*ci; const vi=re[i+k+len/2]*ci + im[i+k+len/2]*cr; re[i+k]=ur+vr; im[i+k]=ui+vi; re[i+k+len/2]=ur-vr; im[i+k+len/2]=ui-vi; const ncr=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=ncr;}}}}
const sr=48000, bin=sr/2048;
function pk(pcm,rel,label){const off=Math.round(rel*48000-1024); const N=2048; const re=new Float64Array(N), im=new Float64Array(N);
 for(let i=0;i<N;i++){const w=0.5-0.5*Math.cos(2*Math.PI*i/N); re[i]=(pcm[off+i]||0)*w;} fft(re,im);
 const mag=[]; for(let i=0;i<N/2;i++) mag.push(Math.hypot(re[i],im[i]));
 const arr=mag.slice(4,171).sort((a,b)=>a-b); const floor=arr[Math.floor(arr.length/2)];
 const out=[]; for(let i=4;i<171;i++) if(mag[i]>mag[i-1]&&mag[i]>=mag[i+1]&&mag[i]>6*floor) out.push([i*bin, mag[i]]);
 out.sort((a,b)=>b[1]-a[1]);
 console.log(label, out.slice(0,10).map(([f,m])=>`${f.toFixed(0)}:${m.toFixed(1)}`).join(' '));
}
const p10=fs.readFileSync('/home/nikit/projects/beLive/team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slices/BTH-2M10-slice.f32'); const b10=new Float32Array(p10.buffer.slice(p10.byteOffset,p10.byteOffset+p10.byteLength));
for(const t of [125.875,126.216,133.427,127.837]) pk(b10,t-125,`2:10 ${t}`);
