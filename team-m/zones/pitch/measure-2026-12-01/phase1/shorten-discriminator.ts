/**
 * 702 · 01.12 · READ-ONLY. Дешёвый дискриминатор спуска, который уже посчитан.
 *
 * Разбор показал: причина спуска разделяется идеально (пик был верен → 1191 ложных;
 * пик на октаву выше → 308 верных), а кривизна у обеих причин ОДНА (16.33 против 13.86).
 * Значит признак надо искать не в спектре, а в самом выборе периода.
 *
 * Кандидат: ветка `shorten` уже спрашивает «а τ/2 — тоже период?». Если да, выбранный
 * лаг не фундаментальный, и спуск обоснован. Стоимость — ноль: CMND уже посчитан.
 *
 * Проверяем: предсказывает ли `shortenMoved` причину спуска.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

const tab: Record<string, { good: number; bad: number }> = {}
let n = 0
for (const slug of slugs) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const L = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'lengthen' })
    if (L.midi === null || (L.octFlag ?? 0) === 0) continue
    const t = (off + N / 2) / SR
    const r = ref.find((q) => t + SHIFT >= q.t0 && t + SHIFT <= q.t1)
    if (!r) continue
    // Тот же кадр, но спрашиваем только «τ/2 — тоже период?»
    const S = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'shorten' })
    const shortenMoved = (S.octFlag ?? 0) !== 0
    const dDown = Math.abs(L.midi - r.midi)
    const dUp = Math.abs(L.midi + 12 - r.midi)
    const good = dDown <= dUp
    const key = shortenMoved ? 'shorten СРАБОТАЛ' : 'shorten молчит'
    tab[key] = tab[key] ?? { good: 0, bad: 0 }
    if (good) tab[key].good++
    else tab[key].bad++
    n++
  }
}
console.log('кадров со спуском и эталоном:', n)
for (const [k, v] of Object.entries(tab)) {
  const prec = v.good / Math.max(1, v.good + v.bad)
  console.log(`  ${k.padEnd(18)} верных ${String(v.good).padStart(4)}  ложных ${String(v.bad).padStart(4)}  точность ${prec.toFixed(4)}`)
}
fs.writeFileSync(path.join(path.resolve('.'), 'shorten-discriminator.json'), JSON.stringify(tab, null, 1))
console.log('written shorten-discriminator.json')
