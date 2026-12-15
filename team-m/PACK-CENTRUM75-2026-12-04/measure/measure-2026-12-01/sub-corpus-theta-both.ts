// 01.12 · КОРПУСНАЯ калибровка слоя Центра_72 (подъём субгармоники) на 9 стемах.
// 1) кадровые метки по ref-нотам (d = midiPicked − refMidi): y=0, yNeg(−12), yPos(+12)
// 2) свип θ: lifts / fixed / broken / worsened (кадровый уровень)
// 3) нотный гейт (как oct-evidence-gate): matched / oct1+oct2 / fixed / broken при выбранной θ
// Read-only, пишет один JSON.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const BASE = '/home/nikit/projects/beLive'
const PCM_DIR = path.join(BASE, 'team-m/PICHZ-RUN/pcm')
const REF_DIR = path.join(BASE, 'team-m/PITCH-BENCH/refs')
const RES_DIR = path.join(BASE, 'team-m/PITCH-BENCH/out')
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const SR = 48000, FRAME = 2048, HOP = 1024
const THETAS = [0.005, 0.01, 0.02, 0.03, 0.05, 0.1, 0.2]

const midiFromName = (n: string) => {
  const m = /^([A-G])#?(-?\d+)$/.exec(n)
  if (!m) {return NaN}
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.includes('#') ? 1 : 0)
}
const OV_MIN = 0.03
const ov = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

function matchNotes(ref: any[], ours: any[]) {
  const used = new Set<number>(), correct = new Set<number>()
  for (let ri = 0; ri < ref.length; ri++) {
    let best: { i: number; ov: number } | null = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) {continue}
      const o = ov(ref[ri], ours[i])
      if (o < OV_MIN || Math.abs(ours[i].midi - ref[ri].midi) > 1) {continue}
      if (!best || o > best.ov) {best = { i, ov: o }}
    }
    if (best) {used.add(best.i); correct.add(ri)}
  }
  return { correct, used }
}
function octaveCount(ref: any[], ours: any[], correct: Set<number>, used: Set<number>) {
  const usedNew = new Set<number>(used)
  let oct1 = 0, oct2 = 0
  for (let i = 0; i < ref.length; i++) {
    if (correct.has(i)) {continue}
    for (let j = 0; j < ours.length; j++) {
      if (usedNew.has(j) || ov(ref[i], ours[j]) < OV_MIN) {continue}
      const d = Math.abs(ours[j].midi - ref[i].midi)
      if (d >= 11 && d <= 13) {oct1++}
      else if (d >= 23 && d <= 25) {oct2++}
      else {continue}
      usedNew.add(j); break
    }
  }
  return { oct1, oct2 }
}
function toNotes(rows: any[], offset: number) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  return (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), t0: n.startSec + offset, t1: n.endSec + offset }))
}
const quant = (a: number[], p: number) => {
  if (a.length === 0) {return NaN}
  const s = [...a].sort((x, y) => x - y)
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]
}

const pool = { y0: [] as number[], yNeg: [] as number[], yPos: [] as number[] }
const perTrack: any[] = []
const sweep: Record<string, any> = {}
for (const t of THETAS) {sweep[`t${t}`] = { lifted: 0, fixed: 0, broken: 0, worsened: 0, touched: 0 }}
const gate: Record<string, any> = { base: { matched: 0, oct1: 0, oct2: 0 } }
for (const t of THETAS) {gate[`t${t}`] = { matched: 0, oct1: 0, oct2: 0, fixed: 0, broken: 0 }}

for (const slug of SLUGS) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(RES_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0

  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { residueMode: 'both' })
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }

  const baseNotes = toNotes(rows, offset)
  const baseM = matchNotes(ref, baseNotes)
  const baseOct = octaveCount(ref, baseNotes, baseM.correct, baseM.used)
  gate.base.matched += baseM.correct.size
  gate.base.oct1 += baseOct.oct1
  gate.base.oct2 += baseOct.oct2

  // кадровые классы по ref
  const frameClass = new Int8Array(rows.length) // 0 = y0, -1 = yNeg, +1 = yPos, 9 = прочее
  for (let i = 0; i < rows.length; i++) {
    const t = rows[i].timeSec + offset
    let d = 9
    for (const r of ref) {
      if (t < r.t0 - 0.01 || t > r.t1 + 0.01) {continue}
      d = rows[i].midi - r.midi
      break
    }
    frameClass[i] = (Math.abs(d) <= 1 ? 0 : d === -12 || d === -11 || d === -13 ? -1 : d === 12 || d === 11 || d === 13 ? 1 : 9) as any
  }

  // rC из модуля: считаем через applySubharmonicLift при θ=Inf (ничего не поднимет) — но rC не отдаётся.
  // Поэтому распределения берём косвенно: из решения при разных θ (порог сам себя проявляет).
  for (const t of THETAS) {
    const res = applySubharmonicLift(rows, pcm, SR, FRAME, { theta: t })
    let lifted = 0, fixed = 0, broken = 0, worsened = 0, touched = 0
    for (let i = 0; i < rows.length; i++) {
      const before = rows[i].midi as number
      const after = res.rows[i].midi as number
      if (after === before) {continue}
      touched++
      const isLift = after - before === 12
      if (isLift) {lifted++}
      const c = frameClass[i]
      if (c === -1 && (after - before) === 12) {fixed++}
      else if (c === 0) {broken++}
      else if (c === 1) {worsened++}
    }
    sweep[`t${t}`].lifted += lifted
    sweep[`t${t}`].fixed += fixed
    sweep[`t${t}`].broken += broken
    sweep[`t${t}`].worsened += worsened
    sweep[`t${t}`].touched += touched

    const notes = toNotes(res.rows, offset)
    const m = matchNotes(ref, notes)
    const octs = octaveCount(ref, notes, m.correct, m.used)
    let fx = 0, bk = 0
    for (let i = 0; i < ref.length; i++) {
      if (!baseM.correct.has(i) && m.correct.has(i)) {fx++}
      if (baseM.correct.has(i) && !m.correct.has(i)) {bk++}
    }
    gate[`t${t}`].matched += m.correct.size
    gate[`t${t}`].oct1 += octs.oct1
    gate[`t${t}`].oct2 += octs.oct2
    gate[`t${t}`].fixed += fx
    gate[`t${t}`].broken += bk
  }
  const perTheta: any = {}
  for (const t of THETAS) {
    const res = applySubharmonicLift(rows, pcm, SR, FRAME, { theta: t })
    const notes = toNotes(res.rows, offset)
    const m = matchNotes(ref, notes)
    const oc = octaveCount(ref, notes, m.correct, m.used)
    perTheta[`t${t}`] = { matched: m.correct.size, oct1: oc.oct1, oct2: oc.oct2 }
  }
  perTrack.push({ slug, frames: rows.length, baseMatched: baseM.correct.size, baseOct1: baseOct.oct1, baseOct2: baseOct.oct2, perTheta })
  console.log(`${slug}: frames=${rows.length} base matched=${baseM.correct.size} oct1=${baseOct.oct1} oct2=${baseOct.oct2}`)
}

const out = { perTrack, gate, sweep, note: 'кадровые fixed/broken/worsened считаны по ref-меткам кадра (допуск ±1пт: классы 0 / −12 / +12)' }
const OUT = path.join(BASE, 'team-m/zones/pitch/measure-2026-12-01/sub-corpus-theta-both.json')
fs.writeFileSync(OUT, JSON.stringify(out, null, 1))
console.log('\nGATE')
for (const k of Object.keys(gate)) {console.log(k, JSON.stringify(gate[k]))}
console.log('\nSWEEP')
for (const k of Object.keys(sweep)) {console.log(k, JSON.stringify(sweep[k]))}
console.log('written', OUT)
void pool; void quant
