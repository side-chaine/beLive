// Проверка tsc нового кода из §6–§7 ответа Гвен (const + zoneShares + denominators)
// на реальном контракте репозитория, с флагами репо.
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

export const ZONE_ANCHOR_CENTS = 50
export const THETA_GAP_CORPUS_V2 = 14.17
export const ZONE_IN_CENTS = 35.8

export interface ZoneShares {
  judged: number
  judgedSec: number
  in: number
  above: number
  below: number
  inShare: number | null
  aboveShare: number | null
  belowShare: number | null
}

export function zoneShares(v: readonly HitVerdict[], hopSec: number): ZoneShares {
  let inn = 0, above = 0, below = 0
  for (const x of v) {
    if (x.reason !== 'ok') continue
    if (x.zone === 'in') inn += 1
    else if (x.zone === 'above') above += 1
    else if (x.zone === 'below') below += 1
  }
  const judged = inn + above + below
  return {
    judged, judgedSec: judged * hopSec, in: inn, above, below,
    inShare: judged > 0 ? inn / judged : null,
    aboveShare: judged > 0 ? above / judged : null,
    belowShare: judged > 0 ? below / judged : null,
  }
}

export interface Denominators {
  voiced: number | null
  judgedLayerOff: number | null
  judgedLayerOn: number | null
  absent: string[]
}

export function denominators(input: {
  voicedFrames: number | null
  layerOff: readonly HitVerdict[] | null
  layerOn: readonly HitVerdict[] | null
}): Denominators {
  const absent: string[] = []
  const count = (v: readonly HitVerdict[] | null, key: string): number | null => {
    if (v === null) { absent.push(key); return null }
    let n = 0
    for (const x of v) if (x.reason === 'ok') n += 1
    return n
  }
  const voiced = input.voicedFrames
  if (voiced === null) absent.push('voiced')
  return {
    voiced,
    judgedLayerOff: count(input.layerOff, 'judgedLayerOff'),
    judgedLayerOn: count(input.layerOn, 'judgedLayerOn'),
    absent,
  }
}

// smoke: типы сходятся на реальном вердикте
export const SMOKE = (v: readonly HitVerdict[]): [number, number | null] => {
  const z = zoneShares(v, 1024 / 48000)
  const d = denominators({ voicedFrames: null, layerOff: v, layerOn: null })
  return [z.judged, d.judgedLayerOn]
}
export const C = [ZONE_ANCHOR_CENTS, THETA_GAP_CORPUS_V2, ZONE_IN_CENTS] as const
