// 007 · Пич_оп · 30.11.2026 · GO 1 (read-only): перепроверка D-shift-10/11.
// Тот же вход, что и в stress-harness: detectFrameMidi → stabilizeFrames → classifyOctFragments.
// Далее ОДНИ И ТЕ ЖЕ классифицированные rows прогоняются через три гейта длины:
//   A) старый:  (n−1)·dt, порог 0.12   — то, что было до правки B
//   B) старый:  (n−1)·dt, порог 0.10   — «отвергнутый» вариант
//   C) текущий: n·dt (span+step), 0.10 — код в репо (правка B Центра_72)
// src/ не трогаем: A и B — локальная реплика, C — реальный framesToNotes().
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames, framesToNotes, midiToName } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 44100, FRAME = 2048, HOP = 1024, DT = HOP / SR

function readWav(file: string) {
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
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return { pcm, sr }
}

/** Реплика старого гейта: длина = (n−1)·dt. */
function legacyNotes(rows: any[], minLenSec: number) {
  const out: { midi: number; n: number; start: number; end: number; dur: number }[] = []
  let cur: any = null
  const flush = () => { if (cur) out.push(cur); cur = null }
  for (const f of rows) {
    if (f.midi === null) { flush(); continue }
    if (cur && cur.midi === f.midi) { cur.end = f.timeSec; cur.n++ }
    else { flush(); cur = { midi: f.midi, n: 1, start: f.timeSec, end: f.timeSec } }
  }
  flush()
  return out
    .map((c) => ({ ...c, dur: (c.n - 1) * DT }))
    .filter((c) => c.dur >= minLenSec)
}

const dir = process.env.WAVDIR ?? process.cwd()
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.wav')).sort()
const report: any = {}

for (const f of files) {
  const { pcm, sr } = readWav(path.join(dir, f))
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const r = detectFrameMidi(pcm.subarray(off, off + FRAME), sr)
    raw.push({ timeSec: (off + FRAME / 2) / sr, midi: r.midi, midiF: (r as any).midiF, depth: r.depth, amb: r.amb })
  }
  const st = stabilizeFrames(raw as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const A = legacyNotes(cls.rows, 0.12)
  const B = legacyNotes(cls.rows, 0.10)
  const C = framesToNotes(cls.rows as any) // реальный код
  report[f] = {
    folds: cls.folds,
    A_old_012: A.map((n) => ({ note: midiToName(n.midi), n: n.n, dur: +(n.dur * 1000).toFixed(1) })),
    B_old_010: B.map((n) => ({ note: midiToName(n.midi), n: n.n, dur: +(n.dur * 1000).toFixed(1) })),
    C_new_010: C.map((n) => ({ note: n.note, dur: +((n.endSec - n.startSec + DT) * 1000).toFixed(1) })),
  }
  console.log(`${f}: A=${A.length} B=${B.length} C=${C.length} · C=[${C.map((n) => n.note).join(',')}]`)
}

fs.writeFileSync(path.join(dir, 'gate-ab-result.json'), JSON.stringify(report, null, 1))
