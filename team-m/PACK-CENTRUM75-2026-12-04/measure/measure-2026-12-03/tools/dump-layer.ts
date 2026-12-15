// Дамп со слоем: кадры детектора → octaveEvidence → subharmonicLift(θ=0.02) → hitTrack.
// Контроль: 'off' (без слоёв) обязан воспроизвести 3674/2727 на BTH.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '/home/nikit/projects/beLive/src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '/home/nikit/projects/beLive/src/sandbox702/pitch/subharmonic-lift'
import { applyOctaveEvidence } from '/home/nikit/projects/beLive/src/sandbox702/pitch/octave-evidence'
import { hitTrack, zoneShares, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const SR = 48000, N = 2048, HOP = 1024
const HOP_SEC = HOP / SR

interface RefNote { t0: number; t1: number; midi: number; cents?: number }
interface RefFile { slug: string; notes: RefNote[] }

function loadPcm(slug: string): Float32Array {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}

function refAt(notes: RefNote[], t: number): RefNote | null {
  const tt = t + 0.05
  let lo = 0, hi = notes.length - 1, best: RefNote | null = null
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const n = notes[mid] as RefNote
    if (tt < n.t0) hi = mid - 1
    else if (tt >= n.t1) lo = mid + 1
    else { best = n; lo = mid + 1 }
  }
  return best
}

const P: HitParams = {
  hopSamples: HOP, sampleRateHz: SR, confFloor: 0.12,
  zoneInCents: 35.8, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1,
  depthMax: 0.5, octaveCents: 600,
}

type Row = { i: number; timeSec: number; midi: number | null; midiF?: number; depth: number; amb: number; rms: number; octFlag: 0 | 1 | 2; refMidi: number | null; refCents: number | null }

function frames(slug: string): { rows: Row[]; pcm: Float32Array; gaps: number[][] } {
  const pcm = loadPcm(slug)
  const ref: RefFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'))
  const notes = ref.notes.slice().sort((a, b) => a.t0 - b.t0)
  const nFrames = Math.floor((pcm.length - N) / HOP) + 1
  const rows: Row[] = []
  for (let i = 0; i < nFrames; i += 1) {
    const o = i * HOP
    const t = (o + N / 2) / SR
    const d = detectFrameMidi(pcm.subarray(o, o + N), SR, { residueMode: 'both' } as never)
    const note = refAt(notes, t)
    rows.push({
      i, timeSec: t, midi: d.midi, midiF: d.midiF ?? undefined,
      depth: d.depth, amb: d.amb ?? 0, rms: d.rms ?? 0,
      octFlag: (d.octFlag ?? 0) as 0 | 1 | 2,
      refMidi: note ? note.midi : null,
      refCents: note ? note.midi * 100 + (note.cents ?? 0) : null,
    })
  }
  // кадры разрыва — как в dump-stems: refMidi === null || !voiced
  const gaps: number[][] = []
  let start = -1
  for (const r of rows) {
    const gapNow = r.refMidi === null || r.midi === null
    if (gapNow && start < 0) start = r.i
    if (!gapNow && start >= 0) { gaps.push([start, r.i - 1]); start = -1 }
  }
  if (start >= 0) gaps.push([start, rows.length - 1])
  return { rows, pcm, gaps }
}

function toSamples(rows: readonly Row[]): HitSample[] {
  return rows.map((r) => {
    const cents = typeof r.midiF === 'number' ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null)
    const conf = r.midi !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
    return {
      frame: {
        tContent: r.timeSec, f0Cents: cents,
        source: cents === null ? 'none' : 'ref',
        unconfirmed: false, conf, depth: +r.depth.toFixed(3), rms: r.rms,
        octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
      } as Frame,
      targetCents: r.refCents,
    }
  })
}

function run(slug: string, layer: boolean) {
  const { rows, pcm } = frames(slug)
  let out: Row[] = rows
  const tele: Record<string, unknown> = {}
  if (layer) {
    const ev = applyOctaveEvidence(out as never, pcm, SR, N, {})
    out = ev.rows as unknown as Row[]
    tele.octaveEvidence = { lifted: ev.lifted ?? null, abstained: ev.abstained ?? null, reasons: ev.reasons }
    const sl = applySubharmonicLift(out as never, pcm, SR, N, { theta: 0.02 })
    out = sl.rows as unknown as Row[]
    tele.subLift = { lifted: sl.lifted, abstained: sl.abstained, reasons: sl.reasons }
  }
  const v = hitTrack(toSamples(out), P)
  const z = zoneShares(v, HOP_SEC)
  const byReason: Record<string, number> = {}
  for (const x of v) byReason[x.reason] = (byReason[x.reason] ?? 0) + 1
  return {
    agg: {
    slug, layer, frames: out.length, judged: z.judged,
    in: z.in, above: z.above, below: z.below,
    inShare: z.inShare === null ? null : +(z.inShare * 100).toFixed(4),
    judgedSec: +z.judgedSec.toFixed(6),
    reasons: byReason, tele,
    },
    rows: out,
  }
}

function writeDump(slug: string, rows: readonly Row[], dir: string) {
  fs.mkdirSync(dir, { recursive: true })
  const lines = rows.map((r) => JSON.stringify({
    i: r.i, t: +r.timeSec.toFixed(4),
    midi: r.midi, midiF: r.midiF ?? null,
    cents: typeof r.midiF === 'number' ? +(r.midiF * 100).toFixed(2) : (r.midi !== null ? +(r.midi * 100).toFixed(2) : null),
    depth: +r.depth.toFixed(3), amb: r.amb, rms: +r.rms.toFixed(4),
    octFlag: r.octFlag, refMidi: r.refMidi, refCents: r.refCents,
    delta: (() => { const c = typeof r.midiF === 'number' ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null); return c !== null && r.refCents !== null ? +(c - r.refCents).toFixed(2) : null })(),
    octLifted: (r as unknown as { octLifted?: boolean }).octLifted === true,
  }))
  fs.writeFileSync(path.join(dir, slug + '.jsonl'), lines.join('\n') + '\n')
}

const slugs = process.argv.slice(2)
const outDir = process.env.LAYER_OUT ?? ''
for (const s of slugs) {
  const off = run(s, false)
  const on = run(s, true)
  if (outDir) writeDump(s, on.rows, outDir)
  console.log(JSON.stringify({ off: off.agg, on: on.agg }))
}
