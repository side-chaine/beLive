import { readFileSync, writeFileSync } from 'node:fs'
import { buildContour } from '../../src/sandbox702/pitchline/buildContour.ts'
import { matchNotes } from '../../src/sandbox702/pitchline/matchNotes.ts'

// Deterministic selection of blind-listening pairs. Read-only: no src changes.
const B = new URL('./', import.meta.url)
const SLUGS = [
  'from-the-inside', 'breaking-the-habit', 'crawling', 'unforgiven-ii',
  'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'with-you',
]
function median(v) {
  if (!v.length) return 0
  const s = [...v].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
function rowsFor(slug) {
  const dump = JSON.parse(readFileSync(new URL(`out/${slug}.json`, B), 'utf8')).frames
  const ref = JSON.parse(readFileSync(new URL(`refs/${slug}.json`, B), 'utf8'))
  const res = JSON.parse(readFileSync(new URL(`out/${slug}-result.json`, B), 'utf8'))
  const off = res.offset.offsetSec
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
    t0: n.t0 + off, t1: n.t1 + off, midi: n.midi, cents: 0,
  }))
  const m = matchNotes(contour.notes, theirs)
  const byId = new Map(contour.notes.map((n) => [n.noteId, n]))
  return m.rows.map((r) => {
    const idx = Number(r.theirsId.slice(1))
    const refNote = sortedTheirs[idx]
    const ours = byId.get(r.oursNoteId)
    return {
      track: slug,
      tSec: +refNote.t0.toFixed(3),
      oursMidi: +(ours.pitchCents / 100).toFixed(2),
      refMidi: refNote.midi,
      centsError: +r.centsError.toFixed(1),
    }
  })
}

const all = SLUGS.flatMap(rowsFor)
const used = new Set(JSON.parse(readFileSync(new URL('out/blind-pairs.json', B), 'utf8')).pairs.map((p) => p.track + '|' + p.tSec))
const bad = all.filter((r) => Math.abs(r.centsError) >= 900 && Math.abs(r.centsError) <= 1500 && !used.has(r.track + '|' + r.tSec))
  .map((r) => ({ ...r, kind: 'octave' }))
  .sort((a, b) => Math.abs(b.centsError) - Math.abs(a.centsError) || a.track.localeCompare(b.track) || a.tSec - b.tSec)
const chosen = []
const perTrack = {}
for (const r of bad) {
  const n = perTrack[r.track] ?? 0
  if (n >= 2) continue
  perTrack[r.track] = n + 1
  chosen.push(r)
  if (chosen.length >= 10) break
}
const controls = all.filter((r) => Math.abs(r.centsError) <= 80)
  .sort((a, b) => a.track.localeCompare(b.track) || a.tSec - b.tSec)
const pairs = chosen.slice(0, 10).map((r, i) => {
  const id = `P${String(i + 1).padStart(2, '0')}`
  const toneA = (i % 2 === 0) ? 'ours' : 'ref'
  return {
    id,
    ...r,
    audioStartSec: +Math.max(0, r.tSec - 0.6).toFixed(3),
    audioDurSec: 1.6,
    toneA,
    toneB: toneA === 'ours' ? 'ref' : 'ours',
  }
})
writeFileSync(new URL('out/blind-pairs-2.json', B), JSON.stringify({
  rule: 'batch 2: 10 one-octave mismatches (900-1500 cents), max 2 per track, excludes batch 1',
  toneOrder: 'deterministic alternating; hidden from listener until answer',
  pairs,
}, null, 2))
console.log(pairs.map((p) => [p.id, p.track, p.tSec, p.oursMidi, p.refMidi, p.centsError, p.kind].join(' | ')).join('\n'))
