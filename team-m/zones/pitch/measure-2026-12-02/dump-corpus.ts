// Корпусный порог R2 на 9 стемах: зазор = p90 |Δstat| на ядре, θ_in = 50 − зазор.
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, flicker, type HitSample, type HitParams, type HitVerdict } from '/tmp/opencode/dump/hit'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const DIR = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/dumps'
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']

const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12,
  zoneInCents: 34.6, zoneOutCents: 50, windowFrames: 7,
  confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600, depthInclusive: true,
}

interface Row { i: number; t: number; midi: number | null; midiF: number | null; cents: number | null; rms: number; depth: number; amb: number; octFlag: number; refMidi: number | null; refCents: number | null; delta: number | null; conf: number }

function load(slug: string): { rows: Row[]; samples: HitSample[] } {
  const lines = fs.readFileSync(path.join(DIR, slug + '.jsonl'), 'utf8').split('\n')
  const rows: Row[] = lines.map((l) => JSON.parse(l) as Row)
  const samples: HitSample[] = rows.map((r) => ({
    frame: {
      tContent: Math.round(r.t * 1000),
      f0Cents: r.cents,
      source: r.cents === null ? 'none' : 'ref',
      unconfirmed: false,
      conf: r.conf,
      depth: r.depth,
      rms: r.rms,
      octUp: false,
      kStar: null,
      vetoReason: null,
      creak: false,
      residue: false,
    } as Frame,
    targetCents: r.refCents,
  }))
  return { rows, samples }
}

const p90 = (xs: number[]): number | null => {
  if (xs.length < 30) return null
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(0.9 * (s.length - 1)))] as number
}

const out: any[] = []
const pooled: number[] = []
for (const slug of SLUGS) {
  const { rows, samples } = load(slug)
  const v: HitVerdict[] = hitTrack(samples, P)
  const reasons: Record<string, number> = {}
  for (const x of v) reasons[x.reason] = (reasons[x.reason] ?? 0) + 1
  let judged = 0, inz = 0, above = 0, below = 0
  for (let i = 0; i < v.length; i += 1) {
    const x = v[i] as HitVerdict
    if (x.zone === 'unclear') continue
    if (samples[i]!.frame.f0Cents === null || samples[i]!.targetCents === null) continue
    judged += 1
    if (x.zone === 'in') inz += 1
    else if (x.zone === 'above') above += 1
    else below += 1
  }
  const f = flicker(samples, v, P)

  // ядро для зазора: судимый, depth < 0.5, dist >= 4 до смены цели/зазора в обе стороны, цель одна
  const dist = (i: number, dir: -1 | 1): number => {
    let d = 0
    for (let j = i + dir; j >= 0 && j < samples.length; j += dir) {
      const s = samples[j] as HitSample
      if (s.frame.f0Cents === null || s.targetCents === null) break
      d += 1
      if (s.targetCents !== (samples[i] as HitSample).targetCents) break
    }
    return d
  }
  const steps: number[] = []
  let core = 0
  for (let i = 1; i < samples.length; i += 1) {
    const a = v[i - 1] as HitVerdict, b = v[i] as HitVerdict
    if (a.zone === 'unclear' || b.zone === 'unclear') continue
    const s = samples[i] as HitSample
    if (s.frame.depth === null || s.frame.depth >= 0.5) continue
    if (dist(i - 1, -1) < 4 || dist(i, 1) < 4) continue
    if (a.statCents === null || b.statCents === null) continue
    core += 1
    steps.push(Math.abs(b.statCents - a.statCents))
  }
  pooled.push(...steps)
  const g = p90(steps)
  const srt = steps.slice().sort((a, b) => a - b)
  const q = (x: number) => srt[Math.min(srt.length - 1, Math.floor(x * (srt.length - 1)))] as number
  const share = (cut: number) => +(steps.filter((x) => x > cut).length / Math.max(1, steps.length)).toFixed(3)
  out.push({
    slug, frames: rows.length, voiced: rows.filter((r) => r.midi !== null).length,
    judged, in: inz, above, below, inShare: judged ? +(inz / judged).toFixed(4) : null,
    gaps: reasons.gap ?? 0, aperiodic: reasons.aperiodic ?? 0, octave: reasons.octave ?? 0, pending: reasons.pending ?? 0,
    flicker: f.switches, rate: f.rate === null ? null : +f.rate.toFixed(3), ceil: f.ceiling === null ? null : +f.ceiling.toFixed(3), pass: f.pass,
    coreSteps: steps.length, gapP50: steps.length ? +q(0.5).toFixed(2) : null, gapP90: g === null ? null : +g.toFixed(2),
    gapP95: steps.length ? +q(0.95).toFixed(2) : null, shareOver100: share(100),
    thetaIn: g === null ? null : +(50 - g).toFixed(1),
  })
  console.log(`${slug}: judged ${judged} in ${inz} (${judged ? ((inz / judged) * 100).toFixed(1) : '-'}%) aperiodic ${reasons.aperiodic ?? 0} octave ${reasons.octave ?? 0} pending ${reasons.pending ?? 0} | flicker ${f.switches} ${f.rate?.toFixed(3)}/${f.ceiling?.toFixed(3)} ${f.pass ? 'PASS' : 'FAIL'} | зазор ${g === null ? '-' : g.toFixed(2)} (n ${steps.length}) θ_in ${g === null ? '-' : (50 - g).toFixed(1)}`)
}

const gp = p90(pooled)
const psrt = pooled.slice().sort((a, b) => a - b)
const pq = (x: number) => psrt[Math.min(psrt.length - 1, Math.floor(x * (psrt.length - 1)))] as number
// бутстрэп по стемам (ресемплируем пары с возвращением), 300 итераций
let seed = 12345
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
const boots: number[] = []
for (let b = 0; b < 300; b += 1) {
  const smp: number[] = []
  for (let k = 0; k < pooled.length; k += 1) smp.push(pooled[Math.floor(rnd() * pooled.length)] as number)
  smp.sort((a, b) => a - b)
  boots.push(smp[Math.floor(0.9 * (smp.length - 1))] as number)
}
boots.sort((a, b) => a - b)
console.log(`p50 ${pq(0.5).toFixed(2)} · p90 ${gp?.toFixed(2)} (бутстрэп 90% ДИ ${boots[15]?.toFixed(2)}…${boots[285]?.toFixed(2)}) · p95 ${pq(0.95).toFixed(2)} · доля >100 ц ${(pooled.filter((x) => x > 100).length / pooled.length * 100).toFixed(1)}%`)
console.log(`\nПУЛ 9 стемов: n пар ${pooled.length}, p90 ${gp === null ? '-' : gp.toFixed(2)}, θ_in ${gp === null ? '-' : (50 - gp).toFixed(1)}`)
const per = out.map((r) => r.gapP90).filter((x) => x !== null) as number[]
console.log('по стемам зазор:', per.join(' / '), '| min', Math.min(...per), 'max', Math.max(...per), 'спред', (Math.max(...per) / Math.min(...per)).toFixed(2) + '×')
fs.writeFileSync(path.join(DIR, 'corpus-theta.json'), JSON.stringify({ params: P, perStem: out, pooled: { n: pooled.length, p90: gp, thetaIn: gp === null ? null : 50 - gp } }, null, 1))
