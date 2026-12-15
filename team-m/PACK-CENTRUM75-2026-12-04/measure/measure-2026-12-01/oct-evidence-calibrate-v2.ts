// 01.12 · v2 · калибровка порога π для пост-слоя октавного доказательства (Gwen_iss_2, T1-D).
// Read-only: src/ не меняется, ничего не коммитится.
//
// ВАЖНО (исправление v1): знак d = ours - ref.
//   d ≈ −12  → мы на октаву НИЖЕ истины → подъём (+12) лечит.            ← класс, ради которого слой
//   d ≈ +12  → мы на октаву ВЫШЕ истины → подъём (+12) делает +24, хуже. ← слой обязан молчать
// В v1 метка бралась по d >= 11 (то есть ровно по «мы выше»), из-за чего fixed (1634) был
// несовместим с числом меток (204). Считаем правильно и печатаем обе стороны отдельно.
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
const PIS = [3, 6.6, 10, 20, 50, 100]

const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function q(vals: number[], p: number): number {
  if (vals.length === 0) {return NaN}
  const s = [...vals].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}
const median = (v: number[]) => q(v, 0.5)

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
  for (const pi of [PI_DEFAULT, 3, 20]) {
    const res = applyOctaveEvidence(rows, pcm, sr, FRAME, { pi })
    const after: Record<number, number> = {}
    for (const r of res.rows) {after[r.midi] = (after[r.midi] ?? 0) + 1}
    console.log(`E pi=${pi}: n=${rows.length} after=${JSON.stringify(after)} lifts=${res.lifted} reasons=${JSON.stringify(res.reasons)}`)
  }
}

// ── 2. 9 треков ──────────────────────────────────────────────────────────────
type Track = { slug: string; frames: number; y0: number; yNeg: number; yPos: number; other: number }
const perTrack: Track[] = []
const y0: number[] = [], yNeg: number[] = [], yPos: number[] = []
const agg = PIS.map(pi => ({ pi, lifts: 0, fixed: 0, broken: 0, worsened: 0, unlabeled: 0 }))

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
  let n0 = 0, nNeg = 0, nPos = 0, nOther = 0
  const refOf = new Array<any>(rows.length).fill(null)
  for (let i = 0; i < rows.length; i++) {
    const t = rows[i].timeSec + offset
    const r = ref.find(n => t >= n.t0 && t < n.t1)
    refOf[i] = r ?? null
    if (!r) {continue}
    const d = rows[i].midi - r.midi
    const P = peakProminence(hannCopy(framesPcm[i]), SR_T, hzOf(rows[i].midi))
    if (!Number.isFinite(P)) {continue}
    if (Math.abs(d) <= 1) {y0.push(P); n0++}
    else if (d >= 11 && d <= 13) {yPos.push(P); nPos++}      // мы ВЫШЕ истины: подъём запрещён
    else if (d <= -11 && d >= -13) {yNeg.push(P); nNeg++}    // мы НИЖЕ истины: подъём нужен
    else {nOther++}
  }
  // свип π
  PIS.forEach((pi, k) => {
    const res = applyOctaveEvidence(rows, pcm, SR_T, FRAME, { pi })
    let fixed = 0, broken = 0, worsened = 0, unlabeled = 0
    for (let i = 0; i < rows.length; i++) {
      if (res.rows[i].midi === rows[i].midi) {continue}
      const r = refOf[i]
      if (!r) {unlabeled++; continue}
      const d0 = rows[i].midi - r.midi, d1 = res.rows[i].midi - r.midi
      if (Math.abs(d0) <= 1 && Math.abs(d1) >= 11) {broken++}
      else if (d0 <= -11 && d0 >= -13 && Math.abs(d1) <= 1) {fixed++}
      else if (d0 >= 11 && d0 <= 13) {worsened++}         // был выше на октаву → стал ещё выше
    }
    agg[k].lifts += res.lifted; agg[k].fixed += fixed; agg[k].broken += broken
    agg[k].worsened += worsened; agg[k].unlabeled += unlabeled
  })
  perTrack.push({ slug, frames: rows.length, y0: n0, yNeg: nNeg, yPos: nPos, other: nOther })
  console.log(`${slug}: frames=${rows.length} y0=${n0} yNeg(нужен подъём)=${nNeg} yPos(подъём вреден)=${nPos} other=${nOther}`)
}

console.log('')
console.log(`P(f0) | y=0 верно:            n=${y0.length} p50=${q(y0, 0.5).toFixed(2)} p99=${q(y0, 0.99).toFixed(2)} min=${Math.min(...y0).toFixed(4)}`)
console.log(`P(f0) | yNeg (мы ниже):      n=${yNeg.length} p01=${q(yNeg, 0.01).toFixed(4)} p50=${median(yNeg).toFixed(2)} p99=${q(yNeg, 0.99).toFixed(2)}`)
console.log(`P(f0) | yPos (мы выше):      n=${yPos.length} p01=${q(yPos, 0.01).toFixed(4)} p50=${median(yPos).toFixed(2)} p99=${q(yPos, 0.99).toFixed(2)}`)
console.log(`зазор y=0 vs yNeg: q01(y=0)=${q(y0, 0.01).toFixed(4)} против q99(yNeg)=${q(yNeg, 0.99).toFixed(2)} → ${q(y0, 0.01).toFixed(4) < q(yNeg, 0.99).toFixed(2) ? 'перекрытие ЕСТЬ (не разделяет полностью)' : 'зазор'}`)
console.log(`доля y=0 ниже π=${PI_DEFAULT}: ${(100 * y0.filter(v => v < PI_DEFAULT).length / y0.length).toFixed(2)}%`)

console.log('')
console.log('pi     lifts   fixed   broken  worsened  unlabeled')
for (const a of agg) {
  console.log(`${String(a.pi).padEnd(6)} ${String(a.lifts).padStart(6)} ${String(a.fixed).padStart(7)} ${String(a.broken).padStart(7)} ${String(a.worsened).padStart(9)} ${String(a.unlabeled).padStart(10)}`)
}

// ── 3. реальный скрим: окно Crawling 94.9–96.2 ───────────────────────────────
{
  const slug = 'crawling'
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const from = 94.9, to = 96.2
  const P: number[] = []
  const picks: Record<number, number> = {}
  const lowFrames: any[] = []
  for (let off = Math.floor(from * SR_T); off + FRAME <= Math.floor(to * SR_T); off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR_T)
    if (d.midi === null) {continue}
    picks[d.midi] = (picks[d.midi] ?? 0) + 1
    const p = peakProminence(hannCopy(fr), SR_T, hzOf(d.midi))
    P.push(p)
    if (p < PI_DEFAULT) {lowFrames.push({ t: +(off / SR_T).toFixed(2), midi: d.midi, P: +p.toFixed(3) })}
  }
  console.log('')
  console.log(`Crawling ${from}–${to} с: n=${P.length} midi=${JSON.stringify(picks)}`)
  console.log(`  P(f0) min=${Math.min(...P).toFixed(2)} med=${median(P).toFixed(2)} max=${Math.max(...P).toFixed(2)}; ниже π ${P.filter(v => v < PI_DEFAULT).length}/${P.length}`)
  console.log('  кадры ниже π: ' + JSON.stringify(lowFrames))
}

console.log('')
console.log('PER_TRACK ' + JSON.stringify(perTrack))
