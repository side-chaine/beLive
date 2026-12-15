/**
 * 702 · 01.12 · READ-ONLY. Полная сетка: residue {legacy, both} × octMode {off, shorten, lengthen, both}.
 *
 * Смысл: до сих пор residue и octMode выбирались разными раундами и на разных
 * метриках (PITCH-BENCH matched, число нот на скриме). Канон C1 мерит то, что
 * видит певец, и может дать другой ответ. Решаем сеткой, а не памятью.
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

const readPcm = (slug: string) => {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}
const readRef = (slug: string) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'))
    .notes as Array<{ t0: number; t1: number; midi: number }>

function blobs(rows: any[]) {
  const frames = rows.map((r) => ({
    tContent: r.timeSec * 1000,
    f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100,
    conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))),
  }))
  // Шаг берём ИЗ ДАННЫХ, а не из 44100: треки 48 кГц дают 21.333 мс, и жёсткие
  // 23.22 сдвигали gapBreak/minNote/window — числа становились несравнимыми.
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) {
    const dt = frames[i].tContent - frames[i - 1].tContent
    if (dt > 0.5 && dt < 1000) dts.push(dt)
  }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5,
    minNoteMs: hopMs * 6, windowMs: hopMs * 7,
    depthScale: 1, transitionMs: 0,
  } as any
  const c = buildContour(frames as any, params)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const residues = ['legacy', 'both'] as const
const modes = ['off', 'shorten', 'lengthen', 'both'] as const

const totals: Record<string, any> = {}
for (const r of residues) for (const m of modes) totals[`${r}|${m}`] = { exact: 0, below: 0, above: 0, other: 0, miss: 0 }
const perTrack: Record<string, any> = {}

for (const slug of slugs) {
  const pcm = readPcm(slug)
  const ref = readRef(slug)
  const res: Record<string, any> = {}
  for (const r of residues) {
    for (const m of modes) {
      const raw: any[] = []
      for (let off = 0; off + N <= pcm.length; off += HOP) {
        const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: r, octMode: m })
        if (d.midi === null) continue
        raw.push({ timeSec: (off + N / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
      }
      const st = stabilizeFrames(raw as any, { octaveDipLift: true }) as any[]
      const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
      const b = blobs(cls.rows as any[])
      const cr = matchCanon(b as any, ref as any, SHIFT)
      const key = `${r}|${m}`
      res[key] = {
        exact: cr.counts.exact, below: cr.counts.down, above: cr.counts.up,
        other: cr.counts.other, miss: cr.counts.missed,
      }
      const t = totals[key]
      t.exact += res[key].exact; t.below += res[key].below; t.above += res[key].above
      t.other += res[key].other; t.miss += res[key].miss
    }
  }
  perTrack[slug] = res
  console.log(slug.padEnd(22), residues.flatMap((r) => modes.map((m) => `${r[0]}${m[0]}=${res[`${r}|${m}`].exact}`)).join(' '))
}

console.log('\n=== TOTALS over 5 tracks ===')
const rows = Object.entries(totals).map(([k, t]: any) => ({
  k,
  ...t,
  refTotal: t.exact + t.below + t.above + t.other + t.miss,
  recall: +(t.exact / (t.exact + t.below + t.above + t.other + t.miss)).toFixed(4),
}))
rows.sort((a, b) => b.exact - a.exact)
for (const r of rows) {
  console.log(
    r.k.padEnd(16),
    `exact=${String(r.exact).padStart(4)} below=${String(r.below).padStart(3)} above=${String(r.above).padStart(3)} other=${String(r.other).padStart(3)} miss=${String(r.miss).padStart(4)} recall=${r.recall}`,
  )
}
fs.writeFileSync(path.join(path.resolve('.'), 'residue-octmode-grid.json'), JSON.stringify({ perTrack, totals: rows }, null, 1))
console.log('written residue-octmode-grid.json')
