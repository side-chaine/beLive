#!/usr/bin/env node
/**
 * 902 · Melodyne-MIDI как эталон против нашего контура (payload pitchviz).
 * Печатает: параметры MIDI, покрытие, кадровое распределение |Δ|, систематический сдвиг,
 * нотный разбор (попадание / октава вверх-вниз / промах) с знаменателями.
 * Запуск: node tools/bench/truth-vs-ours.mjs <truth.mid> <payload.json> [сдвигСеК]
 */
import { readFileSync } from 'node:fs';
import { parseMidi } from '../../team-m/BRIEFS-902/tools/score-vs-midi.mjs';

const [midPath, payPath, shiftArg] = process.argv.slice(2);
const SHIFT = Number(shiftArg ?? 0);
const { notes, division, tempos } = parseMidi(readFileSync(midPath));
const pay = JSON.parse(readFileSync(payPath, 'utf8'));
const sr = pay.meta.sr;

const dur = notes.map((n) => n.endSec - n.startSec);
const midis = notes.map((n) => n.midi);
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

console.log('== ЭТАЛОН (Melodyne MIDI)');
console.log(`  нот ${notes.length} · division ${division} · tempo(us/quarter) ${tempos[0] ?? 'нет'} = ${((tempos[0] ?? 500000) / 1000).toFixed(1)} BPM`);
console.log(`  первая нота ${notes[0]?.startSec.toFixed(3)} с · последняя кончается ${notes.at(-1)?.endSec.toFixed(3)} с`);
console.log(`  длительность нот: медиана ${(q(dur, .5) * 1000).toFixed(0)} мс · p10 ${(q(dur, .1) * 1000).toFixed(0)} · p90 ${(q(dur, .9) * 1000).toFixed(0)} · max ${(Math.max(...dur) * 1000).toFixed(0)}`);
console.log(`  нота MIDI: min ${Math.min(...midis)} · медиана ${q(midis, .5)} · max ${Math.max(...midis)} (регистр ~${['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][q(midis,.5)%12]}${Math.floor(q(midis,.5)/12)-1})`);

/* кадровая проекция эталона */
const frames = pay.ref;
const sec = frames.map((f) => f.tContent / sr);
const nF = frames.length;
const truth = new Float64Array(nF).fill(NaN);
for (const n of notes) {
  const a = n.startSec + SHIFT, b = n.endSec + SHIFT, c = n.midi * 100;
  for (let i = 0; i < nF; i++) if (sec[i] >= a && sec[i] < b) truth[i] = c;
}
let both = 0, oursOnly = 0, truthOnly = 0, d50 = 0, d150 = 0, oct = 0, other = 0;
const deltas = [];
for (let i = 0; i < nF; i++) {
  const t = truth[i], f = frames[i];
  const weHave = f.f0Cents !== null;
  if (Number.isNaN(t)) { if (weHave) oursOnly++; continue; }
  if (!weHave) { truthOnly++; continue; }
  both++;
  const d = f.f0Cents - t;
  deltas.push(d);
  if (Math.abs(d) <= 50) d50++;
  else if (Math.abs(d) <= 150) d150++;
  else if (Math.abs(Math.abs(d) - 1200) <= 150) oct++;
  else other++;
}
const med = q(deltas, .5);
console.log('\n== КАДРОВОЕ СРАВНЕНИЕ (наши кадры против эталона)');
console.log(`  кадров всего ${nF} · «поёт и у нас и у него» ${both} · только у нас ${oursOnly} · только у него ${truthOnly}`);
console.log(`  |Δ| ≤ 50 ¢: ${both ? (100 * d50 / both).toFixed(1) : '—'} % · 50–150 ¢: ${both ? (100 * d150 / both).toFixed(1) : '—'} % · ОКТАВА: ${both ? (100 * oct / both).toFixed(1) : '—'} % · прочее: ${both ? (100 * other / both).toFixed(1) : '—'} %`);
console.log(`  систематический сдвиг: медиана ${med.toFixed(1)} ¢ · среднее ${(deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length)).toFixed(1)} ¢`);

/* нотный разбор: по каждой ноте эталона — медиана наших кадров внутри */
let nm = 0, nOctUp = 0, nOctDn = 0, nMiss = 0, nNoData = 0;
const byNote = [];
for (const n of notes) {
  if (n.endSec - n.startSec < 0.08) continue;           // короче 80 мс не судим
  const a = n.startSec + SHIFT, b = n.endSec + SHIFT;
  const inCents = [];
  for (let i = 0; i < nF; i++) if (sec[i] >= a && sec[i] < b && frames[i].f0Cents !== null) inCents.push(frames[i].f0Cents);
  if (!inCents.length) { nNoData++; continue; }
  const m = q(inCents, .5), d = m - n.midi * 100;
  if (Math.abs(d) <= 50) nm++;
  else if (d >= 1050 && d <= 1350) nOctUp++;
  else if (d <= -1050 && d >= -1350) nOctDn++;
  else { nMiss++; byNote.push([n.startSec.toFixed(1), n.midi, Math.round(d / 100)]); }
}
const total = nm + nOctUp + nOctDn + nMiss + nNoData;
console.log('\n== НОТНЫЙ РАЗБОР (ноты ≥ 80 мс)');
console.log(`  нот ${total}: попали ${nm} (${(100 * nm / total).toFixed(1)} %) · на октаву ВЫШЕ ${nOctUp} · на октаву НИЖЕ ${nOctDn} · иначе ${nMiss} · нет наших данных ${nNoData}`);
if (byNote.length) console.log('  примеры промахов (сек, MIDI эталона, Δ в полутонах):', JSON.stringify(byNote.slice(0, 12)));
