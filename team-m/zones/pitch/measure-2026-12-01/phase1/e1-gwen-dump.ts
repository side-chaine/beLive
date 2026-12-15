// Gwen round-2 E1 reproduction, read-only. Four branches, three windows.
// Goal: locate the BTH ghost: detector / median / display unwrap.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../../src/components/pitchviz/a8-raw-source'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000, N = 2048, HOP = 1024
const WINDOWS: Array<[string, string, number, number, number[]]> = [
  ['BTH', 'breaking-the-habit', 33.045, 34.517, [40, 41, 42, 43, 44]],
  ['BTH-V1', 'breaking-the-habit', 20.05, 25.0, [40, 41, 42, 43, 44]],
  ['CRAWL', 'crawling', 51.70, 53.40, [71, 72, 73, 84]],
]
function detectRows(pcm: Float32Array, mode: 'legacy' | 'both'): any[] {
  const out: any[] = []
  for (let o = 0; o + N <= pcm.length; o += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(o, o + N), SR, { residueMode: mode })
    if (d.midi === null) continue
    out.push({ timeSec: (o + N / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag, tau: SR / (d.midiF !== undefined ? 440 * 2 ** ((d.midiF - 69) / 12) : 440 * 2 ** ((d.midi - 69) / 12)) })
  }
  return out
}
function frac(rows: any[], t0: number, t1: number, ghost: number[], key: 'midi' | 'midiF'): number {
  const w = rows.filter(r => r.timeSec >= t0 && r.timeSec <= t1)
  if (!w.length) return NaN
  const hit = w.filter(r => {
    const v = key === 'midi' ? r.midi : Math.round(r.midiF ?? r.midi)
    return ghost.includes(v)
  }).length
  return +(hit / w.length).toFixed(3)
}
const out: any = { windows: {}, branches: {} }
for (const [label, slug, t0, t1, ghost] of WINDOWS) {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const rawLegacy = detectRows(pcm, 'legacy'), rawBoth = detectRows(pcm, 'both')
  const subLegacy = applySubharmonicLift(rawLegacy, pcm, SR, N).rows
  const subBoth = applySubharmonicLift(rawBoth, pcm, SR, N).rows
  const noMark = subBoth.map((r: any) => { const c = { ...r }; delete c.octLifted; delete c.octProven; return c })
  const branches: any = {
    A_base: rawLegacy, B_both: rawBoth, C_both_sub: subBoth, D_both_sub_nomark: noMark,
  }
  const row: any = {}
  for (const [name, rows] of Object.entries(branches) as Array<[string, any[]]>) {
    const st = stabilizeFrames(rows as any, { octaveDipLift: true }) as any[]
    const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5 } as any) as any
    const disp = smoothDisplayRows(cls.rows as any[]) as any[]
    const marked = disp.filter((r: any) => r.timeSec >= t0 && r.timeSec <= t1 && (r.octLifted === true || r.octProven === true)).length
    row[name] = {
      n: rows.filter((r: any) => r.timeSec >= t0 && r.timeSec <= t1).length,
      raw: frac(rows, t0, t1, ghost, 'midi'),
      stab: frac(st, t0, t1, ghost, 'midi'),
      cls: frac(cls.rows, t0, t1, ghost, 'midi'),
      display: frac(disp, t0, t1, ghost, 'midiF'),
      marked,
    }
  }
  out.windows[label] = row
}
const fp = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-01/phase1/e1-gwen-dump.json')
fs.writeFileSync(fp, JSON.stringify(out, null, 1))
console.log(JSON.stringify(out, null, 1))
