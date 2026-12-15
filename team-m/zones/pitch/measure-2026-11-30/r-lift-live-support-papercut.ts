// 007_c / Пич_о · 01.12.2026 · t11 подзадачи 2+3 · READ-ONLY
// (2) supportTime vs supportOctave на живом голосе — где расходятся два кадровых варианта.
// (3) papercut как измеряемый класс: длительность, sigma(midiF) в центах, медиана depth.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const PCM_DIR = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm'
const REF_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs'
const OUT_DIR = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out'
const DIR = 'team-m/zones/pitch/measure-2026-11-30'
const SR = 48000, FRAME = 2048, HOP = 1024, TH = 0.02, WINDOW = 8
const SINGING = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'points-of-authority', 'unforgiven-ii', 'with-you']
function sha256(b: Buffer | string) { return crypto.createHash('sha256').update(b).digest('hex') }
function hzOf(m: number) { return 440 * Math.pow(2, (m - 69) / 12) }
function energyAt(frame: Float32Array, hz: number) {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}
function rAt(frame: Float32Array, m: number) {
  const f = hzOf(m)
  return energyAt(frame, f) / Math.max(energyAt(frame, 2 * f), energyAt(frame, 4 * f), 1e-12)
}
function midiFromName(n: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(n)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (n.includes('#') ? 1 : 0)
}
function pipeline(rows: any[], offset: number) {
  const st = stabilizeFrames(rows as any) as any[]
  const cls = classifyOctFragments(st as any) as any
  const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({ midi: midiFromName(n.note), t0: n.startSec + offset, t1: n.endSec + offset }))
  return notes
}
function liftRows(raw: any[], variant: string) {
  if (variant === 'baseline') return raw.map((x) => ({ ...x }))
  return raw.map((x, i) => {
    if (x.r >= TH) return { ...x }
    let support = false
    if (variant === 'unconditional') support = true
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
function match(ref: any[], ours: any[]) {
  const used = new Set<number>(), correct = new Set<number>()
  let oct = 0
  for (let ri = 0; ri < ref.length; ri++) {
    let best: any = null
    for (let i = 0; i < ours.length; i++) {
      if (used.has(i)) continue
      const ov = Math.max(0, Math.min(ref[ri].t1, ours[i].t1) - Math.max(ref[ri].t0, ours[i].t0))
      if (ov < 0.03 || Math.abs(ours[i].midi - ref[ri].midi) > 1) continue
      if (!best || ov > best.ov) best = { i, ov }
    }
    if (best) { used.add(best.i); correct.add(ri) }
  }
  for (let i = 0; i < ref.length; i++) {
    if (used.has(i)) continue
    for (let j = 0; j < ours.length; j++) {
      if (used.has(j)) continue
      const d = Math.abs(ours[j].midi - ref[i].midi)
      const ov = Math.max(0, Math.min(ref[i].t1, ours[j].t1) - Math.max(ref[i].t0, ours[j].t0))
      if (ov >= 0.03 && d >= 11 && d <= 13) { oct++; used.add(j); break }
    }
  }
  return { matched: correct.size, oct, correct }
}
function quantile(xs: number[], p: number) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]
}
function sigma(xs: number[]) {
  if (xs.length < 2) return null
  const mu = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / (xs.length - 1))
}

const result: any = { id: 'r-lift-live-support-papercut-2026-12-01', threshold: TH, window: WINDOW, sr: SR, tracks: {}, papercut: {} }
const VARIANTS = ['baseline', 'unconditional', 'supportTime', 'supportOctave']

for (const slug of [...SINGING, 'papercut']) {
  const buf = fs.readFileSync(path.join(PCM_DIR, `${slug}.pcm`))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const ref = JSON.parse(fs.readFileSync(path.join(REF_DIR, `${slug}.json`), 'utf8')).notes as any[]
  const bench = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${slug}-result.json`), 'utf8'))
  const offset = bench.offset?.offsetSec ?? 0
  const raw: any[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d: any = detectFrameMidi(fr, SR)
    if (d.midi === null) continue
    raw.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, r: rAt(fr, d.midi) })
  }
  const tr: any = { offset, pcmSha: sha256(buf), frames: raw.length, variants: {} }
  for (const v of VARIANTS) {
    const lifted = liftRows(raw, v)
    const liftedCount = lifted.filter((x, i) => x.midi !== raw[i].midi).length
    const notes = pipeline(lifted, offset)
    const m = match(ref, notes)
    tr.variants[v] = { liftedFrames: liftedCount, notes: notes.length, matched: m.matched, oct: m.oct, refCount: ref.length }
  }
  // papercut: tp/fp классы с длительностью, sigma(midiF) в центах, медианой depth
  if (slug === 'papercut') {
    const classes: Record<string, any[]> = { tp: [], fp: [], missed: [] }
    for (const x of raw) {
      const t = x.timeSec - offset
      const rn = ref.find((n) => n.t0 <= t && t < n.t1)
      if (!rn) continue
      const row = { midi: x.midi, ref: rn.midi, r: x.r, depth: x.depth, midiF: x.midiF, len: rn.t1 - rn.t0, noteKey: `${rn.t0.toFixed(3)}:${rn.t1.toFixed(3)}:${rn.midi}` }
      if (x.r < TH && rn.midi - x.midi >= 11 && rn.midi - x.midi <= 13) classes.tp.push(row)
      else if (x.r < TH && Math.abs(rn.midi - x.midi) <= 1) classes.fp.push(row)
      else if (x.r >= TH && rn.midi - x.midi >= 11 && rn.midi - x.midi <= 13) classes.missed.push(row)
    }
    // σ(midiF) ВНУТРИ НОТЫ: группируем кадры по ref-ноте, считаем σ в центах в каждой, берём медиану по нотам.
    const perClass: any = {}
    for (const [k, xs] of Object.entries(classes)) {
      const byNote: Record<string, any[]> = {}
      for (const x of xs) (byNote[x.noteKey] ??= []).push(x)
      const sigmas = Object.values(byNote).map((g) => sigma(g.map((x) => (x.midiF ?? x.midi) * 100))).filter((v): v is number => v !== null)
      perClass[k] = {
        frames: xs.length,
        notesWithClass: Object.keys(byNote).length,
        // длина ноты в КАДРАХ (HOP=1024) — по уникальным ref-нотам, попавшим в класс
        lenFramesMed: quantile(Object.values(byNote).map((g) => g[0].len * SR / HOP), 0.5),
        sigmaWithinNoteCentsMed: quantile(sigmas, 0.5),
        sigmaWithinNoteCentsP90: quantile(sigmas, 0.9),
        depthMed: quantile(xs.map((x) => x.depth), 0.5),
        midiMed: quantile(xs.map((x) => x.midi), 0.5),
        rMed: quantile(xs.map((x) => x.r), 0.5),
        rP01: quantile(xs.map((x) => x.r), 0.01),
        rP99: quantile(xs.map((x) => x.r), 0.99),
      }
    }
    result.papercut = { classes: perClass }
  }
  result.tracks[slug] = tr
  const b = tr.variants.baseline, t = tr.variants.supportTime, o = tr.variants.supportOctave
  console.log(slug.padEnd(20), `lift time=${String(t.liftedFrames).padStart(4)} oct=${String(o.liftedFrames).padStart(4)}`,
    `matched b/t/o=${b.matched}/${t.matched}/${o.matched} oct ${b.oct}/${t.oct}/${o.oct}`)
}
result.harnessSha = sha256(fs.readFileSync(path.join(DIR, 'r-lift-live-support-papercut.ts')))
fs.writeFileSync(path.join(DIR, 'r-lift-live-support-papercut.json'), JSON.stringify(result, null, 1))
console.log('\n=== papercut classes ===')
console.log(JSON.stringify(result.papercut, null, 1))
console.log('WROTE r-lift-live-support-papercut.json', result.harnessSha)
