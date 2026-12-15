// pitch/hit-signal.ts · R2 · per-frame API из ответа Гвен (SHA 270eece9f94bf510 / 77ad05cca9cb1e1d).
// Скопировано дословно из §5, кроме импорта типа (в прогоне — локальный путь).
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

export type Zone = 'in' | 'above' | 'below' | 'unclear'
export type HitReason =
  | 'ok' | 'pending' | 'gap' | 'no-pitch' | 'no-target' | 'not-ref'
  | 'unconfirmed' | 'veto' | 'low-conf' | 'creak' | 'aperiodic' | 'octave' | 'no-window'

export interface HitSample { frame: Frame; targetCents: number | null }
export interface HitVerdict {
  zone: Zone; reason: HitReason
  devCents: number | null; statCents: number | null; n: number
}
export interface HitParams {
  hopSamples: number; sampleRateHz: number; confFloor: number
  zoneInCents: number; zoneOutCents: number
  windowFrames: number; confirmFrames: number; maxGapFrames: number
  depthMax: number; octaveCents: number
}

const absent = (s: HitSample): boolean =>
  s.frame.f0Cents === null || s.targetCents === null

function unusable(s: HitSample, p: HitParams): HitReason | null {
  const f = s.frame
  if (f.f0Cents === null) return 'no-pitch'
  if (s.targetCents === null) return 'no-target'
  if (f.source !== 'ref') return 'not-ref'
  if (f.unconfirmed) return 'unconfirmed'
  if (f.vetoReason !== null) return 'veto'
  if (!(f.conf >= p.confFloor)) return 'low-conf'
  if (f.creak) return 'creak'
  if (f.depth !== null && f.depth >= p.depthMax) return 'aperiodic'
  return null
}

const devOf = (s: HitSample): number =>
  (s.frame.f0Cents as number) - (s.targetCents as number)

export function statAt(s: readonly HitSample[], i: number, p: HitParams): { med: number; n: number } | null {
  const t = (s[i] as HitSample).targetCents
  const vals: number[] = []
  for (let j = Math.max(0, i - p.windowFrames + 1); j <= i; j += 1) {
    const q = s[j] as HitSample
    if (absent(q) || q.targetCents !== t || unusable(q, p) !== null) continue
    vals.push(devOf(q))
  }
  if (vals.length === 0) return null
  vals.sort((a, b) => a - b)
  return { med: vals[vals.length >> 1] as number, n: vals.length }
}

const zoneOf = (v: number, thr: number): Zone =>
  Math.abs(v) <= thr ? 'in' : v > 0 ? 'above' : 'below'

export function hitTrack(samples: readonly HitSample[], p: HitParams): HitVerdict[] {
  const out: HitVerdict[] = []
  let zone: Zone = 'unclear', pending: Zone | null = null, run = 0, gap = 0
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i] as HitSample
    if (absent(s)) {
      gap += 1
      if (gap > p.maxGapFrames) { zone = 'unclear'; pending = null; run = 0 }
      out.push({ zone: gap <= p.maxGapFrames ? zone : 'unclear', reason: 'gap', devCents: null, statCents: null, n: 0 })
      continue
    }
    gap = 0
    const dev = devOf(s)
    const why = unusable(s, p) ?? (Math.abs(dev) >= p.octaveCents ? 'octave' : null)
    if (why !== null) {
      zone = 'unclear'; pending = null; run = 0
      out.push({ zone: 'unclear', reason: why, devCents: dev, statCents: null, n: 0 })
      continue
    }
    const w = statAt(samples, i, p)
    if (w === null) {
      zone = 'unclear'; pending = null; run = 0
      out.push({ zone: 'unclear', reason: 'no-window', devCents: dev, statCents: null, n: 0 })
      continue
    }
    if (Math.abs(w.med) >= p.octaveCents) {
      zone = 'unclear'; pending = null; run = 0
      out.push({ zone: 'unclear', reason: 'octave', devCents: dev, statCents: w.med, n: w.n })
      continue
    }
    const cand = zoneOf(w.med, zone === 'in' ? p.zoneOutCents : p.zoneInCents)
    if (cand === zone) { pending = null; run = 0 }
    else {
      if (pending === cand) run += 1
      else { pending = cand; run = 1 }
      if (run >= p.confirmFrames) { zone = cand; pending = null; run = 0 }
    }
    out.push({ zone, reason: zone === 'unclear' ? 'pending' : 'ok', devCents: dev, statCents: w.med, n: w.n })
  }
  return out
}

function lastReset(s: readonly HitSample[], j0: number, p: HitParams): number {
  for (let j = j0; j >= 0; j -= 1) {
    const q = s[j] as HitSample
    if (absent(q)) {
      let g = 0
      for (let k = j; k >= 0 && absent(s[k] as HitSample); k -= 1) g += 1
      if (g > p.maxGapFrames) return j
      continue
    }
    if (unusable(q, p) !== null) return j
    if (Math.abs(devOf(q)) >= p.octaveCents) return j
    const w = statAt(s, j, p)
    if (w === null || Math.abs(w.med) >= p.octaveCents) return j
  }
  return 0
}

export function hitAt(samples: readonly HitSample[], i: number, p: HitParams): HitVerdict {
  const j0 = Math.max(0, i - p.windowFrames + 1)
  const r = lastReset(samples, j0, p)
  const from = Math.max(0, r - (p.windowFrames - 1))
  const tail = hitTrack(samples.slice(from, i + 1), p)
  return tail[i - from] as HitVerdict
}
