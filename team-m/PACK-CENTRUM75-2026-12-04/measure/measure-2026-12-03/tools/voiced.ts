// voiced = rms > Otsu(rms) по каждому стему · 256 бинов, все кадры, до слоя и вердикта.
// Плюс пересечения с judged_layerOn на том же дампе (dumps-layer = со слоем).
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, zoneShares, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const DIR = '/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-03/dumps-layer'
const HOP = 1024, SR = 48000, HOP_SEC = HOP / SR

const P: HitParams = {
  hopSamples: HOP, sampleRateHz: SR, confFloor: 0.12,
  zoneInCents: 35.8, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1,
  depthMax: 0.5, octaveCents: 600,
}

interface Row { i: number; t: number; midi: number | null; midiF: number | null; cents: number | null; depth: number; rms: number; refCents: number | null }

/** Otsu по 256 бинам между min и max. Возвращает значение порога: voiced = rms > thr. */
function otsu(values: readonly number[], bins = 256): { thr: number; share: number; between: number } {
  let lo = Infinity, hi = -Infinity
  for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v }
  if (!(hi > lo)) return { thr: hi, share: 0, between: 0 }
  const h = new Float64Array(bins)
  const span = hi - lo
  for (const v of values) {
    let b = Math.floor(((v - lo) / span) * bins)
    if (b >= bins) b = bins - 1
    if (b < 0) b = 0
    h[b] += 1
  }
  const total = values.length
  let sumAll = 0
  for (let b = 0; b < bins; b += 1) sumAll += b * h[b]
  let wB = 0, sumB = 0, best = -1, bestT = 0
  for (let b = 0; b < bins; b += 1) {
    wB += h[b]
    if (wB === 0) continue
    const wF = total - wB
    if (wF === 0) break
    sumB += b * h[b]
    const mB = sumB / wB
    const mF = (sumAll - sumB) / wF
    const between = wB * wF * (mB - mF) * (mB - mF)
    if (between > best) { best = between; bestT = b }
  }
  // порог — верхняя граница выбранного бина (voiced = rms > thr)
  const thr = lo + ((bestT + 1) / bins) * span
  let voiced = 0
  for (const v of values) if (v > thr) voiced += 1
  return { thr, share: voiced / total, between: best }
}

function toSamples(rows: readonly Row[]): HitSample[] {
  return rows.map((r) => {
    const cents = typeof r.midiF === 'number' ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null)
    const conf = r.midi !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
    return {
      frame: {
        tContent: r.t, f0Cents: cents,
        source: cents === null ? 'none' : 'ref',
        unconfirmed: false, conf, depth: r.depth, rms: r.rms,
        octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
      } as Frame,
      targetCents: r.refCents,
    }
  })
}

const slugs = process.argv.slice(2)
const out: string[] = []
out.push('slug,otsu,voicedFrames,voicedShare,judgedLayerOn,voiced_and_judged,judged_not_voiced,judged_not_voiced_share,off_control')
for (const slug of slugs) {
  const rows: Row[] = fs.readFileSync(path.join(DIR, slug + '.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const rms = rows.map((r) => r.rms)
  const o = otsu(rms)
  const v = hitTrack(toSamples(rows), P)
  let judged = 0, vj = 0, jnv = 0
  for (let i = 0; i < rows.length; i += 1) {
    const isVoiced = (rows[i] as Row).rms > o.thr
    const isJudged = (v[i] as { reason: string }).reason === 'ok'
    if (isJudged) {
      judged += 1
      if (isVoiced) vj += 1
      else jnv += 1
    }
  }
  const row = [
    slug, o.thr.toFixed(4), String(Math.round(o.share * rows.length)), (o.share * 100).toFixed(2),
    String(judged), String(vj), String(jnv), ((jnv / judged) * 100).toFixed(2), '',
  ]
  out.push(row.join(','))
  console.error(`${slug}: otsu ${o.thr.toFixed(4)} share ${(o.share * 100).toFixed(2)}% judged ${judged} !voiced ${jnv} (${((jnv / judged) * 100).toFixed(2)}%)`)
}
console.log(out.join('\n'))
