// Матрица переходов off → on по кадрам: какие причины стали какими.
// Особый вопрос: сколько кадров, судимых в off (`ok`), стали октавным ОТКАЗОМ в on — то есть
// создал ли слой новые отказы (ошибочные подъёмы).
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const SL = ['breaking-the-habit','crawling','from-the-inside','in-the-end','one-step-closer','papercut','points-of-authority','unforgiven-ii','with-you']
const P: HitParams = { hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600 }
const read = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const mk = (r: any): HitSample => ({ frame: { tContent: r.t, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf ?? (r.depth !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0), depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame, targetCents: r.refCents })

const trans = new Map<string, number>()
let okToOct = 0, okToOctUp = 0, okToOther = 0
let d100 = 0, d300 = 0, inZone = 0
const per: string[] = []
for (const slug of SL) {
  const o = read(path.join(OFF, slug + '.jsonl')).map(mk)
  const n = read(path.join(ON, slug + '.jsonl')).map(mk)
  const vo = hitTrack(o, P), vn = hitTrack(n, P)
  let a = 0, b = 0
  for (let i = 0; i < Math.min(vo.length, vn.length); i += 1) {
    const k = vo[i]!.reason + '→' + vn[i]!.reason
    trans.set(k, (trans.get(k) ?? 0) + 1)
    if (vo[i]!.reason === 'ok' && vn[i]!.reason === 'octave') {
      a += 1
      const f = n[i]!.frame.f0Cents, t = n[i]!.targetCents
      if (f !== null && t !== null && Math.abs((f - t) - 1200) < 600) b += 1
      // насколько кадр был «хорош» ДО слоя
      const fo = o[i]!.frame.f0Cents, to = o[i]!.targetCents
      const so = vo[i]!.statCents
      if (so !== null) { if (Math.abs(so) <= 35.8) inZone += 1 }
      if (fo !== null && to !== null) {
        const dio = Math.abs(fo - to)
        if (dio < 100) d100 += 1
        if (dio < 300) d300 += 1
      }
    }
    if (vo[i]!.reason === 'ok' && vn[i]!.reason !== 'ok') okToOther += 1
  }
  okToOct += a; okToOctUp += b
  per.push([slug, a, b].join(','))
}
const rows = [...trans.entries()].sort((x, y) => y[1] - x[1])
console.log('переход,кадров')
for (const [k, v] of rows) if (v > 0) console.log(`${k},${v}`)
console.log('')
console.log('slug,ok->octave,из них октава ВВЕРХ')
console.log(per.join('\n'))
console.log(`ИТОГО ok→octave ${okToOct} · из них вверх ${okToOctUp} · всего ok→любой отказ ${okToOther}`)
console.log(`из 887: в зоне до слоя (|stat| <= 35.8) ${inZone} · |raw dev| < 100 ${d100} · < 300 ${d300}`)
