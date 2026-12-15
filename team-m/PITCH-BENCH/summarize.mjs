import { readFileSync, existsSync } from 'node:fs'

// Table-only summary. No verdict, no winner, no recommendation.
const SLUGS = [
  'from-the-inside',
  'breaking-the-habit',
  'crawling',
  'unforgiven-ii',
  'in-the-end',
  'one-step-closer',
  'papercut',
  'points-of-authority',
  'with-you',
]

const rows = []
for (const slug of SLUGS) {
  const path = `team-m/PITCH-BENCH/out/${slug}-result.json`
  if (!existsSync(path)) {
    rows.push([slug, '—', '—', '—', '—', '—', '—', '—'])
    continue
  }
  const r = JSON.parse(readFileSync(path, 'utf8'))
  rows.push([
    slug,
    r.oursNotes,
    r.refNotes,
    r.match.matchRate,
    r.match.noteCountRatio,
    r.match.startP95AbsMs,
    r.match.centsP95Abs,
    r.metrics.octaveOutlierShare,
    r.offset?.offsetSec,
    r.flags?.allGates ?? r.allGates,
  ])
}

const head = ['track', 'ours', 'ref', 'matchRate', 'countRatio', 'startP95ms', 'centsP95', 'octShare', 'offsetSec', 'allGates']
console.log(head.join(' | '))
for (const row of rows) console.log(row.map((v) => (v === undefined ? '—' : v)).join(' | '))
