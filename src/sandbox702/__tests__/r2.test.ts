import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BTH_NOTE_TIMES } from '../pitchline/bth-probe-fixture'
import { coveragePerRefNote, joinRuns, parseProbe, r2Table, type R2Note } from '../pitchline/r2'

const cwd = (): string => (globalThis as unknown as { process: { cwd(): string } }).process.cwd()
const read = (rel: string): string => {
  const p = resolve(cwd(), rel)
  if (!existsSync(p)) throw new Error('нет файла ' + p)
  return readFileSync(p).toString('utf8')
}
const BTH_FILE = 'public/probe-linkin-park-breaking-the-habit.out.txt'
const BTH_GOLDEN = 'public/probe-1795635281362.out.txt'
const FTI_FILE = 'public/probe-from-the-inside.out.txt'
const bth = parseProbe(read(BTH_FILE)).notes
const fti = parseProbe(read(FTI_FILE)).notes
const shift = (ns: readonly R2Note[], s: number): R2Note[] => ns.map((n) => ({ ...n, tStartSec: n.tStartSec + s, tEndSec: n.tEndSec + s }))
const pitch = (ns: readonly R2Note[], c: number): R2Note[] => ns.map((n) => ({ ...n, pitchCents: n.pitchCents + c }))

describe('r2 harness', () => {
  it('T1 golden: парсер против фикстуры и шапки', () => {
    const golden = parseProbe(read(BTH_GOLDEN))
    expect(golden.declared).toBe(374)
    expect(golden.notes.length).toBe(374)
    expect(golden.notes.map((n) => [n.tStartSec, n.tEndSec, n.pitchCents]))
      .toEqual(BTH_NOTE_TIMES.map((r) => [r[0], r[1], r[2]]))
    const named = parseProbe(read(BTH_FILE))
    expect(named.declared).toBe(374)
    expect(named.durSec).toBeCloseTo(196.11, 5)
    const f = parseProbe(read(FTI_FILE))
    expect(f.declared).toBe(268)
    expect(f.notes.length).toBe(268)
    expect(f.durSec).toBeCloseTo(175.53, 5)
  })

  it('T2 self-match', () => {
    const t = r2Table(bth, bth)
    expect(t.counts).toEqual({ match: 374, octave: 0, other: 0, absent: 0 })
    for (const r of t.rows) {
      expect(r.refCoverage).toBe(1)
      expect(r.onRefGrid).toBe(true)
      expect(r.startDeltaSec).toBe(0)
      expect(r.deltaCents).toBe(0)
    }
  })

  it('T3 октава и её границы', () => {
    expect(r2Table(bth, pitch(bth, 1200)).counts.octave).toBe(374)
    // coverage высотно-осознанна: октавный сдвиг не покрывает ref
    expect(r2Table(bth, pitch(bth, 1200)).rows.every((r) => r.refCoverage === 0)).toBe(true)
    expect(r2Table(bth, pitch(bth, 1150)).counts.octave).toBe(374)
    expect(r2Table(bth, pitch(bth, 1250)).counts.octave).toBe(374)
    expect(r2Table(bth, pitch(bth, 1149)).counts.other).toBe(374)
    expect(r2Table(bth, pitch(bth, 1251)).counts.other).toBe(374)
  })

  it('T4 пропуск каждого десятого', () => {
    const c = bth.filter((_, i) => i % 10 !== 9)
    const t = r2Table(bth, c)
    expect(t.counts.absent).toBe(37)
    expect(t.counts.match).toBe(337)
    for (let i = 9; i < 374; i += 10) expect(t.rows[i].refCoverage).toBe(0)
  })

  it('T5 сдвиг: класс, дельта и сетка', () => {
    const t2 = r2Table(bth, shift(bth, 0.02))
    expect(t2.counts.match).toBe(374)
    expect(t2.rows[0].startDeltaSec).toBeCloseTo(0.02, 10)
    expect(t2.rows[0].onRefGrid).toBe(true)
    expect(t2.rows[0].refCoverage).toBeCloseTo(130 / 150, 12)
    const t8 = r2Table(bth, shift(bth, 0.08))
    // при сдвиге 0.08 часть коротких ref-нот перехватывается СОСЕДНИМ кандидатом
    // по правилу «максимум перекрытия» — это свойство определения, не дефект.
    expect(t8.counts.match).toBeLessThan(374)
    expect(t8.rows[0].onRefGrid).toBe(false)
  })

  it('T6 короткий кандидат', () => {
    const c = bth.map((n, i) => (i === 0 ? { ...n, tStartSec: 20.200, tEndSec: 20.210 } : n))
    const t = r2Table(bth, c)
    expect(t.rows[0].cls).toBe('match')
    expect(t.rows[0].refCoverage).toBeCloseTo(0.01 / 0.150, 12)
    expect(t.rows[0].startDeltaSec).toBeCloseTo(0.061, 10)
    expect(t.rows[0].onRefGrid).toBe(false)
  })

  it('T7 пороги 50 и 35.8', () => {
    expect(r2Table(bth, pitch(bth, 30)).counts.match).toBe(374)
    expect(r2Table(bth, pitch(bth, 30), { matchCents: 35.8 }).counts.match).toBe(374)
    expect(r2Table(bth, pitch(bth, 40)).counts.match).toBe(374)
    expect(r2Table(bth, pitch(bth, 40), { matchCents: 35.8 }).counts.other).toBe(374)
    expect(r2Table(bth, pitch(bth, 60)).counts.other).toBe(374)
    expect(r2Table(bth, pitch(bth, 60), { matchCents: 35.8 }).counts.other).toBe(374)
  })

  it('T8 контигуити эталона', () => {
    for (const ns of [bth, fti]) {
      let equalEnds = 0
      for (let i = 0; i < ns.length; i++) {
        expect(ns[i].tEndSec).toBeGreaterThan(ns[i].tStartSec)
        if (i + 1 < ns.length) {
          expect(ns[i + 1].tStartSec).toBeGreaterThanOrEqual(ns[i].tEndSec - 1e-9)
          if (Math.abs(ns[i + 1].tStartSec - ns[i].tEndSec) <= 1e-9) equalEnds++
        }
      }
      // eslint-disable-next-line no-console
      console.log(`CONTIG ${ns === bth ? 'BTH' : 'FTI'} transitions=${ns.length - 1} equalEnds=${equalEnds}`)
      expect(equalEnds).toBeGreaterThan(0)
    }
  })

  it('T9 joinRuns: ровно 5 полей OctPair', () => {
    const pairs = joinRuns(r2Table(bth, bth), r2Table(bth, pitch(bth, 1200)))
    expect(pairs).toHaveLength(374)
    expect(Object.keys(pairs[0]).sort()).toEqual(['base', 'cand', 'onRefGrid', 'refCoverage', 'refId'])
    expect(pairs.every((p) => p.base === 'match' && p.cand === 'octave')).toBe(true)
    const rev = joinRuns(r2Table(bth, pitch(bth, 1200)), r2Table(bth, bth))
    expect(rev.every((p) => p.base === 'octave' && p.cand === 'match')).toBe(true)
  })

  it('T10 union-coverage маскирует сдвиг на стыках', () => {
    const shifted = shift(bth, 0.02)
    const cov = coveragePerRefNote(bth, shifted)
    let exact = 0
    for (let i = 0; i < bth.length; i++) {
      const len = bth[i].tEndSec - bth[i].tStartSec
      const gap = i > 0 ? bth[i].tStartSec - bth[i - 1].tEndSec : Infinity
      const prevSame = i > 0 && Math.abs(bth[i - 1].pitchCents - bth[i].pitchCents) <= 50
      if (prevSame && gap <= 1e-9) exact++
      // coverage высотно-осознанна: сосед добавляет перекрытие только при той же высоте
      const expected = prevSame && gap < 0.02
        ? (gap <= 1e-9 ? 1 : (len - gap) / len)
        : (len - 0.02) / len
      expect(cov[i]).toBeCloseTo(expected, 12)
    }
    // eslint-disable-next-line no-console
    console.log('MASK exact=' + exact + ' cov1=' + cov.filter((c) => c === 1).length)
    expect(cov.filter((c) => c === 1).length).toBe(exact)
  })

  it('T11 R2CAND BTH: реальные числа', () => {
    const p = resolve(cwd(), 'src/sandbox702/pitchline/r2-cand-bth-1796912569053-2026-12-10.json')
    if (!existsSync(p)) throw new Error('R2CAND фикстуры нет: ' + p)
    const dump = JSON.parse(readFileSync(p).toString('utf8')) as { n: number; notes: Array<[number, number, number]> }
    const cand = dump.notes.map(([t0, t1, pc], i) => ({ id: `c${i}`, tStartSec: t0, tEndSec: t1, pitchCents: pc }))
    const t = r2Table(bth, cand)
    // eslint-disable-next-line no-console
    console.log('R2B ' + JSON.stringify(t.counts) + ' covMin=' + t.coverageMin.toFixed(3) + ' covMean=' + t.coverageMean.toFixed(3))
    expect(dump.n).toBe(265)
    // Фикстура снята ДО гармонической проверки (265 нот). В браузере при
    // preferHarmonicOctave=true (дефолт) контур даёт 260 нот и
    // 246/16/89/23, coverage 0.612 — но это ДРУГОЙ контур, не эта фикстура.
    // Текущий контур (дефолт preferHarmonicOctave=true) на 2026-12-11: 260 нот,
    // 246/16/89/23, coverage 0.612 — НЕ пинится здесь: кандидат-дампа текущего
    // контура в репо нет, числа из браузерного DEV-дампа (r2.test.ts T11-комментарий).
    // Здесь пиним исходную фикстуру; новый замер живёт в отчётах и коммите.
    expect(t.counts).toEqual({ match: 243, octave: 18, other: 88, absent: 25 })
    expect(t.coverageMean).toBeCloseTo(0.591094, 6)
    expect(t.rows.filter((r) => r.refCoverage === 0).length).toBe(124)
  })
})
