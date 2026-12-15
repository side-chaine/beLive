// 007_c / Пич_о · 01.12.2026 · t11 подзадача 1 · READ-ONLY
// Per-track r-гистограмма + объективный порог argmax(TP - lambda*FP).
// Pre-registration (зафиксировано в канале ДО прогона): lambda=0.1, один шаг, до stabilizeFrames.
// TP/FP-логика реплицирована дословно из r-live-bth.ts:60-74.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const OUT_DIR = 'team-m/zones/pitch/measure-2026-11-30'
const PROBE_DIR = '/tmp/opencode/re/mdaw/probe'
const FRAME = 2048, HOP = 1024
const THRESHOLDS = [0.02, 0.03, 0.05, 0.08, 0.10, 0.15, 0.25]
const LAMBDA = 0.1 // PRE-REGISTERED
const SINGING = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'points-of-authority', 'unforgiven-ii', 'with-you']
const OTHER = ['papercut']

function sha256(b: Buffer | string) { return crypto.createHash('sha256').update(b).digest('hex') }
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, sr: number, hz: number) {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, sr: number, midi: number) {
  const f = hzOf(midi)
  return energyAt(frame, sr, f) / Math.max(energyAt(frame, sr, 2 * f), energyAt(frame, sr, 4 * f), 1e-12)
}
function quantile(sorted: number[], p: number) { return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] }
function readWav(file: string) {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, bits = 16, ch = 1, sr = 44100
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return { pcm, sr }
}

const out: any = { id: 'r-adversarial-hist-2026-12-01', preRegistration: { lambda: LAMBDA, rule: 'argmax(TP - lambda*FP)', thresholds: THRESHOLDS }, tracks: {}, aggregates: {} }
const trainTP: Record<string, number> = {}, trainFP: Record<string, number> = {}

for (const slug of [...SINGING, ...OTHER]) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const SR = 48000
  const refDoc = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8'))
  const refNotes = refDoc.notes as Array<{ t0: number; t1: number; midi: number }>
  const bench = JSON.parse(fs.readFileSync(path.join(OUT_DIR === '' ? '.' : '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out', `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const rs: number[] = []
  const stats: Record<string, any> = {}
  for (const th of THRESHOLDS) stats[String(th)] = { frames: 0, lifted: 0, tp: 0, fp: 0, missed: 0 }
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    const r = rAt(fr, SR, d.midi)
    rs.push(r)
    const t = (off + FRAME / 2) / SR
    let ref: number | null = null
    for (const n of refNotes) { if (n.t0 <= t + offset && t + offset < n.t1) { ref = n.midi; break } }
    for (const th of THRESHOLDS) {
      const s = stats[String(th)]
      s.frames++
      const lift = r < th
      if (lift) {
        s.lifted++
        if (ref !== null) {
          if (Math.abs(d.midi + 12 - ref) <= 1) s.tp++
          else if (Math.abs(d.midi - ref) <= 1) s.fp++
        }
      } else if (ref !== null && Math.abs(d.midi + 12 - ref) <= 1) s.missed++
    }
  }
  const sorted = rs.slice().sort((a, b) => a - b)
  const q = (p: number) => +quantile(sorted, p).toFixed(4)
  out.tracks[slug] = {
    sr: SR, frames: rs.length, pcmSha: sha256(buf),
    quantiles: { p01: q(0.01), p05: q(0.05), p10: q(0.10), med: q(0.5) },
    band_02_12: rs.filter((x) => x >= 0.02 && x < 0.12).length,
    band_05_10: rs.filter((x) => x >= 0.05 && x < 0.10).length,
    stats,
  }
  console.log(slug, 'n', rs.length, 'p01/05/10/med', q(0.01), q(0.05), q(0.10), q(0.5), '[.02,.12)', out.tracks[slug].band_02_12, 'TP/FP@.02', stats['0.02'].tp, stats['0.02'].fp)
}

// Canary 44.1k WAV: E-subharmonic-soup, 09-weak-fund, D, F (truth from STRESS-BENCH §1 + 802)
const CANARY = [
  { file: path.join('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-11-30', 'E-subharmonic-soup.wav'), tag: 'E-subharmonic-soup' },
  { file: path.join(PROBE_DIR, '09-weak-fund.wav'), tag: '09-weak-fund' },
  { file: path.join('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-11-30', 'D-pattern-79-67-55-79.wav'), tag: 'D-pattern' },
  { file: path.join('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-11-30', 'F-bth-8-2-6-8.wav'), tag: 'F-bth' },
]
out.canary = {}
for (const { file, tag } of CANARY) {
  const { pcm, sr } = readWav(file)
  const rs: number[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    if (d.midi === null) continue
    rs.push(rAt(fr, sr, d.midi))
  }
  const sorted = rs.slice().sort((a, b) => a - b)
  const q = (p: number) => +quantile(sorted, p).toFixed(4)
  out.canary[tag] = {
    sr, frames: rs.length, wavSha: sha256(fs.readFileSync(file)),
    quantiles: { p01: q(0.01), p05: q(0.05), p10: q(0.10), med: q(0.5) },
    band_02_12: rs.filter((x) => x >= 0.02 && x < 0.12).length,
    band_05_10: rs.filter((x) => x >= 0.05 && x < 0.10).length,
  }
  console.log(tag, 'n', rs.length, 'p01/05/10/med', q(0.01), q(0.05), q(0.10), q(0.5), '[.02,.12)', out.canary[tag].band_02_12)
}

// Объективный порог на train (8 певческих), sensitivity по lambda
const aggTP: Record<string, number> = {}, aggFP: Record<string, number> = {}
for (const th of THRESHOLDS) {
  aggTP[String(th)] = SINGING.reduce((a, s) => a + out.tracks[s].stats[String(th)].tp, 0)
  aggFP[String(th)] = SINGING.reduce((a, s) => a + out.tracks[s].stats[String(th)].fp, 0)
}
const score = (l: number) => Object.fromEntries(THRESHOLDS.map((th) => [String(th), +(aggTP[String(th)] - l * aggFP[String(th)]).toFixed(3)]))
out.aggregates = {
  singingTrain: { tracks: SINGING, tp: aggTP, fp: aggFP },
  scoreLambda: { '0.1': score(0.1), '0.25': score(0.25), '0.5': score(0.5), '1.0': score(1.0), '2.0': score(2.0) },
  argmax: Object.fromEntries([0.1, 0.25, 0.5, 1.0, 2.0].map((l) => {
    const sc = score(l)
    const best = Object.entries(sc).sort((a, b) => (b[1] as number) - (a[1] as number))[0]
    return [String(l), best[0]]
  })),
}
console.log('\n=== TP/FP train (8 singing) ===')
for (const th of THRESHOLDS) console.log(th, 'TP', aggTP[String(th)], 'FP', aggFP[String(th)])
console.log('argmax by lambda', out.aggregates.argmax)

out.harnessSha = sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-11-30/r-adversarial-hist.ts')))
fs.writeFileSync('team-m/zones/pitch/measure-2026-11-30/r-adversarial-hist.json', JSON.stringify(out, null, 1))
console.log('WROTE r-adversarial-hist.json', out.harnessSha)
