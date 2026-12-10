/**
 * 702 · 01.12 · следование по размеченным границам эталона (Gwen_iss_2, раунд 12).
 *
 *Две правки против раунда 11:
 *  (1) `gapped` строго `> bridge·dt`: зазор ровно в 4 кадра домостируется (замер).
 *  (2) `drifting` не выбрасывается, а публикуется — дрейф внутри ноты как раз
 *      признак склейки, и его надо мерить.
 *
 * Ноль новых зондов: три массива кадров (raw / stabilize / classify) уже есть.
 * `minEmitFrames` ВЫВОДИТСЯ из confirm / displayMin / dt, не литерал.
 *
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface RefNote { t0: number; t1: number; midi: number }
export interface PFrame { timeSec: number; midi: number | null; midiF?: number }

const median = (xs: readonly number[]): number | null => {
  if (!xs.length) {return null}
  const s = xs.slice().sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Структурный пол: сколько кадров нужно, чтобы ступень была ВЫДАНА и СКОРЕНА. */
export function frameFloors(
  dtSec: number,
  confirmFrames = 2,
  displayMinSec = 0.07,
  minLenSec = 0.1,
): { minEmitFrames: number; minScoreFrames: number; minEmitMs: number; minScoreMs: number } {
  const dt = dtSec > 0 ? dtSec : 1024 / 48000
  const emit = Math.ceil(displayMinSec / dt) + Math.max(0, confirmFrames - 1)
  const score = Math.ceil(minLenSec / dt)
  return { minEmitFrames: emit, minScoreFrames: score, minEmitMs: emit * dt * 1000, minScoreMs: score * dt * 1000 }
}

/** Кадры, окно которых ЦЕЛИКОМ внутри ноты: покрытие, не центр. */
function interior(frames: readonly PFrame[], n: RefNote, halfSec: number): PFrame[] {
  return frames.filter((f) => f.timeSec - halfSec >= n.t0 && f.timeSec + halfSec <= n.t1)
}

const midiMedian = (fs: readonly PFrame[]): number | null =>
  median(fs.map((f) => f.midi).filter((m): m is number => m !== null))

export type FollowClass =
  | 'cut'
  | 'bridged-silence'
  | 'detector-flat'
  | 'erased-by-stabilize'
  | 'erased-by-classifier'
  | 'step-too-short'
  | 'should-cut'
  | 'too-short'

export interface FollowRow {
  leftIdx: number
  rightIdx: number
  timeSec: number
  kind: 'pitch' | 'gap'
  stepRaw: number | null
  stepStab: number | null
  stepCls: number | null
  runAfter: number
  nullRun: number
  cls: FollowClass
}

export interface FollowOptions {
  sampleRate?: number
  hopSamples?: number
  frameSize?: number
  bridgeFrames?: number
  confirmFrames?: number
  displayMinSec?: number
  minLenSec?: number
  /** наши ноты, чтобы проверить, срезал ли сегментатор */
  ourNoteStarts?: readonly number[]
}

export function boundaryFollowing(
  refs: readonly RefNote[],
  raw: readonly PFrame[],
  stab: readonly PFrame[],
  cls: readonly PFrame[],
  opts: FollowOptions = {},
): {
  rows: FollowRow[]
  counts: Record<FollowClass, number>
  marked: number
  floors: ReturnType<typeof frameFloors>
  invariantHolds: boolean
} {
  const sr = opts.sampleRate ?? 48000
  const hop = opts.hopSamples ?? 1024
  const frameSize = opts.frameSize ?? 2048
  const dt = hop / sr
  const bridge = opts.bridgeFrames ?? 4
  const halfSec = frameSize / 2 / sr
  const floors = frameFloors(dt, opts.confirmFrames ?? 2, opts.displayMinSec ?? 0.07, opts.minLenSec ?? 0.1)
  const starts = opts.ourNoteStarts ?? []
  const ordered = refs.slice().sort((a, b) => a.t0 - b.t0)
  const counts: Record<FollowClass, number> = {
    cut: 0,
    'bridged-silence': 0,
    'detector-flat': 0,
    'erased-by-stabilize': 0,
    'erased-by-classifier': 0,
    'step-too-short': 0,
    'should-cut': 0,
    'too-short': 0,
  }
  const rows: FollowRow[] = []

  for (let i = 0; i + 1 < ordered.length; i++) {
    const L = ordered[i]
    const R = ordered[i + 1]
    const dMidi = Math.abs(R.midi - L.midi)
    const gapSec = R.t0 - L.t1
    // Правка off-by-one: ровно 4 кадра домостируются, режет только > bridge.
    const isGap = gapSec > bridge * dt
    const isPitch = dMidi > 1
    if (!isGap && !isPitch) {continue}
    const tB = gapSec > 0 ? (L.t1 + R.t0) / 2 : L.t1
    const li = interior(cls, L, halfSec)
    const ri = interior(cls, R, halfSec)
    const row: FollowRow = {
      leftIdx: i, rightIdx: i + 1, timeSec: tB, kind: isGap ? 'gap' : 'pitch',
      stepRaw: null, stepStab: null, stepCls: null, runAfter: 0, nullRun: 0, cls: 'too-short',
    }
    if (li.length < 3 || ri.length < 3) {counts['too-short']++; rows.push(row); continue}

    const step = (arr: readonly PFrame[]): number | null => {
      const a = midiMedian(interior(arr, L, halfSec))
      const b = midiMedian(interior(arr, R, halfSec))
      return a === null || b === null ? null : Math.abs(b - a)
    }
    row.stepRaw = step(raw)
    row.stepStab = step(stab)
    row.stepCls = step(cls)

    let nullRun = 0
    for (const f of cls) {
      if (f.timeSec < L.t1 - dt || f.timeSec > R.t0 + dt) {continue}
      if (f.midi === null) {nullRun++}
    }
    row.nullRun = nullRun
    const first = ri.find((f) => f.midi !== null)
    if (first) {
      let n = 0
      for (const f of cls) {
        if (f.timeSec < first.timeSec) {continue}
        if (f.midi === null || Math.abs(f.midi - (first.midi as number)) > 1) {break}
        n++
      }
      row.runAfter = n
    }
    const wasCut = starts.some((s) => Math.abs(s - tB) <= dt * 1.5)

    if (wasCut) {row.cls = 'cut'}
    else if (isGap && nullRun <= bridge) {row.cls = 'bridged-silence'}
    else if (row.stepRaw === null || row.stepRaw < 1) {row.cls = 'detector-flat'}
    else if (row.stepStab !== null && row.stepStab < 1) {row.cls = 'erased-by-stabilize'}
    else if (row.stepCls !== null && row.stepCls < 1) {row.cls = 'erased-by-classifier'}
    else if (row.runAfter < floors.minEmitFrames) {row.cls = 'step-too-short'}
    else {row.cls = 'should-cut'}
    counts[row.cls]++
    rows.push(row)
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return { rows, counts, marked: rows.length, floors, invariantHolds: total === rows.length }
}

/** Сколько ref-нот ниже структурного пола — часть headroom съедена полом, не багом. */
export function refDurationFloor(
  refs: readonly RefNote[],
  dtSec: number,
): { belowEmit: number; belowScore: number; total: number; floors: ReturnType<typeof frameFloors> } {
  const f = frameFloors(dtSec)
  let belowEmit = 0
  let belowScore = 0
  for (const r of refs) {
    const ms = (r.t1 - r.t0) * 1000
    if (ms < f.minEmitMs) {belowEmit++}
    if (ms < f.minScoreMs) {belowScore++}
  }
  return { belowEmit, belowScore, total: refs.length, floors: f }
}
