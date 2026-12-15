/**
 * 702 · 01.12 · READ-ONLY. Разложение 836 «мимо» на 5 треках в ветке off.
 *
 * Вопрос Гвен: сколько из 836 принадлежит детектору, а сколько задано арифметикой
 * one-to-one аллокации. Публикуем: ourTotal, forcedFloor, covered, uncovered,
 * consumed, пять бакетов, coverPitchMatchShare.
 *
 * Кадры собираются ВСЕ (включая без высоты) — иначе бакет `no-pitch` не отличить
 * от `silent`, а это разные болезни с разным лечением.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../../src/components/pitchviz/oct-fragment-classifier'
import { buildContour } from '../../../../../src/sandbox702/pitchline/buildContour'
import { matchCanon } from './canon-c1'
import { decomposeMiss, type FrameLike, type Span } from '../../../../../src/sandbox702/pitch/miss-decomposition'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05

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

const totals = {
  refTotal: 0, ourTotal: 0, paired: 0, miss: 0, covered: 0,
  uncovered: 0, consumed: 0, forcedFloor: 0,
  exact: 0, below: 0, above: 0, other: 0,
}
const bucketsAll: Record<string, number> = {}
const rowStats: Record<string, any[]> = {}
const perTrack: Record<string, any> = {}

for (const slug of slugs) {
  const refRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))

  const allFrames: FrameLike[] = []
  const voiced: any[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    const t = (off + N / 2) / SR
    allFrames.push({ timeSec: t, midi: d.midi, rms: d.rms ?? 0, depth: d.depth })
    if (d.midi !== null) {
      voiced.push({ timeSec: t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb })
    }
  }
  const st = stabilizeFrames(voiced as any, { octaveDipLift: true }) as any[]
  const cls = classifyOctFragments(st as any, { W: 13, G: 4, Lmax: 8, dtSec: HOP / 44100, glissMinStPerSec: 0.5 } as any) as any
  const notes = blobs(cls.rows as any[]) as Span[]

  const canon = matchCanon(notes as any, refRaw as any, SHIFT)
  const rep = decomposeMiss(ref, notes, allFrames)

  perTrack[slug] = {
    ref: ref.length, our: notes.length, forcedFloor: rep.forcedFloor,
    exact: canon.counts.exact, below: canon.counts.down, above: canon.counts.up,
    other: canon.counts.other, miss: canon.counts.missed,
    covered: rep.covered, uncovered: rep.uncovered, consumed: rep.consumed,
    buckets: rep.buckets, coverPitch: +rep.coverPitchMatchShare.toFixed(3),
    structureHolds: rep.structureHolds,
  }

  totals.refTotal += ref.length
  totals.ourTotal += notes.length
  totals.paired += rep.paired
  totals.miss += canon.counts.missed
  totals.covered += rep.covered
  totals.uncovered += rep.uncovered
  totals.consumed += rep.consumed
  totals.forcedFloor += rep.forcedFloor
  totals.exact += canon.counts.exact
  totals.below += canon.counts.down
  totals.above += canon.counts.up
  totals.other += canon.counts.other
  for (const [k, v] of Object.entries(rep.buckets)) bucketsAll[k] = (bucketsAll[k] ?? 0) + v
  for (const row of rep.rows) { (rowStats[row.kind] = rowStats[row.kind] ?? []).push({ len: row.refLenSec, vs: row.voicedShare, rms: row.rmsMax, depth: row.depthMin, midi: row.refMidi }) }

  console.log(
    slug.padEnd(22),
    `ref=${String(ref.length).padStart(4)} our=${String(notes.length).padStart(4)}`,
    `floor=${String(rep.forcedFloor).padStart(3)}`,
    `miss=${String(canon.counts.missed).padStart(3)}`,
    `covered=${String(rep.covered).padStart(4)} uncovered=${String(rep.uncovered).padStart(3)} consumed=${String(rep.consumed).padStart(3)}`,
    `pitchMatch=${rep.coverPitchMatchShare.toFixed(3)}`,
  )
}

console.log('\n=== КОРПУС ===')
console.log('refTotal', totals.refTotal, '| ourTotal', totals.ourTotal, '| paired', totals.paired)
console.log('miss', totals.miss, '| forcedFloor', totals.forcedFloor,
  `(${(totals.forcedFloor / Math.max(1, totals.miss) * 100).toFixed(1)} % от miss)`)
console.log('covered', totals.covered, '| uncovered', totals.uncovered, '| consumed', totals.consumed)
console.log('проверка miss = uncovered + consumed:',
  totals.miss === totals.uncovered + totals.consumed ? 'OK (тождество)' : `СЛОМАНО (${totals.miss} vs ${totals.uncovered + totals.consumed})`)
console.log('covered >= paired:', totals.covered >= totals.paired)
console.log('\nбакеты:')
for (const [k, v] of Object.entries(bucketsAll).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(26)} ${String(v).padStart(4)}  ${(v / Math.max(1, totals.miss) * 100).toFixed(1)} %`)
}
console.log('\nклассы C1 для сверки: точно', totals.exact, 'ниже', totals.below, 'выше', totals.above, 'иное', totals.other, 'мимо', totals.miss)

const q = (xs: number[], p: number) => {
  if (!xs.length) return null
  const a = [...xs].sort((x, y) => x - y)
  return +a[Math.min(a.length - 1, Math.max(0, Math.floor(p * (a.length - 1))))].toFixed(3)
}
console.log('\nхарактеристики бакетов (медиана / p10 / p90):')
for (const [k, rs] of Object.entries(rowStats)) {
  const len = rs.map((r) => r.len)
  const vs = rs.map((r) => r.vs)
  const rms = rs.map((r) => r.rms).filter((x: any): x is number => typeof x === 'number')
  const dep = rs.map((r) => r.depth).filter((x: any): x is number => typeof x === 'number')
  console.log(
    '  ' + k.padEnd(26),
    'n=' + String(rs.length).padStart(4),
    'len med=' + q(len, 0.5) + ' p10=' + q(len, 0.1) + ' p90=' + q(len, 0.9),
    '| voicedShare med=' + q(vs, 0.5),
    '| rms med=' + q(rms, 0.5),
    '| depth med=' + q(dep, 0.5),
  )
}

fs.writeFileSync(path.join(path.resolve('.'), 'miss-decomposition.json'),
  JSON.stringify({ totals, buckets: bucketsAll, perTrack, rowStats }, null, 1))
console.log('\nwritten miss-decomposition.json')
