# Гвен_52 · VB8 · 05 FILES · 2026-11-21

Три блока ниже выгружены из живого WSL-репо /home/nikit/projects/beLive (HEAD 619dad2), Area 2 only. Канон/адаптер/замки НЕ входят в этот пакет — они есть в R7-05. Ни один файл не меняется этим пакетом.

| блок | тип | SHA256 полного файла | SHA256 блока |
|---|---|---|---|
| PitchCanvas.tsx | excerpt 540-580 | 6db3fc8fd0f83c13162f6f13e76107ac3ce2786b8ecd6b319a52dd9a9eb6c74b | 64b757c89648ddd9533ee83189f9d604453a35b3cb10ad2f4812e56c85eb7ae9 |
| core.ts | full (166 строк) | 9b1c5b2dfb59f7b981e24ec796e900c65cde9bbf06c30e28a97460d340fcca20 | f9bd85d324c983757cdae81828ff25e540504d91a62917f9f179412199bbb5f8 |
| notes-render.ts | full (74 строки) | 53246cbc418e2912d0d7edf3242c13f7d7d5a286b9dd81eee3dea4922fe9b376 | 1692898840afc3aa81d76a05b4bac71287fcfd8a4d43ce39882a93e8c83ca9cc |

**Важно:** PitchCanvas.tsx — excerpt (только render-часть, где живёт кривая). Полный файл будет в первом Area 2-деливери 702 файлом+SHA одним прогоном (открытый пункт Центра 7.2). Для прототипа достаточно блока: именно здесь решается единица рисования, фон и толщина связки.

=== FILE: src/components/pitchviz/PitchCanvas.tsx (excerpt: 540-580) ===
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText(bridgeDetail, 10, H / 2)
  }
  if (isEnd(now, tMaxNow)) {
    ctx.fillStyle = C.text2
    ctx.fillText('трек закончился — данных нет', 10, H / 2)
  } else {
    const spanSec = view.w1 - view.w0
    // Швы рисует d.seams (движок 902, maskId) — без дублирования из buildNotes.
    const clip: [number, number] = [view.w0, view.w1]
    // 21.11: fullscreen «вся партия» показывает НЕПРЕРЫВНЫЙ контур.
    // buildNotes на 3-минутном окне превращает каждую ноту в 2-пиксельный
    // прямоугольник — это читается как россыпь тиков, а не линия. Рисование
    // кадров (paint) при fpp < 1 даёт сплошную линию по f0.
    const whole = wholeMode && d.ref.length > 200
    // 21.11 (Никита, скрин «та самая кривая»): ЕДИНИЦА РИСОВАНИЯ — КАДР f0.
    // building нот нужен только для учёта (notesOut → self-test/зонд), сам контур
    // рисуется paint() во ВСЕХ режимах: слово/строка/блок/full. Иначе на экране
    // кирпичи и точки, а не непрерывная vocal line. Кирпичи — приглушённый фон.
    paint(rf, 'ref', C.ref, whole ? 2 : 2.4, (f) => styleOf(f, 'ref', d.meta.confFloor))
    if (wideVoice.length > 0) {
      paint(vf, 'voice', C.voice, 1.8, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor))
    }
    // Фон: квантованные ноты-кирпичи с пониженной прозрачностью. Учёт (N1/N3/N5)
    // и self-test продолжают читать notesOut — логика приёмки не меняется.
    ctx.save()
    ctx.globalAlpha = 0.16
    paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideRef)), C.ref, 'ref', null, notesOut, spanSec, clip)
    if (wideVoice.length > 0) {
      paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideVoice)), C.voice, 'voice', null, notesOut, spanSec, clip)
    }
    ctx.restore()
    if (rawOn) { paint(rf, 'ref', C.ref, 1, (f) => styleOf(f, 'ref', d.meta.confFloor)) }
  }
  if (tMaxNow <= now + 0.5) {
    ctx.fillStyle = C.text2
    ctx.fillText('контур вперёд: жду 902', Math.max(8, W - 150), 12)
  }
  // Самодиагноз живого потока: кадры есть, но в окно не попали — почти всегда чужой клок
  // (так и было: кадры штамповались временем AudioContext вместо транспорта).
  if (d.meta.live === true && d.ref.length > 5
=== END FILE ===

=== FILE: src/components/pitchviz/core.ts ===
// Пич_Визуал · чистое ядро: сегменты, шкала, окна, Билли. Без React, без движка, без сторов.
import type { Frame, PitchVizData, Span, VoiceFrame, ZoomLevel } from './contract'

export const median = (a: number[]): number | null => {
  if (a.length === 0) {return null}
  const v = [...a].sort((x, y) => x - y)
  return v[v.length >> 1]
}
export const stepSec = (d: PitchVizData): number => d.meta.hopSamples / d.meta.sr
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
export interface SegFrame { tContent: number; f0Cents: number | null; source?: string; residue?: boolean }

/** Разрывы: null/none/residue рвут; подтверждённый скачок > JUMP рвёт; одиночный спайк с возвратом знака — точка. */
export function splitSegments<T extends SegFrame>(
  frames: T[], step: number, jump: number, sr: number,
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
      const isJump = Math.abs(f.f0Cents - (prev.f0Cents ?? f.f0Cents)) > jump
      const confirmed = isJump && n !== undefined && n.f0Cents !== null && Math.abs(n.f0Cents - f.f0Cents) <= jump
      if (f.tContent / sr - prev.tContent / sr > step * 1.5 || confirmed) {flush()}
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
/** Шкала p5…p95 по озвученным + 200¢; пустое окно ⇒ null (не заглушка). */
export function honestRange(frames: SegFrame[]): Span | null {
  const vals = frames.filter((f) => f.f0Cents !== null && f.source !== 'none').map((f) => f.f0Cents as number)
  if (vals.length === 0) {return null}
  vals.sort((a, b) => a - b)
  const q = (k: number): number => vals[Math.min(vals.length - 1, Math.floor(k * (vals.length - 1)))]
  return [q(0.05) - 200, q(0.95) + 200]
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
  const rf = frameAt(d.ref.map((f) => f.tContent), new Map(d.ref.map((f) => [f.tContent, f])), now, sr, st)
  const vf = frameAt(d.voice.map((f) => f.tContent), new Map(d.voice.map((f) => [f.tContent, f])), now, sr, st)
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
}
export interface DrawnRun { style: Style; track: 'ref' | 'voice'; frames: Frame[] }
export interface DrawnRecord { edges: DrawnEdge[]; runs: DrawnRun[]; voiceC: [number, number][] }
export function voiceStyleOf(v: VoiceFrame, confFloor: number): Style {
  return v.vetoReason === 'scream' || v.conf < confFloor ? 'uncertain' : 'solid'
}
=== END FILE ===

=== FILE: src/components/pitchviz/notes-render.ts ===
// Пич_Визуал · отрисовка нот-событий. Вертикальных соединителей нет вообще (N2).
import type { NoteDot, NoteEvent, NoteSeam } from './notes'
export interface NoteGeom { W: number; H: number; X: (t: number) => number; Y: (cents: number) => number }
export interface NoteDrawn { notes: NoteEvent[]; dots: NoteDot[]; seams: NoteSeam[]; track: 'ref' | 'voice' }
const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, r) } else { ctx.rect(x, y, w, h) }
  ctx.fill()
}
export function paintNotes(
  ctx: CanvasRenderingContext2D, g: NoteGeom,
  built: { notes: NoteEvent[]; dots: NoteDot[]; seams: NoteSeam[] },
  color: string, track: 'ref' | 'voice', hatch: CanvasPattern | null, rec: NoteDrawn[],
  span = 0, clip?: [number, number],
): void {
  // LOD по зуму. На «блоке» окно 30 с: точка диаметром 4 px = 0.4 с контура,
  // и такие точки занимают половину полотна — это и была «каша». Шов (заливка
  // штрихом) там тоже приглушается, иначе закрывает сами ноты.
  const coarse = span > 12
  for (const s of built.seams) {
    const x0 = g.X(s.t0); const x1 = g.X(s.t1)
    if (x1 < 0 || x0 > g.W) { continue }
    if (s.kind === 'hatch' && hatch) {
      ctx.globalAlpha = coarse ? 0.45 : 1
      ctx.fillStyle = hatch; ctx.fillRect(x0, 0, x1 - x0, g.H)
      ctx.globalAlpha = 1
    } else if (!coarse) {
      // Тик = микропауза (<150 мс). На «блоке» их сотни и они сбиваются в
      // гребёнку по низу — полоска без смысла. Держим тики только на слове/строке.
      ctx.strokeStyle = 'rgba(255,140,0,.45)'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, g.H - 10); ctx.lineTo((x0 + x1) / 2, g.H - 2); ctx.stroke()
    }
  }
  // Обзор всей партии: на большой ширине тонкая полоса теряется — держим её заметной.
  const body = track === 'ref' ? (coarse ? 9 : 7) : coarse ? 5 : 4
  for (const n of built.notes) {
    const x0 = g.X(n.t0); const x1 = g.X(n.t1)
    if (x1 < 0 || x0 > g.W) { continue }
    const w = Math.max(2, x1 - x0)
    const yc = g.Y(n.midi * 100)
    if (n.devHi - n.devLo >= 15) {
      ctx.fillStyle = color; ctx.globalAlpha = 0.16
      rr(ctx, x0, g.Y(n.midi * 100 + n.devHi), w,
        Math.max(2, g.Y(n.midi * 100 + n.devLo) - g.Y(n.midi * 100 + n.devHi)), 3)
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = color; ctx.globalAlpha = track === 'ref' ? 0.95 : 0.8
    rr(ctx, x0, yc - body / 2, w, body, body / 2)
    ctx.globalAlpha = 1
    if (n.flags.oct) {
      ctx.fillStyle = color
      ctx.font = '9px ui-sans-serif, system-ui, sans-serif'
      ctx.fillText('окт.', Math.min(g.W - 24, x1 - 20), yc - body / 2 - 3)
    }
  }
  if (!coarse) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.8
    for (const d of built.dots) {
      const x = g.X(d.t)
      if (x < 0 || x > g.W) { continue }
      ctx.beginPath(); ctx.arc(x, g.Y(d.midi * 100), 2, 0, 6.283); ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  // В учёт (N1/N3/N5) идёт только то, что пересекает окно: иначе обрезанная
  // запасом нота на краю считалась бы «точкой» и портила долю точек.
  const hits = (t0: number, t1: number): boolean => !clip || (t1 >= clip[0] && t0 <= clip[1])
  rec.push({
    notes: built.notes.filter((n) => hits(n.t0, n.t1)),
    dots: built.dots.filter((dd) => hits(dd.t, dd.t)),
    seams: built.seams.filter((sm) => hits(sm.t0, sm.t1)),
    track,
  })
}
=== END FILE ===
