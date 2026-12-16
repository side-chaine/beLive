// Пич_Визуал · чистое ядро: сегменты, шкала, окна, Билли. Без React, без движка, без сторов.
import type { Frame, PitchVizData, Span, VoiceFrame, ZoomLevel } from './contract'

const frameIndexCache = new WeakMap<object, { times: number[]; by: Map<number, unknown> }>()

/** Индекс кадров строится один раз на массив, а не на каждый кадр отрисовки. */
export function frameIndex<T extends { tContent: number }>(frames: readonly T[]): { times: number[]; by: Map<number, T> } {
  let hit = frameIndexCache.get(frames as object)
  if (!hit) {
    hit = { times: frames.map((f) => f.tContent), by: new Map(frames.map((f) => [f.tContent, f])) }
    frameIndexCache.set(frames as object, hit)
  }
  return hit as { times: number[]; by: Map<number, T> }
}

export const median = (a: number[]): number | null => {
  if (a.length === 0) {return null}
  const v = [...a].sort((x, y) => x - y)
  return v[v.length >> 1]
}
export const stepSec = (d: PitchVizData): number => d.meta.hopSamples / d.meta.sr

const medianDeltaCache = new WeakMap<object, number>()

/**
 * Медиана положительных Δt по ПОЛНОМУ массиву трека (до inWin/fromNow).
 * Кэш по массиву, как frameIndex. <4 положительных Δ → min(step, 0.25).
 */
export function medianDeltaSec(layer: readonly { tContent: number }[], sr: number, step: number): number {
  const key = layer as unknown as object
  const hit = medianDeltaCache.get(key)
  if (hit !== undefined) {return hit}
  const deltas: number[] = []
  for (let i = 1; i < layer.length; i++) {
    const dt = (layer[i].tContent - layer[i - 1].tContent) / sr
    if (dt > 0) {deltas.push(dt)}
  }
  const value = deltas.length >= 4 ? (median(deltas) as number) : Math.min(step, 0.25)
  medianDeltaCache.set(key, value)
  return value
}

/** Порог разрыва сегмента по времени: min(1.5×медиана, 0.5 c). */
export const gapLimitOf = (med: number): number => Math.min(1.5 * med, 0.5)

/** Конец временной шкалы: максимум всех показанных источников + живой хвост. */
export function dragEnd(input: {
  refEnd: number; voiceEnd: number; dur: number; f1End?: number
  live?: boolean; now?: number
}): number {
  const liveTail = input.live === true
    ? Math.max(input.refEnd + 2, (input.now ?? 0) + 2, input.dur) : 0
  return Math.max(input.refEnd, input.voiceEnd, input.dur, input.f1End ?? 0, liveTail)
}

/** Курсор-горизонт: idle (now≈0) показывает всё до tMaxDrag, иначе режем по now. */
export const horizonAt = (now: number, tMaxDrag: number): number => (now <= 0.001 ? tMaxDrag : now)

/** LOD-гистерезис колонок: включаем при fpp>1.05, выключаем при fpp<0.95. */
export const lodColumns = (fpp: number, wasColumns: boolean): boolean =>
  wasColumns ? fpp >= 0.95 : fpp > 1.05

/** Кадров на пиксель: span сек / медиана Δt / ширина. */
export const framesPerPixel = (spanSec: number, medSec: number, widthPx: number): number =>
  medSec > 0 && widthPx > 0 ? spanSec / medSec / widthPx : 0

/** split рисует ВЕСЬ голос без inWin; shared остаётся в окне. */
export function voiceSourceForPaint<T>(splitMode: boolean, layerVoice: T[], inWin: T[]): T[] {
  return splitMode ? layerVoice : inWin
}

/** Доля представленных озвученных кадров: строго 1.0 для голоса в view∩horizon. */
export function coverageRatio(represented: readonly number[], voiced: readonly number[]): number {
  if (voiced.length === 0) {return 1}
  const seen = new Set(represented)
  let hit = 0
  for (const t of voiced) {if (seen.has(t)) {hit++}}
  return hit / voiced.length
}
export const tSec = (d: PitchVizData, f: { tContent: number }): number => f.tContent / d.meta.sr
export const fmt = (t: number): string =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
/** Курсор: только tContent движка. Никакого вычитания констант латентности. */
export const cursorTime = (f: Frame | null, now: number, sr: number): number =>
  f && f.tContent != null ? f.tContent / sr : now

export function frameAt<T extends { tContent: number }>(
  times: number[], by: Map<number, T>, t: number, sr: number, step: number,
): T | null {
  const target = Math.round(t * sr)
  const hit = by.get(target)
  if (hit) {return hit}
  let a = 0
  let b = times.length
  while (a < b) {const m = (a + b) >> 1; if (times[m] < target) {a = m + 1} else {b = m}}
  const lim = step * 0.6 * sr
  const cands = [times[a - 1], times[a]].filter((x): x is number => x !== undefined)
  if (cands.length === 0) {return null}
  const best = cands.reduce((p, q) => (Math.abs(q - target) < Math.abs(p - target) ? q : p))
  return Math.abs(best - target) <= lim ? (by.get(best) ?? null) : null
}

/** То, что нужно рисованию: подходит и для кадра эталона, и для кадра голоса. */
export interface SegFrame {
  tContent: number; f0Cents: number | null; source?: string; residue?: boolean
  /** есть только если поля выжили публикацию (adaptV1/useLivePitchFeed их режут) */
  generation?: number
  sourceInstance?: number
}

/** Разрывы: null/none/residue рвут; Δt≤0 и gap>gapLimit рвут; смена generation/sourceInstance рвёт;
 *  подтверждённый скачок > JUMP рвёт; одиночный спайк с возвратом знака — точка. */
export function splitSegments<T extends SegFrame>(
  frames: T[], step: number, jump: number, sr: number, gapLimit = step * 1.5,
): { segs: T[][]; dots: T[] } {
  const segs: T[][] = []
  const dots: T[] = []
  let cur: T[] = []
  const flush = (): void => {if (cur.length > 0) {segs.push(cur)} cur = []}
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]
    if (f.f0Cents === null || f.source === 'none' || f.residue === true) {flush(); continue}
    const p = frames[i - 1]
    const n = frames[i + 1]
    const dP = p && p.f0Cents !== null ? f.f0Cents - p.f0Cents : 0
    const dN = n && n.f0Cents !== null ? n.f0Cents - f.f0Cents : 0
    if (Math.abs(dP) > jump && Math.abs(dN) > jump && Math.sign(dP) === -Math.sign(dN)) {
      dots.push(f); flush(); continue
    }
    if (cur.length > 0) {
      const prev = cur[cur.length - 1]
      const dt = f.tContent / sr - prev.tContent / sr
      const isJump = Math.abs(f.f0Cents - (prev.f0Cents ?? f.f0Cents)) > jump
      const confirmed = isJump && n !== undefined && n.f0Cents !== null && Math.abs(n.f0Cents - f.f0Cents) <= jump
      const genBreak = f.generation !== undefined && prev.generation !== undefined && f.generation !== prev.generation
      const srcBreak = f.sourceInstance !== undefined && prev.sourceInstance !== undefined
        && f.sourceInstance !== prev.sourceInstance
      if (dt <= 0 || dt > gapLimit || genBreak || srcBreak || confirmed) {flush()}
    }
    cur.push(f)
  }
  flush()
  return { segs, dots }
}

export type Style = 'solid' | 'uncertain' | 'creak'
export function styleOf(f: Frame, track: 'ref' | 'voice', confFloor: number): Style {
  if (track === 'voice') {return f.vetoReason === 'scream' || f.conf < confFloor ? 'uncertain' : 'solid'}
  if (f.creak) {return 'creak'}
  if (f.source !== 'ref' || f.unconfirmed || f.conf < confFloor || (f.depth !== null && f.depth >= 0.5)) {
    return 'uncertain'
  }
  return 'solid'
}
/** Шкала p5…p95 по центам + 200¢; пустое окно ⇒ null (не заглушка). */
export function honestRangeCents(input: readonly number[]): Span | null {
  if (input.length === 0) {return null}
  const vals = [...input].sort((a, b) => a - b)
  const q = (k: number): number => vals[Math.min(vals.length - 1, Math.floor(k * (vals.length - 1)))]
  return [q(0.05) - 200, q(0.95) + 200]
}

/** Шкала p5…p95 по озвученным + 200¢; пустое окно ⇒ null (не заглушка). */
export function honestRange(frames: SegFrame[]): Span | null {
  const vals = frames
    .filter((f) => f.f0Cents !== null && f.source !== 'none')
    .map((f) => f.f0Cents as number)
  return honestRangeCents(vals)
}
export function windowFor(level: ZoomLevel, now: number, d: PitchVizData): Span {
  const sr = d.meta.sr
  const u = d.units
  if (level === 'word') {
    const w = u?.words.find((x) => now * sr >= x[0] && now * sr <= x[1])
    if (w) {return [w[0] / sr - 0.2, w[1] / sr + 0.2]}
    return [now - 0.75, now + 0.75]
  }
  const list = level === 'line' ? u?.lines : u?.blocks
  if (!list || list.length === 0) {return level === 'line' ? [now - 4, now + 4] : [now - 20, now + 20]}
  const hit = list.find((x) => now * sr >= x[0] && now * sr <= x[1])
  const un = hit ?? list.reduce((p, x) =>
    (Math.abs((x[0] + x[1]) / 2 - now * sr) < Math.abs((p[0] + p[1]) / 2 - now * sr) ? x : p), list[0])
  const pad = level === 'line' ? 0.4 : 0.6
  return [un[0] / sr - pad, un[1] / sr + pad]
}
export interface BillyState {
  state: 'ref' | 'blind' | 'none' | 'scream'; tag: string; txt: string
  share: number; n: number; oct: boolean
}
const lowerBound = (ref: Frame[], x: number): number => {
  let a = 0
  let b = ref.length
  while (a < b) {const m = (a + b) >> 1; if (ref[m].tContent < x) {a = m + 1} else {b = m}}
  return a
}
/** Состояние у курсора (не у окна); направление верное; несопоставленные выброшены. */
export function billyState(d: PitchVizData, now: number): BillyState {
  const sr = d.meta.sr
  const st = stepSec(d)
  const dr = d.meta.draw
  const ri = frameIndex(d.ref)
  const vi = frameIndex(d.voice)
  const rf = frameAt(ri.times, ri.by, now, sr, st)
  const vf = frameAt(vi.times, vi.by, now, sr, st)
  let state: BillyState['state'] = 'none'
  let tag = 'none'
  if (vf && vf.vetoReason === 'scream') {state = 'scream'; tag = 'крик/none'}
  else if (rf && rf.source === 'ref' && !rf.unconfirmed && rf.conf >= d.meta.confFloor) {state = 'ref'; tag = 'ref'}
  else if (vf && vf.f0Cents !== null) {state = 'blind'; tag = 'blind'}
  const phrase = d.units?.phrases.find((x) => now * sr >= x[0] && now * sr <= x[1])
  let share = 0
  if (phrase) {
    const dur = (phrase[1] - phrase[0]) / sr
    share = d.seams
      .filter((s) => s.t1 > phrase[0] && s.t0 < phrase[1])
      .reduce((a, s) => a + (Math.min(s.t1, phrase[1]) - Math.max(s.t0, phrase[0])) / sr, 0) / Math.max(dur, 1e-9)
  }
  const diffs: number[] = []
  if (phrase && state === 'ref') {
    const a = lowerBound(d.ref, phrase[0])
    const b = lowerBound(d.ref, phrase[1])
    for (let k = a; k < b; k++) {
      const r = d.ref[k]
      const v = d.voice[k]
      if (r && v && r.f0Cents !== null && v.f0Cents !== null && r.source === 'ref' && !r.unconfirmed) {
        diffs.push(v.f0Cents - r.f0Cents)
      }
    }
  }
  const dmin = dr?.nMin ?? 6
  const dshareMax = dr?.shareMax ?? 0.2
  const off = diffs.length >= dmin ? median(diffs) : null
  const lbl = phrase ? fmt(phrase[0] / sr) : fmt(now)
  let txt: string
  if (state !== 'ref') {txt = 'Здесь эталона нет — веду текст, не сужу.'}
  else if (vf && vf.octUp && vf.kStar !== null) {txt = `На фразе ${lbl} это октавой ниже — нормально, не ошибка.`}
  else if (off === null) {txt = `По фразе ${lbl} сопоставленных кадров мало — не сужу.`}
  else if (off < -60) {txt = `На фразе ${lbl} чуть ниже — тяни вверх. Дальше по фразе ровно.`}
  else if (off > 60) {txt = `На фразе ${lbl} чуть выше — опусти к эталону. Дальше по фразе ровно.`}
  else {
    txt = share < dshareMax
      ? `Фраза ${lbl}: вход ровно, держи так же до конца фразы.`
      : `Фраза ${lbl}: шов большой — по нему не сужу, остальное ровно.`
  }
  return { state, tag, txt, share, n: diffs.length, oct: Boolean(vf && vf.octUp && vf.kStar !== null) }
}

export interface DrawnEdge {
  t0: number; t1: number; c0: number; c1: number; style: Style; track: 'ref' | 'voice'
  /** откуда ребро: кадры ломаной, связка колонок или F1-контур */
  origin?: 'frames' | 'cols' | 'f1'
}
export interface DrawnRun { style: Style; track: 'ref' | 'voice'; frames: Frame[] }
export interface DrawnCol { segmentId: number; x: number; min: number; max: number; count: number }
export interface ColumnLink { segmentId: number; t0: number; t1: number; c0: number; c1: number }
export interface DrawnRecord { edges: DrawnEdge[]; runs: DrawnRun[]; voiceC: [number, number][]; cols: DrawnCol[] }

/** Колонки по сегментам: ключ (segmentId,x) не смешивает сегменты; связка — последовательные колонки. */
export function buildColumnLayer<T extends SegFrame>(
  segs: T[][], sr: number, xf: (t: number) => number,
  opts: { link: boolean; maxDx?: number; gapSec?: number },
): { cols: DrawnCol[]; links: ColumnLink[] } {
  const maxDx = opts.maxDx ?? 2
  const cols: DrawnCol[] = []
  const links: ColumnLink[] = []
  for (let segmentId = 0; segmentId < segs.length; segmentId++) {
    const byX = new Map<number, DrawnCol>()
    const order: { col: DrawnCol; t: number }[] = []
    for (const f of segs[segmentId]) {
      const t = f.tContent / sr
      const x = Math.floor(xf(t))
      const c = f.f0Cents as number
      let col = byX.get(x)
      if (!col) {
        col = { segmentId, x, min: c, max: c, count: 0 }
        byX.set(x, col)
        cols.push(col)
        order.push({ col, t })
      }
      col.min = Math.min(col.min, c)
      col.max = Math.max(col.max, c)
      col.count += 1
    }
    if (!opts.link) {continue}
    for (let i = 1; i < order.length; i++) {
      const a = order[i - 1]
      const b = order[i]
      const dx = b.col.x - a.col.x
      if (dx < 1 || dx > maxDx) {continue}
      if (opts.gapSec !== undefined && b.t - a.t > opts.gapSec) {continue}
      links.push({
        segmentId,
        t0: a.t, t1: b.t,
        c0: (a.col.min + a.col.max) / 2, c1: (b.col.min + b.col.max) / 2,
      })
    }
  }
  return { cols, links }
}
export function voiceStyleOf(v: VoiceFrame, confFloor: number): Style {
  return v.vetoReason === 'scream' || v.conf < confFloor ? 'uncertain' : 'solid'
}
