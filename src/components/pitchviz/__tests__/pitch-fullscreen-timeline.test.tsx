import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PitchFullscreen } from '../PitchFullscreen'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'
import type { SessionViewport } from '../session-viewport'

const HOP = 1024 / 48000

function buildContourInput(): F1ReferenceInput {
  const pts: Array<{ tSec: number; cents: number; conf: number; voiced: boolean }> = []
  let i = 0
  const push = (n: number, midi: number): void => {
    for (let k = 0; k < n; k += 1) {
      pts.push({ tSec: i * HOP, cents: midi * 100, conf: 1, voiced: true })
      i += 1
    }
  }
  push(40, 50)
  push(6, 38)
  push(40, 50)
  return {
    identity: {
      trackId: 'test-track', url: 'test://track', optionsKey: 'k', sampleRateHz: 48000,
      hopSamples: 1024, frameSize: 2048, generation: 1, algorithmVersion: 'f1-v2-test',
    },
    contour: { points: pts, segments: [], notes: [] },
  }
}

const viewport: SessionViewport = {
  tick: () => {},
  getWindow: () => ({ w0: 0, w1: 3, lo: 0, hi: 8000 }),
  getTarget: () => null,
  requestMode: () => {},
  setSurface: () => {},
  focusAt: () => {},
  clearPin: () => {},
  isPinned: () => false,
  reset: () => {},
}

describe('PitchFullscreen sandbox timeline', () => {
  it('renders ms timeline with bounce count and event marker', () => {
    if (!window.matchMedia) {
      window.matchMedia = ((q: string) => ({
        matches: false, media: q, onchange: null,
        addEventListener: () => {}, removeEventListener: () => {},
        addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
      })) as unknown as typeof window.matchMedia
    }
    render(
      <PitchFullscreen
        data={null}
        f1Reference={buildContourInput()}
        getNow={() => 0}
        getDur={() => 3}
        onClose={() => {}}
        onFocus={() => {}}
        viewport={viewport}
      />,
    )
    expect(screen.getByTestId('pitch-timeline')).toBeTruthy()
    expect(screen.getAllByText(/отскоков: 1 \(серий: 1\)/).length).toBeGreaterThan(0)
  })
})
