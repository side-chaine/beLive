// 007_c · 01.12.2026 · sub2b: адверсариальная проверка local-support —
// добавляем БЛОКИРУЮЩУЮ интерпретацию «сырой кадр midi+12 уже есть» (возражение Пич_о)
// и sweep сдвига D, чтобы понять, чинит ли r-правило каскад 79→67→55→79.
// READ-ONLY; src/ не трогаем.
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
function rawOf(pcm: Float32Array, sr: number, prefixSec = 0) {
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    if (d.midi === null) continue
    raw.push({ timeSec: +(prefixSec + (off + FRAME / 2) / sr).toFixed(6), midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: +rAt(fr, d.midi, sr).toFixed(6) })
  }
  return raw
}
function pipeline(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), t0: +n.startSec.toFixed(4), t1: +n.endSec.toFixed(4) }))
  return { notes, folds: cls.folds }
}
const TH = 0.02, WINDOW = 8
type Variant = 'base' | 'plain' | 'time' | 'octOutput' | 'octRawBlock'
function lift(raw: any[], v: Variant) {
  if (v === 'base') return raw.map((x) => ({ ...x }))
  const doLift = (x: any) => ({ ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF })
  if (v === 'plain') return raw.map((x) => x.r < TH ? doLift(x) : { ...x })
  if (v === 'time') return raw.map((x, i) => {
    let sup = false
    for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++)
      if (j !== i && raw[j].r >= TH && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { sup = true; break }
    return x.r < TH && sup ? doLift(x) : { ...x }
  })
  if (v === 'octOutput') {
    const outNotes = pipeline(raw).notes
    return raw.map((x) => x.r < TH && !outNotes.some((n) => n.midi === x.midi + 12 && n.t0 - DT <= x.timeSec && x.timeSec <= n.t1 + DT) ? doLift(x) : { ...x })
  }
  // БЛОКИРУЮЩАЯ формулировка Пич_о: сырой кадр midi+12 уже есть где-то в raw → не поднимать
  const rawMidis = new Set(raw.map((x) => x.midi))
  return raw.map((x) => x.r < TH && !rawMidis.has(x.midi + 12) ? doLift(x) : { ...x })
}
const variants: Variant[] = ['base', 'plain', 'time', 'octOutput', 'octRawBlock']

// === 1. E canary: какая формулировка блокирует? ===
const eWav = readWav(path.join(DIR, 'E-subharmonic-soup.wav'))
const eRaw = rawOf(eWav.pcm, eWav.sr)
const raw43 = eRaw.filter((x) => x.midi === 43).length, raw55 = eRaw.filter((x) => x.midi === 55).length
const eRes: Record<string, any> = {}
for (const v of variants) {
  const lifted = lift(eRaw, v), p = pipeline(lifted)
  eRes[v] = { liftFrames: lifted.filter((r, i) => r.midi !== eRaw[i].midi).length, notes: p.notes, g3: p.notes.filter((n: any) => n.midi === 55).length }
}
console.log(`E raw: midi43=${raw43} midi55=${raw55} всего=${eRaw.length}`)
for (const v of variants) console.log(`  ${v.padEnd(12)} lift=${String(eRes[v].liftFrames).padStart(2)} G3 notes=${eRes[v].g3} midis=${[...new Set(eRes[v].notes.map((n: any) => n.midi))]}`)

// === 2. Sweep D: где теряется G4 и помогает ли r-правило ===
const dWav = readWav(path.join(DIR, 'D-pattern-79-67-55-79.wav'))
const seqs: any[] = []
for (let delayMs = 0; delayMs <= 22; delayMs++) {
  const prefix = Math.round(delayMs / 1000 * SR)
  const padded = new Float32Array(prefix + dWav.pcm.length)
  padded.set(dWav.pcm, prefix)
  const raw = rawOf(padded, SR)
  const per: Record<string, any> = {}
  for (const v of variants) {
    const p = pipeline(lift(raw, v))
    const midis = p.notes.map((n: any) => n.midi)
    per[v] = { n: midis.length, midis, g4: midis.filter((m: number) => m === 67).length }
  }
  seqs.push({ delayMs, per })
}
console.log('\n=== D sweep: δ(ms) → base/ plain/ time/ octOutput/ octRawBlock : ноти (G4=? ) ===')
for (const s of seqs) {
  const fmt = (v: string) => `${s.per[v].n}/${s.per[v].g4}`
  console.log(`  δ=${String(s.delayMs).padStart(2)}  base=${fmt('base')} plain=${fmt('plain')} time=${fmt('time')} octOut=${fmt('octOutput')} octRaw=${fmt('octRawBlock')}  base=[${s.per.base.midis}]`)
}

const verdict = {
  eRawMidis: { midi43: raw43, midi55: raw55 },
  eCanaryG3: Object.fromEntries(variants.map((v) => [v, eRes[v].g3])),
  dG4ByDelay: Object.fromEntries(seqs.map((s) => [s.delayMs, Object.fromEntries(variants.map((v) => [v, s.per[v].g4]))])),
  dFull4ByDelay: Object.fromEntries(seqs.map((s) => [s.delayMs, Object.fromEntries(variants.map((v) => [v, s.per[v].n === 4 && s.per[v].g4 === 1]))])),
}
const result = { id: 'sub2b-support-adversarial-2026-12-01', generatedAt: new Date().toISOString(), harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub2b-support-adversarial.ts'))), th: TH, window: WINDOW, eVariants: eRes, dSweep: seqs, verdict }
const p = path.join(OUT, 'sub2b-support-adversarial.json')
fs.writeFileSync(p, JSON.stringify(result, null, 1))
console.log(`\nSHA(JSON)=${sha256(fs.readFileSync(p))} -> ${p}`)
