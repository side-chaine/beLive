import fs from 'node:fs';
import { stabilizeFrames } from './scratch/build/base.mjs';
const inFile=process.argv[2], outFile=process.argv[3];
const rows=JSON.parse(fs.readFileSync(inFile,'utf8'));
const stab=stabilizeFrames(rows,{octaveDipLift:false});
const out=stab.map(r=>({timeSec:r.timeSec,midi:r.midi,midiF:r.midiF??null,rms:r.rms??null,depth:r.depth,amb:r.amb??0,octFlag:r.octFlag??0}));
fs.writeFileSync(outFile,JSON.stringify(out));
