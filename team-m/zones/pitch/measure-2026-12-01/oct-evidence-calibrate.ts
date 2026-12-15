// 01.12 · калибровка порога π для пост-слоя октавного доказательства (Gwen_iss_2, T1-D).
// Read-only: src/ не меняется, ничего не коммитится.
//
// Что считаем:
//  1) канарейка E (44.1k, 2048/1024): сколько кадров уезжает в G2 и сколько поднимает слой D;
//  2) 9 треков: distribution P(f0) по меткам y=1 (детектор на октаву ниже истины) и
//     y=0 (высота верна) → q99(y=0), q01(y=1), перекрытие → правило вывода π;
//  3) окно Crawling 94.9–96.2 с (реальный скрим): P на выбранной частоте в его кадрах.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'
import { applyOctaveEvidence, hannCopy, peakProminence, PI_DEFAULT } from '../../../../src/sandbox702/pitch/octave-evidence'

const BASE = '/home/nikit/projects/beLive'
const PCM_DIR = path.join(BASE, 'team-m/PICHZ-RUN/pcm')
const REF_DIR = path.join(BASE, 'team-m/PITCH-BENCH/refs')
const RES_DIR = path.join(BASE, 'team-m/PITCH-BENCH/out')
const SLUGS = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const SR_T = 48000, FRAME = 2048, HOP = 1024

const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function q(vals: number[], p: number): number {
  if (vals.length === 0) {return NaN}
  const s = [...vals].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}

function median(vals: number[]): number {
  return q(vals, 0.5)
}

/** WAV mono 16-bit только (наш E — ровно такой). */
function readWavMono16(file: string): { pcm: Float32Array; sr: number } {
  const b = fs.readFileSync(file)
  let pos = 12, sr = 44100, bits = 16, ch = 1, dataOff = -1, dataLen = 0
  while (pos + 8 <= b.length) {
    const id = b.toString('ascii', pos, pos + 4)
    const size = b.readUInt32LE(pos + 4)
    if (id === 'fmt ') {ch = b.readUInt16LE(pos + 10); sr = b.readUInt32LE(pos + 12); bits = b.readUInt16LE(pos + 22)}
    if (id === 'data') {dataOff = pos + 8; dataLen = size}
    pos += 8 + size + (size % 2)
  }
  const bytes = bits / 8
  const n = Math.floor(dataLen / (bytes * ch))
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) {pcm[i] = b.readInt16LE(dataOff + i * bytes * ch) / 32768}
  return { pcm, sr }
}

// ── 1. канарейка E ────────────────────────────────────────────────────────────
{
  const { pcm, sr } = readWavMono16(path.join(BASE, 'team-m/zones/pitch/measure-2026-11-30/E-subharmonic-soup.wav'))
  const rows: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + FRAME), sr)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
  }
  const before: Record<number, number> = {}
  for (const r of rows) {before[r.midi] = (before[r.midi] ?? 0) + 1}
  for (const pi of [PI_DEFAULT, 3, 10, 20]) {
    const res = applyOctaveEvidence(rows, pcm, sr, FRAME, { pi })
    const after: Record<number, number> = {}
    for (const r of res.rows) {after[r.midi] = (after[r.midi] ?? 0) + 1}
    console.log(`E pi=${pi}: frames=${rows.length} before=${JSON.stringify(before)} after=${JSON.stringify(after)} lifts=${res.lifted} abstained=${res.abstained}`)
  }
  // распределение prominence на кадре, где детектор уехал вниз
  const lows = rows.map((r, i) => ({ r, i })).filter(x => x.r.midi === 43)
  if (lows.length) {
    const p = lows.map(({ i }) => {
      const off = Math.round(rows[i].timeSec * sr - FRAME / 2)
      return peakProminence(hannCopy(pcm.subarray(off, off + FRAME)), sr, hzOf(43))
    })
    console.log(`E · P(43) на «уехавших» кадрах: n=${p.length} min=${Math.min(...p).toFixed(4)} med=${median(p).toFixed(4)} max=${Math.max(...p).toFixed(4)}`)
  }
  const ok = rows.map((r, i) => ({ r, i })).filter(x => x.r.midi === 55)
  if (ok.length) {
    const p = ok.map(({ i }) => {
      const off = Math.round(rows[i].timeSec * sr - FRAME / 2)
      return peakProminence(hannCopy(pcm.subarray(off, off + FRAME)), sr, hzOf(55))
    })
    console.log(`E · P(55) на верных кадрах: n=${p.length} min=${Math.min(...p).toFixed(2)} med=${median(p).toFixed(2)} max=${Math.max(...p).toFixed(2)}`)
  }
}

// ── 2. 9 треков: распределение P(f0) по меткам ───────────────────────────────
const y0: number[] = [], y1: number[] = []
const perTrack: any[] = []
for (const slug of SLUGS) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(RES_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const rows: any[] = []
  const framesPcm: Float32Array[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR_T)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / SR_T, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
    framesPcm.push(fr)
  }
  // метки по ref-нотам (покрытие по времени, со сдвигом окна)
  let n0 = 0, n1 = 0
  for (let i = 0; i < rows.length; i++) {
    const t = rows[i].timeSec + offset
    const r = ref.find(n => t >= n.t0 && t < n.t1)
    if (!r) {continue}
    const d = rows[i].midi - r.midi
    let label: 0 | 1 | null = null
    if (d >= 11 && d <= 13) {label = 1}
    else if (Math.abs(d) <= 1) {label = 0}
    if (label === null) {continue}
    const P = peakProminence(hannCopy(framesPcm[i]), SR_T, hzOf(rows[i].midi))
    if (!Number.isFinite(P)) {continue}
    if (label === 1) {y1.push(P); n1++} else {y0.push(P); n0++}
  }
  // что делает слой при π = PI_DEFAULT
  const res = applyOctaveEvidence(rows, pcm, SR_T, FRAME, { pi: PI_DEFAULT })
  let fixed = 0, broken = 0
  for (let i = 0; i < rows.length; i++) {
    if (res.rows[i].midi === rows[i].midi) {continue}
    const t = rows[i].timeSec + offset
    const r = ref.find(n => t >= n.t0 && t < n.t1)
    if (!r) {continue}
    const d0 = Math.abs(rows[i].midi - r.midi), d1 = Math.abs(res.rows[i].midi - r.midi)
    if (d0 >= 11 && d1 <= 1) {fixed++}
    else if (d0 <= 1 && d1 >= 11) {broken++}
  }
  perTrack.push({ slug, frames: rows.length, y0: n0, y1: n1, lifts: res.lifted, fixed, broken, reasons: res.reasons })
  console.log(`${slug}: frames=${rows.length} y0=${n0} y1=${n1} lifts=${res.lifted} fixed=${fixed} broken=${broken}`)
}

console.log('')
console.log(`P(f0) | y=0 (высота верна): n=${y0.length} p50=${q(y0, 0.5).toFixed(3)} p95=${q(y0, 0.95).toFixed(3)} p99=${q(y0, 0.99).toFixed(3)} max=${Math.max(...y0).toFixed(3)}`)
console.log(`P(f0) | y=1 (на октаву ниже): n=${y1.length} min=${Math.min(...y1).toFixed(3)} p01=${q(y1, 0.01).toFixed(3)} p05=${q(y1, 0.05).toFixed(3)} p50=${q(y1, 0.5).toFixed(3)} max=${Math.max(...y1).toFixed(3)}`)
const sep = q(y0, 0.99) < q(y1, 0.01)
console.log(`зазор: q99(y=0)=${q(y0, 0.99).toFixed(3)} против q01(y=1)=${q(y1, 0.01).toFixed(3)} → ${sep ? 'ЕСТЬ' : 'НЕТ'}`)
if (sep) {console.log(`π по правилу sqrt(q99·q01) = ${Math.sqrt(q(y0, 0.99) * q(y1, 0.01)).toFixed(3)}`)}

// ── 3. реальный скрим: окно Crawling 94.9–96.2 ───────────────────────────────
{
  const slug = 'crawling'
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const from = 94.9, to = 96.2
  const P: number[] = [], P15: number[] = []
  let picks: Record<number, number> = {}
  for (let off = Math.floor(from * SR_T); off + FRAME <= Math.floor(to * SR_T); off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR_T)
    if (d.midi === null) {continue}
    picks[d.midi] = (picks[d.midi] ?? 0) + 1
    const hann = hannCopy(fr)
    P.push(peakProminence(hann, SR_T, hzOf(d.midi)))
    P15.push(peakProminence(hann, SR_T, 1.5 * hzOf(d.midi)))
  }
  console.log('')
  console.log(`Crawling ${from}–${to} с: n=${P.length} midi=${JSON.stringify(picks)}`)
  if (P.length) {
    console.log(`  P(f0)  min=${Math.min(...P).toFixed(2)} med=${median(P).toFixed(2)} max=${Math.max(...P).toFixed(2)}`)
    console.log(`  P(1.5f0) min=${Math.min(...P15).toFixed(2)} med=${median(P15).toFixed(2)} max=${Math.max(...P15).toFixed(2)}`)
    console.log(`  ниже π=${PI_DEFAULT}: P(f0) ${P.filter(v => v < PI_DEFAULT).length}/${P.length}`)
  }
}

console.log('')
console.log('PER_TRACK ' + JSON.stringify(perTrack))
