# 702 → Гвен_52 · ENV-БИЛЕТ · СЛОТ 2/2 · ПРИНТЕР + ТЕСТ КАК ПРИСЛАНО · 2026-11-21

Тест ниже — **КАК ПРИСЛАНО**, с ожиданием `markers.length = 1`. Жду твой прогон `15/16` и FAIL на этой строке. `702-FIX-1` потом: `1` → `2` ⇒ `16/16`.

| файл | SHA256 target |
|---|---|
| `probe-unwrap2-2026-11-21.printer.ts` | `8d329b434916e0eacccefa0b433a16adc9834703a4420fe01d871719b2e82ca4` |
| `src/sandbox702/pitch/tests/unwrap2-2026-11-21.test.ts` | `2c315d5a7757e4efcb65c347e00b66a8a1a19b6f7b9413afaeb89695243fb8e2` |

После билета — 5 MD `_Гвен_пак` и задача unwrap v2. Версия vitest у меня была 4.1.6; API стандартный (`describe/it/expect`), версионных фич нет.

=== FILE: probe-unwrap2-2026-11-21.printer.ts ===
/**
 * Гвен_52 · 2026-11-21 · SCRATCH-принтер. Запуск первым исполнителем (К0):
 *   npx tsx probe-unwrap2-2026-11-21.printer.ts
 * Печатает: сетку 9 мутаций × 7 режимов, плато 12+6, границы ε/кадры/мс,
 * conf-dip-семейства, gap-продолжение, лестницу, счётчики кандидатов по проходам,
 * PASS/FAIL против лок-документации 702 (File 4 §4) и итог X/Y; exit 1 при любом FAIL.
 * Пути импортов — scratch; payload JSON не читает (реальные треки — территория 702).
 */
import { filterReferenceContour } from './src/sandbox702/pitch/reference-line'
import type { ReferencePoint } from './src/sandbox702/pitch/reference-line'
import { filterReferenceContourUnwrap2, gateUnwrap2 } from './src/sandbox702/pitch/unwrap2-2026-11-21'

const HOP = 1024 / 44100
const MODES = ['raw', 'med5', 'med7', 'unwrap', 'smart', 'unwrap2', 'smart2'] as const
let pass = 0
let fail = 0
function check(name: string, got: number, want: number): void {
  const ok = got === want
  if (ok) pass += 1; else fail += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} got ${got} want ${want}`)
}

function synth(kind: string, n = 240): ReferencePoint[] {
  const out: ReferencePoint[] = []
  for (let i = 0; i < n; i += 1) {
    let c = 6000 + 170 * Math.sin(2 * Math.PI * 5 * i * HOP)
    if (kind === 'true_octave' && i >= 100 && i < 120) c += 1200
    if (kind === 'harmonic' && i === 100) c += 1200
    if (kind === 'sibilant' && i === 100) c += 1900
    if (kind === 'sibilant' && i === 101) c -= 1700
    if (kind === 'breath' && i >= 100 && i < 110) c = 3200 + 240 * Math.sin(i)
    if (kind === 'reverb' && i >= 100 && i < 125) c = 6000 - 12 * (i - 100)
    if (kind === 'octave_sustain' && i >= 100 && i < 180) c += 1200
    if (kind === 'octave_leap_return' && i >= 100 && i < 107) c += 1200
    if (kind === 'wide_melody' && i >= 60 && i < 100) c += 800
    if (kind === 'wide_melody' && i >= 140 && i < 180) c -= 700
    out.push({ t: i * HOP, c, conf: 0.9 })
  }
  return out
}
function block(n: number, c: number, conf: number, t0: number, hop = HOP): ReferencePoint[] {
  return Array.from({ length: n }, (_, i) => ({ t: t0 + i * hop, c, conf }))
}
type AnyLine = ReturnType<typeof filterReferenceContour>['line']
function rangeOf(line: AnyLine): number {
  const v = line.flatMap((p) => (p.gap ? [] : [p.c]))
  return v.length ? Math.max(...v) - Math.min(...v) : 0
}
function plateauOf(line: AnyLine, lo: number, hi: number): number {
  const v = line.flatMap((p) => (!p.gap && p.frame >= lo && p.frame < hi ? [p.c] : []))
  const s = [...v].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : Number.NaN
}
function run(pts: ReferencePoint[], mode: (typeof MODES)[number]) {
  if (mode === 'unwrap2' || mode === 'smart2') {
    return filterReferenceContourUnwrap2(pts, { mode, jumpCents: 600, gapMs: 200 })
  }
  return filterReferenceContour(pts, { mode, jumpCents: 600, gapMs: 200 })
}

const KINDS = ['vibrato', 'true_octave', 'harmonic', 'sibilant', 'breath', 'reverb', 'octave_sustain', 'octave_leap_return', 'wide_melody']
// Локи — документация прогона 702 (File 4 §4), не мой замер.
const RAW: Record<string, number> = { vibrato: 0, true_octave: 2, harmonic: 2, sibilant: 3, breath: 2, reverb: 0, octave_sustain: 2, octave_leap_return: 2, wide_melody: 4 }
const RANGE: Record<string, [number, number, number, number]> = {
  vibrato: [251, 204, 251, 204], true_octave: [1441, 1354, 251, 204],
  harmonic: [251, 204, 251, 204], sibilant: [251, 204, 266, 207],
  breath: [3003, 2922, 603, 522], reverb: [390, 378, 390, 378],
  octave_sustain: [1449, 1352, 251, 204], octave_leap_return: [1402, 1234, 251, 204],
  wide_melody: [1739, 1650, 1148, 1037],
}

console.log('GRID 9x7 (jumps rej range) + per-pass candidates/accepted/protected')
for (const kind of KINDS) {
  const pts = synth(kind)
  const cells: string[] = [kind]
  for (const mode of MODES) {
    const r = run(pts, mode)
    cells.push(`${mode} j${r.stats.jumpsAfter} rej${r.stats.rejected} rng${Math.round(rangeOf(r.line))}`)
    if (mode === 'unwrap2' || mode === 'smart2') {
      const d = (r as ReturnType<typeof filterReferenceContourUnwrap2>).unwrap2
      cells.push(`p1[c${d.passes[0].candidates}/a${d.passes[0].accepted}/p${d.passes[0].protected}] p2[c${d.passes[1].candidates}/a${d.passes[1].accepted}] unstable=${d.unstable}`)
    }
  }
  console.log(cells.join(' '))
  check(`${kind} raw`, run(pts, 'raw').stats.jumpsAfter, RAW[kind])
  const [m5, m7, u1, s1] = RANGE[kind]
  check(`${kind} med5 range`, Math.round(rangeOf(run(pts, 'med5').line)), m5)
  check(`${kind} med7 range`, Math.round(rangeOf(run(pts, 'med7').line)), m7)
  check(`${kind} unwrap(v1) range`, Math.round(rangeOf(run(pts, 'unwrap').line)), u1)
  check(`${kind} smart(v1) range`, Math.round(rangeOf(run(pts, 'smart').line)), s1)
  const g = gateUnwrap2(pts).diagnostics
  check(`${kind} v2 accepted p1`, g.passes[0].accepted, 0)
  check(`${kind} v2 accepted p2`, g.passes[1].accepted, 0)
}

console.log('PLATEAUS (canon 12 + v2 6)')
const P_LOCK: Record<string, [number, number, number, number]> = {
  octave_sustain: [1196, 1200, -4, 0], octave_leap_return: [1159, 1132, -41, -6], wide_melody: [770, 803, -430, -397],
}
for (const kind of ['octave_sustain', 'octave_leap_return', 'wide_melody']) {
  const pts = synth(kind)
  const [lo, hi] = kind === 'octave_sustain' ? [120, 170] : kind === 'octave_leap_return' ? [101, 106] : [70, 95]
  for (const mode of MODES.slice(1)) {
    const line = run(pts, mode).line
    const base = plateauOf(line, 20, 40)
    const p1 = Math.round(plateauOf(line, lo, hi) - base)
    const p2 = Math.round(plateauOf(line, 150, 175) - base)
    console.log(kind, mode, `plateau ${p1} p2 ${p2}`)
    const idx = ['med5', 'med7', 'unwrap', 'smart'].indexOf(mode)
    if (idx >= 0) check(`${kind} ${mode} plateau`, p1, P_LOCK[kind][idx])
  }
}

console.log('BOUNDARIES epsilon 49/50/51, frames 5/6/7, ms 139/140/141')
const mkReturn = (levelB: number, tC: number) => [
  ...block(10, 6000, 0.9, 0), ...block(3, levelB, 0.9, 0.25, 0.046), ...block(10, 6000, 0.9, tC),
]
for (const [lvl, want] of [[7151, 1], [7150, 1], [7149, 0]] as const) {
  check(`eps level ${lvl}`, gateUnwrap2(mkReturn(lvl, 0.389)).diagnostics.passes[0].accepted, want)
}
for (const [tC, want] of [[0.389, 1], [0.39, 1], [0.391, 0]] as const) {
  check(`ms ${Math.round((tC - 0.25) * 1000)}`, gateUnwrap2(mkReturn(7200, tC)).diagnostics.passes[0].accepted, want)
}
for (const [n, want] of [[5, 1], [6, 1], [7, 0]] as const) {
  const pts = [...block(10, 6000, 0.9, 0), ...block(n, 7200, 0.9, 10 * HOP), ...block(10, 6000, 0.9, (10 + n) * HOP)]
  check(`frames ${n}`, gateUnwrap2(pts).diagnostics.passes[0].accepted, want)
}

console.log('FAMILIES conf-dip / gap-continuation / staircase')
const dipArtifact = [...block(30, 6000, 0.9, 0), ...block(40, 7200, 0.3, 30 * HOP), ...block(30, 6000, 0.9, 70 * HOP)]
check('dip-artifact accepted', gateUnwrap2(dipArtifact).diagnostics.passes[0].accepted, 1)
const realOct = [...block(30, 6000, 0.9, 0), ...block(40, 7200, 0.9, 30 * HOP), ...block(30, 6000, 0.9, 70 * HOP)]
check('real-octave protected', gateUnwrap2(realOct).diagnostics.passes[0].accepted, 0)
const tB0 = 30 * HOP + 0.3
const gapCont = [...block(30, 6000, 0.9, 0), ...block(40, 7200, 0.3, tB0), ...block(40, 7200, 0.9, tB0 + 40 * HOP + 0.3)]
const gapR = filterReferenceContourUnwrap2(gapCont, { mode: 'unwrap2', jumpCents: 600, gapMs: 200 })
check('gap-cont accepted', gapR.unwrap2.passes[0].accepted, 1)
check('gap-cont jumpsAfter', gapR.stats.jumpsAfter, 0)
const stair = [...block(30, 6000, 0.9, 0), ...block(30, 7200, 0.4, 30 * HOP), ...block(30, 8400, 0.1, 60 * HOP)]
const stairG = gateUnwrap2(stair).diagnostics
check('staircase accepted p1', stairG.passes[0].accepted, 2)
check('staircase unstable', Number(stairG.unstable), 1)

console.log(`TOTAL ${pass}/${pass + fail} ${fail === 0 ? 'DONE' : 'STOP-AND-INVESTIGATE'}`)
if (fail > 0) process.exitCode = 1
=== END FILE: probe-unwrap2-2026-11-21.printer.ts ===

=== FILE: src/sandbox702/pitch/tests/unwrap2-2026-11-21.test.ts ===
/**
 * Гвен_52 · 2026-11-21 · SCRATCH. Статус: НЕ ПРОГОНЯЛСЯ (К0: нет исполнителя в сессии).
 * Лок-константы ниже — ДОКУМЕНТАЦИЯ прогона 702 (File 4 §4), транскрипция, не мой замер.
 * canon-импорт — scratch-путь; payload JSON не нужен: весь файл на синтетике.
 */
import { describe, expect, it } from 'vitest'
import { filterReferenceContour } from '../reference-line'
import type { ReferencePoint } from '../reference-line'
import {
  filterReferenceContourUnwrap2,
  gateUnwrap2,
} from '../unwrap2-2026-11-21'

const HOP = 1024 / 44100

type Mutation =
  | 'vibrato' | 'true_octave' | 'harmonic' | 'sibilant' | 'breath'
  | 'reverb' | 'octave_sustain' | 'octave_leap_return' | 'wide_melody'

/** synth — байт-семантика File 4 §2 (фикстура, не канон-код). */
function synth(kind: Mutation, n = 240): ReferencePoint[] {
  const out: ReferencePoint[] = []
  for (let i = 0; i < n; i += 1) {
    let c = 6000 + 170 * Math.sin(2 * Math.PI * 5 * i * HOP)
    if (kind === 'true_octave' && i >= 100 && i < 120) c += 1200
    if (kind === 'harmonic' && i === 100) c += 1200
    if (kind === 'sibilant' && i === 100) c += 1900
    if (kind === 'sibilant' && i === 101) c -= 1700
    if (kind === 'breath' && i >= 100 && i < 110) c = 3200 + 240 * Math.sin(i)
    if (kind === 'reverb' && i >= 100 && i < 125) c = 6000 - 12 * (i - 100)
    if (kind === 'octave_sustain' && i >= 100 && i < 180) c += 1200
    if (kind === 'octave_leap_return' && i >= 100 && i < 107) c += 1200
    if (kind === 'wide_melody' && i >= 60 && i < 100) c += 800
    if (kind === 'wide_melody' && i >= 140 && i < 180) c -= 700
    out.push({ t: i * HOP, c, conf: 0.9 })
  }
  return out
}

const KINDS: Mutation[] = [
  'vibrato', 'true_octave', 'harmonic', 'sibilant', 'breath',
  'reverb', 'octave_sustain', 'octave_leap_return', 'wide_melody',
]

/** Блок с ЯВНЫМ t0: времена не наследуют FP-накопление (краевые 139/140/141 мс). */
function block(n: number, c: number, conf: number, t0: number, hop = HOP): ReferencePoint[] {
  return Array.from({ length: n }, (_, i) => ({ t: t0 + i * hop, c, conf }))
}

type Line = ReturnType<typeof filterReferenceContour>['line']
function plateauOf(line: Line, lo: number, hi: number): number {
  const values = line.flatMap((p) => (!p.gap && p.frame >= lo && p.frame < hi ? [p.c] : []))
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN
}
function rangeOf(line: Line): number {
  const v = line.flatMap((p) => (p.gap ? [] : [p.c]))
  return v.length ? Math.max(...v) - Math.min(...v) : 0
}

const run600 = (pts: ReferencePoint[], mode: 'raw' | 'med5' | 'med7') =>
  filterReferenceContour(pts, { mode, jumpCents: 600, gapMs: 200 })
const v2 = (pts: ReferencePoint[], mode: 'unwrap2' | 'smart2' = 'unwrap2') =>
  filterReferenceContourUnwrap2(pts, { mode, jumpCents: 600, gapMs: 200 })

describe('FREEZE · канон med7nc@1 не сдвинут (локи = документация 702, File 4 §4)', () => {
  it('raw/med5/med7 jumpsAfter: 9 мутаций, обе медианы', () => {
    const locks: Record<Mutation, [number, number, number]> = {
      vibrato: [0, 0, 0], true_octave: [2, 0, 0], harmonic: [2, 0, 0],
      sibilant: [3, 0, 0], breath: [2, 6, 6], reverb: [0, 0, 0],
      octave_sustain: [2, 0, 0], octave_leap_return: [2, 0, 0], wide_melody: [4, 0, 0],
    }
    for (const kind of KINDS) {
      const pts = synth(kind)
      const [raw, m5, m7] = locks[kind]
      expect(run600(pts, 'raw').stats.jumpsAfter, kind).toBe(raw)
      expect(run600(pts, 'med5').stats.jumpsAfter, kind).toBe(m5)
      expect(run600(pts, 'med7').stats.jumpsAfter, kind).toBe(m7)
    }
  })
  it('med5/med7 ranges (round) и плато 12 — до единицы', () => {
    const ranges: Record<Mutation, [number, number]> = {
      vibrato: [251, 204], true_octave: [1441, 1354], harmonic: [251, 204],
      sibilant: [251, 204], breath: [3003, 2922], reverb: [390, 378],
      octave_sustain: [1449, 1352], octave_leap_return: [1402, 1234], wide_melody: [1739, 1650],
    }
    for (const kind of KINDS) {
      const pts = synth(kind)
      expect(Math.round(rangeOf(run600(pts, 'med5').line)), kind).toBe(ranges[kind][0])
      expect(Math.round(rangeOf(run600(pts, 'med7').line)), kind).toBe(ranges[kind][1])
    }
    const plateauLocks: Array<[Mutation, [number, number], [number, number], [number, number]]> = [
      ['octave_sustain', [1196, 1200], [120, 170], [1180, 1199]],
      ['octave_leap_return', [1159, 1132], [101, 106], [-20, -1]],
      ['wide_melody', [770, 803], [70, 95], [-720, -701]],
    ]
    for (const [kind, [p5, p7], [lo, hi], [q5, q7]] of plateauLocks) {
      const pts = synth(kind)
      const r5 = run600(pts, 'med5').line
      const r7 = run600(pts, 'med7').line
      expect(Math.round(plateauOf(r5, lo, hi) - plateauOf(r5, 20, 40)), kind).toBe(p5)
      expect(Math.round(plateauOf(r7, lo, hi) - plateauOf(r7, 20, 40)), kind).toBe(p7)
      expect(Math.round(plateauOf(r5, 150, 175) - plateauOf(r5, 20, 40)), kind).toBe(q5)
      expect(Math.round(plateauOf(r7, 150, 175) - plateauOf(r7, 20, 40)), kind).toBe(q7)
    }
  })
})

describe('ТЕОРЕМА О ЗАЩИТЕ · нулевые принятия на сюите ⇒ unwrap2 ≡ med7', () => {
  it('все 9 мутаций: accepted=0 в обоих проходах, stable, линия ≡ canon med7', () => {
    for (const kind of KINDS) {
      const pts = synth(kind)
      const r = v2(pts)
      expect(r.unwrap2.passes[0].accepted, kind).toBe(0)
      expect(r.unwrap2.passes[1].accepted, kind).toBe(0)
      expect(r.unwrap2.unstable, kind).toBe(false)
      expect(r.line, kind).toEqual(run600(pts, 'med7').line)
    }
  })
  it('критерий (a): sustain/trill держат истину ±100¢ (ожидание 1200/1132)', () => {
    const sus = v2(synth('octave_sustain'))
    const dSus = plateauOf(sus.line, 120, 170) - plateauOf(sus.line, 20, 40)
    expect(Math.abs(dSus - 1200)).toBeLessThanOrEqual(100)
    const trill = v2(synth('octave_leap_return'))
    const dTr = plateauOf(trill.line, 101, 106) - plateauOf(trill.line, 20, 40)
    expect(Math.abs(dTr - 1200)).toBeLessThanOrEqual(100)
  })
  it('критерий (b): wide_melody up>0, down<0 (ожидание +803/−701)', () => {
    const w = v2(synth('wide_melody'))
    const base = plateauOf(w.line, 20, 40)
    expect(plateauOf(w.line, 70, 95) - base).toBeGreaterThan(0)
    expect(plateauOf(w.line, 150, 175) - base).toBeLessThan(0)
  })
  it('вход не мутируется; маркер-онли: smart2.line ≡ unwrap2.line; 180 ≡ 100000', () => {
    const pts = synth('octave_sustain')
    const frozen = pts.map((p) => ({ ...p }))
    const a = v2(pts, 'unwrap2')
    const b = v2(pts, 'smart2')
    const c = filterReferenceContourUnwrap2(pts, { mode: 'smart2', jumpCents: 600, gapMs: 200, markerThresholdCents: 100000 })
    expect(pts).toEqual(frozen)
    expect(b.line).toEqual(a.line)
    expect(c.line).toEqual(b.line)
  })
})

describe('ГРАНИЦЫ (Q-G4) · ε включительно, окно ≤140 мс включительно, k≠0', () => {
  const mkReturn = (levelB: number, tC: number, confB = 0.9): ReferencePoint[] => [
    ...block(10, 6000, 0.9, 0),
    ...block(3, levelB, confB, 0.25, 0.046),
    ...block(10, 6000, 0.9, tC),
  ]
  it('остаток 49/50/51¢ → accepted/accepted/protected', () => {
    for (const [level, accepted] of [[7151, true], [7150, true], [7149, false]] as const) {
      const g = gateUnwrap2(mkReturn(level, 0.389))
      expect(g.diagnostics.passes[0].accepted, String(level)).toBe(accepted ? 1 : 0)
    }
  })
  it('время 139/140/141 мс → accepted/accepted/protected (FP-страж на ровно-140)', () => {
    for (const [tC, accepted] of [[0.389, true], [0.39, true], [0.391, false]] as const) {
      const g = gateUnwrap2(mkReturn(7200, tC))
      expect(g.diagnostics.passes[0].accepted, String(tC)).toBe(1 * Number(accepted))
    }
  })
  it('кадры 5/6/7 на сетке мутаций → accepted/accepted/protected', () => {
    for (const [n, accepted] of [[5, true], [6, true], [7, false]] as const) {
      const pts = [
        ...block(10, 6000, 0.9, 0),
        ...block(n, 7200, 0.9, 10 * HOP),
        ...block(10, 6000, 0.9, (10 + n) * HOP),
      ]
      const g = gateUnwrap2(pts)
      expect(g.diagnostics.passes[0].accepted, String(n)).toBe(accepted ? 1 : 0)
    }
  })
  it('k=0: ход 30¢ — не кандидат; отрицательный артефакт −1200 с возвратом — accepted', () => {
    const small = gateUnwrap2(mkReturn(6030, 0.389))
    expect(small.diagnostics.passes[0].candidates).toBe(0)
    const down = gateUnwrap2([
      ...block(10, 6000, 0.9, 0),
      ...block(3, 4800, 0.9, 0.25, 0.046),
      ...block(10, 6000, 0.9, 0.389),
    ])
    expect(down.diagnostics.passes[0].accepted).toBe(1)
    expect(down.diagnostics.decisions[0].shiftCents).toBe(1200)
  })
})

describe('CONF-DIP · артефакт против настоящей октавы; двойной порог δ', () => {
  const mkSustain = (confB: number): ReferencePoint[] => [
    ...block(30, 6000, 0.9, 0),
    ...block(40, 7200, confB, 30 * HOP),
    ...block(30, 6000, 0.9, 70 * HOP),
  ]
  it('dip 0.6, onset 0.3 → accepted, плато схлопнуто к базе (артефакт вылечен)', () => {
    const pts = mkSustain(0.3)
    const r = v2(pts)
    expect(r.unwrap2.passes[0].accepted).toBe(1)
    expect(r.unwrap2.decisions[0].evidence).toBe('conf-dip')
    const d = plateauOf(r.line, 40, 60) - plateauOf(r.line, 5, 25)
    expect(Math.abs(d)).toBeLessThan(100)
  })
  it('настоящая октава без dip → protected, истина +1200±100, маркер есть', () => {
    const r = v2(mkSustain(0.9))
    expect(r.unwrap2.passes[0].accepted).toBe(0)
    expect(r.unwrap2.markers.length).toBe(1)
    const d = plateauOf(r.line, 40, 60) - plateauOf(r.line, 5, 25)
    expect(Math.abs(d - 1200)).toBeLessThanOrEqual(100)
  })
  it('ровный низкий conf (0.3 везде): dip≈0 → protected (двойной порог, Q-G2)', () => {
    const pts = [
      ...block(30, 6000, 0.3, 0),
      ...block(40, 7200, 0.3, 30 * HOP),
      ...block(30, 6000, 0.3, 70 * HOP),
    ]
    expect(gateUnwrap2(pts).diagnostics.passes[0].accepted).toBe(0)
  })
  it('KNOWN-FAIL-класс (честный): настоящая октава с breathy-onset 0.3 → accepted по улике', () => {
    const g = gateUnwrap2(mkSustain(0.3))
    expect(g.diagnostics.passes[0].accepted).toBe(1)
    expect(g.diagnostics.decisions[0].evidence).toBe('conf-dip')
  })
})

describe('К4 · gap-продолжение одного уровня не фабрикует прыжок', () => {
  it('A 6000 · гэп 300мс · B 7200 dip · гэп 300мс · C 7200 → один сегмент, один сдвиг, jumps 0', () => {
    const tA0 = 0
    const tB0 = 30 * HOP + 0.3
    const tC0 = tB0 + 40 * HOP + 0.3
    const pts = [
      ...block(30, 6000, 0.9, tA0),
      ...block(40, 7200, 0.3, tB0),
      ...block(40, 7200, 0.9, tC0),
    ]
    const r = v2(pts)
    expect(r.unwrap2.passes[0].accepted).toBe(1)
    expect(r.unwrap2.decisions[0].i1).toBe(110)
    expect(r.unwrap2.unstable).toBe(false)
    expect(r.stats.jumpsAfter).toBe(0)
    const dC = plateauOf(r.line, 80, 105) - plateauOf(r.line, 5, 25)
    expect(Math.abs(dC)).toBeLessThan(100)
  })
})

describe('К3 / Q-G6 · лестница: проход 2 рождает кандидата ⇒ unstable, вывод = проход 1', () => {
  it('A 6000/.9 · B 7200/.40 · C 8400/.10 (30+30+30): accepted₁=2, accepted₂≥1, unstable', () => {
    const pts = [
      ...block(30, 6000, 0.9, 0),
      ...block(30, 7200, 0.4, 30 * HOP),
      ...block(30, 8400, 0.1, 60 * HOP),
    ]
    const r = v2(pts)
    expect(r.unwrap2.passes[0].accepted).toBe(2)
    expect(r.unwrap2.passes[1].accepted).toBeGreaterThanOrEqual(1)
    expect(r.unwrap2.unstable).toBe(true)
    const dC = plateauOf(r.line, 65, 85) - plateauOf(r.line, 5, 25)
    expect(Math.abs(dC - 1200)).toBeLessThan(150)
  })
})
=== END FILE: src/sandbox702/pitch/tests/unwrap2-2026-11-21.test.ts ===

