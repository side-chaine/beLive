// 01.12 · v3 · гейт на уровне НОТ: базовый путь vs путь со слоем D (Gwen_iss_2, T1-D).
// Read-only. Матчер исправленный (второй проход по несопоставленным REF), класс октавы = oct1+oct2.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames, framesToNotes, segmentByHysteresis, markOctaveAmbiguity } from '../../../../src/sandbox702/upcoming-notes'
import { applyOctaveEvidence } from '../../../../src/sandbox702/pitch/octave-evidence'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const BASE = '/home/nikit/projects/beLive'
const PCM_DIR = path.join(BASE, 'team-m/PICHZ-RUN/pcm')
const REF_DIR = path.join(BASE, 'team-m/PITCH-BENCH/refs')
const RES_DIR = path.join(BASE, 'team-m/PITCH-BENCH/out')
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const SR = 48000, FRAME = 2048, HOP = 1024, PIS = [6.6, 20, 50]

const midiFromName = (n: string) => {
  const m = /^([A-G])#?(-?\d+)$/.exec(n)
  if (!m) {return NaN}
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.includes('#') ? 1 : 0)
}
const OV_MIN = 0.03
const ov = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

function match(ref: any[], ours: any[]) {
  const used = new Set<number>(), matched = new Set<number>()
  for (let ri = 0; ri < ref.length; ri++) {
    let best: { i: number; ov: number } | null = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) {continue}
      const o = ov(ref[ri], ours[i])
      if (o < OV_MIN || Math.abs(ours[i].midi - ref[ri].midi) > 1) {continue}
      if (!best || o > best.ov) {best = { i, ov: o }}
    }
    if (best) {used.add(best.i); matched.add(ri)}
  }
  const usedNew = new Set<number>(used)
  let oct1 = 0, oct2 = 0, harmAlias = 0, other = 0, unpaired = 0
  for (let i = 0; i < ref.length; i++) {
    if (matched.has(i)) {continue}
    let hit = false
    for (let j = 0; j < ours.length; j++) {
      if (usedNew.has(j) || ov(ref[i], ours[j]) < OV_MIN) {continue}
      const d = Math.abs(ours[j].midi - ref[i].midi)
      if (d >= 11 && d <= 13) {oct1++}
      else if (d >= 23 && d <= 25) {oct2++}
      else if ((d >= 18 && d <= 20) || (d >= 27 && d <= 29) || (d >= 30 && d <= 32)) {harmAlias++}
      else {other++}
      usedNew.add(j); hit = true; break
    }
    if (!hit) {unpaired++}
  }
  return { matched: matched.size, oct1, oct2, octaveResidual: oct1 + oct2, harmAlias, other, unpaired, correct: matched }
}

function toNotes(rows: any[], offset: number) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  return (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), t0: n.startSec + offset, t1: n.endSec + offset }))
}

const out: any = { perTrack: {}, totals: {} }
const totals: Record<string, any> = { base: { matched: 0, oct: 0, oct1: 0, oct2: 0 } }
for (const pi of PIS) {totals[`pi${pi}`] = { matched: 0, oct: 0, oct1: 0, oct2: 0, fixed: 0, broken: 0}}

for (const slug of SLUGS) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(RES_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  const base = match(ref, toNotes(rows, offset))
  totals.base.matched += base.matched; totals.base.oct += base.octaveResidual
  totals.base.oct1 += base.oct1; totals.base.oct2 += base.oct2
  const line: any = { slug, base: { matched: base.matched, oct: base.octaveResidual } }
  for (const pi of PIS) {
    const res = applyOctaveEvidence(rows, pcm, SR, FRAME, { pi })
    const m = match(ref, toNotes(res.rows, offset))
    let fixed = 0, broken = 0
    for (let i = 0; i < ref.length; i++) {
      if (!base.correct.has(i) && m.correct.has(i)) {fixed++}
      if (base.correct.has(i) && !m.correct.has(i)) {broken++}
    }
    totals[`pi${pi}`].matched += m.matched; totals[`pi${pi}`].oct += m.octaveResidual
    totals[`pi${pi}`].oct1 += m.oct1; totals[`pi${pi}`].oct2 += m.oct2
    totals[`pi${pi}`].fixed += fixed; totals[`pi${pi}`].broken += broken
    line[`pi${pi}`] = { matched: m.matched, oct: m.octaveResidual, lifts: res.lifted, fixed, broken }
    console.log(`${slug} pi=${pi}: match ${base.matched}->${m.matched} oct ${base.octaveResidual}->${m.octaveResidual} lifts=${res.lifted} fixed=${fixed} broken=${broken}`)
    if (broken > 0 && broken >= fixed) {console.log(`   ⚠️ ${slug} pi=${pi}: broken>=fixed`)}
  }
  out.perTrack[slug] = line
}
console.log('')
for (const k of Object.keys(totals)) {console.log(k, JSON.stringify(totals[k]))}
out.totals = totals
fs.writeFileSync(path.join(BASE, 'team-m/zones/pitch/measure-2026-12-01/oct-evidence-gate.json'), JSON.stringify(out, null, 1))
