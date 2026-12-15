// 007 · Пич_оп · 30.11.2026 · стресс-бенчмарк: РЕАЛЬНАЯ цепочка beLive на тех же WAV,
// что и MorningDAW --probe-pitch-detect.
// detectFrameMidi → stabilizeFrames → classifyOctFragments → framesToNotes
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 44100
const FRAME = 2048
const HOP = 1024
const DT = HOP / SR

interface Wav { pcm: Float32Array; sr: number }

function readWav(file: string): Wav {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, ch = 1, sr = SR, bits = 16
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  if (dataOff < 0) throw new Error(`no data chunk in ${file}`)
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const p = dataOff + i * (bits / 8) * ch
    pcm[i] = bits === 16 ? b.readInt16LE(p) / 32768 : b.readFloatLE(p)
  }
  return { pcm, sr }
}

interface Row { timeSec: number; midi: number | null; midiF?: number; depth: number; amb: number }

function runChain(wav: Wav) {
  const raw: Row[] = []
  for (let off = 0; off + FRAME <= wav.pcm.length; off += HOP) {
    const f = wav.pcm.subarray(off, off + FRAME)
    const r = detectFrameMidi(f, wav.sr)
    raw.push({ timeSec: (off + FRAME / 2) / wav.sr, midi: r.midi, midiF: r.midiF, depth: r.depth, amb: r.amb })
  }
  const st = stabilizeFrames(raw as any) as Row[]
  const cls = classifyOctFragments(st as any)
  const notes = framesToNotes(cls.rows as any)  // 30.11: дефолт кода = 0.10 и n*dt, БЕЗ явного 0.12
  return { raw, st, cls, notes }
}

const dir = process.env.WAVDIR ?? process.cwd()
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.wav')).sort()
const out: any = {}

for (const f of files) {
  const wav = readWav(path.join(dir, f))
  const { raw, st, cls, notes } = runChain(wav)
  const folded = cls.rows.filter((r: any) => r.octFolded).length
  out[f] = {
    frames: raw.length,
    voiced: raw.filter((r) => r.midi !== null).length,
    rawMidiSeq: raw.map((r) => r.midi),
    stMidiSeq: st.map((r) => r.midi),
    folds: cls.folds,
    foldedFrames: folded,
    fragments: cls.fragments,
    centsMean: (() => {
      const d = raw.filter((r) => r.midi !== null && typeof r.midiF === 'number')
        .map((r: any) => (r.midiF - r.midi) * 100)
      return d.length ? +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1) : null
    })(),
    notes: notes.map((n) => ({ midi: n.midi, note: n.note, start: +n.startSec.toFixed(3), end: +n.endSec.toFixed(3), len: +(n.endSec - n.startSec).toFixed(3) })),
  }
  console.log(`\n=== ${f} · кадров ${raw.length} · голосовых ${out[f].voiced} · folds ${cls.folds} · нот ${notes.length}`)
  for (const n of out[f].notes) console.log(`   ${n.start.toFixed(3)}–${n.end.toFixed(3)}  ${n.note.padEnd(3)} (${n.midi})  ${n.len.toFixed(3)} с`)
  if (cls.fragments.length) console.log('   фрагменты: ' + cls.fragments.map((x: any) => `${x.i0}-${x.i1}:${x.kind}`).join(' '))
}

fs.writeFileSync(path.join(dir, 'stress-result.json'), JSON.stringify(out, null, 1))
console.log('\n→ stress-result.json')
