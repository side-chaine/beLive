// Пич_Визуал · нота-событие вместо кадра (STEP3-3). Порт семантики NoteQuantizer
// (src/audio/pitch/note-quantizer.ts, используется PitchTab.tsx:90/:115/:192/:208):
// скачок 10–14 полутонов = новая нота только после 3 подтверждений; иначе артефакт
// подавляется (флажок «окт.», не линия); conf < 0.5 = ноты нет. Константы — порт, не тюнинг.
export interface SegFrame {
  t: number; cents: number | null; conf: number
  source?: string; unconfirmed?: boolean; residue?: boolean
  /** пробрасываются только если поле есть в кадре (публикация их обычно срезает) */
  generation?: number
  sourceInstance?: number
}
export interface NoteEvent {
  midi: number; t0: number; t1: number; frames: number
  devMed: number; devLo: number; devHi: number; rawMed: number
  flags: { oct: boolean; unc: boolean }
}
export interface NoteDot { t: number; midi: number }
export interface NoteSeam { t0: number; t1: number; kind: 'hatch' | 'tick' }
export interface QuantOpts {
  confFloor: number; octaveMin: number; octaveMax: number; confirm: number
  gap: number; minDur: number; hatchMin: number
}
export const QUANT_PORT: QuantOpts = {
  confFloor: 0.5, octaveMin: 10, octaveMax: 14, confirm: 3,
  gap: 0.150, minDur: 0.060, hatchMin: 0.300,
}
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const noteName = (midi: number): string =>
  `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
const median = (a: number[]): number => {
  if (a.length === 0) { return 0 }
  const v = [...a].sort((x, y) => x - y)
  return v[v.length >> 1]
}

export function buildNotes(
  frames: SegFrame[], o: QuantOpts = QUANT_PORT,
): { notes: NoteEvent[]; dots: NoteDot[]; seams: NoteSeam[] } {
  const notes: NoteEvent[] = []
  const dots: NoteDot[] = []
  const seams: NoteSeam[] = []
  interface Open { midi: number; t0: number; t1: number; devs: number[]; raws: number[]; oct: boolean; unc: boolean }
  let cur: Open | null = null
  let pend: { midi: number; count: number; t0: number } | null = null

  const close = (): void => {
    if (!cur) { return }
    const lo = Math.max(-50, Math.min(...cur.devs))
    const hi = Math.min(50, Math.max(...cur.devs))
    notes.push({
      midi: cur.midi, t0: cur.t0, t1: cur.t1, frames: cur.devs.length,
      devMed: median(cur.devs), devLo: lo, devHi: hi, rawMed: median(cur.raws),
      flags: { oct: cur.oct, unc: cur.unc },
    })
    cur = null
  }

  for (const f of frames) {
    const cents = f.cents
    const ok = cents !== null && f.conf >= o.confFloor && f.source !== 'none' && f.residue !== true
    if (!ok || cents === null) { continue }
    const m = Math.round(cents / 100)
    const dev = cents - m * 100

    if (cur && f.t - cur.t1 > o.gap) {
      seams.push({ t0: cur.t1, t1: f.t, kind: f.t - cur.t1 >= o.hatchMin ? 'hatch' : 'tick' })
      close(); pend = null
    }
    if (!cur) {
      cur = { midi: m, t0: f.t, t1: f.t, devs: [dev], raws: [cents], oct: false, unc: f.unconfirmed === true }
      pend = null
      continue
    }
    if (m === cur.midi) {
      if (f.t - cur.t1 > 0.04) { seams.push({ t0: cur.t1, t1: f.t, kind: 'tick' }) }
      cur.t1 = f.t; cur.devs.push(dev); cur.raws.push(cents)
      cur.unc = cur.unc || f.unconfirmed === true
      pend = null
      continue
    }
    const d = Math.abs(m - cur.midi)
    if (d >= o.octaveMin && d <= o.octaveMax) {
      if (pend && pend.midi === m) { pend.count += 1 } else { pend = { midi: m, count: 1, t0: f.t } }
      if (pend.count >= o.confirm) {
        const t0: number = pend.t0
        close(); pend = null
        cur = { midi: m, t0, t1: f.t, devs: [dev], raws: [cents], oct: false, unc: f.unconfirmed === true }
      } else { cur.oct = true }
      continue
    }
    close(); pend = null
    cur = { midi: m, t0: f.t, t1: f.t, devs: [dev], raws: [cents], oct: false, unc: f.unconfirmed === true }
  }
  close()

  // минимальная длительность: склейка с соседней той же ноты, иначе точка
  const out: NoteEvent[] = []
  for (const n of notes) {
    const prev = out[out.length - 1]
    if (n.t1 - n.t0 < o.minDur) {
      if (prev && prev.midi === n.midi && n.t0 - prev.t1 <= o.gap) {
        prev.t1 = n.t1; prev.frames += n.frames
        continue
      }
      dots.push({ t: (n.t0 + n.t1) / 2, midi: n.midi })
      continue
    }
    out.push(n)
  }
  return { notes: out, dots, seams }
}

/** Якорь окна: есть контур вперёд — курсор на 40 %; только прошлое — на 85 %. */
/**
 * Окно вокруг курсора. Позиция курсора внутри окна — не вкус, а смысл:
 *   есть контур вперёд (предрасчёт) → 0.40 (видно и прошлое, и будущее);
 *   живого будущего нет           → 0.18, курсор СЛЕВА: человеку нужно видеть,
 *   что будет дальше, а не что уже спето (заказ Босса 19.11).
 */
export function anchorWindow(now: number, tMax: number, span: number, at?: number): [number, number] {
  const forward = tMax > now + 0.5
  const pos = at ?? (forward ? 0.4 : 0.18)
  const w0 = now - span * pos
  return [w0, w0 + span]
}
export const isEnd = (now: number, tMax: number): boolean => tMax > 0 && now > tMax + 0.3
