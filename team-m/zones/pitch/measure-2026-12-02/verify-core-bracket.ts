// Пул 9 стемов по каноническому ядру + чувствительность к конвенции границы (dmin 3/4/5).
import fs from 'node:fs'
import { hitTrack, statAt, type HitSample, type HitParams } from './gwenx'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const DIR = '/tmp/opencode/dump/jsonl'
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const P: HitParams = { hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 27.3, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600 }

const load = (slug: string): HitSample[] => fs.readFileSync(`${DIR}/${slug}.jsonl`, 'utf8').split('\n').map((l) => {
  const r = JSON.parse(l)
  return {
    frame: { tContent: 0, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame,
    targetCents: r.refCents,
  }
})
const absent = (s: HitSample) => s.frame.f0Cents === null || s.targetCents === null
const unusable = (s: HitSample) => {
  const f = s.frame
  if (f.f0Cents === null || s.targetCents === null) return true
  if (f.source !== 'ref' || f.unconfirmed || f.vetoReason !== null || f.creak) return true
  if (!(f.conf >= P.confFloor)) return true
  if (f.depth !== null && f.depth >= P.depthMax) return true
  return false
}
const isOct = (s: HitSample) => Math.abs((s.frame.f0Cents as number) - (s.targetCents as number)) >= P.octaveCents
const p90 = (xs: number[]) => { const s = xs.slice().sort((a, b) => a - b); return xs.length ? s[Math.min(s.length - 1, Math.floor(0.9 * (s.length - 1)))] as number : NaN }

const res: Record<number, { per: Array<[string, number, number]>; pool: number[] }> = {}
for (const dmin of [3, 4, 5]) res[dmin] = { per: [], pool: [] }

for (const slug of SL) {
  const S = load(slug)
  const bset = new Set<number>()
  for (let k = 1; k < S.length; k += 1) {
    const a = S[k - 1]!, b = S[k]!
    if (absent(a) !== absent(b) || (!absent(a) && !absent(b) && a.targetCents !== b.targetCents)) { bset.add(k - 1); bset.add(k) }
  }
  const dist = (i: number): number => {
    let d = 0
    for (let j = i - 1; j >= 0; j -= 1) { if (bset.has(j)) break; d += 1 }
    let e = 0
    for (let j = i + 1; j < S.length; j += 1) { if (bset.has(j)) break; e += 1 }
    return Math.min(d, e)
  }
  const core = (i: number): boolean => !absent(S[i]!) && !unusable(S[i]!) && !isOct(S[i]!)
  for (const dmin of [3, 4, 5]) {
    const steps: number[] = []
    for (let i = 1; i < S.length; i += 1) {
      if (!core(i) || !core(i - 1)) continue
      if (dist(i) < dmin || dist(i - 1) < dmin) continue
      if (S[i]!.targetCents !== S[i - 1]!.targetCents) continue
      const a = statAt(S, i, P), b = statAt(S, i - 1, P)
      if (a === null || b === null) continue
      steps.push(Math.abs(a.med - b.med))
    }
    res[dmin]!.per.push([slug, steps.length, p90(steps)])
    res[dmin]!.pool.push(...steps)
  }
}

for (const dmin of [3, 4, 5]) {
  const r = res[dmin]!
  const g = p90(r.pool)
  console.log(`dmin=${dmin}: пул пар ${r.pool.length}, p90 ${g.toFixed(2)}, θ_in ${(50 - g).toFixed(1)}`)
  console.log('  ' + r.per.map(([s, n, x]) => `${s.slice(0, 12)} ${n}/${x.toFixed(2)}`).join(' · '))
}
