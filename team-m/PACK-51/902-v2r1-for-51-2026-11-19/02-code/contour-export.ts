/**
 * 902 · экспорт ВАШЕГО контура в формате, который читает прототип Гвен (Contour Studio v2).
 *
 * Схема кадра (ровно то, что она ждёт в `reference[]`):
 *   t        — время кадра (сек, центр содержимого)
 *   f0Cents  — ВЫСОТА В ЦЕНТАХ, НЕПРЕРЫВНО (midi*100), без округления в полутон
 *   conf     — уверенность 0..1
 *   rms      — энергия кадра
 *   depth    — значение CMND в точке лага (меньше = лучше)
 *   flags    — бит 1: озвучен · бит 2: остаточная высота (2f/3f без f) · бит 4: апериодика · бит 8: смесь (нецелый лаг)
 *   rSub     — E(f/2)/E(f) · r3 — E(1.5f)/E(f)  (для доказательства отказа, G4)
 *
 * Запуск: PCM=stem.raw SR=44100 node contour-export.mjs > contour.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { computeCmnd, parabolicTau, rms } from '../../../src/sandbox702/pitch/yin-core';

const SR = Number(process.env.SR ?? 44100);
const FR = Number(process.env.FR ?? 2048), HOP = Number(process.env.HOP ?? 1024), GATE = Number(process.env.GATE ?? 0.05);
const NON_INT = [1.5, 4 / 3, 1.25, 1.2, 5 / 3, 1.75, 2.5];

function energyAt(frame: Float32Array, hz: number): number {
  if (!(hz > 20) || hz > SR / 2.2) {return 0;}
  const w = 2 * Math.PI * hz / SR, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < frame.length; i++) {const s0 = frame[i] + c * s1 - s2; s2 = s1; s1 = s0;}
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length;
}

const raw = readFileSync(process.env.PCM!);

/** FNV-1a 32 по байтам: быстрый детерминированный отпечаток содержимого. */
function fnv1a(buf: Buffer): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < buf.length; i++) {h ^= buf[i]; h = Math.imul(h, 0x01000193) >>> 0;}
  return ('00000000' + h.toString(16)).slice(-8);
}
/** F7 (находка 51): `stemSha` — хэш СОДЕРЖИМОГО стема, а не метка; ключ кэша P1b держится на нём. */
const STEM_SHA = 'pcm-fnv1a:' + fnv1a(raw) + ':n' + raw.length + ':sr' + SR;
/** F7: `analyzerSha` — версия анализатора и его настроек, а не отпечаток выходных кадров. */
const ANALYZER_SHA = 'contour-export@2026-11-19:yin-cmnd:sr' + SR + ':hop' + HOP + ':frame' + FR + ':gate' + GATE;
const n = Math.floor(raw.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) {pcm[i] = raw.readInt16LE(i * 2) / 32768;}

const tauMax = Math.min(Math.floor(SR / 65), FR - 2);
const tauMin = Math.max(2, Math.floor(SR / 1050));
const reference: unknown[] = [];
let voiced = 0, refused = 0;
const SKIP = Number(process.env.SKIP ?? 0);
for (let off = SKIP; off + FR <= n; off += HOP) {
  const fr = pcm.subarray(off, off + FR);
  const t = (off + FR / 2) / SR;
  const e = rms(fr);
  if (e < GATE) {reference.push({ t: +t.toFixed(4), f0Cents: null, conf: 0, rms: +e.toFixed(4), depth: 1, flags: 0, rSub: 0, r3: 0 }); continue;}
  const { cmnd } = computeCmnd(fr, tauMax, tauMin);
  let dmin = Infinity;
  for (let k = tauMin; k <= tauMax; k++) {if (cmnd[k] < dmin) {dmin = cmnd[k];}}
  let pick = -1;
  for (let k = tauMin + 1; k < tauMax; k++) {
    if (cmnd[k] <= cmnd[k - 1] && cmnd[k] <= cmnd[k + 1] && cmnd[k] <= dmin + 0.10 && cmnd[k] < 0.8) {pick = k; break;}
  }
  if (pick < 0) {reference.push({ t: +t.toFixed(4), f0Cents: null, conf: 0, rms: +e.toFixed(4), depth: +(dmin ?? 1).toFixed(4), flags: 4, rSub: 0, r3: 0 }); continue;}
  // субкратный спуск (фундамент раньше гипотезы)
  let moved = true, guard = 0;
  while (moved && guard++ < 6) {
    moved = false;
    for (const p of [2, 3, 5, 7]) {
      const h = Math.round(pick / p);
      if (h <= tauMin + 1 || h >= tauMax) {continue;}
      let hm = h;
      for (let k = Math.max(tauMin + 1, h - 2); k <= Math.min(tauMax - 1, h + 2); k++) {if (cmnd[k] < cmnd[hm]) {hm = k;}}
      if (cmnd[hm] <= cmnd[pick] + 0.15 && cmnd[hm] < 0.5) {pick = hm; moved = true; break;}
    }
  }
  const depth = cmnd[pick];
  if (depth >= 0.5) {reference.push({ t: +t.toFixed(4), f0Cents: null, conf: 0, rms: +e.toFixed(4), depth: +depth.toFixed(4), flags: 4, rSub: 0, r3: 0 }); continue;}
  const hz = SR / parabolicTau(cmnd, pick);
  if (hz < 55 || hz > 1300) {reference.push({ t: +t.toFixed(4), f0Cents: null, conf: 0, rms: +e.toFixed(4), depth: +depth.toFixed(4), flags: 4, rSub: 0, r3: 0 }); continue;}
  const e1 = energyAt(fr, hz), eHalf = energyAt(fr, hz / 2), eThird = energyAt(fr, 1.5 * hz);
  /* Остаточная высота: 1,5·f должно быть ГАРМОНИКОЙ (локальный пик), а не утечкой спектра.
     Без проверки на пик флаг срабатывал у 57 % обычного вокала — поймано при экспорте. */
  const eLo = energyAt(fr, 1.4 * hz), eHi = energyAt(fr, 1.6 * hz);
  const isPeak = eThird > 3 * Math.max(eLo, eHi, 1e-12);
  let flags = 1;
  if (eThird > 0.01 * e1 && eHalf < 0.20 * e1 && isPeak) {flags |= 2;}
  for (const rr of NON_INT) {                                   // смесь: нецелый лаг — тоже период
    const L = Math.round(pick * rr);
    if (L <= tauMin || L >= tauMax) {continue;}
    let hm = L;
    for (let k = Math.max(tauMin + 1, L - 2); k <= Math.min(tauMax - 1, L + 2); k++) {if (cmnd[k] < cmnd[hm]) {hm = k;}}
    if (cmnd[hm] < 0.20) {flags |= 8; break;}
  }
  voiced++;
  if (flags & (2 | 4 | 8)) {refused++;}
  reference.push({
    t: +t.toFixed(4),
    f0Cents: +(6900 + 1200 * Math.log2(hz / 440)).toFixed(2),
    conf: +Math.max(0, Math.min(1, 1 - depth / 0.5)).toFixed(3),
    rms: +e.toFixed(4), depth: +depth.toFixed(4), flags,
    rSub: +(eHalf / Math.max(1e-12, e1)).toFixed(4),
    r3: +(eThird / Math.max(1e-12, e1)).toFixed(4),
  });
}
const payload = {
  meta: {
    app: 'beLive contour export (902)', analyzerSha: ANALYZER_SHA, stemSha: STEM_SHA,
    source: process.env.PCM, sampleRate: SR, hopSec: HOP / SR, frameSec: FR / SR,
    durationSec: +(n / SR).toFixed(3), frames: reference.length, voiced, refused,
    note: 'высота непрерывная (центы), без округления в полутон',
  },
  reference,
};
const out = process.env.OUT;
if (out) {writeFileSync(out, JSON.stringify(payload));}
process.stderr.write(JSON.stringify({ frames: reference.length, voiced, refused, pctRefused: +(100 * refused / Math.max(1, voiced)).toFixed(1) }) + '\n');
if (!out) {process.stdout.write(JSON.stringify(payload));}
