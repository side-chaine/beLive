/**
 * 902 · разбор РЕАЛЬНОГО вокального стема (Linkin Park — From the Inside, vocals).
 * Считает наш пайплайн покадрово и собирает:
 *  - notes.json (сегменты нот),
 *  - frames.jsonl (все кадры: depth/secondDepth/amb/octGap/tau/f0/midi),
 *  - timeline.csv (по 1 с: rms, voiced%, нот, медиана depth/amb, octave-ambiguous),
 *  - summary.json (дырки по 2 с, топ-10 «расщеплённых» окон по 4 с).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { computeCmnd, parabolicTau, rms } from '../../../src/sandbox702/pitch/yin-core';
import { framesToNotes, midiToName } from '../../../src/sandbox702/upcoming-notes';

const SRC = process.argv[2];
const OUT = process.argv[3] ?? '.';
const SR = 44100;
const FRAME = 2048;
const HOP = 1024;

const raw = readFileSync(SRC);
const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
const totalSec = pcm.length / SR;

const tauMaxBase = Math.floor(SR / 65.4);
const tauMin = Math.max(2, Math.floor(SR / 1050));

type Frame = {
  t: number; rms: number; depth: number; second: number; amb: number; octGap: number;
  tau: number | null; f0: number | null; midi: number | null; note: string | null;
};
const frames: Frame[] = [];

for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
  const frame = pcm.subarray(off, off + FRAME);
  const r = rms(frame);
  const t = off / SR;
  if (r < 0.012) {frames.push({ t, rms: r, depth: 1, second: 1, amb: 0, octGap: 0, tau: null, f0: null, midi: null, note: null }); continue;}
  const { cmnd } = computeCmnd(frame, tauMaxBase, 1);
  const dips: { tau: number; depth: number }[] = [];
  for (let i = tauMin + 1; i < tauMaxBase; i++) {
    if (cmnd[i] < cmnd[i - 1] && cmnd[i] <= cmnd[i + 1]) {dips.push({ tau: i, depth: cmnd[i] });}
  }
  dips.sort((a, b) => a.depth - b.depth);
  const best = dips[0];
  const second = dips[1];
  // правило песка: первый дип ниже порога
  let picked: { tau: number; depth: number } | null = null;
  for (const d of dips.slice().sort((a, b) => a.tau - b.tau)) {
    if (d.depth < 0.2) {picked = d; break;}
  }
  const depth = best?.depth ?? 1;
  const secondDepth = second?.depth ?? 1;
  const amb = depth > 1e-4 ? Math.min(9, secondDepth / depth) : 0;
  const octGap = best && second ? Math.abs(Math.log2(second.tau / best.tau)) : 0;
  const f0 = picked ? SR / parabolicTau(cmnd, picked.tau) : null;
  const midi = f0 && f0 > 60 && f0 < 1200 ? Math.round(69 + 12 * Math.log2(f0 / 440)) : null;
  frames.push({ t, rms: r, depth, second: secondDepth, amb, octGap, tau: picked?.tau ?? null, f0, midi, note: midi === null ? null : midiToName(midi) });
}

// notes.json — как в приложении
const notes = framesToNotes(frames.map(f => ({ timeSec: f.t, midi: f.midi, depth: f.depth })));
writeFileSync(`${OUT}/real-notes.json`, JSON.stringify({
  trackId: 'linkin-park-from-the-inside/vocals',
  stemSampleRate: SR,
  durationSec: +totalSec.toFixed(2),
  analyzer: 'sandbox702@2026-11-16',
  params: { frameSize: FRAME, hopSize: HOP, maxDepth: 0.2, minRms: 0.012, minLenSec: 0.12 },
  notes,
}, null, 1));

writeFileSync(`${OUT}/real-frames.jsonl`,
  frames.map(f => JSON.stringify({
    t: +f.t.toFixed(2), depth: +f.depth.toFixed(4), secondDepth: +f.second.toFixed(4),
    amb: +f.amb.toFixed(3), octGap: +f.octGap.toFixed(2), tau: f.tau,
    f0: f.f0 === null ? null : +f.f0.toFixed(1), midi: f.midi, note: f.note,
    rms: +f.rms.toFixed(4),
  })).join('\n') + '\n');

// timeline.csv по 1 с
const lines = ['sec,rms,voicedPct,notes,medDepth,medAmb,octAmbPct'];
for (let s = 0; s < Math.floor(totalSec); s++) {
  const win = frames.filter(f => f.t >= s && f.t < s + 1);
  const voiced = win.filter(f => f.midi !== null);
  const med = (xs: number[]) => xs.length ? xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)] : NaN;
  const octAmb = voiced.filter(f => f.amb >= 0.85 && Math.abs(f.octGap - 1) < 0.15).length;
  lines.push([
    s,
    med(win.map(f => f.rms)).toFixed(4),
    ((voiced.length / Math.max(1, win.length)) * 100).toFixed(0),
    voiced.length,
    med(voiced.map(f => f.depth)).toFixed(3),
    med(voiced.map(f => f.amb)).toFixed(3),
    ((octAmb / Math.max(1, voiced.length)) * 100).toFixed(0),
  ].join(','));
}
writeFileSync(`${OUT}/real-timeline.csv`, lines.join('\n') + '\n');

// окна по 4 с: где больше всего «расщепа»
const buckets: { from: number; to: number; n: number; amb: number; octAmb: number; voicedPct: number; notes: number }[] = [];
for (let s = 0; s + 4 <= totalSec; s += 2) {
  const win = frames.filter(f => f.t >= s && f.t < s + 4);
  const voiced = win.filter(f => f.midi !== null);
  const octAmb = voiced.filter(f => f.amb >= 0.85 && Math.abs(f.octGap - 1) < 0.15).length;
  buckets.push({
    from: s, to: s + 4, n: win.length,
    amb: voiced.length ? voiced.reduce((a, f) => a + Math.min(3, f.amb), 0) / voiced.length : 0,
    octAmb,
    voicedPct: win.length ? (voiced.length / win.length) * 100 : 0,
    notes: notes.filter(nn => nn.startSec < s + 4 && nn.endSec > s).length,
  });
}
const top = buckets.slice().sort((a, b) => b.octAmb - a.octAmb || b.amb - a.amb).slice(0, 12);

// «дырки»: 2-секундные окна, где стем звучит (rms), а нот нет
const holes: { from: number; to: number; rms: number }[] = [];
for (let s = 0; s + 2 <= totalSec; s += 2) {
  const win = frames.filter(f => f.t >= s && f.t < s + 2);
  const loud = win.filter(f => f.rms > 0.02);
  const withNote = win.filter(f => f.midi !== null);
  if (loud.length > win.length * 0.5 && withNote.length < win.length * 0.25) {
    holes.push({ from: s, to: s + 2, rms: +(loud.reduce((a, f) => a + f.rms, 0) / loud.length).toFixed(3) });
  }
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(1, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;
console.log(`длительность: ${fmt(totalSec)} (${totalSec.toFixed(1)} с) · кадров ${frames.length} · нот ${notes.length}`);
console.log(`\nтоп-12 окон по «расщепу» (amb≥0.85 и октавная неоднозначность):`);
console.log('окно          | octAmb | amb  | voiced% | нот');
for (const b of top) {
  console.log(`${fmt(b.from)}–${fmt(b.to)}      | ${String(b.octAmb).padStart(6)} | ${b.amb.toFixed(2)} | ${b.voicedPct.toFixed(0).padStart(7)} | ${b.notes}`);
}
console.log(`\n«дырки» (стем звучит, нот нет) — ${holes.length} окон по 2 с:`);
for (const h of holes.slice(0, 20)) {console.log(`  ${fmt(h.from)}–${fmt(h.to)} rms=${h.rms}`);}

writeFileSync(`${OUT}/real-summary.json`, JSON.stringify({
  durationSec: +totalSec.toFixed(2),
  frames: frames.length,
  notes: notes.length,
  topSplitWindows: top,
  holes,
  thesis: 'august',
}, null, 1));
