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
