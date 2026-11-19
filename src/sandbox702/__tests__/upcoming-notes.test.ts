import { describe, expect, it } from 'vitest';
import {
  analyzePcm, analyzePcmChunked, analyzeAudioRange, framesToNotes, midiToName, detectFrameMidi, markOctaveAmbiguity,
} from '../upcoming-notes';

describe('upcoming-notes · Ф1.3', () => {
  it('сливает кадры одной ноты в сегмент', () => {
    const notes = framesToNotes([
      { timeSec: 0, midi: 61, depth: 0.1 },
      { timeSec: 0.1, midi: 61, depth: 0.1 },
      { timeSec: 0.2, midi: 63, depth: 0.1 },
    ], 0);
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({ note: 'C#4', startSec: 0 });
  });

  it('тишина разрывает сегмент', () => {
    const notes = framesToNotes([
      { timeSec: 0, midi: 61, depth: 0.1 },
      { timeSec: 0.15, midi: null, depth: 1 },
      { timeSec: 0.25, midi: 61, depth: 0.1 },
      { timeSec: 0.35, midi: 61, depth: 0.1 },
    ], 0);
    expect(notes).toHaveLength(2);
  });

  it('midiToName: 60=C4, 61=C#4', () => {
    expect(midiToName(60)).toBe('C4');
    expect(midiToName(61)).toBe('C#4');
  });

  it('тихий кадр не даёт ноты', () => {
    const silent = new Float32Array(2048);
    expect(detectFrameMidi(silent, 48000).midi).toBeNull();
  });
});

describe('upcoming-notes · кусочный разбор (правка 902: не блокировать UI)', () => {
  function tone(freq: number, sr: number, sec: number): Float32Array {
    const n = Math.floor(sr * sec);
    const b = new Float32Array(n);
    for (let i = 0; i < n; i++) {b[i] = 0.35 * Math.sin((2 * Math.PI * freq * i) / sr);}
    return b;
  }

  it('кусочный разбор даёт тот же результат, что синхронный', async () => {
    const sr = 44100;
    const pcm = tone(220, sr, 3);
    const sync = analyzePcm(pcm, sr);
    const chunked = await analyzePcmChunked(pcm, sr, { chunkSec: 0.5 });
    expect(chunked).toEqual(sync);
    expect(chunked.length).toBeGreaterThan(0);
    expect(chunked[0].note).toBe('A3');
  });

  it('прогресс доходит до 100 и растёт', async () => {
    const pcm = tone(220, 44100, 2);
    const seen: number[] = [];
    await analyzePcmChunked(pcm, 44100, { chunkSec: 0.5 }, p => seen.push(p));
    expect(seen.at(-1)).toBe(100);
    expect(seen.length).toBeGreaterThan(1);
    for (let i = 1; i < seen.length; i++) {expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);}
  });

  it('отмена по AbortSignal прекращает работу', async () => {
    const pcm = tone(220, 44100, 4);
    const ac = new AbortController();
    ac.abort();
    await expect(analyzePcmChunked(pcm, 44100, { chunkSec: 0.5 }, undefined, ac.signal))
      .rejects.toThrow(/aborted/i);
  });
});

describe('legacySegmentation · флаг работает на всех публичных путях', () => {
  /** Контур из коротких нот с вибрато: на нём два пути сегментации реально расходятся. */
  function contour(seed: number, dur = 1.6, sr = 44100): Float32Array {
    let st = seed >>> 0;
    const r = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
    const notes: { a: number; b: number; midi: number }[] = [];
    let t = 0.1;
    while (t < dur - 0.2) {
      const len = 0.08 + r() * 0.18;
      notes.push({ a: t, b: t + len, midi: 60 + Math.round(r() * 3) });
      t += len + 0.02;
    }
    const pcm = new Float32Array(Math.floor(dur * sr));
    for (const n of notes) {
      const hz = 440 * 2 ** ((n.midi - 69) / 12);
      let ph = 0;
      const a = Math.floor(n.a * sr), b = Math.floor(n.b * sr);
      for (let i = a; i < b; i++) {
        const tt = (i - a) / sr;
        const vib = 1 + (35 / 1200) * Math.sin(2 * Math.PI * 5.5 * tt);
        ph += (2 * Math.PI * hz * vib) / sr;
        pcm[i] += 0.3 * Math.sin(ph) * Math.min(1, tt / 0.02, (b - i) / (sr * 0.03));
      }
    }
    return pcm;
  }
  const bounds = (a: { startSec: number; endSec: number }[]) =>
    a.map(n => `${n.startSec.toFixed(2)}-${n.endSec.toFixed(2)}`).join('|');

  it('кусочный путь: legacy совпадает с синхронным и отличается от гистерезиса', async () => {
    // ⚠️ 17.11: до фикса analyzePcmChunked/analyzeAudioRange молча игнорировали флаг
    // (читал только синхронный analyzePcm) ⇒ A/B на файлах давал одинаковые числа.
    const pcm = contour(2);
    const syncLegacy = bounds(analyzePcm(pcm, 44100, { legacySegmentation: true }));
    const chunkLegacy = bounds(await analyzePcmChunked(pcm, 44100, { chunkSec: 0.25, legacySegmentation: true }));
    const chunkHyst = bounds(await analyzePcmChunked(pcm, 44100, { chunkSec: 0.25 }));
    expect(chunkLegacy).toBe(syncLegacy);
    expect(chunkLegacy).not.toBe(chunkHyst);
  });

  it('оконный путь: legacy совпадает с синхронным на том же диапазоне', async () => {
    const pcm = contour(5);
    const syncLegacy = bounds(analyzePcm(pcm, 44100, { legacySegmentation: true }));
    const rangeLegacy = bounds(await analyzeAudioRange(pcm, 44100, 0, 1.6, { legacySegmentation: true }, 0.05));
    expect(rangeLegacy).toBe(syncLegacy);
  });
});

describe('markOctaveAmbiguity · спорную ноту помечаем, а не удаляем (правка по замеру Гвен)', () => {
  const n = (midi: number, a: number, b: number) => ({ startSec: a, endSec: b, midi, note: midiToName(midi), depth: 0.1 });

  it('изолированная октава между согласными соседями — остаётся, но weak', () => {
    const out = markOctaveAmbiguity([n(68, 1.0, 1.5), n(84, 1.55, 1.62), n(68, 1.65, 2.2)]);
    expect(out).toHaveLength(3);                  // раньше удаляли — теряли настоящий форшлаг
    expect(out[1].weak).toBe(true);
    expect(out[0].endSec).toBe(1.5);              // границы не двигаем: тишину не мостим
  });

  it('настоящий скачок на октаву не трогаем', () => {
    const out = markOctaveAmbiguity([n(60, 1.0, 1.5), n(72, 1.55, 1.62), n(67, 1.65, 2.2)]);
    expect(out.every(x => !x.weak)).toBe(true);
  });

  it('музыкальная большая септима (11 пт) — не октавная ошибка', () => {
    const out = markOctaveAmbiguity([n(60, 1.0, 1.5), n(71, 1.55, 1.62), n(60, 1.65, 2.2)]);
    expect(out.every(x => !x.weak)).toBe(true);
  });

  it('длинная нота октавой выше (регион) — не спайк', () => {
    const out = markOctaveAmbiguity([n(68, 1.0, 1.2), n(80, 1.25, 2.6), n(68, 2.65, 3.0)]);
    expect(out.every(x => !x.weak)).toBe(true);
  });
});
