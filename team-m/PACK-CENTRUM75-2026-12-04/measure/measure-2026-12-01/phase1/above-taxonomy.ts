/**
 * 702 · 01.12 · READ-ONLY. Q4: из чего состоят «выше» при octMode=off.
 *
 * Гвен просила не порог, а счётчик по классам: oct1/oct2/harm3/harm5/harm7/other/
 * ambiguous, знаменатель — несопоставленные ref-ноты, инвариант «сумма = refTotal».
 * Плюс пары с d = 35 (третья октава или седьмая гармоника — она не выбирает за нас).
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

const ANCHORS: Array<[string, number]> = [
  ['oct1', 12], ['oct2', 24], ['oct3', 36],
  ['harm3', 12 * Math.log2(3)], ['harm5', 12 * Math.log2(5)], ['harm6', 12 * Math.log2(6)],
  ['harm7', 12 * Math.log2(7)], ['harm5/2', 12 * Math.log2(2.5)], ['harm7/2', 12 * Math.log2(3.5)],
]
const TOL = 1.5

function classify(d: number): { cls: string; dist: number; ambiguous: boolean } {
  const a = Math.abs(d)
  const near = ANCHORS.map(([c, x]) => ({ c, dist: Math.abs(a - x) }))
    .filter((c) => c.dist <= TOL)
    .sort((p, q) => p.dist - q.dist)
  if (!near.length) return { cls: 'other', dist: Infinity, ambiguous: false }
  return { cls: near[0].c, dist: +near[0].dist.toFixed(2), ambiguous: near.length > 1 }
}

function blobs(rows: any[]) {
  const frames = rows.map((r) => ({
    tContent: r.timeSec * 1000,
    f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100,
    conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))),
  }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) {
    const dt = frames[i].tContent - frames[i - 1].tContent
    if (dt > 0.5 && dt < 1000) dts.push(dt)
  }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const counts: Record<string, number> = {}
const pairs35: Array<[string, number, number, number, number]> = []
let aboveTotal = 0
let refTotal = 0
let exact = 0
let below = 0
let other = 0
let miss = 0

for (const slug of slugs) {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const raw: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    if (d.midi === null) continue
    raw.push({ timeSec: (off + N / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const st = stabilizeFrames(raw as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[])
  const r = matchCanon(notes as any, ref as any, SHIFT)
  refTotal += ref.length
  exact += r.counts.exact
  below += r.counts.down
  other += r.counts.other
  miss += r.counts.missed
  for (const p of r.pairs) {
    if (p.cls !== 'up') continue
    aboveTotal++
    const d = notes[p.noteIndex].midi - ref[p.refIndex].midi
    const k = classify(d)
    const key = k.ambiguous ? `${k.cls}+amb` : k.cls
    counts[key] = (counts[key] ?? 0) + 1
    if (Math.abs(Math.abs(d) - 35) < 1.5) {
      pairs35.push([slug, +ref[p.refIndex].t0.toFixed(2), ref[p.refIndex].midi, notes[p.noteIndex].midi, +d.toFixed(1)])
    }
  }
}

console.log('refTotal', refTotal, '| точных', exact, 'ниже', below, 'выше', aboveTotal, 'иное', other, 'мимо', miss)
console.log('инвариант суммы:', exact + below + aboveTotal + other + miss === refTotal ? 'OK' : 'СЛОМАН')
console.log('\n«выше» по якорям:')
for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(12)} ${String(v).padStart(4)}  ${(v / aboveTotal * 100).toFixed(1)} %`)
}
console.log('\nпары с d ≈ 35 (третья октава или седьмая гармоника):')
for (const p of pairs35.slice(0, 15)) console.log('  ', p.join('  '))
console.log('всего таких пар:', pairs35.length)

fs.writeFileSync(path.join(path.resolve('.'), 'above-taxonomy.json'), JSON.stringify({
  refTotal, exact, below, above: aboveTotal, other, miss, counts, pairs35,
}, null, 1))
console.log('written above-taxonomy.json')
