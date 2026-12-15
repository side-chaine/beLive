/**
 * 702 · 01.12 · READ-ONLY. Свип π по кадрам, которые субслой реально поднимает.
 *
 * Цель: найти, существует ли порог, при котором вето снимает БОЛЬШЕ неверных
 * подъёмов, чем нужных. Если такого порога нет — вето не идёт в прод при любом π,
 * и это ответ Гвен числом, а не мнением.
 *
 * bad  = подъём кадра, который ДО подъёма был верным (exact) или выше (above)
 * good = подъём кадра, который был призраком (below)
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { oddCombScore } from '../../../../../src/sandbox702/pitch/odd-comb'
import { hannCopy } from '../../../../../src/sandbox702/pitch/octave-evidence'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

type Lifted = { cls: string; o: number; oUp: number; oLo: number }

function collect(slug: string): Lifted[] {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const buf = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))

  const raw: Array<{ timeSec: number; midi: number; midiF: number; depth: number; amb: number }> = []
  const offs: number[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both' })
    if (d.midi === null) continue
    raw.push({
      timeSec: (off + N / 2) / SR,
      midi: d.midi,
      midiF: typeof d.midiF === 'number' ? d.midiF : d.midi,
      depth: d.depth,
      amb: d.amb,
    })
    offs.push(off)
  }
  const lifted = applySubharmonicLift(raw, pcm, SR, N)
  const rows: Lifted[] = []
  for (let i = 0; i < raw.length; i++) {
    if (lifted.rows[i].midi !== raw[i].midi + 12) continue
    const tt = raw[i].timeSec + SHIFT
    const r = ref.find((q) => tt >= q.t0 && tt <= q.t1)
    if (!r) continue
    const dd = raw[i].midi - r.midi
    const cls = Math.abs(dd) <= 1 ? 'exact' : dd <= -11 ? 'below' : dd >= 11 ? 'above' : 'other'
    const fr = pcm.subarray(offs[i], offs[i] + N)
    const w = hannCopy(fr)
    const g = hzOf(raw[i].midiF)
    rows.push({
      cls,
      o: oddCombScore(fr, SR, g, w).score,
      oUp: oddCombScore(fr, SR, 2 * g, w).score,
      oLo: oddCombScore(fr, SR, g / 2, w).score,
    })
  }
  return rows
}

const slugs = ['breaking-the-habit', 'crawling', 'papercut', 'with-you', 'in-the-end', 'from-the-inside']
const grid: number[] = []
for (let p = 2; p <= 200; p += 2) grid.push(p)

const all: Record<string, Lifted[]> = {}
let pool: Lifted[] = []
for (const s of slugs) {
  all[s] = collect(s)
  pool = pool.concat(all[s])
}

const curve = grid.map((pi) => {
  let badBlocked = 0
  let goodBlocked = 0
  let badTotal = 0
  let goodTotal = 0
  for (const r of pool) {
    const bad = r.cls === 'exact' || r.cls === 'above' || r.cls === 'other'
    if (bad) badTotal++
    else goodTotal++
    const vetoed = !(r.o < pi && r.oUp >= pi)
    if (!vetoed) continue
    if (bad) badBlocked++
    else goodBlocked++
  }
  return { pi, badBlocked, goodBlocked, net: badBlocked - goodBlocked, badTotal, goodTotal }
})
const best = curve.slice().sort((a, b) => b.net - a.net)[0]
console.log('pool lifted-with-ref', pool.length, 'bad', curve[0].badTotal, 'good', curve[0].goodTotal)
console.log('best pi', best)
for (const c of curve.filter((_, i) => i % 4 === 0)) console.log('  pi', c.pi, 'blocks bad', c.badBlocked, 'good', c.goodBlocked, 'net', c.net)
fs.writeFileSync(path.join(path.resolve('.'), 'odd-veto-sweep.json'), JSON.stringify({ curve, best, perTrack: all }, null, 1))
console.log('written odd-veto-sweep.json')
