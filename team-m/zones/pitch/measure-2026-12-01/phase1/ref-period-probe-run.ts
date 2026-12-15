/**
 * 702 · 01.12 · READ-ONLY. Пробник §7 по спецификации Гвен (раунд 8).
 *
 * Группы: A — 84 ноты oct1 вверх; B — exact-ноты тех же треков, длины и регистра
 * (контроль!); C — 18 нот «ниже». Зона по покрытию окном, τ_ref из эталона.
 * Публикуем доли verdict по group × zone и гистограмму delta по A.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { computeCmnd } from '../../../../../src/sandbox702/pitch/yin-core'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import {
  probeRefPeriod, zoneOf, summarise,
  type ProbeRow, type RefVerdict, type Zone,
} from '../../../../../src/sandbox702/pitch/ref-period-probe'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

function blobs(rows: any[]) {
  const frames = rows.map((r) => ({ tContent: r.timeSec * 1000, f0Cents: r.midi === null ? null : (r.midiF ?? r.midi) * 100, conf: r.midi === null ? 0 : Math.max(0.05, Math.min(1, 1 - (r.depth ?? 0))) }))
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) { const dt = frames[i].tContent - frames[i - 1].tContent; if (dt > 0.5 && dt < 1000) dts.push(dt) }
  const s = [...dts].sort((a, b) => a - b)
  const hopMs = s.length ? s[Math.floor(s.length / 2)] : 21.333
  const c = buildContour(frames as any, { sampleRateHz: 1000, hopSamples: 1000, confFloor: 0.12, lineConfFloor: 0.5, jumpCents: 300, confirmFrames: 2, gapBreakMs: hopMs * 1.5, minNoteMs: hopMs * 6, windowMs: hopMs * 7, depthScale: 1, transitionMs: 0 } as any)
  return c.notes.map((n: any) => ({ t0: n.tStartSec, t1: n.tEndSec, midi: Math.round(n.pitchCents / 100) }))
}

type Pair = { slug: string; refMidi: number; ourMidi: number; delta: number; t0: number; t1: number; refIdx: number; cls: string }
const pairs: Pair[] = []

// Первый проход: собираем пары и обновляем кадры по трекам (только детектор, без CMND).
const tracks: Record<string, { pcm: Float32Array; frames: any[] }> = {}
for (const slug of slugs) {
  const refRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8')).notes as any[]
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const frames: any[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off', octDebug: true })
    const t = (off + N / 2) / SR
    frames.push({ off, t, tauPick: d.tauPick ?? null, midi: d.midi })
    if (d.midi !== null) voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
  }
  tracks[slug] = { pcm, frames }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[]) as any[]
  const canon = matchCanon(notes as any, refRaw as any, SHIFT)
  for (const p of canon.pairs) {
    const ref = refRaw[p.refIndex]
    pairs.push({
      slug, refIdx: p.refIndex, refMidi: ref.midi, ourMidi: notes[p.noteIndex].midi,
      delta: notes[p.noteIndex].midi - ref.midi,
      t0: ref.t0 + SHIFT, t1: ref.t1 + SHIFT, cls: p.cls,
    })
  }
}

const A = pairs.filter((p) => p.cls === 'up' && Math.abs(p.delta - 12) <= 1.5)
const C = pairs.filter((p) => p.cls === 'down')
// B: та же пара по треку, длина ±25 %, регистр ±3 пт; капа 200, чтобы не раздувать прогон.
const B: Pair[] = []
for (const a of A) {
  const lenA = a.t1 - a.t0
  const cand = pairs.find((p) => p.cls === 'exact' && p.slug === a.slug
    && Math.abs((p.t1 - p.t0) / lenA - 1) <= 0.25
    && Math.abs(p.refMidi - a.refMidi) <= 3
    && !B.includes(p))
  if (cand) {B.push(cand)}
  if (B.length >= 200) {break}
}

const groups: Array<[string, Pair[]]> = [['A-oct1up', A], ['B-exact', B], ['C-below', C]]
const rows: ProbeRow[] = []
const cmndCache = new Map<string, Float32Array>()

function cmndOf(slug: string, off: number): Float32Array {
  const key = `${slug}:${off}`
  let c = cmndCache.get(key)
  if (!c) {
    c = computeCmnd(tracks[slug].pcm.subarray(off, off + N), Math.min(Math.floor(SR / 65), N - 2), Math.max(2, Math.floor(SR / 1050))).cmnd
    cmndCache.set(key, c)
  }
  return c
}

for (const [group, ps] of groups) {
  for (const p of ps) {
    for (const f of tracks[p.slug].frames) {
      const zone: Zone = zoneOf(f.t, p.t0, p.t1, N, SR)
      if (zone === 'outside') {continue}
      if (!f.tauPick) {
        rows.push({ group: group as ProbeRow['group'], slug: p.slug, refIdx: p.refIdx, refMidi: p.refMidi, ourMidi: p.ourMidi, delta: p.delta, zone, verdict: 'out-of-range', gain: NaN })
        continue
      }
      const ev = probeRefPeriod(cmndOf(p.slug, f.off), p.refMidi, f.tauPick, SR)
      rows.push({
        group: group as ProbeRow['group'], slug: p.slug, refIdx: p.refIdx,
        refMidi: p.refMidi, ourMidi: p.ourMidi, delta: p.delta,
        zone, verdict: ev.verdict, gain: ev.gain,
      })
    }
  }
}

const verdicts: RefVerdict[] = ['ref-not-a-dip', 'ref-dip-shallower', 'ref-dip-deeper', 'ref-dip-equal', 'out-of-range']
const byGroup: Record<string, any> = {}
for (const [group] of groups) {
  byGroup[group] = {
    all: summarise(rows.filter((r) => r.group === group)),
    interior: summarise(rows.filter((r) => r.group === group && r.zone === 'interior')),
    boundary: summarise(rows.filter((r) => r.group === group && r.zone === 'boundary')),
  }
  console.log(`\n=== ${group}: пар ${groups.find((g) => g[0] === group)![1].length}, кадров ${rows.filter((r) => r.group === group).length}`)
  for (const zone of ['all', 'interior', 'boundary']) {
    const s = byGroup[group][zone]
    console.log(`  ${zone.padEnd(9)} n=${String(s.n).padStart(4)} ` + verdicts.map((v) => `${v}=${(s.shares[v] * 100).toFixed(1)}%`).join(' '))
  }
}
console.log('\nгистограмма delta по группе A (pair-level):')
const hist: Record<string, number> = {}
for (const p of A) hist[String(p.delta)] = (hist[String(p.delta)] ?? 0) + 1
console.log(' ', JSON.stringify(Object.fromEntries(Object.entries(hist).sort((a, b) => Number(a[0]) - Number(b[0])))))
console.log('  измеримых пар', A.length, '| ровно Δ=12', hist['12'] ?? 0)

fs.writeFileSync(path.join(path.resolve('.'), 'ref-period-probe-result.json'),
  JSON.stringify({ counts: { A: A.length, B: B.length, C: C.length }, byGroup, deltaHistogram: hist, rows }, null, 1))
console.log('\nwritten ref-period-probe-result.json')
