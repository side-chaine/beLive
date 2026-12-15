/**
 * 702 · 01.12 · READ-ONLY. Разбор спуска: какие спуски настоящие, какие ложные.
 *
 * Сетка residue×octMode показала: lengthen добавляет 55 «ниже» на 5 треках.
 * Значит residue-гейт пропускает ложные спуски. Вопрос: различает ли их odd(g/2)?
 *
 * Классификация кадра со сдвигом:
 *   good  — после спуска высота ближе к эталону, чем была бы без спуска (+12);
 *   bad   — спуск увёл от эталона (без него было бы точнее);
 *   нейтр — эталона нет.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { lengthenAllowed } from '../../../../../src/sandbox702/pitch/odd-comb'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const res: Record<string, any> = {}
const tot = { good: 0, bad: 0, neutral: 0, goodBlocked: 0, badBlocked: 0 }

for (const slug of slugs) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const per = { good: 0, bad: 0, neutral: 0, goodBlocked: 0, badBlocked: 0 }
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'lengthen' })
    if (d.midi === null || (d.octFlag ?? 0) === 0) continue
    const t = (off + N / 2) / SR + SHIFT
    const r = ref.find((q) => t >= q.t0 && t <= q.t1)
    const frame = pcm.subarray(off, off + N)
    const g = hzOf(typeof d.midiF === 'number' ? d.midiF : d.midi)
    // f0 до спуска = 2·g (спуск удваивает период ⇒ частота вдвое ниже)
    const allow = lengthenAllowed(frame, SR, 2 * g).allow
    if (!r) { per.neutral++; continue }
    const dDown = Math.abs(d.midi - r.midi)
    const dUp = Math.abs(d.midi + 12 - r.midi)
    if (dDown <= dUp) {
      per.good++
      if (!allow) per.goodBlocked++
    } else {
      per.bad++
      if (!allow) per.badBlocked++
    }
  }
  res[slug] = per
  tot.good += per.good; tot.bad += per.bad; tot.neutral += per.neutral
  tot.goodBlocked += per.goodBlocked; tot.badBlocked += per.badBlocked
  console.log(slug.padEnd(22), `good=${per.good} bad=${per.bad} neutral=${per.neutral} | odd blocks good=${per.goodBlocked} bad=${per.badBlocked}`)
}
console.log('\nTOTAL', JSON.stringify(tot))
console.log('odd-гейт: снимает ложных', tot.badBlocked, 'из', tot.bad, '| теряет настоящих', tot.goodBlocked, 'из', tot.good)
fs.writeFileSync(path.join(path.resolve('.'), 'lengthen-odd.json'), JSON.stringify({ perTrack: res, total: tot }, null, 1))
console.log('written lengthen-odd.json')
