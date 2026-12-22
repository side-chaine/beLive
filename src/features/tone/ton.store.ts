// Пич_Визуал · состояние оверлея «Тон» (TON·LAB). Открывается кнопкой в Доке.
// Здесь же — эталон партии, который TON·LAB присылает в родителя (beLive.noteEvents@1):
// на нём Пич сверяет «что сыграно» с «что услышал движок».
import { create } from 'zustand'

export interface TonNote { midi: number; t0: number; t1: number; vel?: number }
export interface TonRef {
  schema: 'beLive.noteEvents@1'
  take: string
  bpm: number
  synthetic: boolean
  notes: TonNote[]
}

interface TonState {
  open: boolean
  ref: TonRef | null
  openTon: () => void
  closeTon: () => void
  toggleTon: () => void
  setRef: (ref: TonRef | null) => void
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Валидатор границы: чужой payload не пускаем в полотно. */
export function parseTonRef(raw: unknown): TonRef | null {
  if (typeof raw !== 'object' || raw === null) { return null }
  const r = raw as Record<string, unknown>
  if (r.schema !== 'beLive.noteEvents@1') { return null }
  const list = Array.isArray(r.notes) ? r.notes : []
  const notes: TonNote[] = []
  for (const n of list) {
    if (typeof n !== 'object' || n === null) { continue }
    const e = n as Record<string, unknown>
    if (!num(e.midi) || !num(e.t0) || !num(e.t1) || e.t1 <= e.t0) { continue }
    notes.push({ midi: e.midi, t0: e.t0, t1: e.t1, vel: num(e.vel) ? e.vel : undefined })
  }
  if (notes.length === 0) { return null }
  return {
    schema: 'beLive.noteEvents@1',
    take: typeof r.take === 'string' ? r.take : 'партия',
    bpm: num(r.bpm) ? r.bpm : 0,
    synthetic: r.synthetic === true,
    notes,
  }
}

export const useTonStore = create<TonState>((set) => ({
  open: false,
  ref: null,
  openTon: () => set({ open: true }),
  closeTon: () => set({ open: false }),
  toggleTon: () => set((s) => ({ open: !s.open })),
  setRef: (ref) => set({ ref }),
}))
