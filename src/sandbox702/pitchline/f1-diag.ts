/**
 * DEV-диагностика F1-контура. Только чтение: ни одного кадра не меняет.
 * Включается ?f1diag=1 и только при import.meta.env.DEV.
 *
 * Определение октавного выброса задано явно, потому что от него зависит число:
 * нота сравнивается с медианой ±6 соседей (сама исключена), дельта приводится
 * к ближайшему целому числу октав k; выброс — если k != 0 и остаток <= 50 центов.
 */
import type { Contour } from './contract'

const OCTAVE_CENTS = 1200
const OCTAVE_TOL_CENTS = 50
const NEIGHBOURS = 6
const MICRO_NOTE_MS = 120
const GAP_SEC = 0.5

export interface F1DiagNote {
  i: number
  t0: number
  t1: number
  durMs: number
  cents: number
  /** Центы озвученных кадров ноты по порядку — то, из чего painter строит кривую. */
  frames: number[]
}

export interface F1Diag {
  segments: number
  notes: number
  points: number
  voicedPoints: number
  microNotes: number
  octaveOutliers: number
  octaveUp: number
  octaveDown: number
  /** B: октава с ОБЕИХ сторон, k совпадает. Отличает ошибку от границы регистра. */
  octBoth: number
  octBothUp: number
  octBothDown: number
  gapsOver: number
  maxGapSec: number
  maxGapAtSec: number
  definition: string
  notesList: F1DiagNote[]
}

function median(values: number[]): number {
  const s = values.slice().sort((a, b) => a - b)
  const m = s.length >> 1
  if (s.length % 2 === 1) return s[m] as number
  return ((s[m - 1] as number) + (s[m] as number)) / 2
}

export function f1Diag(contour: Contour): F1Diag {
  const list: F1DiagNote[] = contour.notes.map((n, i) => {
    const frames: number[] = []
    for (let k = n.pointIndexStart; k < n.pointIndexEndExclusive; k += 1) {
      const p = contour.points[k]
      if (!p || p.cents === null || !p.voiced) continue
      frames.push(Math.round(p.cents))
    }
    return {
      i,
      t0: Math.round(n.tStartSec * 1000) / 1000,
      t1: Math.round(n.tEndSec * 1000) / 1000,
      durMs: Math.round((n.tEndSec - n.tStartSec) * 1000),
      cents: Math.round(n.pitchCents),
      frames,
    }
  })

  let up = 0
  let down = 0
  for (let i = 0; i < list.length; i += 1) {
    const self = list[i]
    if (!self) continue
    const nb: number[] = []
    const from = Math.max(0, i - NEIGHBOURS)
    const to = Math.min(list.length, i + NEIGHBOURS + 1)
    for (let j = from; j < to; j += 1) {
      if (j === i) continue
      const q = list[j]
      if (q) nb.push(q.cents)
    }
    if (nb.length < 4) continue
    const d = self.cents - median(nb)
    const k = Math.round(d / OCTAVE_CENTS)
    if (k === 0) continue
    if (Math.abs(d - k * OCTAVE_CENTS) <= OCTAVE_TOL_CENTS) {
      if (k > 0) up += 1
      else down += 1
    }
  }

  // B: медиана ДО и медиана ПОСЛЕ считаются отдельно. Выброс — только если
  // нота на октаву от обеих и k совпадает. Одна сторона = граница регистра.
  let bothUp = 0
  let bothDown = 0
  for (let i = 0; i < list.length; i += 1) {
    const self = list[i]
    if (!self) continue
    const before: number[] = []
    const after: number[] = []
    for (let j = Math.max(0, i - NEIGHBOURS); j < i; j += 1) {
      const q = list[j]
      if (q) before.push(q.cents)
    }
    for (let j = i + 1; j < Math.min(list.length, i + NEIGHBOURS + 1); j += 1) {
      const q = list[j]
      if (q) after.push(q.cents)
    }
    if (before.length < 3 || after.length < 3) continue
    const db = self.cents - median(before)
    const da = self.cents - median(after)
    const kb = Math.round(db / OCTAVE_CENTS)
    const ka = Math.round(da / OCTAVE_CENTS)
    if (kb === 0 || kb !== ka) continue
    if (Math.abs(db - kb * OCTAVE_CENTS) > OCTAVE_TOL_CENTS) continue
    if (Math.abs(da - ka * OCTAVE_CENTS) > OCTAVE_TOL_CENTS) continue
    if (kb > 0) bothUp += 1
    else bothDown += 1
  }

  let gapsOver = 0
  let maxGap = 0
  let maxAt = 0
  for (let i = 1; i < list.length; i += 1) {
    const a = list[i - 1]
    const b = list[i]
    if (!a || !b) continue
    const g = b.t0 - a.t1
    if (g > GAP_SEC) gapsOver += 1
    if (g > maxGap) {
      maxGap = g
      maxAt = a.t1
    }
  }

  const microNotes = list.filter((n) => n.durMs < MICRO_NOTE_MS).length
  const voicedPoints = contour.points.filter((p) => p.voiced).length

  return {
    segments: contour.segments.length,
    notes: list.length,
    points: contour.points.length,
    voicedPoints,
    microNotes,
    octaveOutliers: up + down,
    octaveUp: up,
    octaveDown: down,
    octBoth: bothUp + bothDown,
    octBothUp: bothUp,
    octBothDown: bothDown,
    gapsOver,
    maxGapSec: Math.round(maxGap * 100) / 100,
    maxGapAtSec: Math.round(maxAt * 100) / 100,
    definition: `median of +-${NEIGHBOURS} neighbours, |d-k*${OCTAVE_CENTS}|<=${OCTAVE_TOL_CENTS}`,
    notesList: list,
  }
}

let done = false

/** Печатает отчёт ровно один раз на трек. Возвращает null на повторе. */
export function f1DiagOnce(contour: Contour): F1Diag | null {
  if (done) return null
  done = true
  return f1Diag(contour)
}

/** Вызывается при смене трека: следующий ?f1diag=1 снова печатает отчёт. */
export function resetF1DiagOnce(): void {
  done = false
}
