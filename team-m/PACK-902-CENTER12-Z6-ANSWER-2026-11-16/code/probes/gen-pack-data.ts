/**
 * 902 · генератор примера данных для пакета Центр_12/Соннет.
 * Считает наш пайплайн на синтетическом «рычащем» стеме и пишет:
 *   stem.vocals.wav (16-бит mono), notes.json, frames.example.json, labels.template.json
 */
import { writeFileSync } from 'node:fs';
import { computeCmnd, parabolicTau } from '../../../src/sandbox702/pitch/yin-core';
import { analyzePcm, detectFrameMidi, midiToName } from '../../../src/sandbox702/upcoming-notes';

const OUT = process.argv[2] || '.';
const SR = 44100;
const DUR = 24;

/** Мелодия C♯ minor + «рык» на 12–16 с (богатый спектр + шум). */
const MELODY = [
  { a: 2.0, b: 3.4, midi: 61 }, { a: 3.6, b: 4.8, midi: 64 }, { a: 5.0, b: 6.4, midi: 66 },
  { a: 6.6, b: 8.0, midi: 68 }, { a: 8.2, b: 9.6, midi: 69 }, { a: 9.8, b: 11.4, midi: 71 },
  { a: 12.0, b: 16.0, midi: 61 }, // рык
  { a: 16.4, b: 18.0, midi: 64 }, { a: 18.2, b: 20.0, midi: 66 }, { a: 20.2, b: 22.0, midi: 61 },
];

function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 2 - 1; }; }

function build(): Float32Array {
  const n = Math.floor(SR * DUR);
  const pcm = new Float32Array(n);
  const r = rand(11);
  for (const note of MELODY) {
    const hz = 440 * Math.pow(2, (note.midi - 69) / 12);
    const raspy = note.a >= 12 && note.b <= 16;
    const a = Math.floor(note.a * SR), b = Math.min(n, Math.floor(note.b * SR));
    for (let i = a; i < b; i++) {
      const t = (i - a) / SR;
      const env = Math.min(1, t / 0.03, (b - i) / (SR * 0.05));
      const saw = ((hz * t) % 1) * 2 - 1;
      const base = 0.28 * saw + 0.12 * Math.sin(2 * Math.PI * 2 * hz * t);
      pcm[i] += env * (raspy ? base + 0.12 * r() : 0.75 * base + 0.02 * r());
    }
  }
  return pcm;
}

function wav(pcm: Float32Array): Buffer {
  const n = pcm.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, 44 + i * 2);
  return buf;
}

const pcm = build();
writeFileSync(`${OUT}/stem.vocals.wav`, wav(pcm));

const notes = analyzePcm(pcm, SR);
writeFileSync(`${OUT}/notes.json`, JSON.stringify({
  trackId: 'example-rasp-24s',
  stemSampleRate: SR,
  analyzer: 'sandbox702/upcoming-notes@2026-11-16',
  params: { frameSize: 2048, hopSize: 1024, maxDepth: 0.2, minRms: 0.012, minLenSec: 0.12 },
  notes,
}, null, 1));

// Кадры с конкурентом: 10 кадров, из них 5 — в зоне рыка.
const frames: any[] = [];
const picks = [2.5, 5.5, 9.0, 12.5, 13.0, 13.5, 14.0, 14.5, 17.0, 20.5];
for (const t of picks) {
  const off = Math.floor(t * SR);
  const frame = pcm.subarray(off, off + 2048);
  const tauMax = Math.floor(SR / 65.4);
  const { cmnd } = computeCmnd(frame, tauMax, 1);
  const dips: { tau: number; depth: number }[] = [];
  for (let i = Math.max(2, Math.floor(SR / 1050) + 1); i < tauMax; i++) {
    if (cmnd[i] < cmnd[i - 1] && cmnd[i] <= cmnd[i + 1]) dips.push({ tau: i, depth: cmnd[i] });
  }
  dips.sort((x, y) => x.depth - y.depth);
  const best = dips[0]; const second = dips[1];
  const det = detectFrameMidi(frame, SR);
  frames.push({
    t: +t.toFixed(2),
    depth: +(best?.depth ?? 1).toFixed(4),
    secondDepth: +(second?.depth ?? 1).toFixed(4),
    amb: +((best && best.depth > 1e-4) ? (second.depth / best.depth) : 0).toFixed(3),
    octGap: +(best && second ? Math.abs(Math.log2(second.tau / best.tau)) : 0).toFixed(2),
    tau: best?.tau ?? null,
    f0: best ? +(SR / parabolicTau(cmnd, best.tau)).toFixed(1) : null,
    midi: det.midi,
    note: det.midi === null ? null : midiToName(det.midi),
    conf: null,
    source: 'blind',
    refState: 'absent',
    octUp: false,
    unconfirmed: true,
    theta: 0.8,
  });
}
writeFileSync(`${OUT}/frames.example.jsonl`, frames.map(f => JSON.stringify(f)).join('\n') + '\n');

writeFileSync(`${OUT}/labels.template.json`, JSON.stringify({
  trackId: 'example-rasp-24s',
  author: '<никто>',
  createdAt: new Date().toISOString(),
  labels: [
    { atSec: 2.5, note: 'C#4', split: 0.0, kind: 'clean' },
    { atSec: 13.0, note: null, split: 1.0, kind: 'full-split' },
  ],
}, null, 1));

const raspy = frames.filter(f => f.t >= 12 && f.t <= 16);
console.log(JSON.stringify({
  notes: notes.length,
  frames: frames.length,
  raspFramesAmb: raspy.map(f => ({ t: f.t, depth: f.depth, amb: f.amb, picked: f.note })),
}, null, 1));
