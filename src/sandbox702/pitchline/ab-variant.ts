import type { Params } from './contract'
import { variantParam } from './dev-diagnostics'

export type AbVariant = 'X' | 'Y'

/** ?variant=X|Y: DEV-only A/B. Anything else, no param, or prod = control Y. */
export function readAbVariant(dev: boolean, params: URLSearchParams | null): AbVariant {
  return variantParam(dev, params) === 'X' ? 'X' : 'Y'
}

/** X = candidate 70/2/6, Y = current control. hop comes from runtime params. */
export function variantContourParams(base: Params, variant: AbVariant): Params {
  const hopMs = (base.hopSamples / base.sampleRateHz) * 1000
  const isX = variant === 'X'
  return {
    ...base,
    jumpCents: isX ? 70 : 300,
    confirmFrames: 2,
    gapBreakMs: hopMs * (isX ? 2 : 1.5),
    minNoteMs: hopMs * 6,
  }
}
