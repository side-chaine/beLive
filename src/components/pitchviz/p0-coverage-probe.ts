// 702 · S0 render-only coverage + solo pixel probes.
// Does not mutate stores, canon, or visible UI.
export type GapReason =
  | 'NO_DATA' | 'LOW_CONF' | 'SH1_FOLD' | 'A8_INELIGIBLE' | 'OCCLUDED' | 'VIEW_DROP'

export interface CoverageInput {
  stemSha: string
  w0: number
  w1: number
  source: 'offline' | 'snapshot' | 'live'
  hopSec: number
  confFloor: number
  inWindow: number
  inSource: number
  confPass: number
  preOct: number
  sh1Kept: number
  a8Eligible: number
  drawnVisible: number
  ambiguousRuns: [number, number][]
  gaps?: Partial<Record<GapReason, number>>
  rawStats?: Record<string, number>
}

export function buildCoverageMap(i: CoverageInput): Record<string, unknown> {
  const gaps: Record<GapReason, number> = {
    NO_DATA: 0, LOW_CONF: 0, SH1_FOLD: 0,
    A8_INELIGIBLE: 0, OCCLUDED: 0, VIEW_DROP: 0,
  }
  gaps.NO_DATA = Math.max(0, i.inWindow - i.inSource)
  gaps.LOW_CONF = Math.max(0, i.inSource - i.confPass)
  gaps.SH1_FOLD = Math.max(0, i.confPass - i.sh1Kept)
  gaps.A8_INELIGIBLE = Math.max(0, i.sh1Kept - i.a8Eligible)
  gaps.OCCLUDED = Math.max(0, i.a8Eligible - i.drawnVisible)
  if (i.gaps) {
    for (const k of Object.keys(gaps) as GapReason[]) {
      if (typeof i.gaps[k] === 'number') gaps[k] = i.gaps[k] as number
    }
  }
  const stages = {
    inWindow: i.inWindow, inSource: i.inSource, confPass: i.confPass,
    preOct: i.preOct, sh1Kept: i.sh1Kept, a8Eligible: i.a8Eligible,
    drawnVisible: i.drawnVisible,
  }
  const map = {
    stemSha: i.stemSha,
    window: [+i.w0.toFixed(3), +i.w1.toFixed(3)],
    source: i.source,
    hopSec: +i.hopSec.toFixed(6),
    confFloor: i.confFloor,
    stages,
    gaps,
    ambiguousRuns: i.ambiguousRuns,
    rawStats: i.rawStats ?? null,
    invariant: stages.inWindow === stages.drawnVisible
      + Object.values(gaps).reduce((a, b) => a + b, 0),
  }
  return { ...map, hash: hashJSON(map) }
}

export function hashJSON(value: unknown): string {
  const s = JSON.stringify(value)
  let h = 2166136261
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export interface PixelProbe {
  orangePx: number
  violetPx: number
  bluePx: number
  marksPx: number
  verdict: 'PASS' | 'FAIL'
}

export function pixelCounts(
  ctx: CanvasRenderingContext2D,
  colors: { orange: [number, number, number]; violet: [number, number, number]; blue: [number, number, number]; marks: [number, number, number] },
): PixelProbe {
  const cv = ctx.canvas
  const img = ctx.getImageData(0, 0, cv.width, cv.height).data
  const near = (i: number, c: [number, number, number], tol = 20): boolean =>
    Math.abs(img[i] - c[0]) <= tol
    && Math.abs(img[i + 1] - c[1]) <= tol
    && Math.abs(img[i + 2] - c[2]) <= tol
  let orange = 0, violet = 0, blue = 0, marks = 0
  for (let i = 0; i < img.length; i += 4) {
    if (near(i, colors.orange)) orange++
    else if (near(i, colors.blue)) blue++
    else if (near(i, colors.marks)) marks++
    else if (near(i, colors.violet)) violet++
  }
  return {
    orangePx: orange, violetPx: violet, bluePx: blue, marksPx: marks,
    verdict: violet > 0 && orange === 0 && blue === 0 && marks === 0 ? 'PASS' : 'FAIL',
  }
}

// R4.2 · solo pixel kernels repinned for BLUE vocal line (CENTER-R42).
// Forbidden: orange reference, red debug marks, orange seam ticks.
export interface SoloPixelColors {
  vocal: [number, number, number]
  ref: [number, number, number]
  debug: [number, number, number]
  seam: [number, number, number]
}
export interface SoloPixelProbe {
  vocalPx: number
  refPx: number
  debugPx: number
  seamPx: number
  dpr: number
  verdict: 'PASS' | 'PASS_EMPTY' | 'FAIL' | 'WAIT'
}
export function soloPixelCounts(
  ctx: CanvasRenderingContext2D,
  c: SoloPixelColors,
  expected: { line: boolean; band: boolean },
  flag = true,
  dpr = 1,
): SoloPixelProbe {
  const empty: SoloPixelProbe = {
    vocalPx: 0, refPx: 0, debugPx: 0, seamPx: 0, dpr, verdict: 'WAIT',
  }
  if (!flag) { return empty }
  const img = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data
  const near = (i: number, col: [number, number, number], tol = 20): boolean =>
    Math.abs(img[i] - col[0]) <= tol && Math.abs(img[i + 1] - col[1]) <= tol
    && Math.abs(img[i + 2] - col[2]) <= tol
  let vocal = 0, ref = 0, debug = 0, seam = 0
  for (let i = 0; i < img.length; i += 4) {
    if (near(i, c.vocal)) vocal++
    else if (near(i, c.ref)) ref++
    else if (near(i, c.debug)) debug++
    else if (near(i, c.seam)) seam++
  }
  const verdict: SoloPixelProbe['verdict'] =
    ref > 0 || debug > 0 || seam > 0 ? 'FAIL'
      : expected.line && vocal === 0 ? 'FAIL'
        : !expected.line && !expected.band && vocal === 0 ? 'PASS_EMPTY'
          : 'PASS'
  return { vocalPx: vocal, refPx: ref, debugPx: debug, seamPx: seam, dpr, verdict }
}
