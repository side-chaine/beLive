// Проверка формул Гвен3 (R3, пять параметров) на BTH, контроль layerOff, канон 35.8/50.
import fs from 'node:fs'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const rows: any[] = fs.readFileSync('/tmp/opencode/dump/jsonl/breaking-the-habit.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const HOP_SEC = 1024 / 48000
const P: HitParams = { hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600 }

const S: HitSample[] = rows.map((r) => {
  const c = r.cents
  return {
    frame: { tContent: 0, f0Cents: c, source: c === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame,
    targetCents: r.refCents,
  }
})
const V = hitTrack(S, P)
const q = (xs: number[], p: number) => { const s = xs.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]! }

let judged = 0, inn = 0, oct = 0
const above: number[] = [], below: number[] = []
for (const v of V) {
  if (v.reason === 'octave') oct += 1
  if (v.reason !== 'ok') continue
  judged += 1
  if (v.zone === 'in') inn += 1
  if (v.zone === 'above' && v.statCents !== null) above.push(Math.abs(v.statCents))
  if (v.zone === 'below' && v.statCents !== null) below.push(Math.abs(v.statCents))
}
console.log('P3 inSec', (inn * HOP_SEC).toFixed(6), 'judgedSec', (judged * HOP_SEC).toFixed(6), 'share', (inn / judged).toFixed(6))
console.log('P2 above n', above.length, 'p50', q(above, 0.5).toFixed(2), 'p90', q(above, 0.9).toFixed(2))
console.log('P2 below n', below.length, 'p50', q(below, 0.5).toFixed(2), 'p90', q(below, 0.9).toFixed(2))

// P4
let glide = 0
for (let i = 6; i < V.length; i += 1) {
  const a = V[i]!, b = V[i - 6]!
  if (a.reason !== 'ok' || b.reason !== 'ok' || a.statCents === null || b.statCents === null) continue
  if (S[i]!.targetCents !== S[i - 6]!.targetCents) continue
  if (Math.abs(a.statCents - b.statCents) > 50) glide += 1
}
let deficit = 0, boundaries = 0, late = 0, sums = 0
let i = 0
while (i < S.length) {
  const s = S[i]!
  if (s.frame.f0Cents === null || s.targetCents === null) { i += 1; continue }
  let j = i
  while (j + 1 < S.length) {
    const nx = S[j + 1]!
    if (nx.frame.f0Cents === null || nx.targetCents === null || nx.targetCents !== s.targetCents) break
    j += 1
  }
  const span = j - i + 1
  let best = 0, cur = 0, firstOk = -1
  for (let k = i; k <= j; k += 1) {
    if (V[k]!.reason === 'ok') { cur += 1; if (cur > best) best = cur; if (firstOk < 0) firstOk = k } else cur = 0
  }
  if (firstOk >= 0) {
    boundaries += 1
    const d = span - best
    if (d > 7) deficit += d
    if (firstOk - i > 2) late += 1
  }
  i = j + 1
}
console.log('P4 octave', oct, '=', (oct * HOP_SEC).toFixed(6), 's / addressed', (oct / 5110).toFixed(6))
console.log('P4 glide', glide, '=', (glide * HOP_SEC).toFixed(6), 's / judged', (glide / judged).toFixed(6))
console.log('P4 underHold', deficit, '=', (deficit * HOP_SEC).toFixed(6), 's / judged', (deficit / judged).toFixed(6))
console.log('P4 rhythm', late, '/', boundaries, '=', (late / boundaries).toFixed(6))

// P5
const acc: Record<string, number[]> = { '10-14': [], '15-19': [], '20-29': [], '30+': [] }
i = 0
while (i < V.length) {
  const v = V[i]!
  if (v.reason !== 'ok' || v.statCents === null) { i += 1; continue }
  const t = S[i]!.targetCents
  let j = i
  while (j + 1 < V.length) {
    const nv = V[j + 1]!, ns = S[j + 1]!
    if (nv.reason !== 'ok' || nv.statCents === null || ns.targetCents !== t) break
    j += 1
  }
  const n = j - i + 1
  if (n >= 10) {
    const xs: number[] = []
    for (let k = i; k <= j; k += 1) xs.push(V[k]!.statCents as number)
    const st = n < 15 ? '10-14' : n < 20 ? '15-19' : n < 30 ? '20-29' : '30+'
    acc[st]!.push(q(xs, 0.9) - q(xs, 0.1))
  }
  i = j + 1
}
for (const k of ['10-14', '15-19', '20-29', '30+']) {
  const a = acc[k]!
  console.log(`P5 ${k}: прогонов ${a.length}, p50 ${a.length >= 30 ? q(a, 0.5).toFixed(2) : 'null'}`)
}
