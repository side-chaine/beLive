import { describe, expect, it } from 'vitest'
import { normalizeSurface, type PitchSurface } from '../../RehearsalRail'

const SURFACES: readonly PitchSurface[] = ['compact', 'wholeSong', 'practiceFullscreen']

describe('normalizeSurface · T3.1', () => {
  it.each([
    ['nothing open → compact', { wholeSong: false, practiceFullscreen: false, lastExplicit: null }, 'compact'],
    ['only wholeSong → wholeSong', { wholeSong: true, practiceFullscreen: false, lastExplicit: null }, 'wholeSong'],
    ['only practiceFullscreen → practiceFullscreen', { wholeSong: false, practiceFullscreen: true, lastExplicit: null }, 'practiceFullscreen'],
    ['both, last was wholeSong → wholeSong', { wholeSong: true, practiceFullscreen: true, lastExplicit: 'wholeSong' }, 'wholeSong'],
    ['both, last was practiceFullscreen → practiceFullscreen', { wholeSong: true, practiceFullscreen: true, lastExplicit: 'practiceFullscreen' }, 'practiceFullscreen'],
    ['both, no explicit order → compact', { wholeSong: true, practiceFullscreen: true, lastExplicit: null }, 'compact'],
    ['both, last was compact → compact', { wholeSong: true, practiceFullscreen: true, lastExplicit: 'compact' }, 'compact'],
  ] as const)('%s', (_name, input, expected) => {
    expect(normalizeSurface(input)).toBe(expected)
  })

  it('always returns exactly one of the three surfaces', () => {
    for (const wholeSong of [false, true]) {
      for (const practiceFullscreen of [false, true]) {
        for (const lastExplicit of [null, ...SURFACES] as (PitchSurface | null)[]) {
          const result = normalizeSurface({ wholeSong, practiceFullscreen, lastExplicit })
          expect(SURFACES).toContain(result)
        }
      }
    }
  })

  it('never reports both surfaces at once when both flags are set', () => {
    for (const lastExplicit of [null, ...SURFACES] as (PitchSurface | null)[]) {
      const result = normalizeSurface({ wholeSong: true, practiceFullscreen: true, lastExplicit })
      // результат — одна поверхность (или безопасный fallback), не «обе сразу»
      expect(SURFACES).toContain(result)
      const expected = lastExplicit === 'wholeSong' || lastExplicit === 'practiceFullscreen'
        ? lastExplicit
        : 'compact'
      expect(result).toBe(expected)
    }
  })
})
