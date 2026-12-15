/**
 * 902 · файловый прогон «истина.mid ↔ движок» — проверка всего пути НА ФАЙЛАХ,
 * пока MIDI Босса не пришёл.
 *
 * Что доказываем: путь работает без правок, когда .mid вокала появится:
 *   1) синтетический стем с ИЗВЕСТНОЙ мелодией пишем в настоящий 16-бит WAV;
 *   2) ту же истину пишем в настоящий SMF (.mid, tempo 120, division 480);
 *   3) гоняем ПРОД-аналайзер (analyzeAudioRange окнами по 8 с, как в приложении);
 *   4) отдаём ноты в score-vs-midi.mjs — он парсит .mid и печатает recall/precision/octave/onset/F1.
 *
 * Запуск: npx esbuild team-m/BRIEFS-902/tools/file-path-dry-run.ts --bundle --platform=node
 *           --format=esm --outfile=.tmp-dry/dry.mjs && node .tmp-dry/dry.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { analyzeAudioRange, type VocalNote } from '../../../src/sandbox702/upcoming-notes';
import { mergeNotes } from '../../../src/sandbox702/upcomingWindows';

const SR = 44100;
type Truth = { startSec: number; endSec: number; midi: number };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r: () => number) { const u = Math.max(r(), 1e-12), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** Контур с известной истиной: мелодия куплета, шаги ±2 пт, вибрато через накопление фазы. */
function makeContour(seed: number, durSec = 24): { truth: Truth[]; pcm: Float32Array } {
  const r = rng(seed);
  const truth: Truth[] = [];
  let t = 0.4;
  while (t < durSec - 0.6) {
    const len = 0.35 + r() * 0.85;
    const midi = 57 + Math.round(gauss(r) * 3); // вокруг A3
    truth.push({ startSec: +t.toFixed(3), endSec: +(t + len).toFixed(3), midi });
    t += len + (r() < 0.15 ? 0.12 + r() * 0.18 : 0.03);
  }
  const n = Math.floor(durSec * SR);
  const pcm = new Float32Array(n);
  for (const note of truth) {
    const hz = 440 * Math.pow(2, (note.midi - 69) / 12);
    const a = Math.floor(note.startSec * SR), b = Math.min(n, Math.floor(note.endSec * SR));
    let phase = 0;
    const inton = 1 + (20 / 1200) * gauss(r);
    for (let i = a; i < b; i++) {
      const tt = (i - a) / SR;
      const env = Math.min(1, tt / 0.03, (b - i) / (SR * 0.04));
      const vib = 1 + (35 / 1200) * Math.sin(2 * Math.PI * 5.5 * tt);
      phase += (2 * Math.PI * hz * vib * inton) / SR;
      pcm[i] += env * 0.30 * Math.sin(phase);
    }
  }
  return { truth, pcm };
}

function writeWav(path: string, pcm: Float32Array, sr: number) {
  const n = pcm.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(pcm[i] * 32767))), 44 + i * 2);
  }
  writeFileSync(path, buf);
  return buf.length;
}

/** Минимальный SMF: один трек, tempo 120 BPM, division 480. */
function writeMidi(path: string, notes: Truth[], division = 480, usPerQuarter = 500000) {
  const ticksPerSec = division * (1e6 / usPerQuarter) / 1;
  const events: { tick: number; bytes: number[]; order: number }[] = [];
  for (const n of notes) {
    const on = Math.round(n.startSec * ticksPerSec);
    const off = Math.max(on + 1, Math.round(n.endSec * ticksPerSec));
    events.push({ tick: on, bytes: [0x90, n.midi, 100], order: 1 });
    events.push({ tick: off, bytes: [0x80, n.midi, 0], order: 0 });
  }
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const track: number[] = [];
  const push = (...v: number[]) => { for (const b of v) { track.push(b); } }; // push(0x90, midi, 100) — не потерять лишние аргументы
  const varLen = (v: number) => {
    const out = [v & 0x7f];
    v >>>= 7;
    while (v > 0) { out.unshift((v & 0x7f) | 0x80); v >>>= 7; }
    push(...out);
  };
  // tempo
  varLen(0); push(0xff, 0x51, 0x03);
  push((usPerQuarter >> 16) & 0xff, (usPerQuarter >> 8) & 0xff, usPerQuarter & 0xff);
  let last = 0;
  for (const e of events) { varLen(e.tick - last); last = e.tick; push(...e.bytes); }
  varLen(0); push(0xff, 0x2f, 0x00); // end of track
  const trackLen = track.length;
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (division >> 8) & 0xff, division & 0xff];
  const chunk = [0x4d, 0x54, 0x72, 0x6b,
    (trackLen >>> 24) & 0xff, (trackLen >>> 16) & 0xff, (trackLen >>> 8) & 0xff, trackLen & 0xff];
  writeFileSync(path, Buffer.from([...header, ...chunk, ...track]));
}

/** Прод-аналайзер окнами по 8 с, как в приложении (тот же mergeNotes на швах). */
async function analyzeLikeApp(pcm: Float32Array, durSec: number, opts: Record<string, unknown> = {}): Promise<VocalNote[]> {
  const W = 8;
  let acc: VocalNote[] = [];
  for (let from = 0; from < durSec; from += W) {
    const part = await analyzeAudioRange(pcm, SR, from, Math.min(durSec, from + W), { sampleRate: SR, ...opts }, 0.35);
    acc = mergeNotes(acc, part);
  }
  return acc;
}

const outDir = '.tmp-dry';
mkdirSync(outDir, { recursive: true });
const seed = Number(process.argv[2] ?? 7);
const legacy = process.argv.includes('--legacy');
const { truth, pcm } = makeContour(seed);
const durSec = pcm.length / SR;
const wavBytes = writeWav(`${outDir}/stem-${seed}.wav`, pcm, SR);
writeMidi(`${outDir}/truth-${seed}.mid`, truth);
const t0 = Date.now();
const ours = await analyzeLikeApp(pcm, durSec, legacy ? { legacySegmentation: true } : {});
const ms = Date.now() - t0;
writeFileSync(`${outDir}/notes-${seed}${legacy ? '-legacy' : ''}.json`, JSON.stringify({
  notes: ours.map(n => ({ startSec: n.startSec, endSec: n.endSec, midi: n.midi, note: n.note })),
}, null, 1));
console.log(JSON.stringify({
  seed, durSec: +durSec.toFixed(1), wavBytes,
  truthNotes: truth.length, ourNotes: ours.length, analyzeMs: ms,
  mode: legacy ? 'legacy' : '70/2/4',
  midi: `${outDir}/truth-${seed}.mid`, notes: `${outDir}/notes-${seed}${legacy ? '-legacy' : ''}.json`,
}));
