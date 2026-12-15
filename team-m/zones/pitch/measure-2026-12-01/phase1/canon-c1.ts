// Канон C1 «услышанная мелодия» · Центр_72 · 02.12.2026
// Один матчер для продукта: реф-центричные классы высоты + аллокация пар по
// убыванию перекрытия. Порог сопряжения: min(0.25·max(20 мс, len(ref)), 30 мс) — гибрид
// «25 % длины, но не больше 30 мс; нота короче 20 мс считается как 20 мс»,
// эффективный допуск 5…30 мс (предложение 702, валидировано E1).
// Классы пары: точный (|Δmidi| ≤ 1) / ниже (≤ −11) / выше (≥ 11) / иное;
// непаренный реф — «мимо». Ось дробления: сироты-события (наши ноты вне пар,
// склеенные по |Δmidi| ≤ 1 и зазору < 60 мс). Аудит смесей: для точных пар —
// покадровое большинство в окне перекрытия (требует кадров, только research-прогоны).
// Зависимостей нет. Чистая функция от (notes, refs, offsetSec).
// Гейты приёмки конфигурации (фиксируются ДО сравнения конфигураций):
//   G1 exactRecall не падает против базовой конфигурации;
//   G2 octDownShare ≤ 5 %;
//   G3 orphanEventShare ≤ +10 % к самопрогону эталона через конвейер;
//   G4 run1 ≡ run2 (байт-в-байт).

export interface CanonNote { t0: number; t1: number; midi: number; id?: string }
export interface CanonRef { t0: number; t1: number; midi: number; cents?: number }

export type CanonClass = 'exact' | 'down' | 'up' | 'other' | 'missed'

export interface CanonPair {
  refIndex: number
  noteIndex: number
  overlapSec: number
  cls: CanonClass
}

export interface CanonResult {
  refs: number
  notes: number
  pairs: CanonPair[]
  counts: Record<CanonClass, number>
  exactRecall: number          // точные / реф-ноты
  octDownShare: number         // ниже / реф-ноты
  orphanEventShare: number     // сироты-события / все события
  orphanEvents: number
  detail: { refIndex: number; cls: CanonClass; noteIndex: number | null; overlapSec: number }[]
}

const overlap = (a: { t0: number; t1: number }, b: { t0: number; t1: number }) =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

/** Порог сопряжения: 25 % длины реф-ноты, но не больше 30 мс; нота короче 20 мс
 *  считается как 20 мс. Эффективный допуск — 5…30 мс (пола в 20 мс нет). */
export const canonNeed = (r: CanonRef): number =>
  Math.min(0.25 * Math.max(0.02, r.t1 - r.t0), 0.030)

function classOf(dMidi: number): CanonClass {
  if (Math.abs(dMidi) <= 1) return 'exact'
  if (dMidi <= -11) return 'down'
  if (dMidi >= 11) return 'up'
  return 'other'
}

/** Сопряжение: все допустимые пары по убыванию перекрытия (тай-брейки детерминированы). */
export function matchCanon(notesIn: CanonNote[], refsIn: CanonRef[], offsetSec: number): CanonResult {
  const notes = notesIn.map((n, i) => ({ ...n, id: n.id ?? `n${i}` }))
  const refs = refsIn.map((r) => ({ ...r, t0: r.t0 + offsetSec, t1: r.t1 + offsetSec }))

  const cands: { rIdx: number; nIdx: number; w: number }[] = []
  for (let rIdx = 0; rIdx < refs.length; rIdx += 1) {
    const need = canonNeed(refs[rIdx])
    for (let nIdx = 0; nIdx < notes.length; nIdx += 1) {
      const w = overlap(notes[nIdx], refs[rIdx])
      if (w >= need) cands.push({ rIdx, nIdx, w })
    }
  }
  cands.sort((a, b) => b.w - a.w || refs[a.rIdx].t0 - refs[b.rIdx].t0
    || notes[a.nIdx].t0 - notes[b.nIdx].t0 || a.rIdx - b.rIdx || a.nIdx - b.nIdx)

  const usedR = new Set<number>(), usedN = new Set<number>()
  const pairs: CanonPair[] = []
  for (const c of cands) {
    if (usedR.has(c.rIdx) || usedN.has(c.nIdx)) continue
    usedR.add(c.rIdx); usedN.add(c.nIdx)
    pairs.push({ refIndex: c.rIdx, noteIndex: c.nIdx, overlapSec: c.w,
      cls: classOf(notes[c.nIdx].midi - refs[c.rIdx].midi) })
  }

  const counts: Record<CanonClass, number> = { exact: 0, down: 0, up: 0, other: 0, missed: 0 }
  const detail: CanonResult['detail'] = []
  for (let rIdx = 0; rIdx < refs.length; rIdx += 1) {
    const p = pairs.find((q) => q.refIndex === rIdx)
    const cls: CanonClass = p ? p.cls : 'missed'
    counts[cls] += 1
    detail.push({ refIndex: rIdx, cls, noteIndex: p ? p.noteIndex : null,
      overlapSec: p ? p.overlapSec : 0 })
  }

  // сироты-события: наши ноты вне пар, склейка |Δmidi| ≤ 1 и зазор < 60 мс
  const orphans = notes.filter((_, i) => !usedN.has(i)).sort((a, b) => a.t0 - b.t0)
  let events = 0
  let prev: CanonNote | null = null
  for (const o of orphans) {
    if (prev === null || o.t0 - prev.t1 >= 0.060 || Math.abs(o.midi - prev.midi) > 1) events += 1
    prev = o
  }
  const totalEvents = events + pairs.length

  return {
    refs: refs.length, notes: notes.length, pairs, counts,
    exactRecall: +(counts.exact / refs.length).toFixed(4),
    octDownShare: +(counts.down / refs.length).toFixed(4),
    orphanEvents: events,
    orphanEventShare: +(events / Math.max(1, totalEvents)).toFixed(4),
    detail,
  }
}

/** Аудит смесей (research-прогоны с кадрами): точная пара, у которой покадровое
 *  большинство в окне перекрытия — октавой ниже, — ложная точность (артефакт смеси). */
export function mixtureAudit(
  notes: CanonNote[], refs: CanonRef[], offsetSec: number,
  frames: readonly { t: number; midi: number }[],
  res: CanonResult,
): { falseExact: number; flagged: { refIndex: number; framesIn: number; forExact: number; forDown: number }[] } {
  const shifted = refs.map((r) => ({ ...r, t0: r.t0 + offsetSec, t1: r.t1 + offsetSec }))
  const flagged: { refIndex: number; framesIn: number; forExact: number; forDown: number }[] = []
  for (const d of res.detail) {
    if (d.noteIndex === null || d.cls !== 'exact') continue
    const o = notes[d.noteIndex], r = shifted[d.refIndex]
    const w0 = Math.max(o.t0, r.t0), w1 = Math.min(o.t1, r.t1)
    const fs = frames.filter((f) => f.t >= w0 - 1e-9 && f.t <= w1 + 1e-9)
    if (!fs.length) continue
    const ex = fs.filter((f) => Math.abs(f.midi - r.midi) <= 1).length
    const dn = fs.filter((f) => r.midi - f.midi >= 11).length
    const up = fs.filter((f) => f.midi - r.midi >= 11).length
    if (dn > ex && dn > up) flagged.push({ refIndex: d.refIndex, framesIn: fs.length, forExact: ex, forDown: dn })
  }
  return { falseExact: flagged.length, flagged }
}
