#!/usr/bin/env node
/**
 * 902 · score-vs-midi — приёмка по MIDI-истине. Zero-dependency.
 *
 * Использование:
 *   node score-vs-midi.mjs --midi vocal.mid --notes real-notes.json [--json out.json]
 *   node score-vs-midi.mjs --selftest           # проверка парсера на сгенерированном файле
 *
 * Метрики (все с n; число без n не печатается):
 *   recall    — доля MIDI-нот, для которых есть наша нота с пересечением ≥50% длины
 *   precision — доля наших нот, совпавших с MIDI-нотой (по классу высоты)
 *   octave    — среди совпавших: доля с ТОЧНОЙ октавой
 *   onset     — медиана |Δначала|, мс
 *   F1        — 2PR/(P+R)
 * Порог «попал по классу» — ±50 ¢ (полутоновая сетка), отдельно печатается chance.
 */
import { readFileSync, writeFileSync } from 'node:fs';

/* ───── SMF (MIDI) parser ───── */
function parseVarLen(buf, p) {
  // переменная длина SMF: старший бит = «продолжение», читаем ДО конца
  let v = 0;
  for (;;) {
    const b = buf[p++];
    v = (v << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) {break;}
  }
  return [v >>> 0, p];
}

/** @returns {{notes: {startSec:number,endSec:number,midi:number}[], division:number, tempos:number[]}} */
export function parseMidi(buf) {
  if (buf.toString('ascii', 0, 4) !== 'MThd') {throw new Error('не MThd: ' + buf.toString('ascii', 0, 4));}
  const hlen = buf.readUInt32BE(4);
  const format = buf.readUInt16BE(8);
  const nTracks = buf.readUInt16BE(10);
  const division = buf.readUInt16BE(12);
  if (division & 0x8000) {throw new Error('SMPTE-тайминг не поддержан');}
  let p = 8 + hlen;
  const tempos = [];
  const raw = [];
  for (let t = 0; t < nTracks && p + 8 <= buf.length; t++) {
    if (buf.toString('ascii', p, p + 4) !== 'MTrk') {break;}
    const len = buf.readUInt32BE(p + 4);
    let q = p + 8;
    const end = q + len;
    let tick = 0, running = 0;
    const open = new Map();
    while (q < end) {
      const [dt, p2] = parseVarLen(buf, q); q = p2; tick += dt;
      let status = buf[q];
      if (status & 0x80) {
        q++;
        // ⚠️ 17.11: running status надо ЗАПОМИНАТЬ и на явной статус-байте тоже.
        // Раньше переменная выставлялась только в ветке «статуса нет» ⇒ на реальных
        // .mid (LP One Step Closer) парсер не видел ни одной ноты: nTruth = 0.
        if (status < 0xf0) {running = status;}
      } else {status = running;}
      if (status === 0xff || status === 0xf0 || status === 0xf7) {running = 0;}
      if (status === 0xff) {
        const type = buf[q++];
        const [ln, p3] = parseVarLen(buf, q); q = p3;
        if (type === 0x51 && ln === 3) {tempos.push(buf.readUIntBE(q, 3));}
        q += ln;
      } else if (status === 0xf0 || status === 0xf7) {
        const [ln, p3] = parseVarLen(buf, q); q = p3 + ln;
      } else {
        running = status;
        const cmd = status & 0xf0;
        const ch = status & 0x0f;
        const a = buf[q++];
        const b = (cmd === 0xc0 || cmd === 0xd0) ? 0 : buf[q++];
        if (cmd === 0x90 && b > 0) {open.set(`${ch}:${a}`, tick);}
        else if (cmd === 0x80 || (cmd === 0x90 && b === 0)) {
          const key = `${ch}:${a}`;
          const s = open.get(key);
          if (s !== undefined) {raw.push({ startTick: s, endTick: tick, midi: a }); open.delete(key);}
        }
      }
    }
    p = end;
  }
  // тики → секунды (учитываем только первый tempo как номинал; для вокала этого достаточно)
  const usPerQuarter = tempos.length ? tempos[0] : 500000;
  const secPerTick = usPerQuarter / 1e6 / division;
  const notes = raw
    .map(r => ({ startSec: r.startTick * secPerTick, endSec: r.endTick * secPerTick, midi: r.midi }))
    .filter(n => n.endSec - n.startSec >= 0.03)
    .sort((a, b) => a.startSec - b.startSec);
  void format;
  return { notes, division, tempos };
}


/* ═══ 902 · Ф1-l · кадровые метрики вместо нотных (письмо Гвен TASK C, 17.11) ═══
 * Почему: нотные метрики (recall/precision с перекрытием) играбельны —
 *  • recall добавляет ноту в `used` ДО проверки высоты ⇒ слеп к высоте;
 *  • разрезание длинной истины на короткие ноты даёт R=100/P=100;
 *  • медиана onset считается только по совпавшим ⇒ промахи исчезают.
 * Здесь всё считается ДО сегментации: кадровая сетка + chance материала + lift.
 */
const FRAME_HOP_SEC = 1024 / 44100;

/** Кадровая проекция: одна высота на кадр (полифония помечается, а не усредняется). */
function projectFrames(notes, t0, nFrames, hop, padSec = 0) {
  const pitch = new Float64Array(nFrames).fill(NaN);
  const poly = new Uint8Array(nFrames);
  for (const n of notes) {
    const a = Math.max(0, Math.floor((n.startSec - padSec - t0) / hop));
    const b = Math.min(nFrames, Math.ceil((n.endSec + padSec - t0) / hop));
    for (let i = a; i < b; i++) {
      if (Number.isNaN(pitch[i])) {pitch[i] = n.midi;}
      else if (Math.abs(pitch[i] - n.midi) > 0.5) {poly[i] = 1;}
    }
  }
  return { pitch, poly };
}

/** Кадровые метрики + chance материала (Σp²) + lift. Знаменатели — кадры. */
export function scoreFrame(truth, ours, opts = {}) {
  const hop = opts.hopSec ?? FRAME_HOP_SEC;
  const tol = opts.tolSemis ?? 0.5;
  if (!truth.length) {return { verdict: 'NO_TRUTH' };}
  if (!ours.length) {return { verdict: 'NO_OUTPUT', timeRecall: 0, timePrecision: 0, timeF1: 0 };}

  const all = truth.concat(ours);
  const t0 = Math.min(...all.map(n => n.startSec));
  const t1 = Math.max(...all.map(n => n.endSec));
  const nF = Math.max(1, Math.ceil((t1 - t0) / hop));
  const T = projectFrames(truth, t0, nF, hop);
  const O = projectFrames(ours, t0, nF, hop, 0.02); // наш небольшой запас: детектор не идеально режет края

  let nT = 0, nO = 0, hit = 0, clsHit = 0, polyT = 0, polyO = 0, octOff = 0;
  const hist = new Map();
  for (let i = 0; i < nF; i++) {
    const tv = !Number.isNaN(T.pitch[i]);
    const ov = !Number.isNaN(O.pitch[i]);
    if (tv) {nT++; const k = Math.round(T.pitch[i]); hist.set(k, (hist.get(k) ?? 0) + 1);}
    if (ov) {nO++;}
    if (T.poly[i]) {polyT++;}
    if (O.poly[i]) {polyO++;}
    if (tv && ov) {
      const d = Math.abs(T.pitch[i] - O.pitch[i]);
      if (d <= tol) {hit++;}
      else if (Math.abs(d - 12) <= 1) {octOff++;}
      const dc = Math.abs(((Math.round(T.pitch[i]) - Math.round(O.pitch[i])) % 12 + 12) % 12);
      if (Math.min(dc, 12 - dc) === 0) {clsHit++;}
    }
  }
  let chance = 0;
  for (const c of hist.values()) {chance += (c / nT) ** 2;}

  const timeRecall = nT ? hit / nT : 0;
  const timePrecision = nO ? hit / nO : 0;
  const timeF1 = (timePrecision + timeRecall) > 0 ? (2 * timePrecision * timeRecall) / (timePrecision + timeRecall) : 0;

  /* Онсеты: строго 1-к-1 по IoU + порогу начала; промахи НЕ выпадают из знаменателя. */
  const cand = [];
  for (let i = 0; i < truth.length; i++) {
    for (let j = 0; j < ours.length; j++) {
      const t = truth[i], g = ours[j];
      const inter = Math.min(t.endSec, g.endSec) - Math.max(t.startSec, g.startSec);
      if (inter <= 0) {continue;}
      const uni = Math.max(t.endSec, g.endSec) - Math.min(t.startSec, g.startSec);
      const iou = uni > 0 ? inter / uni : 0;
      if (iou >= (opts.iouMin ?? 0.5) && Math.abs(t.startSec - g.startSec) <= (opts.onsetMaxSec ?? 0.15)) {cand.push({ iou, i, j });}
    }
  }
  cand.sort((a, b) => b.iou - a.iou);
  const ut = new Set(), uo = new Set(), onsets = [];
  for (const c of cand) {
    if (ut.has(c.i) || uo.has(c.j)) {continue;}
    ut.add(c.i); uo.add(c.j);
    onsets.push(Math.abs(truth[c.i].startSec - ours[c.j].startSec) * 1000);
  }
  onsets.sort((a, b) => a - b);
  const q = p => (onsets.length ? onsets[Math.min(onsets.length - 1, Math.floor(p * onsets.length))] : null);

  return {
    /* Вердикт по двум независимым условиям (Гвен, C-1/C-2):
       1) chance материала ≥ 0.5 ⇒ материал низкоэнтропийный, высоту не публикуем;
       2) lift ≤ 0 ⇒ мы не выше случайной базы, публиковать как «качество» нельзя. */
    verdict: chance >= (opts.entropyGate ?? 0.5)
      ? 'PITCH_NOT_MEASURABLE'
      : (100 * (hit / Math.max(1, nO) - chance) <= 0 ? 'BELOW_CHANCE' : 'OK'),
    nTruthFrames: nT, nOursFrames: nO, nTruthNotes: truth.length, nOursNotes: ours.length,
    timeRecall, timePrecision, timeF1,
    chance, liftPP: 100 * (timePrecision - chance),
    classRecall: nT ? clsHit / nT : 0,
    onsetMedMs: q(0.5), onsetP90Ms: q(0.9),
    onsetMissRate: 1 - ut.size / truth.length,
    unmatchedOursRate: 1 - uo.size / ours.length,
    polyTruthRate: polyT / Math.max(1, nT), polyOursRate: polyO / Math.max(1, nO),
    /* октавы двумя знаменателями (правка по B-06): на выданных кадрах и на кадрах ИСТИНЫ */
    octRateEmitted: nO ? (octOff / nO) : 0,
    octRateTruth: nT ? (octOff / nT) : 0,
    pMax: (() => { let m2 = 0; for (const c2 of hist.values()) { m2 = Math.max(m2, c2); } return nT ? m2 / nT : 0; })(),
  };
}

/** Случайная база: оценки «сколько даст шум». Тасуем ВЫСОТЫ наших нот (времена — как есть). */
export function shuffleBaseline(truth, ours, runs = 30, seed = 1) {
  let st = seed >>> 0;
  const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const pitches = ours.map(o => o.midi);
  const legacyR = [], legacyP = [], frameR = [], frameP = [], lifts = [];
  for (let r = 0; r < runs; r++) {
    const sh = pitches.slice();
    for (let i = sh.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [sh[i], sh[j]] = [sh[j], sh[i]];
    }
    const noisy = ours.map((o, i) => ({ startSec: o.startSec, endSec: o.endSec, midi: sh[i] }));
    const a = score(truth, noisy);
    const b = scoreFrame(truth, noisy);
    legacyR.push(a.recall); legacyP.push(a.precision);
    if (b && b.timeRecall !== undefined) {frameR.push(b.timeRecall); frameP.push(b.timePrecision); lifts.push(b.liftPP);}
  }
  const med = arr => { const s = arr.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  return {
    runs,
    legacyRecall: med(legacyR), legacyPrecision: med(legacyP),
    frameRecall: med(frameR), framePrecision: med(frameP), frameLiftPP: med(lifts),
  };
}

/* ───── выравнивание истины на запись ─────
 * Фанатская MIDI-транскрипция обычно в ровном темпе, запись — «живая». Без выравнивания
 * мы будем мерить расхождение темпа, а не качество движка. Theil–Sen (медиана наклонов)
 * по парам «нота истины ↔ ближайшее начало у нас» даёт сдвиг b и масштаб a: t′ = a·t + b.
 */
export function fitTimeWarp(truth, ours, opts = {}) {
  const tolSec = opts.tolSec ?? 0.12;      // «попал по времени» для оценки выравнивания
  const maxShift = opts.maxShiftSec ?? 6;
  /* Совпадение считаем только если согласны И время, И высота (с точностью до октавы).
     Без этого на плотном вокале любой глобальный сдвиг «что-то находит» — и мы публикуем
     выравнивание пары РАЗНЫХ записей как результат (поймано на OSC 17.11). */
  const T = truth.map(t => ({ t: t.startSec, m: t.midi })).sort((a, b) => a.t - b.t);
  const O = ours.map(o => ({ t: o.startSec, m: o.midi })).sort((a, b) => a.t - b.t);
  if (T.length < 10 || O.length < 5) {return {a: 1, b: 0, n: 0, hitsZero: 0, note: 'мало нот'};}
  const pitchOk = (m1, m2) => {
    const d = Math.abs(((Math.round(m1) - Math.round(m2)) % 12 + 12) % 12);
    return Math.min(d, 12 - d) <= 1;
  };

  /** Сколько нот истины находят «свою» ноту у нас (время ±tol и высота с точн. до октавы). */
  const count = (a, b) => {
    let hits = 0;
    for (const t of T) {
      const x = a * t.t + b;
      let lo = 0, hi = O.length - 1, start = -1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (O[mid].t >= x - tolSec) {start = mid; hi = mid - 1;} else {lo = mid + 1;} }
      if (start < 0) {continue;}
      for (let k = start; k < O.length && O[k].t <= x + tolSec; k++) {
        if (pitchOk(O[k].m, t.m)) {hits++; break;}
      }
    }
    return hits;
  };

  let best = {a: 1, b: 0, hits: -1};
  for (let a = 0.96; a <= 1.04001; a += 0.002) {
    for (let b = -maxShift; b <= maxShift; b += 0.04) {
      const h = count(a, b);
      if (h > best.hits) {best = {a, b, hits: h};}
    }
  }
  for (let a = best.a - 0.002; a <= best.a + 0.00201; a += 0.0005) {
    for (let b = best.b - 0.04; b <= best.b + 0.0401; b += 0.01) {
      const h = count(a, b);
      if (h > best.hits) {best = {a, b, hits: h};}
    }
  }
  const hitsZero = count(1, 0);
  let a = best.a, b = best.b;
  for (let k = 0; k < 3; k++) {
    const res = [];
    for (const t of T) {
      const x = a * t.t + b;
      let lo = 0, hi = O.length - 1, start = -1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (O[mid].t >= x - tolSec) {start = mid; hi = mid - 1;} else {lo = mid + 1;} }
      if (start < 0) {continue;}
      for (let j = start; j < O.length && O[j].t <= x + tolSec; j++) {
        if (pitchOk(O[j].m, t.m)) {res.push(O[j].t - a * t.t); break;}
      }
    }
    if (res.length < 5) {break;}
    res.sort((x, y) => x - y);
    const med = res[Math.floor(res.length / 2)];
    if (Math.abs(med) < 1e-4) {break;}
    b = med;
  }
  /* Плато: сколько (a,b) дают тот же максимум в пределах 2 %.
     Узкое плато ⇒ параметры определены; широкое ⇒ выравнивание неоднозначно (Гвен, C-3). */
  let plateau = 0, spreadA = 0, spreadB = 0;
  {
    const near = [];
    for (let aa = best.a - 0.01; aa <= best.a + 0.0101; aa += 0.002) {
      for (let bb = best.b - 0.30; bb <= best.b + 0.3001; bb += 0.02) {
        if (count(aa, bb) >= best.hits * 0.98) {near.push([aa, bb]);}
      }
    }
    if (near.length) {
      plateau = near.length;
      spreadA = Math.max(...near.map(x => x[0])) - Math.min(...near.map(x => x[0]));
      spreadB = Math.max(...near.map(x => x[1])) - Math.min(...near.map(x => x[1]));
    }
  }
  return {a, b, n: best.hits, hitsZero, plateau, spreadA, spreadB, note: ''};
}

/* ───── сравнение ───── */
const cls = m => ((Math.round(m) % 12) + 12) % 12;

export { buildMidi };
export function score(truth, ours) {
  const used = new Set();
  let clsHits = 0, octHits = 0;
  const onsets = [];
  for (const g of ours) {
    let best = -1, bestOv = 0;
    truth.forEach((t, i) => {
      const ov = Math.min(g.endSec, t.endSec) - Math.max(g.startSec, t.startSec);
      if (ov > bestOv) { bestOv = ov; best = i; }
    });
    const t = best >= 0 ? truth[best] : null;
    const minLen = t ? Math.min(g.endSec - g.startSec, t.endSec - t.startSec) : 0;
    if (t && bestOv >= 0.5 * minLen) {
      used.add(best);
      if (cls(g.midi) === cls(t.midi) || Math.abs(g.midi - t.midi) <= 0.5) { clsHits++; }
      if (Math.abs(g.midi - t.midi) <= 0.5) { octHits++; }
      onsets.push(Math.abs(g.startSec - t.startSec) * 1000);
    }
  }
  const recall = truth.length ? used.size / truth.length : 0;
  const precision = ours.length ? clsHits / ours.length : 0;
  const octave = clsHits ? octHits / clsHits : 0;
  const f1 = (precision + recall) ? (2 * precision * recall) / (precision + recall) : 0;
  const onset = onsets.length ? onsets.slice().sort((a, b) => a - b)[Math.floor(onsets.length / 2)] : NaN;
  return {
    nTruth: truth.length, nOurs: ours.length, nMatched: used.size,
    recall, precision, octave, f1, onsetMs: onset,
    chance: 0.51,            // шанс для ±25 ¢ при сетке 100 ¢ и Math.round
    chance50: 1.0,           // шанс для ±50 ¢ — почему «попал по классу» = 100% шанса
  };
}


/* ───── разбор ошибок по классам ─────
 * Босс сформулировал задачу как «смотрим на ошибки нашего движка в сравнении с MIDI»:
 * одной цифры recall для этого мало. Классы: пропуск, лишнее, чужая высота, октава, сдвиг.
 */
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = m => `${NOTE_NAMES[((Math.round(m) % 12) + 12) % 12]}${Math.floor(Math.round(m) / 12) - 1}`;

export function diagnose(truth, ours, tolSec = 0.06) {
  const usedTruth = new Set();
  const missed = [], extra = [], wrongPitch = [], octaveErr = [], onsetShift = [];
  for (const g of ours) {
    let best = -1, bestOv = 0;
    truth.forEach((t, i) => {
      const ov = Math.min(g.endSec, t.endSec) - Math.max(g.startSec, t.startSec);
      if (ov > bestOv) {bestOv = ov; best = i;}
    });
    const t = best >= 0 ? truth[best] : null;
    const minLen = t ? Math.min(g.endSec - g.startSec, t.endSec - t.startSec) : 0;
    if (!t || bestOv < 0.5 * minLen) { extra.push({ t: +g.startSec.toFixed(2), midi: g.midi, note: nameOf(g.midi), len: +(g.endSec - g.startSec).toFixed(2) }); continue; }
    usedTruth.add(best);
    const d = g.midi - t.midi;
    if (Math.abs(d) <= 0.5) {
      const dt = g.startSec - t.startSec;
      if (Math.abs(dt) > tolSec) { onsetShift.push({ t: +t.startSec.toFixed(2), dtMs: Math.round(1000 * dt), note: nameOf(t.midi) }); }
    } else if (Math.abs(Math.abs(d) - 12) <= 0.5) {
      octaveErr.push({ t: +t.startSec.toFixed(2), true: nameOf(t.midi), got: nameOf(g.midi), dir: d > 0 ? '+' : '−', len: +(t.endSec - t.startSec).toFixed(2) });
    } else {
      wrongPitch.push({ t: +t.startSec.toFixed(2), true: nameOf(t.midi), got: nameOf(g.midi), cents: Math.round(100 * (g.midi - t.midi)) });
    }
  }
  // «пропуск + лишнее» на одном и том же месте — это НЕ две ошибки, а сдвиг начала:
  // склеиваем такие пары в отдельный класс, иначе отчёт завышает и потери, и ложные ноты.
  const freeTruth = truth.map((t, i) => ({ t, i })).filter(x => !usedTruth.has(x.i));
  for (let k = extra.length - 1; k >= 0; k--) {
    const g = extra[k];
    let bi = -1, bd = Infinity;
    freeTruth.forEach((x, j) => {
      const dt = Math.abs(x.t.startSec - g.t);
      if (dt < bd && dt <= 0.25 && Math.abs(x.t.midi - g.midi) <= 2) {bd = dt; bi = j;}
    });
    if (bi >= 0) {
      const x = freeTruth[bi];
      usedTruth.add(x.i);
      onsetShift.push({ t: +x.t.startSec.toFixed(2), dtMs: Math.round(1000 * (g.t - x.t.startSec)), note: nameOf(x.t.midi) });
      extra.splice(k, 1);
      freeTruth.splice(bi, 1);
    }
  }
  truth.forEach((t, i) => { if (!usedTruth.has(i)) { missed.push({ t: +t.startSec.toFixed(2), note: nameOf(t.midi), len: +(t.endSec - t.startSec).toFixed(2) }); } });
  const lens = a => a.map(x => x.len ?? 0).sort((x, y) => x - y);
  const medLen = a => { const l = lens(a); return l.length ? l[Math.floor(l.length / 2)] : 0; };
  return {
    missed, extra, wrongPitch, octaveErr, onsetShift,
    summary: {
      missed: missed.length, extra: extra.length, wrongPitch: wrongPitch.length,
      octaveErr: octaveErr.length, onsetShift: onsetShift.length,
      missedMedLen: +medLen(missed).toFixed(2), extraMedLen: +medLen(extra).toFixed(2),
    },
  };
}

/* ───── selftest: генерируем MIDI и проверяем парсер ───── */
function buildMidi(notes, division = 480, usPerQuarter = 500000) {
  const secToTick = s => Math.round(s * 1e6 / usPerQuarter * division);
  const evs = [];
  for (const n of notes) {
    evs.push({ t: secToTick(n.startSec), type: 'on', midi: n.midi });
    evs.push({ t: secToTick(n.endSec), type: 'off', midi: n.midi });
  }
  evs.sort((a, b) => a.t - b.t || (a.type === 'off' ? -1 : 1));
  const bytes = [];
  const pushVar = v => {
    const out = [v & 0x7f];
    while ((v >>= 7)) { out.unshift((v & 0x7f) | 0x80); }
    out.forEach(b => bytes.push(b));
  };
  // tempo meta
  let last = 0;
  bytes.push(0x00, 0xff, 0x51, 0x03, (usPerQuarter >> 16) & 0xff, (usPerQuarter >> 8) & 0xff, usPerQuarter & 0xff);
  for (const e of evs) {
    pushVar(e.t - last); last = e.t;
    bytes.push(e.type === 'on' ? 0x90 : 0x80, e.midi, e.type === 'on' ? 100 : 0);
  }
  pushVar(0); bytes.push(0xff, 0x2f, 0x00);
  const trackLen = bytes.length;
  const head = Buffer.alloc(14);
  head.write('MThd', 0); head.writeUInt32BE(6, 4); head.writeUInt16BE(0, 8);
  head.writeUInt16BE(1, 10); head.writeUInt16BE(division, 12);
  const trkHead = Buffer.alloc(8);
  trkHead.write('MTrk', 0); trkHead.writeUInt32BE(trackLen, 4);
  return Buffer.concat([head, trkHead, Buffer.from(bytes)]);
}

function pct(v) { return `${(100 * v).toFixed(1)}%`; }

function selftest() {
  const truth = [
    { startSec: 0.5, endSec: 1.0, midi: 61 }, { startSec: 1.1, endSec: 1.7, midi: 63 },
    { startSec: 1.8, endSec: 2.4, midi: 66 }, { startSec: 2.5, endSec: 3.2, midi: 61 },
  ];
  const mid = buildMidi(truth);
  const { notes: parsed, division, tempos } = parseMidi(mid);
  let ok = parsed.length === truth.length;
  if (!ok) {console.log('DEBUG parsed:', JSON.stringify({ division, tempos, parsed }));}
  for (let i = 0; i < truth.length; i++) {
    if (Math.abs(parsed[i].midi - truth[i].midi) > 0) ok = false;
    if (Math.abs(parsed[i].startSec - truth[i].startSec) > 0.01) ok = false;
  }
  // наши ноты = истина с двумя сдвигами: одна на октаву выше, одна пропущена
  const ours = [
    { startSec: 0.52, endSec: 1.0, midi: 61 }, { startSec: 1.1, endSec: 1.6, midi: 63 },
    { startSec: 1.8, endSec: 2.4, midi: 78 },                      // +октава
  ];
  const s = score(parsed, ours);
  console.log('SELFTEST парсер:', ok ? 'OK' : 'FAIL', '· нот из MIDI:', parsed.length);
  console.log(`recall ${pct(s.recall)} (${s.nMatched}/${s.nTruth}) · precision ${pct(s.precision)} (${s.nOurs}) · octave ${pct(s.octave)} · onset ${s.onsetMs.toFixed(0)} мс · F1 ${s.f1.toFixed(2)}`);
  return ok;
}

function main() {
  const args = process.argv.slice(2);
  const get = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  if (args.includes('--selftest')) { process.exit(selftest() ? 0 : 1); }
  // 902 · --info: что вообще лежит в .mid (для истины это первая проверка):
  // число нот, диапазон, время, темп. Не «сколько наврал движок», а «что мы подаём как истину».
  // 902 · --entropy: chance материала (Σp²) без аудио и без наших нот.
  // Если chance ≥ 0.5 — материал низкоэнтропийный (речитатив/одна высота), высоту на нём
  // измерять нельзя вообще. Стоит миллисекунды, поэтому гоняем ДО поиска стема (идея Гвен, C8).
  const entropyPath = get('--entropy');
  if (entropyPath) {
    const n = parseMidi(readFileSync(entropyPath)).notes;
    const byTime = new Map(), byCount = new Map();
    let total = 0;
    for (const x of n) {
      const k = Math.round(x.midi);
      const d = x.endSec - x.startSec;
      byTime.set(k, (byTime.get(k) ?? 0) + d);
      byCount.set(k, (byCount.get(k) ?? 0) + 1);
      total += d;
    }
    const chanceOf = (m, tot) => { let c = 0; for (const v of m.values()) { c += (v / tot) ** 2; } return c; };
    const cT = chanceOf(byTime, total);
    const cC = chanceOf(byCount, n.length);
    const pitches = [...byTime.keys()].sort((a, b) => a - b);
    const top = [...byTime.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, v]) => `${k} (${(100 * v / total).toFixed(0)}%)`);
    console.log(`# entropy · ${entropyPath}`);
    console.log(`нот ${n.length} · различных высот **${pitches.length}** · диапазон ${pitches[0]}–${pitches[pitches.length - 1]}`);
    console.log(`**chance по времени = ${(100 * cT).toFixed(1)}%** · chance по числу нот = ${(100 * cC).toFixed(1)}%`);
    console.log(`самые частые высоты: ${top.join(' · ')}`);
    /* База обязана быть max(Σp², p_max, шум нуля): Σp² — шанс СЛУЧАЙНОГО угадывания,
       а лучший константный предиктор (дрон) даёт p_max. Потолок дрона = (k−1)/(4k)
       (аналитика Гвен 17.11: p* = (k+1)/(2k), gap_max = (k−1)/(4k)). */
    let pMax = 0;
    for (const v of byTime.values()) { pMax = Math.max(pMax, v / total); }
    const k = byTime.size;
    const droneCeil = (k - 1) / (4 * k);
    const droneLift = pMax - cT;
    console.log(`**p_max = ${(100 * pMax).toFixed(1)}%** (дрон, одна высота всё время) · потолок дрона (k−1)/(4k) = ${(100 * droneCeil).toFixed(1)} пп при k=${k}`);
    console.log(`база обязана быть max(Σp², p_max) = **${(100 * Math.max(cT, pMax)).toFixed(1)}%** ⇒ lift дрона над Σp² = ${(100 * droneLift).toFixed(1)} пп`);
    console.log(`вердикт: ${cT >= 0.5 ? '**ВЫСОТА НЕ ИЗМЕРИМА** — материал низкоэнтропийный, движок на нём судить нельзя' : pMax >= 0.45 ? '**риск модальной базы** — p_max ≥ 45 %: константный детектор даёт почти максимум, высоту на этом материале публиковать нельзя без этой оговорки' : 'высота измерима (если найдётся звук), но порог ставить только над max(Σp², p_max)'}`);
  console.log('(порог перед публикацией: chance < 50 % И lift > 0 — см. score-vs-midi --frame)');
    return;
  }
  /* 902 · --pairs <file.json>: пакетная приёмка по МНОГИМ коротким сегментам
     (эталон с понотной разметкой из корпуса, а не один MIDI).
     Формат: [{ id, truth:[{startSec,endSec,midi}], ours:[...] }].
     Считаем кадрово по каждому сегменту и агрегируем (знаменатели — кадры). */
  const pairsPath = get('--pairs');
  if (pairsPath) {
    const pairs = JSON.parse(readFileSync(pairsPath, 'utf8'));
    const rows = [];
    let totT = 0, totO = 0, totHit = 0, totCls = 0, totOct = 0;
    const chances = [];
    for (const pr of pairs) {
      const truth = (pr.truth ?? []).filter(n => n.midi > 0);
      const ours = pr.ours ?? [];
      if (!truth.length) {continue;}
      const f = scoreFrame(truth, ours, { hopSec: 1024 / 48000 });
      if (f.verdict === 'NO_OUTPUT') {rows.push({ id: pr.id, notes: 0 }); continue;}
      rows.push({ id: pr.id, nT: f.nTruthFrames, nO: f.nOursFrames, timeR: f.timeRecall, timeP: f.timePrecision, chance: f.chance, lift: f.liftPP, miss: f.onsetMissRate, notes: f.nOursNotes });
      totT += f.nTruthFrames; totO += f.nOursFrames; totHit += Math.round(f.timeRecall * f.nTruthFrames); totCls += Math.round(f.classRecall * f.nTruthFrames);
      totOct += Math.round((f.octRateTruth ?? 0) * f.nTruthFrames);
      chances.push(f.chance);
    }
    const med = a => { const s2 = a.slice().sort((x, y) => x - y); return s2.length ? s2[Math.floor(s2.length / 2)] : 0; };
    const pct = v => `${(100 * v).toFixed(1)}%`;
    const totOctEmitted = totO ? totOct / totO : 0;
    const totOctTruth = totT ? totOct / totT : 0;
    const pooledR = totT ? totHit / totT : 0;
    const pooledP = totO ? totHit / totO : 0;
    const medChance = med(chances);
    console.log(`# батч-приёмка · сегментов **${rows.length}** · формат эталона: нота+длительность`);
    console.log('');
    console.log('| метрика | значение | n |');
    console.log('|---|---|---|');
    console.log(`| time recall (по кадрам истины, все сегменты) | **${pct(pooledR)}** | ${totT} кадров |`);
    console.log(`| time precision | **${pct(pooledP)}** | ${totO} наших кадров |`);
    console.log(`| **chance материала (медиана Σp² по сегментам)** | **${pct(medChance)}** | ${chances.length} сегментов |`);
    console.log(`| **lift** | **${(100 * (pooledP - medChance)).toFixed(1)} пп** | precision − chance |`);
    console.log(`| класс-высота (октава) | ${pct(totT ? totCls / totT : 0)} | ${totT} кадров |`);
    console.log(`| медиана time precision по сегментам | ${pct(med(rows.filter(r => r.timeP !== undefined).map(r => r.timeP)))} | ${rows.length} |`);
    console.log(`| октавы: на выданных кадрах | ${pct(totOctEmitted)} | ${totO} наших кадров |`);
    console.log(`| **октавы: на кадрах истины (честный знаменатель)** | ${pct(totOctTruth)} | ${totT} кадров истины |`);
    console.log(`| медиана промахов онсетов | ${pct(med(rows.filter(r => r.miss !== undefined).map(r => r.miss)))} | сегменты |`);
    return;
  }
  const infoPath = get('--info');
  if (infoPath) {
    const r = parseMidi(readFileSync(infoPath));
    const n = r.notes;
    const span = n.length ? `${Math.min(...n.map(x => x.startSec)).toFixed(1)}–${Math.max(...n.map(x => x.endSec)).toFixed(1)} с` : 'нет нот';
    const pr = n.length ? `${Math.min(...n.map(x => x.midi))} – ${Math.max(...n.map(x => x.midi))} (${n.length ? Math.max(...n.map(x => x.midi)) - Math.min(...n.map(x => x.midi)) + 1 : 0} полутонов)` : '—';
    const dur = n.length ? n.reduce((a, x) => a + (x.endSec - x.startSec), 0) : 0;
    const lens = n.map(x => x.endSec - x.startSec).sort((a, b) => a - b);
    console.log(`# info · ${infoPath}`);
    console.log(`нот: **${n.length}** · span: ${span} · высоты: ${pr}`);
    console.log(`division: ${r.division} · tempo: ${r.tempos.length ? (60e6 / r.tempos[0]).toFixed(1) + ' BPM' : 'нет'}`);
    if (n.length) {
      console.log(`длина ноты: медиана ${lens[Math.floor(lens.length / 2)].toFixed(2)} с · сумма звука ${dur.toFixed(1)} с · плотность ${(n.length / (Math.max(...n.map(x => x.endSec)) - Math.min(...n.map(x => x.startSec)))).toFixed(1)} нот/с`);
      // аудит истины: если MIDI «фортепианный», голос в нём размечен слишком дробно —
      // это важно знать ДО скоринга, иначе мы виним движок за артефакты стенда
      const short = n.filter(x => x.endSec - x.startSec < 0.1).length;
      const legato = n.slice(1).filter((x, i) => x.startSec - n[i].endSec < 0.03).length;
      const samePitch = n.slice(1).filter((x, i) => x.midi === n[i].midi).length;
      let jumps = 0;
      for (let i = 1; i < n.length; i++) { if (Math.abs(n[i].midi - n[i - 1].midi) >= 11) {jumps++;} }
      const p10 = lens[Math.floor(lens.length * 0.1)], p90 = lens[Math.floor(lens.length * 0.9)];
      console.log(`длины: p10 ${p10.toFixed(2)} с · p90 ${p90.toFixed(2)} с · короче 0.1 с — ${short} (${(100 * short / n.length).toFixed(0)}%) · легато ${legato} · та же высота подряд ${samePitch} · скачков ≥11 пт ${jumps}`);
    }
    return;
  }
  const midiPath = get('--midi'), notesPath = get('--notes');
  if (!midiPath || !notesPath) {
    console.error('нужно: --midi <файл.mid> --notes <real-notes.json>  (или --selftest)');
    process.exit(2);
  }
  const truth = parseMidi(readFileSync(midiPath)).notes;
  const data = JSON.parse(readFileSync(notesPath, 'utf8'));
  const ours = (data.notes ?? data).map(n => ({ startSec: n.startSec, endSec: n.endSec, midi: n.midi ?? n.midi }));
  // --align: сначала выравниваем время истины на запись, потом сравниваем.
  // Печатаем ОБА варианта: сырой (как есть) и выровненный — разница показывает,
  // сколько «ошибок» было расхождением темпа, а не ошибками движка.
  const wantAlign = args.includes('--align');
  let s = score(truth, ours);
  let aligned = null;
  let alignRefused = null;
  if (wantAlign && truth.length && ours.length) {
    const w = fitTimeWarp(truth, ours);
    /* 902 · защита от самообмана (17.11): если пара — РАЗНЫЕ записи, глобальный сдвиг всё равно
       что-то «найдёт» и нарисует красивое выравнивание. Требуем явного выигрыша и достаточного
       числа пар, иначе честно говорим «не выровнено» и НЕ печатаем выровненные метрики. */
    const gain = w.hitsZero > 0 ? w.n / w.hitsZero : 0;
    const share = truth.length ? w.n / truth.length : 0;
    const zeroShare = truth.length ? w.hitsZero / truth.length : 0;
    /* ⚠️ Находка Гвен (C-7): гейт «выигрыш ≥ ×1,25» отклонял 10 из 10 ИДЕАЛЬНО выровненных пар,
       потому что у них выигрывать нечего. Порядок проверок исправлен: сначала «сдвиг не нужен». */
    if (zeroShare >= 0.9) {
      aligned = { warp: { a: 1, b: 0, n: w.hitsZero, hitsZero: w.hitsZero, note: 'сдвиг не требуется' }, s: null, noWarpNeeded: true };
    } else if (w.hitsZero === 0 || gain < 1.25 || share < 0.30) {
      alignRefused = {warp: w, gain: +gain.toFixed(2), share: +(100 * share).toFixed(1)};
    } else if (Math.abs(w.a - 1) > 1e-4 || Math.abs(w.b) > 1e-4) {
      const warped = truth.map(t => ({ ...t, startSec: w.a * t.startSec + w.b, endSec: w.a * t.endSec + w.b }));
      aligned = { warp: w, s: score(warped, ours) };
    } else {
      aligned = { warp: w, s: null };
    }
  }
  const lines = [
    `# score-vs-midi · ${midiPath} ↔ ${notesPath}`,
    '',
    `| метрика | значение | n |`,
    `|---|---|---|`,
    `| recall | **${pct(s.recall)}** | ${s.nMatched}/${s.nTruth} |`,
    `| precision (по классу) | **${pct(s.precision)}** | ${s.nOurs} наших |`,
    `| octave (точная октава) | **${pct(s.octave)}** | из ${s.nMatched} совпавших |`,
    `| onset \|Δ\| медиана | **${Number.isFinite(s.onsetMs) ? s.onsetMs.toFixed(0) + ' мс' : 'n/a'}** | ${s.nMatched} |`,
    `| F1 | **${s.f1.toFixed(2)}** | — |`,
    `| chance (для сравнения) | ${pct(s.chance)} @±25¢ · ${pct(s.chance50)} @±50¢ | — |`,
    ...(alignRefused ? [
      '',
      `**выравнивание отклонено:** совпадение слишком слабое (пар ${alignRefused.warp.n} при сдвиге 0 — ${alignRefused.warp.hitsZero}; выигрыш ×${alignRefused.gain}, покрытие истины ${alignRefused.share} %) ⇒ пара похожа на РАЗНЫЕ записи, выровненные метрики не публикуем.`,
    ] : aligned ? (aligned.s ? [
      '',
      `**выравнивание на запись:** масштаб ×${aligned.warp.a.toFixed(4)} (темп ${(100 * aligned.warp.a).toFixed(1)} %), сдвиг ${(1000 * aligned.warp.b).toFixed(0)} мс, пар ${aligned.warp.n}${aligned.warp.plateau ? ` · плато ${aligned.warp.plateau} точек (drift ${(1000 * (aligned.warp.spreadA * 156 + aligned.warp.spreadB)).toFixed(0)} мс)` : ''}`,
      `| выровнено | значение | n |`,
      `|---|---|---|`,
      `| recall | **${pct(aligned.s.recall)}** | ${aligned.s.nMatched}/${aligned.s.nTruth} |`,
      `| precision | **${pct(aligned.s.precision)}** | ${aligned.s.nOurs} наших |`,
      `| octave | **${pct(aligned.s.octave)}** | из ${aligned.s.nMatched} |`,
      `| onset |Δ| медиана | **${Number.isFinite(aligned.s.onsetMs) ? aligned.s.onsetMs.toFixed(0) + ' мс' : 'n/a'}** | ${aligned.s.nMatched} |`,
      `| F1 | **${aligned.s.f1.toFixed(2)}** | — |`,
    ] : [`**выравнивание не требуется:** пара уже совпадает (совпало ${aligned.warp.n} нот при нулевом сдвиге).`]) : []),
    '',
    `Порогов приёмки (902/702): recall ≥ 90 % · precision ≥ 85 % · octave ≥ 95 % · onset ≤ 60 мс · F1 ≥ 0.87`,
  ];
  console.log(lines.join('\n'));
  if (args.includes('--errors')) {
    const dg = diagnose(truth, ours);
    const fmt = list => list.slice(0, 6).map(x => JSON.stringify(x)).join(' · ') || '—';
    console.log('');
    console.log(`## разбор ошибок (n=${ours.length} наших, ${truth.length} истина)`);
    console.log(`| класс | n | медиана длины | примеры`);
    console.log(`|---|---|---|---`);
    console.log(`| пропущено (есть в MIDI, нет у нас) | **${dg.summary.missed}** | ${dg.summary.missedMedLen} с | ${fmt(dg.missed)}`);
    console.log(`| лишнее (есть у нас, нет в MIDI) | **${dg.summary.extra}** | ${dg.summary.extraMedLen} с | ${fmt(dg.extra)}`);
    console.log(`| октавная ошибка | **${dg.summary.octaveErr}** | — | ${fmt(dg.octaveErr)}`);
    console.log(`| чужая высота (не октава) | **${dg.summary.wrongPitch}** | — | ${fmt(dg.wrongPitch)}`);
    console.log(`| сдвиг начала > 60 мс | **${dg.summary.onsetShift}** | — | ${fmt(dg.onsetShift)}`);
  }
  if (args.includes('--frame')) {
    const f = scoreFrame(truth, ours);
    if (f.verdict === 'NO_TRUTH' || f.verdict === 'NO_OUTPUT') {
      console.log(`\n## кадровые метрики: ${f.verdict}`);
    } else {
      const pct = v => `${(100 * v).toFixed(1)}%`;
      console.log('');
      console.log('## кадровые метрики (знаменатели — кадры, нарезка нот не влияет)');
      console.log('| метрика | значение | n |');
      console.log('|---|---|---|');
      console.log(`| time recall | **${pct(f.timeRecall)}** | ${f.nTruthFrames} кадров истины |`);
      console.log(`| time precision | **${pct(f.timePrecision)}** | ${f.nOursFrames} наших кадров |`);
      console.log(`| time F1 | **${f.timeF1.toFixed(3)}** | — |`);
      console.log(`| **chance материала (Σp²)** | **${pct(f.chance)}** | распределение высот истины |`);
      console.log(`| **lift** | **${f.liftPP >= 0 ? '+' : ''}${f.liftPP.toFixed(1)} пп** | precision − chance |`);
      console.log(`| класс-высота (октава) | ${pct(f.classRecall)} | ${f.nTruthFrames} |`);
      console.log(`| onset медиана / p90 | ${f.onsetMedMs ?? '—'} / ${f.onsetP90Ms ?? '—'} мс | ${f.nTruthNotes} нот истины |`);
      console.log(`| промахи онсетов | **${pct(f.onsetMissRate)}** | ${f.nTruthNotes} (промахи НЕ выпадают) |`);
      console.log(`| несопоставленных наших | ${pct(f.unmatchedOursRate)} | ${f.nOursNotes} |`);
      console.log(`| полифония истины / нашей | ${pct(f.polyTruthRate)} / ${pct(f.polyOursRate)} | кадры |`);
      console.log(`| вердикт | **${f.verdict}** | ${f.verdict === 'PITCH_NOT_MEASURABLE' ? 'материал низкоэнтропийный — высоту не публикуем' : f.verdict === 'BELOW_CHANCE' ? 'мы не выше случайной базы — как качество не публикуем' : 'высота измерима, результат выше шанса'} |`);
    }
  }
  const shArg = get('--shuffle');
  if (shArg) {
    const b = shuffleBaseline(truth, ours, Number(shArg) || 30);
    const pct = v => `${(100 * v).toFixed(1)}%`;
    console.log('');
    console.log(`## случайная база (${b.runs} перемешиваний высот наших нот)`);
    console.log(`| метрика | случайная база | у нас |`);
    console.log(`|---|---|---|`);
    console.log(`| legacy recall (нотный, слеп к высоте) | ${pct(b.legacyRecall)} | ${pct(s.recall)} |`);
    console.log(`| legacy precision | ${pct(b.legacyPrecision)} | ${pct(s.precision)} |`);
    console.log(`| кадровый recall | ${pct(b.frameRecall)} | ${pct(scoreFrame(truth, ours).timeRecall)} |`);
    console.log(`| кадровый precision | ${pct(b.framePrecision)} | ${pct(scoreFrame(truth, ours).timePrecision)} |`);
    console.log(`| кадровый lift | ${b.frameLiftPP.toFixed(1)} пп | ${scoreFrame(truth, ours).liftPP.toFixed(1)} пп |`);
  }
  const out = get('--json');
  if (out) { writeFileSync(out, JSON.stringify({ midiPath, notesPath, raw: s, aligned: aligned?.s ?? null, warp: aligned?.warp ?? null, diagnose: diagnose(truth, ours) }, null, 1)); }
}
// CLI запускается только при прямом вызове; при import — молчит (библиотечный режим)
const __isMain = process.argv[1] && process.argv[1].endsWith('score-vs-midi.mjs');
if (__isMain) {main();}
