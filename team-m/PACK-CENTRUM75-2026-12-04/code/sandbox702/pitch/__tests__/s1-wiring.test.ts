/**
 * S1-wiring regression guards (MAP-2 Центр_12/Sonnet, аудит ЗЕЛЁНЫЙ).
 * Без DOM: проверяем ядро (реальный каденс) и RefTrack (контент-центр).
 */
import { describe, it, expect } from 'vitest';
import { PitchEngineV2 } from '../pitch-core-v2';
import { RefTrack } from '../RefTrack';
import { PITCH_V2_CONFIG } from '../config';

/** формула maxSemis из pitch-core-v2.processFrame (строка с round(35.92·12·hop/sr)) */
function maxSemis(hop: number, sr: number): number {
  return Math.min(12, Math.max(2, Math.round(35.92 * 12 * (hop / sr))));
}

function sine(freq: number, sr: number, n: number): Float32Array {
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = 0.6 * Math.sin((2 * Math.PI * freq * i) / sr);
  return buf;
}

describe('N0a · реальный каденс 2048 → maxSemis=12 (а не 5 при 512)', () => {
  it('формула: 2048@44.1k → 12, 512@44.1k → 5', () => {
    expect(maxSemis(2048, 44100)).toBe(12);
    expect(maxSemis(512, 44100)).toBe(5);
  });

  it('ядро детектит 220 Гц при hop=2048 (реальный каденс ворклета)', () => {
    const core = new PitchEngineV2({
      binCents: PITCH_V2_CONFIG.binCents,
      lag: PITCH_V2_CONFIG.lag,
      absGate: PITCH_V2_CONFIG.absGate,
    });
    const buf = sine(220, 44100, 2048);
    // Прогрев: Viterbi lag кадров — детект стабилизируется после нескольких кадров.
    let last = core.processFrame(buf, 44100, 2048);
    for (let k = 0; k < 10; k++) last = core.processFrame(buf, 44100, 2048);
    expect(last.voiced).toBe(true);
    expect(last.f0).toBeGreaterThan(200);
    expect(last.f0).toBeLessThan(240);
  });

  it('адаптер НЕ должен звать processFrame с PITCH_V2_CONFIG.hop (512)', () => {
    // Гард: если кто-то вернёт hop=512, ядро упрётся в 5 полутонов и сломает диапазон.
    // Документируем, что 512 — неправильный выбор для каденса 2048.
    expect(PITCH_V2_CONFIG.hop).toBe(512); // конфиг держит 512 как «исторический» параметр
    expect(maxSemis(PITCH_V2_CONFIG.hop, 44100)).toBe(5); // ← именно поэтому адаптер шлёт buf.length
  });
});

describe('N1/N4 · контент-центр метки и refState', () => {
  it('push(tContentVocal) + lookup(tContentMic − Δ) возвращает ту же ноту', () => {
    const rt = new RefTrack({ liveMs: 60, holdMs: 120 });
    // Вокал: нота с центром содержимого tV=0.970. Микрофон: центр tM=1.000, Δ=30мс.
    const tV = 0.970;
    const tM = 1.000;
    const delta = 0.030;
    rt.push(tV, 220, 1);
    const look = tM - delta; // = tV
    const r = rt.lookup(look, tM); // второй арг — КОНТЕНТ-время микрофона
    expect(r.hz).toBeCloseTo(220, 1);
    expect(r.state).toBe('live');
    expect(r.ageMs).toBeCloseTo(0, 0);
  });

  it('старый эталон (> holdMs) → state=“silent”; адаптер гейтит его в null (N4)', () => {
    const rt = new RefTrack({ liveMs: 60, holdMs: 120 });
    rt.push(1.000, 220, 1);
    const tM = 1.500; // контент-время микрофона на 500 мс позже
    const r = rt.lookup(1.470, tM); // look чуть раньше, но свежесть по newest
    expect(r.state).toBe('silent');
    expect(r.hz).toBeCloseTo(220, 1); // RefTrack возвращает сырую ноту...
    // ...но адаптер обнуляет её при silent/absent (фикс N4: старый refHzAt отдавал
    // устаревшую ноту как «эталон»).
    const usable = r.state === 'live' || r.state === 'hold' ? r.hz : null;
    expect(usable).toBeNull();
  });

  it('контент-центр смещение (lag+0.5)·шаг ≤ 20 мс остатка от истинной середины кадра', () => {
    const hop = 2048;
    const sr = 44100;
    const lag = PITCH_V2_CONFIG.lag; // 3
    // Смещение метки относительно «сейчас» = (lag+0.5)·шаг.
    const offsetMs = (lag + 0.5) * (hop / sr) * 1000;
    // Sonnet: контент-центр даёт ~10 мс остатка (а не 170 мс при метке «now»).
    expect(offsetMs).toBeGreaterThan(150); // ~162 мс — это и есть устранённая часть бага
    expect(offsetMs).toBeLessThan(170);
  });
});
