// Compare r=0.02 false positives vs true positives on BTH and papercut.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const SR = 48000, FRAME = 2048, HOP = 1024
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, hz: number): number {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function q(xs: number[], p: number): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]
}
for (const slug of ['breaking-the-habit', 'papercut']) {
  const buf = fs.readFileSync(`/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/${slug}.pcm`)
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(`/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs/${slug}.json`, 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(`/home/nikit/projects/beLive/team-m/PITCH-BENCH/out/${slug}-result.json`, 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const classes: Record<string, any[]> = { tp: [], fp: [], missed: [] }
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    const t = (off + FRAME / 2) / SR + offset
    const rn = ref.find((n) => n.t0 <= t && t < n.t1)
    if (!rn) continue
    const f = hzOf(d.midi)
    const e0 = energyAt(fr, f), e2 = energyAt(fr, 2 * f), e4 = energyAt(fr, 4 * f)
    const r = e0 / Math.max(e2, e4, 1e-12)
    const q24 = e2 / Math.max(e4, 1e-12)
    const row = { midi: d.midi, ref: rn.midi, r, q24, depth: d.depth }
    if (r < 0.02 && ref && rn.midi - d.midi >= 11 && rn.midi - d.midi <= 13) classes.tp.push(row)
    else if (r < 0.02 && Math.abs(rn.midi - d.midi) <= 1) classes.fp.push(row)
    else if (r >= 0.02 && rn.midi - d.midi >= 11 && rn.midi - d.midi <= 13) classes.missed.push(row)
  }
  console.log('===', slug)
  for (const [k, xs] of Object.entries(classes)) {
    console.log(k, 'n', xs.length,
      'midi med', q(xs.map((x) => x.midi), 0.5),
      'r med', q(xs.map((x) => x.r), 0.5),
      'e2/e4 p25/med/p75', [0.25, 0.5, 0.75].map((p) => { const v = q(xs.map((x) => x.q24), p); return v === null ? null : +v.toFixed(2) }).join('/'),
      'depth med', q(xs.map((x) => x.depth), 0.5))
  }
}
