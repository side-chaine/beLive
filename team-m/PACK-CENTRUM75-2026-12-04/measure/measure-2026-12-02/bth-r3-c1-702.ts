// 702 · 02.12 · BTH R3 A/B c каноном C1.
// Отличается от chorus-r3-ab.ts ровно одним: dtSec = HOP / SR (48k), а не HOP / 44100.
// Никаких новых порогов: matchCanon и offset -0.05 из канона Центр_72.
import fs from 'node:fs'

import { detectFrameMidi, stabilizeFrames } from '../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from '../measure-2026-12-01/phase1/canon-c1'

const PCM = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm'
const REFS = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/phase1/bth-melody.json'
const OUT = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/r3-ab-702-c1.json'
const SR = 48000
const FRAME = 2048
const HOP = 1024
const OFFSET = -0.05
const DATA_FLOOR = 0.12
const LINE_CONF = 0.5

const buf = fs.readFileSync(PCM)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
const refs = JSON.parse(fs.readFileSync(REFS, 'utf8')).notes as Array<{
  t0: number; t1: number; midi: number;
}>
console.log(`pcm ${(pcm.length / SR).toFixed(1)}s, refs ${refs.length}`)

function median(a: number[]): number {
  if (a.length === 0) { return 0 }
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}

function blobsOf(rows: any[]): { notes: Array<{ t0: number; t1: number; midi: number }>; segments: number; frames: number; hopMs: number } {
  const smoothed = smoothDisplayRows(rows as any)
  const frames = (smoothed as any[]).map((r) => ({
    tContent: (r as any).timeSec * 1000,
    f0Cents: (r as any).midi === null ? null : ((r as any).midiF ?? (r as any).midi) * 100,
    conf: (r as any).midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - ((r as any).depth ?? 0))),
  }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i += 1) {
    const dt = frames[i].tContent - frames[i - 1].tContent
    if (dt > 0.5 && dt < 1000) { dts.push(dt) }
  }
  const hopMs = median(dts) || 23.22
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: DATA_FLOOR, lineConfFloor: LINE_CONF,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any
  const contour = buildContour(frames as any, params)
  const notes = contour.notes.map((n: any) => ({
    t0: +n.tStartSec.toFixed(3),
    t1: +n.tEndSec.toFixed(3),
    midi: Math.round(n.pitchCents / 100),
  }))
  return { notes, segments: contour.segments.length, frames: frames.length, hopMs }
}

function chain(input: any[]): any {
  const st = stabilizeFrames(input as any, { octaveDipLift: true }) as any[]
  // R1c fix: was HOP / 44100 while PCM and detector use 48000.
  const cls = classifyOctFragments(st, {
    W: 13, G: 4, Lmax: 8, dtSec: HOP / SR, glissMinStPerSec: 0.5,
  } as any) as any
  return { ...blobsOf(cls.rows as any[]), folds: cls.folds }
}

function detect(octMode: 'both' | 'off'): any[] {
  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { octMode } as any)
    if (d.midi === null) { continue }
    rows.push({
      timeSec: (off + FRAME / 2) / SR,
      midi: d.midi,
      midiF: d.midiF,
      depth: d.depth,
      amb: d.amb,
      octFlag: d.octFlag,
    })
  }
  return rows
}

const variants: Record<string, any> = {}
for (const mode of ['both', 'off'] as const) {
  const rows = detect(mode)
  const base = chain(rows)
  const c1 = matchCanon(base.notes as any, refs as any, OFFSET)
  variants[`${mode}_base`] = {
    segments: base.segments, frames: base.frames, folds: base.folds,
    counts: c1.counts, exactRecall: c1.exactRecall, octDownShare: c1.octDownShare,
    notes: base.notes,
  }
  for (const theta of [0.02, 0.03]) {
    const lifted = applySubharmonicLift(rows, pcm, SR, FRAME, { theta })
    const out = chain(lifted.rows as any[])
    const c1s = matchCanon(out.notes as any, refs as any, OFFSET)
    variants[`${mode}_sub${theta}`] = {
      segments: out.segments, frames: out.frames, folds: out.folds,
      lifted: lifted.lifted, abstained: lifted.abstained,
      counts: c1s.counts, exactRecall: c1s.exactRecall, octDownShare: c1s.octDownShare,
      notes: out.notes,
    }
  }
}

const summary: Record<string, any> = {}
for (const [name, v] of Object.entries(variants)) {
  const c = v.counts
  summary[name] = {
    segments: v.segments,
    exact: c.exact,
    up: c.up,
    down: c.down,
    other: c.other,
    missed: c.missed,
    exactRecall: v.exactRecall,
    octDownShare: v.octDownShare,
    lifted: v.lifted ?? null,
  }
}
fs.writeFileSync(OUT, JSON.stringify({ pcm: PCM, sr: SR, hop: HOP, dtSec: HOP / SR, offset: OFFSET, refs: refs.length, summary, variants }, null, 1))
console.table(summary)
console.log('written', OUT)
