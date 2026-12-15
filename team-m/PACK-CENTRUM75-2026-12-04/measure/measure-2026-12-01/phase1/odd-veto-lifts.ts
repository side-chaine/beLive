/**
 * 702 · 01.12 · READ-ONLY. Решающий замер по U1 Гвен.
 *
 * Вопрос: среди кадров, которые субслой СЕЙЧАС поднимает (rBar < θ, цель в диапазоне),
 * сколько верных и сколько призрачных? И блокирует ли odd-вето именно верные?
 *
 * Если вето снимает больше верных подъёмов, чем призрачных — оно убыточно и в прод
 * не идёт, независимо от того, как красиво выглядит на синтетике.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { liftAllowed } from '../../../../../src/sandbox702/pitch/odd-comb'
import { hannCopy } from '../../../../../src/sandbox702/pitch/octave-evidence'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function analyze(slug: string) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const buf = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))

  const raw: Array<{ timeSec: number; midi: number; midiF: number; depth: number; amb: number }> = []
  const offs: number[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both' })
    if (d.midi === null) continue
    raw.push({
      timeSec: (off + N / 2) / SR,
      midi: d.midi,
      midiF: typeof d.midiF === 'number' ? d.midiF : d.midi,
      depth: d.depth,
      amb: d.amb,
    })
    offs.push(off)
  }

  const lifted = applySubharmonicLift(raw, pcm, SR, N)

  // Кадр считается поднятым, если midi вырос на 12 относительно сырого.
  const out: Record<string, { n: number; blocked: number; allowed: number }> = {
    exact: { n: 0, blocked: 0, allowed: 0 },
    below: { n: 0, blocked: 0, allowed: 0 },
    above: { n: 0, blocked: 0, allowed: 0 },
    other: { n: 0, blocked: 0, allowed: 0 },
    noref: { n: 0, blocked: 0, allowed: 0 },
  }
  let liftedTotal = 0
  let blockedCorrect = 0
  let blockedWrong = 0
  let allowedCorrect = 0
  let allowedWrong = 0

  for (let i = 0; i < raw.length; i++) {
    const before = raw[i]
    const after = lifted.rows[i]
    if (after.midi !== before.midi + 12) continue
    liftedTotal++
    const tt = before.timeSec + SHIFT
    const r = ref.find((q) => tt >= q.t0 && tt <= q.t1)
    let cls = 'noref'
    if (r) {
      const dd = before.midi - r.midi
      cls = Math.abs(dd) <= 1 ? 'exact' : dd <= -11 ? 'below' : dd >= 11 ? 'above' : 'other'
    }
    const fr = pcm.subarray(offs[i], offs[i] + N)
    const w = hannCopy(fr)
    const g = hzOf(before.midiF)
    const v = liftAllowed(fr, SR, g, 27.25, w)
    out[cls].n++
    if (v.allow) {
      out[cls].allowed++
      if (cls === 'exact' || cls === 'above') allowedWrong++
      else if (cls === 'below') allowedCorrect++
    } else {
      out[cls].blocked++
      if (cls === 'exact' || cls === 'above') blockedCorrect++
      else if (cls === 'below') blockedWrong++
    }
  }

  return {
    slug,
    voicedFrames: raw.length,
    liftedTotal,
    liftedReported: lifted.lifted,
    byClass: out,
    vetoEffect: {
      // сколько верных подъёмов вето снимает (польза) и сколько нужных — тоже (убыток)
      blockedCorrect,
      blockedWrong,
      allowedCorrect,
      allowedWrong,
    },
    reasons: lifted.reasons,
  }
}

const targets = process.argv.slice(2)
const slugs = targets.length ? targets : ['breaking-the-habit', 'crawling', 'papercut', 'with-you']
const res: Record<string, unknown> = {}
for (const s of slugs) {
  const r = analyze(s)
  res[s] = r
  console.log(
    '===',
    s,
    'voiced',
    r.voicedFrames,
    'lifted',
    r.liftedTotal,
    '| veto blocks correct lifts',
    r.vetoEffect.blockedCorrect,
    '| veto blocks needed lifts',
    r.vetoEffect.blockedWrong,
  )
  for (const [k, v] of Object.entries(r.byClass)) {
    if (v.n > 0) console.log('   ', k.padEnd(6), 'lifted', String(v.n).padStart(5), 'veto-blocked', String(v.blocked).padStart(5), 'allowed', String(v.allowed).padStart(5))
  }
}
fs.writeFileSync(path.join(path.resolve('.'), 'odd-veto-lifts.json'), JSON.stringify(res, null, 1))
console.log('written odd-veto-lifts.json')
