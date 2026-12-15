import { describe, expect, it } from 'vitest'
import { isRehearsalSceneReady } from '../../../App'

describe('REHEARSAL-LIFECYCLE-01 scene readiness', () => {
  it('is false without a track', () => {
    expect(isRehearsalSceneReady(false, 10, 10)).toBe(false)
  })

  it('is false while lyrics are not loaded', () => {
    expect(isRehearsalSceneReady(true, 0, 10)).toBe(false)
  })

  it('is false while markers are not loaded', () => {
    expect(isRehearsalSceneReady(true, 10, 0)).toBe(false)
  })

  it('is true only when track, lyrics and markers are ready', () => {
    expect(isRehearsalSceneReady(true, 10, 10)).toBe(true)
  })

  it('does not accept negative counts as ready', () => {
    expect(isRehearsalSceneReady(true, -1, 10)).toBe(false)
    expect(isRehearsalSceneReady(true, 10, -1)).toBe(false)
  })
})
