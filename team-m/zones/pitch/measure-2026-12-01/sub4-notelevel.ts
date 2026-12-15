// 007_c · 01.12.2026 · sub4: NOTE-LEVEL вывод для E/F/D после правила.
// READ-ONLY: src/ не трогаем. Не только счётчики кадров — реальные ноты после
// stabilizeFrames + classifyOctFragments + framesToNotes.
// Варианты: baseline / lift01 (θ=0.01, выбран pre-reg) / lift02 (θ=0.02, правило под тестом)
//           / support-frame (θ=0.02 + октавная привязка ±8 кадров, драфт 802).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const DIR = path.resolve('team-m/zones/pitch/measure-2026-11-30')
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')
const hzOf = (m: number) => 440 * 440 ** 0 * Math.pow(2, (m - 69) / 12) // = 440*2^((m-69)/12)

function readWav(file: string) {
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
function energyAt(fr: Float32Array, hz: number, sr: number) {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rAt = (fr: Float32Array, m: number, sr: number) => {
  const f = hzOf(m)
  return energyAt(fr, f, sr) / Math.max(energyAt(fr, 2 * f, sr), energyAt(fr, 4 * f, sr), 1e-12)
}
function midiFromName(name: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (name.includes('#') ? 1 : 0)
}
const SR_USE = 44100, FRAME = 2048, HOP = 1024, WINDOW = 8
function rawOf(pcm: Float32Array, sr: number) {
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    if (d.midi === null) continue
    raw.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: +rAt(fr, d.midi, sr).toFixed(4) })
  }
  return raw
}
function noteList(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  return (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({
    midi: midiFromName(n.note), note: n.note,
    t0: +n.startSec.toFixed(3), t1: +n.endSec.toFixed(3),
  }))
}
type Mode = 'baseline' | 'lift01' | 'lift02' | 'support-frame'
function lift(raw: any[], mode: Mode) {
  if (mode === 'baseline') return raw.map((x) => ({ ...x }))
  const th = mode === 'lift01' ? 0.01 : 0.02
  const doLift = (x: any) => ({ ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF })
  if (mode === 'lift01' || mode === 'lift02') return raw.map((x) => (x.r < th ? doLift(x) : { ...x }))
  // support-frame: θ=0.02 + октавная привязка ±8 кадров (дословно драфт 802)
  return raw.map((x, i) => {
    let sup = false
    for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++)
      if (j !== i && raw[j].r >= 0.02 && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { sup = true; break }
    return x.r < 0.02 && sup ? doLift(x) : { ...x }
  })
}
const MODES: Mode[] = ['baseline', 'lift01', 'lift02', 'support-frame']
// Референсы (как в sub2-support-interpretations.ts:66-77).
const refs: Record<string, number[]> = {
  'E-subharmonic-soup.wav': [55, 55, 55, 55, 55],   // 5 нот G3 — canary
  'F-bth-8-2-6-8.wav': [79, 55, 79],                // BTH: 55 между двумя 79
  'D-pattern-79-67-55-79.wav': [79, 67, 55, 79],    // каскад
}
const files = ['E-subharmonic-soup.wav', 'F-bth-8-2-6-8.wav', 'D-pattern-79-67-55-79.wav']
const out: any = {}
for (const file of files) {
  const { pcm, sr } = readWav(path.join(DIR, file))
  const raw = rawOf(pcm, sr)
  const per: any = {}
  for (const mode of MODES) {
    const notes = noteList(lift(raw, mode))
    const midis = notes.map((n) => n.midi)
    const ref = refs[file]
    // exact: по Number.of нот и совпадению midi в порядке (для D и E),
    //       для F — presence 55.
    const exactOrdered = midis.length === ref.length && midis.every((m, i) => m === ref[i])
    per[mode] = {
      liftedFrames: lift(raw, mode).filter((r, i) => r.midi !== raw[i].midi).length,
      notes, midis,
      exactOrdered,
      canary55: midis.filter((m) => m === 55).length,
    }
  }
  out[file] = { frames: raw.length, ref: refs[file], modes: per }
  console.log(`\n${file} (${raw.length} кадров, ref=${refs[file]})`)
  for (const mode of MODES)
    console.log(`  ${mode.padEnd(15)} lift=${String(per[mode].liftedFrames).padStart(2)} midis=[${per[mode].midis}] exact=${per[mode].exactOrdered} G3=${per[mode].canary55}`)
}

const verdict = {
  E_canaryG3: Object.fromEntries(MODES.map((m) => [m, out['E-subharmonic-soup.wav'].modes[m].canary55])),
  F_has55: Object.fromEntries(MODES.map((m) => [m, out['F-bth-8-2-6-8.wav'].modes[m].midis.includes(55)])),
  D_exact: Object.fromEntries(MODES.map((m) => [m, out['D-pattern-79-67-55-79.wav'].modes[m].exactOrdered])),
}
console.log('\n=== VERDICT ===', JSON.stringify(verdict))
const result = {
  id: 'sub4-notelevel-2026-12-01', generatedAt: new Date().toISOString(),
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub4-notelevel.ts'))),
  sr: SR_USE, frame: FRAME, hop: HOP, window: WINDOW,
  modes: MODES, files: out, verdict,
}
const p = path.join(OUT, 'sub4-notelevel.json')
fs.writeFileSync(p, JSON.stringify(result, null, 1))
console.log(`SHA(JSON)=${sha256(fs.readFileSync(p))} -> ${p}`)
