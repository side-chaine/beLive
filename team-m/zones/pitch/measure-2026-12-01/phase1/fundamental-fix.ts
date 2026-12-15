import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
const SR=48000,N=2048
function tone(p:[number,number][],sec=0.6){const b=new Float32Array(Math.floor(SR*sec));for(const[f,a]of p)for(let i=0;i<b.length;i++)b[i]+=a*Math.sin(2*Math.PI*f*i/SR);return b.subarray(0,N)}
const cases:[string,[number,number][]][]=[
 ['скрим 370/740/1110',[[370,Math.sqrt(0.0089)],[740,Math.sqrt(6.47)],[1110,Math.sqrt(0.18)]]],
 ['MF H1=0 196',[[196,0],[392,0.85],[588,0.40],[784,0.15]]],
 ['припев C4 слабый H1',[[261.63,Math.sqrt(0.04)],[523.26,1],[784.89,Math.sqrt(0.447)]]],
 ['чистая C4',[[261.63,0.6],[523.26,1],[784.89,0.3]]],
]
for(const [n,p] of cases){
  const f=tone(p)
  const row:string[]=[]
  for(const m of ['off','fundamental','lengthen','both'] as any){
    const d=detectFrameMidi(f,SR,{residueMode:'both',octMode:m})
    row.push(m+'='+(d.midi??'null'))
  }
  console.log(n.padEnd(24),row.join('  '))
}
