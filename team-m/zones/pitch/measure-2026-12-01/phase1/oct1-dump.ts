/**
 * 702 · 01.12 · READ-ONLY. Часть A обещания Гвен: столбцы cmnd[τ] / cmnd[2τ]
 * на 84 нотахoct1 вверх и на контрольных апериодических кадрах.
 * octMode='off', база f4a11c9a… — та же ветка, что и свип tolerance.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { computeCmnd } from '../../../../../src/sandbox702/pitch/yin-core'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const tauMax = Math.min(Math.floor(SR / 65), N - 2)
const tauMin = Math.max(2, Math.floor(SR / 1050))

const evalLag = (cmnd: Float32Array, lag: number) => {
  const h = Math.round(lag)
  if (h <= tauMin + 1 || h >= tauMax) return null
  let hm = h
  for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) if (cmnd[t] < cmnd[hm]) hm = t
  return hm
}
function blobs(rows: any[]) {
  const frames = rows.map((r) => ({ tContent: r.timeSec * 1000, f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100, conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))) }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) { const dt = frames[i].tContent - frames[i - 1].tContent; if (dt > 0.5 && dt < 1000) dts.push(dt) }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, { sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5, jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6, windowMs: hopMs * 7, depthScale: 1, transitionMs: 0 } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const rows: any[] = []
const controls: any[] = []
for (const slug of slugs) {
  const refRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8')).notes as any[]
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const frames: any[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const frame = pcm.subarray(off, off + N)
    const d: any = detectFrameMidi(frame, SR, { residueMode: 'both', octMode: 'off', octDebug: true })
    const t = (off + N / 2) / SR
    frames.push({ t, frame, d })
    if (d.midi !== null) voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[]) as any[]
  const canon = matchCanon(notes as any, refRaw as any, SHIFT)

  for (const p of canon.pairs) {
    if (p.cls !== 'up') continue
    const d = notes[p.noteIndex].midi - refRaw[p.refIndex].midi
    if (Math.abs(d - 12) > 1.5) continue
    const t0 = notes[p.noteIndex].t0
    let best: any = null
    let bestDt = Infinity
    for (const f of frames) if (Math.abs(f.t - t0) < bestDt) { bestDt = Math.abs(f.t - t0); best = f }
    if (!best || !best.d.tauPick) continue
    const { cmnd } = computeCmnd(best.frame, tauMax, tauMin)
    const h2 = evalLag(cmnd, best.d.tauPick * 2)
    if (h2 === null) continue
    rows.push({
      slug, refIdx: p.refIndex, refMidi: refRaw[p.refIndex].midi,
      refT0: +refRaw[p.refIndex].t0.toFixed(2), refT1: +refRaw[p.refIndex].t1.toFixed(2),
      tauPick: best.d.tauPick, cmndPick: +cmnd[best.d.tauPick].toFixed(5), tau2: h2,
      cmnd2: +cmnd[h2].toFixed(5), gain: +(cmnd[best.d.tauPick] - cmnd[h2]).toFixed(5),
      rms: +(best.d.rms ?? 0).toFixed(4), midiF: +(best.d.midiF ?? 0).toFixed(2),
    })
  }
  const aper = frames.filter((f) => f.d.midi !== null && f.d.depth > 0.5 && f.d.tauPick)
  const step = Math.max(1, Math.floor(aper.length / 84))
  for (let i = 0; i < aper.length; i += step) {
    const f = aper[i]
    const { cmnd } = computeCmnd(f.frame, tauMax, tauMin)
    const h2 = evalLag(cmnd, f.d.tauPick * 2)
    if (h2 === null) continue
    controls.push({ slug, t: +f.t.toFixed(2), tauPick: f.d.tauPick, gain: +(cmnd[f.d.tauPick] - cmnd[h2]).toFixed(5), rms: +(f.d.rms ?? 0).toFixed(4), depth: +f.d.depth.toFixed(3) })
  }
}
const q = (xs: number[], p: number) => {
  if (!xs.length) return null
  const a = [...xs].sort((x, y) => x - y)
  return +a[Math.min(a.length - 1, Math.max(0, Math.floor(p * (a.length - 1))))].toFixed(5)
}
const g = rows.map((r) => r.gain)
const cg = controls.map((r) => r.gain)
console.log('84 нот oct1: найдено', rows.length, '| gain med', q(g, 0.5), 'p10', q(g, 0.1), 'p90', q(g, 0.9), '| gain>0', `${(g.filter((x) => x > 0).length / Math.max(1, g.length) * 100).toFixed(1)} %`)
console.log('контроль depth>0.5: n', controls.length, '| gain med', q(cg, 0.5), 'p10', q(cg, 0.1), 'p90', q(cg, 0.9))
console.log('\nпервые 12 строк:')
for (const r of rows.slice(0, 12)) console.log(' ', JSON.stringify(r))
fs.writeFileSync(path.join(path.resolve('.'), 'oct1-dump.json'), JSON.stringify({ rows, controls }, null, 1))
console.log('\nwritten oct1-dump.json')
