import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { parseMidi } from '../BRIEFS-902/tools/score-vs-midi.mjs'

const REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
const OUT = new URL('./refs/', import.meta.url)
mkdirSync(OUT, { recursive: true })

const SLUGS = [
  ['10-from-the-inside', 'from-the-inside'],
  ['in-the-end', 'in-the-end'],
  ['Breaking the Habit', 'breaking-the-habit'],
  ['Crawling', 'crawling'],
  ['Unforgiven II', 'unforgiven-ii'],
  ['one-step-closer', 'one-step-closer'],
  ['papercut', 'papercut'],
  ['points-of-authority', 'points-of-authority'],
  ['with-you', 'with-you'],
]

function sha(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

const manifest = []
for (const file of readdirSync(REFS).filter((f) => f.toLowerCase().endsWith('.mid')).sort()) {
  const pair = SLUGS.find(([needle]) => file.includes(needle))
  if (!pair) {
    console.log(JSON.stringify({ file, error: 'no slug mapping' }))
    continue
  }
  const buf = readFileSync(`${REFS}/${file}`)
  const parsed = parseMidi(buf)
  const notes = parsed.notes.map((n) => ({
    t0: +n.startSec.toFixed(4),
    t1: +n.endSec.toFixed(4),
    midi: n.midi,
    cents: 0,
  }))
  const payload = {
    slug: pair[1],
    sourceFile: file,
    sourceSha256: sha(buf),
    converter: 'team-m/BRIEFS-902/tools/score-vs-midi.mjs parseMidi',
    options: { firstTempoOnly: true, minNoteSec: 0.03, octaveShiftSemis: 0, centsFromMidi: 0 },
    noteCount: notes.length,
    startSec: notes.length ? notes[0].t0 : 0,
    endSec: notes.length ? Math.max(...notes.map((n) => n.t1)) : 0,
    midiMin: notes.length ? Math.min(...notes.map((n) => n.midi)) : 0,
    midiMax: notes.length ? Math.max(...notes.map((n) => n.midi)) : 0,
    notes,
  }
  const text = JSON.stringify(payload, null, 2)
  writeFileSync(new URL(`${pair[1]}.json`, OUT), text)
  manifest.push({
    slug: pair[1],
    sourceFile: file,
    sourceSha256: payload.sourceSha256,
    notesSha256: sha(text),
    noteCount: payload.noteCount,
    startSec: payload.startSec,
    endSec: payload.endSec,
    midiMin: payload.midiMin,
    midiMax: payload.midiMax,
  })
}

const contractPath = new URL('./contract.md', import.meta.url)
const manifestPayload = {
  generatedAt: new Date().toISOString(),
  contractSha256: sha(readFileSync(contractPath)),
  refs: manifest,
}
writeFileSync(new URL('manifest.json', OUT), JSON.stringify(manifestPayload, null, 2))
console.log(JSON.stringify({ tracks: manifest.length, manifest: 'refs/manifest.json', refs: manifest.map((m) => [m.slug, m.noteCount, m.sourceSha256.slice(0, 8)]) }))
