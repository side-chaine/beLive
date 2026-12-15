// Аудит трёх стрессов Гвен на НАШИХ данных (а не на её BTH-реконструкции).
//  M1: исполняется ли правило conf (dump `conf` vs clamp(1-depth,0.05,1)) и кто на границе 0.12
//  M2: меняет ли слой depth (max|Δ|, пересечения 0.5), есть ли кадры depth > 0.88
//  M3: совпадают ли сетки off/on (индексное спаривание законно?)
//  M4: 887 ok→octave — собственный dev или оконный путь
//  M5: flapTau (по minNoteMs) и структурный потолок 2·targetChangeRate
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const REFS = path.join(ROOT, 'team-m/PITCH-BENCH/refs')
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const HOP = 1024 / 48000
const MIN_NOTE_SEC = (1024 / 44100) * 6
const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8,
  zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
}
const read = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const clamp = (d: number | null): number => (d === null ? 0 : Math.max(0.05, Math.min(1, 1 - d)))
const mk = (r: any, useDumpConf = true): HitSample => ({
  frame: {
    tContent: r.t, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false,
    conf: useDumpConf && typeof r.conf === 'number' ? r.conf : clamp(r.depth),
    depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  } as Frame,
  targetCents: r.refCents,
})

// ---------- M1 + M2 + M3 ----------
let confMismatch = 0, confEdge = 0, depthOver88 = 0, depthMax = 0
let pairCount = 0, depthDeltaMax = 0, depthDeltaMoved = 0, cross05 = 0
let lenMismatch = 0, tMismatch = 0
const perStem: string[] = []
for (const slug of SL) {
  const o = read(path.join(OFF, slug + '.jsonl'))
  const n = read(path.join(ON, slug + '.jsonl'))
  if (o.length !== n.length) lenMismatch += 1
  let tMis = 0
  for (let i = 0; i < Math.min(o.length, n.length); i += 1) if (o[i]!.t !== n[i]!.t) tMis += 1
  if (tMis > 0) { tMismatch += 1 }
  let cm = 0, ce = 0, d88 = 0, dmax = 0
  for (const r of o) {
    if (typeof r.conf === 'number') { if (Math.abs(r.conf - +clamp(r.depth).toFixed(3)) > 1e-9) cm += 1; if (Math.abs(r.conf - 0.12) <= 0.0005) ce += 1 }
    if (r.depth !== null) { dmax = Math.max(dmax, r.depth); if (r.depth > 0.88) d88 += 1 }
  }
  let dd = 0, moved = 0, crossed = 0
  for (let i = 0; i < Math.min(o.length, n.length); i += 1) {
    const a = o[i]!.depth, b = n[i]!.depth
    if (a === null || b === null) continue
    pairCount += 1
    const d = Math.abs(b - a)
    if (d > 0) { moved += 1; dd = Math.max(dd, d) }
    if ((a < 0.5 && b >= 0.5) || (a >= 0.5 && b < 0.5)) crossed += 1
  }
  confMismatch += cm; confEdge += ce; depthOver88 += d88; depthMax = Math.max(depthMax, dmax)
  depthDeltaMax = Math.max(depthDeltaMax, dd); depthDeltaMoved += moved; cross05 += crossed
  perStem.push([slug, cm, ce, dmax.toFixed(3), d88, dd.toFixed(4), moved, crossed, tMis].join(','))
}
console.log('=== M1/M2/M3 (off-дампы и пара off/on) ===')
console.log('slug,conf!=clamp(3dp),confNa0.12,maxDepth_off,depth>0.88,max|Δdepth|,кадров с Δdepth,пересечений 0.5,t расхождений')
console.log(perStem.join('\n'))
console.log(`ИТОГО confMismatch ${confMismatch} · confEdge ${confEdge} · depth>0.88 ${depthOver88} · maxDepth ${depthMax.toFixed(3)} · max|Δdepth| ${depthDeltaMax.toFixed(4)} · Δdepth>0 ${depthDeltaMoved}/${pairCount} · пересечений 0.5 ${cross05} · несовпадений длин ${lenMismatch} · несовпадений t ${tMismatch}`)

// ---------- M4: 887 ok→octave — свой dev или окно ----------
let okOct = 0, ownDev = 0, windowPath = 0, upOwn = 0
let sumAbsDev = 0
const devBuckets: Record<string, number> = { '<600': 0, '600-1200': 0, '1200-1800': 0, '>=1800': 0 }
for (const slug of SL) {
  const o = read(path.join(OFF, slug + '.jsonl'))
  const n = read(path.join(ON, slug + '.jsonl'))
  const vo = hitTrack(o.map((r) => mk(r)), P)
  const vn = hitTrack(n.map((r) => mk(r)), P)
  for (let i = 0; i < Math.min(vo.length, vn.length); i += 1) {
    if (vo[i]!.reason !== 'ok' || vn[i]!.reason !== 'octave') continue
    okOct += 1
    const f = n[i]!.cents, t = n[i]!.refCents
    if (f === null || t === null) continue
    const a = Math.abs(f - t)
    sumAbsDev += a
    if (a < 600) { windowPath += 1; devBuckets['<600'] = (devBuckets['<600'] ?? 0) + 1 }
    else {
      ownDev += 1
      if (a < 1200) devBuckets['600-1200'] = (devBuckets['600-1200'] ?? 0) + 1
      else if (a < 1800) { devBuckets['1200-1800'] = (devBuckets['1200-1800'] ?? 0) + 1; if (f - t > 0) upOwn += 1 }
      else devBuckets['>=1800'] = (devBuckets['>=1800'] ?? 0) + 1
    }
  }
}
console.log('')
console.log('=== M4: природа 887 ok→octave ===')
console.log(`всего ${okOct} · свой |dev| >= 600 (путь кадра): ${ownDev} · оконный путь (|dev| < 600): ${windowPath} · из них октава вверх: ${upOwn}`)
console.log('бакеты on |dev|:', JSON.stringify(devBuckets), '· средний |dev|', (sumAbsDev / Math.max(1, okOct)).toFixed(1))

// ---------- M5: flapTau и структурный потолок ----------
console.log('')
console.log('=== M5: flapTau (minNoteMs) и потолок 2·targetChangeRate ===')
console.log('layer,slug,judgedSec,switches,flapTau,flapTauRate,flap4Rate,targetChanges,ceiling,запас')
let tTau = 0, tSec = 0
for (const layer of ['off', 'on'] as const) {
  const dir = layer === 'off' ? OFF : ON
  for (const slug of SL) {
    const rows = read(path.join(dir, slug + '.jsonl'))
    const S = rows.map((r) => mk(r))
    const v = hitTrack(S, P)
    const idx: number[] = []
    for (let i = 0; i < v.length; i += 1) if (v[i]!.reason === 'ok') idx.push(i)
    const judgedSec = idx.length * HOP
    let sw = 0, tau = 0, f4 = 0, tch = 0
    let prevT: number | null | undefined
    for (let i = 0; i < v.length; i += 1) {
      if (v[i]!.reason !== 'ok') continue
      const t = S[i]!.targetCents
      if (prevT !== undefined && prevT !== t) tch += 1
      prevT = t
    }
    for (let k = 1; k < idx.length; k += 1) {
      const a = idx[k - 1]!, b = idx[k]!
      if (v[a]!.zone === v[b]!.zone) continue
      sw += 1
      let ret: number | null = null
      for (let q = k + 1; q < idx.length; q += 1) {
        const z = v[idx[q]!]!.zone
        if (z === v[a]!.zone) { ret = (rows[idx[q]!]!.t as number) - (rows[b]!.t as number); break }
        if (z !== v[b]!.zone) break
      }
      if (ret !== null && ret < MIN_NOTE_SEC) tau += 1
      const lim = Math.min(idx.length - 1, k + 4)
      for (let q = k + 1; q <= lim; q += 1) {
        const z = v[idx[q]!]!.zone
        if (z === v[a]!.zone) { f4 += 1; break }
        if (z !== v[b]!.zone) break
      }
    }
    const ceiling = (2 * tch) / judgedSec
    console.log([layer, slug, judgedSec.toFixed(3), sw, tau, (tau / judgedSec).toFixed(3), (f4 / judgedSec).toFixed(3), tch, ceiling.toFixed(3), (ceiling / (tau / judgedSec)).toFixed(2)].join(','))
    if (layer === 'on') { tTau += tau; tSec += judgedSec }
  }
}
console.log(`on TOTAL flapTauRate ${(tTau / tSec).toFixed(3)} /с`)
