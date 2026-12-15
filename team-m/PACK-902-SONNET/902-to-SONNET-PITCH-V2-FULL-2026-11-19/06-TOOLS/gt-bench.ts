/**
 * 902 · стенд «истина → движок»: синтетический контур с известными нотами,
 * прогон через наш аналайзер, метрики recall / precision / octave / onset / F1.
 * Сравнивает: legacy (равенство midi) vs гистерезис 70/2/4 vs 60/3.
 */
import { segmentByHysteresis, framesToNotes, detectFrameMidi, stabilizeFrames, type SegmentedNote } from '../../../src/sandbox702/upcoming-notes';

const SR = 44100, FRAME = 2048, HOP = 1024;
const STEP = HOP / SR;

type Truth = { startSec: number; endSec: number; midi: number };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r: () => number) { const u = Math.max(r(), 1e-12), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** Контур: мелодия из нот по 0.3–1.2 с, база C#3, шаги ±2 пт. */
function makeContour(seed: number, durSec = 30): { truth: Truth[]; pcm: Float32Array } {
  const r = rng(seed);
  const truth: Truth[] = [];
  let t = 0.3;
  while (t < durSec - 0.5) {
    const len = 0.3 + r() * 0.9;
    const midi = 49 + Math.round(gauss(r) * 3);
    truth.push({ startSec: t, endSec: t + len, midi });
    t += len + (r() < 0.15 ? 0.12 + r() * 0.2 : 0.02); // короткие паузы
  }
  const n = Math.floor(durSec * SR);
  const pcm = new Float32Array(n);
  for (const note of truth) {
    const hz = 440 * Math.pow(2, (note.midi - 69) / 12);
    const a = Math.floor(note.startSec * SR), b = Math.min(n, Math.floor(note.endSec * SR));
    // ⚠️ вибрато — через НАКОПЛЕНИЕ ФАЗЫ. Если писать sin(2π·f·(1+ε·sin)·t),
    // множитель перед t даёт мгновенную частоту с выбросом ε·ω·t ≈ 1 полутон —
    // это FM-артефакт стенда, а не свойство движка (поймано при отладке 17.11).
    let phase = 0;
    const inton = (1 + (25 / 1200) * gauss(r));           // медленная интонация ноты, σ≈25 ¢
    for (let i = a; i < b; i++) {
      const tt = (i - a) / SR;
      const env = Math.min(1, tt / 0.03, (b - i) / (SR * 0.04));
      const vib = 1 + (35 / 1200) * Math.sin(2 * Math.PI * 5.5 * tt);   // ±35 ¢ @5.5 Гц
      phase += (2 * Math.PI * hz * vib * inton) / SR;
      pcm[i] += env * 0.30 * Math.sin(phase);
    }
  }
  return { truth, pcm };
}

/** Прогон PCM кадрами и сегментация тремя способами. */
function runSeg(pcm: Float32Array, mode: 'legacy' | '70/2/4' | '60/3'): SegmentedNote[] {
  // прод-детектор, а не ручная копия: стенд должен мерить то же, что корабль
  const frames: { timeSec: number; midi: number | null; depth: number; amb: number }[] = [];
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const d = detectFrameMidi(pcm.subarray(off, off + FRAME), SR);
    frames.push({ timeSec: (off + FRAME / 2) / SR, midi: d.midi, depth: d.depth, amb: d.amb });
  }
  const stab = stabilizeFrames(frames);
  if (mode === 'legacy') {return framesToNotes(stab, 0.12) as SegmentedNote[];}
  const [hyst, confirm, bridge] = mode === '70/2/4' ? [70, 2, 4] : [60, 3, 0];
  return segmentByHysteresis(stab, { hystCents: hyst, confirmFrames: confirm, bridgeFrames: bridge, minLenSec: 0.12 });
}

function score(truth: Truth[], got: SegmentedNote[]) {
  const cls = (m: number) => ((m % 12) + 12) % 12;
  const used = new Set<number>();
  let hitClass = 0, hitOct = 0; const onsets: number[] = [];
  for (const g of got) {
    let best = -1, bestOv = 0;
    truth.forEach((t, i) => {
      const ov = Math.min(g.endSec, t.endSec) - Math.max(g.startSec, t.startSec);
      if (ov > bestOv) { bestOv = ov; best = i; }
    });
    if (best >= 0 && bestOv >= 0.5 * Math.min(g.endSec - g.startSec, truth[best].endSec - truth[best].startSec)) {
      used.add(best);
      if (cls(g.midi) === cls(truth[best].midi)) { hitClass++; }
      if (g.midi === truth[best].midi) { hitOct++; }
      onsets.push(Math.abs(g.startSec - truth[best].startSec) * 1000);
    }
  }
  const recall = used.size / truth.length;
  const precision = got.length ? hitClass / got.length : 0;
  const octave = hitClass ? hitOct / hitClass : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const med = onsets.length ? onsets.slice().sort((a, b) => a - b)[Math.floor(onsets.length / 2)] : NaN;
  return { truth: truth.length, got: got.length, recall, precision, octave, f1, onsetMs: med };
}

for (const mode of ['legacy', '70/2/4', '60/3'] as const) {
  const rows = [] as ReturnType<typeof score>[];
  for (const seed of [11, 22, 33]) { const { truth, pcm } = makeContour(seed); rows.push(score(truth, runSeg(pcm, mode))); }
  const avg = (k: keyof ReturnType<typeof score>) => (rows.reduce((a, r) => a + (r[k] as number), 0) / rows.length);
  console.log(`${mode.padEnd(7)} recall ${(100 * avg('recall')).toFixed(1)}% · precision ${(100 * avg('precision')).toFixed(1)}% · octave ${(100 * avg('octave')).toFixed(1)}% · F1 ${avg('f1').toFixed(2)} · onset ${avg('onsetMs').toFixed(0)} мс · нот ${rows.map(r => r.got).join('/')} (истина ${rows[0].truth})`);
}
console.log('\nсинтетика: вибрато ±35 ¢ @5.5 Гц, интонация σ≈25 ¢ → это «Map5»-сценарий робастности');
