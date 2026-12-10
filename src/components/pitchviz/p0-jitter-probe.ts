// 702 · P0 jitter probe · render-only, ?s702 only. M9/M10 after Sonnet R4 review.
//Канон/сторы не мутирует. e из независимого truth (если передан), иначе n/a.
export interface ProbeDeps {
  W: number
  view: { w0: number; w1: number } | null
  target: { w0: number; w1: number } | null
  zoom: string
  renderClock: 'transport' | 'poll' | 'perf'
  rate: number
  isPlaying: boolean
  sessionId: string
  storeTime: number
  anchorEpoch?: number
  mode?: string
  refLength?: number
}
interface Rec {
  t: number
  cx: number
  nowRender: number
  truth: number | null
  e: number | null
  j: number | null
  jMs: number | null
  lag: number | null
  dt: number
  v: number
  seg: number
  zoom: string
  drawMs: number
  refLength: number
}
export interface P0JitterProbe {
  sample(cx: number, nowRender: number, drawMs: number): void
  injectOffset(px: number, frames?: number): void
  setTruth(fn: (() => number | null) | null): void
  setReversalDeadband(px: number): void
  reset(): void
  captureBase(): void
  summary(): Record<string, unknown>
  exportJSON(): string
}
const RING = 1800
const PER_ZOOM_RING = 1800
const X = (t: number, W: number, v: { w0: number; w1: number }): number =>
  (t - v.w0) / (v.w1 - v.w0) * W

export function createP0JitterProbe(getDeps: () => ProbeDeps): P0JitterProbe {
  const recs: Rec[] = []
  const perZoomRecs: Record<string, Rec[]> = {}
  let truthFn: (() => number | null) | null = null
  let seg = 0
  let prevCx: number | null = null
  let prevPerf: number | null = null
  let prevNow: number | null = null
  let prevJSign = 0
  let reversals = 0
  let reversalsGated = 0
  let prevJGatedSign = 0
  let reversalDeadbandPx = 1
  let offsetPx = 0
  let offsetLeft = Infinity
  let offsetFrames = 0
  let totalFrames = 0
  let lastZoom = ''
  let lastSession = ''
  let lastPlaying: boolean | null = null
  let lastAnchor = 0
  let lastMode = ''
  let lastStore = 0
  let baseSummary: Record<string, any> | null = null

  function clearRing(): void {
    recs.length = 0
    for (const k of Object.keys(perZoomRecs)) delete perZoomRecs[k]
    prevCx = null
    prevPerf = null
    prevNow = null
    prevJSign = 0
    prevJGatedSign = 0
    reversals = 0
    reversalsGated = 0
    offsetFrames = 0
    totalFrames = 0
    lastZoom = ''
    lastSession = ''
    lastPlaying = null
    lastAnchor = 0
    lastMode = ''
    lastStore = 0
  }

  function reset(): void {
    clearRing()
    baseSummary = null
    offsetPx = 0
    offsetLeft = Infinity
    prevCx = null
    prevPerf = null
    prevNow = null
    seg += 1
  }

  function sample(cx: number, nowRender: number, drawMs: number): void {
    const d = getDeps()
    if (!d.view) return
    const broke = d.zoom !== lastZoom || d.sessionId !== lastSession
      || (d.anchorEpoch ?? 0) !== lastAnchor || (d.mode ?? '') !== lastMode
      || (lastPlaying !== null && d.isPlaying !== lastPlaying)
      || Math.abs(d.storeTime - lastStore) > 0.35
    if (broke) {
      seg++
      prevCx = null
      prevPerf = null
      prevNow = null
      prevJSign = 0
      prevJGatedSign = 0
      lastZoom = d.zoom
      lastSession = d.sessionId
      lastAnchor = d.anchorEpoch ?? 0
      lastMode = d.mode ?? ''
    }
    lastPlaying = d.isPlaying
    lastStore = d.storeTime

    const perf = performance.now()
    const truth = truthFn ? truthFn() : null
    const v = d.W / (d.view.w1 - d.view.w0)
    let j: number | null = null
    let jMs: number | null = null
    let dt = 0
    if (prevCx !== null && prevPerf !== null) {
      dt = (perf - prevPerf) / 1000
      j = (cx - prevCx) - v * dt
      if (prevNow !== null) jMs = (nowRender - prevNow) - dt
      const s = Math.sign(j)
      if (s && prevJSign && s !== prevJSign) reversals++
      if (s) prevJSign = s
      const gs = Math.abs(j) >= reversalDeadbandPx ? Math.sign(j) : 0
      if (gs && prevJGatedSign && gs !== prevJGatedSign) reversalsGated++
      if (gs) prevJGatedSign = gs
    }
    const active = offsetLeft > 0
    const cxUsed = active ? cx + offsetPx : cx
    const e = truth !== null && d.view ? cxUsed - X(truth, d.W, d.view) : null
    const lag = d.target && d.view ? Math.abs(d.view.w0 - d.target.w0) : null
    const rec: Rec = {
      t: perf, cx: cxUsed, nowRender, truth, e, j, jMs, lag, dt, v,
      seg, zoom: d.zoom, drawMs, refLength: d.refLength ?? 0,
    }
    recs.push(rec)
    ;(perZoomRecs[d.zoom] = perZoomRecs[d.zoom] ?? []).push(rec)
    totalFrames++
    if (active) { offsetFrames++; if (Number.isFinite(offsetLeft)) offsetLeft-- }
    prevCx = cxUsed
    prevPerf = perf
    prevNow = nowRender
    if (recs.length > RING) recs.shift()
    const zr = perZoomRecs[d.zoom]
    if (zr.length > PER_ZOOM_RING) zr.shift()
  }

  function pct(a: number[], k: number): number | null {
    if (!a.length) return null
    const s = [...a].sort((x, y) => x - y)
    return s[Math.min(s.length - 1, Math.floor(k * (s.length - 1)))]
  }

  function summary(): Record<string, unknown> {
    const byZoom = perZoomRecs
    const perZoom: Record<string, Record<string, unknown>> = {}
    for (const z of Object.keys(byZoom)) {
      const a = byZoom[z]
      const es = a.map(r => r.e).filter((x): x is number => x !== null).map(Math.abs)
      const esSigned = a.map(r => r.e).filter((x): x is number => x !== null)
      const js = a.map(r => r.j).filter((x): x is number => x !== null).map(Math.abs)
      const jm = a.map(r => r.jMs).filter((x): x is number => x !== null).map(Math.abs)
      const dn: number[] = []
      for (let i = 1; i < a.length; i++) dn.push(Math.abs(a[i].nowRender - a[i - 1].nowRender) * 1000)
      const fi: number[] = []
      for (let i = 1; i < a.length; i++) { const d = a[i].t - a[i - 1].t; if (d > 0) fi.push(1000 / d) }
      let zrev = 0, zgated = 0, lastSeg = -1, lastSign = 0, lastGated = 0
      for (const r of a) {
        if (r.seg !== lastSeg) { lastSeg = r.seg; lastSign = 0; lastGated = 0 }
        if (r.j !== null) {
          const s = Math.sign(r.j); if (s && lastSign && s !== lastSign) zrev++; if (s) lastSign = s
          const gs = Math.abs(r.j) >= reversalDeadbandPx ? Math.sign(r.j) : 0
          if (gs && lastGated && gs !== lastGated) zgated++; if (gs) lastGated = gs
        }
      }
      perZoom[z] = {
        n: a.length,
        e_p50: pct(es, .5), e_p95: pct(es, .95), e_max: es.length ? Math.max(...es) : null,
        eSigned_p50: pct(esSigned, .5), eSigned_p95: pct(esSigned, .95),
        j_p50: pct(js, .5), j_p95: pct(js, .95), j_max: js.length ? Math.max(...js) : null,
        jMs_p50: pct(jm, .5), jMs_p95: pct(jm, .95), dnow_p95: pct(dn, .95),
        fps_p5: pct(fi, .05), drawMs_p95: pct(a.map(r => r.drawMs), .95),
        lag_p95: pct(a.map(r => r.lag).filter((x): x is number => x !== null), .95),
        reversals: zrev, reversalsGated: zgated, v: a[0]?.v ?? null,
        refLength: a[a.length - 1]?.refLength ?? 0,
      }
    }
    const injectDiff: Record<string, Record<string, unknown>> = {}
    if (baseSummary && baseSummary.perZoom) {
      for (const z of Object.keys(perZoom)) {
        const b = (baseSummary.perZoom as Record<string, any>)[z]
        if (!b || typeof b.eSigned_p50 !== 'number') { continue }
        const a = perZoom[z] as Record<string, any>
        if (typeof a.eSigned_p50 !== 'number') { continue }
        const dP50 = a.eSigned_p50 - b.eSigned_p50
        const dSpread = (a.eSigned_p95 !== null && b.eSigned_p95 !== null && typeof a.eSigned_p95 === 'number' && typeof b.eSigned_p95 === 'number')
          ? (a.eSigned_p95 - a.eSigned_p50) - (b.eSigned_p95 - b.eSigned_p50) : null
        const duty = totalFrames ? offsetFrames / totalFrames : 0
        injectDiff[z] = {
          dP50, dSpread, duty,
          px: offsetPx,
          v: a.v ?? null,
          dP50ms: (a.v && typeof a.v === 'number' && a.v > 0) ? dP50 / a.v : null,
          pass: dP50 >= 5.5 && dP50 <= 6.5
            && (dSpread === null || dSpread <= 0.5)
            && duty >= 0.999 && Math.abs(offsetPx - 6) < 1e-9,
        }
      }
    }
    return {
      eMode: truthFn ? 'external' : 'degenerate',
      truthAvailable: !!truthFn,
      samples: recs.length,
      zooms: Object.keys(perZoom),
      reversals,
      reversalsGated,
      reversalDeadbandPx,
      offsetPx,
      offsetDuty: totalFrames ? offsetFrames / totalFrames : 0,
      baseCaptured: !!baseSummary,
      injectDiff,
      perZoom,
    }
  }

  reset()
  return {
    sample,
    captureBase() { baseSummary = summary() },
    injectOffset(px, frames = Infinity) {
      clearRing()
      offsetPx = px
      offsetLeft = frames
      seg++
    },
    setTruth(fn) { truthFn = fn; reset() },
    setReversalDeadband(px) { reversalDeadbandPx = px; reset() },
    reset,
    summary,
    exportJSON() { return JSON.stringify(summary(), null, 1) },
  }
}

export function installP0JitterProbe(p: P0JitterProbe): void {
  if (typeof window === 'undefined') return
  if (document.documentElement.dataset.s702 !== 'on') return
  ;(window as unknown as Record<string, unknown>).__pvizJitter = p
}
