import fs from 'node:fs'
import crypto from 'node:crypto'
import path from 'node:path'

const dir = path.dirname(new URL(import.meta.url).pathname)
const raw = (f) => JSON.parse(fs.readFileSync(path.join(dir, 'raw', f), 'utf8'))
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex')
const num = (v) => (Object.is(v, -0) ? 0 : v)
const canonR = (r, i) => {
  const o = {
    i,
    timeSec: num(r.timeSec),
    midiF: r.midiF === undefined ? null : (r.midiF === null ? null : num(r.midiF)),
    midi: r.midi === undefined ? null : r.midi,
    rms: r.rms === undefined ? null : num(r.rms),
    depth: r.depth === undefined ? null : num(r.depth),
    amb: r.amb === undefined ? null : num(r.amb),
    octFlag: r.octFlag === undefined ? null : r.octFlag,
    octProven: r.octProven === undefined ? null : r.octProven,
  }
  return JSON.stringify(o)
}
const canonFrame = (f, i) => {
  const o = {
    i,
    tContent: f.tContent,
    f0Cents: f.f0Cents === undefined ? null : f.f0Cents,
    source: f.source,
    unconfirmed: f.unconfirmed,
    conf: f.conf,
    depth: f.depth,
    rms: f.rms,
    octUp: f.octUp,
    kStar: f.kStar === undefined ? null : f.kStar,
    vetoReason: f.vetoReason === undefined ? null : f.vetoReason,
    creak: f.creak,
    residue: f.residue,
    voiced: f.voiced === undefined ? null : f.voiced,
  }
  return JSON.stringify(o)
}
const R = raw('R.json'), C = raw('C.json'), L = raw('L.json')
fs.writeFileSync(path.join(dir, 'layer-R.ndjson'), R.map(canonR).join('\n') + '\n')
fs.writeFileSync(path.join(dir, 'layer-C.ndjson'), C.map(canonFrame).join('\n') + '\n')
fs.writeFileSync(path.join(dir, 'layer-L.ndjson'), L.map(canonFrame).join('\n') + '\n')
const st = raw('B2-stats.json')
const stats = {
  mode: st.mode, jumpCents: st.jumpCents, gapMs: st.gapMs, markerThresholdCents: st.markerThresholdCents,
  framesIn: st.framesIn, framesOut: st.framesOut, voicedIn: st.voicedIn, voicedOut: st.voicedOut,
  points: st.points, jumpsBefore: st.jumpsBefore, jumpsAfter: st.jumpsAfter, rejected: st.rejected,
  gaps: st.gaps, source: st.source,
}
fs.writeFileSync(path.join(dir, 'layer-L-stats.det.json'), JSON.stringify(stats))
for (const f of ['layer-R.ndjson','layer-C.ndjson','layer-L.ndjson','layer-L-stats.det.json']) {
  const b = fs.readFileSync(path.join(dir, f))
  console.log(f, sha(b), b.length)
}
