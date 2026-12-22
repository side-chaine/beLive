import { describe, expect, it } from 'vitest'
import {
  DEV_DIAGNOSTICS,
  canShowA8Layer,
  canShowLineV2,
  canShowOctaveRenderFilter,
  canShowR3Panel,
  diagnosticHas,
  diagnosticParam,
  diagnosticValue,
  octaveEvidenceEnabled,
  s702DiagnosticMode,
} from '../dev-diagnostics'
import { readAbVariant } from '../ab-variant'

const allFlags = new URLSearchParams(
  'linev2=1&s702=1&s702Test=1&a8=1&a8octev=1&pvizoct=1&r3=1&oct=1&pvizRaw&pvizFix&octTier=1&octDebug=1&solo=vocal&a8interp=1&a8stab=0&a8octfix=0&octlift=1&smooth=1&sublift=1&octroot=1&residue=both&octproven=1&octmode=off&pvizSrc=blob:x&pvizDemo=1&r1dip=1',
)

describe('P3b DEV-only diagnostics', () => {
  it('exposes DEV_DIAGNOSTICS as a boolean', () => {
    expect(typeof DEV_DIAGNOSTICS).toBe('boolean')
  })

  it('allows named diagnostics when dev is true', () => {
    expect(canShowLineV2(true, allFlags)).toBe(true)
    expect(canShowA8Layer(true, allFlags)).toBe(true)
    expect(octaveEvidenceEnabled(true, allFlags)).toBe(true)
    expect(canShowOctaveRenderFilter(true, allFlags)).toBe(true)
    expect(canShowR3Panel(true, allFlags)).toBe(true)
    expect(s702DiagnosticMode(true, allFlags)).toBe(true)
    expect(diagnosticHas(true, allFlags, 'pvizRaw')).toBe(true)
    expect(diagnosticParam(true, allFlags, 'a8stab', '0')).toBe(true)
    expect(diagnosticValue(true, allFlags, 'pvizSrc')).toBe('blob:x')
  })

  it('blocks every named diagnostic when dev is false', () => {
    expect(canShowLineV2(false, allFlags)).toBe(false)
    expect(canShowA8Layer(false, allFlags)).toBe(false)
    expect(octaveEvidenceEnabled(false, allFlags)).toBe(false)
    expect(canShowOctaveRenderFilter(false, allFlags)).toBe(false)
    expect(canShowR3Panel(false, allFlags)).toBe(false)
    expect(s702DiagnosticMode(false, allFlags)).toBe(false)
    expect(diagnosticHas(false, allFlags, 'pvizRaw')).toBe(false)
    expect(diagnosticParam(false, allFlags, 'a8stab', '0')).toBe(false)
    expect(diagnosticValue(false, allFlags, 'pvizSrc')).toBeUndefined()
    expect(diagnosticParam(false, allFlags, 'octmode', 'off')).toBe(false)
    expect(diagnosticParam(false, allFlags, 'r1dip')).toBe(false)
  })

  it('variant: X only in dev, everything else is Y', () => {
    expect(readAbVariant(true, new URLSearchParams('variant=X'))).toBe('X')
    expect(readAbVariant(true, new URLSearchParams('variant=Y'))).toBe('Y')
    expect(readAbVariant(true, new URLSearchParams('variant=jump=70'))).toBe('Y')
    expect(readAbVariant(true, new URLSearchParams(''))).toBe('Y')
    expect(readAbVariant(false, new URLSearchParams('variant=X'))).toBe('Y')
  })

  it('does not let s702Test bypass the DEV gate', () => {
    const testOnly = new URLSearchParams('s702Test=1&linev2=1&pvizoct=1&oct=1&a8octev=1')
    expect(canShowLineV2(false, testOnly)).toBe(false)
    expect(canShowOctaveRenderFilter(false, testOnly)).toBe(false)
    expect(octaveEvidenceEnabled(false, testOnly)).toBe(false)
  })
})
