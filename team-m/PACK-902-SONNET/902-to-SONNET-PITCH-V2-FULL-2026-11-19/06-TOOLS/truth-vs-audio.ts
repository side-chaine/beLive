/**
 * 902 · «а истина-то верна?» — проверка MIDI-эталона ПО ЗВУКУ.
 *
 * Для каждой ноты истины берём кадр 2048 сэмплов в её центре и спрашиваем прод-детектор:
 * какая там на самом деле высота. Если истина расходится со звуком — мы не имеем права
 * мерить по ней движок: сначала чинится эталон.
 *
 * Запуск: S902_PCM=.tmp-osc/pcm.raw node an.mjs < truth.json
 */
import { readFileSync } from 'node:fs';
import { detectFrameMidi } from '../../../src/sandbox702/upcoming-notes';

const SR = Number(process.env.S902_SR ?? 44100);
const FRAME = 2048;
const raw = readFileSync(process.env.S902_PCM || '.tmp-osc/pcm.raw');
const n = Math.floor(raw.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) { pcm[i] = raw.readInt16LE(i * 2) / 32768; }

const truth: { startSec: number; endSec: number; midi: number }[] = JSON.parse(readFileSync(0, 'utf8'));
let ok = 0, octaveOnly = 0, wrong = 0, noFrame = 0, lowConf = 0;
const wrongExamples: { t: number; truth: number; got: number | null; depth: number }[] = [];
const diffs: number[] = [];
for (const t of truth) {
  const center = Math.floor(((t.startSec + t.endSec) / 2) * SR);
  const a = center - FRAME / 2;
  if (a < 0 || a + FRAME > pcm.length) {noFrame++; continue;}
  const d = detectFrameMidi(pcm.subarray(a, a + FRAME), SR);
  if (d.midi == null || d.depth < 0.5) {lowConf++; continue;}
  const diff = d.midi - t.midi;
  diffs.push(diff);
  if (Math.abs(diff) <= 1) {ok++;}
  else if (Math.abs(Math.abs(diff) - 12) <= 1) {octaveOnly++;}
  else {wrong++; if (wrongExamples.length < 10) {wrongExamples.push({ t: +t.startSec.toFixed(2), truth: t.midi, got: d.midi, depth: +d.depth.toFixed(2) }); }}
}
const total = truth.length;
const pct = (x: number) => (100 * x / total).toFixed(1) + '%';
diffs.sort((a, b) => a - b);
console.log(JSON.stringify({
  notes: total,
  frameMissing: noFrame, lowConfidence: lowConf,
  agreeWithin1Semitone: ok, agreePct: pct(ok),
  octaveOnly, octavePct: pct(octaveOnly),
  disagree: wrong, disagreePct: pct(wrong),
  medianDiff: diffs.length ? diffs[Math.floor(diffs.length / 2)] : null,
  examples: wrongExamples,
}, null, 1));
