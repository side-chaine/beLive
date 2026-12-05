/**
 * 702 · 01.12 · доказательство границ ЭТАЛОНА (Gwen_iss_2, раунд 11).
 *
 * Зачем. Одиннадцать раундов мерили НАШ сигнал в местах, которые мы угадывали.
 * Ни разу не мерили в месте, где эталон утверждает границу. Это разные измерения:
 * второе отвечает, менять движок или источник эталона.
 *
 * Новых зондов ноль — `rmsShort` на окне hopSize уже в дереве. Меняется место
 * измерения и адресат вывода: мы скорим эталон, а не движок.
 *
 * Порогов нет: `1.0` — тождество; `bridgeFrames·dt = 85.3 мс` — константа движка;
 * `3 кадра` — минимум для медианы; `|Δmidi| ≤ 1` — допуск канона C1.
 *
 * ⚠️ Дополнение к спецификации Гвен: класс `drifting` в её коде объявлен, но
 * никогда не присваивается. Здесь он присваивается по её же правилу — σ(midiF)
 * внутри ноты > 50 ¢ — когда кадры несут `midiF`. Без `midiF` класс не активен.
 *
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */
import { rmsShort } from './run-populations'

export interface RefNote { t0: number; t1: number; midi: number }
export interface BFrame { timeSec: number; rms?: number; midiF?: number }

export type BoundaryClass =
  | 'pitch-marked'
  | 'gapped'
  | 'energy-marked'
  | 'unmarked'
  | 'too-short'
  | 'drifting'

export interface BoundaryRow {
  leftIdx: number
  rightIdx: number
  timeSec: number
  dMidi: number
  gapSec: number
  dipDepth: number | null
  leftInteriorFrames: number
  rightInteriorFrames: number
  cls: BoundaryClass
}

export interface BoundaryOptions {
  sampleRate?: number
  hopSamples?: number
  frameSize?: number
  bridgeFrames?: number
  minInteriorFrames?: number
  /** pairedMax из alloc-gap; нужен только для headroom */
  pairedMax?: number
  pcm?: Float32Array
}

export interface BoundaryReport {
  refTotal: number
  boundaries: number
  counts: Record<BoundaryClass, number>
  /** U — границы без акустического события; только unmarked */
  U: number
  /** ВЕРХНЯЯ граница достижимого paired = refTotal − U */
  ceiling: number
  pairedMax: number | null
  /** ceiling − pairedMax; ≤ 0 ⇒ мы на потолке */
  headroom: number | null
  dipDepthP10: number | null
  dipDepthP50: number | null
  dipDepthP90: number | null
  rows: BoundaryRow[]
  invariantHolds: boolean
}

const q = (xs: readonly number[], p: number): number | null => {
  if (!xs.length) {return null}
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}

const median = (xs: readonly number[]): number => {
  const s = xs.slice().sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Кадры, окно которых ЦЕЛИКОМ внутри ноты: покрытие, не центр. */
function interior(frames: readonly BFrame[], n: RefNote, halfSec: number): BFrame[] {
  return frames.filter((f) => f.timeSec - halfSec >= n.t0 && f.timeSec + halfSec <= n.t1)
}

const sigmaCents = (xs: number[]): number => {
  if (xs.length < 3) {return 0}
  const m = xs.reduce((a, b) => a + b, 0) / xs.length
  // midiF в полутонах — возвращаем центы, чтобы сравнение с 50 ¢ было честным.
  return 100 * Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length)
}

export function refBoundaryEvidence(
  refs: readonly RefNote[],
  frames: readonly BFrame[],
  opts: BoundaryOptions = {},
): BoundaryReport {
  const sr = opts.sampleRate ?? 48000
  const hop = opts.hopSamples ?? 1024
  const frameSize = opts.frameSize ?? 2048
  const bridgeSec = (opts.bridgeFrames ?? 4) * (hop / sr)
  const minInt = Math.max(3, opts.minInteriorFrames ?? 3)
  const halfSec = frameSize / 2 / sr

  const ordered = refs.slice().sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1)
  const counts: Record<BoundaryClass, number> = {
    'pitch-marked': 0, gapped: 0, 'energy-marked': 0,
    unmarked: 0, 'too-short': 0, drifting: 0,
  }
  const rows: BoundaryRow[] = []
  const depths: number[] = []

  for (let i = 0; i + 1 < ordered.length; i++) {
    const L = ordered[i]
    const R = ordered[i + 1]
    const dMidi = Math.abs(R.midi - L.midi)
    const gapSec = R.t0 - L.t1
    const tB = gapSec > 0 ? (L.t1 + R.t0) / 2 : L.t1
    const li = interior(frames, L, halfSec)
    const ri = interior(frames, R, halfSec)
    const base: BoundaryRow = {
      leftIdx: i, rightIdx: i + 1, timeSec: tB, dMidi, gapSec, dipDepth: null,
      leftInteriorFrames: li.length, rightInteriorFrames: ri.length, cls: 'pitch-marked',
    }

    if (dMidi > 1) {counts['pitch-marked']++; rows.push(base); continue}
    if (gapSec >= bridgeSec) {base.cls = 'gapped'; counts.gapped++; rows.push(base); continue}
    if (li.length < minInt || ri.length < minInt) {
      base.cls = 'too-short'; counts['too-short']++; rows.push(base); continue
    }

    // `drifting` ПОСЛЕ проверки длины: коротким нечем мерить σ.
    const lf = li.map((f) => f.midiF).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    const rf = ri.map((f) => f.midiF).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    if (lf.length >= 3 && rf.length >= 3
      && (sigmaCents(lf) > 50 || sigmaCents(rf) > 50)) {
      base.cls = 'drifting'; counts.drifting++; rows.push(base); continue
    }

    const lv = li.map((f) => f.rms).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    const rv = ri.map((f) => f.rms).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    let bRms: number | null = null
    if (opts.pcm) {
      const off = Math.round(tB * sr - hop / 2)
      const v = rmsShort(opts.pcm, off, hop)
      if (Number.isFinite(v)) {bRms = v}
    } else {
      let bestDist = Infinity
      for (const f of frames) {
        const d = Math.abs(f.timeSec - tB)
        if (d < bestDist && typeof f.rms === 'number' && Number.isFinite(f.rms)) {
          bestDist = d
          bRms = f.rms
        }
      }
    }
    if (bRms === null || !lv.length || !rv.length) {
      base.cls = 'too-short'; counts['too-short']++; rows.push(base); continue
    }
    const denom = Math.min(median(lv), median(rv))
    if (!(denom > 0)) {
      base.cls = 'too-short'; counts['too-short']++; rows.push(base); continue
    }
    const dipDepth = bRms / denom
    base.dipDepth = dipDepth
    depths.push(dipDepth)
    base.cls = dipDepth >= 1 ? 'unmarked' : 'energy-marked'
    counts[base.cls]++
    rows.push(base)
  }

  const U = counts.unmarked
  const ceiling = ordered.length - U
  const pairedMax = typeof opts.pairedMax === 'number' ? opts.pairedMax : null
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return {
    refTotal: ordered.length,
    boundaries: Math.max(0, ordered.length - 1),
    counts, U, ceiling, pairedMax,
    headroom: pairedMax === null ? null : ceiling - pairedMax,
    dipDepthP10: q(depths, 0.1),
    dipDepthP50: q(depths, 0.5),
    dipDepthP90: q(depths, 0.9),
    rows,
    invariantHolds: total === Math.max(0, ordered.length - 1),
  }
}
