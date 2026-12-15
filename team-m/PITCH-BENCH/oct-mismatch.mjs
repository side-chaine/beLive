import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { buildContour } from '../../src/sandbox702/pitchline/buildContour.ts'
import { matchNotes } from '../../src/sandbox702/pitchline/matchNotes.ts'

// Diagnostic only. Added after the first full run because contract §4
// octaveOutlierShare measures agreement among OUR notes, not against Morning.
// This script does NOT change the frozen gate and does NOT emit a verdict.
const B = new URL('./', import.meta.url)
const SLUGS = [
  'from-the-inside', 'breaking-the-habit', 'crawling', 'unforgiven-ii',
  'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'with-you',
]

function median(values) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

const rows = []
for (const slug of SLUGS) {
  const dumpPath = new URL(`out/${slug}.json`, B)
  const refPath = new URL(`refs/${slug}.json`, B)
  const resPath = new URL(`out/${slug}-result.json`, B)
  if (![dumpPath, refPath, resPath].every((u) => existsSync(u))) continue

  const dump = JSON.parse(readFileSync(dumpPath, 'utf8')).frames
  const ref = JSON.parse(readFileSync(refPath, 'utf8'))
  const res = JSON.parse(readFileSync(resPath, 'utf8'))
  const offset = res.offset.offsetSec
  const dts = []
  for (let i = 1; i < dump.length; i += 1) {
    const d = Number(dump[i].t) - Number(dump[i - 1].t)
    if (d > 0.0005 && d < 1) dts.push(d)
  }
  dts.sort((a, b) => a - b)
  const hopMs = dts[Math.floor(dts.length / 2)] * 1000
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5,
    minNoteMs: hopMs * 6, windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  }
  const frames = dump.map((f) => ({
    tContent: Number(f.t) * 1000,
    f0Cents: f.c === null || f.c === undefined ? null : Number(f.c),
    conf: Number(f.conf ?? 1),
    source: 'ref', unconfirmed: false, depth: null, rms: 0,
    octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  }))
  const contour = buildContour(frames, params)
  const sortedTheirs = ref.notes
    .map((n, i) => ({ ...n, id: `t${String(i).padStart(6, '0')}` }))
    .sort((a, b) => a.t0 - b.t0 || a.id.localeCompare(b.id))
  const theirs = sortedTheirs.map((n) => ({
    t0: n.t0 + offset, t1: n.t1 + offset, midi: n.midi, cents: 0,
  }))
  const match = matchNotes(contour.notes, theirs)
  const bad = match.rows.filter((r) => Math.abs(r.centsError) > 600)
  const down = bad.filter((r) => r.centsError < 0).length
  const up = bad.length - down
  rows.push({
    track: slug,
    matched: match.rows.length,
    octaveMismatch: bad.length,
    mismatchShare: +(bad.length / Math.max(1, match.rows.length)).toFixed(4),
    oursLower: down,
    oursHigher: up,
  })
}

const text = JSON.stringify({ note: 'diagnostic only; not a contract gate', rows }, null, 2)
writeFileSync(new URL('out/oct-mismatch.json', B), text)
console.log('track | matched | octaveMismatch | share | oursLower | oursHigher')
for (const r of rows) {
  console.log([r.track, r.matched, r.octaveMismatch, r.mismatchShare, r.oursLower, r.oursHigher].join(' | '))
}
