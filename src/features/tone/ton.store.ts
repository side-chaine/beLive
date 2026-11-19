// Пич_Визуал · состояние оверлея «Тон» (TON·LAB). Открывается кнопкой в Доке.
import { create } from 'zustand'

interface TonState {
  open: boolean
  openTon: () => void
  closeTon: () => void
  toggleTon: () => void
}

export const useTonStore = create<TonState>((set) => ({
  open: false,
  openTon: () => set({ open: true }),
  closeTon: () => set({ open: false }),
  toggleTon: () => set((s) => ({ open: !s.open })),
}))
