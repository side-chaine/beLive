/**
 * 702 · 01.12 · READ-ONLY. Свип minNoteMs: единственный бакет, который лечится.
 *
 * Разложение 836 «мимо» показало: 120 нот имеют найденную высоту (voicedShare 1),
 * громкость 0.162 и медианную длину 0.11 с — и не выдаются, потому что короче
 * minNoteMs (6 шагов = 128 мс). Ещё 33 имеют ноту короче need.
 *
 * Значит проверяемый рычаг один: минимальная длина ноты. Цена известна заранее —
 * короче минимум ⇒ больше фрагментов ⇒ растут orphans. Поэтому публикуем обе стороны.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import { decomposeMiss, type FrameLike, type Span } from '../../../../../src/sandbox702/pitch/miss-decomposition'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const MIN_HOPS = [6, 5, 4, 3]

function blobs(rows: any[], minHops: number) {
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
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * minHops,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const agg: Record<number, any> = {}
for (const mh of MIN_HOPS) {
  agg[mh] = { exact: 0, below: 0, above: 0, other: 0, miss: 0, our: 0, ref: 0, uncovered: 0, consumed: 0, orphans: 0 }
}
const perTrack: Record<string, any> = {}

for (const slug of slugs) {
  const refRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))

  const allFrames: FrameLike[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    const t = (off + N / 2) / SR
    allFrames.push({ timeSec: t, midi: d.midi, rms: d.rms ?? 0, depth: d.depth })
    if (d.midi !== null) {voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })}
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any

  perTrack[slug] = {}
  for (const mh of MIN_HOPS) {
    const notes = blobs(cls.rows as any[], mh) as Span[]
    const c = matchCanon(notes as any, refRaw as any, SHIFT)
    const rep = decomposeMiss(ref, notes, allFrames)
    perTrack[slug][mh] = {
      our: notes.length, exact: c.counts.exact, below: c.counts.down, above: c.counts.up,
      other: c.counts.other, miss: c.counts.missed, uncovered: rep.uncovered,
      consumed: rep.consumed, orphans: rep.ourTotal - rep.paired,
    }
    const a = agg[mh]
    a.our += notes.length; a.exact += c.counts.exact; a.below += c.counts.down
    a.above += c.counts.up; a.other += c.counts.other; a.miss += c.counts.missed
    a.uncovered += rep.uncovered; a.consumed += rep.consumed; a.orphans += rep.ourTotal - rep.paired
    a.ref += ref.length
  }
}

console.log('minNoteMs  нот   точно  ниже  выше  иное  мимо  uncovered  consumed  лишние')
for (const mh of MIN_HOPS) {
  const a = agg[mh]
  console.log(
    `${String(mh).padStart(2)} шагов  ${String(a.our).padStart(4)}  ${String(a.exact).padStart(5)}` +
    `  ${String(a.below).padStart(4)}  ${String(a.above).padStart(4)}  ${String(a.other).padStart(4)}` +
    `  ${String(a.miss).padStart(4)}  ${String(a.uncovered).padStart(9)}  ${String(a.consumed).padStart(8)}  ${String(a.orphans).padStart(6)}`,
  )
}
console.log('\nпо трекам (точно / uncovered):')
for (const slug of slugs) {
  console.log('  ' + slug.padEnd(22) + MIN_HOPS.map((mh) => `${mh}:${perTrack[slug][mh].exact}/${perTrack[slug][mh].uncovered}`).join('  '))
}

fs.writeFileSync(path.join(path.resolve('.'), 'minnote-sweep.json'), JSON.stringify({ agg, perTrack }, null, 1))
console.log('\nwritten minnote-sweep.json')
