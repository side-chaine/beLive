/**
 * 702 · 01.12 · READ-ONLY. Матрица ошибок вето odd(g) на НАШИХ кадрах.
 *
 * Вопрос не «разделяет ли признак», а «что он делает с решениями слоя»:
 *   FP = доля ВЕРНЫХ кадров, которым вето разрешило подъём (это и есть убыток);
 *   TP = доля ПРИЗРАЧНЫХ кадров, которым вето разрешило подъём (это польза).
 * Гоняем правило liftAllowed при разных π и ищем, есть ли рабочая точка.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { oddCombScore } from '../../../../../src/sandbox702/pitch/odd-comb'
import { hannCopy } from '../../../../../src/sandbox702/pitch/octave-evidence'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

type Row = { cls: string; o: number; oUp: number; oLo: number }

function collect(slug: string): Row[] {
  const ref = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const buf = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
  const rows: Row[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const t = (off + N / 2) / SR
    const d = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both' })
    if (d.midi === null) continue
    const tt = t + SHIFT
    const r = ref.find((q) => tt >= q.t0 && tt <= q.t1)
    if (!r) continue
    const dd = (d.midi as number) - r.midi
    const cls = Math.abs(dd) <= 1 ? 'exact' : dd <= -11 ? 'below' : dd >= 11 ? 'above' : 'other'
    const fr = pcm.subarray(off, off + N)
    const w = hannCopy(fr)
    const g = hzOf(typeof d.midiF === 'number' ? d.midiF : d.midi)
    rows.push({
      cls,
      o: oddCombScore(fr, SR, g, w).score,
      oUp: oddCombScore(fr, SR, 2 * g, w).score,
      oLo: oddCombScore(fr, SR, g / 2, w).score,
    })
  }
  return rows
}

function ruleMetrics(rows: Row[], pi: number) {
  // liftAllowed: cur < pi && up >= pi
  const allows = (r: Row) => r.o < pi && r.oUp >= pi
  const exact = rows.filter((r) => r.cls === 'exact')
  const below = rows.filter((r) => r.cls === 'below')
  const fp = exact.filter(allows).length
  const tp = below.filter(allows).length
  return {
    pi,
    fp: exact.length ? +(fp / exact.length).toFixed(4) : null,
    tp: below.length ? +(tp / below.length).toFixed(4) : null,
    fpN: fp,
    tpN: tp,
    exactN: exact.length,
    belowN: below.length,
    precision: fp + tp > 0 ? +(tp / (fp + tp)).toFixed(4) : null,
  }
}

const tracks = process.argv.slice(2)
const targets = tracks.length ? tracks : ['breaking-the-habit', 'crawling', 'papercut', 'with-you']
const grid = [5, 10, 15, 20, 27.25, 35, 45, 60, 80, 120]
const out: Record<string, unknown> = {}
for (const slug of targets) {
  const rows = collect(slug)
  const counts: Record<string, number> = {}
  for (const r of rows) counts[r.cls] = (counts[r.cls] ?? 0) + 1
  const curve = grid.map((pi) => ruleMetrics(rows, pi))
  out[slug] = { counts, curve }
  console.log('===', slug, JSON.stringify(counts))
  for (const c of curve) {
    console.log(
      `  pi=${String(c.pi).padStart(6)}  FP(exact lifted)=${String(c.fp).padStart(6)} (${c.fpN}/${c.exactN})  TP(below lifted)=${String(c.tp).padStart(6)} (${c.tpN}/${c.belowN})  precision=${c.precision}`,
    )
  }
}
fs.writeFileSync(path.join(path.resolve('.'), 'odd-veto-matrix.json'), JSON.stringify(out, null, 1))
console.log('written odd-veto-matrix.json')
