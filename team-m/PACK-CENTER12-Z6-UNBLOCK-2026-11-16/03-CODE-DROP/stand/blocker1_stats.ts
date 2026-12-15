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
