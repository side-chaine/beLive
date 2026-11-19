import { describe, expect, it } from 'vitest';
import {
  AHEAD_SEC, MARKER_RATIO, SEMITONE_PCT, WINDOW_SEC,
  buildSegments, foldToRegister, pickHistory, pickUpcoming, vibratoStats, xOf, yOf, yOfCents,
  yOfIndexZoom, zoomByBlock, zoomTarget, zoomWindow,
  type RollSample,
} from '../pitchRollGeometry';

describe('pitchRollGeometry · одна часовая база', () => {
  it('маркер ровно по середине: xOf(now) === 50 %', () => {
    for (const now of [0, 12.5, 76, 175.25]) {expect(xOf(now, now)).toBeCloseTo(50, 6);}
  });
  it('будущее справа, прошлое слева, окно = WINDOW_SEC', () => {
    const now = 76;
    expect(xOf(now + AHEAD_SEC, now)).toBeCloseTo(100, 6);
    expect(xOf(now - WINDOW_SEC * MARKER_RATIO, now)).toBeCloseTo(0, 6);
    expect(xOf(now + 1, now)).toBeGreaterThan(50);
    expect(xOf(now - 1, now)).toBeLessThan(50);
  });
  it('pickUpcoming берёт только видимое окно', () => {
    const notes = [{ startSec: 70, endSec: 71, note: 'C4' }, { startSec: 78, endSec: 79, note: 'D4' }, { startSec: 200, endSec: 201, note: 'E4' }];
    expect(pickUpcoming(notes, 76).map(n => n.note)).toEqual(['D4']);
  });
  it('pickHistory отсекает старые сэмплы', () => {
    const s = [{ tt: 10, vocal: 'C4', mic: null }, { tt: 74, vocal: 'E4', mic: null }, { tt: 76.1, vocal: 'E4', mic: 'E4' }];
    expect(pickHistory(s, 76).map(x => x.tt)).toEqual([74, 76.1]);
  });
});

describe('buildSegments · сэмплы в секундах трека', () => {
  it('держит ноту до смены и закрывает', () => {
    const segs = buildSegments([{ tt: 0, vocal: 'C4', mic: null }, { tt: 0.06, vocal: 'C4', mic: null }, { tt: 0.12, vocal: 'D4', mic: null }]);
    expect(segs.length).toBe(2);
    expect(segs[0]).toMatchObject({ note: 'C4', startMs: 0, endMs: 120 });
  });
  it('vocal и mic — независимые дорожки', () => {
    const segs = buildSegments([{ tt: 0, vocal: 'E4', mic: 'E4' }, { tt: 0.06, vocal: 'E4', mic: null }]);
    expect(segs.filter(s => s.kind === 'vocal')).toHaveLength(1);
    expect(segs.filter(s => s.kind === 'mic')).toHaveLength(1);
  });
  it('молчание не создаёт сегменты', () => {
    expect(buildSegments([{ tt: 0, vocal: null, mic: null }])).toEqual([]);
  });
});

describe('вибрато (геометрия и метрика)', () => {
  it('yOfCents: ±50 ¢ = половина полутоновой полосы, кламп ±100', () => {
    const base = yOf('C4');
    expect(yOfCents('C4', 0)).toBeCloseTo(base, 6);
    expect(yOfCents('C4', 50)).toBeCloseTo(base - SEMITONE_PCT / 2, 6);
    expect(yOfCents('C4', 999)).toBeCloseTo(yOfCents('C4', 100), 6);
  });
  it('vibratoStats видит 5.5 Гц и 35 ¢', () => {
    const samples: RollSample[] = Array.from({ length: 90 }, (_, i) => ({
      tt: i * 0.02, vocal: 'C4', mic: null, vocalCents: 35 * Math.sin(2 * Math.PI * 5.5 * i * 0.02),
    }));
    const st = vibratoStats(samples, 'vocal')!;
    expect(st.rateHz).toBeGreaterThan(4.5);
    expect(st.rateHz).toBeLessThan(6.5);
    expect(st.depthCents).toBeGreaterThanOrEqual(30);
  });
  it('ровный тон → глубина ≈ 0; мало сэмплов → null', () => {
    const flat: RollSample[] = Array.from({ length: 40 }, (_, i) => ({ tt: i * 0.02, vocal: 'C4', mic: null, vocalCents: 4 }));
    expect(vibratoStats(flat, 'vocal')!.depthCents).toBeLessThanOrEqual(2);
    expect(vibratoStats([{ tt: 0, vocal: 'C4', mic: null, vocalCents: 10 }], 'vocal')).toBeNull();
  });
});

describe('вертикальный зум', () => {
  it('минимум октава, все ноты в окне', () => {
    const z = zoomWindow([24, 27, 30]);
    expect(z.span).toBeGreaterThanOrEqual(12);
    expect(z.base).toBeLessThanOrEqual(24);
    expect(z.base + z.span).toBeGreaterThanOrEqual(31);
  });
  it('широкий диапазон не выходит за C2…C6; пустой список — дефолт', () => {
    const z = zoomWindow([0, 48]);
    expect(z.base).toBeGreaterThanOrEqual(0);
    expect(z.base + z.span).toBeLessThanOrEqual(49);
    expect(zoomWindow([])).toEqual({ base: 12, span: 24 });
  });
  it('yOfIndexZoom: верхняя нота выше по полотну', () => {
    expect(yOfIndexZoom(35, 24, 12)).toBeLessThan(yOfIndexZoom(24, 24, 12));
  });
});

describe('zoomTarget · устойчивый зум', () => {
  const n = (note: string, a: number, b: number) => ({ note, startSec: a, endSec: b });
  it('короткие выбросы на октаву не расширяют окно', () => {
    const z = zoomTarget([n('C#4', 0, 1), n('D#4', 1, 2), n('E4', 2, 3), n('C#5', 3, 3.1), n('C#4', 3.1, 4)], 10);
    expect(z.span).toBeLessThanOrEqual(12);
  });
  it('ровный диапазон даёт минимальное окно; пусто — дефолт', () => {
    expect(zoomTarget([n('C#4', 0, 1), n('D#4', 1, 2)], 10).span).toBe(10);
    expect(zoomTarget([], 10).span).toBe(10);
  });
});

describe('foldToRegister · свёртка ТОЛЬКО изолированных выбросов (слово Босса 17.11)', () => {
  const n = (note: string, midi: number, a: number, b: number) => ({ note, midi, startSec: a, endSec: b });

  it('одиночный октавный выброс между основными нотами — сворачивается', () => {
    const folded = foldToRegister([n('D#4', 27, 0, 1), n('D#3', 15, 1.1, 1.4), n('D#4', 27, 1.5, 2.5)]);
    expect(folded[1].midi).toBe(27);
    expect(folded[1].foldedBy).toBe(12);
    expect(folded[0].foldedBy).toBe(0);
  });

  it('два выброса подряд (≤2, коротко) — сворачиваются', () => {
    const folded = foldToRegister([n('D#4', 27, 0, 1), n('D#3', 15, 1.05, 1.3), n('D#3', 15, 1.35, 1.6), n('D#4', 27, 1.7, 3)]);
    expect(folded.slice(1, 3).every(x => x.midi === 27)).toBe(true);
  });

  it('ЦЕЛЫЙ РЕГИОН октавой ниже (припев / второй голос) — НЕ сворачивается', () => {
    const folded = foldToRegister([
      n('C#4', 25, 0, 1), n('D#4', 27, 1, 2),
      n('C#3', 13, 2, 3), n('D#3', 15, 3, 4), n('C#3', 13, 4, 5), n('D#3', 15, 5, 6),
      n('C#4', 25, 6, 7), n('D#4', 27, 7, 8),
    ]);
    expect(folded.slice(2, 6).map(x => x.midi)).toEqual([13, 15, 13, 15]);
    expect(folded.filter(x => x.foldedBy !== 0)).toHaveLength(0);
  });

  it('длинная серия октавой выше (регион припева) — НЕ сворачивается', () => {
    // регион окружён достаточным числом нот основного регистра, чтобы медиана стояла на C4
    const folded = foldToRegister([
      n('C4', 24, 0, 1), n('D4', 26, 1, 2), n('E4', 28, 2, 3),
      n('C5', 36, 3, 4), n('D5', 38, 4, 5), n('E5', 40, 5, 6), n('C5', 36, 6, 7),
      n('C4', 24, 7, 8), n('D4', 26, 8, 9), n('E4', 28, 9, 10),
    ]);
    expect(folded.slice(3, 7).map(x => x.midi)).toEqual([36, 38, 40, 36]);
    expect(folded.filter(x => x.foldedBy !== 0)).toHaveLength(0);
  });

  it('класс высоты сохраняется при свёртке выброса', () => {
    for (const x of foldToRegister([n('C#4', 25, 0, 1), n('C#3', 13, 1.1, 1.4), n('C#4', 25, 1.5, 2.5)])) {
      expect(((x.midi % 12) + 12) % 12).toBe(1);
    }
  });

  it('диапазон пользователя держит ноты в его регистре', () => {
    for (const x of foldToRegister([n('C2', 0, 0, 1), n('C4', 24, 1, 2), n('C6', 48, 2, 3)], { userMinIdx: 19, userMaxIdx: 36 })) {
      expect(x.midi).toBeGreaterThanOrEqual(19);
      expect(x.midi).toBeLessThanOrEqual(36);
      expect(((x.midi % 12) + 12) % 12).toBe(0);
    }
  });
});

describe('zoomByBlock · зум по блоку TrackMap (слово Босса 17.11)', () => {
  const n = (note: string, a = 0, b = 1) => ({ note, startSec: a, endSec: b });

  it('симметричный блок в октаву → плотный зум 10–12 полутонов', () => {
    const z = zoomByBlock([n('C#4'), n('D#4'), n('E4'), n('F#4'), n('G#4'), n('A4'), n('B4')]);
    expect(z.span).toBeGreaterThanOrEqual(10);
    expect(z.span).toBeLessThanOrEqual(14);
  });

  it('одиночная октавная ошибка детекта НЕ растягивает полотно', () => {
    const block = [n('A4'), n('F4'), n('F#4'), n('D#4'), n('E4'), n('C#4'), n('G4'), n('C3')];
    const z = zoomByBlock(block);
    expect(z.span).toBeLessThanOrEqual(16);   // без отсечки выброса было бы ~28
  });

  it('широкий реальный диапазон блока ограничен maxSpan', () => {
    const z = zoomByBlock([n('C2'), n('C3'), n('C4'), n('C5'), n('C6')], { maxSpan: 24 });
    expect(z.span).toBeLessThanOrEqual(24);
    expect(z.span).toBeGreaterThanOrEqual(10);
  });

  it('пустой блок → безопасный дефолт', () => {
    expect(zoomByBlock([]).span).toBe(10);
  });
});

describe('zoomByBlock · регион против одиночной ошибки', () => {
  const n = (note: string, a = 0, b = 1) => ({ note, startSec: a, endSec: b });

  it('одиночная ложная низкая нота — не расширяет диапазон', () => {
    const z = zoomByBlock([n('A4'), n('F4'), n('F#4'), n('D#4'), n('E4'), n('C#4'), n('G4'), n('C3', 3, 3.2)]);
    expect(z.span).toBeLessThanOrEqual(12);
  });

  it('РЕГИОН из ≥3 нот октавой ниже — диапазон расширяется честно', () => {
    const z = zoomByBlock([
      n('A4'), n('F4'), n('F#4'), n('D#4'), n('E4'), n('C#4'), n('G4'),
      n('D#3', 5, 5.5), n('E3', 5.6, 6.1), n('D#3', 6.2, 6.7),
    ]);
    expect(z.span).toBeGreaterThanOrEqual(18);
  });
});
