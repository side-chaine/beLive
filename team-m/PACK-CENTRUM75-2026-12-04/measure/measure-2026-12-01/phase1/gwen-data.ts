import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
const ROOT=path.resolve('..','..','..','..','..'),SR=48000,N=2048,HOP=1024
function dump(slug:string,t0:number,t1:number,mode:any){const b=fs.readFileSync(ROOT+'/team-m/PICHZ-RUN/pcm/'+slug+'.pcm');const pcm=new Float32Array(b.buffer,b.byteOffset,Math.floor(b.byteLength/4));const out:string[]=[];for(let o=0;o+N<=pcm.length;o+=HOP){const t=(o+N/2)/SR;if(t<t0||t>t1)continue;const d:any=detectFrameMidi(pcm.subarray(o,o+N),SR,{residueMode:mode});out.push([t.toFixed(3),d.midi===null?'null':d.midi,d.midiF===undefined?'':d.midiF.toFixed(2),d.depth.toFixed(3),(d.rms??0).toFixed(4),d.octFlag??0].join(','))}return out}
const a=dump('breaking-the-habit',33.045,34.517,'both')
const c=dump('crawling',48.80,49.40,'both')
fs.writeFileSync(ROOT+'/team-m/zones/pitch/measure-2026-12-01/phase1/gwen-data-bth33.csv','timeSec,midi,midiF,depth,rms,octFlag\n'+a.join('\n'))
fs.writeFileSync(ROOT+'/team-m/zones/pitch/measure-2026-12-01/phase1/gwen-data-crawl49.csv','timeSec,midi,midiF,depth,rms,octFlag\n'+c.join('\n'))
console.log('bth rows',a.length,'crawl rows',c.length)
console.log('crawl sample',c.slice(0,8).join(' | '))
