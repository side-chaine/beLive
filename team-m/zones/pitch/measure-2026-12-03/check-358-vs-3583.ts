import fs from 'node:fs'
import { hitTrack, type HitSample, type HitParams, type HitVerdict } from './gwenx'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const DIR = '/tmp/opencode/dump/jsonl'
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const load = (slug: string): HitSample[] => fs.readFileSync(`${DIR}/${slug}.jsonl`, 'utf8').split('\n').map((l) => {
  const r = JSON.parse(l)
  return {
    frame: { tContent: 0, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame,
    targetCents: r.refCents,
  }
})
const mk = (tin: number): HitParams => ({
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: tin, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
})

// 1) точные счётчики зон по BTH при 35.8 и 35.83
for (const tin of [35.8, 35.83]) {
  const S = load('breaking-the-habit')
  const v = hitTrack(S, mk(tin))
  const z = { in: 0, above: 0, below: 0, unclear: 0 }
  for (const x of v) z[x.zone] += 1
  const okBad = v.filter((x) => x.reason === 'ok' && x.zone === 'unclear').length
  console.log(`θ ${tin}: zones ${JSON.stringify(z)}, ok-но-unclear ${okBad}, judged ${v.filter((x) => x.reason === 'ok').length}`)
}
{
  const S = load('breaking-the-habit')
  const a = hitTrack(S, mk(35.8)), b = hitTrack(S, mk(35.83))
  let bad = 0
  for (let i = 0; i < S.length; i += 1) {
    const x = a[i]!, y = b[i]!
    if (x.zone !== y.zone || x.reason !== y.reason || x.statCents !== y.statCents || x.n !== y.n) bad += 1
  }
  // сколько |stat| попадает в (35.8, 35.83]
  let band = 0, minAbove = Infinity
  for (const x of a) {
    if (x.statCents === null) continue
    const s = Math.abs(x.statCents)
    if (s > 35.8 && s <= 35.83) band += 1
    if (s > 35.8) minAbove = Math.min(minAbove, s)
  }
  console.log(`35.8 vs 35.83 на BTH: расхождений ${bad} / ${S.length}; |stat| в (35.8, 35.83] — ${band}; ближайший |stat| выше 35.8: ${minAbove === Infinity ? 'нет' : minAbove.toFixed(6)}`)
}

// 2) сколько |stat| попадает в полосу на всём корпусе (35.8, 35.83]
{
  let band = 0, total = 0, minAbove = Infinity
  for (const slug of SL) {
    const S = load(slug)
    const v = hitTrack(S, mk(35.8))
    for (const x of v) {
      if (x.statCents === null) continue
      total += 1
      const s = Math.abs(x.statCents)
      if (s > 35.8 && s <= 35.83) band += 1
      if (s > 35.8) minAbove = Math.min(minAbove, s)
    }
  }
  console.log(`корпус: |stat| всего ${total}, в полосе (35.8, 35.83] — ${band}; минимум выше 35.8: ${minAbove.toFixed(6)}`)
}

// 3) зоны/переключения при 35.83 на всех стемах — не меняется ли гейт
{
  const rows: string[] = []
  for (const slug of SL) {
    const S = load(slug)
    const a = hitTrack(S, mk(35.8)), b = hitTrack(S, mk(35.83))
    let bad = 0
    for (let i = 0; i < S.length; i += 1) {
      const x = a[i]!, y = b[i]!
      if (x.zone !== y.zone || x.reason !== y.reason || x.statCents !== y.statCents || x.n !== y.n) bad += 1
    }
    rows.push(`${slug}:${bad}`)
  }
  console.log('35.8 vs 35.83 по стемам (расхождений):', rows.join(' '))
}

// 4) in-share и гейт при 34.6 и 35.8 — что сдвинулось
{
  for (const tin of [34.6, 35.8]) {
    const out: string[] = []
    for (const slug of SL) {
      const S = load(slug)
      const v = hitTrack(S, mk(tin))
      const ok = v.filter((x) => x.reason === 'ok')
      const inn = ok.filter((x) => x.zone === 'in').length
      out.push(`${(inn / ok.length * 100).toFixed(1)}`)
    }
    console.log(`in-share @ ${tin}: ${out.join(' / ')}`)
  }
}
