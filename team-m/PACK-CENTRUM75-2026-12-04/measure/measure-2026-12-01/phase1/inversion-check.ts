/**
 * 702 · 01.12 · READ-ONLY. Закрыть лазейку инверсии правила (пункт 4 Гвен, раунд 11).
 * Инвертированное правило требует q10C > q90P — другие хвосты, не измеренные в раунде 11.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import { runPopulations, type Span, type RFrame } from '../../../../../src/sandbox702/pitch/run-populations'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000, N = 2048, HOP = 1024, SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const q = (xs: number[], p: number) => {
  if (!xs.length) return NaN
  const a = [...xs].sort((x, y) => x - y)
  return a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))]
}
function blobs(rows: any[]): Span[] {
  const frames = rows.map((r) => ({ tContent: r.timeSec * 1000, f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100, conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))) }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) { const dt = frames[i].tContent - frames[i - 1].tContent; if (dt > 0.5 && dt < 1000) dts.push(dt) }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, { sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5, jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6, windowMs: hopMs * 7, depthScale: 1, transitionMs: 0 } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

console.log('трек / страта        nC   nP    q10C    q90P   инверсия(q10C>q90P)?')
const out: Record<string, any> = {}
let anyInversion = false
for (const slug of slugs) {
  const refRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8')).notes as any[]
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const frames: RFrame[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    const t = (off + N / 2) / SR
    frames.push({ timeSec: t, midi: d.midi })
    if (d.midi !== null) voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[])
  const canon = matchCanon(notes as any, refRaw as any, SHIFT)
  const pop = runPopulations(ref, notes, frames, pcm, new Set<number>(canon.pairs.map((p: any) => p.noteIndex)), {
    hopSamples: HOP, frameSize: N, sampleRate: SR, minRms: 0.012, snrFactor: 2,
  })
  out[slug] = {}
  for (const s of ['10-14', '15-19', '20-29', '30+']) {
    const C = pop.rows.filter((r) => !r.lowSnr && Number.isFinite(r.m) && r.stratum === s && r.refsCovered >= 2).map((r) => r.m)
    const P = pop.rows.filter((r) => !r.lowSnr && Number.isFinite(r.m) && r.stratum === s && r.paired && r.refsCovered === 1).map((r) => r.m)
    if (C.length < 10 || P.length < 10) continue
    const q10C = q(C, 0.1), q90P = q(P, 0.9)
    const inv = q10C > q90P
    if (inv) anyInversion = true
    out[slug][s] = { nC: C.length, nP: P.length, q10C, q90P, inversion: inv }
    console.log(`${slug.slice(0, 18).padEnd(20)} ${s.padEnd(6)} ${String(C.length).padStart(4)} ${String(P.length).padStart(5)} ${q10C.toFixed(4).padStart(7)} ${q90P.toFixed(4).padStart(7)}   ${inv ? 'ДА' : 'нет'}`)
  }
}
console.log('\nинверсия где-либо:', anyInversion)
fs.writeFileSync(path.join(path.resolve('.'), 'inversion-check.json'), JSON.stringify(out, null, 1))
console.log('written inversion-check.json')
