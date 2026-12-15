#!/usr/bin/env node
/**
 * 902 · Фаза 1 · прототип трекера: НЕСКОЛЬКО кандидатов + октавная стоимость + Viterbi (HMM).
 * Идея механизма — Praat/Boersma (octave cost) + pYIN (кандидаты в мелких бинах, штрафы переходов).
 * Код не копирует GPL: формулы и параметры публичны, реализация своя.
 *
 * Запуск: node tools/bench/f0-track2.mjs <pcm-int16-44.1k> <startSec> <secs> [--fmax 1800] [--report]
 */
import { readFileSync } from 'node:fs';
import { computeCmnd, parabolicTau, rms } from '../../src/sandbox702/pitch/yin-core.ts';

const SR = 44100, FR = 2048, HOP = 1024, GATE = 0.003;
const argv = process.argv.slice(2);
const path = argv[0], START = Number(argv[1] ?? 0), SECS = Number(argv[2] ?? 30);
const FMAX = Number((argv.find((a) => a.startsWith('--fmax=')) ?? '--fmax=1800').split('=')[1]);
const REPORT = argv.includes('--report');

/* параметры механизма (значения — стартовые, по мотивам Praat/pYIN; подбираются стендом) */
const OCTAVE_COST = 0.01;      // бонус за октаву выше нижней границы (давит субгармонику)
const OCTAVE_JUMP = 0.35;      // штраф за переход ±октава (Praat Octave-jump cost)
const VOICED_SWITCH = 0.14;    // штраф переключения голос/тишина (Praat Voiced/unvoiced cost)
const MAX_CAND = 8;            // сколько кандидатов на кадр держим

const raw = readFileSync(path);
const n = Math.floor(raw.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;
const from = Math.floor(START * SR), to = Math.min(n, from + SECS * SR);
const seg = pcm.subarray(from, to);

const FMIN = 55;
const tauMax = Math.min(Math.floor(SR / FMIN), FR - 2);
const tauMin = Math.max(2, Math.floor(SR / FMAX));
const cents = (hz) => 6900 + 1200 * Math.log2(hz / 440);

/** Кандидаты кадра: все локальные минимумы CMND, а не один. */
function candidates(fr) {
  const { cmnd } = computeCmnd(fr, tauMax, tauMin);
  let dmin = Infinity;
  for (let k = tauMin; k <= tauMax; k++) if (cmnd[k] < dmin) dmin = cmnd[k];
  const lim = Math.min(0.8, dmin + 0.15);
  const out = [];
  for (let k = tauMin + 1; k < tauMax; k++) {
    if (!(cmnd[k] <= cmnd[k - 1] && cmnd[k] <= cmnd[k + 1] && cmnd[k] <= lim)) continue;
    const hz = SR / parabolicTau(cmnd, k);
    if (!(hz >= FMIN && hz <= FMAX)) continue;
    const r = 1 - cmnd[k];                                     // сила кандидата
    const rank = r + OCTAVE_COST * Math.log2(hz / FMIN);         // бонус высоким → давит f/2
    out.push({ hz, tau: k, cmnd: cmnd[k], rank });
  }
  out.sort((a, b) => b.rank - a.rank);
  const keep = [];
  for (const c of out) { if (!keep.some((k) => Math.abs(1200 * Math.log2(k.hz / c.hz)) < 30)) keep.push(c); if (keep.length >= MAX_CAND) break; }
  return keep;
}

const frames = [];
for (let off = 0; off + FR <= seg.length; off += HOP) {
  const fr = seg.subarray(off, off + FR);
  const e = rms(fr);
  if (e < GATE) { frames.push({ cands: [], rms: e, silent: true }); continue; }
  frames.push({ cands: candidates(fr), rms: e, silent: false });
}

/** Цена перехода между кандидатами (в «единицах силы», как в Praat). */
function jumpCost(a, b) {
  const d = Math.abs(b.cents - a.cents);
  if (d <= 50) return 0;                                   // та же нота
  if (d >= 1100 && d <= 1300) return OCTAVE_JUMP;          // ровно октава — дорого
  return 0.02 + 0.30 * Math.min(1, d / 1200);              // прочий скачок — пропорционально
}

/* Состояние: 0 = unvoiced, 1..N = кандидаты кадра. Viterbi по силе − штрафы. */
const T = frames.length;
const score = [], back = [];
for (let t = 0; t < T; t++) {
  const f = frames[t];
  const N = f.cands.length;
  const st = new Float64Array(N + 1).fill(-Infinity), bk = new Int32Array(N + 1).fill(-1);
  if (t === 0) {
    st[0] = -VOICED_SWITCH;                                 // начинать с тишины дешевле
    for (let i = 1; i <= N; i++) { const c = f.cands[i - 1]; st[i] = c.rank + OCTAVE_COST * Math.log2(c.hz / FMIN); }
  } else {
    const p = frames[t - 1], prev = score[t - 1], M = p.cands.length;
    // unvoiced
    let best = prev[0], arg = 0;
    for (let j = 1; j <= M; j++) { const v = prev[j] - VOICED_SWITCH; if (v > best) { best = v; arg = j; } }
    st[0] = best; bk[0] = arg;
    // кандидаты
    for (let i = 1; i <= N; i++) {
      const c = f.cands[i - 1];
      const em = c.rank + OCTAVE_COST * Math.log2(c.hz / FMIN);
      let bv = prev[0] - VOICED_SWITCH, ba = 0;
      for (let j = 1; j <= M; j++) {
        const v = prev[j] - jumpCost(p.cands[j - 1], c);
        if (v > bv) { bv = v; ba = j; }
      }
      st[i] = bv + em; bk[i] = ba;
    }
  }
  score.push(st); back.push(bk);
}

/* обратный проход */
const pathIdx = new Array(T);
let cur = 0;
for (let i = 1; i <= frames[T - 1].cands.length; i++) if (score[T - 1][i] > score[T - 1][cur]) cur = i;
for (let t = T - 1; t >= 0; t--) { pathIdx[t] = cur; cur = back[t][cur] < 0 ? 0 : back[t][cur]; }

const out = frames.map((f, t) => {
  const i = pathIdx[t];
  const c = i > 0 ? f.cands[i - 1] : null;
  return { hz: c ? c.hz : null, cents: c ? cents(c.hz) : null, silent: f.silent, ncand: f.cands.length };
});
if (REPORT) {
  const v = out.filter((o) => o.hz).length;
  const multi = frames.filter((f) => f.cands.length > 1).length;
  process.stdout.write(JSON.stringify({ frames: T, voiced: v, framesWithManyCands: multi }) + '\n');
}
process.stdout.write(JSON.stringify(out.map((o) => o.cents)) + '\n');
