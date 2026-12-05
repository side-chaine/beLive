import { describe, expect, it } from 'vitest';
import {
  applyOctaveEvidence, goertzel, hannCopy, octaveEvidenceAt, peakProminence, PI_DEFAULT,
  type EvidenceRow,
} from '../octave-evidence';

const SR = 44100;
const N = 2048;

/** Детерминированный «пол»: без Math.random, чтобы тест не мигал. */
function noise(n: number, amp: number, seed = 12345): Float32Array {
  const out = new Float32Array(n);
  let st = seed >>> 0;
  for (let i = 0; i < n; i++) {
    st = (st * 1664525 + 1013904223) >>> 0;
    out[i] = ((st / 4294967296) * 2 - 1) * amp;
  }
  return out;
}

function tone(hz: number, amp: number, n = N): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {out[i] = amp * Math.sin((2 * Math.PI * hz * i) / SR);}
  return out;
}

function mix(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts[0].length);
  for (const p of parts) {for (let i = 0; i < out.length; i++) {out[i] += p[i];}}
  return out;
}

describe('peakProminence · конвенция и разделимость', () => {
  it('на тоне частоты пик выделяется над полом', () => {
    const fr = tone(196, 0.5);
    const p = peakProminence(hannCopy(fr), SR, 196);
    expect(p).toBeGreaterThan(PI_DEFAULT);
  });

  it('между гармониками пика нет: prominence низкая', () => {
    // 196 Гц + 392 Гц; проба на 294 Гц — там гармоники нет
    const fr = mix(tone(196, 0.6), tone(392, 0.85));
    const p = peakProminence(hannCopy(fr), SR, 294);
    expect(p).toBeLessThan(2);
  });

  it('окно Ханна занижает утечку соседней гармоники лучше прямоугольного', () => {
    const fr = mix(tone(370, 0.1), tone(740, 2.5));
    const rect = peakProminence(fr, SR, 370);
    const hann = peakProminence(hannCopy(fr), SR, 370);
    expect(hann).toBeGreaterThan(rect);
  });

  it('goertzel повторяет guard крест-накрест: вне полосы — ноль', () => {
    const fr = tone(100, 0.5);
    expect(goertzel(fr, SR, 10)).toBe(0);
    expect(goertzel(fr, SR, SR / 2)).toBe(0);
  });
});

describe('octaveEvidenceAt · слой D', () => {
  // Реалистичный «призрак»: реальная волна на 440, шумовой пол на 220 → пика на 220 нет.
  const frame = mix(tone(440, 0.35), noise(N, 0.02));
  const rows: EvidenceRow[] = Array.from({ length: 17 }, (_, i) => ({
    timeSec: i * 0.0232,
    midi: i === 8 ? 57 : 69, // кадр 8 «уехал» на октаву вниз
    midiF: i === 8 ? 57 : 69,
  }));

  it('верный кадр не трогается: пик на месте', () => {
    const r = octaveEvidenceAt(frame, rows, 4, SR);
    expect(r.verdict).toBe('keep');
    expect(r.midi).toBe(69);
    expect(r.reason).toBe('fundamental-present');
  });

  it('ложный кадр поднимается на октаву при поддержке сверху', () => {
    const r = octaveEvidenceAt(frame, rows, 8, SR);
    expect(r.verdict).toBe('lift');
    expect(r.midi).toBe(69);
    expect(r.steps).toBe(1);
  });

  it('без поддержки сверху — воздержание, высота не меняется', () => {
    const lonely = rows.map(r => ({ ...r, midi: 57, midiF: 57 }));
    const r = octaveEvidenceAt(frame, lonely, 8, SR);
    expect(r.verdict).toBe('abstain');
    expect(r.midi).toBe(57);
    expect(r.reason).toBe('no-octave-support');
  });

  it('ниже трёх бинов воздержание, а не подъём на мусоре', () => {
    const low: EvidenceRow[] = [{ timeSec: 0, midi: 24, midiF: 24 }, { timeSec: 0.023, midi: 36, midiF: 36 }];
    const r = octaveEvidenceAt(frame, low, 0, SR);
    expect(r.verdict).toBe('abstain');
    expect(r.reason).toBe('probes-out-of-band');
  });

  it('пустой кадр — keep без изобретения высоты', () => {
    const r = octaveEvidenceAt(frame, [{ timeSec: 0, midi: null }], 0, SR);
    expect(r.verdict).toBe('keep');
    expect(r.reason).toBe('no-candidate');
  });
});

describe('applyOctaveEvidence · батч', () => {
  const frameSize = N;
  const hop = 1024;
  // 17 кадров: кадры 6..9 «уехали» вниз, остальные верные
  const rows: EvidenceRow[] = Array.from({ length: 17 }, (_, i) => ({
    timeSec: (i * hop + frameSize / 2) / SR,
    midi: i >= 6 && i <= 9 ? 57 : 69,
    midiF: i >= 6 && i <= 9 ? 57 : 69,
  }));
  const pcm = new Float32Array(17 * hop + frameSize);
  const wave = mix(tone(440, 0.35, pcm.length), noise(pcm.length, 0.02));
  pcm.set(wave);

  it('вход не мутируется', () => {
    const before = JSON.stringify(rows);
    applyOctaveEvidence(rows, pcm, SR, frameSize);
    expect(JSON.stringify(rows)).toBe(before);
  });

  it('поднимает серию ложных кадров, верные оставляет', () => {
    const { rows: out, lifted } = applyOctaveEvidence(rows, pcm, SR, frameSize);
    expect(lifted).toBe(4);
    expect(out.every(r => r.midi === 69)).toBe(true);
    expect(out.filter(r => r.octLifted === true).length).toBe(4);
  });

  it('midiF сдвигается вместе с midi, а не отдельно', () => {
    const { rows: out } = applyOctaveEvidence(rows, pcm, SR, frameSize);
    expect(out[6].midiF).toBeCloseTo(69, 5);
  });
});
