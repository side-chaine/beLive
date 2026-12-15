// r=0.02 one-step lift across all nine tracks. Read-only: no src/ changes.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 48000
const FRAME = 2048
const HOP = 1024
const TH = 0.02
const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const RES_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out'
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']

function sha256(x: string | Buffer): string { return crypto.createHash('sha256').update(x).digest('hex') }
function hzOf(m: number): number { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, hz: number): number {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, midi: number): number {
  const f = hzOf(midi)
  return energyAt(frame, f) / Math.max(energyAt(frame, 2 * f), energyAt(frame, 4 * f), 1e-12)
}
function midiFromName(name: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (name.includes('#') ? 1 : 0)
}

function pipeline(rows: any[], offset: number) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({
    midi: midiFromName(n.note), t0: n.startSec + offset, t1: n.endSec + offset,
  }))
  return { notes, folds: cls.folds, frames: st.length }
}
function matchNotes(ref: any[], ours: any[]) {
  const used = new Set<number>()
  const correct = new Set<number>()
  let octave = 0
  for (let ri = 0; ri < ref.length; ri++) {
    const r = ref[ri]
    let best: any = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(r.t1, ours[i].t1) - Math.max(r.t0, ours[i].t0))
      if (ov < 0.03 || Math.abs(ours[i].midi - r.midi) > 1) continue
      if (!best || ov > best.ov) best = { i, ov }
    }
    if (best) { used.add(best.i); correct.add(ri) }
  }
  for (let i = 0; i < ref.length; i++) {
    if (used.has(i)) continue
    for (let j = 0; j < ours.length; j++) {
      if (used.has(j)) continue
      const d = Math.abs(ours[j].midi - ref[i].midi)
      const ov = Math.max(0, Math.min(ref[i].t1, ours[j].t1) - Math.max(ref[i].t0, ours[j].t0))
      if (ov >= 0.03 && d >= 11 && d <= 13) { octave++; used.add(j); break }
    }
  }
  return { matched: correct.size, octaveResidual: octave, oursOnly: ours.length - correct.size - octave, correct }
}

const out: Record<string, any> = {}
for (const slug of SLUGS) {
  const pcmBuf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(pcmBuf.buffer, pcmBuf.byteOffset, Math.floor(pcmBuf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(RES_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const rowsBase: any[] = []
  const rowsLift: any[] = []
  let liftedFrames = 0
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const frame = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(frame, SR)
    if (d.midi === null) continue
    const row = { timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb }
    rowsBase.push(row)
    if (rAt(frame, d.midi) < TH) {
      const up = { ...row, midi: d.midi + 12, midiF: typeof d.midiF === 'number' ? d.midiF + 12 : d.midiF }
      rowsLift.push(up)
      liftedFrames++
    } else rowsLift.push({ ...row })
  }
  const b = pipeline(rowsBase, offset)
  const l = pipeline(rowsLift, offset)
  const ba = matchNotes(ref, b.notes)
  const la = matchNotes(ref, l.notes)
  let fixed = 0, broken = 0
  for (let i = 0; i < ref.length; i++) {
    if (!ba.correct.has(i) && la.correct.has(i)) fixed++
    if (ba.correct.has(i) && !la.correct.has(i)) broken++
  }
  const view = (m: any) => ({ matched: m.matched, octaveResidual: m.octaveResidual, oursOnly: m.oursOnly })
  out[slug] = {
    offset,
    frames: rowsBase.length,
    liftedFrames,
    baseline: { notes: b.notes.length, folds: b.folds, ab: view(ba) },
    lifted: { notes: l.notes.length, folds: l.folds, ab: view(la) },
    fixed, broken,
  }
  console.log(slug, 'lift', liftedFrames, 'match', ba.matched, '->', la.matched, 'oct', ba.octaveResidual, '->', la.octaveResidual, 'fixed', fixed, 'broken', broken)
}
const result = { id: 'r-live-all-2026-12-01', threshold: TH, harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-11-30/r-live-all.ts'))), tracks: out }
fs.writeFileSync('team-m/zones/pitch/measure-2026-11-30/r-live-all.json', JSON.stringify(result, null, 1))
