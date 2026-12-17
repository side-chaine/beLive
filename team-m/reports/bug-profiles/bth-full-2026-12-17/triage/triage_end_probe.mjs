// 006 · BTH-FULL TRIAGE · end-slice (3:00, 2:50–3:16) spectral/RMS probe (READ-ONLY, stdlib only).
// Reads raw f32 (48 kHz mono float32le) from slices/BTH-FULL-09*, computes RMS + Hann FFT (4096) per 0.05 s frame,
// aggregates per 0.25 s (RMS, dominant freq, spectral centroid, flatness/total-power ratio), writes out/end-spectrum.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.join(HERE, '..');
const OUT = path.join(HERE, 'out');
const manifest = JSON.parse(fs.readFileSync(path.join(BASE, 'manifest.json'), 'utf8'));
const w = manifest.windows.find((x) => x.id === 'BTH-FULL-09');
const f32Path = path.join(BASE, w.slice.files.f32);
const buf = fs.readFileSync(f32Path);
const n = Math.floor(buf.length / 4);
const samples = new Float32Array(buf.buffer, buf.byteOffset, n);
const SR = 48000, N = 4096, HOP = 2400; // 0.05 s
const start = w.slice.start_s;
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function fft(re, im) {
  const n = re.length;
  // bit-reversal
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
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
const hann = new Float32Array(N);
for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
const frames = [];
let lastActive = null;
const activeSegs = [];
let cur = null;
for (let off = 0; off + N <= samples.length; off += HOP) {
  let s2 = 0, peakAbs = 0;
  for (let i = 0; i < N; i++) { const v = samples[off + i]; s2 += v * v; if (Math.abs(v) > peakAbs) peakAbs = Math.abs(v); }
  const rms = Math.sqrt(s2 / N);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = samples[off + i] * hann[i];
  fft(re, im);
  let powSum = 0, logSum = 0, cnt = 0, domPow = 0, domFreq = 0, centNum = 0, lowPow = 0, midPow = 0, hiPow = 0;
  const binMin = Math.max(1, Math.floor(40 * N / SR)), binMax = Math.floor(8000 * N / SR);
  for (let k = binMin; k <= binMax; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    const f = k * SR / N;
    powSum += p; logSum += Math.log(p + 1e-18); cnt++; centNum += f * p;
    if (p > domPow) { domPow = p; domFreq = f; }
    if (f < 80) lowPow += p; else if (f < 300) lowPow += p; else if (f < 1000) midPow += p; else if (f < 4000) midPow += p; else hiPow += p;
  }
  const tCenter = (off + N / 2) / SR;
  const tAbs = start + tCenter;
  const flat = cnt ? Math.exp(logSum / cnt) / (powSum / cnt + 1e-18) : null;
  const centroid = powSum > 0 ? centNum / powSum : null;
  frames.push({ tAbs: Number(tAbs.toFixed(4)), rms: Number(rms.toFixed(6)), peakAbs: Number(peakAbs.toFixed(5)),
    domFreq: Math.round(domFreq), centroid: centroid ? Math.round(centroid) : null,
    flatness: flat !== null ? Number(flat.toFixed(5)) : null,
    domRatio: powSum > 0 ? Number((domPow / powSum).toFixed(4)) : null,
    loRatio: powSum > 0 ? Number((lowPow / powSum).toFixed(3)) : null,
    midRatio: powSum > 0 ? Number((midPow / powSum).toFixed(3)) : null,
    hiRatio: powSum > 0 ? Number((hiPow / powSum).toFixed(3)) : null });
  const active = rms >= 0.012;
  if (active) lastActive = tAbs;
  if (active) { if (!cur) cur = { from: Number(tAbs.toFixed(3)), to: Number(tAbs.toFixed(3)), maxRms: rms }; else { cur.to = Number(tAbs.toFixed(3)); cur.maxRms = Math.max(cur.maxRms, rms); } }
  else if (cur) { cur.maxRms = Number(cur.maxRms.toFixed(5)); activeSegs.push(cur); cur = null; }
}
if (cur) { cur.maxRms = Number(cur.maxRms.toFixed(5)); activeSegs.push(cur); }
// merge segments with gaps < 0.25s
const merged = [];
for (const s of activeSegs) {
  if (merged.length && s.from - merged[merged.length - 1].to < 0.25) { merged[merged.length - 1].to = s.to; merged[merged.length - 1].maxRms = Math.max(merged[merged.length - 1].maxRms, s.maxRms); }
  else merged.push({ ...s });
}
const buckets = {};
for (const f of frames) {
  const k = Math.floor(f.tAbs * 4) / 4;
  (buckets[k] = buckets[k] || []).push(f);
}
const per250 = Object.keys(buckets).map(Number).sort((a, b) => a - b).map((k) => {
  const arr = buckets[k];
  const med = (v) => v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)];
  return { t: k, rmsMax: Number(Math.max(...arr.map((x) => x.rms)).toFixed(5)), rmsMean: Number((arr.reduce((a, x) => a + x.rms, 0) / arr.length).toFixed(5)),
    domFreqMed: med(arr.map((x) => x.domFreq)), centroidMed: med(arr.map((x) => x.centroid ?? 0)),
    flatMed: med(arr.map((x) => x.flatness ?? 0)), domRatioMed: med(arr.map((x) => x.domRatio ?? 0)),
    voicingHint: (arr.filter((x) => x.rms >= 0.012 && (x.flatness ?? 1) < 0.1 && (x.domRatio ?? 0) > 0.1).length) };
});
const out = {
  probe: 'BTH-FULL-END-SPECTRAL', script: 'triage_end_probe.mjs', scriptSha: sha(fileURLToPath(import.meta.url)),
  source: { f32File: w.slice.files.f32, f32Sha256: sha(f32Path), wavSha256: w.slice.sha256.wav, start_s: start, dur_s: w.slice.dur_s, samples: n, sr: SR },
  method: { fftSize: N, hopSamples: HOP, hopSec: HOP / SR, window: 'hann', freqBandHz: [40, 8000], rmsActiveThreshold: 0.012,
    flatness: 'geometric_mean(power)/arithmetic_mean(power) on 40..8000 Hz bins (lower = more tonal)', domRatio: 'peakBinPower / sumPower' },
  summary: { lastActive_tAbs: lastActive ? Number(lastActive.toFixed(3)) : null, activeSegments: merged,
    framesTotal: frames.length, maxRms: Number(Math.max(...frames.map((x) => x.rms)).toFixed(5)),
    rmsAfter_t: Object.fromEntries([175, 180, 181, 183, 184, 185, 186, 188, 190, 192, 194, 196].map((t) => [String(t), (() => { const a = frames.filter((f) => f.tAbs >= t && f.tAbs < t + 0.5); return a.length ? Number(Math.max(...a.map((x) => x.rms)).toFixed(5)) : null; })()])) },
  per250,
  tailFrames: frames.filter((f) => f.tAbs >= 179.0 && f.tAbs <= 181.5 && Math.round(f.tAbs * 20) % 5 === 0),
  framesCount: frames.length,
};
fs.writeFileSync(path.join(OUT, 'end-spectrum.json'), JSON.stringify(out, null, 1) + '\n');
console.log('end spectrum written frames', frames.length, 'lastActive', out.summary.lastActive_tAbs, 'segs', merged.length, 'sha', sha(path.join(OUT, 'end-spectrum.json')));
console.log('per-sec 170+ rmsMax:', out.per250.filter((x) => x.t >= 170 && x.t % 1 === 0).map((x) => `${x.t}:${x.rmsMax}/${x.domFreqMed}Hz/fl${x.flatMed}`).join(' | '));
