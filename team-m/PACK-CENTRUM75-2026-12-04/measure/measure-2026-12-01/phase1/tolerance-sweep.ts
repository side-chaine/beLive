/**
 * 702 · 01.12 · READ-ONLY. Обещание Гвен: выгрузка на 84 нотах oct1 + свип tolerance.
 *
 * Две части:
 *  A. Для каждой из 84 пар «выше на октаву» (d ≈ 12) — столбцы cmnd[τ] и cmnd[2τ].
 *     Если gain существенно положительный, механизм допуска подтверждён.
 *  B. Свип tolerance ∈ {0.10 … 0.00} при octMode='off', 5 треков.
 *     Гейт по её правилу для ПАРАМЕТРА (не для подмножества):
 *        net = fixed − 2·broken > 0, ни один трек не теряет exact,
 *        below ≤ 18, uncovered не растёт.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { computeCmnd } from '../../../../../src/sandbox702/pitch/yin-core'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import { decomposeMiss, type FrameLike, type Span } from '../../../../../src/sandbox702/pitch/miss-decomposition'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const TOLS = [0.1, 0.08, 0.06, 0.04, 0.02, 0.0]
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']

function blobs(rows: any[]) {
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

const tauMax = Math.min(Math.floor(SR / 65), N - 2)
const tauMin = Math.max(2, Math.floor(SR / 1050))
const evalLag = (cmnd: Float32Array, lag: number) => {
  const h = Math.round(lag)
  if (h <= tauMin + 1 || h >= tauMax) return null
  let hm = h
  for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) {
    if (cmnd[t] < cmnd[hm]) hm = t
  }
  return hm
}

const agg: Record<string, any> = {}
for (const t of TOLS) agg[t] = { exact: 0, below: 0, above: 0, other: 0, miss: 0, uncovered: 0, our: 0, ref: 0, fixed: 0, broken: 0 }
const perTrack: Record<string, any> = {}
const oct1Dump: any[] = []
const controlDump: any[] = []

for (const slug of slugs) {
  const refRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))

  // Базовый проход (tolerance=0.10) — он же источник колонок для 84 нот.
  const baseAll: FrameLike[] = []
  const baseVoiced: any[] = []
  const baseFrames: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const frame = pcm.subarray(off, off + N)
    const d = detectFrameMidi(frame, SR, { residueMode: 'both', octMode: 'off', tolerance: 0.1, octDebug: true })
    const t = (off + N / 2) / SR
    baseAll.push({ timeSec: t, midi: d.midi, rms: d.rms ?? 0, depth: d.depth })
    baseFrames.push({ t, frame, d })
    if (d.midi !== null) {baseVoiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })}
  }
  const st = stabilizeFrames(baseVoiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const baseNotes = blobs(cls.rows as any[]) as Span[]
  const baseCanon = matchCanon(baseNotes as any, refRaw as any, SHIFT)
  const baseRep = decomposeMiss(ref, baseNotes, baseAll)
  const baseCorrect = new Set(
    baseCanon.pairs.filter((p: any) => p.cls === 'exact').map((p: any) => p.refIndex),
  )

  // A. 84 пар «выше на октаву»: d ≈ 12.
  for (const p of baseCanon.pairs) {
    if (p.cls !== 'up') continue
    const d = baseNotes[p.noteIndex].midi - refRaw[p.refIndex].midi
    if (Math.abs(d - 12) > 1.5) continue
    const t0 = baseNotes[p.noteIndex].t0
    let best: any = null
    let bestDt = Infinity
    for (const f of baseFrames) if (Math.abs(f.t - t0) < bestDt) {bestDt = Math.abs(f.t - t0); best = f}
    if (!best || !best.d.tauPick) continue
    const { cmnd } = computeCmnd(best.frame, tauMax, tauMin)
    const tau = best.d.tauPick
    const h2 = evalLag(cmnd, tau * 2)
    if (h2 === null) continue
    oct1Dump.push({
      slug, refIdx: p.refIndex, refMidi: refRaw[p.refIndex].midi,
      refT0: +refRaw[p.refIndex].t0.toFixed(2), refT1: +refRaw[p.refIndex].t1.toFixed(2),
      tauPick: tau, cmndPick: +cmnd[tau].toFixed(5), tau2: h2,
      cmnd2: +cmnd[h2].toFixed(5), gain: +(cmnd[tau] - cmnd[h2]).toFixed(5),
      rms: +(best.d.rms ?? 0).toFixed(4), midiF: +(best.d.midiF ?? 0).toFixed(2),
    })
  }

  // Контроль: апериодические кадры (depth > 0.5) — цена tightening на рыке.
  const controls = baseFrames.filter((f) => f.d.midi !== null && f.d.depth > 0.5)
  const step = Math.max(1, Math.floor(controls.length / 84))
  for (let i = 0; i < controls.length; i += step) {
    const f = controls[i]
    if (!f.d.tauPick) continue
    const { cmnd } = computeCmnd(f.frame, tauMax, tauMin)
    const h2 = evalLag(cmnd, f.d.tauPick * 2)
    if (h2 === null) continue
    controlDump.push({
      slug, t: +f.t.toFixed(2), tauPick: f.d.tauPick,
      gain: +(cmnd[f.d.tauPick] - cmnd[h2]).toFixed(5),
      rms: +(f.d.rms ?? 0).toFixed(4), depth: +f.d.depth.toFixed(3),
    })
  }

  // B. Свип tolerance — каждый заново прогоняем детектор.
  perTrack[slug] = {}
  for (const tol of TOLS) {
    const all: FrameLike[] = []
    const voiced: any[] = []
    for (let off = 0; off + N <= pcm.length; off += HOP) {
      const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off', tolerance: tol })
      const t = (off + N / 2) / SR
      all.push({ timeSec: t, midi: d.midi, rms: d.rms ?? 0, depth: d.depth })
      if (d.midi !== null) {voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })}
    }
    const st2 = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
    const cls2 = classifyOctFragments(st2 as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
    const notes = blobs(cls2.rows as any[]) as Span[]
    const c = matchCanon(notes as any, refRaw as any, SHIFT)
    const rep = decomposeMiss(ref, notes, all)
    const correct = new Set(c.pairs.filter((p: any) => p.cls === 'exact').map((p: any) => p.refIndex))
    let fixed = 0, broken = 0
    for (let i = 0; i < refRaw.length; i++) {
      if (!baseCorrect.has(i) && correct.has(i)) fixed++
      if (baseCorrect.has(i) && !correct.has(i)) broken++
    }
    perTrack[slug][tol] = {
      our: notes.length, exact: c.counts.exact, below: c.counts.down, above: c.counts.up,
      other: c.counts.other, miss: c.counts.missed, uncovered: rep.uncovered, fixed, broken,
    }
    const a = agg[tol]
    a.our += notes.length; a.exact += c.counts.exact; a.below += c.counts.down
    a.above += c.counts.up; a.other += c.counts.other; a.miss += c.counts.missed
    a.uncovered += rep.uncovered; a.fixed += fixed; a.broken += broken; a.ref += refRaw.length
  }
}

const q = (xs: number[], p: number) => {
  if (!xs.length) return null
  const a = [...xs].sort((x, y) => x - y)
  return +a[Math.min(a.length - 1, Math.max(0, Math.floor(p * (a.length - 1))))].toFixed(5)
}
const gains = oct1Dump.map((r) => r.gain)
const cgains = controlDump.map((r) => r.gain)
console.log('A. 84 нот oct1: найдено', oct1Dump.length,
  '| gain med', q(gains, 0.5), 'p10', q(gains, 0.1), 'p90', q(gains, 0.9),
  '| доля gain>0', +(gains.filter((g) => g > 0).length / Math.max(1, gains.length)).toFixed(3))
console.log('   контроль апериодических кадров: n', controlDump.length,
  '| gain med', q(cgains, 0.5), 'p10', q(cgains, 0.1), 'p90', q(cgains, 0.9))
console.log('\nB. свип tolerance при octMode=off')
console.log('tol    точно  ниже  выше  иное  мимо  uncovered   fixed  broken   net=fix-2br')
for (const tol of TOLS) {
  const a = agg[tol]
  console.log(
    `${tol.toFixed(2)}  ${String(a.exact).padStart(5)}  ${String(a.below).padStart(4)}  ${String(a.above).padStart(4)}` +
    `  ${String(a.other).padStart(4)}  ${String(a.miss).padStart(4)}  ${String(a.uncovered).padStart(9)}` +
    `  ${String(a.fixed).padStart(6)}  ${String(a.broken).padStart(6)}  ${String(a.fixed - 2 * a.broken).padStart(8)}`,
  )
}
console.log('\nпо трекам: tol → exact / below / uncovered / net')
for (const slug of slugs) {
  console.log('  ' + slug.padEnd(22) + TOLS.map((tol) => {
    const x = perTrack[slug][tol]
    return `${tol.toFixed(2)}:${x.exact}/${x.below}/${x.uncovered}/${x.fixed - 2 * x.broken}`
  }).join('  '))
}
const pass = TOLS.filter((tol) => {
  const a = agg[tol]
  if (!(a.fixed - 2 * a.broken > 0) || a.below > 18 || a.uncovered > agg[0.1].uncovered) return false
  return slugs.every((s) => perTrack[s][tol].exact >= perTrack[s][0.1].exact)
})
console.log('\nгейт пройден на tolerance:', pass.length ? pass.join(', ') : 'НИ ОДНОЙ ТОЧКИ')

fs.writeFileSync(path.join(path.resolve('.'), 'tolerance-sweep.json'),
  JSON.stringify({ agg, perTrack, oct1Dump, controlDump, pass }, null, 1))
console.log('written tolerance-sweep.json')
