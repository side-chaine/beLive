// 007_c · 01.12.2026 · sub5: HOLDOUT байт-идентичная проверка выбранного θ.
// READ-ONLY. Протокол ровно из PREREGISTRATION.md: θ выводится на TRAIN (J=TP−2FP,
// сетка фиксирована, tie→меньший θ), затем применяется к HOLDOUT в ОДНОМ runtime.
// Все числа в выводе — 4 знака. SHA256 канонического JSON должен совпадать
// при повторном прогоне (проверяется внешне: два запуска → два SHA).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const SR = 48000, FRAME = 2048, HOP = 1024
const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const BENCH = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out'
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function energyAt(fr: Float32Array, hz: number) {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rRaw = (fr: Float32Array, m: number) => {
  const f = hzOf(m)
  return energyAt(fr, f) / Math.max(energyAt(fr, 2 * f), energyAt(fr, 4 * f), 1e-12)
}
const THETAS = [0.01, 0.02, 0.03, 0.05, 0.08, 0.10, 0.12, 0.25]
const LAMBDA = 2.0
const TRAIN = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const HOLDOUT = ['one-step-closer', 'with-you']

function measure(slug: string) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as Array<{ t0: number; t1: number; midi: number }>
  const offset = JSON.parse(fs.readFileSync(path.join(BENCH, `${slug}-result.json`), 'utf8')).offset?.offsetSec ?? 0
  const refAt = (t: number) => { for (const n of ref) if (n.t0 <= t && t < n.t1) return n.midi; return null }
  const per: Record<string, { TP: number; FP: number; J: number }> = {}
  for (const th of THETAS) per[String(th)] = { TP: 0, FP: 0, J: 0 }
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    const t = (off + FRAME / 2) / SR
    const refMidi = refAt(t + offset)
    const r = rRaw(fr, d.midi)
    for (const th of THETAS) {
      if (r < th && refMidi !== null) {
        if (Math.abs(d.midi + 12 - refMidi) <= 1) per[String(th)].TP++
        else if (Math.abs(d.midi - refMidi) <= 1) per[String(th)].FP++
      }
    }
  }
  for (const th of THETAS) per[String(th)].J = +(per[String(th)].TP - LAMBDA * per[String(th)].FP).toFixed(4)
  return { slug, pcmSha: sha256(buf), per }
}

const train = TRAIN.map(measure), holdout = HOLDOUT.map(measure)
// TRAIN choice: сумма TP/FP по трекам, J = TP − λ FP.
const choice = THETAS.map((th) => {
  const k = String(th)
  const TP = train.reduce((a, x) => a + x.per[k].TP, 0)
  const FP = train.reduce((a, x) => a + x.per[k].FP, 0)
  return { theta: th, TP, FP, J: +(TP - LAMBDA * FP).toFixed(4) }
})
choice.sort((a, b) => b.J - a.J || a.theta - b.theta)
const best = choice[0]
// HOLDOUT: считаем те же θ, проверяем направление и фиксируем 4-значные значения.
const hold = THETAS.map((th) => {
  const k = String(th)
  const TP = holdout.reduce((a, x) => a + x.per[k].TP, 0)
  const FP = holdout.reduce((a, x) => a + x.per[k].FP, 0)
  return { theta: th, TP, FP, J: +(TP - LAMBDA * FP).toFixed(4) }
})
const bestHold = hold.find((h) => h.theta === best.theta)!

// Канонический вывод: ТОЛЬко 4-значные/целые, стабильный порядок ключей.
const canonical = {
  id: 'sub5-holdout-2026-12-01', lambda: LAMBDA, thetas: THETAS,
  train: TRAIN, holdout: HOLDOUT,
  selectedTheta: best.theta,
  trainChoice: choice,
  holdoutChoice: hold,
  holdoutAtSelected: bestHold,
  directionConfirmed: bestHold.J === Math.max(...hold.map((h) => h.J)),
  perTrackSha: Object.fromEntries([...train, ...holdout].map((x) => [x.slug, x.pcmSha])),
}
const text = JSON.stringify(canonical, null, 1)
const outSha = sha256(text)
const p = path.join(OUT, 'sub5-holdout.json')
fs.writeFileSync(p, text + '\n')
console.log(`ВЫБРАН θ=${best.theta} (train J=${best.J}); holdout при θ=${best.theta}: TP=${bestHold.TP} FP=${bestHold.FP} J=${bestHold.J}`)
console.log(`holdout max J: θ=${hold.reduce((a, b) => (b.J > a.J ? b : a)).theta} (${Math.max(...hold.map((h) => h.J))}); направление совпало=${canonical.directionConfirmed}`)
console.log(`SHA(canonical JSON, 4 decimals)=${outSha}`)
console.log(JSON.stringify(canonical, null, 1))
