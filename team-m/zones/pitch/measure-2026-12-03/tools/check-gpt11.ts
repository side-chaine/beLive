// Проверка трёх тезисов ревью GPT-11 на наших данных:
//  A) независимый потолок мигания: 2*(N_notes-1)/judgedSec против текущего 2*смен_эталона/judgedSec
//  B) определение «octave-mismatch»: |dev + 1200k| < 600 — насколько оно отличается от «просто octave»
//  C) glide = |Δstat| > 50 за 7 кадров — не считает ли он вибрато (оба конца в зоне)
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const HOP_SEC = 1024 / 48000
const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12,
  zoneInCents: 35.8, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2,
  maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
}
const OLD_CEIL: Record<string, number> = {
  'breaking-the-habit': 6.430, crawling: 5.388, 'from-the-inside': 6.165, 'in-the-end': 5.755,
  'one-step-closer': 6.586, papercut: 11.844, 'points-of-authority': 9.833,
  'unforgiven-ii': 6.288, 'with-you': 9.910,
}

const samplesOf = (rows: any[]): HitSample[] => rows.map((r) => {
  const cents = r.cents ?? (r.midiF !== null && r.midiF !== undefined ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null))
  const conf = r.midi !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
  return {
    frame: {
      tContent: r.t, f0Cents: cents, source: cents === null ? 'none' : 'ref', unconfirmed: false,
      conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null,
      creak: false, residue: false,
    } as Frame,
    targetCents: r.refCents,
  }
})

const readJsonl = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))

const rows: string[] = []
let sumAllGain = 0, sumSpanGain = 0, sumOld = 0

for (const slug of Object.keys(OLD_CEIL)) {
  // ---- A. потолок ----
  const offRows = readJsonl(path.join(OFF, slug + '.jsonl'))
  const offV = hitTrack(samplesOf(offRows), P)
  const ok = offV.map((v) => v.reason === 'ok')
  const judged = ok.filter(Boolean).length
  const judgedSec = judged * HOP_SEC
  const firstOk = ok.indexOf(true)
  const lastOk = ok.lastIndexOf(true)
  const tFirst = offRows[firstOk]?.t ?? 0
  const tLast = offRows[lastOk]?.t ?? 0

  const ref = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'))
  const notes: { t0: number; t1: number }[] = ref.notes
  const inSpan = notes.filter((n) => n.t1 > tFirst && n.t0 < tLast)
  const ceilAll = (2 * (notes.length - 1)) / judgedSec
  const ceilSpan = (2 * (Math.max(1, inSpan.length) - 1)) / judgedSec
  const old = OLD_CEIL[slug] as number
  sumAllGain += ceilAll / old; sumSpanGain += ceilSpan / old; sumOld += 1

  // ---- B. octave-mismatch ----
  const onRows = readJsonl(path.join(ON, slug + '.jsonl'))
  const onV = hitTrack(samplesOf(onRows), P)
  let oct = 0, near600 = 0, near300 = 0, near150 = 0
  let up = 0, down = 0
  for (let i = 0; i < onV.length; i += 1) {
    if (onV[i]!.reason !== 'octave') continue
    oct += 1
    const d = onRows[i]!.delta
    if (d === null || d === undefined) continue
    const m = Math.min(Math.abs(d + 1200), Math.abs(d - 1200))
    if (m < 600) near600 += 1
    if (m < 300) near300 += 1
    if (m < 150) near150 += 1
    if (Math.abs(d + 1200) < Math.abs(d - 1200)) up += 1; else down += 1
  }

  // ---- C. glide vs vibrato ----
  let glide = 0, bothIn = 0, oneIn = 0
  const deltas: number[] = []
  for (let i = 6; i < onV.length; i += 1) {
    const a = onV[i]!, b = onV[i - 6]!
    if (a.reason !== 'ok' || b.reason !== 'ok' || a.statCents === null || b.statCents === null) continue
    if (onRows[i]!.refCents !== onRows[i - 6]!.refCents) continue
    const d = Math.abs(a.statCents - b.statCents)
    if (d <= 50) continue
    glide += 1
    deltas.push(d)
    const inA = a.zone === 'in', inB = b.zone === 'in'
    if (inA && inB) bothIn += 1
    else if (inA || inB) oneIn += 1
  }
  deltas.sort((x, y) => x - y)
  const q = (p: number) => (deltas.length ? deltas[Math.min(deltas.length - 1, Math.floor(p * deltas.length))]!.toFixed(0) : 'na')

  rows.push([slug, judged, judgedSec.toFixed(3), notes.length, inSpan.length, old.toFixed(3),
    ceilAll.toFixed(3), ceilSpan.toFixed(3), (ceilAll / old).toFixed(2), (ceilSpan / old).toFixed(2),
    oct, ((near600 / oct) * 100).toFixed(1), ((near300 / oct) * 100).toFixed(1), ((near150 / oct) * 100).toFixed(1),
    up, down, glide, ((bothIn / glide) * 100).toFixed(1), ((oneIn / glide) * 100).toFixed(1),
    q(0.5), q(0.9)].join(','))
}

console.log('slug,judgedOff,judgedSec,notes,notesInSpan,ceilOld,ceilNewAll,ceilNewSpan,gainAll,gainSpan,octFrames,oct_near600%,oct_near300%,oct_near150%,up,down,glide,bothIn%,oneIn%,glideP50,glideP90')
console.log(rows.join('\n'))
console.log(`средний рост потолка: all ${(sumAllGain / sumOld).toFixed(2)}× · in-span ${(sumSpanGain / sumOld).toFixed(2)}×`)
