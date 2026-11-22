// VB8 A8 · render-only contour stabilizer (sandbox flag ?a8=1).
// Port of the Center-accepted scratch harness: A7 snap-to-trend plus
// vibMask hysteresis over the full vibrato run. Does not mutate input frames,
// does not change canon/adapter/analysis/frames, and never edits data.ref.
import type { Frame } from './contract'

export interface A8Options {
  /** seconds per frame: meta.hopSamples / meta.sr */
  hopSec: number
  /** frames below this confidence are never snapped */
  confFloor: number
  /** maximal internal gap closed by vibrato hysteresis */
  maxGap?: number
}

export interface A8RejectStats {
  notRef: number
  nullF0: number
  unconfirmed: number
  lowConf: number
  residue: number
  creak: number
  octUp: number
  veto: number
  depth: number
}

export interface A8Stats {
  eligible: number
  support: number
  supportRuns: number
  vibMask: number
  baseVibMask: number
  snapped: number
  spikeGuard: number
  blocks: number
  reject: A8RejectStats
}

export interface A8Result {
  frames: Frame[]
  stats: A8Stats
}

const emptyStats = (): A8Stats => ({
  eligible: 0, support: 0, supportRuns: 0, vibMask: 0,
  baseVibMask: 0, snapped: 0, spikeGuard: 0, blocks: 0,
  reject: {
    notRef: 0, nullF0: 0, unconfirmed: 0, lowConf: 0,
    residue: 0, creak: 0, octUp: 0, veto: 0, depth: 0,
  },
})

const median = (a: readonly number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s[s.length >> 1]
}

/** med7 width + avg3, same scheme as the canonical reference line, render-only. */
function trend(cs: readonly number[]): number[] {
  const n = cs.length
  const m = cs.map((_, i) => median(cs.slice(Math.max(0, i - 3), Math.min(n, i + 4))))
  return m.map((_, i) => {
    const lo = Math.max(0, i - 1), hi = Math.min(n, i + 2)
    let sum = 0
    for (let k = lo; k < hi; k++) sum += m[k]
    return sum / (hi - lo)
  })
}

/** Honest vibrato base: w21 window (about 0.49 s at 44.1 k/1024), not med7. */
function trendW21(cs: readonly number[]): number[] {
  const n = cs.length, out: number[] = []
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - 21), hi = Math.min(n, i + 22)
    let sum = 0
    for (let k = lo; k < hi; k++) sum += cs[k]
    out.push(sum / (hi - lo))
  }
  return out
}

type Basis = 'med7' | 'w21'
interface VibFeature { rate: number; R: number; extent: number }

function vibFeature(cs: readonly number[], basis: Basis, hopSec: number): VibFeature {
  if (cs.length < 3) return { rate: 0, R: 0, extent: 0 }
  const tr = basis === 'w21' ? trendW21(cs) : trend(cs)
  const res = cs.map((c, i) => c - tr[i])
  const n = res.length
  let maxRes = 0
  for (const v of res) maxRes = Math.max(maxRes, Math.abs(v))
  // Deadband: a perfectly flat render must not produce fake periodicity
  // from floating-point summation noise (Center erratum, 300/300 proof).
  if (maxRes < 1e-9) return { rate: 0, R: 0, extent: 0 }
  const mean = res.reduce((a, b) => a + b, 0) / n
  const x = res.map((v) => v - mean)
  let best = { rate: 0, R: 0 }
  const sr = 1 / Math.max(1e-9, hopSec)
  for (let f = 3; f <= 8; f += 0.25) {
    const lag = Math.round(sr / f)
    if (lag >= n) continue
    let num = 0, den = 0
    for (let i = 0; i < n - lag; i++) { num += x[i] * x[i + lag]; den += x[i] * x[i] }
    const R = den > 0 ? num / den : 0
    if (R > best.R) best = { rate: f, R }
  }
  const sorted = [...res].sort((a, b) => a - b)
  const extent = (sorted[Math.floor(0.95 * (n - 1))] - sorted[Math.floor(0.05 * (n - 1))]) / 2
  return { rate: best.rate, R: best.R, extent }
}

interface MaskResult { mask: boolean[]; raw: boolean[]; relaxed: boolean[] }

function vibratoMask(cs: readonly number[], hopSec: number, maxGap: number, hysteresis: boolean): MaskResult {
  const n = cs.length
  const tr = trend(cs)
  const raw = new Array<boolean>(n).fill(false)
  const feat: Array<VibFeature | null> = new Array(n).fill(null)
  const w = Math.min(43, Math.floor(n / 2))
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - w), hi = Math.min(n, i + w + 1)
    if (hi - lo < 20) continue
    const f = vibFeature(cs.slice(lo, hi), 'w21', hopSec)
    feat[i] = f
    const isVib = f.R >= 0.7 && f.rate >= 4 && f.rate <= 7 && f.extent >= 16
    if (isVib && Math.abs(cs[i] - tr[i]) > 6) raw[i] = true
  }
  const relaxed = feat.map((f) => !!f && f.R >= 0.55 && f.rate >= 4 && f.rate <= 7 && f.extent >= 12)
  const mask = raw.slice()
  if (hysteresis) {
    let i = 0
    while (i < n) {
      if (!raw[i]) { i++; continue }
      let j = i
      while (j + 1 < n) {
        if (raw[j + 1]) { j++; continue }
        let k = j + 1, cnt = 0
        while (k < n && !raw[k] && cnt < maxGap && relaxed[k]) { cnt++; k++ }
        if (k < n && raw[k]) {
          for (let m = j + 1; m < k; m++) mask[m] = true
          j = k
          continue
        }
        break
      }
      i = j + 1
    }
  }
  return { mask, raw, relaxed }
}

/** A7/A8 support: med7 trend derivative <=10¢ for 17 consecutive frames. */
function supportMask(cs: readonly number[]): boolean[] {
  const n = cs.length, tr = trend(cs)
  const der = tr.map((c, i) => (i ? Math.abs(c - tr[i - 1]) : 0))
  const sup = new Array<boolean>(n).fill(false)
  let run = 0
  for (let i = 0; i < n; i++) {
    if (der[i] <= 10) run++; else run = 0
    if (run >= 17) for (let k = Math.max(0, i - 16); k <= i; k++) sup[k] = true
  }
  return sup
}

function runCount(mask: readonly boolean[]): number {
  let n = 0
  for (let i = 0; i < mask.length; i++) if (mask[i] && (!i || !mask[i - 1])) n++
  return n
}

type RejectReason = keyof A8RejectStats

/** Only confident, solid-eligible reference frames take part. Flags are preserved. */
function rejectReason(f: Frame, confFloor: number): RejectReason | null {
  if (f.source !== 'ref') return 'notRef'
  if (f.f0Cents === null) return 'nullF0'
  if (f.unconfirmed) return 'unconfirmed'
  if (f.conf < confFloor) return 'lowConf'
  if (f.residue) return 'residue'
  if (f.creak) return 'creak'
  if (f.octUp) return 'octUp'
  if (f.vetoReason !== null) return 'veto'
  if (f.depth !== null && f.depth >= 0.5) return 'depth'
  return null
}

/**
 * Render-only A8 transform. Input frames are never mutated: every changed frame
 * is copied with only f0Cents replaced. Null / uncertain / seam frames stay raw.
 */
export function applyA8ToFrames(frames: readonly Frame[], opts: A8Options): A8Result {
  if (frames.length === 0) return { frames: [], stats: emptyStats() }
  const hopSec = Math.max(1e-9, opts.hopSec)
  const maxGap = opts.maxGap ?? 10
  const confFloor = Number.isFinite(opts.confFloor) ? opts.confFloor : 0.5
  const out = frames.map((f) => ({ ...f }))
  const stats: A8Stats = emptyStats()

  let i = 0
  while (i < frames.length) {
    const why = rejectReason(frames[i], confFloor)
    if (why !== null) { stats.reject[why]++; i++; continue }
    let j = i
    while (j < frames.length && rejectReason(frames[j], confFloor) === null) j++
    const block = frames.slice(i, j).map((f) => f.f0Cents as number)
    if (block.length >= 20) {
      stats.blocks++
      stats.eligible += block.length
      const sup = supportMask(block)
      const base = vibratoMask(block, hopSec, maxGap, false)
      const vm = vibratoMask(block, hopSec, maxGap, true)
      const tr = trend(block)
      stats.support += sup.reduce((a, b) => a + (b ? 1 : 0), 0)
      stats.supportRuns += runCount(sup)
      stats.baseVibMask += base.mask.reduce((a, b) => a + (b ? 1 : 0), 0)
      stats.vibMask += vm.mask.reduce((a, b) => a + (b ? 1 : 0), 0)
      for (let k = 0; k < block.length; k++) {
        const dev = Math.abs(block[k] - tr[k])
        if (dev > 200) stats.spikeGuard++
        if (sup[k] && !vm.mask[k]) {
          out[i + k].f0Cents = tr[k]
          stats.snapped++
        }
      }
    }
    i = j
  }
  return { frames: out, stats }
}

/** Compact string for the sandbox probe; Center's field names, not UI prose. */
export function a8Probe(stats: A8Stats) {
  return {
    ...stats,
    gate: stats.snapped > 0 || stats.eligible === 0 ? 'active' : 'no-op',
  }
}
