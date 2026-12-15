/**
 * 702 · 01.12 · READ-ONLY. Матрица вариантов видимого пути через канон C1.
 *
 * Вопрос раунда: даёт ли метка octProven (H4 Гвен_исс_2) прирост «точно» и
 * снижение «ниже» на певческом корпусе — и не портит ли она «выше».
 *
 * Варианты (детектор считается 2 раза на трек, дальше всё дёшево):
 *   base           legacy residue, без субслоя, развёртка выкл
 *   base+smooth    + развёртка
 *   both           residue=both
 *   both+smooth
 *   both+pv1       + метка на каждом кадре с вердиктом
 *   both+pv2       + метка только на кадрах со сдвигом
 *   octroot        both + sublift
 *   octroot+smooth
 *   octroot+pv1
 *
 * Ничего не пишет в src/.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

type AnyRow = Record<string, any>

function readPcm(slug: string): Float32Array {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}
function readRef(slug: string) {
  return JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
}

function detect(pcm: Float32Array, residueMode: 'legacy' | 'both'): AnyRow[] {
  const out: AnyRow[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode })
    if (d.midi === null) continue
    out.push({
      timeSec: (off + N / 2) / SR,
      midi: d.midi,
      midiF: d.midiF,
      depth: d.depth,
      amb: d.amb,
      octFlag: d.octFlag ?? 0,
    })
  }
  return out
}

function blobsFrom(rows: AnyRow[], smooth: boolean) {
  const display = smooth ? (smoothDisplayRows(rows as any) as AnyRow[]) : rows
  const frames = display.map((r) => ({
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
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 23.22
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any
  const contour = buildContour(frames as any, params)
  return contour.notes.map((n: any) => ({
    t0: n.tStartSec,
    t1: n.tEndSec,
    midi: Math.round(n.pitchCents / 100),
  }))
}

function pipeline(rawIn: AnyRow[], proven: 'off' | 'verdict' | 'moved', smooth: boolean) {
  let raw = rawIn
  if (proven !== 'off') {
    raw = rawIn.map((r) => {
      const mark = proven === 'verdict' ? true : (r.octFlag ?? 0) !== 0
      return mark ? { ...r, octProven: true } : { ...r }
    })
  }
  const st = stabilizeFrames(raw as any, { octaveDipLift: true }) as AnyRow[]
  const cls = classifyOctFragments(st as any, {
    W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5,
  } as any) as any
  return blobsFrom(cls.rows as AnyRow[], smooth)
}

const VARIANTS: Array<{ name: string; residue: 'legacy' | 'both'; sub: boolean; proven: 'off' | 'verdict' | 'moved'; smooth: boolean }> = [
  { name: 'base', residue: 'legacy', sub: false, proven: 'off', smooth: false },
  { name: 'base+smooth', residue: 'legacy', sub: false, proven: 'off', smooth: true },
  { name: 'both', residue: 'both', sub: false, proven: 'off', smooth: false },
  { name: 'both+smooth', residue: 'both', sub: false, proven: 'off', smooth: true },
  { name: 'both+pv1', residue: 'both', sub: false, proven: 'verdict', smooth: true },
  { name: 'both+pv2', residue: 'both', sub: false, proven: 'moved', smooth: true },
  { name: 'octroot', residue: 'both', sub: true, proven: 'off', smooth: false },
  { name: 'octroot+smooth', residue: 'both', sub: true, proven: 'off', smooth: true },
  { name: 'octroot+pv1', residue: 'both', sub: true, proven: 'verdict', smooth: true },
]

const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['breaking-the-habit', 'crawling', 'with-you', 'in-the-end', 'from-the-inside', 'one-step-closer', 'unforgiven-ii', 'points-of-authority']

const out: Record<string, any> = {}
for (const slug of slugs) {
  const pcm = readPcm(slug)
  const ref = readRef(slug)
  const legacy = detect(pcm, 'legacy')
  const both = detect(pcm, 'both')
  const subRows = applySubharmonicLift(both as any, pcm, SR, N).rows as AnyRow[]
  const res: Record<string, any> = {}
  for (const v of VARIANTS) {
    const rawIn = v.residue === 'legacy' ? legacy : v.sub ? subRows : both
    const blobs = pipeline(rawIn, v.proven, v.smooth)
    const r = matchCanon(blobs as any, ref as any, SHIFT)
    res[v.name] = {
      exact: r.counts.exact, below: r.counts.down, above: r.counts.up,
      other: r.counts.other, miss: r.counts.missed,
      orphans: r.orphanEvents, recall: +(r.exactRecall ?? 0).toFixed(4),
      downShare: +(r.octDownShare ?? 0).toFixed(4), notes: blobs.length,
    }
  }
  out[slug] = res
  const line = VARIANTS.map((v) => {
    const x = res[v.name]
    return `${v.name}=${x.exact}/${x.below}/${x.above}/${x.other}/${x.miss}`
  }).join('  ')
  console.log(slug.padEnd(22), line)
}

// Сводка по корпусу
const totals: Record<string, any> = {}
for (const v of VARIANTS) {
  const t = { exact: 0, below: 0, above: 0, other: 0, miss: 0, orphans: 0, notes: 0 }
  for (const slug of slugs) {
    const x = out[slug][v.name]
    t.exact += x.exact; t.below += x.below; t.above += x.above
    t.other += x.other; t.miss += x.miss; t.orphans += x.orphans; t.notes += x.notes
  }
  const refTotal = t.exact + t.below + t.above + t.other + t.miss
  totals[v.name] = { ...t, refTotal, recall: +(t.exact / Math.max(1, refTotal)).toFixed(4) }
}
console.log('\n=== TOTALS (refTotal per variant) ===')
for (const v of VARIANTS) {
  const t = totals[v.name]
  console.log(
    v.name.padEnd(16),
    `exact=${String(t.exact).padStart(5)} below=${String(t.below).padStart(4)} above=${String(t.above).padStart(4)} other=${String(t.other).padStart(4)} miss=${String(t.miss).padStart(4)} recall=${t.recall} orphans=${t.orphans}`,
  )
}
fs.writeFileSync(path.join(path.resolve('.'), 'octproven-matrix.json'), JSON.stringify({ perTrack: out, totals }, null, 1))
console.log('written octproven-matrix.json')
