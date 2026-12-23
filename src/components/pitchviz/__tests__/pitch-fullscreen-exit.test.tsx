import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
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

describe('PitchFullscreen exit', () => {
  it('canvas and timeline are read-only; ✕ and Esc close', () => {
    if (!window.matchMedia) {
      window.matchMedia = ((q: string) => ({
        matches: false, media: q, onchange: null,
        addEventListener: () => {}, removeEventListener: () => {},
        addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
      })) as unknown as typeof window.matchMedia
    }
    const focusAt = vi.fn()
    const viewport: SessionViewport = {
      tick: () => {},
      getWindow: () => ({ w0: 0, w1: 3, lo: 0, hi: 8000 }),
      getTarget: () => null,
      requestMode: () => {},
      setSurface: () => {},
      focusAt,
      clearPin: () => {},
      isPinned: () => false,
      reset: () => {},
    }
    const onClose = vi.fn()
    render(
      <PitchFullscreen
        data={null}
        f1Reference={buildContourInput()}
        getNow={() => 0}
        getDur={() => 3}
        onClose={onClose}
        viewport={viewport}
      />,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toContain('Esc или ✕ — закрыть')
    expect(dialog.textContent).not.toContain('клик по полотну')

    fireEvent.click(screen.getByTestId('pitch-fullscreen-body'))
    expect(onClose).not.toHaveBeenCalled()
    expect(focusAt).not.toHaveBeenCalled()

    fireEvent.click(screen.getByTestId('pitch-timeline'))
    expect(onClose).not.toHaveBeenCalled()
    expect(focusAt).not.toHaveBeenCalled()

    const bubble = vi.fn()
    window.addEventListener('keydown', bubble)
    const notPrevented = fireEvent.keyDown(document.body, { code: 'Escape' })
    window.removeEventListener('keydown', bubble)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(bubble).not.toHaveBeenCalled()   // capture-фаза + stopPropagation
    expect(notPrevented).toBe(false)        // preventDefault сработал

    fireEvent.click(screen.getByTitle('Закрыть (Esc)'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
