// Phase 1 integration measurement · 702 · 01.12.2026 · READ-ONLY.
// No src/ changes. Four branches on BTH, real scream, pi quantiles, E/D/F after
// the full pipeline. Theta note-level gate is reused from sub-corpus-theta.json.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi as detectLegacy, stabilizeFrames, framesToNotes, midiToName } from '../../../../../src/sandbox702/upcoming-notes'
import { detectFrameMidi as detectBoth } from './upcoming-notes-both'
import { applySubharmonicLift } from '../../../../../src/sandbox702/pitch/subharmonic-lift'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { smoothDisplayRows } from '../../../../../src/components/pitchviz/a8-raw-source'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'

const HERE = path.resolve('team-m/zones/pitch/measure-2026-12-01/phase1')
const BASE = path.resolve('team-m/zones/pitch/measure-2026-11-30')
const PCM_DIR = path.resolve('team-m/PICHZ-RUN/pcm')
const REF_DIR = path.resolve('team-m/PITCH-BENCH/refs')
const FRAME = 2048, HOP = 1024, SR = 48000, PI_DOWN = 28.9

const sha256 = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex')
const quant = (a: number[], p: number) => {
  if (!a.length) return NaN
  const s = [...a].sort((x, y) => x - y)
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]
}
const desc = (a: number[]) => ({ n: a.length, min: quant(a, 0), p10: quant(a, .1), med: quant(a, .5), p90: quant(a, .9), max: quant(a, 1) })

function readPcm(file: string, sr = SR): Float32Array {
  const b = fs.readFileSync(file)
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}
function readWav(file: string): { pcm: Float32Array; sr: number } {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, ch = 1, sr = 44100, bits = 16
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4), size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return { pcm, sr }
}
function hann(x: Float32Array): Float32Array {
  const n = x.length, o = new Float32Array(n)
  for (let i = 0; i < n; i++) o[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))
  return o
}
function goertzel(x: Float32Array, sr: number, hz: number): number {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < x.length; i++) { const s0 = x[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / x.length
}
function prom(win: Float32Array, sr: number, hz: number): number {
  const bin = sr / win.length, p: number[] = []
  for (const m of [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25]) p.push(goertzel(win, sr, hz + m * bin))
  p.sort((a, b) => a - b)
  return goertzel(win, sr, hz) / Math.max((p[2] + p[3]) / 2, 1e-12)
}
function frameAt(pcm: Float32Array, timeSec: number, sr = SR): Float32Array | null {
  const off = Math.round(timeSec * sr - FRAME / 2)
  if (off < 0 || off + FRAME > pcm.length) return null
  return pcm.subarray(off, off + FRAME)
}
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function detectRows(pcm: Float32Array, mode: 'legacy' | 'both', sr = SR): any[] {
  const out: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const f = pcm.subarray(off, off + FRAME)
    const d: any = mode === 'both' ? detectBoth(f, sr, { residueMode: 'both' } as any) : detectLegacy(f, sr)
    if (d.midi === null) continue
    out.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  return out
}
function applyDescent(rows: any[], pcm: Float32Array, sr = SR): { rows: any[]; dropped: number } {
  let dropped = 0
  const out = rows.map((r) => {
    if (r.midi == null || r.depth > 0.5) return { ...r }
    const g = hzOf(r.midi)
    if (g / 2 < 60) return { ...r }
    const f = frameAt(pcm, r.timeSec, sr)
    if (!f) return { ...r }
    const w = hann(f)
    const pLow = prom(w, sr, g / 2), pThird = prom(w, sr, 1.5 * g)
    if (Math.min(pLow, pThird) < PI_DOWN) return { ...r }
    dropped++
    return { ...r, midi: r.midi - 12, midiF: typeof r.midiF === 'number' ? r.midiF - 12 : r.midiF, octProven: true }
  })
  return { rows: out, dropped }
}
function blobsOf(rows: any[]): { blobs: any[]; frames: number; segments: number } {
  const smoothed = smoothDisplayRows(rows as any) as any[]
  const frames = smoothed.map((r) => ({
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
  return {
    frames: frames.length, segments: contour.segments.length,
    blobs: contour.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) })),
  }
}
function chain(rows: any[]) {
  const st = stabilizeFrames(rows as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: 1024 / 44100, glissMinStPerSec: 0.5 } as any) as any
  const b = blobsOf(cls.rows as any[])
  return { ...b, folds: cls.folds, classified: cls.rows.length }
}

const REF = JSON.parse(fs.readFileSync(path.join(HERE, 'bth-melody.json'), 'utf8')).notes as any[]
const SECTIONS: Array<[string, number, number]> = [
  ['Verse 1', 20.05, 38.66], ['Pre-Chorus 1', 38.66, 47.94], ['Chorus 1', 47.94, 77.61],
  ['Verse 2', 77.61, 96.18], ['Pre-Chorus 2', 96.18, 105.50], ['Chorus 2', 105.50, 130.66],
  ['Bridge', 130.66, 148.65], ['Chorus 3', 148.65, 196.00],
]
const SHIFT = -0.05
const overlap = (a: any, b: any) => Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))
function sectionTable(blobs: any[]) {
  const rows: any[] = []
  const total: any = { ref: 0, ours: 0, exact: 0, up: 0, down: 0, other: 0, missed: 0 }
  for (const [name, t0, t1] of SECTIONS) {
    const ref = REF.filter((r) => t0 - .4 <= r.t0 && r.t0 < t1)
    const ours = blobs.filter((o) => t0 - .4 <= o.t0 && o.t0 < t1)
    const used = new Set<number>()
    const c: any = { section: name, ref: ref.length, ours: ours.length, exact: 0, up: 0, down: 0, other: 0, missed: 0 }
    for (const r of ref) {
      let best = -1, bestOv = 0
      for (let i = 0; i < ours.length; i++) {
        if (used.has(i)) continue
        const w = overlap({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT }, ours[i])
        if (w > bestOv) { best = i; bestOv = w }
      }
      if (best < 0 || bestOv < .25 * Math.max(.02, r.t1 - r.t0)) { c.missed++; continue }
      used.add(best)
      const d = ours[best].midi - r.midi
      if (Math.abs(d) <= 1) c.exact++
      else if (d === 12) c.up++
      else if (d === -12) c.down++
      else c.other++
    }
    for (const k of ['ref', 'ours', 'exact', 'up', 'down', 'other', 'missed']) total[k] += c[k]
    rows.push(c)
  }
  return { rows, total }
}

const bth = readPcm(path.join(PCM_DIR, 'breaking-the-habit.pcm'))
const rowsLegacy = detectRows(bth, 'legacy')
const rowsBoth = detectRows(bth, 'both')
const subLegacy = applySubharmonicLift(rowsLegacy, bth, SR, FRAME)
const subBoth = applySubharmonicLift(rowsBoth, bth, SR, FRAME)
const descent = applyDescent(rowsBoth, bth, SR)
const subDesc = applySubharmonicLift(descent.rows, bth, SR, FRAME)

const branches: Record<string, any> = {}
for (const [name, rows, telemetry] of [
  ['base', rowsLegacy, null],
  ['legacySub', subLegacy.rows, { lifted: subLegacy.lifted, abstained: subLegacy.abstained, reasons: subLegacy.reasons }],
  ['both', rowsBoth, null],
  ['bothSub', subBoth.rows, { lifted: subBoth.lifted, abstained: subBoth.abstained, reasons: subBoth.reasons }],
  ['bothSubDesc', subDesc.rows, { dropped: descent.dropped, lifted: subDesc.lifted, abstained: subDesc.abstained }],
] as Array<[string, any[], any]>) {
  const c = chain(rows)
  branches[name] = { ...sectionTable(c.blobs), blobs: c.blobs.length, segments: c.segments, folds: c.folds, telemetry }
  fs.writeFileSync(path.join(HERE, `blobs-${name}.json`), JSON.stringify({ base: { blobsList: c.blobs } }))
}

function spectralStats(pcm: Float32Array, t0: number, t1: number, sr = SR) {
  const rc: number[] = [], up: number[] = [], down: number[] = []
  let frames = 0
  for (let off = Math.round(t0 * sr); off + FRAME <= Math.round(t1 * sr); off += HOP) {
    const d: any = detectLegacy(pcm.subarray(off, off + FRAME), sr)
    if (d.midi == null || d.depth > 0.5) continue
    const g = hzOf(d.midi)
    const w = hann(pcm.subarray(off, off + FRAME))
    const e = [1, 2, 3, 4, 5, 6].map((k) => goertzel(w, sr, k * g))
    const odd = e[0] + e[2] + e[4], even = e[1] + e[3] + e[5]
    rc.push(odd / Math.max(even, 1e-12))
    up.push(Math.max(prom(w, sr, g), prom(w, sr, 3 * g)))
    if (g / 2 >= 60) down.push(Math.min(prom(w, sr, g / 2), prom(w, sr, 1.5 * g)))
    frames++
  }
  return { frames, rC: desc(rc), maxP: desc(up), minPLower: desc(down) }
}
const crawling = readPcm(path.join(PCM_DIR, 'crawling.pcm'))
const scream = spectralStats(crawling, 94.9, 96.2)
const bridge = spectralStats(bth, 130.66, 148.65)

const pDownUp: number[] = [], pDownRest: number[] = [], pUpGhost: number[] = [], pUpRest: number[] = []
const classCounts: any = { exact: 0, down: 0, up: 0, other: 0, noref: 0 }
for (const r of rowsBoth) {
  const t = r.timeSec + SHIFT
  let ref: any = null
  for (const x of REF) if (t >= x.t0 && t <= x.t1) { ref = x; break }
  if (!ref) { classCounts.noref++; continue }
  const y = r.midi - ref.midi
  const cls = Math.abs(y) <= 1 ? 'exact' : (y === -12 || y === -11 || y === -13) ? 'down' : (y === 12 || y === 11 || y === 13) ? 'up' : 'other'
  classCounts[cls]++
  const f = frameAt(bth, r.timeSec)
  if (!f) continue
  const g = hzOf(r.midi), w = hann(f)
  const downStat = g / 2 >= 60 ? Math.min(prom(w, SR, g / 2), prom(w, SR, 1.5 * g)) : 0
  const upStat = Math.max(prom(w, SR, g), prom(w, SR, 3 * g))
  if (cls === 'up') pDownUp.push(downStat)
  else if (cls === 'exact' || cls === 'down') pDownRest.push(downStat)
  if (cls === 'down') pUpGhost.push(upStat)
  else if (cls === 'exact') pUpRest.push(upStat)
}

function pipelineNotes(file: string, mode: 'legacy' | 'both') {
  const { pcm, sr } = readWav(path.join(BASE, file))
  const raw = detectRows(pcm, mode, sr)
  const st = stabilizeFrames(raw as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n) => midiToName(n.midi))
  const counts: Record<string, number> = {}
  for (const n of notes) counts[n] = (counts[n] ?? 0) + 1
  return { frames: raw.length, notes, counts, folds: cls.folds }
}
const synthetic: Record<string, any> = {}
for (const f of ['A-near-octave-1900c.wav', 'B-lock-79-67.wav', 'C-gliss-05stps.wav', 'D-pattern-79-67-55-79.wav', 'E-subharmonic-soup.wav', 'F-bth-8-2-6-8.wav']) {
  synthetic[f] = { legacy: pipelineNotes(f, 'legacy'), both: pipelineNotes(f, 'both') }
}
const thetaGate = JSON.parse(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub-corpus-theta.json'), 'utf8')).gate

const result = {
  id: 'phase1-integrated-2026-12-01',
  harnessSha: sha256(fs.readFileSync(path.join(HERE, 'phase1-integrated.ts'))),
  patchedDetectorSha: sha256(fs.readFileSync(path.join(HERE, 'upcoming-notes-both.ts'))),
  srcSha: sha256(fs.readFileSync(path.resolve('src/sandbox702/upcoming-notes.ts'))),
  refSha: sha256(fs.readFileSync(path.join(HERE, 'bth-melody.json'))),
  pcmSha: sha256(fs.readFileSync(path.join(PCM_DIR, 'breaking-the-habit.pcm'))),
  rows: { legacy: rowsLegacy.length, both: rowsBoth.length },
  branches,
  scream,
  bridge,
  pi: { classCounts, descentUp: desc(pDownUp), descentRest: desc(pDownRest), liftGhost: desc(pUpGhost), liftCorrect: desc(pUpRest) },
  synthetic,
  thetaGate,
}
const out = path.join(HERE, 'phase1-integrated.json')
fs.writeFileSync(out, JSON.stringify(result, null, 1))
console.log('written', out)
console.log(JSON.stringify({
  branches: Object.fromEntries(Object.entries(branches).map(([k, v]: any) => [k, { exact: v.total.exact, down: v.total.down, up: v.total.up, segments: v.segments }])),
  scream: { rC: scream.rC.med, maxP: scream.maxP.med },
  pi: { descentUpMin: result.pi.descentUp.min, descentRestMax: result.pi.descentRest.max, liftGhostMax: result.pi.liftGhost.max, liftCorrectMin: result.pi.liftCorrect.min },
  synthetic: Object.fromEntries(Object.entries(synthetic).map(([k, v]: any) => [k.slice(0, 1), { legacy: v.legacy.counts, both: v.both.counts }])),
}, null, 1))
