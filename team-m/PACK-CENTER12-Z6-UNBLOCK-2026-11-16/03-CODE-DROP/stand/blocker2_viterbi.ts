/**
 * БЛОКЕР §5.1 · верификация клейма-3 Соннета: «Viterbi не помог, на синтетике с октавными
 * скачками портит чистые ноты». Два режима:
 *
 *  Режим II (как реальный стем): на чистых нотах истинный дип ГЛУБЖЕ (вокальный спектр:
 *    геометрический спад гармоник + слабый шум), фантомы появляются только на ловушках.
 *    → λ-дилемма: малая λ держит фантомы, большая λ портит чистые кадры после истинных прыжков.
 *
 *  Режим I (цепочка фантомов): на идеальной пиле/отсутствии H1 фантомный дип глубже/равен
 *    и образует СКВОЗНУЮ цепочку (2τ ноты k+1 = октава ноты k) → путь с Δ=0 и лучшей
 *    эмиссией — Viterbi следует фантомам при любой λ (замер предыдущей версии батареи).
 *
 * Кандидаты Viterbi: топ-2 дипа ∪ толерантный пик (честно: истинная октава в состояниях,
 *    если её вообще видит какое-либо правило). Где дипа-альтернативы нет (рык) — не спасёт ничего.
 */
import { computeCmnd, parabolicTau, rms } from './yin-core.ts';

const SR = 44100, N = 2048, hop = 1024, FMIN = 65.4, FMAX = 1046.5;
const tauMin = Math.max(2, Math.floor(SR / FMAX) - 2);
const tauMax = Math.min(Math.floor(SR / FMIN), N - 1);
const FRAME_MS = (hop / SR) * 1000;
const NOTE_LEN = 0.65;

let seedState = 987654321 >>> 0;
function lcg(): number {
  seedState = (Math.imul(seedState, 1664525) + 1013904223) >>> 0;
  return ((seedState >>> 8) / 16777216) * 2 - 1;
}

type Kind = 'vocal' | 'saw' | 'noH1' | 'growl' | 'hoarse' | 'diplo';
interface NoteSpec { midi: number; kind: Kind; }

const MELODY_A: NoteSpec[] = [
  { midi: 60, kind: 'vocal' }, { midi: 72, kind: 'vocal' }, { midi: 67, kind: 'vocal' }, { midi: 79, kind: 'vocal' },
  { midi: 69, kind: 'vocal' }, { midi: 57, kind: 'vocal' }, { midi: 74, kind: 'vocal' }, { midi: 62, kind: 'vocal' },
  { midi: 65, kind: 'vocal' }, { midi: 77, kind: 'vocal' }, { midi: 64, kind: 'vocal' }, { midi: 76, kind: 'vocal' },
  { midi: 60, kind: 'vocal' },
];
const MELODY_B: NoteSpec[] = [
  { midi: 60, kind: 'vocal' }, { midi: 72, kind: 'vocal' }, { midi: 67, kind: 'growl' }, { midi: 79, kind: 'vocal' },
  { midi: 69, kind: 'hoarse' }, { midi: 57, kind: 'vocal' }, { midi: 74, kind: 'noH1' }, { midi: 62, kind: 'diplo' },
  { midi: 65, kind: 'vocal' }, { midi: 77, kind: 'hoarse' }, { midi: 64, kind: 'vocal' }, { midi: 76, kind: 'growl' },
  { midi: 60, kind: 'vocal' },
];
const MELODY_SAW: NoteSpec[] = MELODY_A.map(n => ({ midi: n.midi, kind: 'saw' as Kind }));

/**
 * Генератор с фазовым накоплением: φ1 += 2π·f0·(1+vib+j)/SR; гармоника k = sin(k·φ1).
 * j — AR(1)-джиттер периода (σ≈0.7%, как живой голос): убивает точную периодичность
 * на 2τ (накопление ошибки за два цикла), сохраняя на τ. БЕЗ джиттера (ideal=true)
 * остаётся режим I: идеальная пила с равноглубокими дипами τ/2τ.
 */
function genMelody(specs: NoteSpec[], ideal = false): Float32Array {
  const totalSamples = Math.floor(specs.length * NOTE_LEN * SR);
  const x = new Float32Array(totalSamples);
  let phi1 = 0, j = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SR;
    const spec = specs[Math.min(specs.length - 1, Math.floor(t / NOTE_LEN))];
    const f0 = 440 * Math.pow(2, (spec.midi - 69) / 12);
    const vib = Math.pow(2, (6 * Math.sin(2 * Math.PI * 5.5 * t)) / 1200);
    if (!ideal) j = j * 0.99 + lcg() * 0.001; // AR(1), σ ≈ 0.7%
    phi1 += (2 * Math.PI * f0 * vib * (1 + j)) / SR;
    let v = 0;
    const cyc = Math.floor(phi1 / (2 * Math.PI)); // номер цикла — для диплофонии
    for (let k = 1; k <= 8; k++) {
      const amp = spec.kind === 'saw' ? 0.4 / k : 0.4 * Math.pow(0.8, k - 1); // пила = 1/k; вокал = геометрия
      const a0 = (spec.kind === 'noH1' && k === 1) ? 0.05 * amp : amp;
      // диплофония: амплитуда чередуется по циклам 0.35/0.65 → истинный период 2T,
      // субгармоники f0/2, 1.5f0, 2.5f0 присутствуют физически (как на кадрах рыка стема)
      const a = spec.kind === 'diplo' ? a0 * (cyc % 2 === 0 ? 0.35 : 0.65) : a0;
      if (f0 * vib * k > SR / 2 - 2000) break;
      v += a * Math.sin(k * phi1);
    }
    if (spec.kind === 'growl') v += lcg() * 0.35 * Math.pow(10, -6 / 20);
    if (spec.kind === 'hoarse') v += lcg() * 0.4 * Math.pow(10, -12 / 20);
    if (spec.kind === 'vocal' || spec.kind === 'noH1') v += lcg() * 0.4 * Math.pow(10, -24 / 20);
    x[i] = v;
  }
  return x;
}

interface Cand { f0: number; depth: number; }
interface FrameObs { i: number; t: number; gtMidi: number; noteIdx: number; kind: Kind; cands: Cand[]; rawArgmin: number; }

function observe(x: Float32Array, specs: NoteSpec[]): { frames: FrameObs[]; noteBoundaries: { noteIdx: number; t: number; trueOctaveJump: boolean }[] } {
  const frames: FrameObs[] = [];
  const total = Math.floor((x.length - N) / hop);
  for (let i = 0; i <= total; i++) {
    const t = (i * hop) / SR;
    const noteIdx = Math.min(specs.length - 1, Math.floor(t / NOTE_LEN));
    const frame = x.subarray(i * hop, i * hop + N);
    if (rms(frame) <= 0.012) continue;
    const { cmnd } = computeCmnd(frame, tauMax, 1);
    let bt = tauMin;
    for (let tau = tauMin; tau <= tauMax; tau++) if (cmnd[tau] < cmnd[bt]) bt = tau;
    const depthMin = cmnd[bt];
    // толерантный пик: первый лок. мин в допуске +0.10
    let tol = bt;
    for (let tau = tauMin + 1; tau < tauMax; tau++) {
      if (cmnd[tau] <= depthMin + 0.1 && cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]) { tol = tau; break; }
    }
    const dips: { tau: number; depth: number }[] = [];
    for (let tau = tauMin + 1; tau < tauMax; tau++) {
      if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < 1) dips.push({ tau, depth: cmnd[tau] });
    }
    dips.sort((a, b) => a.depth - b.depth);
    const chosen: Cand[] = [];
    for (const d of [...dips.slice(0, 2), { tau: tol, depth: cmnd[tol] }]) {
      const f0 = SR / parabolicTau(cmnd, d.tau);
      if (!chosen.some(c => Math.abs(69 + 12 * Math.log2(c.f0 / f0)) < 0.5)) chosen.push({ f0, depth: d.depth });
    }
    frames.push({ i, t, gtMidi: specs[noteIdx].midi, noteIdx, kind: specs[noteIdx].kind, cands: chosen, rawArgmin: SR / parabolicTau(cmnd, bt) });
  }
  const noteBoundaries: { noteIdx: number; t: number; trueOctaveJump: boolean }[] = [];
  for (let k = 1; k < specs.length; k++) {
    const d = Math.abs(specs[k].midi - specs[k - 1].midi);
    noteBoundaries.push({ noteIdx: k, t: k * NOTE_LEN, trueOctaveJump: d >= 11 && d <= 13 });
  }
  return { frames, noteBoundaries };
}

const midiOf = (f: number) => 69 + 12 * Math.log2(f / 440);

function viterbi(frames: FrameObs[], lambdaOct: number, wGlide = 0.02): number[] {
  const n = frames.length;
  const cost: number[][] = frames.map(f => f.cands.map(() => Infinity));
  const back: number[][] = frames.map(f => f.cands.map(() => -1));
  for (let s = 0; s < frames[0].cands.length; s++) cost[0][s] = frames[0].cands[s].depth;
  for (let i = 1; i < n; i++) {
    for (let s = 0; s < frames[i].cands.length; s++) {
      const m2 = midiOf(frames[i].cands[s].f0);
      let best = Infinity, bestS = -1;
      for (let p = 0; p < frames[i - 1].cands.length; p++) {
        const dSt = Math.abs(m2 - midiOf(frames[i - 1].cands[p].f0));
        const tr = wGlide * dSt + (dSt >= 11 && dSt <= 13 ? lambdaOct : 0);
        const c = cost[i - 1][p] + tr + frames[i].cands[s].depth;
        if (c < best) { best = c; bestS = p; }
      }
      cost[i][s] = best; back[i][s] = bestS;
    }
  }
  const path: number[] = new Array(n).fill(0);
  let s = 0;
  for (let k = 1; k < frames[n - 1].cands.length; k++) if (cost[n - 1][k] < cost[n - 1][s]) s = k;
  for (let i = n - 1; i >= 0; i--) { path[i] = s; s = back[i][s] >= 0 ? back[i][s] : 0; }
  return path.map((si, i) => midiOf(frames[i].cands[si]?.f0 ?? 0));
}

function metrics(frames: FrameObs[], vMidi: number[], label: string) {
  let phantomNotes: string[] = [];
  for (let k = 0; k < 13; k++) {
    const idx: number[] = [];
    frames.forEach((f, i) => { if (f.noteIdx === k) idx.push(i); });
    const bad = idx.filter(i => Math.abs(vMidi[i] - frames[i].gtMidi) >= 11).length;
    if (idx.length > 0 && bad / idx.length >= 0.5) phantomNotes.push(k + ':' + frames[idx[0]].kind);
  }
  let steady = 0, steadyWrong = 0, after = 0, afterWrong = 0;
  const locks: number[] = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const inNoteMs = (f.t - f.noteIdx * NOTE_LEN) * 1000;
    const err = Math.abs(vMidi[i] - f.gtMidi);
    const prevMidi = f.noteIdx > 0 ? specs0[f.noteIdx - 1].midi : f.gtMidi;
    const isAfterTrueJump = f.noteIdx > 0 && Math.abs(specs0[f.noteIdx].midi - prevMidi) >= 11;
    if (inNoteMs >= 150) { steady++; if (err >= 1) steadyWrong++; }
    if (isAfterTrueJump && inNoteMs <= 300) { after++; if (err >= 1) afterWrong++; }
  }
  for (let k = 1; k < 13; k++) {
    const d = Math.abs(specs0[k].midi - specs0[k - 1].midi);
    if (!(d >= 11 && d <= 13)) continue;
    let lock = 999;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (f.noteIdx === k && (f.t - k * NOTE_LEN) * 1000 >= 0 && Math.abs(vMidi[i] - f.gtMidi) < 1) { lock = (f.t - k * NOTE_LEN) * 1000; break; }
    }
    locks.push(lock);
  }
  const med = (a: number[]) => { const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
  console.log(
    `${label}: фантомнот=${phantomNotes.length}/13${phantomNotes.length ? ' [' + phantomNotes.join(',') + ']' : ''}` +
    ` | чистые≠GT=${(100 * steadyWrong / Math.max(1, steady)).toFixed(1)}%` +
    ` | 0-300мс после истинного прыжка ≠GT=${(100 * afterWrong / Math.max(1, after)).toFixed(1)}%` +
    ` | лок p50=${med(locks).toFixed(0)}мс`
  );
}

let specs0: NoteSpec[];

console.log('=== КЛЕЙМ-3: Viterbi-дилемма ===');
console.log('мелодия 13 нот × 0.65с, истинные октавные прыжки на 6 границах, кадр ' + FRAME_MS.toFixed(1) + ' мс');
console.log('эмиссия = depth(CMND); переход = 0.02·|Δst| + λ_oct·[октава]; кандидаты: топ-2 дипа ∪ толерантный пик');
console.log('');

for (const [melName, specs] of [
  ['A: чистый вокал (джиттер 0.7%)', MELODY_A],
  ['B: вокал + ловушки (рык/хрип/noH1/диплофония)', MELODY_B],
  ['S: идеальная пила без джиттера (режим I — цепочка фантомов)', MELODY_SAW],
] as [string, NoteSpec[]][]) {
  const x = genMelody(specs, melName.startsWith('S'));
  specs0 = specs;
  const { frames } = observe(x, specs);
  console.log('--- ' + melName + ' (кадров ' + frames.length + ') ---');
  metrics(frames, frames.map(f => midiOf(f.rawArgmin)), '  сырой argmin   ');
  for (const lam of [0, 0.2, 0.5, 1, 2, 5, 10, 20, 40]) {
    metrics(frames, viterbi(frames, lam), '  λ_oct=' + String(lam).padStart(4) + '   ');
  }
  console.log('');
}
