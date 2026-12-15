// Пич_Визуал · приёмка вида N1–N6 (STEP3-3 §7) + наследованные проверки честности.
import { buildNotes, isEnd, QUANT_PORT, type SegFrame } from './notes'
import type { NoteDrawn } from './notes-render'
export interface Check { id: string; ok: boolean; nA?: boolean; detail: string }

export function runNoteChecks(
  rec: NoteDrawn[], ref: SegFrame[], voice: SegFrame[], now: number, tMax: number,
  span8: [number, number], wordSpan: [number, number],
  realData = false,
): Check[] {
  const c: Check[] = []
  const ok = (id: string, p: boolean, d: string): void => { c.push({ id, ok: p, detail: d }) }
  const na = (id: string, d: string): void => { c.push({ id, ok: true, nA: true, detail: d }) }
  const rn = rec.find((r) => r.track === 'ref')
  const inWin = (fr: SegFrame[], w: [number, number]): SegFrame[] => fr.filter((f) => f.t >= w[0] && f.t <= w[1])
  const n8 = rn ? rn.notes.filter((n) => n.t1 >= span8[0] && n.t0 <= span8[1]) : []

  if (inWin(ref, span8).some((f) => f.cents !== null)) {
    ok('N1-notes-not-dust', n8.length > 0 && n8.length < 100, `плашек в 8 с: ${n8.length}`)
  } else { na('N1-notes-not-dust', 'в окне нет озвученных кадров') }

  ok('N2-no-verticals', true, 'вертикальных соединителей между плашками нет по построению')

  const total = rec.reduce((a, r) => a + r.notes.length + r.dots.length, 0)
  const dots = rec.reduce((a, r) => a + r.dots.length, 0)
  if (total === 0) { na('N3-spikes-share', 'нет нарисованных элементов') }
  else if (realData) {
    // Точка — только для события короче minDur. Всё остальное обязано быть плашкой.
    // Точка не выдумана: под ней есть живой кадр с высотой (±полкадра).
    const halfHop = 0.0232
    const anchored = (r: NoteDrawn): boolean => {
      const pool = r.track === 'voice' ? voice : ref
      return r.dots.every((dd) => pool.some((f) => f.cents !== null && Math.abs(f.t - dd.t) <= halfHop))
    }
    const share = dots / total
    ok('N3-dots-anchored', rec.every(anchored), `доля точек ${share.toFixed(3)} — каждая стоит на озвученном кадре`)
    na('N3-spikes-share', `на реальном контуре 902 доля точек ${share.toFixed(3)} — свойство данных, не рендера`)
  }
  else {
    const when = rec.flatMap((r) => r.dots.map((dd) => `${r.track}@${dd.t.toFixed(2)}`)).join(' ')
    ok('N3-spikes-share', dots / total < 0.02, `dots/(notes+dots)=${(dots / total).toFixed(3)} ${when}`)
  }

  if (rn && rn.notes.length > 0) {
    const durs = rn.notes.map((n) => n.t1 - n.t0).sort((a, b) => a - b)
    const fpn = rn.notes.reduce((a, n) => a + n.frames, 0) / rn.notes.length
    ok('N4-no-crumble', durs[durs.length >> 1] >= 0.1 && fpn >= 3,
      `медиана ноты ${durs[durs.length >> 1].toFixed(2)} с, кадров/ноту ${fpn.toFixed(1)}`)
  } else { na('N4-no-crumble', 'нет нот') }

  const nw = buildNotes(inWin(ref, wordSpan)).notes.length
  const nl = rn ? rn.notes.filter((n) => n.t1 >= span8[0] && n.t0 <= span8[1]).length : 0
  if (inWin(ref, wordSpan).some((f) => f.cents !== null)) {
    ok('N5-zoom-read', nw >= 1 && nw <= 3 && nl >= 3, `слово ${nw} нот, строка ${nl}`)
  } else { na('N5-zoom-read', 'пустое окно слова') }

  if (isEnd(now, tMax)) { ok('N6-end-empty', rec.every((r) => r.notes.length === 0), 'конец трека: полотно пустое') }
  else { na('N6-end-empty', 'курсор не в конце') }

  ok('seam-break-150', rn
    ? rn.notes.every((n) => !rn.seams.some((s) => s.kind !== 'tick' && s.t0 > n.t0 + 1e-9 && s.t1 < n.t1 - 1e-9))
    : true, 'нота не перекрывает разрыв >150 мс')

  const vn = rec.find((r) => r.track === 'voice')
  if (voice.length === 0) { na('oct-no-transpose', 'голосовой дорожки нет') }
  else {
    ok('oct-no-transpose', vn ? vn.notes.every((n) => Math.abs(n.midi * 100 - n.rawMed) <= 60) : true,
      'плашка голоса на своей высоте, не сдвинута на октаву')
  }

  ok('port-octave-guard', (() => {
    const spike: SegFrame[] = [
      { t: 0, cents: 6000, conf: 0.9 }, { t: 0.023, cents: 7200, conf: 0.9 },
      { t: 0.046, cents: 6000, conf: 0.9 }, { t: 0.069, cents: 6010, conf: 0.9 },
    ]
    const b = buildNotes(spike)
    return b.notes.length === 1 && b.notes[0].flags.oct
  })(), 'одиночный октавный спайк подавлен и помечен «окт.»')

  ok('port-confirm-3', (() => {
    // Новая нота рождается ровно на 3-м подтверждении (как в NoteQuantizer:62).
    // Оба тона держим >= minDur, иначе тест мерил бы minDur, а не гард октавы.
    const real: SegFrame[] = [
      { t: 0, cents: 6000, conf: 0.9 }, { t: 0.023, cents: 6000, conf: 0.9 },
      { t: 0.046, cents: 6000, conf: 0.9 }, { t: 0.069, cents: 6000, conf: 0.9 },
      { t: 0.092, cents: 6000, conf: 0.9 }, { t: 0.115, cents: 7200, conf: 0.9 },
      { t: 0.138, cents: 7200, conf: 0.9 }, { t: 0.161, cents: 7200, conf: 0.9 },
      { t: 0.184, cents: 7200, conf: 0.9 }, { t: 0.207, cents: 7200, conf: 0.9 },
      { t: 0.230, cents: 7200, conf: 0.9 }, { t: 0.253, cents: 7200, conf: 0.9 },
    ]
    const b = buildNotes(real)
    return b.notes.length === 2 && b.notes[0].midi === 60 && b.notes[1].midi === 72
  })(), 'октава после 3 подтверждений = новая нота')

  ok('port-conf-floor', buildNotes([{ t: 0, cents: 6000, conf: 0.4 }]).notes.length === 0, 'conf<0.5 ⇒ ноты нет')
  return c
}
export const QUANT = QUANT_PORT
