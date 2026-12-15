/**
 * 702 · 01.12 · READ-ONLY. Проверка порога π = 27.25 Гвен на НАШИХ кадрах.
 *
 * Вопрос: разделяет ли odd(g) реальные кадры на «верная октава» и «призрак»
 * так же, как на её синтетических 402/402? Если да — вето в субслое законно.
 * Если нет — π надо калибровать на корпусе, а не брать из письма.
 *
 * Ничего не пишет в src/. Только читает PCM + эталон, считает и кладёт JSON.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { oddCombScore } from '../../../../../src/sandbox702/pitch/odd-comb'
import { hannCopy } from '../../../../../src/sandbox702/pitch/octave-evidence'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const OUT = path.resolve('.')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

type RefNote = { t0: number; t1: number; midi: number }

const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function quantile(xs: number[], p: number): number | null {
  if (xs.length === 0) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]
}

function stats(xs: number[]) {
  if (xs.length === 0) return { n: 0 }
  return {
    n: xs.length,
    min: +Math.min(...xs).toFixed(2),
    p01: +(quantile(xs, 0.01) ?? 0).toFixed(2),
    p10: +(quantile(xs, 0.1) ?? 0).toFixed(2),
    med: +(quantile(xs, 0.5) ?? 0).toFixed(2),
    p90: +(quantile(xs, 0.9) ?? 0).toFixed(2),
    p99: +(quantile(xs, 0.99) ?? 0).toFixed(2),
    max: +Math.max(...xs).toFixed(2),
  }
}

function runTrack(slug: string) {
  const ref: RefNote[] = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes
  const buf = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))

  const cls: Record<string, number[]> = { exact: [], below: [], above: [], other: [], noref: [] }
  const lower: Record<string, number[]> = { exact: [], below: [], above: [], other: [], noref: [] }
  const upper: Record<string, number[]> = { exact: [], below: [], above: [], other: [], noref: [] }
  const perFrame: Array<[number, number, number, number, number, string]> = []

  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const t = (off + N / 2) / SR
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both' })
    if (d.midi === null) continue
    const w = hannCopy(pcm.subarray(off, off + N))
    const g = hzOf(typeof d.midiF === 'number' ? d.midiF : d.midi)
    const o = oddCombScore(pcm.subarray(off, off + N), SR, g, w).score
    const oLo = oddCombScore(pcm.subarray(off, off + N), SR, g / 2, w).score
    const oHi = oddCombScore(pcm.subarray(off, off + N), SR, 2 * g, w).score

    const tt = t + SHIFT
    const r = ref.find((q) => tt >= q.t0 && tt <= q.t1)
    let k = 'noref'
    if (r) {
      const dd = (d.midi as number) - r.midi
      k = Math.abs(dd) <= 1 ? 'exact' : dd <= -11 ? 'below' : dd >= 11 ? 'above' : 'other'
    }
    cls[k].push(o)
    lower[k].push(oLo)
    upper[k].push(oHi)
    perFrame.push([+t.toFixed(3), d.midi as number, +o.toFixed(2), +oLo.toFixed(2), +oHi.toFixed(2), k])
  }

  return {
    slug,
    frames: perFrame.length,
    oddAtG: Object.fromEntries(Object.entries(cls).map(([k, v]) => [k, stats(v)])),
    oddAtGhalf: Object.fromEntries(Object.entries(lower).map(([k, v]) => [k, stats(v)])),
    oddAtGdouble: Object.fromEntries(Object.entries(upper).map(([k, v]) => [k, stats(v)])),
    shareAbovePi: Object.fromEntries(
      Object.entries(cls).map(([k, v]) => [
        k,
        v.length ? +(v.filter((x) => x >= 27.25).length / v.length).toFixed(3) : null,
      ]),
    ),
    // Для разбора спорных кадров: только те, где ниже/выше, с обоими признаками.
    suspects: perFrame.filter((f) => f[5] === 'below' || f[5] === 'above').slice(0, 200),
  }
}

const slugs = process.argv.slice(2)
const targets = slugs.length > 0 ? slugs : ['breaking-the-habit', 'crawling']
const out: Record<string, unknown> = {}
for (const s of targets) {
  out[s] = runTrack(s)
  const r = out[s] as ReturnType<typeof runTrack>
  console.log(
    s,
    'frames',
    r.frames,
    '| exact odd med',
    (r.oddAtG.exact as { med?: number }).med,
    '| below odd med',
    (r.oddAtG.below as { med?: number }).med,
    '| share>=pi exact',
    r.shareAbovePi.exact,
    'below',
    r.shareAbovePi.below,
  )
}
fs.writeFileSync(path.join(OUT, 'odd-coverage.json'), JSON.stringify(out, null, 1))
console.log('written odd-coverage.json')
