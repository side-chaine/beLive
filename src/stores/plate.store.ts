import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PlatePosition = 'left' | 'right';

/**
 * Единственная точка нормализации позиции плашки.
 * Центр выключен как продуктовое решение: неизвестное или устаревшее
 * значение трактуется как 'left', чтобы сцена не открывалась в сломанной
 * центральной раскладке.
 */
export function normalizePlatePosition(value: unknown): PlatePosition {
  return value === 'right' ? 'right' : 'left';
}

interface PlateState {
  width: number;             // 50-100, default 80
  position: PlatePosition;   // left | right, default left
  coverBg: boolean;          // default true
  glowIntensity: number;     // 0-100, default 40
  vignetteIntensity: number; // 0-100, default 30
  transitionPreset: string;
  useAutoBg: boolean;
  setUseAutoBg: (v: boolean) => void;

  setWidth: (w: number) => void;
  setPosition: (p: PlatePosition) => void;
  setCoverBg: (v: boolean) => void;
  setGlowIntensity: (v: number) => void;
  setVignetteIntensity: (v: number) => void;
  setTransitionPreset: (preset: string) => void;
}

export const usePlateStore = create<PlateState>()(
  persist(
    (set) => ({
      width: 80,
      position: 'left',
      coverBg: true,
      useAutoBg: true,
      glowIntensity: 40,
      vignetteIntensity: 30,
      transitionPreset: 'smooth',

      setWidth: (width) => set({ width: Math.max(50, Math.min(100, width)) }),
      setPosition: (position) => set({ position: normalizePlatePosition(position) }),
      setCoverBg: (coverBg) => set({ coverBg }),
      setUseAutoBg: (useAutoBg) => set({ useAutoBg }),
      setGlowIntensity: (glowIntensity) => set({ glowIntensity: Math.max(0, Math.min(100, glowIntensity)) }),
      setVignetteIntensity: (vignetteIntensity) => set({ vignetteIntensity: Math.max(0, Math.min(100, vignetteIntensity)) }),
      setTransitionPreset: (transitionPreset) => set({ transitionPreset }),
    }),
    {
      name: 'belive-plate-settings',
      version: 1,
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Record<string, unknown>;
        return {
          ...s,
          position: normalizePlatePosition(s.position),
        } as unknown as PlateState;
      },
    }
  )
);
