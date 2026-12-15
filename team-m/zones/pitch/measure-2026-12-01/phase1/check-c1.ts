import fs from 'node:fs'
import { matchCanon } from './canon-c1'
const D='team-m/zones/pitch/measure-2026-12-01/phase1'
const ref=JSON.parse(fs.readFileSync(D+'/bth-melody.json','utf8')).notes
for (const b of ['base','legacySub','both','bothSub']) {
  const notes=JSON.parse(fs.readFileSync(D+'/blobs-'+b+'.json','utf8')).base.blobsList
  const r=matchCanon(notes,ref,-0.05)
  console.log(b,JSON.stringify(r.counts),'orphans',r.orphanEvents,'recall',r.exactRecall,'downShare',r.octDownShare)
}
