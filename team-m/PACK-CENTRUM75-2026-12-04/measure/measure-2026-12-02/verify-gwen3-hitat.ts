import fs from 'node:fs'
import { hitAt, hitTrack, lastReset, type HitSample, type HitParams, type HitVerdict } from './gwenx'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const rows = fs.readFileSync('/tmp/opencode/dump/jsonl/breaking-the-habit.jsonl', 'utf8').split('\n').map((l) => JSON.parse(l))
const S: HitSample[] = rows.map((r: any) => ({
  frame: {
    tContent: 0, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false,
    conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  } as Frame,
  targetCents: r.refCents,
}))

const mk = (tin: number): HitParams => ({
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: tin, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
})

console.log('=== 1. invariant hitAt vs hitTrack, 4 fields ===')
for (const tin of [27.3, 34.6, 41.2]) {
  const p = mk(tin)
  const v = hitTrack(S, p)
  let bad = 0
  const ex: any[] = []
  for (let i = 0; i < S.length; i += 1) {
    const a = hitAt(S, i, p)
    const b = v[i] as HitVerdict
    if (a.zone !== b.zone || a.reason !== b.reason || a.statCents !== b.statCents || a.n !== b.n) {
      bad += 1
      if (ex.length < 3) ex.push([i, `${a.zone}/${a.reason} ${a.statCents}/${a.n}`, `${b.zone}/${b.reason} ${b.statCents}/${b.n}`])
    }
  }
  console.log(`θ ${tin}: ${bad} / ${S.length}`, ex.length ? JSON.stringify(ex) : '')
}

console.log('\n=== 2. her bounds claim: from <= i, from <= i-w+1 (i>=6) ===')
{
  const p = mk(27.3)
  let bad1 = 0, bad2 = 0, minSlack = Infinity
  for (let i = 0; i < S.length; i += 1) {
    const j0 = Math.max(0, i - p.windowFrames + 1)
    const r = lastReset(S, j0, p)
    const from = Math.max(0, r - (p.windowFrames - 1))
    if (!(from <= i)) bad1 += 1
    if (i >= 6) {
      const slack = i - p.windowFrames + 1 - from
      minSlack = Math.min(minSlack, slack)
      if (!(from <= i - p.windowFrames + 1)) bad2 += 1
    }
  }
  console.log(`from > i: ${bad1}; from > i-w+1 (i>=6): ${bad2}; min slack ${minSlack}`)
}

console.log('\n=== 3. reason counts, θ 27.3/50 ===')
{
  const p = mk(27.3)
  const v = hitTrack(S, p)
  const rc = new Map<string, number>()
  for (const x of v) rc.set(x.reason, (rc.get(x.reason) ?? 0) + 1)
  console.log(Object.fromEntries([...rc.entries()].sort((a, b) => b[1] - a[1])))
  const zc = new Map<string, number>()
  for (const x of v) zc.set(x.zone, (zc.get(x.zone) ?? 0) + 1)
  console.log('zones', Object.fromEntries(zc))
  const defined = v.filter((x) => x.zone !== 'unclear').length
  const dur = defined * 1024 / 48000
  let sw = 0
  let prev: string | null = null
  for (const x of v) {
    if (x.zone === 'unclear') continue
    if (prev !== null && prev !== x.zone) sw += 1
    prev = x.zone
  }
  const inZone = v.filter((x) => x.zone === 'in').length
  console.log(`defined ${defined}, dur ${dur.toFixed(6)} s, in ${inZone} (${(inZone / defined * 100).toFixed(4)}%), switches(among defined) ${sw}, ${(sw / dur).toFixed(6)}/s`)
  // allSwitches: любые смены зоны между соседними кадрами (вкл. unclear)
  let all = 0
  for (let i = 1; i < v.length; i += 1) if (v[i]!.zone !== v[i - 1]!.zone) all += 1
  console.log(`allSwitches(any zone change incl unclear) ${all} / ${(S.length * 1024 / 48000).toFixed(6)} s`)
  // смены эталона
  let tch = 0
  for (let i = 1; i < S.length; i += 1) if (S[i]!.targetCents !== S[i - 1]!.targetCents) tch += 1
  console.log(`смены targetCents ${tch}, потолок ${(2 * tch / dur).toFixed(6)}`)
}

console.log('\n=== 4. parity her hitTrack vs mine (port в /tmp/opencode/dump/hit) ===')
{
  const mine = await import('/tmp/opencode/dump/hit')
  for (const tin of [27.3]) {
    const p = { ...mk(tin), depthInclusive: true }
    const a = hitTrack(S, p as any)
    const b = mine.hitTrack(S, p)
    let bad = 0
    const ex: any[] = []
    for (let i = 0; i < S.length; i += 1) {
      const x = a[i]!, y = b[i]!
      if (x.zone !== y.zone || x.reason !== y.reason || x.statCents !== y.statCents || x.n !== y.n) {
        bad += 1
        if (ex.length < 5) ex.push([i, `${x.zone}/${x.reason} ${x.statCents}/${x.n}`, `${y.zone}/${y.reason} ${y.statCents}/${y.n}`])
      }
    }
    console.log(`θ ${tin}: расхождений ${bad} / ${S.length}`, JSON.stringify(ex))
  }
}
