import { describe, expect, it } from 'vitest'
import { shouldScheduleRaf } from '../PitchCanvas'

// Инвариант T3.2: paused или inactive ⇒ следующий RAF не планируется;
// при реактивации эффект запускает новый цикл.
describe('shouldScheduleRaf', () => {
  it('paused=true, active=true → false', () => {
    expect(shouldScheduleRaf(true, true)).toBe(false)
  })

  it('paused=false, active=false → false', () => {
    expect(shouldScheduleRaf(false, false)).toBe(false)
  })

  it('paused=false, active=true → true', () => {
    expect(shouldScheduleRaf(false, true)).toBe(true)
  })

  it('paused=undefined, active=true → true', () => {
    expect(shouldScheduleRaf(undefined, true)).toBe(true)
  })

  it('paused=true, active=false → false', () => {
    expect(shouldScheduleRaf(true, false)).toBe(false)
  })
})
