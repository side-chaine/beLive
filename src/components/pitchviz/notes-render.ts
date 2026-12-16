// Пич_Визуал · отрисовка нот-событий. Вертикальных соединителей нет вообще (N2).
import type { NoteDot, NoteEvent, NoteSeam } from './notes'
export interface NoteGeom { W: number; H: number; X: (t: number) => number; Y: (cents: number) => number }
export interface NoteDrawn { notes: NoteEvent[]; dots: NoteDot[]; seams: NoteSeam[]; track: 'ref' | 'voice' }

/** Абсолютные прозрачности кирпичей: не умножаются на alpha вызывающего. */
export const NOTE_ALPHA = {
  voiceBody: 0.8,
  refBody: 0.95,
  devHi: 0.16,
  hatchCoarse: 0.45,
  hatchFine: 1,
  dots: 0.8,
} as const

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, r) } else { ctx.rect(x, y, w, h) }
  ctx.fill()
}

/** Учёт нот без отрисовки: measure-проход для selfTest (whole при !isEnd). */
export function measureNotes(
  built: { notes: NoteEvent[]; dots: NoteDot[]; seams: NoteSeam[] },
  track: 'ref' | 'voice', rec: NoteDrawn[], clip?: [number, number],
): void {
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
  // Локальный save/restore: alpha задаём абсолютно и не перетираем вызывающего.
  ctx.save()
  try {
    for (const s of built.seams) {
      const x0 = g.X(s.t0); const x1 = g.X(s.t1)
      if (x1 < 0 || x0 > g.W) { continue }
      if (s.kind === 'hatch' && hatch) {
        ctx.globalAlpha = coarse ? NOTE_ALPHA.hatchCoarse : NOTE_ALPHA.hatchFine
        ctx.fillStyle = hatch; ctx.fillRect(x0, 0, x1 - x0, g.H)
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
        ctx.fillStyle = color; ctx.globalAlpha = NOTE_ALPHA.devHi
        rr(ctx, x0, g.Y(n.midi * 100 + n.devHi), w,
          Math.max(2, g.Y(n.midi * 100 + n.devLo) - g.Y(n.midi * 100 + n.devHi)), 3)
      }
      ctx.fillStyle = color
      ctx.globalAlpha = track === 'ref' ? NOTE_ALPHA.refBody : NOTE_ALPHA.voiceBody
      rr(ctx, x0, yc - body / 2, w, body, body / 2)
      ctx.globalAlpha = 1
      if (n.flags.oct) {
        ctx.fillStyle = color
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif'
        ctx.fillText('окт.', Math.min(g.W - 24, x1 - 20), yc - body / 2 - 3)
      }
    }
    if (!coarse) {
      ctx.fillStyle = color; ctx.globalAlpha = NOTE_ALPHA.dots
      for (const d of built.dots) {
        const x = g.X(d.t)
        if (x < 0 || x > g.W) { continue }
        ctx.beginPath(); ctx.arc(x, g.Y(d.midi * 100), 2, 0, 6.283); ctx.fill()
      }
    }
  } finally {
    ctx.restore()
  }
  measureNotes(built, track, rec, clip)
}
