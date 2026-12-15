/**
 * 702 · 01.12 · READ-ONLY. Вывод κ кривизны на НАШИХ кадрах (Q1 Гвен, раунд 3).
 *
 * Гвен объявила гейт до прогона, и это правильный формат:
 *   q05(s | верный) > q95(s | ложный)  ⇒ κ = sqrt(q05·q95);
 *   net = (снято ложных) − (снято верных) > 0;
 *   свип κ ∈ [1.5, 200] обязан иметь положительную область.
 * Иначе признак мёртв, и ответ на Q1 отрицательный.
 *
 * Её κ = 6.33 НЕ используется: он выведен на её моделях.
 * Популяция — кадры, где lengthen реально сработал: 408 верных + 1222 ложных.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { descentByCurvature, KAPPA_REF } from '../../../../../src/sandbox702/pitch/spectral-curvature'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

type Row = {
  track: string
  timeSec: number
  f0: number
  s: number | null
  c3: number | null
  c1: number | null
  cls: 'good' | 'bad' | 'neutral'
  reason: string
  residueMode: string
  octFlag: number
  /** высота ДО спуска (midi + 12), чтобы видеть, откуда шёл спуск */
  preMidi: number
  /** эталон в этой точке */
  refMidi: number | null
}

const rows: Row[] = []
for (const slug of slugs) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'lengthen' })
    if (d.midi === null || (d.octFlag ?? 0) === 0) continue
    const t = (off + N / 2) / SR
    const r = ref.find((q) => t + SHIFT >= q.t0 && t + SHIFT <= q.t1)
    // f0 до спуска: спуск удваивает период ⇒ частота была вдвое выше выбранной.
    const g = hzOf(typeof d.midiF === 'number' ? d.midiF : d.midi)
    const f0 = 2 * g
    const ev = descentByCurvature(pcm.subarray(off, off + N), SR, f0, -Infinity)
    let cls: Row['cls'] = 'neutral'
    if (r) {
      const dDown = Math.abs(d.midi - r.midi)
      const dUp = Math.abs(d.midi + 12 - r.midi)
      cls = dDown <= dUp ? 'good' : 'bad'
    }
    rows.push({
      track: slug, timeSec: +t.toFixed(3), f0: +f0.toFixed(2),
      s: ev.score === null ? null : +ev.score.toFixed(3),
      c3: ev.c3 === null ? null : +ev.c3.toFixed(3),
      c1: ev.c1 === null ? null : +ev.c1.toFixed(3),
      cls, reason: ev.reason, residueMode: 'both', octFlag: d.octFlag ?? 0,
      preMidi: (d.midi as number) + 12, refMidi: r ? r.midi : null,
    })
  }
}

const q = (xs: number[], p: number): number | null => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]
}

const good = rows.filter((r) => r.cls === 'good')
const bad = rows.filter((r) => r.cls === 'bad')
const goodS = good.filter((r) => r.s !== null).map((r) => r.s as number)
const badS = bad.filter((r) => r.s !== null).map((r) => r.s as number)
const abstained = rows.filter((r) => r.s === null)

console.log('кадров с lengthen:', rows.length, '| верных', good.length, 'ложных', bad.length, '| нейтр', rows.length - good.length - bad.length)
console.log('воздержаний (score=null):', abstained.length,
  JSON.stringify(abstained.reduce((a: any, r) => (a[r.reason] = (a[r.reason] ?? 0) + 1, a), {})))
console.log('s | верный : n', goodS.length, 'q05', q(goodS, 0.05), 'med', q(goodS, 0.5), 'q95', q(goodS, 0.95))
console.log('s | ложный : n', badS.length, 'q05', q(badS, 0.05), 'med', q(badS, 0.5), 'q95', q(badS, 0.95), 'max', q(badS, 1))

const q05g = q(goodS, 0.05)
const q95b = q(badS, 0.95)
let kappa: number | null = null
if (q05g !== null && q95b !== null && q05g > q95b) {
  kappa = Math.sqrt(q05g * q95b)
  console.log('зазор есть: q05(верный)', q05g, '> q95(ложный)', q95b, '⇒ κ =', +kappa.toFixed(3))
} else {
  console.log('ПЕРЕКРЫТИЕ: q05(верный)', q05g, '<= q95(ложный)', q95b, '⇒ κ не выводится, признак не внедрять')
}

// Свип: net = снято ложных − снято верных. Воздержание = снятие.
const grid: number[] = []
for (let k = 1.5; k <= 200; k += 0.5) grid.push(+k.toFixed(1))
const curve = grid.map((k) => {
  let badBlocked = 0
  let goodBlocked = 0
  for (const r of bad) if (r.s === null || r.s < k) badBlocked++
  for (const r of good) if (r.s === null || r.s < k) goodBlocked++
  return { k, badBlocked, goodBlocked, net: badBlocked - goodBlocked }
})
const best = curve.slice().sort((a, b) => b.net - a.net)[0]
const positive = curve.filter((c) => c.net > 0)
console.log('\nлучшая точка свипа:', best)
console.log('положительная область:', positive.length ? `${positive[0].k}…${positive[positive.length - 1].k} (${positive.length} точек)` : 'НЕТ')
const atRef = curve.find((c) => c.k === 6.5) ?? curve[0]
console.log('при κ≈6.33 (справочный Гвен):', atRef)

// Канарейки: скрим должен спускаться, квинта — нет.
const tone = (parts: Array<[number, number]>, sec = 1.0) => {
  const buf = new Float32Array(Math.floor(SR * sec))
  for (const [f, a] of parts) for (let i = 0; i < buf.length; i++) buf[i] += a * Math.sin((2 * Math.PI * f * i) / SR)
  return buf.subarray(0, N)
}
const scream = tone([[370, Math.sqrt(0.0089)], [740, Math.sqrt(6.47)], [1110, Math.sqrt(0.18)]])
const evS = descentByCurvature(scream, SR, 740)
const quint = tone([[196, 0.6], [392, 0.5], [588, 0.3], [784, 0.25], [294, 0.55], [882, 0.2]])
const evQ = descentByCurvature(quint, SR, 196)
console.log('\nканарейка скрим (f0=740, ждём allow):', evS.allow, 'score', evS.score?.toFixed(2), evS.reason)
console.log('квинта выше (f0=196, ждём deny):', evQ.allow, 'score', evQ.score?.toFixed(2), evQ.reason)

/* Механизм: откуда шёл спуск. Гипотеза Гвен описывает случай «пик взят октавой
 * выше истины» — там 1.5·f0 попадает на реальную 3-ю гармонику и curv высок.
 * Если же пик был ВЕРЕН, а спуск — ошибка, 1.5·f0 лежит между гармониками и curv
 * должен быть низким. Таблица 2×2 показывает, какая популяция у нас главная. */
const cell = (r: Row) => {
  if (r.refMidi === null) return 'нет эталона'
  const d = r.preMidi - r.refMidi
  if (Math.abs(d) <= 1) return 'пик был ВЕРЕН'
  if (Math.abs(d - 12) <= 1) return 'пик на октаву ВЫШЕ'
  if (Math.abs(d + 12) <= 1) return 'пик на октаву НИЖЕ'
  return 'пик иной'
}
const tab: Record<string, { good: number; bad: number; sGood: number[]; sBad: number[] }> = {}
for (const r of rows) {
  if (r.cls === 'neutral') continue
  const k = cell(r)
  tab[k] = tab[k] ?? { good: 0, bad: 0, sGood: [], sBad: [] }
  if (r.cls === 'good') { tab[k].good++; if (r.s !== null) tab[k].sGood.push(r.s) }
  else { tab[k].bad++; if (r.s !== null) tab[k].sBad.push(r.s) }
}
console.log('\nоткуда шёл спуск:')
for (const [k, v] of Object.entries(tab)) {
  console.log(
    `  ${k.padEnd(20)} верных ${String(v.good).padStart(4)}  ложных ${String(v.bad).padStart(4)}` +
    `  | med s верных ${q(v.sGood, 0.5)}  med s ложных ${q(v.sBad, 0.5)}`,
  )
}

fs.writeFileSync(path.join(path.resolve('.'), 'curv-descent.json'), JSON.stringify({
  frames: rows.length, good: good.length, bad: bad.length, abstained: abstained.length,
  q05good: q05g, q95bad: q95b, kappa, best, positiveRange: positive.length ? [positive[0].k, positive[positive.length - 1].k] : null,
  atKappaRef: atRef, canaries: { scream: evS, quint: evQ }, curve,
}, null, 1))
console.log('\nwritten curv-descent.json')
