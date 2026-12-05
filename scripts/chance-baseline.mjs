#!/usr/bin/env node
/**
 * TASK A · chance-baseline. Только стандартные модули Node, без npm.
 * Запуск: node scripts/chance-baseline.mjs [--n 20000] [--seed 2050]
 *
 * СИНТЕТИКА. Ни одно число ниже не является живым логом микрофона.
 * Константы и OctEst зеркалят TS-модули; дрейф ловит truth-parity.test.ts.
 */
import { pathToFileURL } from 'node:url';

export const VAD_GATE = 0.012;
export const VAD_EXIT_GATE = 0.008;
export const SINGING_GATE = 0.05;
export const CONF_MIN = 0.5;
export const HIT25 = 25;
export const HIT50 = 50;
export const SPAN = 100;
export const REF_WIN = 300;
export const OCT_CFG = { windowSec: 3, agreeMin: 0.70, tolPt: 2, switchSec: 2 };

export function chanceRate(tol, span = SPAN) { return Math.min(1, (2 * tol) / span); }
export function chanceRateRounded(tol, span = SPAN) { return Math.min(1, (2 * tol + 1) / span); }

export function wilson(k, n, z = 1.96) {
  if (n <= 0) return [0, 1];
  const p = k / n, z2 = z * z, den = 1 + z2 / n;
  const c = (p + z2 / (2 * n)) / den;
  const m = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / den;
  return [Math.max(0, c - m), Math.min(1, c + m)];
}

export function chanceBand(n, p = 0.5, z = 1.96) {
  if (n <= 0) return [0, 1];
  const h = z * Math.sqrt((p * (1 - p)) / n);
  return [p - h, p + h];
}

export function hzToMidi(f) { return 69 + 12 * Math.log2(f / 440); }
export function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
export function classDistPt(a, b) { const d = ((a - b) % 12 + 12) % 12; return Math.min(d, 12 - d); }
export function familyErr(mic, ref) {
  let best = { err: (mic - ref) * 100, k: 0 };
  for (const k of [-1, 0, 1]) {
    const e = (mic - (ref + 12 * k)) * 100;
    if (Math.abs(e) < Math.abs(best.err)) best = { err: e, k };
  }
  return best;
}
export function inRefWindow(mic, ref) { return Math.abs(familyErr(mic, ref).err) <= REF_WIN; }

/** Детерминированный ГПСЧ: стенд обязан быть побайтно воспроизводимым. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rng) {
  const u = Math.max(rng(), 1e-12), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function median(xs) {
  if (!xs.length) return NaN;
  const a = xs.slice().sort((x, y) => x - y), n = a.length;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}

/** Зеркало OctaveShiftEstimator (TS). */
export class OctEst {
  constructor(cfg = OCT_CFG, pinned = null) {
    this.cfg = cfg; this.pinned = pinned; this.cur = pinned;
    this.buf = []; this.cand = null; this.candSince = null; this.badSince = null; this.firstT = null;
  }
  get k() { return this.cur; }
  push(t, mic, ref) {
    if (this.pinned !== null) return this.pinned;
    if (this.firstT === null) this.firstT = t;
    this.buf.push({ t, d: mic - ref });
    const from = t - this.cfg.windowSec;
    while (this.buf.length && this.buf[0].t < from) this.buf.shift();
    if (this.buf.length < 2) return this.cur;
    const span = t - (this.firstT ?? t);
    const ds = this.buf.map((x) => x.d);
    const med = median(ds);
    const kRaw = Math.round(med / 12);
    let cand = null;
    if (kRaw >= -1 && kRaw <= 1 && Math.abs(med - 12 * kRaw) <= this.cfg.tolPt) {
      const agree = ds.filter((d) => Math.abs(d - 12 * kRaw) <= this.cfg.tolPt).length / ds.length;
      if (agree >= this.cfg.agreeMin) cand = kRaw;
    }
    if (cand === null) {
      if (this.badSince === null) this.badSince = t;
      if (this.cur !== null && t - this.badSince >= this.cfg.switchSec) this.cur = null;
      this.cand = null; this.candSince = null;
      return this.cur;
    }
    this.badSince = null;
    if (cand === this.cur) { this.cand = null; this.candSince = null; return this.cur; }
    if (this.cand !== cand) { this.cand = cand; this.candSince = t; }
    const ready = this.cur === null
      ? span >= this.cfg.windowSec - 1e-9
      : this.candSince !== null && t - this.candSince >= this.cfg.switchSec;
    if (ready) { this.cur = cand; this.cand = null; this.candSince = null; }
    return this.cur;
  }
}

/** Контур стема: сетка кратна hop от нуля стема, tContentSec — центр кадра. */
export function synthContour(rng, { dur = 20, sr = 44100, hop = 1024, base = 57 } = {}) {
  const step = hop / sr;
  const samples = [];
  let t = 0, noteLeft = 0, midi = base;
  while (t < dur) {
    if (noteLeft <= 0) {
      const short = rng() < 0.13;
      const len = short ? 0.12 + rng() * 0.12 : 0.35 + rng() * 0.9;
      noteLeft = Math.max(1, Math.round(len / step));
      midi = base + Math.round(gauss(rng) * 3);
    }
    samples.push({ tContentSec: t + step / 2, hz: midiToHz(midi), voiced: true });
    noteLeft--;
    t += step;
  }
  return { stemSha: 'synth', analyzerSha: 'synth-analyzer', decoderId: 'synth-decoder', sr, hopSamples: hop, samples };
}

export function synthSinger(rng, contour, {
  octave = 0, sigmaCents = 25, vibCents = 35, vibHz = 5.5,
  gapProb = 0.05, faderVoc = 1, inconsistent = false,
} = {}) {
  const frames = [];
  let gapLeft = 0;
  for (const s of contour.samples) {
    if (gapLeft <= 0 && rng() < gapProb) gapLeft = Math.round((0.03 + rng() * 0.06) / (contour.hopSamples / contour.sr));
    const silent = gapLeft > 0;
    if (silent) gapLeft--;
    const oct = inconsistent ? (rng() < 0.5 ? -1 : 0) : octave;
    const vib = vibCents * Math.sin(2 * Math.PI * vibHz * s.tContentSec);
    const err = vib + gauss(rng) * sigmaCents;
    const micMidi = hzToMidi(s.hz) + 12 * oct + err / 100;
    const rms = silent ? 0.002 : 0.08 + rng() * 0.12;
    frames.push({
      tAudible: s.tContentSec,
      refHz: s.hz,
      micMidi: silent ? null : micMidi,
      rms,
      tapRms: rms * faderVoc,
      confidence: silent ? 0.02 : 0.95,
    });
  }
  return frames;
}

/**
 * strict-by-default прогон: k считается и логируется, но в scoreRefMidi НЕ идёт.
 * Это сознательно отличает прод от черновика Гвен.
 */
export function scoreFrames(frames, { useTap = false, withRef = true, adaptive = false } = {}) {
  const est = new OctEst();
  let n = 0, nRef = 0, nBlind = 0, nUnconf = 0, nNone = 0;
  let nSinging = 0, nGated = 0, nScoreable = 0, nHit25 = 0, nHit50 = 0;
  let nRefSinging = 0, nRefOnSilence = 0, nCls = 0, nClsOk = 0, nOctMismatch = 0;
  let kAt = null;
  for (const f of frames) {
    n++;
    const rms = useTap ? f.tapRms : f.rms;
    const gated = rms < VAD_GATE;
    if (gated) nGated++;
    if (rms >= SINGING_GATE) nSinging++;
    if (gated || f.micMidi === null) { nNone++; continue; }
    const refMidiBase = withRef ? hzToMidi(f.refHz) : null;
    if (refMidiBase === null) { nBlind++; continue; }
    const win = inRefWindow(f.micMidi, refMidiBase);
    const singing = rms >= SINGING_GATE;
    if (win && singing) {
      const k = est.push(f.tAudible, f.micMidi, refMidiBase);
      if (k !== null && kAt === null) kAt = f.tAudible;
    }
    const k = est.k;
    const strictK = Math.round((f.micMidi - refMidiBase) / 12);
    const octaveMismatch = k !== null ? k !== 0 : strictK !== 0;
    if (octaveMismatch) nOctMismatch++;
    const scoreRef = adaptive ? refMidiBase + 12 * (k ?? 0) : refMidiBase;
    const err = (f.micMidi - scoreRef) * 100;
    if (f.confidence < CONF_MIN) { nUnconf++; continue; }
    nRef++;
    if (singing) nRefSinging++;
    if (gated) nRefOnSilence++;
    nCls++;
    if (classDistPt(f.micMidi, refMidiBase) <= 0.5) nClsOk++;
    if (!(singing && win)) continue;
    nScoreable++;
    if (Math.abs(err) <= HIT25) nHit25++;
    if (Math.abs(err) <= HIT50) nHit50++;
  }
  return {
    n, nRef, nBlind, nUnconf, nNone, nSinging, nGated, nScoreable, nHit25, nHit50,
    nRefSinging, nRefOnSilence, nCls, nClsOk, nOctMismatch,
    hit25: nScoreable ? nHit25 / nScoreable : null,
    hit50: nScoreable ? nHit50 / nScoreable : null,
    refCovSinging: nSinging ? nRefSinging / nSinging : null,
    refOnSilence: nGated ? nRefOnSilence / nGated : null,
    clsAcc: nCls ? nClsOk / nCls : null,
    k: est.k, kAt,
  };
}

function pc(v) { return v === null ? '  n/a' : `${(100 * v).toFixed(1)}%`; }
function row(label, s) {
  return `${label.padEnd(26)} n=${String(s.n).padStart(6)} scoreable=${String(s.nScoreable).padStart(6)} `
    + `hit25=${pc(s.hit25)} hit50=${pc(s.hit50)} refCovSing=${pc(s.refCovSinging)} `
    + `cls=${pc(s.clsAcc)} octMis=${pc(s.nOctMismatch / s.n)} k=${s.k === null ? 'null' : s.k}`;
}

function main() {
  const argN = Number((process.argv.find((a, i) => process.argv[i - 1] === '--n')) || 20000);
  const argSeed = Number((process.argv.find((a, i) => process.argv[i - 1] === '--seed')) || 2050);
  const rng = mulberry32(argSeed);

  console.log('=== S1 · CHANCE BASELINE (СИНТЕТИКА) ===');
  let h25 = 0, h50 = 0;
  for (let i = 0; i < argN; i++) {
    const m = 60 + rng();
    const c = Math.round((m - Math.round(m)) * 100);
    if (Math.abs(c) <= HIT25) h25++;
    if (Math.abs(c) <= HIT50) h50++;
  }
  const ci25 = wilson(h25, argN);
  console.log(`n=${argN} hit25=${pc(h25 / argN)} CI95 [${pc(ci25[0])}; ${pc(ci25[1])}]`);
  console.log(`analytic: cont=${pc(chanceRate(HIT25))} rounded=${pc(chanceRateRounded(HIT25))} chance50=${pc(chanceRate(HIT50))}`);

  console.log('\n=== S2 · ПОЛОСА ШАНСА ДЛЯ ЖИВЫХ n ===');
  for (const n of [219, 139, 76]) {
    const b = chanceBand(n);
    console.log(`n=${String(n).padStart(3)}: [${pc(b[0])}; ${pc(b[1])}]`);
  }
  console.log('вывод: [42;58] соответствует n=139; число без n не печатаем.');

  console.log('\n=== S3 · ПЕВЕЦ (СИНТЕТИКА, STRICT) ===');
  const contour = synthContour(mulberry32(argSeed + 1));
  const tight = synthSinger(mulberry32(argSeed + 2), contour, { sigmaCents: 10, vibCents: 15 });
  const map5 = synthSinger(mulberry32(argSeed + 3), contour, { sigmaCents: 25, vibCents: 35 });
  const sTight = scoreFrames(tight);
  const sMap5 = scoreFrames(map5);
  console.log(row('tight σ10/vib15 (T05)', sTight));
  console.log(row('Map5 σ25/vib35 (робаст)', sMap5));
  console.log(`Δ(tight)=${pc(sTight.hit25 - chanceRateRounded(HIT25))} Δ(Map5)=${pc(sMap5.hit25 - chanceRateRounded(HIT25))}`);

  console.log('\n=== S4 · ОКТАВА НИЖЕ −1200 ¢ (STRICT ПО УМОЛЧАНИЮ) ===');
  const below = synthSinger(mulberry32(argSeed + 4), contour, { octave: -1, sigmaCents: 10, vibCents: 15 });
  const sBelow = scoreFrames(below);
  console.log(row('octave -1 strict', sBelow));
  console.log(row('octave -1 adaptive', scoreFrames(below, { adaptive: true })));
  console.log(`k зафиксирован на t=${sBelow.kAt === null ? 'никогда' : sBelow.kAt.toFixed(3) + ' с'}`);

  console.log('\n=== S5 · Voc=0: КОНТУР vs ТАП (СИНТЕТИКА) ===');
  const quiet = synthSinger(mulberry32(argSeed + 6), contour, { sigmaCents: 10, vibCents: 15, faderVoc: 0 });
  console.log(row('contour ref (Voc=0)', scoreFrames(quiet, { useTap: false })));
  console.log(row('legacy tap (Voc=0)', scoreFrames(quiet, { useTap: true })));
  console.log('\nВСЁ ВЫШЕ — СИНТЕТИКА. Живого лога в этом прогоне нет.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
