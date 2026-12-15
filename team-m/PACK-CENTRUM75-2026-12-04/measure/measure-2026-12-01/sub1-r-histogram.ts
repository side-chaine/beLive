// 007_c · 01.12.2026 · sub1: per-track r-гистограмма + объективный порог.
// READ-ONLY: src/ не трогаем; energyAt/detectFrameMidi реплицируем/импортируем.
// Pre-registration: PREREGISTRATION.md (λ=2.0, сетка θ, train/holdout — до прогона).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const SR = 48000, FRAME = 2048, HOP = 1024
const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function energyAt(fr: Float32Array, hz: number, sr = SR) {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rAt = (fr: Float32Array, m: number, sr = SR) => {
  const f = hzOf(m)
  return energyAt(fr, f, sr) / Math.max(energyAt(fr, 2 * f, sr), energyAt(fr, 4 * f, sr), 1e-12)
}
function readWav(file: string) {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, ch = 1, sr = 44100, bits = 16
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4), size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return { pcm, sr }
}
function quant(xs: number[], p: number) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return +s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))].toFixed(4)
}

// Сетка θ и λ зафиксированы в PREREGISTRATION.md — НЕ менять после прогона.
const THETAS = [0.01, 0.02, 0.03, 0.05, 0.08, 0.10, 0.12, 0.25]
const LAMBDA = 2.0
const TRAIN = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const HOLDOUT = ['one-step-closer', 'with-you']

interface TrackStat {
  slug: string; sr: number; frames: number; pcmSha: string
  r: number[]; band02012: number; band05010: number
  p01: number | null; p05: number | null; p10: number | null; med: number | null
  perTheta: Record<string, { lifted: number; TP: number; FP: number; missed: number; J: number }>
}
const stats: TrackStat[] = []
for (const slug of ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as Array<{ t0: number; t1: number; midi: number }>
  const bench = JSON.parse(fs.readFileSync(path.join('/home/nikit/projects/beLive/team-m/PITCH-BENCH/out', `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const refAt = (t: number) => { for (const n of ref) if (n.t0 <= t && t < n.t1) return n.midi; return null }
  const rs: number[] = []
  const perTheta: Record<string, any> = {}
  for (const th of THETAS) perTheta[String(th)] = { lifted: 0, TP: 0, FP: 0, missed: 0, J: 0 }
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    const t = (off + FRAME / 2) / SR
    const refMidi = refAt(t + offset)
    const r = rAt(fr, d.midi)
    rs.push(+r.toFixed(4))
    for (const th of THETAS) {
      const s = perTheta[String(th)]
      if (r < th) {
        s.lifted++
        if (refMidi !== null) {
          if (Math.abs(d.midi + 12 - refMidi) <= 1) s.TP++
          else if (Math.abs(d.midi - refMidi) <= 1) s.FP++
        }
      } else if (refMidi !== null && Math.abs(d.midi + 12 - refMidi) <= 1) s.missed++
    }
  }
  for (const th of THETAS) { const s = perTheta[String(th)]; s.J = +(s.TP - LAMBDA * s.FP).toFixed(3) }
  stats.push({
    slug, sr: SR, frames: rs.length, pcmSha: sha256(buf),
    r: rs,
    band02012: rs.filter((x) => x >= 0.02 && x < 0.12).length,
    band05010: rs.filter((x) => x >= 0.05 && x < 0.10).length,
    p01: quant(rs, 0.01), p05: quant(rs, 0.05), p10: quant(rs, 0.10), med: quant(rs, 0.5),
    perTheta,
  })
  console.log(`${slug.padEnd(20)} frames=${String(rs.length).padStart(6)} [0.02,0.12)=${String(stats[stats.length - 1].band02012).padStart(4)} [0.05,0.10)=${String(stats[stats.length - 1].band05010).padStart(4)} p01=${quant(rs, 0.01)} p05=${quant(rs, 0.05)} p10=${quant(rs, 0.10)} med=${quant(rs, 0.5)}`)
}

// Синтетические диагностические стимулы E и 09-weak-fund (44.1 кГц WAV).
const diag: any[] = []
for (const [file, tag] of [
  ['team-m/zones/pitch/measure-2026-11-30/E-subharmonic-soup.wav', 'E-canary'],
  ['/tmp/opencode/re/mdaw/probe/09-weak-fund.wav', '09-weak-fund'],
] as const) {
  const { pcm, sr } = readWav(path.resolve(file))
  const rs: number[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    if (d.midi === null) continue
    rs.push(+rAt(fr, d.midi, sr).toFixed(4))
  }
  const d = { file, tag, sr, frames: rs.length, band02012: rs.filter((x) => x >= 0.02 && x < 0.12).length, band05010: rs.filter((x) => x >= 0.05 && x < 0.10).length, p01: quant(rs, 0.01), p05: quant(rs, 0.05), p10: quant(rs, 0.10), med: quant(rs, 0.5) }
  diag.push(d)
  console.log(`${tag.padEnd(20)} frames=${rs.length} [0.02,0.12)=${d.band02012} [0.05,0.10)=${d.band05010} p01=${d.p01} p05=${d.p05} p10=${d.p10} med=${d.med}`)
}

// Порог: J на TRAIN (сумма по трекам), λ=2.0, tie → меньший θ.
const choice = THETAS.map((th) => {
  const k = String(th)
  const TP = TRAIN.reduce((a, s) => a + stats.find((x) => x.slug === s)!.perTheta[k].TP, 0)
  const FP = TRAIN.reduce((a, s) => a + stats.find((x) => x.slug === s)!.perTheta[k].FP, 0)
  return { theta: th, TP, FP, J: +(TP - LAMBDA * FP).toFixed(3) }
})
choice.sort((a, b) => b.J - a.J || a.theta - b.theta)
const best = choice[0]
const holdoutCheck = THETAS.map((th) => {
  const k = String(th)
  const TP = HOLDOUT.reduce((a, s) => a + stats.find((x) => x.slug === s)!.perTheta[k].TP, 0)
  const FP = HOLDOUT.reduce((a, s) => a + stats.find((x) => x.slug === s)!.perTheta[k].FP, 0)
  return { theta: th, TP, FP, J: +(TP - LAMBDA * FP).toFixed(3) }
})
console.log('\n=== TRAIN J(θ), λ=2 ===')
for (const c of choice) console.log(`θ=${c.theta}  TP=${c.TP} FP=${c.FP} J=${c.J}`)
console.log(`\nВЫБРАН θ=${best.theta} (J=${best.J}); holdout J при том же θ = ${holdoutCheck.find((h) => h.theta === best.theta)!.J}`)

const result = {
  id: 'sub1-r-histogram-2026-12-01', generatedAt: new Date().toISOString(),
  preregSha: sha256(fs.readFileSync(path.join(OUT, 'PREREGISTRATION.md'))),
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub1-r-histogram.ts'))),
  lambda: LAMBDA, thetas: THETAS, train: TRAIN, holdout: HOLDOUT,
  tracks: stats.map(({ r, ...x }) => x), diagnostics: diag,
  trainChoice: choice, holdoutChoice: holdoutCheck, selectedTheta: best.theta,
}
const outPath = path.join(OUT, 'sub1-r-histogram.json')
fs.writeFileSync(outPath, JSON.stringify(result, null, 1))
console.log(`\nSHA(JSON)=${sha256(fs.readFileSync(outPath))} -> ${outPath}`)
