// 007_c / Пич_о · 01.12.2026 · t11 подзадачи 2+4 · READ-ONLY
// Разводим local-support по ВРЕМЕНИ и по ОКТАВЕ + нотный вывод E/F/D/09.
// Четыре варианта правила (один шаг, до stabilizeFrames, порог r<0.02):
//   baseline      — без лифта
//   unconditional — лифт каждого кадра с r<0.02
//   supportNote   — лифт если в списке НОТ baseline уже есть уверенная нота m+12 (802: «блокирует фикс»)
//   supportTime   — лифт если в +-WINDOW есть ЛЮБОЙ кадр с r>=TH (без привязки к высоте)
//   supportOctave — лифт если в +-WINDOW есть кадр с r>=TH и midi==(m+12)+-1 (октавная привязка)
// TP/FP на нотном уровне: ref-нота совпадает если |midi-ref|<=1 и overlap>=0.03.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const DIR = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-11-30'
const PROBE_DIR = '/tmp/opencode/re/mdaw/probe'
const FRAME = 2048, HOP = 1024, TH = 0.02, WINDOW = 8
function sha256(b: Buffer | string) { return crypto.createHash('sha256').update(b).digest('hex') }
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, sr: number, hz: number) {
  if (!(hz > 20) || hz > sr / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / sr)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, sr: number, midi: number) {
  const f = hzOf(midi)
  return energyAt(frame, sr, f) / Math.max(energyAt(frame, sr, 2 * f), energyAt(frame, sr, 4 * f), 1e-12)
}
function readWav(file: string) {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, bits = 16, ch = 1, sr = 44100
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return { pcm, sr }
}
function midiFromName(n: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(n)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.includes('#') ? 1 : 0)
}
function spans(pattern: Array<[number, number]>, dt: number) {
  const out: Array<{ midi: number; t0: number; t1: number }> = []
  let t = 0
  for (const [midi, frames] of pattern) { out.push({ midi, t0: t, t1: t + frames * dt }); t += frames * dt }
  return out
}
function pipeline(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({
    midi: midiFromName(n.note), note: n.note,
    t0: +(n.startSec).toFixed(4), t1: +(n.endSec).toFixed(4),
  }))
  return { notes, folds: cls.folds }
}
function liftRows(raw: any[], variant: string, baselineNotes?: any[]) {
  if (variant === 'baseline') return raw.map((x) => ({ ...x }))
  // supportNote: «уверенная нота 55 уже есть в выходе» — проверяем НОТЫ baseline, не сырые кадры.
  const noteSupport = (midi: number, t: number) =>
    (baselineNotes ?? []).some((n: any) => Math.abs(n.midi - midi) <= 1 && n.t0 <= t + 0.05 && n.t1 >= t - 0.05)
  return raw.map((x, i) => {
    if (x.r >= TH) return { ...x }
    let support = false
    if (variant === 'unconditional') support = true
    else if (variant === 'supportNote') support = noteSupport(x.midi + 12, x.timeSec)
    else {
      for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++) {
        if (j === i) continue
        if (raw[j].r < TH) continue
        if (variant === 'supportTime') { support = true; break }
        if (variant === 'supportOctave' && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { support = true; break }
      }
    }
    if (support) return { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF }
    return { ...x }
  })
}
function matchNotes(ref: any[], ours: any[]) {
  const used = new Set<number>()
  const pairs: any[] = []
  for (const r of ref) {
    let best: any = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(r.t1, ours[i].t1) - Math.max(r.t0, ours[i].t0))
      if (ov < 0.03 || Math.abs(ours[i].midi - r.midi) > 1) continue
      if (!best || ov > best.ov) best = { i, o: ours[i], ov }
    }
    if (best) { used.add(best.i); pairs.push({ ref: r.midi, ours: best.o.midi, delta: best.o.midi - r.midi, overlap: +best.ov.toFixed(4) }) }
  }
  return { matched: pairs.length, pairs }
}

const CANARY = [
  { tag: 'E', file: path.join(DIR, 'E-subharmonic-soup.wav'), refKind: 'E' },
  { tag: 'F', file: path.join(DIR, 'F-bth-8-2-6-8.wav'), refKind: 'F' },
  { tag: 'D', file: path.join(DIR, 'D-pattern-79-67-55-79.wav'), refKind: 'D' },
  { tag: '09', file: path.join(PROBE_DIR, '09-weak-fund.wav'), refKind: '09' },
]
const VARIANTS = ['baseline', 'unconditional', 'supportNote', 'supportTime', 'supportOctave']
const result: any = { id: 'r-lift-canary-support-2026-12-01', threshold: TH, window: WINDOW, variants: VARIANTS, canary: {} }

for (const c of CANARY) {
  const { pcm, sr } = readWav(c.file)
  const dt = HOP / sr
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, sr)
    raw.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: d.midi === null ? null : rAt(fr, sr, d.midi) })
  }
  let ref: any[] = []
  if (c.refKind === 'E') ref = [{ midi: 55, t0: 0, t1: 1.2 }]
  else if (c.refKind === 'F') ref = [
    { midi: 79, t0: 0, t1: 8 * dt }, { midi: 55, t0: 10 * dt, t1: 16 * dt }, { midi: 79, t0: 16 * dt, t1: 24 * dt },
  ]
  else if (c.refKind === 'D') ref = spans([[79, 8], [67, 6], [55, 6], [79, 8]], dt)
  else if (c.refKind === '09') ref = [{ midi: 60, t0: 0, t1: (raw.length - 1) * dt }] // 09-weak-fund: truth C4/midi60 (r≈0.09, лифт дал бы C5 — ошибка)

  // baseline-ноты нужны для варианта supportNote
  const baselineNotes = pipeline(raw).notes
  const variantOut: any = {}
  for (const v of VARIANTS) {
    const lifted = liftRows(raw, v, baselineNotes)
    const liftedCount = lifted.filter((x, i) => x.midi !== raw[i].midi).length
    const p = pipeline(lifted)
    const m = matchNotes(ref, p.notes)
    variantOut[v] = { liftedFrames: liftedCount, notes: p.notes, folds: p.folds, matched: m.matched, refCount: ref.length, pairs: m.pairs }
  }
  result.canary[c.tag] = { file: c.file, wavSha: sha256(fs.readFileSync(c.file)), sr, frames: raw.length, ref, variants: variantOut }
  console.log(`\n=== ${c.tag} ref=${ref.map((r) => r.midi).join(',')} frames=${raw.length} ===`)
  for (const v of VARIANTS) {
    const o = variantOut[v]
    console.log(`  ${v.padEnd(14)} lift=${String(o.liftedFrames).padStart(3)} matched=${o.matched}/${o.refCount} notes=[${o.notes.map((n: any) => n.midi).join(',')}]`)
  }
}
result.harnessSha = sha256(fs.readFileSync(path.join(DIR, 'r-lift-canary-support.ts')))
fs.writeFileSync(path.join(DIR, 'r-lift-canary-support.json'), JSON.stringify(result, null, 1))
console.log('\nWROTE r-lift-canary-support.json', result.harnessSha)
