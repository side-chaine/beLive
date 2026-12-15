// 007_c / Пич_о · 01.12.2026 · t11 подзадача 1bis · READ-ONLY
// Объективный порог для ПРАВИЛА ПОД ТЕСТОМ: lift = (r < th) AND octave-support(r>=0.02, |Δmidi-12|<=1, ±8 кадров).
// Поддержка фиксирована на TH_SUPPORT=0.02 (это отдельный гейт правила), порог liфта — переменный.
// TP/FP-логика дословно из r-live-bth.ts:60-74. Pre-registration: λ=0.1, argmax(TP-λFP).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const OUT_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out'
const DIR = 'team-m/zones/pitch/measure-2026-11-30'
const SR = 48000, FRAME = 2048, HOP = 1024
const TH_SUPPORT = 0.02, WINDOW = 8
const THS = [0.02, 0.03, 0.05, 0.08, 0.10, 0.15, 0.25]
const LAMBDA = 0.1
const SINGING = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'points-of-authority', 'unforgiven-ii', 'with-you']
const TRAIN = SINGING.slice(0, 5), HOLD = SINGING.slice(5)
function sha256(b: Buffer | string) { return crypto.createHash('sha256').update(b).digest('hex') }
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, hz: number) {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, m: number) {
  const f = hzOf(m)
  return energyAt(frame, f) / Math.max(energyAt(frame, 2 * f), energyAt(frame, 4 * f), 1e-12)
}
const result: any = {
  id: 'r-threshold-with-support-2026-12-01', preRegistration: { lambda: LAMBDA, rule: 'argmax(TP-lambda*FP)', thSupport: TH_SUPPORT, window: WINDOW, ths: THS },
  train: TRAIN, holdout: HOLD, tracks: {},
}
const agg = (set: string[]) => Object.fromEntries(THS.map((th) => [String(th),
  set.reduce((a, s) => ({ tp: a.tp + result.tracks[s].stats[String(th)].tp, fp: a.fp + result.tracks[s].stats[String(th)].fp }), { tp: 0, fp: 0 }),
]))

for (const slug of SINGING) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    raw.push({ midi: d.midi, r: rAt(fr, d.midi), t: (off + FRAME / 2) / SR })
  }
  const stats: Record<string, any> = Object.fromEntries(THS.map((th) => [String(th), { tp: 0, fp: 0, lifted: 0 }]))
  for (let i = 0; i < raw.length; i++) {
    const x = raw[i]
    let support = false
    for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++) {
      if (j === i) continue
      if (raw[j].r >= TH_SUPPORT && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { support = true; break }
    }
    if (!support) continue
    let refMidi: number | null = null
    for (const n of ref) { if (n.t0 <= x.t + offset && x.t + offset < n.t1) { refMidi = n.midi; break } }
    if (refMidi === null) continue
    for (const th of THS) {
      if (x.r >= th) continue
      const s = stats[String(th)]
      s.lifted++
      if (Math.abs(x.midi + 12 - refMidi) <= 1) s.tp++
      else if (Math.abs(x.midi - refMidi) <= 1) s.fp++
    }
  }
  result.tracks[slug] = { frames: raw.length, pcmSha: sha256(buf), stats }
  console.log(slug.padEnd(20), 'TP/FP@.02', stats['0.02'].tp, stats['0.02'].fp, 'lift@.02', stats['0.02'].lifted)
}
const tr = agg(TRAIN), ho = agg(HOLD)
const score = (a: any) => Object.fromEntries(THS.map((th) => [String(th), +(a[String(th)].tp - LAMBDA * a[String(th)].fp).toFixed(3)]))
const pick = (a: any) => Object.entries(score(a)).sort((p, q) => (q[1] as number) - (p[1] as number))[0][0]
const bestTrain = pick(tr)
result.aggregates = { train: tr, holdout: ho, scoreTrain: score(tr), scoreHoldout: score(ho), pickTrain: bestTrain, pickHoldout: pick(ho) }
console.log('\n=== WITH support: train ===', score(tr))
console.log('pick train', bestTrain, 'pick holdout', pick(ho), 'holdout@trainpick', ho[bestTrain], 'holdout@0.02', ho['0.02'])
result.harnessSha = sha256(fs.readFileSync(path.join(DIR, 'r-threshold-with-support.ts')))
fs.writeFileSync(path.join(DIR, 'r-threshold-with-support.json'), JSON.stringify(result, null, 1))
console.log('WROTE r-threshold-with-support.json', result.harnessSha)
