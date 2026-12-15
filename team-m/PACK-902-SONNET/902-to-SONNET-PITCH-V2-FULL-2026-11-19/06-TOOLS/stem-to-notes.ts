/**
 * 902 · стем → ноты движка (для приёмки «движок vs MIDI»).
 *
 * Читает СЫРОЙ PCM из stdin (`ffmpeg -f s16le -ac 1 -ar 44100`), гоняет ПРОД-аналайзер
 * окнами по 8 с (тот же путь, что в приложении), печатает JSON нот.
 *
 * Зачем отдельный файл: это единственное звено, которого не хватало, чтобы прогон
 * по настоящей записи был одной командой, без ручного декодирования в браузере.
 */
import { analyzeAudioRange, type VocalNote } from '../../../src/sandbox702/upcoming-notes';
import { mergeNotes } from '../../../src/sandbox702/upcomingWindows';

const SR = Number(process.env.S902_SR ?? 44100);
const WIN = Number(process.env.S902_WIN ?? 8);
// 902 · ручки для A/B на настоящей записи: порог длины ноты и гистерезис.
// Рэп-поток (One Step Closer, медиана ноты 0.13 с) при minLen 0.12 отсекается наполовину.
const OPTS: Record<string, number | boolean> = {};
if (process.env.S902_MINLEN) {OPTS.minLenSec = Number(process.env.S902_MINLEN);}
if (process.env.S902_HYST) {OPTS.hystCents = Number(process.env.S902_HYST);}
if (process.env.S902_CONFIRM) {OPTS.confirmFrames = Number(process.env.S902_CONFIRM);}
if (process.env.S902_LEGACY === '1') {OPTS.legacySegmentation = true;}
if (process.env.S902_OCT) {OPTS.octMode = process.env.S902_OCT;}
if (process.env.S902_OCTMARGIN) {OPTS.octMargin = Number(process.env.S902_OCTMARGIN);}

async function readStdin(): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) { chunks.push(c as Buffer); }
  return Buffer.concat(chunks);
}

const buf = await readStdin();
const n = Math.floor(buf.length / 2);
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) { pcm[i] = buf.readInt16LE(i * 2) / 32768; }
const durSec = n / SR;

const t0 = Date.now();
let acc: VocalNote[] = [];
let windows = 0;
for (let from = 0; from < durSec; from += WIN) {
  const part = await analyzeAudioRange(pcm, SR, from, Math.min(durSec, from + WIN), { sampleRate: SR, ...OPTS }, 0.35);
  acc = mergeNotes(acc, part);
  windows++;
}
const ms = Date.now() - t0;

// сводка в stderr, чистый JSON — в stdout (чтобы пайп в файл не ломался)
const voicedSec = acc.reduce((a, x) => a + (x.endSec - x.startSec), 0);
const weak = acc.filter(x => x.weak).length;
const aper = acc.filter(x => (x.aperiodicity ?? 0) >= 0.4).length;
process.stderr.write(JSON.stringify({
  opts: OPTS, durSec: +durSec.toFixed(1), windows, notes: acc.length, analyzeMs: ms,
  voicedSec: +voicedSec.toFixed(1), coveragePct: +(100 * voicedSec / Math.max(1, durSec)).toFixed(1),
  weak, aperiodic: aper,
}) + '\n');
process.stdout.write(JSON.stringify({
  notes: acc.map(x => ({
    startSec: +x.startSec.toFixed(3), endSec: +x.endSec.toFixed(3), midi: x.midi, note: x.note,
    weak: x.weak ?? false, aperiodicity: +(x.aperiodicity ?? 0).toFixed(2),
  })),
}, null, 0) + '\n');
