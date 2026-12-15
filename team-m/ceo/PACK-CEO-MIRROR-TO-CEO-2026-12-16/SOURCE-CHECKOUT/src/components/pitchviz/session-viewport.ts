// Сессионный вьюпорт питча: окно и вертикальный диапазон одной чистой логикой.
// Без React, без таймеров, без RAF — только вход тика и выход окна.
import { anchorWindow } from './notes'

export interface SessionWindow { w0: number; w1: number; lo: number; hi: number }
export type ViewportLevel = 'word' | 'line' | 'block'
export type ViewportMode = 'whole' | 'practice'
export type ViewportSurface = 'compact' | 'wholeSong' | 'practiceFullscreen'
export interface SessionViewportInput {
  nowSec: number
  tMax: number
  level: ViewportLevel
  referenceRange: [number, number] | null
  voiceRange: [number, number] | null
  dtSec: number
}
export interface SessionViewport {
  tick(input: SessionViewportInput): void
  getWindow(): SessionWindow | null
  getTarget(): SessionWindow | null
  requestMode(mode: ViewportMode, level: ViewportLevel): void
  setSurface(surface: ViewportSurface): void
  focusAt(tSec: number): void
  clearPin(): void
  isPinned(): boolean
  reset(): void
}

/** C-05: вертикаль учитывает все реально показанные источники, не первый попавшийся. */
export function unionRanges(...ranges: (readonly [number, number] | null)[]): [number, number] | null {
  let lo = Infinity
  let hi = -Infinity
  for (const r of ranges) {
    if (r === null) continue
    if (r[0] < lo) lo = r[0]
    if (r[1] > hi) hi = r[1]
  }
  return Number.isFinite(lo) && Number.isFinite(hi) ? [lo, hi] : null
}

/** Экспонента следования окна: та же постоянная, что была в PitchCanvas. */
const FOLLOW_TAU_SEC = 0.08
/** Квант вертикали: полутон. */
const QUANT_CENTS = 200
/** Сколько держим сужение вертикали, мс. */
const SHRINK_HOLD_MS = 900

export function createSessionViewport(): SessionViewport {
  let mode: ViewportMode = 'practice'
  let level: ViewportLevel = 'line'
  let surface: ViewportSurface = 'compact'
  let target: SessionWindow | null = null
  let view: SessionWindow | null = null
  // Вертикаль держим с гистерезисом: расширяем сразу, сужаем неохотно.
  let hold: { lo: number; hi: number; since: number } | null = null
  // Пин горизонтали: когда задан, окно стоит на нём, а не следует за now.
  let pin: number | null = null

  return {
    tick(input) {
      const range = input.referenceRange ?? input.voiceRange
      if (range === null) {
        // обе дорожки недоступны: окна нет, цель сброшена
        target = null
        view = null
        hold = null
        return
      }
      // эталон пропал → старое reference-окно не удерживаем
      if (input.referenceRange === null) { hold = null }
      const span = input.level === 'word' ? 1.5 : input.level === 'line' ? 8 : 40
      const w: [number, number] = pin !== null && mode === 'practice'
        ? [pin - span * 0.4, pin - span * 0.4 + span]
        : mode === 'whole'
          ? [-0.3, input.tMax + 0.3]
          : anchorWindow(input.nowSec, input.tMax, span, 0.4)
      const qLo = Math.floor(range[0] / QUANT_CENTS) * QUANT_CENTS
      const qHi = Math.ceil(range[1] / QUANT_CENTS) * QUANT_CENTS
      const nowMs = performance.now()
      if (!hold) {
        hold = { lo: qLo, hi: qHi, since: nowMs }
      } else if (qLo < hold.lo || qHi > hold.hi) {
        hold = { lo: Math.min(qLo, hold.lo), hi: Math.max(qHi, hold.hi), since: nowMs }
      } else if ((qLo > hold.lo + QUANT_CENTS || qHi < hold.hi - QUANT_CENTS) && nowMs - hold.since > SHRINK_HOLD_MS) {
        hold = { lo: qLo, hi: qHi, since: nowMs }
      }
      const next: SessionWindow = { w0: w[0], w1: w[1], lo: hold.lo, hi: hold.hi }
      target = next
      if (!view || pin !== null) {
        view = next
      } else {
        const k = 1 - Math.exp(-input.dtSec / FOLLOW_TAU_SEC)
        view = {
          w0: view.w0 + (next.w0 - view.w0) * k,
          w1: view.w1 + (next.w1 - view.w1) * k,
          lo: view.lo + (next.lo - view.lo) * k,
          hi: view.hi + (next.hi - view.hi) * k,
        }
      }
    },
    getWindow() { return view },
    getTarget() { return target },
    requestMode(nextMode, nextLevel) {
      if (mode !== nextMode || level !== nextLevel) {
        mode = nextMode
        level = nextLevel
      }
    },
    setSurface(next) {
      // Поверхность — это ярлык, а не сброс: окно продолжают tick-политика и follow.
      if (surface !== next) { surface = next }
    },
    focusAt(t) { pin = t },
    clearPin() { pin = null },
    isPinned() { return pin !== null },
    reset() {
      mode = 'practice'
      level = 'line'
      surface = 'compact'
      target = null
      view = null
      hold = null
      pin = null
    },
  }
}
