/**
 * 902 · зонд «расщепление» (split) — исследовательский, в рабочий тракт не входит.
 *
 * Вопрос Босса 16.11: что делать с регионами, где ноту не удалось разобрать
 * (расщепления: рык/хрип/дисторшн дают богатый гармониками спектр). Прежде чем
 * придумывать индикатор, надо увидеть числа: что CMND говорит про такие кадры.
 *
 * Считаем для каждого типа входа:
 *  - depth      — глубина лучшего дипа (это то, что сравнивается с θ_win);
 *  - second     — глубина второго по глубине дипа (конкурент);
 *  - amb        — second/depth: 1.0 = полная неоднозначность, 0 = один явный дип;
 *  - octCand    — глубины на τ/2 и 2τ (кандидаты на октаву выше/ниже);
 *  - pick        — какую ноту выберет правило «первый дип ниже порога».
 */
import { computeCmnd, parabolicTau, rms } from '../../../src/sandbox702/pitch/yin-core';
import { detectFrameMidi } from '../../../src/sandbox702/upcoming-notes';

const SR = 44100;
const FRAME = 2048;
const N = 60;

type Spec = { name: string; make: (i: number) => Float32Array };

function sig(i: number, fn: (t: number) => number): Float32Array {
  const b = new Float32Array(FRAME);
  const ph = (i * 0.37) / FRAME;
  for (let k = 0; k < FRAME; k++) {b[k] = fn(k / SR + ph / 220);}
  return b;
}

function noise(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
}

const specs: Spec[] = [
  { name: 'чистый тон 220', make: i => sig(i, t => 0.4 * Math.sin(2 * Math.PI * 220 * t)) },
  { name: 'тон + 2-я гармоника', make: i => sig(i, t => 0.4 * Math.sin(2 * Math.PI * 220 * t) + 0.16 * Math.sin(4 * Math.PI * 220 * t)) },
  { name: 'пила 220 (богатый спектр)', make: i => sig(i, t => { const x = (220 * t) % 1; return 0.35 * (2 * x - 1); }) },
  { name: 'хрип: тон + шум −12 dB', make: (() => { const r = noise(5); return (i: number) => sig(i, t => 0.35 * Math.sin(2 * Math.PI * 220 * t) + 0.09 * r() * 0 + 0.09 * r()); })() },
  { name: 'рык: пила + шум −6 dB', make: (() => { const r = noise(9); return (i: number) => sig(i, t => { const x = (220 * t) % 1; return 0.3 * (2 * x - 1) + 0.15 * r(); }); })() },
];

function dips(cmnd: Float32Array, tauMin: number, tauMax: number) {
  const out: { tau: number; depth: number }[] = [];
  for (let t = Math.max(2, tauMin + 1); t < tauMax; t++) {
    if (cmnd[t] < cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {out.push({ tau: t, depth: cmnd[t] });}
  }
  out.sort((a, b) => a.depth - b.depth);
  return out;
}

const header = ['вход', 'rms', 'depth', 'second', 'amb', 'τ/2', '2τ', 'нота (первый дип)'];
const rows: string[][] = [];

for (const s of specs) {
  let n = 0;
  const acc = { depth: 0, second: 0, amb: 0, half: 0, dbl: 0 };
  let picked = '-';
  for (let i = 0; i < N; i++) {
    const frame = s.make(i);
    const tauMax = Math.floor(SR / 65.4);
    const { cmnd } = computeCmnd(frame, tauMax, 1);
    const d = dips(cmnd, Math.floor(SR / 1050), tauMax);
    const best = d[0]?.depth ?? 1;
    const second = d[1]?.depth ?? 1;
    // октавные кандидаты вокруг лучшего дипа
    const bestTau = d[0]?.tau ?? 0;
    const at = (tau: number) => (tau > 1 && tau < cmnd.length ? cmnd[tau] : 1);
    acc.depth += best;
    acc.second += second;
    acc.amb += best > 0 ? second / best : 1;
    acc.half += at(Math.round(bestTau / 2));
    acc.dbl += at(bestTau * 2);
    const det = detectFrameMidi(frame, SR);
    if (det.midi !== null) {picked = `${det.midi} (${(440 * Math.pow(2, (det.midi - 69) / 12)).toFixed(1)} Гц)`;}
    n++;
  }
  const f = (x: number) => (x / n).toFixed(3);
  rows.push([s.name, rms(s.make(0)).toFixed(3), f(acc.depth), f(acc.second), f(acc.amb), f(acc.half), f(acc.dbl), picked]);
}

const w = header.map((h, i) => Math.max(h.length, ...rows.map(r => r[i].length)));
const line = (r: string[]) => r.map((c, i) => c.padEnd(w[i])).join(' | ');
console.log(line(header));
console.log(w.map(x => '-'.repeat(x)).join('-+-'));
rows.forEach(r => console.log(line(r)));
console.log(`\nкадров на вход: ${N} · SR=${SR} · frame=${FRAME} · эталон 220 Гц`);
console.log('amb = second/depth: 1.0 — полная неоднозначность (два равных кандидата)');
