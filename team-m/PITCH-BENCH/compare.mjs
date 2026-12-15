import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { buildContour } from '../../src/sandbox702/pitchline/buildContour.ts'
import { matchNotes } from '../../src/sandbox702/pitchline/matchNotes.ts'
import { metrics, octaveOutlierShare, bandCountAt } from '../../src/sandbox702/pitchline/metrics.ts'

const [oursPath, refPath, outPath] = process.argv.slice(2)
if (!oursPath || !refPath) {
  console.error('usage: npx tsx compare.mjs <ours-frames.json> <ref-notes.json> [out.json]')
  process.exit(2)
}

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))

function median(values) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function alignStarts(oursStarts, theirsStarts) {
  const A = [...oursStarts].sort((a, b) => a - b)
  const B = [...theirsStarts].sort((a, b) => a - b)
  let best = { score: -1, offset: 0 }
  for (let o = -3; o <= 3.00001; o += 0.01) {
    let i = 0
    let j = 0
    let score = 0
    while (i < A.length && j < B.length) {
      const a = A[i] + o
      const b = B[j]
      if (Math.abs(a - b) <= 0.08) { score += 1; i += 1; j += 1 }
      else if (a < b) { i += 1 } else { j += 1 }
    }
    if (score > best.score) best = { score, offset: o }
  }
  const deltas = []
  let i = 0
  let j = 0
  while (i < A.length && j < B.length) {
    const a = A[i] + best.offset
    const b = B[j]
    if (Math.abs(a - b) <= 0.12) { deltas.push(b - A[i]); i += 1; j += 1 }
    else if (a < b) { i += 1 } else { j += 1 }
  }
  const fine = deltas.length ? median(deltas) : 0
  return {
    coarseSec: +best.offset.toFixed(2),
    fineSec: +fine.toFixed(4),
    offsetSec: +(best.offset + fine).toFixed(4),
    anchorPairs: best.score,
  }
}

const rawOurs = readJson(oursPath)
const rawRef = readJson(refPath)
const dumped = Array.isArray(rawOurs) ? rawOurs : (rawOurs.frames ?? [])
if (!dumped.length) {
  console.error('no frames in ours JSON')
  process.exit(3)
}

const dts = []
for (let i = 1; i < dumped.length; i += 1) {
  const dt = Number(dumped[i].t) - Number(dumped[i - 1].t)
  if (dt > 0.0005 && dt < 1) dts.push(dt)
}
const hopMs = median(dts) * 1000 || 21
const params = {
  sampleRateHz: 1000,
  hopSamples: 1000,
  confFloor: 0.12,
  lineConfFloor: 0.5,
  jumpCents: 300,
  confirmFrames: 2,
  gapBreakMs: hopMs * 1.5,
  minNoteMs: hopMs * 6,
  windowMs: hopMs * 7,
  depthScale: 1,
  transitionMs: 0,
}

const frames = dumped.map((f) => ({
  tContent: Number(f.t) * 1000,
  f0Cents: f.c === null || f.c === undefined ? null : Number(f.c),
  conf: Number(f.conf ?? 1),
  source: 'ref',
  unconfirmed: false,
  depth: null,
  rms: 0,
  octUp: false,
  kStar: null,
  vetoReason: null,
  creak: false,
  residue: false,
}))

const contour = buildContour(frames, params)
const refNotes = (rawRef.notes ?? []).map((n) => ({
  t0: Number(n.t0),
  t1: Number(n.t1),
  midi: Number(n.midi),
  cents: Number(n.cents ?? 0),
}))
const offset = alignStarts(contour.notes.map((n) => n.tStartSec), refNotes.map((n) => n.t0))
const theirs = refNotes.map((n) => ({ ...n, t0: n.t0 + offset.offsetSec, t1: n.t1 + offset.offsetSec }))

const match = matchNotes(contour.notes, theirs)
const qm = metrics(contour)
const outlierShare = octaveOutlierShare(contour, 2500, 600)
let maxBandCount = 0
for (const n of contour.notes) {
  maxBandCount = Math.max(maxBandCount, bandCountAt(contour, n.tStartSec, 0.15, 250))
}

const flags = {
  matchRate: match.matchRate >= 0.60,
  noteCountRatio: match.noteCountRatio >= 0.60 && match.noteCountRatio <= 1.80,
  startP95AbsMs: match.startP95AbsMs <= 250,
  centsP95Abs: match.centsP95Abs <= 120,
  octaveOutlierShare: outlierShare <= 0.08,
  timeOffset: Math.abs(offset.offsetSec) < 1.5,
}
const result = {
  oursFile: oursPath,
  oursSha256: sha(readFileSync(oursPath)),
  refFile: refPath,
  refSha256: sha(readFileSync(refPath)),
  frames: dumped.length,
  hopMs: +hopMs.toFixed(3),
  oursNotes: contour.notes.length,
  refNotes: refNotes.length,
  offset,
  match: {
    matched: match.matched,
    oursOnly: match.oursOnly,
    theirsOnly: match.theirsOnly,
    noteCountRatio: +match.noteCountRatio.toFixed(4),
    matchRate: +match.matchRate.toFixed(4),
    startMedianMs: +match.startMedianMs.toFixed(2),
    startP95AbsMs: +match.startP95AbsMs.toFixed(2),
    endMedianMs: +match.endMedianMs.toFixed(2),
    endP95AbsMs: +match.endP95AbsMs.toFixed(2),
    centsMedian: +match.centsMedian.toFixed(2),
    centsP95Abs: +match.centsP95Abs.toFixed(2),
  },
  metrics: {
    jitterCentsPerSec: +qm.jitterCentsPerSec.toFixed(3),
    breaksPerSec: +qm.breaksPerSec.toFixed(3),
    jumpShare: +qm.jumpShare.toFixed(4),
    inflectionsPerPhrase: +qm.inflectionsPerPhrase.toFixed(3),
    octaveOutlierShare: +outlierShare.toFixed(4),
    maxBandCount,
  },
  flags,
  allGates: Object.values(flags).every(Boolean),
}

const text = JSON.stringify(result, null, 2)
if (outPath) {
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true })
  writeFileSync(outPath, text)
}
console.log(text)
