#!/usr/bin/env node
/**
 * 902 · диагностика «какой кандидат проиграл и почему» (без истины, только спектр).
 * Для каждого кадра с высотой берём выбор нашего трекера f и альтернативы f/2, f/3, 2f, 3f,
 * считаем: гармоническую поддержку H, долю нечётных O, два-сторонний мисматч TWM.
 * Считаем, в скольких кадрах альтернатива ЛУЧШЕ выбранной (это и есть размер потенциального выигрыша).
 * Запуск: node tools/bench/diag-candidates.mjs <payload.json> [fmin fmax]
 */
import { readFileSync } from 'node:fs';

const pay = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const sr = pay.meta.sr, frames = pay.ref;
const FMIN = Number(process.argv[3] ?? 55), FMAX = Number(process.argv[4] ?? 1800);
const FR = 2048, HOP = 1024;

function fft(re, im) {                       // radix-2, длина = степень 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

/** Амплитуда спектра кадра (с окном Ханна) в бинах 0..N/2. */
function amp(pcm, off) {
  const re = new Float64Array(FR), im = new Float64Array(FR);
  for (let i = 0; i < FR; i++) {
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FR - 1));
    re[i] = pcm[off + i] * w;
  }
  fft(re, im);
  const out = new Float64Array(FR / 2);
  for (let k = 0; k < FR / 2; k++) out[k] = Math.hypot(re[k], im[k]);
  return out;
}
const A = (sp, hz) => {                      // интерполяция амплитуды по частоте
  const x = hz * FR / sr, k = Math.floor(x), f = x - k;
  if (k < 0 || k + 1 >= sp.length) return 0;
  return sp[k] * (1 - f) + sp[k + 1] * f;
};
function H(sp, f) {                          // гармоническая поддержка (взвешенная)
  const K = Math.min(12, Math.floor(0.45 * sr / f));
  let s = 0, w = 0;
  for (let k = 1; k <= K; k++) { const wk = 1 / Math.sqrt(k); s += wk * A(sp, k * f); w += wk; }
  return w ? s / w : 0;
}
function O(sp, f) {                          // нечётные против чётных
  let o = 0, e = 0;
  for (let k = 1; k <= 8; k += 2) o += (1 / Math.sqrt(k)) * A(sp, k * f);
  for (let k = 2; k <= 8; k += 2) e += (1 / Math.sqrt(k)) * A(sp, k * f);
  return o / (o + e + 1e-12);
}
function TWM(sp, f) {                        // упрощённый two-way mismatch (меньше = лучше)
  const K = Math.min(12, Math.floor(0.45 * sr / f));
  let s = 0;
  for (let k = 1; k <= K; k++) {
    const want = k * f; let best = Infinity;
    for (let d = -3; d <= 3; d++) { const hz = want + d * sr / FR; if (hz <= 0) continue; best = Math.min(best, Math.abs(hz - want) / want); }
    s += best / k;
  }
  return s / K;
}

const raw = readFileSync('/home/nikit/projects/beLive/.tmp-' + (process.argv[5] ?? 'bth') + '.raw');
const n = Math.floor(raw.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;

let voiced = 0, hLower = 0, hUpper = 0, twmLower = 0, twmUpper = 0, both = 0;
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  if (f.f0Cents === null) continue;
  const hz = 440 * Math.pow(2, (f.f0Cents - 6900) / 1200);
  const off = i * HOP; if (off + FR > n) break;
  const sp = amp(pcm, off);
  const cands = [hz / 2, hz / 3, hz, hz * 2, hz * 3].filter((x) => x >= FMIN && x <= FMAX);
  voiced++;
  const bestH = cands.reduce((a, b) => (H(sp, b) > H(sp, a) ? b : a));
  const bestT = cands.reduce((a, b) => (TWM(sp, b) < TWM(sp, a) ? b : a));
  if (Math.abs(1200 * Math.log2(bestH / hz)) > 100) { bestH < hz ? hLower++ : hUpper++; }
  if (Math.abs(1200 * Math.log2(bestT / hz)) > 100) { bestT < hz ? twmLower++ : twmUpper++; }
  if (Math.abs(1200 * Math.log2(bestH / hz)) > 100 && Math.abs(1200 * Math.log2(bestT / hz)) > 100) both++;
}
const p = (x) => (100 * x / voiced).toFixed(1) + ' %';
console.log(JSON.stringify({ voicedFrames: voiced,
  harmonicPrefersLower: hLower, harmonicPrefersUpper: hUpper, harmonicShare: p(hLower + hUpper),
  twmPrefersLower: twmLower, twmPrefersUpper: twmUpper, twmShare: p(twmLower + twmUpper),
  bothAgreeAlternative: both, bothShare: p(both) }, null, 1));
