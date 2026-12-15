// 007 · Пич_оп · dry-E0 · 27.11.2026
// Синтетические кадровые ряды с известной разметкой → РЕАЛЬНЫЕ
// stabilizeFrames (upcoming-notes.ts) + classifyOctFragments (oct-fragment-classifier.ts).
// Аудио, прод, сервер не участвуют. Всё в /tmp.
import { stabilizeFrames } from '../../../../home/nikit/projects/beLive/src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../home/nikit/projects/beLive/src/components/pitchviz/oct-fragment-classifier'

const DT = 1024 / 44100 // 0.02321995 s
const framesFor = (ms: number) => Math.max(1, Math.round(ms / (DT * 1000)))

interface Seg { midi: number | null; frames: number }

const rows = (segs: Seg[]) => {
  const out: { timeSec: number; midi: number | null; depth: number; amb: number }[] = []
  let i = 0
  for (const s of segs) {
    for (let k = 0; k < s.frames; k++) {
      out.push({ timeSec: i * DT, midi: s.midi, depth: 0.1, amb: 0.1 })
      i++
    }
  }
  return out
}

const run = (segs: Seg[]) => {
  const raw = rows(segs)
  const st = stabilizeFrames(raw as any) as any[]
  const res = classifyOctFragments(st as any)
  return { raw, st, res }
}

const holes = (arr: any[]) => arr.filter((f) => f.midi === null).length

// ---------- 1. Одиночный excursion вверх-назад: граница Lmax ----------
const HOLDS = 22 // ~500 мс плато по обе стороны
const boundary: any[] = []
for (const ms of [100, 150, 180, 185, 190, 195, 200, 205, 215, 300]) {
  const L0 = framesFor(ms)
  for (const L of [L0, L0 + 1]) {
    const { res } = run([
      { midi: 69, frames: HOLDS },
      { midi: 81, frames: L },
      { midi: 69, frames: HOLDS },
    ])
    const f = res.fragments[0]
    boundary.push({ ms, L, kind: f ? f.kind : '—', len: f ? f.i1 - f.i0 + 1 : 0, folded: res.folds > 0 })
  }
}

// ---------- 2. Длинная ступенька и глиссандо ----------
const longUp = run([{ midi: 69, frames: HOLDS }, { midi: 81, frames: framesFor(900) }])
const longDown = run([{ midi: 81, frames: HOLDS }, { midi: 69, frames: framesFor(900) }])
const glissSegs: Seg[] = [{ midi: 69, frames: HOLDS }]
for (let k = 1; k <= 12; k++) glissSegs.push({ midi: 69 + k, frames: 1 })
glissSegs.push({ midi: 81, frames: framesFor(500) })
const gliss = run(glissSegs)

// ---------- 3. Качели: темп × длительность ноты ----------
const seesaw = (bpm: number, sub: 0.5 | 0.25) => {
  const noteMs = (60000 / bpm) * sub
  const segs: Seg[] = [{ midi: 69, frames: framesFor(300) }]
  for (let k = 0; k < 8; k++) segs.push({ midi: k % 2 === 0 ? 81 : 69, frames: framesFor(noteMs) })
  segs.push({ midi: 69, frames: HOLDS })
  const { res } = run(segs)
  return { bpm, sub, noteMs: Math.round(noteMs), frames: framesFor(noteMs), res }
}
const see: any[] = []
for (const bpm of [90, 120, 160]) for (const sub of [0.5, 0.25] as const) see.push(seesaw(bpm, sub))

// ---------- 4. Near-octave 11/13 и гармонический лок 19 st ----------
const near11 = run([{ midi: 69, frames: HOLDS }, { midi: 80, frames: framesFor(900) }])
const near13 = run([{ midi: 69, frames: HOLDS }, { midi: 82, frames: framesFor(900) }])
const lock19 = run([{ midi: 69, frames: HOLDS }, { midi: 88, frames: framesFor(200) }, { midi: 69, frames: HOLDS }])

// ---------- 5. Вдохи 50/90/150 мс ----------
const breath = (ms: number) => {
  const { raw, st } = run([
    { midi: 69, frames: HOLDS },
    { midi: null, frames: framesFor(ms) },
    { midi: 69, frames: HOLDS },
  ])
  return { ms, rawHoles: holes(raw), stHoles: holes(st) }
}
const breaths = [50, 90, 150].map(breath)

// ---------- 6. Контроли ----------
const flat = run([{ midi: 69, frames: framesFor(1000) }])
const bend = run(Array.from({ length: framesFor(1000) }, (_, i) => ({
  midi: 69 + Math.round(2 * Math.sin((i / 10) * Math.PI / 2)), frames: 1,
})))

// ---------- 7. Четыре варианта одного и того же 8-кадрового события ----------
const L8 = 8
const vBackSame = run([{ midi: 69, frames: HOLDS }, { midi: 81, frames: L8 }, { midi: 69, frames: HOLDS }])
const vStay = run([{ midi: 69, frames: HOLDS }, { midi: 81, frames: framesFor(188) }])
const vBackDiff = run([{ midi: 69, frames: HOLDS }, { midi: 81, frames: L8 }, { midi: 74, frames: HOLDS }])
const vDouble = run([{ midi: 69, frames: HOLDS }, { midi: 93, frames: 5 }, { midi: 69, frames: HOLDS }])
const vSeesaw2 = run([
  { midi: 69, frames: HOLDS }, { midi: 81, frames: L8 }, { midi: 69, frames: L8 },
  { midi: 81, frames: L8 }, { midi: 69, frames: HOLDS },
])

// ---------- вывод ----------
const p = (s: string) => console.log(s)
p(`dt = ${DT.toFixed(8)} s (${(DT * 1000).toFixed(4)} мс), node ${process.version}, esbuild 0.21.5`)
p(`\n=== 1. ГРАНИЦА Lmax (одиночный excursion вверх-назад, плато 500 мс) ===`)
p('ms    кадров  runLen  класс          свёрнут')
for (const b of boundary) {
  p(`${String(b.ms).padEnd(5)} ${String(b.L).padEnd(7)} ${String(b.len).padEnd(7)} ${b.kind.padEnd(15)} ${b.folded ? 'ДА' : 'нет'}`)
}
const firstKept = boundary.filter((b) => !b.folded).sort((a, b) => a.L - b.L)[0]
p(`→ первая НЕсвёрнутая длина: ${firstKept ? `${firstKept.L} кадров (${(firstKept.L * DT * 1000).toFixed(2)} мс), target ${firstKept.ms} мс` : 'нет в наборе'}`)

p(`\n=== 2. Ступеньки и глиссандо ===`)
p(`long_up:   folds ${longUp.res.folds}, фрагменты ${longUp.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)
p(`long_down: folds ${longDown.res.folds}, фрагменты ${longDown.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)
p(`gliss:     folds ${gliss.res.folds}, фрагменты ${gliss.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)

p(`\n=== 3. Качели (4 колебания = 8 нот) ===`)
p('BPM  нота   кадров  фрагменты                        свёрнуто')
for (const s of see) {
  const kinds = s.res.fragments.map((f: any) => `${f.kind}(${f.i1 - f.i0 + 1})`).join(' ') || '—'
  p(`${String(s.bpm).padEnd(4)} ${String(s.noteMs).padEnd(6)} ${String(s.frames).padEnd(7)} ${kinds.padEnd(33)} ${s.res.folds}`)
}

p(`\n=== 4. Near-octave и гармонический лок ===`)
p(`11 st: folds ${near11.res.folds}, фрагменты ${near11.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)
p(`13 st: folds ${near13.res.folds}, фрагменты ${near13.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)
p(`19 st (1900¢): folds ${lock19.res.folds}, фрагменты ${lock19.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)

p(`\n=== 5. Вдохи (после stabilizeFrames) ===`)
for (const b of breaths) p(`${b.ms} мс: дыр до ${b.rawHoles}, после ${b.stHoles}${b.stHoles === 0 ? '  ← закрыт' : ''}`)

p(`\n=== 6. Контроли ===`)
p(`flat 1000 мс: folds ${flat.res.folds}, фрагменты ${flat.res.fragments.length}`)
p(`bend ±200¢:   folds ${bend.res.folds}, фрагменты ${bend.res.fragments.length}`)

p(`\n=== 7. Один и тот же 8-кадровый (186 мс) выход, четыре контекста ===`)
p(`вверх-назад, соседи равны:   folds ${vBackSame.res.folds} · ${vBackSame.res.fragments.map((f: any) => f.kind).join(',')}`)
p(`вверх-и-остаться (188 мс):   folds ${vStay.res.folds} · ${vStay.res.fragments.map((f: any) => f.kind).join(',')}`)
p(`вверх-назад, соседи разные:  folds ${vBackDiff.res.folds} · ${vBackDiff.res.fragments.map((f: any) => f.kind).join(',')}`)
p(`двойная октава 2400¢:        folds ${vDouble.res.folds} · ${vDouble.res.fragments.map((f: any) => f.kind).join(',') || '—'}`)
p(`две волны по 186 мс:         folds ${vSeesaw2.res.folds} · ${vSeesaw2.res.fragments.map((f: any) => f.kind).join(',')}`)

// ---------- 8. Робастность W2: число колебаний × длина ноты ----------
p(`\n=== 8. W2: сколько колебаний выдерживает защиту (кадров на ноту) ===`)
p('кадров  колеб.  folds  фрагменты')
for (const L of [7, 8, 9, 11]) {
  for (const osc of [1, 2, 3, 4]) {
    const segs: Seg[] = [{ midi: 69, frames: HOLDS }]
    for (let k = 0; k < osc * 2; k++) segs.push({ midi: k % 2 === 0 ? 81 : 69, frames: L })
    segs.push({ midi: 69, frames: HOLDS })
    const { res } = run(segs)
    const kinds = res.fragments.map((f: any) => `${f.kind}(${f.i1 - f.i0 + 1})`).join(' ') || '—'
    p(`${String(L).padEnd(7)} ${String(osc).padEnd(7)} ${String(res.folds).padEnd(6)} ${kinds}`)
  }
}

// ---------- 9. Симметрия: две волны вниз-первыми ----------
p(`\n=== 9. Две волны: направление первого хода ===`)
for (const L of [7, 8]) {
  for (const [name, hi, lo] of [['вверх-первый', 81, 69], ['вниз-первый', 69, 57]] as const) {
    const segs: Seg[] = [{ midi: hi, frames: HOLDS }]
    for (let k = 0; k < 4; k++) segs.push({ midi: k % 2 === 0 ? lo : hi, frames: L })
    segs.push({ midi: hi, frames: HOLDS })
    const { res } = run(segs)
    const folded = res.fragments.filter((f: any) => f.kind === 'SHORT_GLITCH').length
    p(`L=${L} ${name}: folds ${res.folds}, SHORT_GLITCH ${folded}, ${res.fragments.map((f: any) => f.kind).join(',')}`)
  }
}
