import fs from 'node:fs'
import crypto from 'node:crypto'
import { analyzePcm } from '../../../../../src/sandbox702/upcoming-notes'

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex')
const b = fs.readFileSync('/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm')
const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
const a = analyzePcm(pcm, 48000)
const c = analyzePcm(pcm, 48000, { residueMode: 'legacy' })
const sa = sha(JSON.stringify(a)), sc = sha(JSON.stringify(c))
console.log(JSON.stringify({ notes: a.length, shaDefault: sa, shaLegacy: sc, byteIdentical: sa === sc }, null, 1))
