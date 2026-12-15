export type CanonicalMode = 'raw' | 'med5' | 'med7' | 'unwrap' | 'smart'
export type ReferenceFilterMode = CanonicalMode | 'median5' | 'median7' | 'hybrid'

export interface ReferencePoint {
  t: number
  c: number
  conf: number
}

export interface ReferenceSamplePoint extends ReferencePoint {
  gap: false
  frame: number
}

export interface ReferenceGapPoint {
  gap: true
  t: number
}

export type ReferenceLinePoint = ReferenceSamplePoint | ReferenceGapPoint

export interface RejectedOutlier {
  t: number
  c: number
}

export interface ReferenceFilterOptions {
  mode: ReferenceFilterMode
  jumpCents?: number
  gapMs?: number
  markerThresholdCents?: number
}

export interface ReferenceFilterStats {
  points: number
  jumpCents: number
  gapMs: number
  markerThresholdCents: number
  jumpsBefore: number
  jumpsAfter: number
  rejected: number
}

export interface ReferenceFilterResult {
  line: ReferenceLinePoint[]
  rejected: RejectedOutlier[]
  stats: ReferenceFilterStats
}

export interface RefFrameLike {
  tContent: number
  f0Cents: number | null
  conf: number
}

const MODE_ALIAS: Record<ReferenceFilterMode, CanonicalMode> = {
  raw: 'raw',
  med5: 'med5',
  median5: 'med5',
  med7: 'med7',
  median7: 'med7',
  unwrap: 'unwrap',
  smart: 'smart',
  hybrid: 'smart',
}

export const REFERENCE_CANON = {
  mode: 'med7',
  width: 7,
  avg: 3,
  gapMs: 200,
  markerThresholdCents: 180,
  unwrap: false,
} as const

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

export function countJumps(line: readonly ReferenceLinePoint[], threshold = 600): number {
  let n = 0
  for (let i = 1; i < line.length; i += 1) {
    const prev = line[i - 1]
    const cur = line[i]
    if (prev.gap) continue
    if (cur.gap) continue
    if (Math.abs(cur.c - prev.c) > threshold) n += 1
  }
  return n
}

export function refFramesToPoints(
  frames: readonly RefFrameLike[],
  sr: number,
  tContent0: number,
): ReferencePoint[] {
  const out: ReferencePoint[] = []
  for (const frame of frames) {
    if (frame.f0Cents === null) continue
    out.push({
      t: (frame.tContent - tContent0) / sr,
      c: frame.f0Cents,
      conf: frame.conf,
    })
  }
  return out
}

export function filterReferenceContour(
  input: readonly ReferencePoint[],
  options: ReferenceFilterOptions,
): ReferenceFilterResult {
  const mode = MODE_ALIAS[options.mode]
  const jumpCents = Math.max(1, options.jumpCents ?? 700)
  const gapMs = Math.max(0, options.gapMs ?? 200)
  const gapSec = gapMs / 1000
  let src: ReferencePoint[] = input.map((p) => ({ ...p }))
  const markerThresholdCents = Math.max(1, options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents)
  const rejected: RejectedOutlier[] = []

  const before: ReferenceSamplePoint[] = input.map((p, i) => ({ ...p, gap: false, frame: i }))

  if (mode !== 'raw') {
    if (mode === 'unwrap' || mode === 'smart') {
      let anchor = src.length > 0 ? src[0].c : 0
      for (const p of src) {
        while (p.c - anchor > jumpCents) p.c -= 1200
        while (anchor - p.c > jumpCents) p.c += 1200
        anchor = 0.94 * anchor + 0.06 * p.c
      }
    }

    const width = mode === 'med7' || mode === 'smart' ? 7 : 5
    const half = width >> 1

    const medianSource = src.map((p) => p.c)
    const medians = src.map((_, i) => {
      const lo = Math.max(0, i - half)
      const hi = Math.min(src.length, i + half + 1)
      return median(medianSource.slice(lo, hi))
    })
    src = src.map((p, i) => ({ ...p, c: medians[i] }))

    const avgSource = src.map((p) => p.c)
    const avgs = src.map((_, i) => {
      const lo = Math.max(0, i - 1)
      const hi = Math.min(src.length, i + 2)
      const values = avgSource.slice(lo, hi)
      return values.reduce((sum, x) => sum + x, 0) / Math.max(1, values.length)
    })
    src = src.map((p, i) => ({ ...p, c: avgs[i] }))

    if (mode === 'smart') {
      for (let i = 1; i < src.length - 1; i += 1) {
        const lo = Math.max(0, i - 4)
        const hi = Math.min(src.length, i + 5)
        const window = src.slice(lo, hi).map((p) => p.c)
        const m = median(window)
        if (Math.abs(src[i].c - m) > markerThresholdCents) {
          rejected.push({ t: src[i].t, c: input[i].c })
        }
      }
    }
  }

  const line: ReferenceLinePoint[] = []
  let prevT: number | null = null
  for (let i = 0; i < src.length; i += 1) {
    const p = src[i]
    if (prevT !== null && p.t - prevT > gapSec) {
      line.push({ gap: true, t: p.t })
    }
    line.push({ ...p, gap: false, frame: i })
    prevT = p.t
  }

  return {
    line,
    rejected,
    stats: {
      points: input.length,
      jumpCents,
      gapMs,
      markerThresholdCents,
      jumpsBefore: countJumps(before, jumpCents),
      jumpsAfter: countJumps(line, jumpCents),
      rejected: rejected.length,
    },
  }
}
