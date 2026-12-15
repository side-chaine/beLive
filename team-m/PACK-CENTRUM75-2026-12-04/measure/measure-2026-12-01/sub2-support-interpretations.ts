// 007_c (Пич_о) · 01.12.2026 · sub2: local-support — ДВЕ интерпретации, числами.
// READ-ONLY: src/ не трогаем, импортируем пайплайн как есть.
// (a) support ПО НОТЕ: в ВЫХОДЕ базового пайплайна уже есть уверенная нота midi+12
//     с временным перекрытием этого кадра → НЕ поднимать.
// (b) support ПО КАДРУ: в сырых кадрах ±8 есть r>=0.02 и |midi_j-(midi_i+12)|<=1
//     (дословно драфт r-live-all-support.ts:76-84) → поднимать.
// Метрики: E = наличие ноты midi 55 в выходе; D = exact 79→67→55→79;
//          p95 |cents|, octaveShifts — по протоколу spec-a-harness.ts:89-113.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const DIR = path.resolve('team-m/zones/pitch/measure-2026-11-30')
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const SR = 44100, FRAME = 2048, HOP = 1024, DT = HOP / SR
const TH = 0.02, WINDOW = 8
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function energyAt(fr: Float32Array, hz: number): number {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rAt = (fr: Float32Array, m: number) => {
  const f = hzOf(m)
  return energyAt(fr, f) / Math.max(energyAt(fr, 2 * f), energyAt(fr, 4 * f), 1e-12)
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
  return pcm
}
function midiFromName(name: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (name.includes('#') ? 1 : 0)
}
function pipeline(rows: any[]) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({
    midi: midiFromName(n.note), t0: n.startSec, t1: n.endSec,
  }))
  return { rows: st, notes }
}
function spans(pattern: Array<[number, number]>) {
  const out: Array<{ midi: number; t0: number; t1: number }> = []
  let t = 0
  for (const [midi, frames] of pattern) { out.push({ midi, t0: t, t1: t + frames * DT }); t += frames * DT }
  return out
}
const refs: Record<string, Array<{ midi: number; t0: number; t1: number }>> = {
  'D-pattern-79-67-55-79.wav': spans([[79, 8], [67, 6], [55, 6], [79, 8]]),
  'F-bth-8-2-6-8.wav': [
    { midi: 79, t0: 0, t1: 8 * DT }, { midi: 55, t0: 10 * DT, t1: 16 * DT }, { midi: 79, t0: 16 * DT, t1: 24 * DT },
  ],
  'E-subharmonic-soup.wav': [{ midi: 55, t0: 0, t1: 1.2 }],
  'A-near-octave-1900c.wav': [{ midi: 60, t0: 0, t1: 1.0 }, { midi: 79, t0: 1.0, t1: 2.0 }],
  'B-lock-79-67.wav': [{ midi: 79, t0: 0, t1: 0.9 }, { midi: 67, t0: 0.9, t1: 1.8 }],
  'C-gliss-05stps.wav': [
    { midi: 60, t0: 0, t1: 4 / 3 }, { midi: 61, t0: 4 / 3, t1: 8 / 3 }, { midi: 62, t0: 8 / 3, t1: 4 },
  ],
}
function match(ref: Array<{ midi: number; t0: number; t1: number }>, notes: any[], st: any[]) {
  const used = new Set<number>()
  const pairs: any[] = []
  const cents: number[] = []
  for (const r of ref) {
    let best: any = null
    for (let i = 0; i < notes.length; i++) {
      if (used.has(i)) continue
      const n = notes[i]
      const ov = Math.max(0, Math.min(r.t1, n.t1) - Math.max(r.t0, n.t0))
      if (ov < 0.03 || Math.abs(n.midi - r.midi) > 1) continue
      if (!best || ov > best.ov) best = { i, n, ov }
    }
    if (best) {
      used.add(best.i)
      pairs.push({ ref: r.midi, ours: best.n.midi, delta: best.n.midi - r.midi, overlap: +best.ov.toFixed(4) })
      const seg = st.filter((f: any) => f.midi !== null && f.timeSec >= best.n.t0 && f.timeSec <= best.n.t1)
      for (const f of seg) cents.push(Math.abs((f.midiF ?? f.midi) - r.midi) * 100)
    }
  }
  const s = cents.sort((a, b) => a - b)
  const p95 = s.length ? +s[Math.min(s.length - 1, Math.floor(0.95 * (s.length - 1)))].toFixed(3) : null
  return {
    refNotes: ref.length, matched: pairs.length,
    exact: pairs.filter((p) => p.delta === 0).length,
    octaveShifts: pairs.filter((p) => Math.abs(p.delta) >= 2).length,
    p95AbsCents: p95, pairs,
  }
}

const MODES = ['baseline', 'naive', 'support-note', 'support-frame'] as const
type Mode = typeof MODES[number]
const files = ['D-pattern-79-67-55-79.wav', 'F-bth-8-2-6-8.wav', 'E-subharmonic-soup.wav',
  'A-near-octave-1900c.wav', 'B-lock-79-67.wav', 'C-gliss-05stps.wav']
const out: Record<string, any> = {}
for (const file of files) {
  const pcm = readWav(path.join(DIR, file))
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    raw.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: rAt(fr, d.midi) })
  }
  const base = pipeline(raw)
  const perMode: Record<string, any> = {}
  for (const mode of MODES) {
    let rows: any[]
    if (mode === 'baseline') rows = raw
    else if (mode === 'naive') {
      rows = raw.map((x) => x.r < TH
        ? { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF }
        : { ...x })
    } else if (mode === 'support-note') {
      // (a) поддержка по ВЫХОДУ: в базовых нотах уже есть midi+12, перекрывающий кадр.
      rows = raw.map((x) => {
        if (x.r >= TH) return { ...x }
        const held = base.notes.some((n: any) => n.midi === x.midi + 12 && n.t0 <= x.timeSec && x.timeSec < n.t1)
        if (held) return { ...x }
        return { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF }
      })
    } else {
      // (b) поддержка по СЫРЫМ КАДРАМ ±8 (дословно драфт r-live-all-support.ts:76-84).
      rows = raw.map((x, i) => {
        let support = false
        for (let j = Math.max(0, i - WINDOW); j <= Math.min(raw.length - 1, i + WINDOW); j++) {
          if (j === i) continue
          if (raw[j].r >= TH && Math.abs(raw[j].midi - (x.midi + 12)) <= 1) { support = true; break }
        }
        if (x.r < TH && support) return { ...x, midi: x.midi + 12, midiF: typeof x.midiF === 'number' ? x.midiF + 12 : x.midiF }
        return { ...x }
      })
    }
    const p = pipeline(rows)
    const m = match(refs[file], p.notes, p.rows)
    const lifted = rows.filter((r: any, i: number) => raw[i].midi !== r.midi).length
    perMode[mode] = {
      lifted, notes: p.notes.length,
      canary55: p.notes.filter((n: any) => n.midi === 55).length,
      ...m,
    }
  }
  out[file] = {
    frames: raw.length,
    baseCanary55: base.notes.filter((n: any) => n.midi === 55).length,
    modes: perMode,
  }
  console.log(file.padEnd(30), MODES.map((m) => `${m}:lift=${perMode[m].lifted}/E=${perMode[m].canary55}/D=${perMode[m].exact}/${perMode[m].p95}c`).join('  '))
}

const gateD = (m: any) => m.exact === 4 && m.octaveShifts === 0
const gateE = (m: any) => m.canary55 > 0
const result = {
  id: 'sub2-support-interpretations-2026-12-01', generatedAt: new Date().toISOString(),
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub2-support-interpretations.ts'))),
  th: TH, windowFrames: WINDOW, windowMs: +(WINDOW * DT * 1000).toFixed(1),
  definitions: {
    'support-note': 'в ВЫХОДЕ базового пайплайна уже есть уверенная нота midi+12 с перекрытием кадра → НЕ поднимать',
    'support-frame': 'в сырых кадрах ±8 есть r>=0.02 и |midi_j-(midi_i+12)|<=1 → поднимать (дословно драфт 702:76-84)',
  },
  files: out,
  verdict: Object.fromEntries(MODES.map((m) => [m, {
    canaryE: files.map((f) => ({ f, pass: gateE(out[f].modes[m]) })).filter((x) => x.f.startsWith('E-')),
    cascadeD: gateD(out['D-pattern-79-67-55-79.wav'].modes[m]),
    Dpairs: out['D-pattern-79-67-55-79.wav'].modes[m].pairs,
    Enotes: out['E-subharmonic-soup.wav'].modes[m].canary55,
    p95AcrossStimuli: (() => {
      const xs = files.map((f) => out[f].modes[m].p95AbsCents).filter((x): x is number => x !== null)
      return xs.length ? +Math.max(...xs).toFixed(3) : null
    })(),
    octaveShifts: files.reduce((a, f) => a + out[f].modes[m].octaveShifts, 0),
  }])),
}
const outPath = path.join(OUT, 'sub2-support-interpretations.json')
fs.writeFileSync(outPath, JSON.stringify(result, null, 1))
console.log('\n=== VERDICT ===')
for (const m of MODES) {
  const v = result.verdict[m]
  console.log(`${m.padEnd(14)} E(55 notes)=${v.Enotes} D exact=${v.cascadeD} max p95=${v.p95AcrossStimuli}c octShifts=${v.octaveShifts}`)
}
console.log(`SHA(JSON)=${sha256(fs.readFileSync(outPath))}`)
