import fs from 'node:fs'
import { hitTrack, hitAt, type HitSample, type HitParams, type HitVerdict } from './gwenx'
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

const HOP = 1024 / 48000

function stats(v: readonly HitVerdict[], S: readonly HitSample[]) {
  let inn = 0, above = 0, below = 0
  for (const x of v) {
    if (x.reason !== 'ok') continue
    if (x.zone === 'in') inn += 1
    else if (x.zone === 'above') above += 1
    else if (x.zone === 'below') below += 1
  }
  const judged = inn + above + below
  const judgedSec = judged * HOP
  // переключения среди определённых: смена zone между соседними reason==='ok'
  let sw = 0
  let prevZone: string | null = null
  for (const x of v) {
    if (x.reason !== 'ok') continue
    if (prevZone !== null && prevZone !== x.zone) sw += 1
    prevZone = x.zone
  }
  // смены эталона среди reason==='ok'
  let tch = 0
  let prevT: number | null | undefined
  for (let i = 0; i < v.length; i += 1) {
    if (v[i]!.reason !== 'ok') continue
    const t = S[i]!.targetCents
    if (prevT !== undefined && prevT !== t) tch += 1
    prevT = t
  }
  let all = 0
  for (let i = 1; i < v.length; i += 1) if (v[i]!.zone !== v[i - 1]!.zone) all += 1
  const rate = judgedSec > 0 ? sw / judgedSec : NaN
  const ceil = judgedSec > 0 ? (2 * tch) / judgedSec : NaN
  return { judged, judgedSec, inn, above, below, sw, tch, rate, ceil, margin: ceil / rate, all }
}

// ---------- BTH: сверка §5 ----------
const BTH = load('breaking-the-habit')
{
  const p = mk(35.8)
  const v = hitTrack(BTH, p)
  const rc = new Map<string, number>()
  for (const x of v) rc.set(x.reason, (rc.get(x.reason) ?? 0) + 1)
  const s = stats(v, BTH)
  let held = 0
  for (const x of v) if (x.zone !== 'unclear' && x.reason !== 'ok') held += 1
  console.log('=== BTH @ 35.8/50 ===')
  console.log('reasons', Object.fromEntries([...rc.entries()].sort((a, b) => b[1] - a[1])))
  console.log(`judged ${s.judged} · ${s.judgedSec.toFixed(6)} s · in ${s.inn} (${(s.inn / s.judged * 100).toFixed(4)}%) above ${s.above} (${(s.above / s.judged * 100).toFixed(4)}%) below ${s.below} (${(s.below / s.judged * 100).toFixed(4)}%)`)
  console.log(`switches ${s.sw} · ${s.rate.toFixed(6)}/s · смен эталона ${s.tch} · потолок ${s.ceil.toFixed(6)} · запас ${s.margin.toFixed(4)}×`)
  console.log(`allSwitches ${s.all} / ${(BTH.length * HOP).toFixed(6)} s = ${(s.all / (BTH.length * HOP)).toFixed(6)}/s`)
  console.log(`удержанных кадров (zone!=='unclear' && reason!=='ok'): ${held} → счёт по zone: ${s.inn + (v.filter((x) => x.reason !== 'ok' && x.zone === 'above').length)} / ${v.filter((x) => x.zone === 'above').length} / ${v.filter((x) => x.zone === 'below').length}`)
  let bad = 0
  for (let i = 0; i < BTH.length; i += 1) {
    const a = hitAt(BTH, i, p), b = v[i]!
    if (a.zone !== b.zone || a.reason !== b.reason || a.statCents !== b.statCents || a.n !== b.n) bad += 1
  }
  console.log(`hitAt ≡ hitTrack: ${bad} / ${BTH.length}`)
}

// ---------- корпусной гейт ----------
console.log('\n=== корпусной гейт @ 35.8/50 (reason === ok) ===')
console.log('stem                    judged  inShare   above   below   sw   sw/s     ceil     margin  gate')
let pass = 0
const rows: any[] = []
for (const slug of SL) {
  const S = load(slug)
  const v = hitTrack(S, mk(35.8))
  const s = stats(v, S)
  const ok = s.rate <= s.ceil
  if (ok) pass += 1
  rows.push({ slug, ...s, ok })
  console.log(`${slug.padEnd(22)} ${String(s.judged).padStart(6)}  ${(s.inn / s.judged * 100).toFixed(2).padStart(6)}%  ${String(s.above).padStart(6)}  ${String(s.below).padStart(6)}  ${String(s.sw).padStart(4)}  ${s.rate.toFixed(3).padStart(6)}  ${s.ceil.toFixed(3).padStart(7)}  ${s.margin.toFixed(3).padStart(6)}  ${ok ? 'PASS' : 'FAIL'}`)
}
const shares = rows.map((r) => r.inn / r.judged * 100)
console.log(`\nPASS ${pass} / ${SL.length} · in-share ${Math.min(...shares).toFixed(1)} % … ${Math.max(...shares).toFixed(1)} % (спред ${(Math.max(...shares) / Math.min(...shares)).toFixed(2)}×) · запас мин ${Math.min(...rows.map((r) => r.margin)).toFixed(3)}×`)

// ---------- пул ----------
{
  const pool: number[] = []
  for (const r of rows) pool.push(r.inn / r.judged)
  const avg = pool.reduce((a, b) => a + b, 0) / pool.length
  console.log(`средняя in-share по стемам ${(avg * 100).toFixed(2)} %, по пулу определённых ${(rows.reduce((a, r) => a + r.inn, 0) / rows.reduce((a, r) => a + r.judged, 0) * 100).toFixed(2)} %`)
}
