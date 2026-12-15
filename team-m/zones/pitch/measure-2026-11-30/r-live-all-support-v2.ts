// r=0.02 one-step lift WITH local higher-octave support — v2, matcher FIXED.
// Read-only. Исправлено: во втором проходе `used.has(i)` проверял индекс ref против множества
// индексов ours. Правильно: `correct.has(i)` — ref уже сопоставлен. Плюс столбцы oct2-таблицы.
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

const OV_MIN = 0.03
const ov = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

// Матчер с ИСПРАВЛЕННЫМ вторым проходом + полная oct2-разбивка (Gwen_iss_2 T3).
function match(ref: any[], ours: any[]) {
  const usedOurs = new Set<number>(), matchedRef = new Set<number>()
  for (let ri = 0; ri < ref.length; ri++) {
    let best: { i: number; ov: number } | null = null
    for (let i = 0; i < ours.length; i++) {
      if (usedOurs.has(i)) continue
      const o = ov(ref[ri], ours[i])
      if (o < OV_MIN || Math.abs(ours[i].midi - ref[ri].midi) > 1) continue
      if (!best || o > best.ov) best = { i, ov: o }
    }
    if (best) { usedOurs.add(best.i); matchedRef.add(ri) }
  }
  // legacy-реплика бага: индекс ref сверяется с множеством ours (для сравнения с прежней таблицей)
  const usedLegacy = new Set<number>(usedOurs)
  let oct1Legacy = 0
  for (let i = 0; i < ref.length; i++) {
    if (usedLegacy.has(i)) continue
    for (let j = 0; j < ours.length; j++) {
      if (usedLegacy.has(j)) continue
      const d = Math.abs(ours[j].midi - ref[i].midi)
      if (ov(ref[i], ours[j]) >= OV_MIN && d >= 11 && d <= 13) { oct1Legacy++; usedLegacy.add(j); break }
    }
  }
  const usedNew = new Set<number>(usedOurs)
  let oct1 = 0, oct2 = 0, harmAlias = 0, other = 0, unpairedRef = 0
  for (let i = 0; i < ref.length; i++) {
    if (matchedRef.has(i)) continue
    let hit = false
    for (let j = 0; j < ours.length; j++) {
      if (usedNew.has(j) || ov(ref[i], ours[j]) < OV_MIN) continue
      const d = Math.abs(ours[j].midi - ref[i].midi)
      if (d >= 11 && d <= 13) oct1++
      else if (d >= 23 && d <= 25) oct2++
      else if ((d >= 18 && d <= 20) || (d >= 27 && d <= 29) || (d >= 30 && d <= 32)) harmAlias++
      else other++
      usedNew.add(j); hit = true; break
    }
    if (!hit) unpairedRef++
  }
  const paired = oct1 + oct2 + harmAlias + other
  return {
    matched: matchedRef.size,
    octaveResidual: oct1 + oct2,   // класс «октава» больше не теряет k=±2
    oct1, oct2, harmAlias, other, unpairedRef,
    oct1Legacy,
    legacyBugDelta: oct1 - oct1Legacy,
    oursOnly: ours.length - matchedRef.size - paired,
    correct: matchedRef,
  }
}

const out: Record<string, any> = {}
const totals = { base: { matched: 0, oct: 0, oct1: 0, oct2: 0, notes: 0 }, lift: { matched: 0, oct: 0, oct1: 0, oct2: 0, notes: 0 } }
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
    'match', ba.matched, '->', la.matched,
    'oct', ba.octaveResidual, '->', la.octaveResidual,
    '(oct1', ba.oct1, '->', la.oct1, '| oct2', ba.oct2, '->', la.oct2, '| legacy', ba.oct1Legacy, '->', la.oct1Legacy, ')',
    'fixed', fixed, 'broken', broken)
  out[slug] = {
    offset, refNotes: ref.length,
    baseline: { notes: b.notes.length, folds: b.folds, matched: ba.matched, octaveResidual: ba.octaveResidual, oct1: ba.oct1, oct2: ba.oct2, harmAlias: ba.harmAlias, other: ba.other, unpairedRef: ba.unpairedRef, oct1Legacy: ba.oct1Legacy, oursOnly: ba.oursOnly },
    lifted: { notes: l.notes.length, folds: l.folds, matched: la.matched, octaveResidual: la.octaveResidual, oct1: la.oct1, oct2: la.oct2, harmAlias: la.harmAlias, other: la.other, unpairedRef: la.unpairedRef, oct1Legacy: la.oct1Legacy, oursOnly: la.oursOnly },
    fixed, broken,
  }
  for (const [k, m] of [['base', ba], ['lift', la]] as const) {
    totals[k].matched += m.matched; totals[k].oct += m.octaveResidual
    totals[k].oct1 += m.oct1; totals[k].oct2 += m.oct2; totals[k].notes += k === 'base' ? b.notes.length : l.notes.length
  }
}
console.log('TOTALS', JSON.stringify(totals))
const result = {
  id: 'r-live-all-support-v2-fixed-matcher-2026-12-01',
  threshold: TH, window: WINDOW,
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-11-30/r-live-all-support-v2.ts'))),
  note: 'fixed: second pass uses correct.has(i) instead of used.has(i); octaveResidual = oct1+oct2; legacy column reproduces old bug',
  totals, tracks: out,
}
fs.writeFileSync('team-m/zones/pitch/measure-2026-11-30/r-live-all-support-v2.json', JSON.stringify(result, null, 1))
