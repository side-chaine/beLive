/**
 * 702 · 01.12 · READ-ONLY. Какая ветка октавной защиты рождает «выше».
 *
 * `both` = shorten(τ/2) + lengthen(2τ). На корпусе `both` даёт above 204 против
 * base 111. Нужно знать, кто из двух ветвей это делает, иначе лечим не то.
 * Гоняем три режима и печатаем классы C1 + счётчик octFlag.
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

function readPcm(slug: string): Float32Array {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}
function readRef(slug: string) {
  return JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
}

function blobs(rows: any[]) {
  const frames = rows.map((r) => ({
    tContent: r.timeSec * 1000,
    f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100,
    conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))),
  }))
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: HOP / 44100 * 1000 * 1.5,
    minNoteMs: HOP / 44100 * 1000 * 6, windowMs: HOP / 44100 * 1000 * 7,
    depthScale: 1, transitionMs: 0,
  } as any
  const c = buildContour(frames as any, params)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const modes = ['off', 'shorten', 'lengthen', 'both'] as const
const out: Record<string, any> = {}
const totals: Record<string, any> = {}
for (const m of modes) totals[m] = { exact: 0, below: 0, above: 0, other: 0, miss: 0, flag1: 0, flag2: 0, voiced: 0 }

for (const slug of slugs) {
  const pcm = readPcm(slug)
  const ref = readRef(slug)
  const res: Record<string, any> = {}
  for (const m of modes) {
    const raw: any[] = []
    let f1 = 0, f2 = 0
    for (let off = 0; off + N <= pcm.length; off += HOP) {
      const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: m })
      if (d.midi === null) continue
      if (d.octFlag === 1) f1++
      if (d.octFlag === 2) f2++
      raw.push({ timeSec: (off + N / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
    }
    const st = stabilizeFrames(raw as any, { octaveDipLift: true }) as any[]
    const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
    const b = blobs(cls.rows as any[])
    const r = matchCanon(b as any, ref as any, SHIFT)
    res[m] = {
      exact: r.counts.exact, below: r.counts.down, above: r.counts.up,
      other: r.counts.other, miss: r.counts.missed, flag1: f1, flag2: f2, voiced: raw.length,
    }
    const t = totals[m]
    t.exact += res[m].exact; t.below += res[m].below; t.above += res[m].above
    t.other += res[m].other; t.miss += res[m].miss
    t.flag1 += f1; t.flag2 += f2; t.voiced += raw.length
  }
  out[slug] = res
  console.log(slug.padEnd(22), modes.map((m) => `${m}=${res[m].exact}/${res[m].below}/${res[m].above}/${res[m].miss} f1=${res[m].flag1} f2=${res[m].flag2}`).join('  '))
}
console.log('\n=== TOTALS ===')
for (const m of modes) {
  const t = totals[m]
  console.log(m.padEnd(10), `exact=${t.exact} below=${t.below} above=${t.above} other=${t.other} miss=${t.miss} | flag1=${t.flag1} flag2=${t.flag2} voiced=${t.voiced}`)
}
fs.writeFileSync(path.join(path.resolve('.'), 'octmode-branches.json'), JSON.stringify({ perTrack: out, totals }, null, 1))
console.log('written octmode-branches.json')
