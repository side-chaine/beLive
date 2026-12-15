// 01.12 · A/B ровно того пути, что видит Бро в браузере:
//   ?s702=1&linev2=1&linev2solo=1&octlift=1&smooth=1  (база)
//   + &oct=1                                          (слой D)
// Цепочка скопирована из a8-raw-source.ensure() + LineV2Layer.getFramesMemo():
//   analyzeVocalsFrames → stabilizeFrames({octaveDipLift}) → classifyOctFragments(W13/G4/Lmax8)
//   → smoothDisplayRows → toFrames → buildContour(params) → блобы.
// Read-only, ничего не пишет в репо, кроме своего JSON.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../src/sandbox702/upcoming-notes'
import { applyOctaveEvidence } from '../../../../src/sandbox702/pitch/octave-evidence'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../src/sandbox702/pitchline/buildContour'

const PCM = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm'
const SR = 48000
const DATA_FLOOR = 0.12
const LINE_CONF = 0.5

const buf = fs.readFileSync(PCM)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
console.log('pcm seconds', (pcm.length / SR).toFixed(1))

function median(a: number[]): number {
  if (a.length === 0) {return 0}
  const s = [...a].sort((x, y) => x - y)
  return s[Math.floor(s.length / 2)]
}

function blobsOf(rows: any[], smooth: boolean) {
  const smoothed = smooth ? smoothDisplayRows(rows as any) : rows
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
  return { frames, blobs, hopMs, segments: contour.segments.length }
}

const FRAME = 2048
const HOP = 1024

function rawRows(octaveEvidence: boolean) {
  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  return octaveEvidence ? (applyOctaveEvidence(rows, pcm, SR, FRAME, {}) .rows as any[]) : rows
}

async function run(octaveEvidence: boolean) {
  const rows = rawRows(octaveEvidence)
  const stabilized = stabilizeFrames(rows as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(stabilized, { W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5 } as any) as any
  const out = blobsOf(cls.rows as any[], true)
  console.log(`octaveEvidence=${octaveEvidence}: frames=${rows.length} classified=${cls.rows.length} folds=${cls.folds} blobs=${out.blobs.length} segments=${out.segments} hop=${out.hopMs.toFixed(2)}ms`)
  return out
}

const base = await run(false)
const d = await run(true)

// сопоставление блобов по перекрытию ≥30 % и близкому старту
const ov = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))
let same = 0, shifted12 = 0, shiftedOther = 0, vanished = 0
const shifts: Array<{ t: number; from: number; to: number }> = []
const usedB = new Set<number>()
for (const a of base.blobs) {
  let best = -1, bestOv = 0
  d.blobs.forEach((b: any, i: number) => {
    const o = ov(a, b)
    if (o > bestOv) {bestOv = o; best = i}
  })
  if (best < 0 || bestOv < 0.3 * (a.t1 - a.t0)) {vanished++; continue}
  usedB.add(best)
  const b = d.blobs[best]
  const dm = b.midi - a.midi
  if (dm === 0) {same++}
  else if (Math.abs(dm) === 12) {shifted12++; shifts.push({ t: +a.t0.toFixed(2), from: a.midi, to: b.midi })}
  else {shiftedOther++; shifts.push({ t: +a.t0.toFixed(2), from: a.midi, to: b.midi })}
}
const appeared = d.blobs.length - usedB.size

// окно, где mp3-стенд показал 45→57
const win = (t0: number, t1: number) => {
  const f = (arr: any[]) => arr.filter((b) => b.t1 >= t0 && b.t0 <= t1).map((b) => `${b.t0.toFixed(2)}-${b.t1.toFixed(2)}:${b.midi}`)
  return { base: f(base.blobs), d: f(d.blobs) }
}

const res = {
  file: PCM, sr: SR, seconds: +(pcm.length / SR).toFixed(1),
  base: { frames: base.frames.length, blobs: base.blobs.length, segments: base.segments, blobsList: base.blobs },
  d: { frames: d.frames.length, blobs: d.blobs.length, segments: d.segments, blobsList: d.blobs },
  match: { same, shifted12, shiftedOther, vanished, appeared },
  shifts12: shifts.filter((s) => Math.abs(s.to - s.from) === 12).slice(0, 20),
  window_20_26: win(20, 26),
  window_crawling_94_9: win(94.9, 96.2),
}
console.log(JSON.stringify(res, null, 1))
fs.writeFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/linev2-blobs-ab.json', JSON.stringify(res, null, 1))
