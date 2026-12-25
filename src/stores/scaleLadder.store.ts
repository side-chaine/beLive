// Локальный прототип «контур по ступеням тональности»: общее состояние
// компактного Пичлайна и Fullscreen (тумблер и пороги не расходятся).
import { create } from 'zustand'
import { DEFAULT_SCALE_LADDER, type ScaleLadderOptions } from '../components/pitchviz/scale-ladder-layer'

interface ScaleLadderStore {
  enabled: boolean
  opts: ScaleLadderOptions
  setEnabled: (v: boolean) => void
  toggle: () => void
  setOpts: (patch: Partial<ScaleLadderOptions>) => void
}

export const useScaleLadderStore = create<ScaleLadderStore>((set) => ({
  enabled: true,
  opts: DEFAULT_SCALE_LADDER,
  setEnabled: (v: boolean): void => { set({ enabled: v }) },
  toggle: (): void => { set((s) => ({ enabled: !s.enabled })) },
  setOpts: (patch: Partial<ScaleLadderOptions>): void => {
    set((s) => ({ opts: { ...s.opts, ...patch } }))
  },
}))
