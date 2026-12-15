// Read-only diagnostic: Crawling base vs octroot on the visible blobs path.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const PCM = path.join(ROOT, 'team-m/PICHZ-RUN/pcm/crawling.pcm')
const REF = path.join(ROOT, 'team-m/PITCH-BENCH/refs/crawling.json')
const OFF = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/out/crawling-result.json'), 'utf8')).offset?.offsetSec ?? 0
const SR = 48000, FRAME = 2048, HOP = 1024
const b = fs.readFileSync(PCM)
const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
const ref = JSON.parse(fs.readFileSync(REF, 'utf8')).notes as any[]

function median(a: number[]) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }
function detectRows(mode: 'legacy' | 'both') {
  const out: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { residueMode: mode })
    if (d.midi === null) continue
    out.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  return out
}
function blobsOf(rows: any[]) {
  const sm = smoothDisplayRows(rows as any) as any[]
  const frames = sm.map(r => ({ tContent: r.timeSec * 1000, f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100, conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))) }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) { const dt = frames[i].tContent - frames[i - 1].tContent; if (dt > 0.5 && dt < 1000) dts.push(dt) }
  const hop = median(dts) || 23.22
  const params = { sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5, jumpCents: 300, confirmFrames: 2, gapBreakMs: hop * 1.5, minNoteMs: hop * 6, windowMs: hop * 7, depthScale: 1, transitionMs: 0 } as any
  const c = buildContour(frames as any, params)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}
function chain(rows: any[]) {
  const st = stabilizeFrames(rows as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5 } as any) as any
  return blobsOf(cls.rows as any[])
}
const ov = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))
function compare(blobs: any[]) {
  const used = new Set<number>(), out: any[] = []
  for (const r of ref) {
    const rr = { t0: r.t0 + OFF, t1: r.t1 + OFF, midi: r.midi }
    let best = -1, bestOv = 0
    for (let i = 0; i < blobs.length; i++) { if (used.has(i)) continue; const w = ov(rr, blobs[i]); if (w > bestOv) { best = i; bestOv = w } }
    if (best < 0 || bestOv < 0.03) { out.push({ kind: 'miss', t: rr.t0, midi: rr.midi }); continue }
    used.add(best)
    const d = blobs[best].midi - rr.midi
    out.push({ kind: Math.abs(d) <= 1 ? 'exact' : d >= 11 ? 'up' : d <= -11 ? 'down' : 'other', t: rr.t0, midi: rr.midi, got: blobs[best].midi, d })
  }
  return out
}
const legacy = detectRows('legacy')
const both = detectRows('both')
const sub = applySubharmonicLift(both, pcm, SR, FRAME)
const baseBlobs = chain(legacy)
const rootBlobs = chain(both)
const octBlobs = chain(sub.rows)
const cBase = compare(baseBlobs), cRoot = compare(rootBlobs), cOct = compare(octBlobs)
const bins = (c: any[]) => c.reduce((a: any, x: any) => { a[x.kind] = (a[x.kind] ?? 0) + 1; return a }, {})
const surprising = (c: any[]) => c.filter(x => x.kind === 'up' || x.kind === 'miss').sort((a: any, b: any) => a.t - b.t)
const result = {
  offset: OFF, frames: { legacy: legacy.length, both: both.length },
  blobs: { base: baseBlobs.length, root: rootBlobs.length, octroot: octBlobs.length },
  classes: { base: bins(cBase), root: bins(cRoot), octroot: bins(cOct) },
  upBase: surprising(cBase).filter(x => x.kind === 'up').slice(0, 40),
  upOct: surprising(cOct).filter(x => x.kind === 'up').slice(0, 40),
  missOct: surprising(cOct).filter(x => x.kind === 'miss').slice(0, 60),
  refSample: ref.slice(0, 3),
  windows: {
    w49: { ref: ref.filter((r:any)=>r.t0>=48.5&&r.t0<=53).map((r:any)=>[+r.t0.toFixed(2),+r.t1.toFixed(2),r.midi]), base: baseBlobs.filter((n:any)=>n.t0>=48.5&&n.t0<=53).map((n:any)=>[+n.t0.toFixed(2),+n.t1.toFixed(2),n.midi]), octroot: octBlobs.filter((n:any)=>n.t0>=48.5&&n.t0<=53).map((n:any)=>[+n.t0.toFixed(2),+n.t1.toFixed(2),n.midi]) },
    w78: { ref: ref.filter((r:any)=>r.t0>=77&&r.t0<=81).map((r:any)=>[+r.t0.toFixed(2),+r.t1.toFixed(2),r.midi]), base: baseBlobs.filter((n:any)=>n.t0>=77&&n.t0<=81).map((n:any)=>[+n.t0.toFixed(2),+n.t1.toFixed(2),n.midi]), octroot: octBlobs.filter((n:any)=>n.t0>=77&&n.t0<=81).map((n:any)=>[+n.t0.toFixed(2),+n.t1.toFixed(2),n.midi]) },
  },
}
const out = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-01/phase1/crawling-octroot.json')
fs.writeFileSync(out, JSON.stringify(result, null, 1))
console.log(JSON.stringify({ offset: OFF, blobs: result.blobs, classes: result.classes, upOct: result.upOct.slice(0, 15), missOct: result.missOct.slice(0, 15) }, null, 1))
