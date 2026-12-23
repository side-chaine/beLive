import { describe, expect, it } from 'vitest'
import { isStepEligible, type HintContext } from '../eligibility'
import { HINT_REGISTRY } from '../registry'

const base = (over: Partial<HintContext> = {}): HintContext => ({
  surface: 'app',
  catalogOpen: false,
  catalogTab: 'catalog',
  trackCount: 0,
  hasTrack: false,
  enabled: true,
  completed: [],
  sessionDone: [],
  stats: { shows: {}, dismisses: {}, facts: {} },
  ...over,
})

const start = HINT_REGISTRY['start.catalog']
const upload = HINT_REGISTRY['catalog.upload']

describe('start.catalog · gate hasTrack', () => {
  it('1. eligible при hasTrack=false', () => {
    expect(isStepEligible(start, base())).toBe(true)
  })

  it('2. НЕ eligible при hasTrack=true (главный регресс)', () => {
    expect(isStepEligible(start, base({ hasTrack: true }))).toBe(false)
  })

  it('3. НЕ eligible при catalogOpen', () => {
    expect(isStepEligible(start, base({ catalogOpen: true }))).toBe(false)
  })

  it("4. НЕ eligible при surface='profile' / enabled=false", () => {
    expect(isStepEligible(start, base({ surface: 'profile' }))).toBe(false)
    expect(isStepEligible(start, base({ enabled: false }))).toBe(false)
  })

  it("5. eligible при repeatOnLoad + completed=['start.catalog'] + hasTrack=false", () => {
    expect(isStepEligible(start, base({ completed: ['start.catalog'] }))).toBe(true)
  })

  it('6. catalog.upload остаётся eligible в каталоге при hasTrack=true', () => {
    expect(isStepEligible(upload, base({ catalogOpen: true, catalogTab: 'catalog', hasTrack: true }))).toBe(true)
  })
})
