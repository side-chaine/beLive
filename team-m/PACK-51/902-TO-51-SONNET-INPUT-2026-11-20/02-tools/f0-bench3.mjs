#!/usr/bin/env node
/**
 * 902 · Фаза 0 · стенд инвариантов кривой основного тона на РЕАЛЬНОМ стеме.
 * Истина не нужна: ошибки видны как нарушение физических инвариантов.
 *   T+12 / T-12 — транспозиция на ±октаву (ресемплинг): кривая ОБЯЗАНА сдвинуться ровно на ±1200 ¢
 *   HP          — снят основной тон (high-pass 1,5·медиана): кривая не должна уехать на октаву
 *   ATT         — уровень −20 дБ: кривая та же
 *   NOISE       — шум SNR 20 дБ: кривая та же
 * Метрики: доля кадров «ровно как ожидалось», «субгармоника/октава», «прочее» + знаменатели.
 * Запуск: node tools/bench/f0-bench.mjs <pcm-int16-44.1k> [startSec] [secs]
 */
import { readFileSync } from 'node:fs';
import { computeCmnd, parabolicTau, rms } from '../../src/sandbox702/pitch/yin-core.ts';

const SR = 44100, FR = 2048, HOP = 1024, GATE = 0.003;
const path = process.argv[2];
const START = Number(process.argv[3] ?? 0), SECS = Number(process.argv[4] ?? 30);

function energyAt(frame, hz) {
  if (!(hz > 20) || hz > SR / 2.2) return 0;
  const w = 2 * Math.PI * hz / SR, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < frame.length; i++) { const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0; }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length;
}

function loadPcm(file) {
  const raw = readFileSync(file);
  const n = Math.floor(raw.length / 2);
  const pcm = new Float32Array(n);
  for (let i = 0; i < n; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;
  return pcm;
}

/** Ровно та же арифметика, что в contour-export (иначе стенд мерит не наш прибор). */
function detect(pcm) {
  const tauMax = Math.min(Math.floor(SR / 65), FR - 2);
  const tauMin = Math.max(2, Math.floor(SR / 1800));
  const out = [];
  for (let off = 0; off + FR <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FR);
    const e = rms(fr);
    if (e < GATE) { out.push({ hz: null, depth: 1, rms: e, flag: 'silence' }); continue; }
    const { cmnd } = computeCmnd(fr, tauMax, tauMin);
    let dmin = Infinity;
    for (let k = tauMin; k <= tauMax; k++) if (cmnd[k] < dmin) dmin = cmnd[k];
    let pick = -1;
    for (let k = tauMin + 1; k < tauMax; k++) {
      if (cmnd[k] <= cmnd[k - 1] && cmnd[k] <= cmnd[k + 1] && cmnd[k] <= dmin + 0.10 && cmnd[k] < 0.8) { pick = k; break; }
    }
    if (pick < 0) { out.push({ hz: null, depth: dmin, rms: e, flag: 'aperiodic' }); continue; }
    let moved = true, guard = 0;
    while (moved && guard++ < 6) {
      moved = false;
      for (const p of [2, 3, 5, 7]) {
        const h = Math.round(pick / p);
        if (h <= tauMin + 1 || h >= tauMax) continue;
        let hm = h;
        for (let k = Math.max(tauMin + 1, h - 2); k <= Math.min(tauMax - 1, h + 2); k++) if (cmnd[k] < cmnd[hm]) hm = k;
        if (cmnd[hm] <= cmnd[pick] + 0.15 && cmnd[hm] < 0.5) { pick = hm; moved = true; break; }
      }
    }
    const depth = cmnd[pick];
    if (depth >= 0.5) { out.push({ hz: null, depth, rms: e, flag: 'depth' }); continue; }
    const hz = SR / parabolicTau(cmnd, pick);
    if (hz < 55 || hz > 1800) { out.push({ hz: null, depth, rms: e, flag: 'range' }); continue; }
    // ── v2: проверка «а не октава ли это выше?» — идём ВНИЗ по частоте (лаг ×2, ×3) и смотрим энергию
    const eHere = energyAt(fr, hz);
    let best = { hz, score: eHere };
    for (const p of [2, 3]) {
      const lower = hz / p;
      if (lower < 55) continue;
      const eLow = energyAt(fr, lower);
      // фундамент должен не проигрывать текущей гипотезе: E(f) ≥ 0.45·E(гипотеза)
      if (eLow >= 0.45 * Math.max(eHere, 1e-12) && eLow > best.score) best = { hz: lower, score: eLow };
    }
    if (best.hz !== hz) {
      const hz2 = best.hz;
      out.push({ hz: hz2, depth, rms: e, flag: 'ok', cents: 6900 + 1200 * Math.log2(hz2 / 440) });
      continue;
    }
    out.push({ hz, depth, rms: e, flag: 'ok', cents: 6900 + 1200 * Math.log2(hz / 440) });
  }
  return out;
}

const resample = (pcm, k) => {           // k>1 — выше и короче
  const n = Math.floor(pcm.length / k), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * k, i0 = Math.floor(x), f = x - i0;
    out[i] = (pcm[i0] ?? 0) * (1 - f) + (pcm[i0 + 1] ?? 0) * f;
  }
  return out;
};
// Н2/Н4 (находки 51): HP 4-го порядка (каскад двух биквадов) и ФНЧ перед ресемплингом
const biquad = (pcm, fc, kind) => {
  const w = 2 * Math.PI * fc / SR, cw = Math.cos(w), sw = Math.sin(w), a = sw / (2 * Math.SQRT1_2);
  const b0 = kind === 'hp' ? (1 + cw) / 2 : (1 - cw) / 2, b1 = kind === 'hp' ? -(1 + cw) : (1 - cw),
        b2 = b0, a0 = 1 + a, a1 = -2 * cw, a2 = 1 - a;
  const out = new Float32Array(pcm.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < pcm.length; i++) {
    const x = pcm[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
  return out;
};
const highpass4 = (pcm, fc) => biquad(biquad(pcm, fc, 'hp'), fc, 'hp');
const highpass = (pcm, fc) => {          // 2-й порядок, RBJ (оставлен для сравнения)
  const w = 2 * Math.PI * fc / SR, cw = Math.cos(w), sw = Math.sin(w), a = sw / (2 * Math.SQRT1_2);
  const b0 = (1 + cw) / 2, b1 = -(1 + cw), b2 = (1 + cw) / 2, a0 = 1 + a, a1 = -2 * cw, a2 = 1 - a;
  const out = new Float32Array(pcm.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < pcm.length; i++) {
    const x = pcm[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
  return out;
};
const gain = (pcm, g) => pcm.map((v) => v * g);
const addNoise = (pcm, snrDb) => {       // детерминированный шум
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const sig = Math.sqrt(pcm.reduce((a, v) => a + v * v, 0) / pcm.length);
  const amp = sig / Math.pow(10, snrDb / 20);
  return pcm.map((v) => v + (rnd() * 2 - 1) * amp * 1.7);
};
const medHz = (frames) => {
  const h = frames.filter((f) => f.hz).map((f) => f.hz).sort((a, b) => a - b);
  return h.length ? h[Math.floor(h.length / 2)] : 220;
};

function compare(base, test, mapIndex, expectedDelta) {
  const N = Math.min(base.length, test.length);
  let n = 0, exact = 0, sub = 0, other = 0, sumAbs = 0, both = 0;
  for (let i = 0; i < N; i++) {
    const a = base[mapIndex ? Math.min(base.length - 1, Math.round(i * mapIndex)) : i];
    const b = test[i];
    if (!a || !b || a.cents == null || b.cents == null) continue;
    both++;
    const d = b.cents - a.cents;
    const err = d - expectedDelta;
    n++;
    if (Math.abs(err) <= 50) exact++;                        // сдвиг как заказано — правильно
    else if (Math.abs(d) <= 100) sub++;                      // кривая не сдвинулась вовсе
    else if (Math.abs(Math.abs(err) - 1200) <= 120) sub++;   // сдвиг на лишнюю октаву
    else if (Math.abs(Math.abs(err) - 2400) <= 150) sub++;   // на две
    else other++;
    sumAbs += Math.abs(err);
  }
  return { n, exact, sub, other, shareExact: n ? +(100 * exact / n).toFixed(1) : null,
           shareSub: n ? +(100 * sub / n).toFixed(1) : null, shareOther: n ? +(100 * other / n).toFixed(1) : null,
           meanErr: n ? +(sumAbs / n).toFixed(1) : null, voicedBoth: both };
}
function compareSame(base, test) {       // ожидаем ту же кривую
  const N = Math.min(base.length, test.length);
  let n = 0, same = 0, oct = 0, other = 0, sumAbs = 0;
  for (let i = 0; i < N; i++) {
    const a = base[i], b = test[i];
    if (!a || !b || a.cents == null || b.cents == null) continue;
    n++;
    const d = b.cents - a.cents;
    if (Math.abs(d) <= 50) same++;
    else if (Math.abs(Math.abs(d) - 1200) <= 100) oct++;
    else other++;
    sumAbs += Math.abs(d);
  }
  return { n, same, shareSame: n ? +(100 * same / n).toFixed(1) : null,
           shareOct: n ? +(100 * oct / n).toFixed(1) : null, shareOther: n ? +(100 * other / n).toFixed(1) : null,
           meanAbs: n ? +(sumAbs / n).toFixed(1) : null };
}

const pcmAll = loadPcm(path);
const from = Math.floor(START * SR), to = Math.min(pcmAll.length, from + SECS * SR);
const pcm = pcmAll.subarray(from, to);
const base = detect(pcm);
const f0 = medHz(base);
const rep = { file: path.split('/').pop(), fromSec: START, secs: SECS, frames: base.length,
  voiced: base.filter((f) => f.hz).length, medHz: +f0.toFixed(1),
  hpCut: +(1.5 * f0).toFixed(0) };

// out[i] = pcm[i*k]: k = 2 — читаем вдвое быстрее ⇒ ВЫШЕ на октаву и вдвое короче.
// Кадр i укороченного сигнала соответствует кадру i*k базового (одно и то же содержимое).
const kUp = 2, kDn = 0.5;
// Н1: перед ресемплингом вверх — антиалиасный ФНЧ (иначе в тест влезает алиасинг, а не алгоритм)
const up = detect(resample(biquad(pcm, 0.45 * SR / kUp, 'lp'), kUp));
rep.T12 = compare(base, up, kUp, 1200);
const down = detect(resample(pcm, kDn));
rep.Tm12 = compare(base, down, kDn, -1200);
rep.HP = compareSame(base, detect(highpass4(pcm, 1.5 * f0)));
rep.ATT = compareSame(base, detect(gain(pcm, 0.1)));
rep.NOISE = compareSame(base, detect(addNoise(pcm, 20)));
console.log(JSON.stringify(rep, null, 1));
