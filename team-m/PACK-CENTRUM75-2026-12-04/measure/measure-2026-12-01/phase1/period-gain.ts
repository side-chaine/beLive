/**
 * 702 · 01.12 · READ-ONLY. Эксперимент Гвен «выигрыш периода» на наших 1630 кадрах.
 *
 * Критерий приёмки объявлен ею ДО прогона и он правильный:
 *   precision ≥ λ/(1+λ) = 0.6667 при λ=2.0  И  coverage ≥ 0.50 верных спусков.
 * `net` не публикуется как критерий — только как справка.
 *
 * Цена: 0 Гёрцелей. CMND уже считается детектором; здесь он пересчитывается
 * только потому, что наружу кадр его не отдаёт.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { computeCmnd } from '../../../../../src/sandbox702/pitch/yin-core'
import { periodGain } from '../../../../../src/sandbox702/pitch/period-gain'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const P0_GATE = 0.6667
const TAU_MAX = Math.min(Math.floor(SR / 65), N - 2)
const TAU_MIN = Math.max(2, Math.floor(SR / 1050))

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

type Row = { gain: number | null; good: boolean; reason: string }
const rows: Row[] = []

for (const slug of slugs) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const frame = pcm.subarray(off, off + N)
    const d = detectFrameMidi(frame, SR, { residueMode: 'both', octMode: 'lengthen', octDebug: true })
    if (d.midi === null || (d.octFlag ?? 0) === 0) continue
    const t = (off + N / 2) / SR
    const r = ref.find((q) => t + SHIFT >= q.t0 && t + SHIFT <= q.t1)
    if (!r) continue
    const dDown = Math.abs(d.midi - r.midi)
    const dUp = Math.abs(d.midi + 12 - r.midi)
    const good = dDown <= dUp
    const tauPick = d.tauPick
    if (!tauPick) { rows.push({ gain: null, good, reason: 'no-tau' }); continue }
    const { cmnd } = computeCmnd(frame, TAU_MAX, TAU_MIN)
    const g = periodGain(cmnd, tauPick, SR, 2)
    rows.push({ gain: Number.isFinite(g.gain) ? g.gain : null, good, reason: g.reason })
  }
}

const good = rows.filter((r) => r.good).length
const bad = rows.length - good
const p0 = good / rows.length
console.log('кадров со спуском и эталоном:', rows.length, '| верных', good, 'ложных', bad, '| p0', p0.toFixed(4))
const abstain = rows.filter((r) => r.gain === null)
console.log('воздержаний по признаку:', abstain.length,
  JSON.stringify(abstain.reduce((a: any, r) => (a[r.reason] = (a[r.reason] ?? 0) + 1, a), {})))

const grid = [0.002, 0.005, 0.008, 0.010, 0.012, 0.015, 0.020, 0.030, 0.050]
console.log('\n   δ   разрешено верных  разрешено ложных  точность   lift   покрытие')
let best: any = null
for (const delta of grid) {
  let ac = 0
  let af = 0
  for (const r of rows) {
    if (r.gain === null || r.gain < delta) continue
    if (r.good) ac++
    else af++
  }
  const prec = ac + af > 0 ? ac / (ac + af) : 0
  const cov = ac / good
  const row = { delta, ac, af, prec: +prec.toFixed(4), lift: +(prec / p0).toFixed(3), cov: +cov.toFixed(3) }
  console.log(
    `${delta.toFixed(3).padStart(6)} ${String(ac).padStart(16)} ${String(af).padStart(17)}` +
    ` ${prec.toFixed(4).padStart(9)} ${row.lift.toFixed(3).padStart(6)} ${cov.toFixed(3).padStart(9)}`,
  )
  if (prec >= P0_GATE && cov >= 0.5 && (!best || row.lift > best.lift)) best = row
}

// Справка: сколько кадров вообще имеют положительный gain и как они делятся.
const pos = rows.filter((r) => r.gain !== null && r.gain > 0)
const posGood = pos.filter((r) => r.good).length
console.log('\ngain > 0:', pos.length, 'из них верных', posGood, 'точность', (posGood / Math.max(1, pos.length)).toFixed(4))

console.log('\nвердикт:', best
  ? `ПРОЙДЕН при δ=${best.delta} (точность ${best.prec}, покрытие ${best.cov})`
  : 'НЕ ПРОЙДЕН: ни одна точка не даёт точность ≥ 0.6667 при покрытии ≥ 0.50')

// Канарейки: скрим обязан спускаться, «пик уже верен» — нет.
const tone = (parts: Array<[number, number]>, sec = 1.0) => {
  const buf = new Float32Array(Math.floor(SR * sec))
  for (const [f, a] of parts) for (let i = 0; i < buf.length; i++) buf[i] += a * Math.sin((2 * Math.PI * f * i) / SR)
  return buf.subarray(0, N)
}
const canary = (name: string, parts: Array<[number, number]>, k = 2) => {
  const frame = tone(parts)
  const { cmnd } = computeCmnd(frame, TAU_MAX, TAU_MIN)
  // τ выбранного пика: берём первый локальный минимум, как движок
  let depthMin = Infinity
  for (let t = TAU_MIN; t <= TAU_MAX; t++) if (cmnd[t] < depthMin) depthMin = cmnd[t]
  let tauPick = -1
  for (let t = TAU_MIN + 1; t < TAU_MAX; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && cmnd[t] <= depthMin + 0.10 && cmnd[t] < 0.8) {tauPick = t; break}
  }
  const g = periodGain(cmnd, tauPick, SR, k)
  console.log(`  канарейка ${name.padEnd(22)} τ=${tauPick} f0=${(SR / tauPick).toFixed(1)} Гц gain=${g.gain.toFixed(4)} allow=${g.allow} (${g.reason})`)
}
console.log('\nканарейки (δ = 0.010):')
canary('скрим 370 (ждать allow)', [[370, Math.sqrt(0.0089)], [740, Math.sqrt(6.47)], [1110, Math.sqrt(0.18)]])
canary('верная C4 262 (block)', [[261.63, 0.6], [523.26, 1.0], [784.89, 0.3], [1046.5, 0.2]])
canary('MF H1=0 196 (block)', [[196, 0], [392, 0.85], [588, 0.40], [784, 0.15]])

fs.writeFileSync(path.join(path.resolve('.'), 'period-gain-result.json'), JSON.stringify({
  frames: rows.length, good, bad, p0: +p0.toFixed(4), abstain: abstain.length,
  best, posGain: { n: pos.length, good: posGood },
  rows: rows.map((r) => [r.gain === null ? null : +r.gain.toFixed(5), r.good ? 1 : 0]),
}, null, 1))
console.log('\nwritten period-gain-result.json')
