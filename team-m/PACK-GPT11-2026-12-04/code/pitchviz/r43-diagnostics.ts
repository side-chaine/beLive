// 702 · R4.3 sandboxed diagnostics. render-only/read-only.
// Ни partition, ни coverage, ни render-state не меняются. Никаких кнопок и записи в сторы.
// Набор функций вызывается только из __pvizR43() в браузере под ?s702=1.

import {
  witnessFromOfflineWindow, QUANT_STEP_CENTS, inventGate,
  type InventScan, type RenderValue,
} from './value-witness'
import {
  OCT_DEFAULT, applyFolds, octaveForm, octLedger, summarize,
  type OctEvent, type OctLedgerSummary,
} from './oct-event-ledger'
import { lodDecide, uncClass, type LodDecision } from './uncertainty-lod'

export interface R43DiagnosticsInput {
  rawVals: readonly (number | null)[]
  decisionVals: readonly (number | null)[]
  widthPx: number
  heightPx: number
  spanSec: number
  rangeCents: number
  dtSec: number
  foldsOn: boolean
  source: string
  offlineStatus: string
  offlineFrames: number
}

export interface CompactInventScan {
  points: number
  inventedPoints: number
  byVerdict: InventScan['byVerdict']
  byProvenance: InventScan['byProvenance']
  disagreeCount: number
}

export interface CompactOctEvent {
  i0: number
  i1: number
  lenFrames: number
  k: number
  residualCents: number
  kind: OctEvent['kind']
  claim: OctEvent['claim']
  foldEligible: boolean
  applied: boolean
  familyKey: string
}

export interface R43Diagnostics {
  version: 'R43-DIAG-702-v1'
  source: { a8: string; offlineStatus: string; offlineFrames: number }
  frames: { raw: number; decision: number; rawVoiced: number; decisionVoiced: number; nullF0: number }
  invent: CompactInventScan
  oct: OctLedgerSummary & {
    kinds: Record<OctEvent['kind'], number>
    sample: CompactOctEvent[]
  }
  lod: LodDecision & { uncClasses: Record<string, number> }
}

const r = (n: number, digits = 4): number => {
  if (!Number.isFinite(n)) return n
  const k = 10 ** digits
  return Math.round(n * k) / k
}

const compactScan = (scan: InventScan): CompactInventScan => ({
  points: scan.points,
  inventedPoints: scan.inventedPoints,
  byVerdict: scan.byVerdict,
  byProvenance: scan.byProvenance,
  disagreeCount: scan.disagreeCount,
})

const toRenderValues = (vals: readonly (number | null)[]): RenderValue[] => vals.map((v, i) => ({
  key: i,
  value: v,
  provenance: v === null ? 'absent' : 'offline-midi',
  quantStepCents: QUANT_STEP_CENTS,
  uncertaintyCents: v === null ? Number.POSITIVE_INFINITY : 50,
  detectorAccuracyCents: null,
  witness: v === null
    ? null
    : witnessFromOfflineWindow([{ midi: Math.round(v / 100) }], 0, 0),
  deltaCents: null,
}))

const countKinds = (events: readonly OctEvent[]): Record<OctEvent['kind'], number> => ({
  SHORT_GLITCH: events.filter(e => e.kind === 'SHORT_GLITCH').length,
  TRUE_MOVE: events.filter(e => e.kind === 'TRUE_MOVE').length,
  INTERVAL: events.filter(e => e.kind === 'INTERVAL').length,
})

const compactEvents = (events: readonly OctEvent[]): CompactOctEvent[] => events.slice(0, 8).map(e => ({
  i0: e.i0,
  i1: e.i1,
  lenFrames: e.lenFrames,
  k: e.k,
  residualCents: r(e.residualCents, 2),
  kind: e.kind,
  claim: e.claim,
  foldEligible: e.foldEligible,
  applied: e.applied,
  familyKey: e.familyKey,
}))

export function buildR43Diagnostics(i: R43DiagnosticsInput): R43Diagnostics {
  const pts = toRenderValues(i.decisionVals)
  const { scan } = inventGate(pts)

  const rawEvents = octLedger(i.rawVals, 'raw', OCT_DEFAULT)
  const decisionBase = octLedger(i.decisionVals, 'decision', OCT_DEFAULT)
  const decisionEvents = applyFolds(decisionBase, i.foldsOn)
  const octSummary = summarize(rawEvents, decisionEvents)

  const range = Math.max(i.rangeCents, 1)
  const lod = lodDecide({
    widthPx: i.widthPx,
    heightPx: i.heightPx,
    spanSec: i.spanSec,
    dtSec: i.dtSec,
    rangeCents: range,
    pxPerFrameFloor: 2,
    bandPxFloor: 3,
  })
  const uncClasses: Record<string, number> = {}
  for (const p of pts) {
    const c = uncClass(p.uncertaintyCents)
    uncClasses[c] = (uncClasses[c] ?? 0) + 1
  }

  const rawVoiced = i.rawVals.filter((v): v is number => v !== null).length
  const decisionVoiced = i.decisionVals.filter((v): v is number => v !== null).length

  return {
    version: 'R43-DIAG-702-v1',
    source: {
      a8: i.source,
      offlineStatus: i.offlineStatus,
      offlineFrames: i.offlineFrames,
    },
    frames: {
      raw: i.rawVals.length,
      decision: i.decisionVals.length,
      rawVoiced,
      decisionVoiced,
      nullF0: i.decisionVals.length - decisionVoiced,
    },
    invent: compactScan(scan),
    oct: { ...octSummary, kinds: countKinds(decisionEvents), sample: compactEvents(decisionEvents) },
    lod: {
      ...lod,
      pxPerFrame: r(lod.pxPerFrame, 3),
      bandPx: r(lod.bandPx, 2),
      uncClasses,
    },
  }
}

const plateau = (n = 120, base = 6000): (number | null)[] => Array.from({ length: n }, () => base)
const spike = (L: number, semi: number, at = 40): (number | null)[] => {
  const v = plateau()
  for (let k = at; k < at + L; k += 1) v[k] = 6000 + semi * 100
  return v
}
const stabilize = (v: readonly (number | null)[]): (number | null)[] => v.map((_, idx) => {
  const w: number[] = []
  for (let k = Math.max(0, idx - 2); k < Math.min(v.length, idx + 3); k += 1) {
    const x = v[k]
    if (x !== null) w.push(x)
  }
  if (w.length === 0) return null
  const s = [...w].sort((a, b) => a - b)
  return s[s.length >> 1]
})

const W = (over: Partial<RenderValue> = {}): RenderValue => ({
  key: 7,
  value: 6000,
  provenance: 'offline-midi',
  quantStepCents: QUANT_STEP_CENTS,
  uncertaintyCents: 50,
  detectorAccuracyCents: null,
  deltaCents: null,
  witness: witnessFromOfflineWindow([{ midi: 60 }], 0, 0),
  ...over,
})

export interface R43SyntheticControls {
  inventNegative: CompactInventScan
  tauLock: {
    tau50: { cents1100: boolean; cents1300: boolean; cents2400: boolean }
    tau100: { cents1100: boolean; cents1300: boolean }
  }
  octfix: {
    L2: { baseEvents: number; appliedOn: number; eatenByStabilize: number }
    L3: { baseEvents: number; appliedOff: number; appliedOn: number }
  }
}

export function r43SyntheticControls(): R43SyntheticControls {
  const bad: RenderValue[] = [
    W({ value: 6120 }),
    W({
      provenance: 'live-cents', value: 6022, uncertaintyCents: 0,
      witness: { ...witnessFromOfflineWindow([{ midi: 60 }], 0, 0), liveCents: 6013 },
    }),
    W({
      provenance: 'held-offset', value: 6013,
      witness: witnessFromOfflineWindow([{ midi: 60 }, { midi: 61 }], 0, 1),
    }),
    W({ provenance: 'absent' }),
    W({ witness: null }),
  ]
  const { scan } = inventGate(bad)

  const raw2 = octLedger(spike(2, 12), 'raw', OCT_DEFAULT)
  const dec2 = applyFolds(octLedger(stabilize(spike(2, 12)), 'decision', OCT_DEFAULT), true)
  const dec3Base = octLedger(stabilize(spike(3, 12)), 'decision', OCT_DEFAULT)
  const dec3Off = applyFolds(dec3Base, false)
  const dec3On = applyFolds(dec3Base, true)

  return {
    inventNegative: compactScan(scan),
    tauLock: {
      tau50: {
        cents1100: octaveForm(1100, 50).isForm,
        cents1300: octaveForm(1300, 50).isForm,
        cents2400: octaveForm(2400, 50).isForm,
      },
      tau100: {
        cents1100: octaveForm(1100, 100).isForm,
        cents1300: octaveForm(1300, 100).isForm,
      },
    },
    octfix: {
      L2: {
        baseEvents: dec2.length,
        appliedOn: dec2.filter(e => e.applied).length,
        eatenByStabilize: summarize(raw2, dec2).eatenByStabilize,
      },
      L3: {
        baseEvents: dec3Base.length,
        appliedOff: dec3Off.filter(e => e.applied).length,
        appliedOn: dec3On.filter(e => e.applied).length,
      },
    },
  }
}
