// 1) Проверка ровно той формулы hitAt, что стоит в §6 у Гвен (с её lastReset, возвращающим j+1).
// 2) Корпусный зазор по каноническому ядру (границы k-1,k; ok(); dist>=4; θ-независимо).
import fs from 'node:fs'
import { hitTrack, type HitSample, type HitParams, type HitVerdict } from '/tmp/opencode/dump/hit'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const DIR = '/tmp/opencode/dump/jsonl'
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']

function load(slug: string): HitSample[] {
  return fs.readFileSync(`${DIR}/${slug}.jsonl`, 'utf8').split('\n').map((l) => {
    const r = JSON.parse(l)
    return {
      frame: { tContent: 0, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame,
      targetCents: r.refCents,
    }
  })
}

const absent = (s: HitSample) => s.frame.f0Cents === null || s.targetCents === null

function mkPep(tin: number): HitParams {
  return { hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: tin, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600, depthInclusive: true }
}

function unusableOf(s: HitSample, p: HitParams): boolean {
  const f = s.frame
  if (f.f0Cents === null || s.targetCents === null) return true
  if (f.source !== 'ref' || f.unconfirmed || f.vetoReason !== null || f.creak) return true
  if (!(f.conf >= p.confFloor)) return true
  if (f.depth !== null && f.depth >= p.depthMax) return true
  return false
}

function windowOf(S: readonly HitSample[], i: number, p: HitParams): { med: number; n: number } | null {
  const t = S[i]!.targetCents
  const vals: number[] = []
  for (let j = Math.max(0, i - p.windowFrames + 1); j <= i; j += 1) {
    const q = S[j]!
    if (absent(q) || q.targetCents !== t || unusableOf(q, p)) continue
    vals.push((q.frame.f0Cents as number) - (q.targetCents as number))
  }
  if (!vals.length) return null
  vals.sort((a, b) => a - b)
  return { med: vals[vals.length >> 1] as number, n: vals.length }
}

// её lastReset из круга 2 — возвращает j+1 для отказанного кадра
function lastResetHer(S: readonly HitSample[], i: number, p: HitParams): number {
  for (let j = i; j >= 0; j -= 1) {
    const s = S[j]!
    if (absent(s)) {
      let g = 0
      for (let k = j; k >= 0 && absent(S[k]!); k -= 1) g += 1
      if (g === p.maxGapFrames + 1) return j + 1
      continue
    }
    if (unusableOf(s, p)) return j + 1
    if (Math.abs((s.frame.f0Cents as number) - (s.targetCents as number)) >= p.octaveCents) return j + 1
    const w = windowOf(S, j, p)
    if (w === null || Math.abs(w.med) >= p.octaveCents) return j + 1
  }
  return 0
}

// ровно §6: from = max(0, lastReset − back + 1), tail[i − from]
function hitAtV6(S: readonly HitSample[], i: number, p: HitParams): HitVerdict {
  const back = Math.max(p.windowFrames, p.maxGapFrames + 1)
  const from = Math.max(0, lastResetHer(S, i, p) - back + 1)
  const tail = hitTrack(S.slice(from, i + 1), p)
  return (tail[i - from] as HitVerdict) ?? { zone: 'unclear', reason: 'no-window', devCents: null, statCents: null, n: 0 }
}

const S = load('breaking-the-habit')
for (const tin of [41.2, 34.6, 27.3]) {
  const p = mkPep(tin)
  const v = hitTrack(S, p)
  let bad = 0, undef = 0
  const ex: any[] = []
  for (let i = 0; i < S.length; i += 1) {
    const a = hitAtV6(S, i, p)
    if (!a) { undef += 1; continue }
    const b = v[i]!
    if (a.zone !== b.zone || a.reason !== b.reason || a.statCents !== b.statCents || a.n !== b.n) {
      bad += 1
      if (ex.length < 4) ex.push([i, `${a.zone}/${a.reason} ${a.statCents}/${a.n}`, `${b.zone}/${b.reason} ${b.statCents}/${b.n}`])
    }
  }
  console.log(`§6-формула при θ ${tin}: расхождений ${bad}, undefined ${undef} из ${S.length}`)
  if (ex.length) console.log('  примеры:', JSON.stringify(ex))
}

// ---------- корпус по каноническому ядру ----------
const p90 = (xs: number[]) => {
  if (!xs.length) return NaN
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(0.9 * (s.length - 1)))] as number
}
const per: Array<{ slug: string; n: number; p90: number }> = []
const pooled: number[] = []
for (const slug of SL) {
  const Sm = load(slug)
  const p = mkPep(27.3)
  const v = hitTrack(Sm, p)
  const subset: Array<{ i: number; stat: number }> = []
  const bound = new Set<number>()
  for (let k = 1; k < Sm.length; k += 1) {
    const a = Sm[k - 1]!, b = Sm[k]!
    if (absent(a) !== absent(b) || (!absent(a) && !absent(b) && a.targetCents !== b.targetCents)) { bound.add(k - 1); bound.add(k) }
  }
  const distTo = (i: number): number => {
    let d = 0
    for (let j = i - 1; j >= 0; j -= 1) { if (bound.has(j)) break; d += 1 }
    let e = 0
    for (let j = i + 1; j < Sm.length; j += 1) { if (bound.has(j)) break; e += 1 }
    return Math.min(d, e)
  }
  for (let i = 0; i < Sm.length; i += 1) {
    const s = Sm[i]!
    if (absent(s) || unusableOf(s, p)) continue
    if (Math.abs((s.frame.f0Cents as number) - (s.targetCents as number)) >= p.octaveCents) continue
    if (distTo(i) < 4) continue
    const st = v[i]!.statCents
    if (st === null) continue
    subset.push({ i, stat: st })
  }
  const steps: number[] = []
  for (let k = 1; k < subset.length; k += 1) {
    const a = subset[k - 1]!, b = subset[k]!
    if (b.i !== a.i + 1) continue
    if (Sm[a.i]!.targetCents !== Sm[b.i]!.targetCents) continue
    steps.push(Math.abs(b.stat - a.stat))
  }
  pooled.push(...steps)
  per.push({ slug, n: steps.length, p90: p90(steps) })
  console.log(`${slug}: пар ${steps.length}, p90 ${p90(steps).toFixed(2)}, θ_in ${(50 - p90(steps)).toFixed(1)}`)
}
console.log(`\nПУЛ: пар ${pooled.length}, p90 ${p90(pooled).toFixed(2)}, θ_in ${(50 - p90(pooled)).toFixed(1)}`)
console.log('по стемам:', per.map((x) => `${x.p90.toFixed(2)}`).join(' / '), '| спред', (Math.max(...per.map((x) => x.p90)) / Math.min(...per.map((x) => x.p90))).toFixed(2) + '×')
