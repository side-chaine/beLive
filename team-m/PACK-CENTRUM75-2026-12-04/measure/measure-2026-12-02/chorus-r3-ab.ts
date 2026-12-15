// 02.12 · R3-таблица для 702: что остаётся от −12 после смены дефолта octMode на 'off',
// и что добавляет слой subharmonic-lift поверх каждого из двух дефолтов.
// Кадры детектируются отдельно на каждый octMode (это единственное место, где режим входит),
// затем один и тот же слой sub применяется с разными θ. Цепочка видимого пути как в проде.
import fs from 'node:fs'
import { detectFrameMidi, stabilizeFrames } from '../../../../src/sandbox702/upcoming-notes'
import { applySubharmonicLift } from '../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour'

const PCM = process.env.PCM ?? '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm'
const SR = 48000, FRAME = 2048, HOP = 1024, DATA_FLOOR = 0.12, LINE_CONF = 0.5
const OUT = process.env.OUT ?? '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/r3-ab.json'

const buf = fs.readFileSync(PCM)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
console.log(`pcm ${(pcm.length / SR).toFixed(1)}s`)

function median(a: number[]): number {
  if (a.length === 0) {return 0}
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}

function blobsOf(rows: any[]) {
  const smoothed = smoothDisplayRows(rows as any)
  const frames = (smoothed as any[]).map((r) => ({
    tContent: (r as any).timeSec * 1000,
    f0Cents: (r as any).midi === null ? null : ((r as any).midiF ?? (r as any).midi) * 100,
    conf: (r as any).midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - ((r as any).depth ?? 0))),
  }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i += 1) {
    const dt = frames[i].tContent - frames[i - 1].tContent
    if (dt > 0.5 && dt < 1000) {dts.push(dt)}
  }
  const hopMs = median(dts) || 23.22
  const params = {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: DATA_FLOOR, lineConfFloor: LINE_CONF,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any
  const contour = buildContour(frames as any, params)
  const blobs = contour.notes.map((n: any) => ({ t0: +n.tStartSec.toFixed(3), t1: +n.tEndSec.toFixed(3), midi: Math.round(n.pitchCents / 100) }))
  return { frames: frames.length, blobs, segments: contour.segments.length, hopMs }
}

function chain(input: any[]) {
  const st = stabilizeFrames(input as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const out = blobsOf(cls.rows as any[])
  return { ...out, folds: cls.folds }
}

function detect(octMode: 'both' | 'off') {
  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { octMode } as any)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  return rows
}

const variants: Record<string, any> = {}
for (const mode of ['both', 'off'] as const) {
  const rows = detect(mode)
  console.log(`octMode=${mode}: raw frames ${rows.length}`)
  const base = chain(rows)
  variants[`${mode}_base`] = { blobsList: base.blobs, segments: base.segments, frames: base.frames, folds: base.folds }
  console.log(`  base   blobs=${base.blobs.length} seg=${base.segments} folds=${base.folds}`)
  for (const theta of [0.02, 0.03]) {
    const r = applySubharmonicLift(rows, pcm, SR, FRAME, { theta })
    const c = chain(r.rows as any[])
    variants[`${mode}_sub${theta}`] = {
      blobsList: c.blobs, segments: c.segments, frames: c.frames, folds: c.folds,
      lifted: r.lifted, abstained: r.abstained, reasons: r.reasons,
    }
    console.log(`  sub${theta} blobs=${c.blobs.length} seg=${c.segments} lifted=${r.lifted} abstained=${r.abstained}`)
  }
}
fs.mkdirSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02', { recursive: true })
fs.writeFileSync(OUT, JSON.stringify({ file: PCM, sr: SR, variants }, null, 1))
console.log('written', OUT)
