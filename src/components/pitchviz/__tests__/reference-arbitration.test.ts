import { describe, expect, it } from 'vitest'
import { referenceArbitration } from '../../RehearsalRail'

// C-01 acceptance: explicit → valid F1 → permitted fallback → none.
// Explicit status участвует; explicit error терминален (без F1/live).
describe('referenceArbitration · C-01', () => {
  it('explicit ready + нет F1 → explicit виден, F1 не разрешён', () => {
    expect(referenceArbitration({
      explicitSelected: true, explicitStatus: 'idle', explicitReady: true, f1Ready: false,
    })).toEqual({ allowF1: false, referenceReady: true })
  })

  it('explicit ready + F1 ready → F1 не разрешён, explicit виден', () => {
    expect(referenceArbitration({
      explicitSelected: true, explicitStatus: 'idle', explicitReady: true, f1Ready: true,
    })).toEqual({ allowF1: false, referenceReady: true })
  })

  it('explicit error + F1 ready → терминально, F1 не подменяет explicit', () => {
    expect(referenceArbitration({
      explicitSelected: true, explicitStatus: 'error', explicitReady: false, f1Ready: true,
    })).toEqual({ allowF1: false, referenceReady: false })
  })

  it('explicit loading + F1 ready → ждём explicit, F1 не разрешён', () => {
    expect(referenceArbitration({
      explicitSelected: true, explicitStatus: 'loading', explicitReady: false, f1Ready: true,
    })).toEqual({ allowF1: false, referenceReady: false })
  })

  it('не explicit + F1 ready → F1 разрешён и готов', () => {
    const r = referenceArbitration({
      explicitSelected: false, explicitStatus: 'idle', explicitReady: false, f1Ready: true,
    })
    expect(r).toEqual({ allowF1: true, referenceReady: true })
  })

  it('не explicit + F1 нет → F1 разрешён, но эталона нет', () => {
    const r = referenceArbitration({
      explicitSelected: false, explicitStatus: 'idle', explicitReady: false, f1Ready: false,
    })
    expect(r).toEqual({ allowF1: true, referenceReady: false })
  })
})
