// 702_1 · sandbox analyzer for PitchLine (OWNER GO 2026-12-18 18:32, sandbox only).
// Canonical VJ-core rules (pre-reg OCTAVE-JUMPS-PREREG-2026-12-18, vj_metric_v2.py):
//   runs: consecutive voiced frames with |midi - first_midi| <= 1
//   frame event: L <= Lmax, gap to prev/next run <= G, context run length >= C,
//   |prevMed - nextMed| <= agree, |runMed - ctx| in [jumpLo, jumpHi], pc_delta <= pcTol.
//   contour note/segment event: same rule on buildContour units.
// No ref MIDI is used. Pure module: no React/DOM.
import type { Contour, ContourPoint } from './contract'

export interface BounceParams {
  Lmax: number
  G: number
  C: number
  agree: number
  jumpLo: number
  jumpHi: number
  pcTol: number
  seriesGapSec: number
}

export const BOUNCE_PARAMS: Readonly<BounceParams> = Object.freeze({
  Lmax: 8,
  G: 1,
  C: 3,
  agree: 2,
  jumpLo: 11,
  jumpHi: 13,
  pcTol: 1,
  seriesGapSec: 2.0,
})

export type BounceDirection = 'up' | 'down'
export type BounceSource = 'frame' | 'note' | 'segment'

export interface BounceEvent {
  id: string
  seriesId: string
  tStart: number
  tEnd: number
  durationMs: number
  frames: number
  direction: BounceDirection
  source: BounceSource
  midi: number
  runMed: number
  ctx: [number, number]
  deltaSemitones: number
  pcDelta: number
}

export interface BounceSeries {
  id: string
  start: number
  end: number
  count: number
  eventIds: string[]
}

export interface BounceCounts {
  points: number
  voiced: number
  segments: number
  notes: number
  events: number
  series: number
}

export interface BounceAnalysis {
  events: BounceEvent[]
  series: BounceSeries[]
  counts: BounceCounts
}

interface Row {
  t: number
  midi: number | null
  cents: number | null
}

/** Python round(): half to even. Keeps parity with vj_metric_v2.py on exact .5 cents. */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x)
  const d = x - f
  if (d > 0.5) return f + 1
  if (d < 0.5) return f
  return f % 2 === 0 ? f : f + 1
}

function median(vals: readonly number[]): number {
  if (vals.length === 0) return NaN
  const s = [...vals].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 === 1 ? (s[m] as number) : (((s[m - 1] as number) + (s[m] as number)) / 2)
}

function pcDelta(a: number, b: number): number {
  const d = (((roundHalfEven(a) - roundHalfEven(b)) % 12) + 12) % 12
  return Math.min(d, 12 - d)
}

function rowsOf(points: readonly ContourPoint[]): Row[] {
  return points.map((p) => {
    const voiced = p.voiced && p.cents !== null
    return {
      t: p.tSec,
      midi: voiced ? roundHalfEven((p.cents as number) / 100) : null,
      cents: voiced ? (p.cents as number) : null,
    }
  })
}

function runsOf(rows: readonly Row[]): [number, number][] {
  const rr: [number, number][] = []
  let i = 0
  while (i < rows.length) {
    const base = rows[i]?.midi ?? null
    if (base === null) { i += 1; continue }
    let j = i
    while (j + 1 < rows.length) {
      const next = rows[j + 1]?.midi ?? null
      if (next === null || Math.abs(next - base) > 1) break
      j += 1
    }
    rr.push([i, j])
    i = j + 1
  }
  return rr
}

function frameEvents(rows: readonly Row[], P: BounceParams): BounceEvent[] {
  const out: BounceEvent[] = []
  const rr = runsOf(rows)
  for (let k = 0; k < rr.length; k += 1) {
    const [i, j] = rr[k] as [number, number]
    const n = j - i + 1
    if (n > P.Lmax) continue
    if (k === 0 || k + 1 >= rr.length) continue
    const [pi, pj] = rr[k - 1] as [number, number]
    const [ni, nj] = rr[k + 1] as [number, number]
    if (i - pj - 1 > P.G || ni - j - 1 > P.G) continue
    if (pj - pi + 1 < P.C || nj - ni + 1 < P.C) continue
    const prev = median(rows.slice(pi, pj + 1).map((r) => r.midi as number))
    const next = median(rows.slice(ni, nj + 1).map((r) => r.midi as number))
    if (Math.abs(prev - next) > P.agree) continue
    const ctx = (prev + next) / 2
    const runMed = median(rows.slice(i, j + 1).map((r) => r.midi as number))
    const d = runMed - ctx
    if (!(Math.abs(d) >= P.jumpLo && Math.abs(d) <= P.jumpHi)) continue
    if (pcDelta(runMed, ctx) > P.pcTol) continue
    const first = rows[i] as Row
    const last = rows[j] as Row
    out.push({
      id: '',
      seriesId: '',
      tStart: first.t,
      tEnd: last.t,
      durationMs: Math.max(0, (last.t - first.t) * 1000),
      frames: n,
      direction: d > 0 ? 'up' : 'down',
      source: 'frame',
      midi: first.midi as number,
      runMed,
      ctx: [prev, next],
      deltaSemitones: d,
      pcDelta: pcDelta(runMed, ctx),
    })
  }
  return out
}

interface Unit {
  start: number
  end: number
  n: number
  med: number
}

function unitEvents(points: readonly ContourPoint[], units: readonly { start: number; end: number }[],
  P: BounceParams, source: 'note' | 'segment'): BounceEvent[] {
  const enriched: Unit[] = []
  for (const u of units) {
    const vals: number[] = []
    for (let i = u.start; i < u.end; i += 1) {
      const p = points[i]
      if (p && p.voiced && p.cents !== null) vals.push(p.cents / 100)
    }
    if (vals.length === 0) continue
    enriched.push({ start: u.start, end: u.end, n: u.end - u.start, med: median(vals) })
  }
  const out: BounceEvent[] = []
  for (let k = 0; k < enriched.length; k += 1) {
    const u = enriched[k] as Unit
    if (u.n > P.Lmax) continue
    if (k === 0 || k + 1 >= enriched.length) continue
    const p = enriched[k - 1] as Unit
    const nx = enriched[k + 1] as Unit
    if (u.start - p.end > P.G || nx.start - u.end > P.G) continue
    if (p.n < P.C || nx.n < P.C) continue
    if (Math.abs(p.med - nx.med) > P.agree) continue
    const ctx = (p.med + nx.med) / 2
    const d = u.med - ctx
    if (!(Math.abs(d) >= P.jumpLo && Math.abs(d) <= P.jumpHi)) continue
    if (pcDelta(u.med, ctx) > P.pcTol) continue
    const a = points[u.start]
    const b = points[u.end - 1]
    if (!a || !b) continue
    const tStart = a.tSec
    const tEnd = b.tSec
    out.push({
      id: '',
      seriesId: '',
      tStart,
      tEnd,
      durationMs: Math.max(0, (tEnd - tStart) * 1000),
      frames: u.n,
      direction: d > 0 ? 'up' : 'down',
      source,
      midi: a.cents !== null ? a.cents / 100 : u.med,
      runMed: u.med,
      ctx: [p.med, nx.med],
      deltaSemitones: d,
      pcDelta: pcDelta(u.med, ctx),
    })
  }
  return out
}

function overlaps(a: BounceEvent, b: BounceEvent): boolean {
  if (a.direction !== b.direction) return false
  if (Math.abs(a.tStart - b.tStart) < 0.03 && Math.abs(a.tEnd - b.tEnd) < 0.08) return true
  const lo = Math.max(a.tStart, b.tStart)
  const hi = Math.min(a.tEnd, b.tEnd)
  const shorter = Math.min(a.tEnd - a.tStart, b.tEnd - b.tStart)
  return hi - lo > 0 && shorter > 0 && (hi - lo) / shorter > 0.5
}

export function analyzeOctaveBounces(contour: Contour | null | undefined,
  params: BounceParams = BOUNCE_PARAMS): BounceAnalysis {
  if (!contour || contour.points.length === 0) {
    return { events: [], series: [], counts: { points: 0, voiced: 0, segments: 0, notes: 0, events: 0, series: 0 } }
  }
  const points = contour.points
  const rows = rowsOf(points)
  const frame = frameEvents(rows, params)
  const note = unitEvents(points, contour.notes.map((n) => ({ start: n.pointIndexStart, end: n.pointIndexEndExclusive })), params, 'note')
  const seg = unitEvents(points, contour.segments.map((s) => ({ start: s.pointIndexStart, end: s.pointIndexEndExclusive })), params, 'segment')
  const kept: BounceEvent[] = [...frame]
  for (const e of note) if (!kept.some((k) => overlaps(e, k))) kept.push(e)
  for (const e of seg) if (!kept.some((k) => overlaps(e, k))) kept.push(e)
  kept.sort((a, b) => a.tStart - b.tStart || a.tEnd - b.tEnd)
  // Event duration = frames * hop (same convention as 006/minNoteMs=128ms for 6 frames).
  const diffs: number[] = []
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] as ContourPoint
    const b = points[i] as ContourPoint
    const dt = b.tSec - a.tSec
    if (dt > 0 && dt < 0.2) diffs.push(dt)
  }
  const hopMs = diffs.length > 0 ? median(diffs) * 1000 : 0
  for (const e of kept) if (hopMs > 0) e.durationMs = e.frames * hopMs
  // Series: consecutive events with gap <= seriesGapSec.
  const series: BounceSeries[] = []
  let cur: BounceSeries | null = null
  for (let i = 0; i < kept.length; i += 1) {
    const e = kept[i] as BounceEvent
    if (cur === null || e.tStart - cur.end > params.seriesGapSec) {
      cur = { id: `S${series.length + 1}`, start: e.tStart, end: e.tEnd, count: 0, eventIds: [] }
      series.push(cur)
    }
    cur.end = Math.max(cur.end, e.tEnd)
    cur.count += 1
    e.id = `E${i + 1}`
    e.seriesId = cur.id
    cur.eventIds.push(e.id)
  }
  const voiced = points.reduce((acc, p) => acc + (p.voiced && p.cents !== null ? 1 : 0), 0)
  return {
    events: kept,
    series,
    counts: {
      points: points.length,
      voiced,
      segments: contour.segments.length,
      notes: contour.notes.length,
      events: kept.length,
      series: series.length,
    },
  }
}

export interface BounceExportIdentity {
  trackId?: string
  contentHash?: string
  optionsKey?: string
  algorithmVersion?: string
  sampleRateHz?: number
  hopSamples?: number
  frameSize?: number
}

export function buildBounceExport(analysis: BounceAnalysis, identity: BounceExportIdentity | null | undefined): Record<string, unknown> {
  return {
    schema: 'pitchline-bounces-v1',
    exportedAt: new Date().toISOString(),
    algorithmVersion: identity?.algorithmVersion ?? null,
    optionsKey: identity?.optionsKey ?? null,
    trackId: identity?.trackId ?? null,
    contentHash: identity?.contentHash ?? null,
    sampleRateHz: identity?.sampleRateHz ?? null,
    hopSamples: identity?.hopSamples ?? null,
    frameSize: identity?.frameSize ?? null,
    params: BOUNCE_PARAMS,
    counts: analysis.counts,
    events: analysis.events.map((e) => ({
      id: e.id,
      series: e.seriesId,
      tStart: +e.tStart.toFixed(3),
      tEnd: +e.tEnd.toFixed(3),
      durationMs: Math.round(e.durationMs),
      frames: e.frames,
      direction: e.direction,
      source: e.source,
      midi: +e.midi.toFixed(3),
      runMed: +e.runMed.toFixed(3),
      ctx: [+e.ctx[0].toFixed(3), +e.ctx[1].toFixed(3)],
      deltaSemitones: +e.deltaSemitones.toFixed(3),
      pcDelta: e.pcDelta,
    })),
    series: analysis.series.map((s) => ({
      id: s.id,
      start: +s.start.toFixed(3),
      end: +s.end.toFixed(3),
      count: s.count,
      events: s.eventIds,
    })),
  }
}
