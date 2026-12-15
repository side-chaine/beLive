/**
 * 702 · 01.12 · READ-ONLY. Два числа Гвен: пол длин и семь долей следования.
 * Ни одного нового DSP-замера: три массива кадров уже есть в харнесс-пайплайне.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { boundaryFollowing, refDurationFloor, frameFloors, type PFrame, type RefNote } from '../../../../../src/sandbox702/pitch/boundary-following'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000, N = 2048, HOP = 1024, DT = HOP / SR, SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

const totCounts: Record<string, number> = {
  cut: 0, 'bridged-silence': 0, 'detector-flat': 0, 'erased-by-stabilize': 0,
  'erased-by-classifier': 0, 'step-too-short': 0, 'should-cut': 0, 'too-short': 0,
}
const totFloor = { belowEmit: 0, belowScore: 0, total: 0 }
const perTrack: Record<string, any> = {}

console.log('трек                   ref  <emit  <score  размеч  cut  bridged  flat  eraseStab  eraseCls  tooShort  shouldCut')
for (const slug of slugs) {
  const refRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8')).notes as any[]
  const ref: RefNote[] = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))

  const raw: PFrame[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    const t = (off + N / 2) / SR
    raw.push({ timeSec: t, midi: d.midi, midiF: d.midiF })
    if (d.midi !== null) voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const stab = stabilizeFrames(voiced as any, { octaveDipLift: true }) as PFrame[]
  const cls = classifyOctFragments(stab as any, { W: 13, G: 4, Lmax: 8, dtSec: DT, glissMinStPerSec: 0.5 } as any).rows as PFrame[]

  // Наши ноты: границы сегментатора между кадрами классера (замена midi на следующем кадре).
  const starts: number[] = []
  for (let i = 1; i < cls.length; i++) {
    const a = cls[i - 1].midi, c = cls[i].midi
    if (a !== null && c !== null && Math.abs(c - a) > 1) {starts.push(cls[i].timeSec)}
  }

  const r = boundaryFollowing(ref, raw, stab, cls, {
    sampleRate: SR, hopSamples: HOP, frameSize: N, ourNoteStarts: starts,
  })
  const f = refDurationFloor(ref, DT)
  perTrack[slug] = {
    floor: f, counts: r.counts, marked: r.marked, invariant: r.invariantHolds,
    floors: r.floors, noteStarts: starts.length,
  }
  for (const k of Object.keys(totCounts)) totCounts[k] += r.counts[k as keyof typeof r.counts]
  totFloor.belowEmit += f.belowEmit
  totFloor.belowScore += f.belowScore
  totFloor.total += f.total
  console.log(
    slug.padEnd(22), String(f.total).padStart(4), String(f.belowEmit).padStart(6), String(f.belowScore).padStart(7),
    String(r.marked).padStart(7), String(r.counts.cut).padStart(4), String(r.counts['bridged-silence']).padStart(8),
    String(r.counts['detector-flat']).padStart(5), String(r.counts['erased-by-stabilize']).padStart(11),
    String(r.counts['erased-by-classifier']).padStart(10), String(r.counts['too-short']).padStart(10),
    String(r.counts['should-cut']).padStart(11),
  )
}

const marked = Object.values(totCounts).reduce((a, b) => a + b, 0)
console.log('\n=== КОРПУС ===')
console.log('пол:', JSON.stringify(totFloor), '| пол', JSON.stringify(totCounts))
console.log('размечено границ:', marked, '| инвариант:', Object.values(perTrack).every((x: any) => x.invariant))
console.log('доли:')
for (const [k, v] of Object.entries(totCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(22)} ${String(v).padStart(4)}  ${(v / Math.max(1, marked) * 100).toFixed(1)} %`)
}
const floors = frameFloors(DT)
console.log('\nгейты: should-cut', (totCounts['should-cut'] / marked).toFixed(3), '(порог 0.30)',
  '| detector-flat', (totCounts['detector-flat'] / marked).toFixed(3), '(порог 0.50)',
  '| step-short+bridged', ((totCounts['step-too-short'] + totCounts['bridged-silence']) / marked).toFixed(3), '(порог 0.50)',
  '| erased', ((totCounts['erased-by-stabilize'] + totCounts['erased-by-classifier']) / marked).toFixed(3), '(порог 0.30)')

fs.writeFileSync(path.join(path.resolve('.'), 'boundary-following-result.json'),
  JSON.stringify({ totFloor, totCounts, marked, perTrack, floors }, null, 1))
console.log('written boundary-following-result.json')
