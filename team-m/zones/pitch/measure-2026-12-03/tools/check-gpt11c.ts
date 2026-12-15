// Уточнения к ревью GPT-11:
//  A) octave-бакет: какие |dev| на самом деле — октава (600..1800) или двойная октава (>=1800)?
//  B) glide: 2848 кадров = сколько РАЗНЫХ эпизодов (склейка соседних попаданий)?
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8,
  zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
}
const read = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const mk = (r: any): HitSample => ({
  frame: {
    tContent: r.t, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false,
    conf: r.conf ?? (r.depth !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0),
    depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  } as Frame,
  targetCents: r.refCents,
})

console.log('slug,oct,600-1800(одна октава),>=1800(двойная),abs600-650,up(d<0),down(d>0)')
let tOct = 0, tOne = 0, tTwo = 0, tUp = 0, tDown = 0
let tGlideFrames = 0, tEpisodes = 0
const epiRows: string[] = []
for (const slug of SL) {
  const rows = read(path.join(ON, slug + '.jsonl'))
  const S = rows.map(mk)
  const v = hitTrack(S, P)
  let oct = 0, one = 0, two = 0, edge = 0, up = 0, down = 0
  for (let i = 0; i < v.length; i += 1) {
    if (v[i]!.reason !== 'octave') continue
    const f = S[i]!.frame.f0Cents, t = S[i]!.targetCents
    if (f === null || t === null) continue
    const d = f - t
    oct += 1
    const a = Math.abs(d)
    if (a >= 1800) two += 1
    else if (a > 650) one += 1
    else edge += 1
    if (d < 0) up += 1; else down += 1
  }
  // glide-эпизоды: соседние кадры (разрыв <= 2) считаем одним эпизодом
  let frames = 0, epi = 0, prev = -99
  for (let i = 6; i < v.length; i += 1) {
    const a = v[i]!, b = v[i - 6]!
    if (a.reason !== 'ok' || b.reason !== 'ok' || a.statCents === null || b.statCents === null) continue
    if (S[i]!.targetCents !== S[i - 6]!.targetCents) continue
    if (Math.abs(a.statCents - b.statCents) <= 50) continue
    frames += 1
    if (i - prev > 3) epi += 1
    prev = i
  }
  tOct += oct; tOne += one; tTwo += two; tUp += up; tDown += down
  tGlideFrames += frames; tEpisodes += epi
  console.log([slug, oct, one, two, edge, up, down].join(','))
  epiRows.push(`${slug}: glide ${frames} кадров = ${epi} эпизодов (${(frames / Math.max(1, epi)).toFixed(1)} кадра/эпизод)`)
}
console.log(`КОРПУС oct ${tOct} · одна октава ${tOne} (${((tOne / tOct) * 100).toFixed(1)} %) · двойная ${tTwo} (${((tTwo / tOct) * 100).toFixed(1)} %) · ниже цели ${tUp} / выше ${tDown}`)
console.log(epiRows.join('\n'))
console.log(`КОРПУС glide: ${tGlideFrames} кадров = ${tEpisodes} эпизодов · ${(tGlideFrames / tEpisodes).toFixed(2)} кадра на эпизод`)
