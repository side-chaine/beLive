import { describe, expect, it } from 'vitest'
import { buildF1Source } from '../../../sandbox702/pitchline/f1-source'
import type { F1Row } from '../../../sandbox702/pitchline/f1-source'

const identity = {
  trackId: 't1', url: 'blob:x', optionsKey: 'k',
  sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1,
}

const f1Status = (input: ReturnType<typeof buildF1Source> | null, loading: boolean, error: string | null): string =>
  error ? `F1 · ошибка: ${error}`
    : loading ? 'F1 · готовлю контур'
      : !input ? 'F1 · контур ещё не готов'
        : input.contour.segments.length === 0 ? 'F1 · уверенная высота не найдена'
          : 'F1 · готов'

describe('MP-F1-03 product states', () => {
  it('distinguishes error, loading, empty and ready', () => {
    const rows: F1Row[] = Array.from({ length: 20 }, (_, i) => ({
      timeSec: i * (1024 / 48000), midi: 60, midiF: 60.2, depth: 0.1, amb: 0, rms: 0.2,
    }))
    expect(f1Status(null, false, 'decode failed')).toContain('ошибка')
    expect(f1Status(null, true, null)).toContain('готовлю')
    expect(f1Status(null, false, null)).toContain('ещё не готов')
    expect(f1Status(buildF1Source(rows, identity), false, null)).toBe('F1 · готов')
    expect(f1Status(buildF1Source([], identity), false, null)).toContain('не найдена')
  })
})
