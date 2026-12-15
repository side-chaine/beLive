// r=0.02 one-step lift on live BTH. Read-only: no src/ changes.
// Primary threshold fixed at 0.02; 0.05/0.10/0.25 are diagnostic only.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 48000
const FRAME = 2048
const HOP = 1024
const THRESHOLDS = [0.02, 0.05, 0.10, 0.25]
const PRIMARY = 0.02
const OFFSET = -0.04

function sha256(x: string): string { return crypto.createHash('sha256').update(x).digest('hex') }
function hzOf(m: number): number { return 440 * Math.pow(2, (m - 69) / 12) }

function energyAt(frame: Float32Array, hz: number): number {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const w = (2 * Math.PI * hz) / SR
  const c = 2 * Math.cos(w)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) {
    const s0 = frame[i] + c * s1 - s2
    s2 = s1; s1 = s0
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, midi: number): number {
  const f = hzOf(midi)
  return energyAt(frame, f) / Math.max(energyAt(frame, 2 * f), energyAt(frame, 4 * f), 1e-12)
}

const pcmBuf = fs.readFileSync('/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm')
const pcm = new Float32Array(pcmBuf.buffer, pcmBuf.byteOffset, Math.floor(pcmBuf.byteLength / 4))
const refDoc = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs/breaking-the-habit.json', 'utf8'))
const refNotes = refDoc.notes as Array<{ t0: number; t1: number; midi: number }>

function refAt(t: number): number | null {
  for (const n of refNotes) { if (n.t0 <= t && t < n.t1) return n.midi }
  return null
}

const rowsBase: any[] = []
const rowsLift: any[] = []
const stats: Record<string, any> = {}
for (const th of THRESHOLDS) stats[String(th)] = { frames: 0, lifted: 0, truePositive: 0, falsePositive: 0, missed: 0, pairs: new Set<string>() }

for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
  const frame = pcm.subarray(off, off + FRAME)
  const d: any = detectFrameMidi(frame, SR)
  if (d.midi === null) continue
  const t = (off + FRAME / 2) / SR
  const ref = refAt(t + OFFSET)
  const r = rAt(frame, d.midi)
  const rowBase = { timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb }
  const rowLift = { ...rowBase }
  rowsBase.push(rowBase)
  for (const th of THRESHOLDS) {
    const s = stats[String(th)]
    s.frames++
    const lift = r < th
    if (lift) {
      s.lifted++
      if (ref !== null) {
        s.pairs.add(`${d.midi}->${d.midi + 12}`)
        if (Math.abs(d.midi + 12 - ref) <= 1) s.truePositive++
        else if (Math.abs(d.midi - ref) <= 1) s.falsePositive++
      }
    } else if (ref !== null && Math.abs(d.midi + 12 - ref) <= 1) {
      s.missed++
    }
  }
  if (r < PRIMARY) {
    rowLift.midi = d.midi + 12
    if (typeof d.midiF === 'number') rowLift.midiF = d.midiF + 12
  }
  rowsLift.push(rowLift)
}

function pipeline(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => {
    const m = /^([A-G])#?(-?\d+)$/.exec(n.note)
    const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
    const midi = m ? (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.note.includes('#') ? 1 : 0) : NaN
    return { midi, t0: n.startSec + OFFSET, t1: n.endSec + OFFSET }
  })
  return { notes, folds: cls.folds, frames: st.length }
}

function matchNotes(ours: any[]) {
  const used = new Set<number>()
  const unison: Array<{ refIdx: number; ref: any; o: any }> = []
  for (let ri = 0; ri < refNotes.length; ri++) {
    const r = refNotes[ri]
    let best: any = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(r.t1, ours[i].t1) - Math.max(r.t0, ours[i].t0))
      if (ov < 0.03 || Math.abs(ours[i].midi - r.midi) > 1) continue
      if (!best || ov > best.ov) best = { i, ov }
    }
    if (best) { used.add(best.i); unison.push({ refIdx: ri, r, o: ours[best.i] }) }
  }
  let octave = 0
  for (let i = 0; i < refNotes.length; i++) {
    if (used.has(i)) continue
    for (let j = 0; j < ours.length; j++) {
      if (used.has(j)) continue
      const r = refNotes[i], o = ours[j]
      const ov = Math.max(0, Math.min(r.t1, o.t1) - Math.max(r.t0, o.t0))
      if (ov >= 0.03 && Math.abs(o.midi - r.midi) >= 11 && Math.abs(o.midi - r.midi) <= 13) { octave++; used.add(j); break }
    }
  }
  return {
    matched: unison.length,
    octaveResidual: octave,
    oursOnly: ours.length - unison.length - octave,
    correctRefs: new Set(unison.map((p) => p.refIdx)),
  }
}

const base = pipeline(rowsBase)
const lifted = pipeline(rowsLift)
const baseAb = matchNotes(base.notes)
const liftAb = matchNotes(lifted.notes)
const fixed: number[] = []
const broken: number[] = []
for (let i = 0; i < refNotes.length; i++) {
  const was = baseAb.correctRefs.has(i)
  const now = liftAb.correctRefs.has(i)
  if (!was && now) fixed.push(i)
  if (was && !now) broken.push(i)
}
const abView = (x: any) => ({ matched: x.matched, octaveResidual: x.octaveResidual, oursOnly: x.oursOnly })
const result = {
  id: 'r-live-bth-2026-12-01',
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-11-30/r-live-bth.ts'))),
  pcmSha: sha256(pcmBuf),
  primaryThreshold: PRIMARY,
  frames: rowsBase.length,
  stats: Object.fromEntries(Object.entries(stats).map(([k, v]: any) => [k, { ...v, pairs: [...v.pairs].slice(0, 12) }])),
  baseline: { frames: base.frames, notes: base.notes.length, folds: base.folds, ab: abView(baseAb) },
  lifted: { frames: lifted.frames, notes: lifted.notes.length, folds: lifted.folds, ab: abView(liftAb) },
  noteLevel: {
    fixed: fixed.length,
    broken: broken.length,
    brokenRefs: broken.slice(0, 20).map((i) => ({ ref: refNotes[i], base: baseAb.correctRefs.has(i), lift: liftAb.correctRefs.has(i) })),
  },
}
fs.writeFileSync('team-m/zones/pitch/measure-2026-11-30/r-live-bth.json', JSON.stringify(result, null, 1))
console.log(JSON.stringify({ frames: result.frames, stat02: result.stats['0.02'], baseline: result.baseline.ab, lifted: result.lifted.ab, noteLevel: result.noteLevel }, null, 1))
