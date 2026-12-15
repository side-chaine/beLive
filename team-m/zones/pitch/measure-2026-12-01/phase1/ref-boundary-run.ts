/**
 * 702 · 01.12 · READ-ONLY. Границы эталона: U, потолок, headroom.
 * Решение объявлено Гвен до прогона: U ≥ 814 ⇒ мы на акустическом потолке.
 */
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../../src/sandbox702/upcoming-notes'
import { rmsShort } from '../../../../../src/sandbox702/pitch/run-populations'
import { refBoundaryEvidence, type BFrame } from '../../../../../src/sandbox702/pitch/ref-boundary-evidence'

const ROOT = path.resolve('..', '..', '..', '..', '..')
const SR = 48000
const N = 2048
const HOP = 1024
const SHIFT = -0.05
const slugs = ['breaking-the-habit', 'crawling', 'in-the-end', 'points-of-authority', 'unforgiven-ii']
const gapData = JSON.parse(fs.readFileSync(path.join(path.resolve('.'), 'alloc-gap.json'), 'utf8')).perTrack

const tot = {
  refTotal: 0, boundaries: 0, U: 0, ceiling: 0, pairedMax: 0, headroom: 0,
  classes: {} as Record<string, number>,
}
const perTrack: Record<string, any> = {}

console.log('трек                   ref  границ  pitch  gap  energy  unmarked  short  drift   ceiling  pairedMax  headroom')
for (const slug of slugs) {
  const refRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'),
  ).notes as Array<{ t0: number; t1: number; midi: number }>
  const ref = refRaw.map((r) => ({ t0: r.t0 + SHIFT, t1: r.t1 + SHIFT, midi: r.midi }))
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  const pcm = new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
  const frames: BFrame[] = []
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    const d: any = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: 'both', octMode: 'off' })
    frames.push({
      timeSec: (off + N / 2) / SR,
      rms: rmsShort(pcm, off, HOP),
      midiF: d.midiF,
    })
  }
  const pairedMax = gapData[slug].pairedMax
  const r = refBoundaryEvidence(ref, frames, {
    sampleRate: SR, hopSamples: HOP, frameSize: N, pairedMax, pcm,
  })
  perTrack[slug] = {
    refTotal: r.refTotal, boundaries: r.boundaries, counts: r.counts,
    U: r.U, ceiling: r.ceiling, pairedMax, headroom: r.headroom,
    dipDepth: [r.dipDepthP10, r.dipDepthP50, r.dipDepthP90],
    invariantHolds: r.invariantHolds,
    rows: r.rows.map((x) => [x.cls, +x.dipDepth?.toFixed?.(3) || null]),
  }
  tot.refTotal += r.refTotal
  tot.boundaries += r.boundaries
  tot.U += r.U
  tot.ceiling += r.ceiling
  tot.pairedMax += pairedMax
  tot.headroom += r.headroom ?? 0
  for (const [k, v] of Object.entries(r.counts)) tot.classes[k] = (tot.classes[k] ?? 0) + v
  console.log(
    slug.padEnd(22),
    `${String(r.refTotal).padStart(4)} ${String(r.boundaries).padStart(6)}` +
    ` ${String(r.counts['pitch-marked']).padStart(6)} ${String(r.counts.gapped).padStart(4)}` +
    ` ${String(r.counts['energy-marked']).padStart(6)} ${String(r.counts.unmarked).padStart(9)}` +
    ` ${String(r.counts['too-short']).padStart(6)} ${String(r.counts.drifting).padStart(6)}` +
    ` ${String(r.ceiling).padStart(9)} ${String(pairedMax).padStart(10)} ${String(r.headroom).padStart(9)}`,
  )
}

console.log('\n=== КОРПУС ===')
console.log(JSON.stringify(tot, null, 1))
const verdict = tot.U >= 814
  ? 'U ≥ 814: pairedMax на акустическом потолке — гранулярность закрыта по построению'
  : tot.U >= 648
    ? `648 ≤ U < 814: дефицит объясняет ${(tot.U / 814 * 100).toFixed(1)} %, остаток ${814 - tot.U} наш`
    : 'U < 648: эталон в основном акустически размечен — провал наш'
console.log('\nВЕРДИКТ:', verdict)
console.log('инварианты Σ counts = refTotal − 1:', Object.values(perTrack).every((x: any) => x.invariantHolds))

fs.writeFileSync(path.join(path.resolve('.'), 'ref-boundary-result.json'), JSON.stringify({ tot, perTrack, verdict }, null, 1))
console.log('written ref-boundary-result.json')
