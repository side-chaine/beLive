// r=0.02 one-step lift WITH local higher-octave support. Read-only.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 48000, FRAME = 2048, HOP = 1024, TH = 0.02, WINDOW = 8
const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const RES_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out'
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
function sha256(x: string | Buffer) { return crypto.createHash('sha256').update(x).digest('hex') }
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(fr: Float32Array, hz: number) {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
function rAt(fr: Float32Array, m: number) {
  const f = hzOf(m)
  return energyAt(fr, f) / Math.max(energyAt(fr, 2 * f), energyAt(fr, 4 * f), 1e-12)
}
function midiFromName(n: string) {
  const m = /^([A-G])#?(-?\d+)$/.exec(n)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.includes('#') ? 1 : 0)
}
function pipeline(rows: any[], offset: number) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), t0: n.startSec + offset, t1: n.endSec + offset }))
  return { notes, folds: cls.folds }
}
function match(ref: any[], ours: any[]) {
  const used = new Set<number>(), correct = new Set<number>()
  let oct = 0
  for (let ri = 0; ri < ref.length; ri++) {
    let best: any = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(ref[ri].t1, ours[i].t1) - Math.max(ref[ri].t0, ours[i].t0))
      if (ov < 0.03 || Math.abs(ours[i].midi - ref[ri].midi) > 1) continue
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
      if (ov >= 0.03 && d >= 11 && d <= 13) { oct++; used.add(j); break }
    }
  }
  return { matched: correct.size, octaveResidual: oct, oursOnly: ours.length - correct.size - oct, correct }
}
const out: Record<string, any> = {}
for (const slug of SLUGS) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(RES_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    raw.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: rAt(fr, d.midi) })
  }
  const liftedRows = raw.map((x, i) => {
    let support = false
    for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++) {
      if (j === i) continue
      if (raw[j].r >= TH && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { support = true; break }
    }
    if (x.r < TH && support) return { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF }
    return { ...x }
  })
  const b = pipeline(raw, offset), l = pipeline(liftedRows, offset)
  const ba = match(ref, b.notes), la = match(ref, l.notes)
  let fixed = 0, broken = 0
  for (let i = 0; i < ref.length; i++) {
    if (!ba.correct.has(i) && la.correct.has(i)) fixed++
    if (ba.correct.has(i) && !la.correct.has(i)) broken++
  }
  console.log(slug, 'lift', raw.filter((r, i) => r.r < TH && liftedRows[i].midi !== r.midi).length,
    'match', ba.matched, '->', la.matched, 'oct', ba.octaveResidual, '->', la.octaveResidual, 'fixed', fixed, 'broken', broken)
  out[slug] = {
    offset,
    baseline: { notes: b.notes.length, folds: b.folds, matched: ba.matched, octaveResidual: ba.octaveResidual },
    lifted: { notes: l.notes.length, folds: l.folds, matched: la.matched, octaveResidual: la.octaveResidual },
    fixed, broken,
  }
}
const result = { id: 'r-live-all-support-2026-12-01', threshold: TH, window: WINDOW, harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-11-30/r-live-all-support.ts'))), tracks: out }
fs.writeFileSync('team-m/zones/pitch/measure-2026-11-30/r-live-all-support.json', JSON.stringify(result, null, 1))
