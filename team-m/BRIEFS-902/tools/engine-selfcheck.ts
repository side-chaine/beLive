/**
 * 902 · самопроверка движка на стеме БЕЗ внешней истины.
 *
 * Зачем: у нас есть стемы, но нет вокальных MIDI для них; ждать эталон — значит стоять.
 * Здесь меряем то, что можно проверить по самому звуку:
 *   1) покрытие по энергии: доля кадров, где голос реально звучит (rms ≥ SINGING_GATE),
 *      накрытых нашими нотами — «сколько реально спетого времени мы показали»;
 *   2) октавные скачки между соседними нотами — прямой признак ошибок детекта;
 *   3) доля «слабых» и «апериодических» нот, длина нот, доля тишины в наших нотах;
 *   4) сдвиг начала ноты относительно первого кадра его энергии — грубая проверка онсета.
 *
 * Запуск: S902_PCM=... node selfcheck.mjs  (PCM: s16le mono 44.1k)
 */
import { readFileSync } from 'node:fs';

const SR = Number(process.env.S902_SR ?? 44100);
const FRAME = 2048;
const HOP = 1024;
const SINGING_GATE = 0.05;

const raw = readFileSync(process.env.S902_PCM || '.tmp-cr.raw');
const n = Math.floor(raw.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) { pcm[i] = raw.readInt16LE(i * 2) / 32768; }

const notes: { startSec: number; endSec: number; midi: number; weak?: boolean; aperiodicity?: number }[] =
  JSON.parse(readFileSync(0, 'utf8')).notes;

const pct = (a: number, b: number) => (b ? (100 * a / b).toFixed(1) : '0.0') + '%';
const nameOf = (m: number) => {
  const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return `${N[((Math.round(m) % 12) + 12) % 12]}${Math.floor(Math.round(m) / 12) - 1}`;
};

/* ── кадры: энергия + попадание внутрь нашей ноты ── */
const frames: { t: number; rms: number; covered: boolean }[] = [];
for (let off = 0; off + FRAME <= n; off += HOP) {
  let sum = 0;
  for (let i = off; i < off + FRAME; i++) { sum += pcm[i] * pcm[i]; }
  const rms = Math.sqrt(sum / FRAME);
  const t = (off + FRAME / 2) / SR;
  frames.push({ t, rms, covered: notes.some(x => t >= x.startSec && t <= x.endSec) });
}
const voiced = frames.filter(f => f.rms >= SINGING_GATE);
const coveredVoiced = voiced.filter(f => f.covered);
const gateFrames = frames.filter(f => f.rms < SINGING_GATE);
const coveredSilent = gateFrames.filter(f => f.covered);

/* ── октавные скачки и длины ── */
const sorted = notes.slice().sort((a, b) => a.startSec - b.startSec);
let octaveJumps = 0;
const jumpExamples: string[] = [];
for (let i = 1; i < sorted.length; i++) {
  const d = sorted[i].midi - sorted[i - 1].midi;
  if (Math.abs(d) >= 11) {
    octaveJumps++;
    if (jumpExamples.length < 5) {
      jumpExamples.push(`${nameOf(sorted[i - 1].midi)}→${nameOf(sorted[i].midi)} @${sorted[i].startSec.toFixed(1)}s`);
    }
  }
}
const lens = sorted.map(x => x.endSec - x.startSec).sort((a, b) => a - b);
const q = (p: number) => lens.length ? lens[Math.min(lens.length - 1, Math.floor(p * lens.length))] : 0;

/* ── метрика, инвариантная к сегментации (Гвен, 17.11): октавы на МИНУТУ звучания ── */
const voicedSec = voiced.length * HOP / SR;
let flips = 0;
for (let i = 1; i < sorted.length; i++) {
  const d = sorted[i].midi - sorted[i - 1].midi;
  // событие = уход на октаву и возврат в течение 1,5 с
  if (Math.abs(d) >= 11) {
    const back = sorted.slice(i, i + 4).find(n => Math.abs(n.midi - sorted[i - 1].midi) <= 2);
    if (back && back.startSec - sorted[i - 1].endSec <= 1.5) {flips++;}
  }
}

/* ── онсет: первый кадр энергии внутри ноты vs её начало ── */
const onsetLag: number[] = [];
for (const x of sorted) {
  const inside = frames.filter(f => f.t >= x.startSec - 0.3 && f.t <= x.startSec + 0.3 && f.rms >= SINGING_GATE);
  if (!inside.length) {continue;}
  onsetLag.push(1000 * (x.startSec - inside[0].t));
}
onsetLag.sort((a, b) => a - b);

console.log(JSON.stringify({
  durationSec: +(n / SR).toFixed(1),
  notes: notes.length,
  voicedFrames: voiced.length, totalFrames: frames.length,
  voicedShare: pct(voiced.length, frames.length),
  coverageOfVoiced: pct(coveredVoiced.length, voiced.length),
  notesOnSilence: pct(coveredSilent.length, gateFrames.length),
  weak: notes.filter(x => x.weak).length,
  aperiodic: notes.filter(x => (x.aperiodicity ?? 0) >= 0.4).length,
  noteLen: { median: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), max: +(lens[lens.length - 1] ?? 0).toFixed(2) },
  octaveJumps, octaveJumpsPer100: +(100 * octaveJumps / Math.max(1, sorted.length - 1)).toFixed(1),
  // ⚠️ per100 зависит от сегментации: проредили ноты вдвое — метрика выросла вдвое без новых ошибок
  octFlipPerMin: +(60 * flips / Math.max(1, voicedSec)).toFixed(1),
  voicedSec: +voicedSec.toFixed(1), jumpExamples,
  onsetVsEnergyMs: onsetLag.length
    ? { median: Math.round(onsetLag[Math.floor(onsetLag.length / 2)]), p10: Math.round(onsetLag[Math.floor(0.1 * onsetLag.length)]), p90: Math.round(onsetLag[Math.floor(0.9 * onsetLag.length)]), n: onsetLag.length }
    : null,
}, null, 1));
