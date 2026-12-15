// 007_c · 01.12.2026 · sub3: papercut как ИЗМЕРИМЫЙ класс — три метрики на ноту.
// READ-ONLY: src/ не трогаем, импортируем пайплайн как есть.
// Метрики (по брифингу 802 §5, в ответ на возражение Пич_о):
//   (1) длина ноты в КАДРАХ, (2) σ(midiF) в центах внутри ноты, (3) медиана depth.
// Вопрос: есть ли операционально отделимый класс «короткие + высокий σ + высокий depth»,
//         и совпадает ли он с ошибочными нотами. ПОРОГ НЕ НАЗЫВАЕМ (нет размеченных реп-сэмплов).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { detectFrameMidi, stabilizeFrames, framesToNotes } from '../../../../src/sandbox702/upcoming-notes'
import { classifyOctFragments } from '../../../../src/components/pitchviz/oct-fragment-classifier'

const SR = 48000, FRAME = 2048, HOP = 1024, DT = HOP / SR
const PCM = '/home/nikit/projects/beLive/team-m/PICHZ-RUN/pcm/papercut.pcm'
const REF = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/refs/papercut.json'
const BENCH = '/home/nikit/projects/beLive/team-m/PITCH-BENCH/out/papercut-result.json'
const OUT = path.resolve('team-m/zones/pitch/measure-2026-12-01')
const sha256 = (x: string | Buffer) => crypto.createHash('sha256').update(x).digest('hex')

function quant(xs: number[], p: number) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return +s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))].toFixed(3)
}
function mean(xs: number[]) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0 }
function std(xs: number[]) {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) * (b - m), 0) / (xs.length - 1))
}
function med(xs: number[]) { return quant(xs, 0.5) }

const buf = fs.readFileSync(PCM)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))
const refAll = JSON.parse(fs.readFileSync(REF, 'utf8')).notes as Array<{ t0: number; t1: number; midi: number }>
const offset = JSON.parse(fs.readFileSync(BENCH, 'utf8')).offset?.offsetSec ?? 0

// Сырые кадры с r (та же реплика energyAt/rAt, что в sub1/sub2 — 48 кГц).
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
function energyAt(fr: Float32Array, hz: number) {
  if (!(hz > 20) || hz > SR / 2.2) return 0
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR)
  let s1 = 0, s2 = 0
  for (let i = 0; i < fr.length; i++) { const s0 = fr[i] + c * s1 - s2; s2 = s1; s1 = s0 }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / fr.length
}
const rAt = (fr: Float32Array, m: number) => {
  const f = hzOf(m)
  return energyAt(fr, f) / Math.max(energyAt(fr, 2 * f), energyAt(fr, 4 * f), 1e-12)
}
const raw: any[] = []
for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
  const fr = pcm.subarray(off, off + FRAME)
  const d: any = detectFrameMidi(fr, SR)
  if (d.midi === null) continue
  const t = (off + FRAME / 2) / SR
  const refMidi = (() => { for (const n of refAll) if (n.t0 <= t + offset && t + offset < n.t1) return n.midi; return null })()
  raw.push({
    timeSec: t, t, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb,
    r: +rAt(fr, d.midi).toFixed(4),
    refMidi,
    // класс кадра по r-правилу: поднимается ли кадр при θ=0.02
    lifted: rAt(fr, d.midi) < 0.02,
    tp: rAt(fr, d.midi) < 0.02 && refMidi !== null && Math.abs(d.midi + 12 - refMidi) <= 1,
    fp: rAt(fr, d.midi) < 0.02 && refMidi !== null && Math.abs(d.midi - refMidi) <= 1,
  })
}

// Пайплайн → ноты (как в spec-a / sub2).
const st = stabilizeFrames(raw as any) as any[]
const cls = classifyOctFragments(st as any) as any
function midiFromName(name: string): number {
  const m = /^([A-G])#?(-?\d+)$/.exec(name)
  if (!m) return NaN
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return (parseInt(m[2], 10) + 1) * 12 + pc[m[1]] + (name.includes('#') ? 1 : 0)
}
const notes = (framesToNotes(cls.rows as any) as any[]).map((n: any) => ({
  midi: midiFromName(n.note), t0: n.startSec, t1: n.endSec,
}))

// Три метрики на ноту + сопоставление с рефом (совпал ли тон).
const perNote: any[] = []
for (const n of notes) {
  const seg = raw.filter((f: any) => f.t >= n.t0 && f.t <= n.t1)
  const cents = seg.map((f: any) => (typeof f.midiF === 'number' ? (f.midiF - f.midi) * 100 : 0))
  const depths = seg.map((f: any) => f.depth).filter((d: any) => typeof d === 'number')
  const rs = seg.map((f: any) => f.r)
  // совпадение с реф-нотой по перекрытию и ±1 полутон (как в match())
  let matched = false
  for (const r of refAll) {
    const ov = Math.max(0, Math.min(r.t1, n.t1) - Math.max(r.t0, n.t0))
    if (ov >= 0.03 && Math.abs(n.midi - r.midi) <= 1) { matched = true; break }
  }
  perNote.push({
    midi: n.midi,
    t0: +n.t0.toFixed(4), t1: +n.t1.toFixed(4),
    lenFrames: seg.length,
    spanMs: +((n.t1 - n.t0) * 1000).toFixed(1),
    sigmaCents: +std(cents).toFixed(3),
    depthMed: med(depths),
    rMed: med(rs),
    matched,
    liftedFrames: seg.filter((f: any) => f.lifted).length,
  })
}

// Распределения трёх метрик — всего и по классу matched/oursOnly.
const dist = (arr: any[]) => ({
  n: arr.length,
  lenFrames: { p10: quant(arr.map((x) => x.lenFrames), 0.1), med: med(arr.map((x) => x.lenFrames)), p90: quant(arr.map((x) => x.lenFrames), 0.9) },
  sigmaCents: { p10: quant(arr.map((x) => x.sigmaCents), 0.1), med: med(arr.map((x) => x.sigmaCents)), p90: quant(arr.map((x) => x.sigmaCents), 0.9) },
  depthMed: { p10: quant(arr.map((x) => x.depthMed), 0.1), med: med(arr.map((x) => x.depthMed)), p90: quant(arr.map((x) => x.depthMed), 0.9) },
})

// Операциональная проверка гипотезы «короткие + большой σ + высокий depth».
// Пороги берём КВАРТИЛЬНО (p25/p75 внутри papercut), НЕ как принятыйgate —
// это демонстрация отделимости, а не настройка правила.
const all = { lenFrames: perNote.map((x) => x.lenFrames), sigmaCents: perNote.map((x) => x.sigmaCents), depthMed: perNote.map((x) => x.depthMed) }
const cut = {
  shortLen: quant(all.lenFrames, 0.25),
  highSigma: quant(all.sigmaCents, 0.75),
  highDepth: quant(all.depthMed, 0.75),
}
const flagged = perNote.filter((x) =>
  x.lenFrames <= (cut.shortLen ?? Infinity) &&
  x.sigmaCents >= (cut.highSigma ?? -Infinity) &&
  x.depthMed >= (cut.highDepth ?? -Infinity))
const flaggedUnmatched = flagged.filter((x) => !x.matched).length

// Отдельно: распределение r по TP/FP-кадрам (проверка Claims 802 §6 Q2 —
// «медианы 0.06 / 0.10, медианный midi 52 у обоих»).
const tpFrames = raw.filter((f: any) => f.tp), fpFrames = raw.filter((f: any) => f.fp)
const frameClass = {
  tp: { n: tpFrames.length, rMed: med(tpFrames.map((f: any) => f.r)), midiMed: med(tpFrames.map((f: any) => f.midi)) },
  fp: { n: fpFrames.length, rMed: med(fpFrames.map((f: any) => f.r)), midiMed: med(fpFrames.map((f: any) => f.midi)) },
}

console.log(`papercut PCM: ${(pcm.length / SR).toFixed(2)}s, сырых кадров=${raw.length}, нот после пайплайна=${notes.length}`)
console.log('ВСЕ ноты:', JSON.stringify(dist(perNote)))
console.log('matched:', JSON.stringify(dist(perNote.filter((x) => x.matched))))
console.log('oursOnly:', JSON.stringify(dist(perNote.filter((x) => !x.matched))))
console.log('квартильные срезы:', JSON.stringify(cut))
console.log(`флаг (short&highσ&highDepth): ${flagged.length} нот, из них не-совпавших ${flaggedUnmatched} (${(100 * flaggedUnmatched / Math.max(1, flagged.length)).toFixed(1)}%)`)
console.log('r по кадрам TP/FP:', JSON.stringify(frameClass))

const result = {
  id: 'sub3-papercut-class-2026-12-01', generatedAt: new Date().toISOString(),
  pcmSha: sha256(buf), refSha: sha256(fs.readFileSync(REF)), benchSha: sha256(fs.readFileSync(BENCH)),
  harnessSha: sha256(fs.readFileSync(path.resolve('team-m/zones/pitch/measure-2026-12-01/sub3-papercut-class.ts'))),
  sr: SR, frame: FRAME, hop: HOP, offsetSec: offset,
  rawFrames: raw.length, notes: notes.length,
  distAll: dist(perNote),
  distMatched: dist(perNote.filter((x) => x.matched)),
  distOursOnly: dist(perNote.filter((x) => !x.matched)),
  quartileCuts: cut,
  flagged: { n: flagged.length, unmatched: flaggedUnmatched, unmatchedShare: +(flaggedUnmatched / Math.max(1, flagged.length)).toFixed(4) },
  frameTpFp: frameClass,
  perNote,
  caveat: 'Квартильные срезы — демонстрация отделимости внутри papercut, НЕ принятый порог класса; размеченных реп-сэмплов нет.',
}
const outPath = path.join(OUT, 'sub3-papercut-class.json')
fs.writeFileSync(outPath, JSON.stringify(result, null, 1))
console.log(`SHA(JSON)=${sha256(fs.readFileSync(outPath))} -> ${outPath}`)
