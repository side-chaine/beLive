// 007_c · 01.12.2026 · sub2: local-support ПО ВРЕМЕНИ vs ПО ОКТАВЕ + note-level E/F/D.
// READ-ONLY: src/ не трогаем. Реплицируем energyAt/rAt; импортируем детектор/пайплайн.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 44100, FRAME = 2048, HOP = 1024, DT = HOP / SR
const DIR = path.resolve('team-m/zones/pitch/measure-2026-11-30')
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function energyAt(fr: Float32Array, hz: number, sr = SR) {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rAt = (fr: Float32Array, m: number, sr = SR) => {
  const f = hzOf(m)
  return energyAt(fr, f, sr) / Math.max(energyAt(fr, 2 * f, sr), energyAt(fr, 4 * f, sr), 1e-12)
}
function readWav(file: string) {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, ch = 1, sr = SR, bits = 16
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
function midiFromName(name: string) {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (name.includes('#') ? 1 : 0)
}
function rawOf(file: string) {
  const { pcm, sr } = readWav(file)
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    if (d.midi === null) continue
    raw.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: +rAt(fr, d.midi, sr).toFixed(6) })
  }
  return { raw, sr }
}
function pipeline(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), note: n.note, t0: +n.startSec.toFixed(4), t1: +n.endSec.toFixed(4) }))
  return { notes, folds: cls.folds }
}
function spans(pattern: Array<[number, number]>, start = 0) {
  const out: Array<{ midi: number; t0: number; t1: number }> = []
  let t = start
  for (const [midi, frames] of pattern) { const dur = frames * DT; out.push({ midi, t0: +t.toFixed(4), t1: +(t + dur).toFixed(4) }); t += dur }
  return out
}
const refs: Record<string, Array<{ midi: number; t0: number; t1: number }>> = {
  'D-pattern-79-67-55-79.wav': spans([[79, 8], [67, 6], [55, 6], [79, 8]]),
  'F-bth-8-2-6-8.wav': [{ midi: 79, t0: 0, t1: 8 * DT }, { midi: 55, t0: 10 * DT, t1: 16 * DT }, { midi: 79, t0: 16 * DT, t1: 24 * DT }],
  'E-subharmonic-soup.wav': [{ midi: 55, t0: 0, t1: 1.2 }],
  'B-lock-79-67.wav': [{ midi: 79, t0: 0, t1: 0.9 }, { midi: 67, t0: 0.9, t1: 1.8 }],
  'A-near-octave-1900c.wav': [{ midi: 60, t0: 0, t1: 1.0 }, { midi: 79, t0: 1.0, t1: 2.0 }],
}
function match(ref: Array<{ midi: number; t0: number; t1: number }>, notes: any[]) {
  const used = new Set<number>(), pairs: any[] = []
  for (const r of ref) {
    let best: any = null
    for (let i = 0; i < notes.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(r.t1, notes[i].t1) - Math.max(r.t0, notes[i].t0))
      if (ov < 0.03 || Math.abs(notes[i].midi - r.midi) > 1) continue
      if (!best || ov > best.ov) best = { i, o: notes[i], ov }
    }
    if (best) { used.add(best.i); pairs.push({ ref: r.midi, ours: best.o.midi, delta: best.o.midi - r.midi, overlap: +best.ov.toFixed(4) }) }
  }
  return { matched: pairs.length, exact: pairs.filter((p) => p.delta === 0).length, shifts: pairs.filter((p) => Math.abs(p.delta) >= 2).length, pairs }
}

const TH = 0.02, WINDOW = 8  // из драфта r-live-all-support.ts:8
type Variant = 'base' | 'lift-plain' | 'lift-time' | 'lift-oct-note'
function liftRows(raw: any[], variant: Variant) {
  if (variant === 'base') return raw.map((x) => ({ ...x }))
  if (variant === 'lift-plain') return raw.map((x) => x.r < TH ? { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF } : { ...x })
  // (b) «по времени»: кадр-сосед в окне ±8 с r>=TH И октавной привязкой (драфт :76-84)
  if (variant === 'lift-time') return raw.map((x, i) => {
    let support = false
    for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++) {
      if (j !== i && raw[j].r >= TH && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { support = true; break }
    }
    return (x.r < TH && support) ? { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF } : { ...x }
  })
  // (a) «по октаве»: в ВЫХОДЕ уже есть уверенная нота midi+12 (spec a) -> НЕ поднимать
  // Реализация: строим базовый output-notes, и поднимаем кадр только если там НЕТ ноты midi+12.
  const baseNotes = pipeline(raw).notes
  const hasOutput = (m: number, t: number) => baseNotes.some((n) => n.midi === m && n.t0 - DT <= t && t <= n.t1 + DT)
  return raw.map((x) => (x.r < TH && !hasOutput(x.midi + 12, x.timeSec))
    ? { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF } : { ...x })
}

const files = ['D-pattern-79-67-55-79.wav', 'F-bth-8-2-6-8.wav', 'E-subharmonic-soup.wav', 'A-near-octave-1900c.wav', 'B-lock-79-67.wav']
const out: Record<string, any> = {}
for (const file of files) {
  const { raw, sr } = rawOf(path.join(DIR, file))
  const per: Record<string, any> = {}
  for (const v of ['base', 'lift-plain', 'lift-time', 'lift-oct-note'] as Variant[]) {
    const lifted = liftRows(raw, v)
    const p = pipeline(lifted)
    const ma = match(refs[file], p.notes)
    per[v] = {
      liftFrames: lifted.filter((r, i) => r.midi !== raw[i].midi).length,
      notes: p.notes, folds: p.folds, match: ma.matched, exact: ma.exact, shifts: ma.shifts, pairs: ma.pairs,
    }
  }
  out[file] = { sr, rawFrames: raw.length, variants: per }
  const e55 = (v: string) => per[v].notes.filter((n: any) => n.midi === 55).length
  console.log(`${file.padEnd(30)} base(E/G3 notes=${e55('base')}) plain=${e55('lift-plain')} time=${e55('lift-time')} oct-note=${e55('lift-oct-note')} | D exact base=${per.base.exact} time=${per['lift-time'].exact} oct=${per['lift-oct-note'].exact}`)
}

// E canary: Presence midi 55 в выходе — главный критерий 802 §1
const e = out['E-subharmonic-soup.wav'].variants
const verdict = {
  canaryE: {
    base: e.base.notes.filter((n: any) => n.midi === 55).length,
    'lift-plain': e['lift-plain'].notes.filter((n: any) => n.midi === 55).length,
    'lift-time': e['lift-time'].notes.filter((n: any) => n.midi === 55).length,
    'lift-oct-note': e['lift-oct-note'].notes.filter((n: any) => n.midi === 55).length,
  },
  cascadeD: {
    base: { notes: out['D-pattern-79-67-55-79.wav'].variants.base.notes.map((n: any) => n.midi), exact: out['D-pattern-79-67-55-79.wav'].variants.base.exact },
    'lift-time': { notes: out['D-pattern-79-67-55-79.wav'].variants['lift-time'].notes.map((n: any) => n.midi), exact: out['D-pattern-79-67-55-79.wav'].variants['lift-time'].exact },
    'lift-oct-note': { notes: out['D-pattern-79-67-55-79.wav'].variants['lift-oct-note'].notes.map((n: any) => n.midi), exact: out['D-pattern-79-67-55-79.wav'].variants['lift-oct-note'].exact },
  },
}
console.log('\n=== ВЕРДИКТ ===\n' + JSON.stringify(verdict, null, 1))
const result = { id: 'sub2-local-support-2026-12-01', generatedAt: new Date().toISOString(), harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub2-local-support.ts'))), th: TH, window: WINDOW, files: out, verdict }
const p = path.join(OUT, 'sub2-local-support.json')
fs.writeFileSync(p, JSON.stringify(result, null, 1))
console.log(`SHA(JSON)=${sha256(fs.readFileSync(p))} -> ${p}`)
