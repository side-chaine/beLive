/**
 * 702 · 01.12 · READ-ONLY. Последний прогон Гвен: компоненты + популяции прогонов.
 *
 * rms считается на окне hopSize (1024), а не на окне детектора (2048).
 * depthMax выводится по стратам и берётся минимумом; если ни одной валидной
 * страты с зазором — null, и правило разреза НЕ включается.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import { graphComponents } from '../../../../../src/sandbox702/pitch/graph-components'
import { runPopulations, type Span, type RFrame } from '../../../../../src/sandbox702/pitch/run-populations'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

function blobs(rows: any[]): Span[] {
  const frames = rows.map((r) => ({ tContent: r.timeSec * 1000, f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100, conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))) }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) { const dt = frames[i].tContent - frames[i - 1].tContent; if (dt > 0.5 && dt < 1000) dts.push(dt) }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, { sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5, jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6, windowMs: hopMs * 7, depthScale: 1, transitionMs: 0 } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const qq = (xs: number[], p: number) => { if (!xs.length) return NaN; const a=[...xs].sort((x,y)=>x-y); return a[Math.min(a.length-1,Math.floor(p*(a.length-1)))] }
const agg = {
  splitNeeded: 0, reTimeable: 0, isolatedOurs: 0,
  droppedLowSnr: 0, droppedShort: 0,
  popP: 0, popC: 0, validStrata: 0, depthMax: Infinity as number,
}
const perTrack: Record<string, any> = {}

for (const slug of slugs) {
  const refRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8')).notes as any[]
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const frames: RFrame[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    const t = (off + N / 2) / SR
    frames.push({ timeSec: t, midi: d.midi })
    if (d.midi !== null) voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[])
  const canon = matchCanon(notes as any, refRaw as any, SHIFT)
  const pairedOur = new Set<number>(canon.pairs.map((p: any) => p.noteIndex))

  const g = graphComponents(ref, notes)
  const pop = runPopulations(ref, notes, frames, pcm, pairedOur, {
    hopSamples: HOP, frameSize: N, sampleRate: SR, minRms: 0.012, snrFactor: 2,
  })
  const valid = Object.entries(pop.byStratum).filter(([, d]) => d !== null)
  perTrack[slug] = {
    components: {
      n: g.components.length,
      split: g.components.filter((c) => c.verdict === 'split').length,
      reTime: g.components.filter((c) => c.verdict === 're-time').length,
      clean: g.components.filter((c) => c.verdict === 'clean').length,
      splitNeeded: g.splitNeeded, reTimeable: g.reTimeable, isolatedOurs: g.isolatedOurs,
    },
    populations: {
      rows: pop.rows.length, popP: pop.popP.length, popC: pop.popC.length,
      byStratum: Object.fromEntries(Object.entries(pop.byStratum).map(([k, d]) => [k, d
        ? { nP: d.nP, nC: d.nC, q90C: d.q90C, q10P: d.q10P, depthMax: d.depthMax, perfect: d.perfect }
        : null])),
      counts: pop.stratumCounts,
      droppedLowSnr: pop.droppedLowSnr, droppedShort: pop.droppedShort,
      depthMax: pop.depthMax,
    },
  }
  agg.splitNeeded += g.splitNeeded
  agg.reTimeable += g.reTimeable
  agg.isolatedOurs += g.isolatedOurs
  agg.droppedLowSnr += pop.droppedLowSnr
  agg.droppedShort += pop.droppedShort
  agg.popP += pop.popP.length
  agg.popC += pop.popC.length
  agg.validStrata += valid.length
  if (pop.depthMax !== null && pop.depthMax < agg.depthMax) {agg.depthMax = pop.depthMax}

  console.log(
    slug.padEnd(22),
    `компонент ${String(g.components.length).padStart(3)} split=${String(g.splitNeeded).padStart(3)} reTime=${String(g.reTimeable).padStart(3)} iso=${String(g.isolatedOurs).padStart(3)}`,
    `| прогонов ${String(pop.rows.length).padStart(4)} P=${String(pop.popP.length).padStart(4)} C=${String(pop.popC.length).padStart(4)}`,
    `lowSnr=${String(pop.droppedLowSnr).padStart(3)} depthMax=${pop.depthMax === null ? 'null' : pop.depthMax.toFixed(4)}`,
  )
  for (const [s, d] of Object.entries(pop.byStratum)) {
    const PP = pop.rows.filter((r) => !r.lowSnr && Number.isFinite(r.m) && r.stratum === s && r.paired && r.refsCovered === 1).map((r) => r.m)
    const CC = pop.rows.filter((r) => !r.lowSnr && Number.isFinite(r.m) && r.stratum === s && r.refsCovered >= 2).map((r) => r.m)
    const qc = qq(CC, 0.9)
    const qp = qq(PP, 0.1)
    const diag = d
      ? `q90C=${d.q90C.toFixed(4)} q10P=${d.q10P.toFixed(4)} depth=${d.depthMax.toFixed(4)} perfect=${d.perfect}`
      : `q90C=${qc.toFixed(4)} q10P=${qp.toFixed(4)} ratio=${(qp / Math.max(1e-12, qc)).toFixed(3)}`
    console.log('   ', s.padEnd(6), `nP=${String(pop.stratumCounts[s].p).padStart(4)} nC=${String(pop.stratumCounts[s].c).padStart(4)}`, diag)
  }
}

console.log('\n=== КОРПУС ===')
console.log(JSON.stringify({ ...agg, depthMax: Number.isFinite(agg.depthMax) ? agg.depthMax : null }, null, 1))
console.log('\nВЕРДИКТ:', agg.validStrata === 0 || agg.popC < 276
  ? 'depthMax = null → правило разреза НЕ внедряется'
  : `depthMax = ${agg.depthMax.toFixed(4)} (${agg.validStrata} валидных страт)`)

fs.writeFileSync(path.join(path.resolve('.'), 'run-populations-result.json'), JSON.stringify({ agg, perTrack }, null, 1))
console.log('written run-populations-result.json')
