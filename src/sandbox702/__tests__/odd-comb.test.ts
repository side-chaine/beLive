import { describe, expect, it } from 'vitest';
import { detectFrameMidi } from '../upcoming-notes';
import {
  fundamentalAbsent, KAPPA_HANN, oddCombScore, liftAllowed, lengthenAllowed, guardUp, PI_ODD,
} from '../pitch/odd-comb';


const SR = 44100;
const N = 2048;
const HOP = 1024;

function tone(parts: Array<[number, number]>, sec: number): Float32Array {
  const out = new Float32Array(Math.floor(SR * sec));
  for (const [f, a] of parts) {
    for (let i = 0; i < out.length; i++) out[i] += a * Math.sin((2 * Math.PI * f * i) / SR);
  }
  return out;
}
function scan(pcm: Float32Array, mode: 'legacy' | 'both'): number[] {
  const out: number[] = [];
  for (let off = 0; off + N <= pcm.length; off += HOP) {
    // octMode задан ЯВНО: с 01.12 октавная защита по умолчанию выключена (замер C1),
    // а эти тесты проверяют именно предикат residue ВНУТРИ ветки спуска.
    const r = detectFrameMidi(pcm.subarray(off, off + N), SR, { residueMode: mode, octMode: 'both' });
    if (r.midi !== null) out.push(r.midi);
  }
  return out;
}
const count = (rows: number[], m: number) => rows.filter(x => x === m).length;

// Breathy chorus model from Gwen_iss_2 round 3 (01-DIAGNOSIS §5): H1 < H2.
const CHORUS: Array<[number, number]> = [
  [196, Math.sqrt(0.040)], [392, Math.sqrt(1.00)], [588, Math.sqrt(0.447)],
  [784, Math.sqrt(0.15)], [980, Math.sqrt(0.05)], [1176, Math.sqrt(0.02)],
];
// Scream model from the 17.11 calibration (Crawling 94.9-96.2 s).
const SCREAM: Array<[number, number]> = [
  [370, Math.sqrt(0.0089)], [740, Math.sqrt(6.47)], [1110, Math.sqrt(0.18)],
];

describe('residueMode root predicate', () => {
  it('default and explicit legacy are byte-identical on every frame', () => {
    const pcm = tone(CHORUS, 0.5);
    for (let off = 0; off + N <= pcm.length; off += HOP) {
      const frame = pcm.subarray(off, off + N);
      expect(detectFrameMidi(frame, SR)).toEqual(detectFrameMidi(frame, SR, { residueMode: 'legacy' }));
    }
  });

  it('legacy reproduces the G2 ghost, both keeps the real G3', () => {
    const pcm = tone(CHORUS, 1.2);
    const legacy = scan(pcm, 'legacy');
    const both = scan(pcm, 'both');
    expect(count(legacy, 43)).toBeGreaterThan(20);
    expect(count(both, 43)).toBe(0);
    expect(count(both, 55)).toBeGreaterThanOrEqual(45);
  });

  it('scream stays in the lower octave under both', () => {
    const rows = scan(tone(SCREAM, 1.0), 'both');
    expect(rows.length).toBeGreaterThan(30);
    expect(rows.every(m => m === 66)).toBe(true);
  });

  it('predicate returns both gates for breach and none for clean fundamental', () => {
    const frame = tone(CHORUS, 0.05).subarray(0, N);
    const legacy = fundamentalAbsent(frame, SR, 196, 'legacy');
    const both = fundamentalAbsent(frame, SR, 196, 'both');
    expect(legacy.absent).toBe(true);
    expect(both.absent).toBe(false);
    expect(both.ratioGate).toBe(false);
    expect(both.promGate).toBe(false);
    expect(both.lowerGate).toBe(true);
    expect(KAPPA_HANN).toBeCloseTo(9.97, 2);
  });
});

/* ── odd-comb (Gwen_iss_2, раунд 2, U1) ───────────────────────────────────────
 * Проверяем не «красиво ли на модели», а ровно те инварианты, которые нужны
 * продукту: верная октава со слабым H1 НЕ поднимается, призрак поднимается,
 * скрим спускается только с верхней ступени, missing fundamental держится.
 * Порог π = 27.25 в тестах НЕ переопределяется: тест обязан падать, если
 * кто-то поменяет константу, не перемерив корпус.
 */
describe('odd-comb: один признак на оба направления', () => {
  /* Калибровка π сделана на 48 кГц, поэтому блок считается на 48 кГц, а не на
   * SR файла: ширина бина зависит от частоты дискретизации, и пробы ±1.25 бина
   * на 44.1k стоят в других абсолютных герцах. Кадр — СЫРОЙ: окно накладывает
   * сама oddCombScore (иначе двойное окно роняет score в 20 раз). */
  const SR48 = 48000;
  const F = (parts: Array<[number, number]>) => {
    const b = new Float32Array(Math.floor(SR48 * 0.3));
    for (const [f, a] of parts) for (let i = 0; i < b.length; i++) b[i] += a * Math.sin((2 * Math.PI * f * i) / SR48);
    return b.subarray(0, N);
  };
  const harm = (f: number, e: number[]): Array<[number, number]> =>
    e.map((v, k) => [f * (k + 1), Math.sqrt(v)] as [number, number]);
  const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const scream = (): Array<[number, number]> => [
    [370, Math.sqrt(0.0089)], [740, Math.sqrt(6.47)], [1110, Math.sqrt(0.18)],
  ];

  it('J-канарейка: верная октава со слабым H1 не поднимается ни при каком H1', () => {
    for (const h1 of [0.010, 0.005, 0.002, 0.001]) {
      const frame = F(harm(hzOf(60), [h1, 1.0, 0.30 * h1, 0.20, 0.10 * h1, 0.05]));
      expect(oddCombScore(frame, SR48, hzOf(60)).score).toBeGreaterThan(PI_ODD);
      expect(liftAllowed(frame, SR48, hzOf(60)).allow).toBe(false);
    }
  });

  it('призрак f/2 поднимается, истина f — нет', () => {
    const frame = F(harm(hzOf(60), [0.040, 1.00, 0.447, 0.15, 0.05, 0.02]));
    expect(liftAllowed(frame, SR48, hzOf(60) / 2).allow).toBe(true);
    expect(liftAllowed(frame, SR48, hzOf(60)).allow).toBe(false);
  });

  it('скрим: спуск разрешён с 740 и запрещён с 370', () => {
    const frame = F(scream());
    expect(lengthenAllowed(frame, SR48, 740).allow).toBe(true);
    expect(lengthenAllowed(frame, SR48, 370).allow).toBe(false);
  });

  it('missing fundamental (H1=0) держится за 3g, не поднимается', () => {
    const frame = F([[196, 0], [392, 0.85], [588, 0.40], [784, 0.15]]);
    expect(oddCombScore(frame, SR48, 196).score).toBeGreaterThan(PI_ODD);
    expect(liftAllowed(frame, SR48, 196).allow).toBe(false);
  });

  it('guardUp не ветует призрак E и ветует при реальной нижней гипотезе', () => {
    const e = F([[196, 0.60], [392, 0.85], [783.99, 0.15]]);
    expect(guardUp(e, SR48, 98).veto).toBe(false);
    const real = F(harm(98, [1.0, 0.5, 0.3, 0.2, 0.1, 0.05]));
    expect(guardUp(real, SR48, 196).veto).toBe(true);
  });

  it('диапазон: цель вне 60..1200 Гц не поднимается и не спускается', () => {
    const w = F(harm(hzOf(100), [0.02, 1.0, 0.3, 0.2, 0.1, 0.05]));
    expect(liftAllowed(w, SR48, hzOf(100)).allow).toBe(false);
    expect(lengthenAllowed(w, SR48, 70).allow).toBe(false);
  });
});
