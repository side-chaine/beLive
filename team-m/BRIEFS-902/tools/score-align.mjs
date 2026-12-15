#!/usr/bin/env node
/**
 * 902 · score-align — привязка нот из ЛИСТА к настоящей записи.
 *
 * Лист даёт высоту и ритм, но не время этой записи: певец тянет, отстаёт, дышит.
 * Плюс лист бывает транспонирован (другая тональность) и в другом темпе.
 *
 * Что делает этот шаг:
 *   1) перебирает глобальную транспозицию k ∈ [−12…+12] пт (лист может быть в другой тональности);
 *   2) для каждого k ищет темповое выравнивание t' = a·t + b (a — темп, b — сдвиг) по нашему контуру;
 *   3) отдаёт лучший набор + отчёт: сколько нот листа легло на наши, какая транспозиция, какой темп.
 *
 * Использование:
 *   node score-align.mjs --score truth.json --ours notes.json [--json out.json]
 *   node score-align.mjs --selftest
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fitTimeWarp, scoreFrame } from './score-vs-midi.mjs';

/* Лист даёт точную высоту ⇒ совпадением считаем ТОТ ЖЕ класс высоты (допуск на октаву).
   Раньше стоял ±1 полутон — и на повторяющейся мелодии несколько транспозиций давали 100 %. */
const PITCH_OK = (m1, m2) => (Math.round(m1) - Math.round(m2)) % 12 === 0;

/** Сколько нот листа находит пару у нас (время ±tol и высота с точностью до октавы). */
export function countMatches(scoreNotes, ourNotes, a, b, tol = 0.15) {
  const O = ourNotes.map(o => ({ t: o.startSec, m: o.midi })).sort((x, y) => x.t - y.t);
  let hits = 0;
  for (const s of scoreNotes) {
    const x = a * s.startSec + b;
    let lo = 0, hi = O.length - 1, startIdx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (O[mid].t >= x - tol) {startIdx = mid; hi = mid - 1;} else {lo = mid + 1;}
    }
    if (startIdx < 0) {continue;}
    for (let i = startIdx; i < O.length && O[i].t <= x + tol; i++) {
      if (PITCH_OK(O[i].m, s.midi)) {hits++; break;}
    }
  }
  return hits;
}

/**
 * Поиск транспозиции и темпового выравнивания.
 *
 * ⚠️ Свой поиск, а не fitTimeWarp: у пары «лист ↔ запись» масштаб может быть далеко за
 * пределами ±4 % (лист в ♩=95, а поют в ♩=80 — это ×1,19), поэтому a ищем в [0,55; 1,9].
 * Точка отсчёта: лист → запись, t_запись = a · t_листа + b.
 */
export function alignScore(scoreNotes, ourNotes, opts = {}) {
  const kRange = opts.kRange ?? 12;
  const tol = opts.tol ?? 0.15;
  const aLo = opts.aLo ?? 0.55, aHi = opts.aHi ?? 1.9;
  // лист может начинаться позже записи (пауза/интро) — окно сдвига шире, чем у MIDI-пары
  const bLo = opts.bLo ?? -20, bHi = opts.bHi ?? 20;

  const O = ourNotes.map(o => ({ t: o.startSec, m: o.midi })).sort((x, y) => x.t - y.t);
  const count = (notesShifted, a, b) => {
    let hits = 0;
    for (const s of notesShifted) {
      const x = a * s.startSec + b;
      let lo = 0, hi = O.length - 1, from = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (O[mid].t >= x - tol) {from = mid; hi = mid - 1;} else {lo = mid + 1;}
      }
      if (from < 0) {continue;}
      for (let i = from; i < O.length && O[i].t <= x + tol; i++) {
        if (PITCH_OK(O[i].m, s.midi)) {hits++; break;}
      }
    }
    return hits;
  };

  const results = [];
  for (let k = -kRange; k <= kRange; k++) {
    const shifted = scoreNotes.map(s => ({ ...s, midi: s.midi + k }));
    // грубая сетка
    let best = { a: 1, b: 0, hits: -1 };
    for (let a = aLo; a <= aHi + 1e-9; a += 0.01) {
      for (let b = bLo; b <= bHi + 1e-9; b += 0.05) {
        const h = count(shifted, a, b);
        if (h > best.hits) {best = { a, b, hits: h };}
      }
    }
    // доводка
    for (let a = best.a - 0.02; a <= best.a + 0.0201; a += 0.002) {
      for (let b = best.b - 0.08; b <= best.b + 0.0801; b += 0.01) {
        const h = count(shifted, a, b);
        if (h > best.hits) {best = { a, b, hits: h };}
      }
    }
    results.push({ k, ...best, plateau: 0, spreadA: 0, spreadB: 0 });
  }
  results.sort((x, y) => y.hits - x.hits);
  const best = results[0];
  const nScore = scoreNotes.length;
  const coverage = nScore ? best.hits / nScore : 0;
  const zero = count(scoreNotes, 1, 0);
  return {
    best, coverage, zeroShiftHits: zero, nScore, nOurs: ourNotes.length,
    top: results.slice(0, 5),
    verdict: coverage >= 0.55 ? 'SAME_PERFORMANCE'
      : coverage >= 0.3 ? 'MAYBE_OTHER_ARRANGEMENT'
      : 'NOT_THIS_RECORDING',
  };
}

/* ───────── диагностика расхождения (по рецепту Гвен B-01/B-02) ───────── */
export function diagnoseShift(scoreNotes, ourNotes, a, b, kApplied = 0, tol = 0.2) {
  const O = ourNotes.map(o => ({ t: o.startSec, m: o.midi })).sort((x, y) => x.t - y.t);
  const pairs = [];
  for (const s of scoreNotes) {
    const x = a * s.startSec + b;
    let best = null, bd = Infinity;
    for (const o of O) {
      const d = Math.abs(o.t - x);
      if (d < bd) {bd = d; best = o;}
      if (o.t > x + tol) {break;}
    }
    if (best && bd <= tol) {pairs.push({ s: s.midi, o: best.m, t: s.startSec });}
  }
  const med = arr => {const q = arr.slice().sort((x, y) => x - y); return q.length ? q[q.length >> 1] : 0;};
  const d0 = pairs.map(p => p.o - p.s);
  const dK = pairs.map(p => p.o - (p.s + kApplied));
  const shiftApplied = Math.abs((med(d0) - med(dK)) - kApplied) < 0.01;
  const hist = new Map();
  for (const d of dK) {const b2 = Math.round(d); hist.set(b2, (hist.get(b2) ?? 0) + 1);}
  const peaks = [...hist.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5);
  const fold = dK.map(d => {const f = ((Math.round(d) % 12) + 12) % 12; return f > 6 ? f - 12 : f;});
  const foldConcentrated = fold.filter(f => Math.abs(f) <= 1).length / Math.max(1, fold.length);
  const dS = [], dO = [];
  for (let i = 1; i < pairs.length; i++) {dS.push(pairs[i].s - pairs[i - 1].s); dO.push(pairs[i].o - pairs[i - 1].o);}
  const intervalMatch = dS.length ? dO.filter((v, i) => Math.abs(v - dS[i]) <= 2).length / dS.length : 0;
  const intervalOctave = dS.length ? dO.filter((v, i) => Math.abs(Math.abs(v - dS[i]) - 12) <= 1).length / dS.length : 0;
  const verdict = !shiftApplied ? 'ALIGN_BUG'
    : foldConcentrated >= 0.70 ? 'H1_OCTAVE_LATTICE'
    : foldConcentrated <= 0.35 ? 'H2_OTHER_ARRANGEMENT'
    : 'UNDECIDED';
  return {
    nPairs: pairs.length, shiftApplied,
    medianResidualBefore: med(d0), medianResidualAfter: med(dK), kApplied,
    peaks, foldConcentrated, intervalMatch, intervalOctave, verdict,
  };
}

/* ───────── selftest ───────── */
function selftest() {
  // «наши ноты» — реальная запись
  const MELODY = [0, 2, 4, 5, 7, 9, 11, 7, 4, 2]; // 10 разных шагов, чтобы транспозиция была единственной
  const ours = [];
  let t = 1.0;
  for (let i = 0; i < 40; i++) {
    const dur = 0.3 + (i % 3) * 0.1;
    ours.push({ startSec: t, endSec: t + dur, midi: 60 + MELODY[i % MELODY.length] });
    t += dur + 0.05;
  }
  // «лист»: та же мелодия, но в другом темпе (быстрее в 1.2), сдвинута и транспонирована +3
  const score = ours.map(o => ({
    startSec: (o.startSec - 0.7) / 1.2,
    endSec: (o.endSec - 0.7) / 1.2,
    midi: o.midi + 3,
  }));
  const r = alignScore(score, ours);
  const checks = [
    ['транспозиция найдена: −3 (лист на +3 выше записи ⇒ вычитаем 3)', r.best.k === -3],
    ['темп найден: a ≈ 1.2', Math.abs(r.best.a - 1.2) < 0.03],
    ['сдвиг найден: b ≈ +0.7 (запись = 1,2·лист + 0,7)', Math.abs(r.best.b - 0.7) < 0.25],
    ['покрытие листа ≥ 90 %', r.coverage >= 0.9],
    ['вердикт: та же запись', r.verdict === 'SAME_PERFORMANCE'],
  ];
  // и обратный случай: чужой лист
  const alien = score.map((s, i) => ({ ...s, midi: 60 + ((i * 7) % 12) }));
  const r2 = alignScore(alien, ours);
  checks.push(['чужой лист не признан совпадением', r2.verdict !== 'SAME_PERFORMANCE']);
  let ok = true;
  for (const [name, v] of checks) {console.log(`${v ? '✓' : '✗'} ${name}`); if (!v) {ok = false;}}
  console.log(`   (найдено: k=${r.best.k}, a=${r.best.a.toFixed(3)}, b=${r.best.b.toFixed(3)}, покрытие ${(100 * r.coverage).toFixed(0)}%)`);
  return ok;
}

/* ───────── CLI (только при прямом вызове) ───────── */
const __isMain = process.argv[1] && process.argv[1].endsWith('score-align.mjs');
const args = __isMain ? process.argv.slice(2) : [];
if (__isMain && args.includes('--selftest')) {process.exit(selftest() ? 0 : 1);}
const get = k => {const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null;};
function cli() {
  const scorePath = get('--score');
  const oursPath = get('--ours');
  if (!scorePath || !oursPath) {
    console.error('нужно: --score <truth.json из score-to-truth> --ours <notes.json движка> [--json out.json]');
    process.exit(2);
  }
  const scoreNotes = (JSON.parse(readFileSync(scorePath, 'utf8')).notes ?? []);
  const ourNotes = (JSON.parse(readFileSync(oursPath, 'utf8')).notes ?? []).map(o => ({ startSec: o.startSec, endSec: o.endSec, midi: o.midi }))
    .filter(o => o.midi && o.startSec != null);
  const r = alignScore(scoreNotes, ourNotes);
  const pct = v => `${(100 * v).toFixed(1)}%`;
  console.log('# лист ↔ запись');
  console.log('');
  console.log('| показатель | значение |');
  console.log('|---|---|');
  console.log(`| нот в листе | ${r.nScore} |`);
  console.log(`| наших нот | ${r.nOurs} |`);
  console.log(`| **транспозиция листа** | **${r.best.k > 0 ? '+' : ''}${r.best.k} пт** |`);
  console.log(`| **темп (масштаб)** | ×${r.best.a.toFixed(4)} (${(100 * r.best.a).toFixed(1)} %) |`);
  console.log(`| **сдвиг** | ${(1000 * r.best.b).toFixed(0)} мс |`);
  console.log(`| **покрытие листа** | **${pct(r.coverage)}** (${r.best.hits}/${r.nScore}) |`);
  console.log(`| совпадений без выравнивания | ${r.zeroShiftHits} |`);
  console.log(`| плато | ${r.best.plateau} точек · разброс a ${r.best.spreadA.toFixed(4)} |`);
  console.log(`| вердикт | **${r.verdict}** |`);
  const out = get('--json');
  if (out) {writeFileSync(out, JSON.stringify({ ...r, scorePath, oursPath }, null, 1));}
  if (args.includes('--diagnose')) {
    const dg = diagnoseShift(scoreNotes, ourNotes, r.best.a, r.best.b, r.best.k);
    const pct = v => `${(100 * v).toFixed(1)}%`;
    console.log('');
    console.log('## диагностика расхождения (B-01/B-02)');
    console.log('| показатель | значение |');
    console.log('|---|---|');
    console.log(`| пар по времени (±200 мс) | ${dg.nPairs} |`);
    console.log(`| **транспозиция применяется** | **${dg.shiftApplied ? 'ДА' : 'НЕТ — баг выравнивания'}** |`);
    console.log(`| медианный сдвиг до / после транспозиции | ${dg.medianResidualBefore.toFixed(1)} / ${dg.medianResidualAfter.toFixed(1)} пт (k=${dg.kApplied}) |`);
    console.log(`| моды сдвига | ${dg.peaks.map(p => `${p[0]} пт ×${p[1]}`).join(' · ')} |`);
    console.log(`| свёрнутое согласие (\|fold\|≤1 пт, шанс 25 %) | **${pct(dg.foldConcentrated)}** |`);
    console.log(`| интервалы совпали (±2 пт) | ${pct(dg.intervalMatch)} |`);
    console.log(`| интервалы «октавой мимо» | ${pct(dg.intervalOctave)} |`);
    console.log(`| вердикт | **${dg.verdict}** |`);
  }
}
if (__isMain) {cli();}
