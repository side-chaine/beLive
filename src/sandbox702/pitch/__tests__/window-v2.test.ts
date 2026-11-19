import { describe, expect, it } from 'vitest';
import { PITCH_V2_CONFIG, WINDOW_V2_CONFIG } from '../config';
import { createPitchV2Context, pushRef, refHzAt } from '../context';
import { isScoreable } from '../types';
import { pickWindowV2 } from '../window-v2';

const SR = 44100;
const REF = 220;

/** Плоский CMND с одним дипом. neighbors остаются 1.0 ⇒ локальный минимум. */
function cmndWithDip(dipTau: number, depth: number, len = 800): Float32Array {
  const c = new Float32Array(len);
  c.fill(1);
  c[dipTau] = depth;
  return c;
}

function cmndWithTwoDips(a: number, da: number, b: number, db: number, len = 800): Float32Array {
  const c = new Float32Array(len);
  c.fill(1);
  c[a] = da;
  c[b] = db;
  return c;
}

describe('окно v2 · HANDOFF-702 §3.2', () => {
  it('T-1: эталон = истина, чистый дип ⇒ source=ref, f0 ≈ 220 Гц, без октавы', () => {
    const tau = Math.round(SR / REF); // 200
    const c = cmndWithDip(tau, 0.08);
    const r = pickWindowV2(c, REF, SR);
    expect(r.source).toBe('ref');
    expect(r.unconfirmed).toBe(false);
    expect(r.octUp).toBe(false);
    expect(r.winDepth).toBeCloseTo(0.08, 3);
    expect(r.f0).toBeGreaterThan(215);
    expect(r.f0).toBeLessThan(225);
    expect(isScoreable({ source: r.source, unconfirmed: r.unconfirmed })).toBe(true);
  });

  it('T-2: певец на октаву ВЫШЕ эталона ⇒ полулаг ловит +1200¢, octUp=true', () => {
    // Дип эталона на τ=200 (220 Гц), истинный певец на τ=100 (440 Гц).
    const c = cmndWithTwoDips(200, 0.08, 100, 0.05);
    const r = pickWindowV2(c, REF, SR);
    expect(r.source).toBe('ref');
    expect(r.octUp).toBe(true);
    expect(r.f0).toBeGreaterThan(430);
    expect(r.f0).toBeLessThan(450);
    expect(r.halfF0).toBeGreaterThan(430);
  });

  it('T-3: нет эталона (free-sing) ⇒ blind, в скоринг не идёт', () => {
    const c = cmndWithDip(200, 0.08);
    const r = pickWindowV2(c, null, SR);
    expect(r.source).toBe('blind');
    expect(r.unconfirmed).toBe(true);
    expect(isScoreable({ source: r.source, unconfirmed: r.unconfirmed })).toBe(false);
  });

  it('T-4: певец молчит, играет бас ⇒ depth > θ_win, source=none, не ref', () => {
    // База 2.0, «дип» 1.5 — глубокий, но всё ещё минимум. Иначе 1.5 на
    // плоском 1.0 не дип вовсе и pick уходит на границу ⇒ blind.
    const c = new Float32Array(800);
    c.fill(2);
    c[200] = 1.5;
    const r = pickWindowV2(c, REF, SR);
    expect(r.source).toBe('none');
    expect(r.f0).toBe(0);
    expect(r.unconfirmed).toBe(true);
    expect(r.source).not.toBe('ref');
    expect(isScoreable({ source: r.source, unconfirmed: r.unconfirmed })).toBe(false);
  });

  it('T-5: дип прижат к границе окна ⇒ source=blind (истина вне окна)', () => {
    const quarter = PITCH_V2_CONFIG.windowQuarterTone;
    const lo = Math.max(2, Math.floor(SR / (REF * quarter)));
    const c = cmndWithDip(lo + 1, 0.08);
    const r = pickWindowV2(c, REF, SR);
    expect(r.edge).toBe(true);
    expect(r.source).toBe('blind');
    expect(isScoreable({ source: r.source, unconfirmed: r.unconfirmed })).toBe(false);
  });

  it('θ_win живёт в конфиге: при θ=0.05 тот же дип 0.08 уходит в none', () => {
    const c = cmndWithDip(200, 0.08);
    const r = pickWindowV2(c, REF, SR, { ...WINDOW_V2_CONFIG, thetaWin: 0.05 });
    expect(r.source).toBe('none');
    // θ калибруется замером (902, 16.11: 1.3 пропускал 68% шума → канон 0.8).
    // Тест проверяет, что число живёт в конфиге и совпадает с WINDOW_V2_CONFIG,
    // а не хардкодит конкретное значение.
    expect(PITCH_V2_CONFIG.thetaWin).toBeLessThanOrEqual(1.0);
    expect(WINDOW_V2_CONFIG.thetaWin).toBe(PITCH_V2_CONFIG.thetaWin);
  });

  it('T-9 property: только ref и только подтверждённые кадры идут в оценку', () => {
    expect(isScoreable({ source: 'ref', unconfirmed: false })).toBe(true);
    expect(isScoreable({ source: 'ref', unconfirmed: true })).toBe(false);
    expect(isScoreable({ source: 'blind', unconfirmed: false })).toBe(false);
    expect(isScoreable({ source: 'none', unconfirmed: false })).toBe(false);
  });
});

describe('t_ref = playhead − Δ (§3.1)', () => {
  it('эталон берётся из истории, а не «прямо сейчас»', () => {
    const ctx = createPitchV2Context();
    pushRef(ctx, 220, 0);
    pushRef(ctx, 440, 1);
    expect(refHzAt(ctx, 0.5)).toBe(220);
    expect(refHzAt(ctx, 1.2)).toBe(440);
  });

  it('Δ сдвигает запрос: t_ref = now − delta', () => {
    const ctx = createPitchV2Context();
    ctx.deltaSec = 0.3;
    pushRef(ctx, 220, 0);
    pushRef(ctx, 440, 0.6);
    // now = 0.6, t_ref = 0.3 ⇒ всё ещё 220, а не 440.
    expect(refHzAt(ctx, 0.6 - ctx.deltaSec)).toBe(220);
  });

  it('устаревший эталон ⇒ null ⇒ окно уходит в blind', () => {
    const ctx = createPitchV2Context();
    pushRef(ctx, 220, 0);
    const c = cmndWithDip(200, 0.08);
    expect(refHzAt(ctx, 5)).toBeNull();
    expect(pickWindowV2(c, refHzAt(ctx, 5), SR).source).toBe('blind');
  });
});
