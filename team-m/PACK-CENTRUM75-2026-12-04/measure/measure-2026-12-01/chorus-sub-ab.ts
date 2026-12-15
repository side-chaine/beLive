// 01.12 · Слой Центра_72 (подъём субгармоники, ?sublift=1) на видимом пути.
// Воспроизводит ровно ту цепочку, что в a8-raw-source.ensure() + LineV2Layer.getFramesMemo():
//   сырые кадры → (слои evidencePass) → stabilizeFrames({octaveDipLift}) →
//   classifyOctFragments(W13/G4/Lmax8) → smoothDisplayRows → buildContour → блобы.
// Пишет JSON в схеме linev2-blobs-ab.json, чтобы section-eval.py читал без правок.
import fs from 'node:fs'
import { detectFrameMidi, stabilizeFrames } from '../../../../src/sandbox702/upcoming-notes'
import { applyOctaveEvidence } from '../../../../src/sandbox702/pitch/octave-evidence'
import { applySubharmonicLift } from '../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour'

const PCM = process.env.PCM ?? '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm'
const SR = Number(process.env.SR ?? 48000)
const OUT = process.env.OUT ?? '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/linev2-blobs-sub.json'
const THETA = process.env.THETA === undefined ? undefined : Number(process.env.THETA)
const FRAME = 2048
const HOP = 1024
const DATA_FLOOR = 0.12
const LINE_CONF = Number(process.env.LINECONF ?? 0.5)

const buf = fs.readFileSync(PCM)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
console.log(`pcm ${(pcm.length / SR).toFixed(1)}s @ ${SR}Hz  theta=${THETA ?? 'default'}  lineConf=${LINE_CONF}`)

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
  const blobs = contour.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
  return { frames: frames.length, blobs, hopMs, segments: contour.segments.length }
}

const rows: any[] = []
for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
  const fr = pcm.subarray(off, off + FRAME)
  const d: any = detectFrameMidi(fr, SR)
  if (d.midi === null) {continue}
  rows.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
}
console.log('raw frames', rows.length)

function chain(input: any[]) {
  const stabilized = stabilizeFrames(input as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(stabilized, { W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5 } as any) as any
  const out = blobsOf(cls.rows as any[])
  return { ...out, folds: cls.folds, classified: cls.rows.length }
}

const base = chain(rows)
const dRows = applyOctaveEvidence(rows, pcm, SR, FRAME, {}).rows as any[]
const d = chain(dRows)
const subRes = applySubharmonicLift(rows, pcm, SR, FRAME, THETA === undefined ? {} : { theta: THETA })
const sub = chain(subRes.rows as any[])

console.log(`base: frames=${base.frames} blobs=${base.blobs.length} segments=${base.segments} folds=${base.folds} hop=${base.hopMs.toFixed(2)}`)
console.log(`D   : blobs=${d.blobs.length} segments=${d.segments} folds=${d.folds}`)
console.log(`sub : blobs=${sub.blobs.length} segments=${sub.segments} folds=${sub.folds} lifted=${subRes.lifted} abstained=${subRes.abstained}`)
console.log('sub reasons', JSON.stringify(subRes.reasons))

const pack = (x: any) => ({ frames: x.frames, blobs: x.blobs.length, segments: x.segments, folds: x.folds,
  blobsList: x.blobs.map((b: any) => ({ t0: +b.t0.toFixed(3), t1: +b.t1.toFixed(3), midi: b.midi })) })
const res = {
  file: PCM, sr: SR, seconds: +(pcm.length / SR).toFixed(1),
  theta: THETA ?? 'default',
  base: pack(base), d: pack(d), sub: pack(sub),
  subTelemetry: { lifted: subRes.lifted, abstained: subRes.abstained, reasons: subRes.reasons },
}
fs.writeFileSync(OUT, JSON.stringify(res, null, 1))
console.log('written', OUT)
