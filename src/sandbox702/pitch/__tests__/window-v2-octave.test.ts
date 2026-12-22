import { describe, expect, it } from 'vitest';
import { WINDOW_V2_CONFIG } from '../config';
import { pickWindowV2 } from '../window-v2';

const SR = 44100;
const REF = 220;

function cmndWithTwoDips(a: number, da: number, b: number, db: number, len = 800): Float32Array {
  const c = new Float32Array(len);
  c.fill(1);
  c[a] = da;
  c[b] = db;
  return c;
}

describe('Р4 · октавная политика окна v2', () => {
  it('T-О1: подлинный +1200¢ — полулаг СТРОГО глубже ⇒ octUp=true', () => {
    // эталон τ=200 (220Гц, depth 0.08), истинный певец τ=100 (440Гц, depth 0.05).
    const r = pickWindowV2(cmndWithTwoDips(200, 0.08, 100, 0.05), REF, SR);
    expect(r.source).toBe('ref');
    expect(r.octUp).toBe(true);
    expect(r.f0).toBeGreaterThan(430);
    expect(r.f0).toBeLessThan(450);
  });

  it('T-О2: ЛОЖНЫЙ скачок — полулаг ХУЖЕ полного (2-я гармоника) ⇒ octUp=false', () => {
    // эталон τ=200 (0.08), «полулаг» τ=100 провал 0.15 — мельче основного.
    const r = pickWindowV2(cmndWithTwoDips(200, 0.08, 100, 0.15), REF, SR);
    expect(r.octUp).toBe(false);
    expect(r.source).toBe('ref');
    expect(r.f0).toBeGreaterThan(215); // остаёмся на эталоне, не на октаве
    expect(r.f0).toBeLessThan(225);
  });

  it('T-О3: пограничный — полулаг лишь чуть лучше (0.05 vs 0.04) ⇒ не крутим', () => {
    // разница 0.01 < octMargin(0.02) ⇒ ложный скачок не срабатывает.
    const r = pickWindowV2(cmndWithTwoDips(200, 0.05, 100, 0.04), REF, SR);
    expect(r.octUp).toBe(false);
  });

  it('T-О4: старый баг — half ≤ 0.30 безусловно крутил; теперь НЕТ', () => {
    // полулаг 0.30 (ровно пол = floor), но НЕ глубже полного (0.08).
    const r = pickWindowV2(cmndWithTwoDips(200, 0.08, 100, 0.30), REF, SR);
    expect(r.octUp).toBe(false);
  });

  it('T-О5: глубокий полулаг, но ВНЕ halfLagFloor (шум) ⇒ не крутим', () => {
    // полулаг 0.45 глубже 0.50, но > halfLagFloor(0.30) ⇒ не доверяем.
    const r = pickWindowV2(cmndWithTwoDips(200, 0.50, 100, 0.45), REF, SR);
    expect(r.octUp).toBe(false);
  });

  it('octMargin живёт в конфиге', () => {
    expect(WINDOW_V2_CONFIG.octMargin).toBeGreaterThan(0);
  });
});
