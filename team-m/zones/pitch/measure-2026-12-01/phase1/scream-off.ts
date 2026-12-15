import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
const SR=48000,N=2048,HOP=1024
const SCREAM:[number,number][]=[[370,Math.sqrt(0.0089)],[740,Math.sqrt(6.47)],[1110,Math.sqrt(0.18)]]
const CH:[number,number][]=[[196,Math.sqrt(0.040)],[392,Math.sqrt(1)],[588,Math.sqrt(0.447)],[784,Math.sqrt(0.15)],[980,Math.sqrt(0.05)],[1176,Math.sqrt(0.02)]]
function tone(p:[number,number][],sec=1.0){const b=new Float32Array(Math.floor(SR*sec));for(const[f,a]of p)for(let i=0;i<b.length;i++)b[i]+=a*Math.sin(2*Math.PI*f*i/SR);return b}
for(const [name,p] of [['scream',SCREAM],['chorus',CH]] as any){
  const pcm=tone(p)
  for(const m of ['off','lengthen','both'] as any){
    const c:any={}
    for(let o=0;o+N<=pcm.length;o+=HOP){const d=detectFrameMidi(pcm.subarray(o,o+N),SR,{residueMode:'both',octMode:m});if(d.midi!==null)c[d.midi]=(c[d.midi]||0)+1}
    console.log(name.padEnd(7),m.padEnd(9),JSON.stringify(c))
  }
}
