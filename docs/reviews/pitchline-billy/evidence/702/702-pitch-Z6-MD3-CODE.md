# 702-pitch-Z6-MD3-CODE · контейнер (ядро пески байт-в-байт + стенд блокера Центр_12 + выводы)

# Распаковка: python3 unpack_z6.py (скрипт — в MD1). Каталог z6/stand — runnable (Node >= 22).
# stand/yin-core.ts НЕ модифицировать (канон); стем-секции blocker1/blocker3 ждут бинарный stem_real.raw — его в пакете НЕТ.

===== FILE: stand/yin-core.ts | bytes: 2412 | nl: yes | sha256: 1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc =====
/**
 * 702 · песок · порт канона из 702-pitch-FINAL/prototype/src/detectors/yin-core.ts.
 * Отличия от прототипа: D-17-B (d(τ) всегда от τ=1; tauMin — только граница
 * поиска) и floor₀ = 1e-4 (P2 канона). Всё остальное байт-в-байт.
 */

export interface YinFrame {
  /** cumulative mean normalized difference d'(tau), index = tau */
  cmnd: Float32Array;
  tauMin: number;
  tauMax: number;
}

const FLOOR_0 = 1e-4;

export function computeCmnd(frame: Float32Array, tauMax: number, tauMin = 1): YinFrame {
  const N = frame.length;
  const T = Math.min(tauMax, N - 1);
  const d = new Float32Array(T + 1);
  const W = N - T;
  // D-17-B: d(τ) считаем ВСЕГДА от τ=1. tauMin — только граница поиска,
  // а не граница накопления (иначе кумулятив идёт по нулям → не-CMND).
  for (let tau = 1; tau <= T; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = frame[i] - frame[i + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  const cmnd = new Float32Array(T + 1);
  let run = 0;
  cmnd[0] = 1;
  for (let tau = 1; tau <= T; tau++) {
    const safe = Math.max(d[tau], FLOOR_0);
    run += safe;
    cmnd[tau] = run > 0 ? (safe * tau) / run : 1;
  }
  return { cmnd, tauMin, tauMax: T };
}

/** parabolic refinement around integer tau using cmnd values */
export function parabolicTau(cmnd: Float32Array, tau: number): number {
  if (tau <= 1 || tau >= cmnd.length - 1) {return tau;}
  const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
  const denom = 2 * (2 * s1 - s2 - s0);
  if (denom === 0) {return tau;}
  const delta = (s2 - s0) / denom;
  return tau + Math.max(-1, Math.min(1, delta));
}

/** all local minima of CMND below maxDepth, sorted by tau ascending */
export function allDips(cmnd: Float32Array, tauMin: number, tauMax: number, maxDepth = 1.0): number[] {
  const dips: number[] = [];
  for (let tau = Math.max(2, tauMin + 1); tau < tauMax; tau++) {
    if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < maxDepth) {
      dips.push(tau);
    }
  }
  return dips;
}

export function rms(frame: Float32Array): number {
  let s = 0;
  for (let i = 0; i < frame.length; i++) {s += frame[i] * frame[i];}
  return Math.sqrt(s / frame.length);
}
===== END FILE: stand/yin-core.ts =====
===== FILE: stand/blocker1_stats.ts | bytes: 9009 | nl: yes | sha256: d252853fb8ed56e66890ef98ec4eac471a23acc6c0138d8426a338cee372bccd =====
/**
 * БЛОКЕР §5.1 (F13) · верификация промежуточного вывода Соннета (16.11, текст без артефактов).
 * Клейм-1 (уже в my variants): толерантный пик даёт те же прыжки, что сырой argmin — 21=21 во всех 4 вариантах.
 * Клейм-2 (этот прогон): «дебаунс пустой — ноты после скачка живут 139–766 мс при пороге 70 мс».
 *   Замеряю длительности пре/пост-нот всех прыжков в моей tol-цепочке (210 нот) и в их real-notes.json (216 нот, 30 прыжков).
 *   Свип порога дебаунса: сколько прыжков он бы погасил.
 * Клейм-диагност: дип-структура CMND на прыжковых нотах — глубина пика, τ/2±3, 2τ, amb=second/best.
 */
import { computeCmnd, parabolicTau, rms } from './yin-core.ts';
import { readFileSync } from 'node:fs';

const raw = readFileSync('../f13-audit/stem_real.raw');
const x = new Float32Array(raw.length / 2);
for (let i = 0; i < x.length; i++) x[i] = raw.readInt16LE(i * 2) / 32768;
const SR = 44100, N = 2048, hop = 1024, FMIN = 65.4, FMAX = 1046.5;
const tauMin = Math.max(2, Math.floor(SR / FMAX) - 2);
const tauMax = Math.min(Math.floor(SR / FMIN), N - 1);
const FRAME_MS = (hop / SR) * 1000; // 23.22 мс; 3 кадра = 69.7 мс ≈ «70 мс»
const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const midiToName = (m: number) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

interface Note {
  startSec: number; endSec: number; midi: number; depth: number;
  pickHz: number; amb: number; halfDepth: number; dblDepth: number;
  nFrames: number;
}

// tol-цепочка (мій вариант midi=tol gate=tol из stem_v2) + диагностика дипов
const notes: Note[] = [];
let run: { midi: number; depths: number[]; picks: number[]; ambs: number[]; halves: number[]; dbls: number[]; iStart: number; iLast: number } | null = null;
const flush = () => {
  if (!run) return;
  const s = (run.iStart * hop) / SR, e = ((run.iLast + 1) * hop) / SR;
  if (e - s >= 0.12) {
    const med = (a: number[]) => { const t = a.slice().sort((p, q) => p - q); return t[Math.floor(t.length / 2)]; };
    notes.push({
      startSec: +s.toFixed(3), endSec: +e.toFixed(3), midi: run.midi,
      depth: +med(run.depths).toFixed(3), pickHz: +med(run.picks).toFixed(1),
      amb: +med(run.ambs).toFixed(3), halfDepth: +med(run.halves).toFixed(3), dblDepth: +med(run.dbls).toFixed(3),
      nFrames: run.depths.length,
    });
  }
  run = null;
};
const total = Math.floor((x.length - N) / hop);
for (let i = 0; i <= total; i++) {
  const frame = x.subarray(i * hop, i * hop + N);
  const r = rms(frame);
  if (r <= 0.012) { if (run) flush(); continue; }
  const { cmnd } = computeCmnd(frame, tauMax, 1);
  let bt = tauMin;
  for (let tau = tauMin; tau <= tauMax; tau++) if (cmnd[tau] < cmnd[bt]) bt = tau;
  const depthMin = cmnd[bt];
  let pick = bt;
  for (let tau = tauMin + 1; tau < tauMax; tau++) {
    if (cmnd[tau] <= depthMin + 0.1 && cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]) { pick = tau; break; }
  }
  const tolDepth = cmnd[pick];
  if (tolDepth > 0.8) { if (run) flush(); continue; }
  // дип-диагностика кадра: второй дип по глубине + полулаг + двойной лаг
  const dips: { tau: number; depth: number }[] = [];
  for (let tau = tauMin + 1; tau < tauMax; tau++) {
    if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < 1) dips.push({ tau, depth: cmnd[tau] });
  }
  const sorted = dips.slice().sort((a, b) => a.depth - b.depth);
  const best = sorted[0], second = sorted[1];
  const amb = best && second ? second.depth / best.depth : 99;
  let halfMin = 99;
  for (let t = Math.max(2, Math.round(pick / 2) - 3); t <= Math.min(cmnd.length - 2, Math.round(pick / 2) + 3); t++) halfMin = Math.min(halfMin, cmnd[t]);
  const dbl = cmnd[Math.min(cmnd.length - 1, pick * 2)];
  const f0 = SR / parabolicTau(cmnd, pick);
  const midi = Math.round(69 + 12 * Math.log2(f0 / 440));
  if (run && run.midi === midi) { run.depths.push(tolDepth); run.picks.push(f0); run.ambs.push(amb); run.halves.push(halfMin); run.dbls.push(dbl); run.iLast = i; }
  else { if (run) flush(); run = { midi, depths: [tolDepth], picks: [f0], ambs: [amb], halves: [halfMin], dbls: [dbl], iStart: i, iLast: i }; }
}
if (run) flush();

// ===== прыжки в моей цепочке
const myJumps: { idx: number; t: number; from: string; to: string; dSt: number; postMs: number; preMs: number; postNote: Note; preNote: Note }[] = [];
for (let k = 1; k < notes.length; k++) {
  const d = Math.abs(notes[k].midi - notes[k - 1].midi);
  if (d >= 11) myJumps.push({
    idx: k, t: notes[k].startSec,
    from: midiToName(notes[k - 1].midi), to: midiToName(notes[k].midi), dSt: d,
    postMs: (notes[k].endSec - notes[k].startSec) * 1000,
    preMs: (notes[k - 1].endSec - notes[k - 1].startSec) * 1000,
    postNote: notes[k], preNote: notes[k - 1],
  });
}
const postAll = myJumps.map(j => j.postMs).sort((a, b) => a - b);
const med = (a: number[]) => a[Math.floor(a.length / 2)];

console.log('=== КЛЕЙМ-2: моя tol-цепочка (notes=' + notes.length + ', jumps=' + myJumps.length + ') ===');
console.log('frameMs=' + FRAME_MS.toFixed(1) + ' → 3 кадра = ' + (FRAME_MS * 3).toFixed(1) + ' мс («порог 70 мс»)');
console.log('пост-ноты после прыжка, мс: min=' + postAll[0].toFixed(0) + ' p50=' + med(postAll).toFixed(0) + ' max=' + postAll[postAll.length - 1].toFixed(0));
console.log('');
console.log('# | t(с) | прыжок | Δst | пост,мс | пре,мс | pickHz | depth | τ/2 | 2τ | amb');
myJumps.forEach((j, n) => {
  console.log(
    String(n + 1).padStart(2) + ' | ' + j.t.toFixed(1).padStart(6) + ' | ' + (j.from + '→' + j.to).padEnd(9) + ' | ' + String(j.dSt).padStart(2) + ' | ' +
    String(j.postMs.toFixed(0)).padStart(7) + ' | ' + String(j.preMs.toFixed(0)).padStart(7) + ' | ' +
    String(j.postNote.pickHz).padStart(6) + ' | ' + String(j.postNote.depth).padStart(5) + ' | ' +
    String(j.postNote.halfDepth).padStart(5) + ' | ' + String(j.postNote.dblDepth).padStart(4) + ' | ' + String(j.postNote.amb).padStart(5)
  );
});
console.log('');
console.log('их клейм: 139–766 мс; мой замер: ' + postAll.map(v => v.toFixed(0)).join(', '));

// ===== свип порога дебаунса (погашено прыжков при «нота-короче-порога-поглощается»)
console.log('');
console.log('=== свип дебаунса (погашенных прыжков от порога) ===');
for (const th of [69.7, 100, 139, 150, 200, 300, 500, 766, 900, 1200]) {
  const killed = myJumps.filter(j => j.postMs < th).length;
  console.log('порог ' + String(th).padStart(5) + ' мс → погашено ' + killed + '/' + myJumps.length + ' прыжков');
}

// ===== их цепочка (real-notes.json, 216 нот, клейм 30 прыжков)
const their = JSON.parse(readFileSync('../f13/PACK-CENTER12-SONNET-2026-11-16/data/real/real-notes.json', 'utf8'));
const tn: Note[] = their.notes.map((n: any) => ({
  startSec: n.startSec, endSec: n.endSec, midi: n.midi, depth: n.depth,
  pickHz: 0, amb: 0, halfDepth: 0, dblDepth: 0, nFrames: 0,
}));
const theirJumps: { t: number; from: string; to: string; postMs: number }[] = [];
for (let k = 1; k < tn.length; k++) {
  if (Math.abs(tn[k].midi - tn[k - 1].midi) >= 11) theirJumps.push({
    t: tn[k].startSec, from: midiToName(tn[k - 1].midi), to: midiToName(tn[k].midi),
    postMs: (tn[k].endSec - tn[k].startSec) * 1000,
  });
}
const theirPost = theirJumps.map(j => j.postMs).sort((a, b) => a - b);
console.log('');
console.log('=== их цепочка: notes=' + tn.length + ', jumps=' + theirJumps.length + ' ===');
console.log('пост-ноты, мс: min=' + theirPost[0].toFixed(0) + ' p50=' + med(theirPost).toFixed(0) + ' max=' + theirPost[theirPost.length - 1].toFixed(0));
console.log('меньше 70 мс: ' + theirJumps.filter(j => j.postMs < 70).length + '; меньше 139: ' + theirJumps.filter(j => j.postMs < 139).length);
console.log('распределение: ' + theirPost.map(v => v.toFixed(0)).join(', '));

// ===== агрегат по клейму-2
console.log('');
console.log('=== ВЫВОД ПО КЛЕЙМУ-2 ===');
const empty70 = myJumps.filter(j => j.postMs < 69.7).length;
console.log('моя цепочка: прыжков с пост-нотой < 3 кадров (69.7 мс): ' + empty70 + ' из ' + myJumps.length +
  ' → дебаунс N=3 не гасит ни один прыжок ' + (empty70 === 0 ? '(«пустой» — ПОДТВЕРЖДЕНО)' : '(не пустой — клейм НЕ подтверждён)'));
===== END FILE: stand/blocker1_stats.ts =====
===== FILE: stand/blocker2_viterbi.ts | bytes: 11879 | nl: yes | sha256: 2b5c8869b83348740a37be9dcaeb233ceea55da2c257219f80ab090f5b186186 =====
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
===== END FILE: stand/blocker2_viterbi.ts =====
===== FILE: stand/blocker3_judge.ts | bytes: 22395 | nl: yes | sha256: b4facec8cd1b8bd4162945396459b2ee347f777f3179df1513ab6d0771319327 =====
/**
 * СУДЬЯ ОКТАВЫ v6 (локально-пиковые зонды) · спектральный арбитр слоя будущих нот (блокер §5.1 F13).
 *
 * Тест присутствия партиала — ЛОКАЛЬНЫЙ ПИК, а не «над шумовым полом»: амплитуда зонда f
 * должна превышать обе соседние пробы f±45 Гц (максимум по ±50¢-офсетам — вибрато/джиттер).
 * Утечка окна (sidelobe-склон сильного соседнего пика) монотонна — тест не проходит; истинный
 * партиал — локальный максимум — проходит. Это иммунитет к утечке BY CONSTRUCTION: версии
 * v2–v5 гробились на скэрте (Ханн −31 дБ, потом и BH-склон внутри ±50¢).
 *
 * Дискриминатор октавы (P — пик движка, нотные медианы):
 *   odd(P)  = max-presence {P, 3P, 5P, 7P}  — нечётные P («P — фундаменталь?»)
 *   even(P) = max-presence {2P, 4P, 6P, 8P} — чётные P (≈ ряд 2P)
 *   half(P) = max-presence {P/2, 1.5P, 2.5P} — нечётные P/2 («P/2 — фундаменталь?»)
 * Вердикты: up (нечётные мертвы при живых чётных → P — суб-октавный фантом, истина 2P);
 * down (ряд P/2 доминирует ≥ M2); amb (обе серии живы — диплофония/фрай, НЕ форсировать, F13 Q2);
 * keep (чистая нота: суб-октавная серия мертва).
 * + КОНТЕКСТ-ПРИВЯЗКА (display, не коррекция): короткая (<300мс) нота, зажатая между соседями
 *   одной высоты при |Δprev|=12 → показывать октаву соседа (гасит seesaw D#4↔D#3).
 */
import { computeCmnd, parabolicTau, rms } from './yin-core.ts';
import { readFileSync } from 'node:fs';

const SR = 44100, N = 2048, FMIN = 65.4, FMAX = 1046.5;
const tauMin = Math.max(2, Math.floor(SR / FMAX) - 2);
const tauMax = Math.min(Math.floor(SR / FMIN), N - 1);
const PRES = 4, M2 = 8, DEAD = 2; // дБ (шкала локально-пикового теста)
const FLO = 55, FHI = 4200;
const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const midiToName = (m: number) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const midiOf = (f: number) => 69 + 12 * Math.log2(f / 440);
const f0Of = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let seedState = 987654321 >>> 0;
function lcg(): number {
  seedState = (Math.imul(seedState, 1664525) + 1013904223) >>> 0;
  return ((seedState >>> 8) / 16777216) * 2 - 1;
}

// ---------------- зонд ----------------
const WIN = new Float32Array(N); // Blackman-Harris 4-term
for (let i = 0; i < N; i++) {
  const a0 = 0.35875, a1 = 0.48829, a2 = 0.14128, a3 = 0.01168;
  WIN[i] = a0 - a1 * Math.cos((2 * Math.PI * i) / (N - 1)) + a2 * Math.cos((4 * Math.PI * i) / (N - 1)) - a3 * Math.cos((6 * Math.PI * i) / (N - 1));
}
const WIN_SUM = WIN.reduce((a, b) => a + b, 0);
const OFFS = [Math.pow(2, -50 / 1200), Math.pow(2, -25 / 1200), 1, Math.pow(2, 25 / 1200), Math.pow(2, 50 / 1200)];

function probeAmp(frame: Float32Array, f: number): number {
  const dphi = (2 * Math.PI * f) / SR;
  const c = Math.cos(dphi), s = Math.sin(dphi);
  let cr = 1, ci = 0, re = 0, im = 0;
  for (let i = 0; i < N; i++) {
    re += frame[i] * WIN[i] * cr;
    im -= frame[i] * WIN[i] * ci;
    const nr = cr * c + ci * s, ni = ci * c - cr * s;
    cr = nr; ci = ni;
  }
  return (2 * Math.hypot(re, im)) / WIN_SUM;
}

/** присутствие партиала f (дБ): локальный пик над соседними пробами ±45 Гц; max по ±50¢ офсетам */
function presenceDb(frame: Float32Array, f: number): number {
  let best = -Infinity;
  for (const o of OFFS) {
    const g = f * o;
    const a = probeAmp(frame, g);
    const side = Math.max(
      probeAmp(frame, Math.max(g - 45, 1)),
      probeAmp(frame, Math.min(g + 45, SR / 2 - 1)),
    );
    const p = 20 * Math.log10((a + 1e-12) / (side + 1e-12));
    if (p > best) best = p;
  }
  return best;
}
const med = (a: number[]) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

/** max-presence серии (нечётные/чётные/суб-октава) для кандидата P */
function seriesSNR(frame: Float32Array, P: number): { oddSelf: number; evenSelf: number; halfOdd: number } {
  const mx = (fs: number[]) => {
    const inBand = fs.filter(f => f >= FLO && f <= FHI);
    if (inBand.length < 2) return -Infinity;
    return Math.max(...inBand.map(f => presenceDb(frame, f)));
  };
  return {
    oddSelf: mx([P, 3 * P, 5 * P, 7 * P]),
    evenSelf: mx([2 * P, 4 * P, 6 * P, 8 * P]),
    halfOdd: mx([P / 2, 1.5 * P, 2.5 * P, 3.5 * P]),
  };
}

type Verdict = 'keep' | 'up' | 'down' | 'amb';
function decideV6(oddSelf: number, evenSelf: number, halfOdd: number): Verdict {
  // up: нечётные P мертвы (≤ DEAD) при живой структуре чётных → P — суб-октавный фантом 2P
  if (isFinite(evenSelf) && isFinite(oddSelf) && oddSelf < DEAD && evenSelf >= oddSelf + M2) return 'up';
  // down: суб-октавная серия доминирует ≥ M2 → истина P/2
  if (isFinite(halfOdd) && isFinite(oddSelf) && halfOdd - oddSelf >= M2) return 'down';
  // amb: обе серии живы (диплофония/фрай) — НЕ форсировать (F13 Q2)
  if (isFinite(halfOdd) && isFinite(oddSelf) && halfOdd >= PRES && oddSelf >= PRES && halfOdd - oddSelf < M2) return 'amb';
  return 'keep';
}

// ---------------- генераторы ----------------
type Kind = 'tone' | 'toneH2' | 'saw' | 'hoarse' | 'growl' | 'diplo' | 'noH1' | 'missingF0' | 'bassMix' | 'evenOnly';
function genCase(kind: Kind, f0: number, seconds: number): Float32Array {
  const n = Math.floor(seconds * SR);
  const x = new Float32Array(n);
  let phi1 = 0, j = 0;
  for (let i = 0; i < n; i++) {
    j = j * 0.99 + lcg() * 0.001;
    phi1 += (2 * Math.PI * f0 * (1 + j)) / SR;
    const cyc = Math.floor(phi1 / (2 * Math.PI));
    let v = 0;
    for (let k = 1; k <= 8; k++) {
      let a: number;
      if (kind === 'saw' || kind === 'growl' || kind === 'diplo') a = 0.4 / k;
      else a = 0.4 * Math.pow(0.8, k - 1);
      if ((kind === 'noH1' || kind === 'missingF0') && k === 1) a = kind === 'noH1' ? 0.05 * a : 0;
      if (kind === 'evenOnly' && k % 2 === 1) a = 0;
      if (kind === 'toneH2' && k > 2) a = 0;
      if (kind === 'tone' && k > 1) a = 0;
      if (kind === 'diplo') a *= cyc % 2 === 0 ? 0.35 : 0.65;
      v += a * Math.sin(k * phi1);
    }
    if (kind === 'hoarse') v += lcg() * 0.4 * Math.pow(10, -12 / 20);
    if (kind === 'growl') v += lcg() * 0.35 * Math.pow(10, -6 / 20);
    x[i] = v;
  }
  if (kind === 'bassMix') {
    for (let i = 0; i < n; i++) x[i] = 0.3 * Math.sin((2 * Math.PI * 110 * i) / SR) + 0.3 * Math.sin((2 * Math.PI * 440 * i) / SR);
  }
  return x;
}

// ---------------- движок + цепочки (канон F13: θ 0.8 на пике своей цепочки) ----------------
interface FrameData { i: number; tolP: number; rawP: number; tolDepth: number; rawDepth: number; frame: Float32Array; }
function engineFrames(x: Float32Array, hop: number): FrameData[] {
  const out: FrameData[] = [];
  const total = Math.floor((x.length - N) / hop);
  for (let i = 0; i <= total; i++) {
    const frame = x.subarray(i * hop, i * hop + N);
    if (rms(frame) <= 0.012) continue;
    const { cmnd } = computeCmnd(frame, tauMax, 1);
    let bt = tauMin;
    for (let tau = tauMin; tau <= tauMax; tau++) if (cmnd[tau] < cmnd[bt]) bt = tau;
    const depthMin = cmnd[bt];
    let tol = bt;
    for (let tau = tauMin + 1; tau < tauMax; tau++) {
      if (cmnd[tau] <= depthMin + 0.1 && cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]) { tol = tau; break; }
    }
    out.push({
      i, tolP: SR / parabolicTau(cmnd, tol), rawP: SR / parabolicTau(cmnd, bt),
      tolDepth: cmnd[tol], rawDepth: cmnd[bt], frame: frame.slice(),
    });
  }
  return out;
}

interface NoteRec { startSec: number; endSec: number; midi: number; frames: FrameData[]; }
function buildChain(fds: FrameData[], pick: 'tol' | 'raw', hop: number): NoteRec[] {
  const notes: NoteRec[] = [];
  let run: { midi: number; frames: FrameData[]; iStart: number; iLast: number } | null = null;
  const flush = () => {
    if (!run) return;
    const s = (run.iStart * hop) / SR, e = ((run.iLast + 1) * hop) / SR;
    if (e - s >= 0.12) notes.push({ startSec: s, endSec: e, midi: run.midi, frames: run.frames });
    run = null;
  };
  for (const fd of fds) {
    const P = pick === 'tol' ? fd.tolP : fd.rawP;
    const depth = pick === 'tol' ? fd.tolDepth : fd.rawDepth;
    if (depth > 0.8) { if (run) flush(); continue; } // θ_win канон
    const midi = Math.round(midiOf(P));
    if (run && run.midi === midi) { run.frames.push(fd); run.iLast = fd.i; }
    else { if (run) flush(); run = { midi, frames: [fd], iStart: fd.i, iLast: fd.i }; }
  }
  if (run) flush();
  return notes;
}

interface JudgeRec { verdict: Verdict; oddSelf: number; evenSelf: number; halfOdd: number; correctedMidi: number; }
function judgeNote(note: NoteRec, pick: 'tol' | 'raw'): JudgeRec {
  const odds: number[] = [], evens: number[] = [], halves: number[] = [];
  for (const fd of note.frames) {
    const P = pick === 'tol' ? fd.tolP : fd.rawP;
    const s = seriesSNR(fd.frame, P);
    odds.push(s.oddSelf); evens.push(s.evenSelf); halves.push(s.halfOdd);
  }
  const oddSelf = med(odds), evenSelf = med(evens), halfOdd = med(halves);
  const v = decideV6(oddSelf, evenSelf, halfOdd);
  const corrected = v === 'up' ? note.midi + 12 : v === 'down' ? note.midi - 12 : note.midi;
  return {
    verdict: v,
    oddSelf: +oddSelf.toFixed(1), evenSelf: +evenSelf.toFixed(1), halfOdd: +halfOdd.toFixed(1),
    correctedMidi: corrected,
  };
}

// ============================ БАТАРЕЯ ============================
console.log('=== СУДЬЯ ОКТАВЫ v6 (локально-пиковые зонды) · батарея (220 Гц, джиттер 0.7%) ===');
const BATTERY: { kind: Kind; f0: number; gt: string; note: string }[] = [
  { kind: 'tone', f0: 220, gt: '220', note: 'чистый тон' },
  { kind: 'toneH2', f0: 220, gt: '220', note: 'тон+2-я гарм' },
  { kind: 'saw', f0: 220, gt: '220', note: 'пила (джиттер)' },
  { kind: 'hoarse', f0: 220, gt: '220', note: 'хрип −12дБ' },
  { kind: 'growl', f0: 220, gt: '220', note: 'рык: пила+шум−6дБ' },
  { kind: 'diplo', f0: 220, gt: '110 (период 2T)', note: 'диплофония 0.35/0.65' },
  { kind: 'evenOnly', f0: 220, gt: '440', note: 'чёт-доминанта H2/H4/H6' },
  { kind: 'noH1', f0: 220, gt: '220', note: 'H1=5%' },
  { kind: 'missingF0', f0: 220, gt: '220', note: 'H1=0 (гарм.2..8)' },
  { kind: 'bassMix', f0: 220, gt: '2 источника', note: 'бас110+голос440' },
  { kind: 'tone', f0: 110, gt: '110', note: 'грудной 110' },
];
const tCost0 = Date.now();
let costFrames = 0;
console.log('случай            | движок | odd(P) | even(P) | odd(P/2) | вердикт | GT');
for (const b of BATTERY) {
  const x = genCase(b.kind, b.f0, 1.5);
  const fds = engineFrames(x, 1024);
  const chain = buildChain(fds, 'tol', 1024);
  if (chain.length === 0) { console.log(b.note + ': нет нот'); continue; }
  const n = chain[0];
  const jr = judgeNote(n, 'tol');
  costFrames += n.frames.length;
  console.log(
    b.note.padEnd(18) + '| ' + (midiToName(n.midi) + '/' + n.midi).padEnd(7) + ' | ' +
    String(jr.oddSelf).padStart(6) + ' | ' + String(jr.evenSelf).padStart(7) + ' | ' + String(jr.halfOdd).padStart(8) + ' | ' +
    jr.verdict.padEnd(8) + '| ' + b.gt
  );
}
console.log('стоимость судьи: ' + ((Date.now() - tCost0) / Math.max(1, costFrames)).toFixed(2) + ' мс/кадр (батарея, вкл. CMND; ' + costFrames + ' кадров)');

// ============================ мелодии ============================
interface MNote { midi: number; kind: 'vocal' | 'growl' | 'diplo' | 'noH1' | 'hoarse' | 'saw'; }
function genMelody(specs: MNote[], noteLen: number): Float32Array {
  const total = Math.floor(specs.length * noteLen * SR);
  const x = new Float32Array(total);
  let phi1 = 0, j = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    const spec = specs[Math.min(specs.length - 1, Math.floor(t / noteLen))];
    const f0 = f0Of(spec.midi);
    const vib = Math.pow(2, (6 * Math.sin(2 * Math.PI * 5.5 * t)) / 1200);
    j = j * 0.99 + lcg() * 0.001;
    phi1 += (2 * Math.PI * f0 * vib * (1 + j)) / SR;
    const cyc = Math.floor(phi1 / (2 * Math.PI));
    let v = 0;
    for (let k = 1; k <= 8; k++) {
      const amp = spec.kind === 'saw' ? 0.4 / k : 0.4 * Math.pow(0.8, k - 1);
      let a = (spec.kind === 'noH1' && k === 1) ? 0.05 * amp : amp;
      if (spec.kind === 'diplo') a *= cyc % 2 === 0 ? 0.35 : 0.65;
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
function runMelody(name: string, specs: MNote[]) {
  const x = genMelody(specs, 0.65);
  const fds = engineFrames(x, 1024);
  const chain = buildChain(fds, 'tol', 1024);
  let corrected = 0, ambNotes = 0, wrongAfter = 0;
  const out: { s: number; midi: number; jm: number; v: Verdict }[] = [];
  for (const n of chain) {
    const jr = judgeNote(n, 'tol');
    out.push({ s: n.startSec, midi: n.midi, jm: jr.correctedMidi, v: jr.verdict });
    if (jr.verdict === 'up' || jr.verdict === 'down') corrected++;
    if (jr.verdict === 'amb') ambNotes++;
    const gtMidi = specs[Math.min(specs.length - 1, Math.floor((n.startSec + 0.3) / 0.65))].midi;
    if (Math.abs(jr.correctedMidi - gtMidi) >= 11) wrongAfter++;
  }
  let jumpsBefore = 0, jumpsAfter = 0;
  for (let k = 1; k < chain.length; k++) {
    if (Math.abs(chain[k].midi - chain[k - 1].midi) >= 11) jumpsBefore++;
    if (Math.abs(out[k].jm - out[k - 1].jm) >= 11) jumpsAfter++;
  }
  const trueJumps = specs.filter((s, i) => i > 0 && Math.abs(s.midi - specs[i - 1].midi) >= 11).length;
  console.log(name + ': нот=' + chain.length + ' | коррекций=' + corrected + ' | amb=' + ambNotes +
    ' | прыжков(≥11пт): до=' + jumpsBefore + ' после=' + jumpsAfter + ' | истинных в GT=' + trueJumps +
    ' | нот≠GT(≥11пт) после судьи=' + wrongAfter);
  for (const o of out.filter(o => o.v !== 'keep')) {
    console.log('   t=' + o.s.toFixed(2) + ' ' + midiToName(o.midi) + ' → ' + o.v + (o.v === 'up' || o.v === 'down' ? ' → ' + midiToName(o.jm) : ''));
  }
}
console.log('');
console.log('=== мелодии с истинными октавными прыжками (GT по построению) ===');
const MA: MNote[] = [60, 72, 67, 79, 69, 57, 74, 62, 65, 77, 64, 76, 60].map(m => ({ midi: m, kind: 'vocal' as const }));
runMelody('A чистый вокал  ', MA);
const MB: MNote[] = [
  { midi: 60, kind: 'vocal' }, { midi: 72, kind: 'vocal' }, { midi: 67, kind: 'growl' }, { midi: 79, kind: 'vocal' },
  { midi: 69, kind: 'hoarse' }, { midi: 57, kind: 'vocal' }, { midi: 74, kind: 'noH1' }, { midi: 62, kind: 'diplo' },
  { midi: 65, kind: 'vocal' }, { midi: 77, kind: 'hoarse' }, { midi: 64, kind: 'vocal' }, { midi: 76, kind: 'growl' },
  { midi: 60, kind: 'vocal' },
];
runMelody('B вокал+ловушки', MB);

// ============================ РЕАЛЬНЫЙ СТЕМ ============================
console.log('');
console.log('=== РЕАЛЬНЫЙ СТЕМ (175.5 с) ===');
const rawFile = readFileSync('../f13-audit/stem_real.raw');
const x = new Float32Array(rawFile.length / 2);
for (let i = 0; i < x.length; i++) x[i] = rawFile.readInt16LE(i * 2) / 32768;
const t1 = Date.now();
const stemFds = engineFrames(x, 1024);
const analyzeMs = Date.now() - t1;
const tolChain = buildChain(stemFds, 'tol', 1024);
const rawChain = buildChain(stemFds, 'raw', 1024);
const t2 = Date.now();
const tolJ: JudgeRec[] = tolChain.map(n => judgeNote(n, 'tol'));
const rawJ: JudgeRec[] = rawChain.map(n => judgeNote(n, 'raw'));
const judgeMs = Date.now() - t2;
const tolAfter = tolChain.map((n, i) => tolJ[i].correctedMidi);
const rawAfter = rawChain.map((n, i) => rawJ[i].correctedMidi);

// КОНТЕКСТ-ПРИВЯЗКА (display-правило, НЕ коррекция высоты): короткая (<300 мс) нота,
// зажатая между соседями одной высоты (|Δprev|=12, |next−prev|≤2) → показывать октаву соседа.
// Спектральная уверенность не трогается: привязка гасит флап, а не «чинит» ноту.
const TIE_MS = 300;
const tolTied = tolAfter.slice();
let tieCount = 0;
for (let k = 1; k < tolChain.length - 1; k++) {
  const durMs = (tolChain[k].endSec - tolChain[k].startSec) * 1000;
  if (durMs >= TIE_MS) continue;
  const prev = tolAfter[k - 1], next = tolAfter[k + 1], me = tolAfter[k];
  if (Math.abs(me - prev) === 12 && Math.abs(next - prev) <= 2) { tolTied[k] = prev; tieCount++; }
}
console.log('кадров=' + stemFds.length + ' | tol-нот=' + tolChain.length + ' raw-нот=' + rawChain.length +
  ' | CMND-проход=' + (analyzeMs / 1000).toFixed(1) + ' с | судья=' + (judgeMs / 1000).toFixed(1) + ' с (' +
  (judgeMs / Math.max(1, tolChain.length + rawChain.length)).toFixed(1) + ' мс/нота, обе цепочки)');

const jumpCount = (ms: number[]) => { let j = 0; for (let k = 1; k < ms.length; k++) if (Math.abs(ms[k] - ms[k - 1]) >= 11) j++; return j; };

// перекрёстная валидация ПОКАДРОВО: где raw-миди ≠ tol-миди на ≥11пт, судья арбитрирует
let crossTotal = 0, crossAgreeTol = 0, crossAgreeRaw = 0, crossNeither = 0, crossSub = 0, crossSubUp = 0;
const crossSamples: { t: number; tol: number; raw: number; v: Verdict; corr: number }[] = [];
for (const fd of stemFds) {
  const tolMidi = Math.round(midiOf(fd.tolP)), rawMidi = Math.round(midiOf(fd.rawP));
  if (Math.abs(rawMidi - tolMidi) < 11) continue;
  crossTotal++;
  const s = seriesSNR(fd.frame, fd.rawP);
  const v = decideV6(s.oddSelf, s.evenSelf, s.halfOdd);
  const corr = v === 'up' ? rawMidi + 12 : v === 'down' ? rawMidi - 12 : rawMidi;
  if (rawMidi === tolMidi - 12) { crossSub++; if (v === 'up') crossSubUp++; }
  if (corr === tolMidi) crossAgreeTol++;
  else if (corr === rawMidi) crossAgreeRaw++;
  else crossNeither++;
  if (crossSamples.length < 12 && (fd.i % 37) === 0) crossSamples.push({ t: (fd.i * 1024) / SR, tol: tolMidi, raw: rawMidi, v, corr });
}
console.log('прыжки: tol до=' + jumpCount(tolChain.map(n => n.midi)) + ' после судьи=' + jumpCount(tolAfter) +
  ' после судьи+привязки=' + jumpCount(tolTied) + ' (привязок: ' + tieCount + ')' +
  ' | raw до=' + jumpCount(rawChain.map(n => n.midi)) + ' после=' + jumpCount(rawAfter));
console.log('перекрёст (кадры, где raw≠tol ≥11пт; судья арбитрирует): всего=' + crossTotal +
  ' → за tol=' + crossAgreeTol + ' (' + (100 * crossAgreeTol / Math.max(1, crossTotal)).toFixed(0) + '%)' +
  ' | за raw=' + crossAgreeRaw + ' | ни за кого=' + crossNeither);
console.log('подслучай raw=tol−12 (суб-октава сырого пика): ' + crossSub +
  ' кадров, судья исправил вверх ' + crossSubUp + ' (' + (100 * crossSubUp / Math.max(1, crossSub)).toFixed(0) + '%)');
for (const c of crossSamples) {
  console.log('   t=' + c.t.toFixed(2) + ' tol=' + midiToName(c.tol) + ' raw=' + midiToName(c.raw) + ' → судья: ' + c.v + ' → ' + midiToName(c.corr));
}

console.log('');
console.log('--- прыжки tol-цепочки (≥11 пт) с вердиктами судьи по пост-ноте ---');
console.log('# | t(с) | прыжок   | пост,мс | odd/even/halfOdd пост-ноты | вердикт | после судьи');
let jn = 0;
for (let k = 1; k < tolChain.length; k++) {
  if (Math.abs(tolChain[k].midi - tolChain[k - 1].midi) < 11) continue;
  jn++;
  const post = tolChain[k], postJ = tolJ[k];
  const postMs = (post.endSec - post.startSec) * 1000;
  console.log(
    String(jn).padStart(2) + ' | ' + post.startSec.toFixed(1).padStart(6) + ' | ' +
    (midiToName(tolChain[k - 1].midi) + '→' + midiToName(post.midi)).padEnd(9) + ' | ' +
    String(postMs.toFixed(0)).padStart(7) + ' | ' +
    (postJ.oddSelf + '/' + postJ.evenSelf + '/' + postJ.halfOdd).padEnd(24) + ' | ' +
    postJ.verdict.padEnd(8) + ' | ' + midiToName(postJ.correctedMidi)
  );
}

const vc: Record<string, number> = {};
for (const j of tolJ) vc[j.verdict] = (vc[j.verdict] ?? 0) + 1;
console.log('');
console.log('вердикты по ' + tolChain.length + ' нотам tol: ' + JSON.stringify(vc));
const vcr: Record<string, number> = {};
for (const j of rawJ) vcr[j.verdict] = (vcr[j.verdict] ?? 0) + 1;
console.log('вердикты по ' + rawChain.length + ' нотам raw: ' + JSON.stringify(vcr));

console.log('');
console.log('--- остаточные прыжки после судьи+привязки (tol) ---');
let rn2 = 0;
for (let k = 1; k < tolTied.length; k++) {
  if (Math.abs(tolTied[k] - tolTied[k - 1]) >= 11) {
    rn2++;
    console.log(String(rn2).padStart(2) + ' | t=' + tolChain[k].startSec.toFixed(1) + ' | ' +
      midiToName(tolTied[k - 1]) + '→' + midiToName(tolTied[k]) + ' | Δ=' + (tolTied[k] - tolTied[k - 1]) +
      ' | пост-нота: ' + tolJ[k].verdict + ' (odd/even/half=' + tolJ[k].oddSelf + '/' + tolJ[k].evenSelf + '/' + tolJ[k].halfOdd + ')' +
      (tolTied[k] !== tolAfter[k] ? ' [привязано]' : ''));
  }
}
===== END FILE: stand/blocker3_judge.ts =====
===== FILE: stand/run_blocker.sh | bytes: 542 | nl: yes | sha256: cbd1287c32ccffed8d503da43eb360a0b2132093de82d9fd98c956a1ad13f6c9 =====
#!/bin/bash
# Блокер §5.1 F13: верификация промежуточного вывода Соннета (16.11) + судья октавы v6.
# Требуется Node >= 22 (type stripping) и ../f13-audit/stem_real.raw (int16le 44.1к, из mp3 пакета 902).
set -u
cd "$(dirname "$0")" || exit 1
mkdir -p out
node blocker1_stats.ts   > out/blocker1.txt 2>&1
node blocker2_viterbi.ts > out/blocker2.txt 2>&1
node blocker3_judge.ts   > out/blocker3.txt 2>&1
echo "done: out/blocker1.txt out/blocker2.txt out/blocker3.txt"
===== END FILE: stand/run_blocker.sh =====
===== FILE: out/blocker1.txt | bytes: 3701 | nl: yes | sha256: 115728332ba76749063edae39eae02679efdc30d7d557c051bc6c8433d847651 =====
=== КЛЕЙМ-2: моя tol-цепочка (notes=210, jumps=21) ===
frameMs=23.2 → 3 кадра = 69.7 мс («порог 70 мс»)
пост-ноты после прыжка, мс: min=139 p50=186 max=766

# | t(с) | прыжок | Δst | пост,мс | пре,мс | pickHz | depth | τ/2 | 2τ | amb
 1 |   32.7 | D#3→D#4   | 12 |     139 |     162 |  311.7 | 0.017 | 0.708 | 0.06 | 2.218
 2 |   38.6 | D#4→D#3   | 12 |     233 |    1672 |  154.8 | 0.305 | 0.894 | 0.619 | 1.269
 3 |   46.9 | C#3→C#4   | 12 |     487 |     186 |  277.8 | 0.306 | 1.037 | 0.315 | 1.069
 4 |   51.0 | D#4→D#3   | 12 |     209 |     348 |  155.5 | 0.069 |  0.53 | 0.133 | 1.713
 5 |   51.4 | D#3→D#4   | 12 |     139 |     209 |  311.3 | 0.365 | 1.534 | 0.364 | 1.059
 6 |   51.8 | D#4→D#3   | 12 |     209 |     186 |  155.7 | 0.196 | 0.454 | 0.363 |  2.07
 7 |   52.0 | D#3→D#4   | 12 |     162 |     209 |  311.2 | 0.375 |  0.84 | 0.51 | 1.152
 8 |   75.3 | B3→C3     | 11 |     139 |     185 |  132.1 | 0.186 | 1.133 | 0.425 |  1.75
 9 |   78.1 | D#3→D#4   | 12 |     139 |     163 |  310.9 | 0.068 | 1.193 | 0.186 | 2.577
10 |   83.8 | D#4→D3    | 13 |     139 |     348 |  147.7 | 0.235 | 1.259 | 0.476 | 1.839
11 |   92.5 | D3→D#4    | 13 |     348 |     140 |  311.3 |  0.26 | 1.349 | 0.268 | 1.071
12 |   93.4 | D#4→C#3   | 14 |     186 |     140 |  139.2 | 0.268 | 0.767 | 0.523 | 2.245
13 |   96.1 | C#3→D#4   | 14 |     395 |     209 |  311.4 | 0.186 | 1.432 | 0.208 | 1.181
14 |   97.3 | D#4→D#3   | 12 |     186 |     139 |  155.8 | 0.101 | 0.538 | 0.248 | 2.224
15 |   97.5 | D#3→D#4   | 12 |     163 |     186 |  311.8 | 0.471 | 0.872 | 0.477 |  1.07
16 |  113.1 | C#4→G#5   | 19 |     209 |     163 |  842.1 | 0.113 | 0.982 | 0.124 | 1.232
17 |  150.0 | E4→G#5    | 16 |     372 |     186 |  834.5 | 0.181 |  1.01 | 0.149 | 1.137
18 |  151.3 | G#5→E4    | 16 |     162 |     372 |  328.8 | 0.219 | 1.122 | 0.259 | 1.132
19 |  152.0 | E4→G#5    | 16 |     139 |     162 |  844.3 | 0.109 | 1.492 | 0.071 | 1.274
20 |  153.1 | G#5→G#4   | 12 |     209 |     162 |    411 | 0.184 | 0.461 | 0.236 | 1.202
21 |  167.1 | C#4→G#5   | 19 |     766 |     232 |  828.7 | 0.095 | 1.025 | 0.166 | 1.857

их клейм: 139–766 мс; мой замер: 139, 139, 139, 139, 139, 139, 162, 162, 163, 186, 186, 209, 209, 209, 209, 233, 348, 372, 395, 487, 766

=== свип дебаунса (погашенных прыжков от порога) ===
порог  69.7 мс → погашено 0/21 прыжков
порог   100 мс → погашено 0/21 прыжков
порог   139 мс → погашено 2/21 прыжков
порог   150 мс → погашено 6/21 прыжков
порог   200 мс → погашено 11/21 прыжков
порог   300 мс → погашено 16/21 прыжков
порог   500 мс → погашено 20/21 прыжков
порог   766 мс → погашено 21/21 прыжков
порог   900 мс → погашено 21/21 прыжков
порог  1200 мс → погашено 21/21 прыжков

=== их цепочка: notes=216, jumps=30 ===
пост-ноты, мс: min=139 p50=186 max=1672
меньше 70 мс: 0; меньше 139: 0
распределение: 139, 139, 139, 139, 139, 163, 163, 163, 163, 186, 186, 186, 186, 186, 186, 186, 209, 232, 232, 232, 255, 302, 302, 395, 534, 650, 697, 720, 766, 1672

=== ВЫВОД ПО КЛЕЙМУ-2 ===
моя цепочка: прыжков с пост-нотой < 3 кадров (69.7 мс): 0 из 21 → дебаунс N=3 не гасит ни один прыжок («пустой» — ПОДТВЕРЖДЕНО)
===== END FILE: out/blocker1.txt =====
===== FILE: out/blocker2.txt | bytes: 5463 | nl: yes | sha256: 42585ea49621b21713170cd6d2cd5559279bb70fcd9754d4dd62cc9f9a948d90 =====
=== КЛЕЙМ-3: Viterbi-дилемма ===
мелодия 13 нот × 0.65с, истинные октавные прыжки на 6 границах, кадр 23.2 мс
эмиссия = depth(CMND); переход = 0.02·|Δst| + λ_oct·[октава]; кандидаты: топ-2 дипа ∪ толерантный пик

--- A: чистый вокал (джиттер 0.7%) (кадров 362) ---
  сырой argmin   : фантомнот=0/13 | чистые≠GT=17.3% | 0-300мс после истинного прыжка ≠GT=17.9% | лок p50=2мс
  λ_oct=   0   : фантомнот=0/13 | чистые≠GT=1.1% | 0-300мс после истинного прыжка ≠GT=2.6% | лок p50=2мс
  λ_oct= 0.2   : фантомнот=0/13 | чистые≠GT=1.1% | 0-300мс после истинного прыжка ≠GT=2.6% | лок p50=2мс
  λ_oct= 0.5   : фантомнот=1/13 [4:vocal] | чистые≠GT=6.3% | 0-300мс после истинного прыжка ≠GT=6.8% | лок p50=24мс
  λ_oct=   1   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс
  λ_oct=   2   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс
  λ_oct=   5   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс
  λ_oct=  10   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс
  λ_oct=  20   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс
  λ_oct=  40   : фантомнот=1/13 [4:vocal] | чистые≠GT=8.5% | 0-300мс после истинного прыжка ≠GT=8.5% | лок p50=24мс

--- B: вокал + ловушки (рык/хрип/noH1/диплофония) (кадров 362) ---
  сырой argmin   : фантомнот=1/13 [7:diplo] | чистые≠GT=21.4% | 0-300мс после истинного прыжка ≠GT=26.5% | лок p50=2мс
  λ_oct=   0   : фантомнот=1/13 [7:diplo] | чистые≠GT=8.9% | 0-300мс после истинного прыжка ≠GT=12.8% | лок p50=2мс
  λ_oct= 0.2   : фантомнот=1/13 [7:diplo] | чистые≠GT=8.9% | 0-300мс после истинного прыжка ≠GT=12.8% | лок p50=2мс
  λ_oct= 0.5   : фантомнот=1/13 [7:diplo] | чистые≠GT=15.5% | 0-300мс после истинного прыжка ≠GT=19.7% | лок p50=2мс
  λ_oct=   1   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс
  λ_oct=   2   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс
  λ_oct=   5   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс
  λ_oct=  10   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс
  λ_oct=  20   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс
  λ_oct=  40   : фантомнот=1/13 [7:diplo] | чистые≠GT=16.2% | 0-300мс после истинного прыжка ≠GT=25.6% | лок p50=71мс

--- S: идеальная пила без джиттера (режим I — цепочка фантомов) (кадров 362) ---
  сырой argmin   : фантомнот=3/13 [1:saw,3:saw,4:saw] | чистые≠GT=39.5% | 0-300мс после истинного прыжка ≠GT=36.8% | лок p50=2мс
  λ_oct=   0   : фантомнот=0/13 | чистые≠GT=4.1% | 0-300мс после истинного прыжка ≠GT=12.0% | лок p50=2мс
  λ_oct= 0.2   : фантомнот=0/13 | чистые≠GT=4.1% | 0-300мс после истинного прыжка ≠GT=12.0% | лок p50=2мс
  λ_oct= 0.5   : фантомнот=0/13 | чистые≠GT=4.8% | 0-300мс после истинного прыжка ≠GT=12.8% | лок p50=2мс
  λ_oct=   1   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс
  λ_oct=   2   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс
  λ_oct=   5   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс
  λ_oct=  10   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс
  λ_oct=  20   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс
  λ_oct=  40   : фантомнот=0/13 | чистые≠GT=5.2% | 0-300мс после истинного прыжка ≠GT=23.1% | лок p50=47мс

===== END FILE: out/blocker2.txt =====
===== FILE: out/blocker3.txt | bytes: 7156 | nl: yes | sha256: 7483ff3ac5b3da5aa4ddff2de22c740f8bf9223b07e5ab6c444d365821646ba3 =====
=== СУДЬЯ ОКТАВЫ v6 (локально-пиковые зонды) · батарея (220 Гц, джиттер 0.7%) ===
случай            | движок | odd(P) | even(P) | odd(P/2) | вердикт | GT
чистый тон        | A3/57   |   15.3 |     5.7 |      3.2 | keep    | 220
тон+2-я гарм      | A3/57   |   15.2 |      15 |      2.2 | keep    | 220
пила (джиттер)    | A3/57   |   15.3 |      15 |    -11.5 | keep    | 220
хрип −12дБ        | A3/57   |   15.2 |    15.1 |     -1.2 | keep    | 220
рык: пила+шум−6дБ | A3/57   |   15.5 |    15.3 |      3.3 | keep    | 220
диплофония 0.35/0.65| A2/45   |   15.2 |    15.3 |    -14.6 | keep    | 110 (период 2T)
чёт-доминанта H2/H4/H6| A4/69   |   15.1 |    14.6 |      1.6 | keep    | 440
H1=5%             | A3/57   |   15.2 |      15 |     -1.1 | keep    | 220
H1=0 (гарм.2..8)  | A3/57   |   14.9 |    15.1 |     -0.7 | keep    | 220
бас110+голос440   | A2/45   |   15.5 |    15.5 |      5.5 | amb     | 2 источника
грудной 110       | A2/45   |   15.4 |     4.9 |      1.1 | keep    | 110
стоимость судьи: 2.18 мс/кадр (батарея, вкл. CMND; 693 кадров)

=== мелодии с истинными октавными прыжками (GT по построению) ===
A чистый вокал  : нот=13 | коррекций=0 | amb=7 | прыжков(≥11пт): до=9 после=9 | истинных в GT=9 | нот≠GT(≥11пт) после судьи=0
   t=0.65 C5 → amb
   t=1.30 G4 → amb
   t=1.95 G5 → amb
   t=2.60 A4 → amb
   t=3.90 D5 → amb
   t=5.85 F5 → amb
   t=7.15 E5 → amb
B вокал+ловушки: нот=13 | коррекций=0 | amb=8 | прыжков(≥11пт): до=10 после=10 | истинных в GT=9 | нот≠GT(≥11пт) после судьи=1
   t=0.65 C5 → amb
   t=1.30 G4 → amb
   t=1.95 G5 → amb
   t=2.60 A4 → amb
   t=3.90 D5 → amb
   t=5.18 F4 → amb
   t=5.85 F5 → amb
   t=7.15 E5 → amb

=== РЕАЛЬНЫЙ СТЕМ (175.5 с) ===
кадров=5952 | tol-нот=212 raw-нот=217 | CMND-проход=6.4 с | судья=4.3 с (9.9 мс/нота, обе цепочки)
прыжки: tol до=23 после судьи=23 после судьи+привязки=17 (привязок: 3) | raw до=23 после=21
перекрёст (кадры, где raw≠tol ≥11пт; судья арбитрирует): всего=1421 → за tol=32 (2%) | за raw=1263 | ни за кого=126
подслучай raw=tol−12 (суб-октава сырого пика): 463 кадров, судья исправил вверх 32 (7%)
   t=27.49 tol=C6 raw=E2 → судья: amb → E2
   t=41.24 tol=D#4 raw=D3 → судья: keep → D3
   t=46.39 tol=C#4 raw=C#2 → судья: up → C#3
   t=47.25 tol=C#4 raw=C#2 → судья: up → C#3
   t=49.83 tol=D#4 raw=D#3 → судья: keep → D#3
   t=51.55 tol=C5 raw=D#3 → судья: keep → D#3
   t=61.86 tol=G#4 raw=C#3 → судья: keep → C#3
   t=62.72 tol=E5 raw=E4 → судья: keep → E4
   t=69.59 tol=C#4 raw=C#3 → судья: up → C#4
   t=75.60 tol=B3 raw=B2 → судья: keep → B2
   t=86.77 tol=A#5 raw=C#2 → судья: keep → C#2
   t=88.49 tol=B4 raw=D#3 → судья: keep → D#3

--- прыжки tol-цепочки (≥11 пт) с вердиктами судьи по пост-ноте ---
# | t(с) | прыжок   | пост,мс | odd/even/halfOdd пост-ноты | вердикт | после судьи
 1 |   32.7 | D#3→D#4   |     139 | 14.6/14.5/7.8            | amb      | D#4
 2 |   38.6 | D#4→D#3   |     232 | 11.3/12.1/-3.7           | keep     | D#3
 3 |   46.9 | C#3→C#4   |     488 | 15.1/14.2/6.9            | amb      | C#4
 4 |   51.0 | D#4→D#3   |     209 | 14.5/13.8/-6.8           | keep     | D#3
 5 |   51.4 | D#3→D#4   |     139 | 14.6/13.9/9.7            | amb      | D#4
 6 |   51.8 | D#4→D#3   |     209 | 14.5/12.9/-10.2          | keep     | D#3
 7 |   52.0 | D#3→D#4   |     163 | 13.5/12.3/12.1           | amb      | D#4
 8 |   75.3 | B3→C3     |     139 | 15/13.9/0.1              | keep     | C3
 9 |   78.1 | D#3→D#4   |     139 | 13.4/11.7/5.4            | amb      | D#4
10 |   83.8 | D#4→D3    |     139 | 14.9/14.2/-14.4          | keep     | D3
11 |   92.5 | D3→D#4    |     348 | 14.1/14.5/7.8            | amb      | D#4
12 |   93.4 | D#4→C#3   |     186 | 13.5/14.3/-6             | keep     | C#3
13 |   96.1 | C#3→D#4   |     395 | 14.4/15/10.3             | amb      | D#4
14 |   97.3 | D#4→D#3   |     186 | 15.2/14/-5.6             | keep     | D#3
15 |   97.5 | D#3→D#4   |     163 | 10.9/14.1/6.7            | amb      | D#4
16 |  111.2 | E4→A5     |     232 | 5/4.9/7                  | amb      | A5
17 |  111.5 | A5→C#4    |     163 | 13.1/12.3/2.7            | keep     | C#4
18 |  113.1 | C#4→G#5   |     209 | 12.7/9.3/13.2            | amb      | G#5
19 |  150.0 | E4→G#5    |     372 | 11.3/9.1/13.9            | amb      | G#5
20 |  151.3 | G#5→E4    |     232 | 14/10.8/7.9              | amb      | E4
21 |  152.0 | E4→G#5    |     139 | 13.5/6.3/12.9            | amb      | G#5
22 |  153.1 | G#5→G#4   |     209 | 14.3/11.6/6.2            | amb      | G#4
23 |  167.1 | C#4→G#5   |     766 | 11.2/7.5/13.1            | amb      | G#5

вердикты по 212 нотам tol: {"amb":169,"keep":43}
вердикты по 217 нотам raw: {"amb":155,"keep":61,"up":1}

--- остаточные прыжки после судьи+привязки (tol) ---
 1 | t=32.7 | D#3→D#4 | Δ=12 | пост-нота: amb (odd/even/half=14.6/14.5/7.8)
 2 | t=38.6 | D#4→D#3 | Δ=-12 | пост-нота: keep (odd/even/half=11.3/12.1/-3.7)
 3 | t=46.9 | C#3→C#4 | Δ=12 | пост-нота: amb (odd/even/half=15.1/14.2/6.9)
 4 | t=75.3 | B3→C3 | Δ=-11 | пост-нота: keep (odd/even/half=15/13.9/0.1)
 5 | t=78.1 | D#3→D#4 | Δ=12 | пост-нота: amb (odd/even/half=13.4/11.7/5.4)
 6 | t=83.8 | D#4→D3 | Δ=-13 | пост-нота: keep (odd/even/half=14.9/14.2/-14.4)
 7 | t=92.5 | D3→D#4 | Δ=13 | пост-нота: amb (odd/even/half=14.1/14.5/7.8)
 8 | t=93.4 | D#4→C#3 | Δ=-14 | пост-нота: keep (odd/even/half=13.5/14.3/-6)
 9 | t=96.1 | C#3→D#4 | Δ=14 | пост-нота: amb (odd/even/half=14.4/15/10.3)
10 | t=111.2 | E4→A5 | Δ=17 | пост-нота: amb (odd/even/half=5/4.9/7)
11 | t=111.5 | A5→C#4 | Δ=-20 | пост-нота: keep (odd/even/half=13.1/12.3/2.7)
12 | t=113.1 | C#4→G#5 | Δ=19 | пост-нота: amb (odd/even/half=12.7/9.3/13.2)
13 | t=150.0 | E4→G#5 | Δ=16 | пост-нота: amb (odd/even/half=11.3/9.1/13.9)
14 | t=151.3 | G#5→E4 | Δ=-16 | пост-нота: amb (odd/even/half=14/10.8/7.9)
15 | t=152.0 | E4→G#5 | Δ=16 | пост-нота: amb (odd/even/half=13.5/6.3/12.9)
16 | t=153.1 | G#5→G#4 | Δ=-12 | пост-нота: amb (odd/even/half=14.3/11.6/6.2)
17 | t=167.1 | C#4→G#5 | Δ=19 | пост-нота: amb (odd/even/half=11.2/7.5/13.1)
===== END FILE: out/blocker3.txt =====

# Итого: 8 файлов, 62557 байт.
