/**
 * 902 · зонд θ_win: на РЕАЛЬНОМ CMND (computeCmnd), а не на синтетических
 * массивах тестов. Считает долю source='ref' при разных θ для разных входов.
 * Ничего в песке не меняет — только чтение модулей.
 */
import { computeCmnd } from '../../../src/sandbox702/pitch/yin-core';
import { pickWindowV2 } from '../../../src/sandbox702/pitch/window-v2';
import { WINDOW_V2_CONFIG } from '../../../src/sandbox702/pitch/config';

const SR = 44100;
const FRAME = 2048;
const REF = 220;
const NFRAMES = 200;

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

type Gen = (i: number) => Float32Array;

const gen: Record<string, Gen> = {
  'тишина (нули)': () => new Float32Array(FRAME),
  'белый шум': (() => { const r = rng(7); return () => { const b = new Float32Array(FRAME); for (let i = 0; i < FRAME; i++) b[i] = (r() * 2 - 1) * 0.2; return b; }; })(),
  'тон 220 (эталон=истина)': (i) => { const b = new Float32Array(FRAME); const ph = (i * 97) / FRAME; for (let k = 0; k < FRAME; k++) b[k] = 0.3 * Math.sin(2 * Math.PI * 220 * (k / SR) + ph * 2 * Math.PI); return b; },
  'тон 330 (поёт не в тон)': (i) => { const b = new Float32Array(FRAME); const ph = (i * 97) / FRAME; for (let k = 0; k < FRAME; k++) b[k] = 0.3 * Math.sin(2 * Math.PI * 330 * (k / SR) + ph * 2 * Math.PI); return b; },
  'бас 110 + голос 440': (i) => { const b = new Float32Array(FRAME); const ph = (i * 97) / FRAME; for (let k = 0; k < FRAME; k++) { const t = k / SR + ph / 220; b[k] = 0.5 * Math.sin(2 * Math.PI * 110 * t) + 0.15 * Math.sin(2 * Math.PI * 440 * t); } return b; },
};

const thetas = [0.05, 0.1, 0.15, 0.2, 0.3, 0.5, 0.8, 1.3, 1.6];
const header = ['вход', ...thetas.map(t => `θ=${t}`)];
const rows: string[][] = [];

for (const [name, f] of Object.entries(gen)) {
  const refPct: number[] = thetas.map(() => 0);
  const depths: number[] = [];
  for (let i = 0; i < NFRAMES; i++) {
    const frame = f(i);
    const { cmnd, tauMax } = computeCmnd(frame, Math.floor(SR / 65.4), 1);
    void tauMax;
    const base = pickWindowV2(cmnd, REF, SR, WINDOW_V2_CONFIG);
    depths.push(base.winDepth);
    thetas.forEach((th, k) => {
      const r = pickWindowV2(cmnd, REF, SR, { ...WINDOW_V2_CONFIG, thetaWin: th });
      if (r.source === 'ref') refPct[k]++;
    });
  }
  const d = depths.filter(Number.isFinite).sort((a, b) => a - b);
  const med = d.length ? d[Math.floor(d.length / 2)] : NaN;
  rows.push([
    `${name} (medDepth=${Number.isFinite(med) ? med.toFixed(3) : 'n/a'})`,
    ...refPct.map(c => `${((c / NFRAMES) * 100).toFixed(0)}%`),
  ]);
}

const w = header.map((h, i) => Math.max(h.length, ...rows.map(r => r[i].length)));
const line = (r: string[]) => r.map((c, i) => c.padEnd(w[i])).join(' | ');
console.log(line(header));
console.log(w.map(x => '-'.repeat(x)).join('-+-'));
rows.forEach(r => console.log(line(r)));
console.log(`\nкадров на вход: ${NFRAMES} · SR=${SR} · frame=${FRAME} · ref=220 Hz · cmnd=computeCmnd (песок)`);
