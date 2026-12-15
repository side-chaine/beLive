// Spec A · MIDI -> TON -> detector. Read-only: no src/ changes.
// Gate denominator n_eff = independent tones (D 4 + F 3 = 7), fixed before run.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes, analyzePcm } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const DIR = path.resolve('team-m/zones/pitch/measure-2026-11-30')
const SR = 44100
const FRAME = 2048
const HOP = 1024
const DT = HOP / SR

function sha256(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function readWav(file: string): Float32Array {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, ch = 1, sr = SR, bits = 16
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) { pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768 }
  return pcm
}

function midiFromName(name: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + base[m[1]] + (name.includes('#') ? 1 : 0)
}

function analyzeWav(file: string) {
  const pcm = readWav(file)
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const r: any = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { residueMode: 'both' })
    raw.push({ timeSec: (off + FRAME / 2) / SR, midi: r.midi, midiF: r.midiF, depth: r.depth, amb: r.amb })
  }
  const st = stabilizeFrames(raw as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = framesToNotes(cls.rows as any) as any[]
  return {
    pcm,
    raw,
    stabilized: st,
    notes: notes.map((n: any) => ({ midi: midiFromName(n.note), note: n.note, t0: n.startSec, t1: n.endSec })),
    folds: cls.folds,
  }
}

function spans(pattern: Array<[number, number]>, start = 0) {
  const out: Array<{ midi: number; t0: number; t1: number }> = []
  let t = start
  for (const [midi, frames] of pattern) {
    const dur = frames * DT
    out.push({ midi, t0: t, t1: t + dur })
    t += dur
  }
  return out
}

const refs: Record<string, Array<{ midi: number; t0: number; t1: number }>> = {
  'D-pattern-79-67-55-79.wav': spans([[79, 8], [67, 6], [55, 6], [79, 8]]),
  'F-bth-8-2-6-8.wav': [
    { midi: 79, t0: 0, t1: 8 * DT },
    { midi: 55, t0: 10 * DT, t1: 16 * DT },
    { midi: 79, t0: 16 * DT, t1: 24 * DT },
  ],
  'E-subharmonic-soup.wav': [{ midi: 55, t0: 0, t1: 1.2 }],
  'A-near-octave-1900c.wav': [{ midi: 60, t0: 0, t1: 1.0 }, { midi: 79, t0: 1.0, t1: 2.0 }],
  'B-lock-79-67.wav': [{ midi: 79, t0: 0, t1: 0.9 }, { midi: 67, t0: 0.9, t1: 1.8 }],
  'C-gliss-05stps.wav': [
    { midi: 60, t0: 0, t1: 4 / 3 },
    { midi: 61, t0: 4 / 3, t1: 8 / 3 },
    { midi: 62, t0: 8 / 3, t1: 4 },
  ],
}

function match(ref: Array<{ midi: number; t0: number; t1: number }>, notes: any[]) {
  const used = new Set<number>()
  const pairs: Array<{ ref: any; ours: any; delta: number; overlap: number }> = []
  for (const r of ref) {
    let best: any = null
    for (let i = 0; i < notes.length; i++) {
      if (used.has(i)) continue
      const n = notes[i]
      const ov = Math.max(0, Math.min(r.t1, n.t1) - Math.max(r.t0, n.t0))
      if (ov < 0.03 || Math.abs(n.midi - r.midi) > 1) continue
      if (!best || ov > best.overlap) best = { i, o: n, ov }
    }
    if (best) {
      used.add(best.i)
      pairs.push({ ref: r, ours: best.o, delta: best.o.midi - r.midi, overlap: best.ov })
    }
  }
  return pairs
}

function quantile(xs: number[], q: number): number | null {
  if (xs.length === 0) return null
  const s = [...xs].sort((a, b) => a - b)
  const i = Math.min(s.length - 1, Math.floor(q * (s.length - 1)))
  return s[i]
}

const gateFiles = ['D-pattern-79-67-55-79.wav', 'F-bth-8-2-6-8.wav']
const auxFiles = ['A-near-octave-1900c.wav', 'B-lock-79-67.wav', 'C-gliss-05stps.wav', 'E-subharmonic-soup.wav']
const allResiduals: number[] = []
const perFile: Record<string, any> = {}
let exactCount = 0
let nEff = 0
let octaveShifts = 0

for (const file of [...gateFiles, ...auxFiles]) {
  const a = analyzeWav(path.join(DIR, file))
  const pairs = match(refs[file], a.notes)
  const residuals: number[] = []
  for (const p of pairs) {
    const seg = (p.ours.midi === null ? [] : a.stabilized.filter((f: any) => f.midi !== null && f.timeSec >= p.ours.t0 && f.timeSec <= p.ours.t1))
    for (const f of seg) {
      const refMidi = p.ref.midi
      const cents = ((f.midiF ?? f.midi) - refMidi) * 100
      residuals.push(cents)
    }
  }
  allResiduals.push(...residuals.map(Math.abs))
  const gate = gateFiles.includes(file)
  if (gate) {
    nEff += refs[file].length
    exactCount += pairs.filter((p) => p.delta === 0).length
    octaveShifts += pairs.filter((p) => Math.abs(p.delta) >= 2).length
  }
  perFile[file] = {
    refNotes: refs[file].length,
    matched: pairs.length,
    exact: pairs.filter((p) => p.delta === 0).length,
    pairs: pairs.map((p) => ({ ref: p.ref.midi, ours: p.ours.midi, delta: p.delta, overlap: +p.overlap.toFixed(4) })),
    notes: a.notes,
    p95AbsCents: quantile(residuals.map(Math.abs), 0.95),
  }
}

const holdoutDir = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const holdout: Record<string, string> = {}
for (const slug of ['crawling', 'points-of-authority', 'unforgiven-ii']) {
  const f = path.join(holdoutDir, `${slug}.pcm`)
  if (!fs.existsSync(f)) { holdout[slug] = 'MISSING'; continue }
  const b = fs.readFileSync(f)
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const notes = analyzePcm(pcm, 48000, {})
  holdout[slug] = sha256(JSON.stringify(notes))
}

const result = {
  id: 'spec-a-2026-12-01',
  harnessSha: sha256(fs.readFileSync(path.join(DIR, 'spec-a-harness.ts'))),
  nEff,
  exactCount,
  exact: nEff > 0 ? exactCount / nEff : null,
  p95AbsCents: quantile(allResiduals, 0.95),
  octaveShifts,
  canaryE: perFile['E-subharmonic-soup.wav']?.notes ?? [],
  perFile,
  holdoutNoteSha: holdout,
  gates: {
    exact: nEff > 0 && exactCount / nEff >= 0.95,
    p95: quantile(allResiduals, 0.95) !== null && quantile(allResiduals, 0.95)! <= 50,
    shift: octaveShifts === 0,
    canaryE: (perFile['E-subharmonic-soup.wav']?.notes ?? []).some((n: any) => n.midi === 55),
  },
}
fs.writeFileSync(path.join(DIR, 'spec-a-result-both.json'), JSON.stringify(result, null, 1))
console.log(JSON.stringify({ nEff, exactCount, exact: result.exact, p95: result.p95AbsCents, octaveShifts, canaryE: result.canaryE, gates: result.gates }, null, 1))
