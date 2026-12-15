// R2-харнесс: эталонные probe-ноты против кандидата. Чистый TS, без аудио/DOM.
// Строка совместима с OctPair (oct2-guard.test.ts:5-11); пара base/cand появляется
// только в joinRuns, потому что ОДНА таблица = ОДИН прогон.

export type R2Note = { id: string; tStartSec: number; tEndSec: number; pitchCents: number }
export type R2Class = 'match' | 'octave' | 'other' | 'absent'
export type R2Detail = 'short' | 'ragged' | 'post_jump'

export interface R2Row {
  refId: string
  cls: R2Class
  refCoverage: number
  onRefGrid: boolean
  startDeltaSec: number | null
  deltaCents: number | null
}

export interface R2Table {
  rows: readonly R2Row[]
  counts: Record<R2Class, number>
  coverageMin: number
  coverageMean: number
}

export interface R2Options {
  /** толерантность совпадения, центы. Параметр СТЕНДА, не R2-число (default 50). */
  matchCents?: number
  /** допуск попадания на сетку ref, секунды (default 0.05). */
  gridTolSec?: number
}

export interface OctPair {
  refId: string
  base: R2Class
  cand: R2Class
  refCoverage: number
  onRefGrid: boolean
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const PROBE_RE = /^\s*([\d.]+)\s+([\d.]+)\s+([A-G])(#?)\s+(\d+)\s+([+-]?\d+)\s+cents\s*$/

/** Парсер эталона: шапка `<dur> s, <n> notes`, строки `tStart tEnd Note octave ±cents cents`.
 *  Вторая колонка — END, не длительность (702-DECISION:84). Строка `key: Ab Major` пропускается. */
export function parseProbe(text: string): { durSec: number | null; declared: number | null; notes: R2Note[] } {
  let durSec: number | null = null
  let declared: number | null = null
  const notes: R2Note[] = []
  for (const line of text.split(/\r?\n/)) {
    const head = /^\s*([\d.]+)\s+s,\s*(\d+)\s+notes\s*$/.exec(line)
    if (head) { durSec = Number(head[1]); declared = Number(head[2]); continue }
    const m = PROBE_RE.exec(line)
    if (!m) continue
    const idx = NOTE_NAMES.indexOf((m[3] + m[4]) as (typeof NOTE_NAMES)[number])
    if (idx < 0) continue
    const midi = (Number(m[5]) + 1) * 12 + idx
    notes.push({ id: `r${notes.length}`, tStartSec: Number(m[1]), tEndSec: Number(m[2]), pitchCents: midi * 100 + Number(m[6]) })
  }
  return { durSec, declared, notes }
}

function overlapSec(a0: number, a1: number, b0: number, b1: number): number {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0))
}

/** Доля каждой ref-ноты, покрытая объединением перекрытий кандидатов, чья высота
 *  в пределах matchCents от ref. Полуоткрытые интервалы. */
export function coveragePerRefNote(ref: readonly R2Note[], cand: readonly R2Note[], matchCents = 50): number[] {
  return ref.map((r) => {
    const iv: Array<[number, number]> = []
    for (const c of cand) {
      if (Math.abs(c.pitchCents - r.pitchCents) > matchCents) continue
      const s = Math.max(r.tStartSec, c.tStartSec)
      const e = Math.min(r.tEndSec, c.tEndSec)
      if (e > s) iv.push([s, e])
    }
    if (iv.length === 0) return 0
    iv.sort((x, y) => x[0] - y[0])
    let total = 0
    let [cs, ce] = iv[0]
    for (const [s, e] of iv.slice(1)) {
      if (s <= ce) ce = Math.max(ce, e)
      else { total += ce - cs; cs = s; ce = e }
    }
    total += ce - cs
    const len = r.tEndSec - r.tStartSec
    return len > 0 ? Math.max(0, Math.min(1, total / len)) : 0
  })
}

/** Одна таблица = один прогон: класс каждой ref-ноты против набора cand-нот. */
export function r2Table(ref: readonly R2Note[], cand: readonly R2Note[], opts: R2Options = {}): R2Table {
  const matchCents = opts.matchCents ?? 50
  const gridTolSec = opts.gridTolSec ?? 0.05
  const cov = coveragePerRefNote(ref, cand, matchCents)
  const rows: R2Row[] = ref.map((r, i) => {
    let best: R2Note | null = null
    let bestOv = 0
    for (const c of cand) {
      const ov = overlapSec(r.tStartSec, r.tEndSec, c.tStartSec, c.tEndSec)
      if (ov <= 0) continue
      const betterPitch = best !== null && Math.abs(c.pitchCents - r.pitchCents) < Math.abs(best.pitchCents - r.pitchCents)
      if (ov > bestOv || (ov === bestOv && (best === null || betterPitch))) { best = c; bestOv = ov }
    }
    if (!best) {
      return { refId: r.id, cls: 'absent', refCoverage: 0, onRefGrid: false, startDeltaSec: null, deltaCents: null }
    }
    const d = best.pitchCents - r.pitchCents
    const ad = Math.abs(d)
    const cls: R2Class = ad <= matchCents ? 'match' : ad >= 1200 - matchCents && ad <= 1200 + matchCents ? 'octave' : 'other'
    const startDeltaSec = Math.abs(best.tStartSec - r.tStartSec)
    const onRefGrid = Math.min(startDeltaSec, Math.abs(best.tEndSec - r.tEndSec)) <= gridTolSec
    return { refId: r.id, cls, refCoverage: cov[i], onRefGrid, startDeltaSec, deltaCents: d }
  })
  const counts: Record<R2Class, number> = { match: 0, octave: 0, other: 0, absent: 0 }
  for (const row of rows) counts[row.cls]++
  const covs = rows.map((r) => r.refCoverage)
  return {
    rows,
    counts,
    coverageMin: covs.length ? Math.min(...covs) : 0,
    coverageMean: covs.length ? covs.reduce((a, b) => a + b, 0) / covs.length : 0,
  }
}

/** Склейка двух прогонов одного ref в пары OctPair: base из первого, cand из второго.
 *  coverage/grid берутся из прогона под оценкой (cand). */
export function joinRuns(base: R2Table, cand: R2Table): OctPair[] {
  const byId = new Map(cand.rows.map((r) => [r.refId, r]))
  return base.rows.map((b) => {
    const c = byId.get(b.refId)
    if (!c) throw new Error(`joinRuns: refId ${b.refId} отсутствует в cand`)
    return { refId: b.refId, base: b.cls, cand: c.cls, refCoverage: c.refCoverage, onRefGrid: c.onRefGrid }
  })
}

export interface DetailCtx {
  candDurSec?: number
  shortSec?: number
  refOverlaps?: number
  prev?: { cls: R2Class; pitchCents: number | null }
  curPitchCents?: number | null
}

/** Определения 001, НЕ 702 (702 перечисляет метки только в сигнатуре :93).
 *  В счётчики не входят; для отчёта. */
export function detailOf(row: R2Row, ctx: DetailCtx = {}): R2Detail | null {
  if (row.cls === 'absent') return null
  if ((ctx.candDurSec ?? Infinity) < (ctx.shortSec ?? 0.03)) return 'short'
  if ((ctx.refOverlaps ?? 0) >= 2) return 'ragged'
  if (
    ctx.prev && ctx.prev.cls !== 'match' && ctx.prev.pitchCents !== null &&
    ctx.curPitchCents !== null && ctx.curPitchCents !== undefined &&
    Math.abs(ctx.curPitchCents - ctx.prev.pitchCents) <= 50
  ) return 'post_jump'
  return null
}
