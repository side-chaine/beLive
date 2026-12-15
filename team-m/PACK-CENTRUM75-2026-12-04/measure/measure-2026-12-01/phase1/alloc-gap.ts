/**
 * 702 · 01.12 · READ-ONLY. Первая колонка Гвен: allocGap на 5 треках.
 *
 * Без единого Гёрцеля: граф допустимости уже есть в decomposeMiss.
 * Вопрос: сколько из 681 consumed можно вернуть, НЕ трогая сегментацию,
 * просто заменив greedy на максимальное паросочетание?
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { granularityReport, type Span } from '../../../../../src/sandbox702/pitch/granularity'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

function blobs(rows: any[]): Span[] {
  const frames = rows.map((r) => ({
    tContent: r.timeSec * 1000,
    f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100,
    conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))),
  }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) {
    const dt = frames[i].tContent - frames[i - 1].tContent
    if (dt > 0.5 && dt < 1000) dts.push(dt)
  }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, {
    sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5,
    jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6,
    windowMs: hopMs * 7, depthScale: 1, transitionMs: 0,
  } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

const tot = {
  refTotal: 0, ourTotal: 0, balance: 0, pairedGreedy: 0, pairedMax: 0,
  allocGap: 0, covered: 0, uncovered: 0, consumed: 0, forcedFloor: 0,
}
const perTrack: Record<string, any> = {}

console.log('трек                   ref  our  баланс  greedy  max  gap  covered  unc  consumed')
for (const slug of slugs) {
  const refRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    if (d.midi === null) continue
    voiced.push({ timeSec: (off + N / 2) / SR, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[])
  const r = granularityReport(ref, notes)
  perTrack[slug] = r
  for (const k of Object.keys(tot) as Array<keyof typeof tot>) {tot[k] += r[k] as number}
  console.log(
    slug.padEnd(22),
    `${String(r.refTotal).padStart(4)} ${String(r.ourTotal).padStart(4)} ${String(r.balance).padStart(7)}` +
    ` ${String(r.pairedGreedy).padStart(7)} ${String(r.pairedMax).padStart(4)} ${String(r.allocGap).padStart(4)}` +
    ` ${String(r.covered).padStart(8)} ${String(r.uncovered).padStart(4)} ${String(r.consumed).padStart(9)}`,
  )
}

console.log('\n=== КОРПУС ===')
console.log(JSON.stringify(tot, null, 1))
console.log('allocGap как доля consumed:', (tot.allocGap / Math.max(1, tot.consumed) * 100).toFixed(1), '%')
console.log('allocGap как доля refTotal:', (tot.allocGap / Math.max(1, tot.refTotal) * 100).toFixed(1), '%')
console.log('все结构 checks:', Object.values(perTrack).every((r: any) => r.structureHolds))
fs.writeFileSync(path.join(path.resolve('.'), 'alloc-gap.json'), JSON.stringify({ tot, perTrack }, null, 1))
console.log('written alloc-gap.json')
