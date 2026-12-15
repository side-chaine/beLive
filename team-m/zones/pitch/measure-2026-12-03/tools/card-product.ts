// Продуктовый прогон R3: P2–P5 на layerOn по девяти стемам.
// Вход: dumps-layer/*.jsonl (после слоя, с полем voiced). P1 без Units = null.
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame, Meta } from '../card-params/contract'
import {
  rulers, timeInZone, amplitude, patternClasses, stability, phraseAccuracy,
  type CardInput, type CardVerdict,
} from '../card-params/card-params'

const ROOT = '/home/nikit/projects/beLive'
const DIR = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const SR = 48000, HOP = 1024

const P: HitParams = {
  hopSamples: HOP, sampleRateHz: SR, confFloor: 0.12,
  zoneInCents: 35.8, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1,
  depthMax: 0.5, octaveCents: 600,
}

const meta = {
  contract: 'v1', stemSha: 'pichz-run', analyzerSha: 'dumps-layer-2026-12-03',
  sr: SR, hopSamples: HOP, frameSamples: 2048, confFloor: 0.12,
  unitsSha: null, seamClock: 'tContent', lagFrames: 0,
  draw: { jumpCents: 35.8, confirm: 2, nMin: 30, shareMax: 1 },
} as unknown as Meta

const toSamples = (rows: any[]): HitSample[] => rows.map((r) => {
  const cents = r.midiF !== null ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null)
  const conf = r.midi !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
  return {
    frame: {
      tContent: r.t, f0Cents: cents, source: cents === null ? 'none' : 'ref',
      unconfirmed: false, conf, depth: r.depth, rms: r.rms, octUp: false,
      kStar: null, vetoReason: null, creak: false, residue: false,
      voiced: r.voiced === true,
    } as Frame,
    targetCents: r.refCents,
  }
})

const num = (v: number | null, d = 2) => (v === null ? '' : v.toFixed(d))
const ratio = (v: number | null, d = 6) => (v === null ? '' : v.toFixed(d))

const cols = [
  'slug', 'frames', 'addressed', 'judged', 'voiced', 'voicedNotJudged', 'heldNotJudged',
  'inSec', 'judgedSec', 'inShare',
  'above_n', 'above_p50', 'above_p90', 'below_n', 'below_p50', 'below_p90',
  'oct_frames', 'oct_share', 'glide_frames', 'glide_share', 'under_frames', 'under_share',
  'rhythm_frames', 'rhythm_boundaries', 'rhythm_share',
  's1014_runs', 's1014_p50', 's1519_runs', 's1519_p50', 's2029_runs', 's2029_p50', 's30_runs', 's30_p50',
]
const out: string[] = [cols.join(',')]
const agg = { frames: 0, addressed: 0, judged: 0, voiced: 0, vnj: 0, inSec: 0, judgedSec: 0 }

// сверка с SUMMARY.csv
const summary = new Map<string, any>()
for (const line of fs.readFileSync(path.join(DIR, 'SUMMARY.csv'), 'utf8').trim().split('\n').slice(1)) {
  const [slug, offJ, onJ, , offI, onI, offA, onA, offB, onB, , , , , , , , onSec] = line.split(',')
  summary.set(slug!, { onJudged: +onJ!, onIn: +onI!, onAbove: +onA!, onBelow: +onB!, onSec: +onSec! })
}

let mismatches = 0
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.jsonl')).sort()) {
  const slug = file.replace(/\.jsonl$/, '')
  const rows: any[] = fs.readFileSync(path.join(DIR, file), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const samples = toSamples(rows)
  const verdicts: CardVerdict[] = hitTrack(samples, P).map((v) => ({
    zone: v.zone, reason: v.reason, devCents: v.devCents, statCents: v.statCents, n: v.n,
  }))
  const inp: CardInput = { samples, verdicts, meta }
  const r = rulers(inp)
  const tz = timeInZone(inp)
  const amp = amplitude(inp)
  const pc = patternClasses(inp, { windowFrames: 7, confirmFrames: 2, anchorCents: 50 })!
  const st = stability(inp)
  const p1 = phraseAccuracy(inp, null)

  const s = summary.get(slug)!
  const judged = r.judged
  const inN = verdicts.filter((v) => v.reason === 'ok' && v.zone === 'in').length
  const aboveN = verdicts.filter((v) => v.reason === 'ok' && v.zone === 'above').length
  const belowN = verdicts.filter((v) => v.reason === 'ok' && v.zone === 'below').length
  const ok = judged === s.onJudged && inN === s.onIn && aboveN === s.onAbove && belowN === s.onBelow
  if (!ok) { mismatches += 1; console.error(`MISMATCH ${slug}: judged ${judged}/${s.onJudged} in ${inN}/${s.onIn} above ${aboveN}/${s.onAbove} below ${belowN}/${s.onBelow}`) }
  if (p1 !== null) throw new Error('P1 должен быть null без Units')

  agg.frames += rows.length; agg.addressed += r.addressed; agg.judged += judged
  agg.voiced += r.voiced ?? 0; agg.vnj += r.voicedNotJudged ?? 0
  agg.inSec += tz!.inSec; agg.judgedSec += tz!.judgedSec

  const stMap = new Map(st.map((x) => [x.stratum, x]))
  out.push([
    slug, rows.length, r.addressed, judged, r.voiced ?? '', r.voicedNotJudged ?? '', r.heldNotJudged,
    num(tz!.inSec, 6), num(tz!.judgedSec, 6), ratio(tz!.share),
    amp.above?.n ?? '', num(amp.above?.p50Cents ?? null), num(amp.above?.p90Cents ?? null),
    amp.below?.n ?? '', num(amp.below?.p50Cents ?? null), num(amp.below?.p90Cents ?? null),
    pc.octave.frames, ratio(pc.octave.share), pc.glide.frames, ratio(pc.glide.share),
    pc.underHold.frames, ratio(pc.underHold.share),
    pc.rhythm.frames, pc.rhythm.denominatorValue, ratio(pc.rhythm.share),
    stMap.get('10-14')?.runs ?? 0, num(stMap.get('10-14')?.p50SpreadCents ?? null),
    stMap.get('15-19')?.runs ?? 0, num(stMap.get('15-19')?.p50SpreadCents ?? null),
    stMap.get('20-29')?.runs ?? 0, num(stMap.get('20-29')?.p50SpreadCents ?? null),
    stMap.get('30+')?.runs ?? 0, num(stMap.get('30+')?.p50SpreadCents ?? null),
  ].join(','))
  console.error(`${slug}: judged ${judged} in ${inN} above ${aboveN} below ${belowN} · inSec ${tz!.inSec.toFixed(3)} · P2 ${amp.above?.p50Cents ?? 'null'}/${amp.below?.p50Cents ?? 'null'} · P5 ${st.map((x) => x.p50SpreadCents?.toFixed(1) ?? 'null').join('/')}`)
}

out.push(['TOTAL', agg.frames, agg.addressed, agg.judged, agg.voiced, agg.vnj, '', num(agg.inSec, 6), num(agg.judgedSec, 6), ratio(agg.inSec / agg.judgedSec), '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''].join(','))
fs.writeFileSync(path.join(DIR, 'CARD-PRODUCT.csv'), out.join('\n') + '\n')
console.log(out.join('\n'))
console.error(`сверка с SUMMARY.csv: расхождений ${mismatches}`)
console.error(`TOTAL judged ${agg.judged} · voiced ${agg.voiced} · inSec ${agg.inSec.toFixed(6)} · judgedSec ${agg.judgedSec.toFixed(6)} · share ${(agg.inSec / agg.judgedSec).toFixed(6)}`)
