#!/usr/bin/env node
/**
 * 902 · экспорт нашего контура в контракт визуала v1 (P1).
 * Вход: contour JSON экспортёра ({meta, reference:[{t,f0Cents,conf,rms,depth,flags,...}]}).
 * Выход: payload v1 {meta, ref, seams, units} — готов к `adaptV1` полотна Пич_Визуала.
 *
 * Маски: M1 (экспортёр). voiced = flags&1 — знаменатель всех масок.
 * Клоки: кадры в сэмплах контента, единицы — в секундах транспорта (clockMap).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildClockMap, buildSeams, maskStats, MASK_DEFS, stableSha, tContentToTransportSec, unitsToTransport } from '../../../src/sandbox702/pitch/pitchviz.ts';

const HOP = 1024, SR = 44100;
/**
 * F2 (находка 51): живой гейт требует `conf ≥ octConfFloor (0,12)`, офлайн-экспортёр пола не проверял —
 * 73 / 264 суждённых кадра имели conf < 0,12. По умолчанию канон v1r13 не меняется;
 * `CONF_GATE=0.12` включает единый гейт (кандидат в v2r1). Значение — из канона движка.
 */
const CONF_GATE = process.env.CONF_GATE ? Number(process.env.CONF_GATE) : null;
const HOP_SEC = HOP / SR;

function reasonOf(f) {
  if (!(f.flags & 1)) return null;              // тишина/тихий звук — не отказ, а отсутствие высоты
  // 'outlier' снят: разметки выбросов нет (вместе с маской M3), значения без владельца не эмитим
  if (f.flags & 2) return 'residue';            // остаток: 2f/3f без f
  if (f.flags & 8) return 'mix';                // смесь: нецелый лаг
  if (f.flags & 4) return 'scream';             // апериодика: периодичности нет (крик/шум)
  if (f.depth >= 0.5) return 'depth';
  return null;
}

function buildUnits(ref, hopSec) {
  const voiced = (i) => !!(ref[i] && (ref[i].flags & 1));
  const runs = [];
  let st = -1;
  for (let i = 0; i < ref.length; i++) {
    const v = voiced(i);
    if (v && st < 0) st = i;
    if (!v && st >= 0) { runs.push([st, i - 1]); st = -1; }
  }
  if (st >= 0) runs.push([st, ref.length - 1]);
  const merged = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && (r[0] - last[1] - 1) * hopSec <= 0.35) last[1] = r[1];
    else merged.push([r[0], r[1]]);
  }
  const dur = (r) => (r[1] - r[0] + 1) * hopSec;
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let i = 0; i < merged.length; i++) {
      if (dur(merged[i]) >= 0.45) continue;
      const prev = merged[i - 1], next = merged[i + 1];
      const gp = prev ? (merged[i][0] - prev[1] - 1) * hopSec : 1e9;
      const gn = next ? (next[0] - merged[i][1] - 1) * hopSec : 1e9;
      if (gp <= 0.6 && gp <= gn) { prev[1] = merged[i][1]; merged.splice(i, 1); i--; changed = true; }
      else if (gn <= 0.6) { next[0] = merged[i][0]; merged.splice(i, 1); changed = true; }
    }
    if (!changed) break;
  }
  const phrases = merged.filter((r) => dur(r) >= 0.12);
  const lines = [];
  let cur = null;
  for (const ph of phrases) {
    const fits = cur && (ph[0] - cur[1] - 1) * hopSec < 0.7 && cur.parts < 4 && (ph[1] - cur[0] + 1) * hopSec <= 9;
    if (fits) { cur[1] = ph[1]; cur.parts++; }
    else { cur = { 0: ph[0], 1: ph[1], parts: 1 }; lines.push(cur); }
  }
  const blocks = [];
  let cb = null;
  for (const ln of lines) {
    const fits = cb && cb.lines < 6 && (ln[1] - cb[0] + 1) * hopSec <= 40;
    if (fits) { cb[1] = ln[1]; cb.lines++; }
    else { cb = { 0: ln[0], 1: ln[1], lines: 1 }; blocks.push(cb); }
  }
  return { phrases, lines: lines.map((l) => [l[0], l[1]]), blocks: blocks.map((b) => [b[0], b[1]]), words: [] };
}

function convert(srcPath, outPath, label) {
  const raw = JSON.parse(readFileSync(srcPath, 'utf8'));
  const ref = raw.reference;
  const sr = raw?.meta?.sampleRate ?? SR;
  const t0 = Math.round((ref[0]?.t ?? 0) * sr);
  const frames = ref.map((f) => {
    const voiced = !!(f.flags & 1);
    const reason = reasonOf(f);
    const c = f.f0Cents ?? null;
    const acoust = f.rms <= 0.00005 ? 'silence'
      : (f.rms < 0.05 ? 'quiet'
      : ((f.flags & 1) ? 'voiced' : 'loudNoPitch'));
    let gateReason = reason;
    if (!gateReason && CONF_GATE !== null && voiced && c !== null && (f.conf ?? 0) < CONF_GATE) {
      gateReason = 'low-conf';            // единый гейт: ядро не подтвердило — значит не судим
    }
    const ok = voiced && gateReason === null && c !== null;
    return {
      acoustic: acoust, needsVerdict: acoust === 'voiced',
      tContent: Math.round((f.t ?? 0) * sr),
      f0Cents: c,
      source: ok ? 'ref' : 'none',
      unconfirmed: !ok,
      conf: f.conf ?? 0,
      depth: f.depth ?? null,
      rms: f.rms ?? 0,
      octUp: false,
      kStar: ok ? 0 : null,
      vetoReason: gateReason,
      creak: false,
      residue: !!(f.flags & 2),
      voiced,
      // P3 (007 v3): класс вердикта прямо в кадре — визуалу не нужно выводить правило.
      //   settled — суждён и подтверждён (conf ≥ 0,45)
      //   soft    — суждён, вера ниже пола
      //   residue/mix — отказ (f0Cents = null)
      //   null    — не озвучен (тишина/тихий звук/громко без тона)
      // F1 (находка 51): `residue`/`mix` НЕСУТ f0Cents (высота остатка 2f/3f) — это улика, а не пустота.
      // Поэтому cls строится по вердикту: отказ → его причина; судился → settled/soft.
      cls: !voiced ? null
        : (gateReason !== null ? gateReason
        : ((f.conf ?? 0) >= 0.45 ? 'settled' : 'soft')),
    };
  });
  const cm = buildClockMap({ sr, tContent0: t0, offsetSec: 0 });
  // ШОВ = только озвученный кадр, который движок отказался судить. Тишина/тихий звук — не шов.
  const seams = buildSeams(frames.filter((f) => f.voiced), { maskId: 'M1', minGapSamples: Math.round(0.15 * sr), sr });
  const u = buildUnits(ref, HOP_SEC);
  const units = unitsToTransport(u, frames, cm, HOP);
  const ms = maskStats(frames, 'M1');
  // coversVoiced: шов покрывает озвученные кадры (иначе это акустическая пауза, не отказ)
  const voicedAt = (t) => frames.find((f) => f.tContent >= t)?.voiced === true;
  const step = HOP / sr;
  // K2 (Гвен_PE): секунды швов ≠ секунды кадров — слияние склеивает зазоры до 150 мс (+79–81 %).
  // Публикуем ОБА: `seamReasonsFrames` (счёт кадров) и `seamReasonsFramesSec` (кадры × шаг) — по ним и рисовать.
  // K2 (Гвен_PE): «шов» склеивает зазоры до 150 мс ⇒ секунды шва ≠ секунды кадров.
  // Считаем ОБЕ величины и раскладываем на два РАЗНЫХ класса:
  //   · refused  = residue|mix|scream|depth|outlier — движок НЕ судил (f0Cents = null);
  //   · soft     = low-conf — движок СУДИЛ, но вера ниже пола (f0Cents есть).
  const refusedOf = (f) => (f.voiced && f.source !== 'ref' ? (f.vetoReason ?? 'low-conf') : null);
  const softOf = (f) => (f.source === 'ref' && f.f0Cents !== null && f.conf < 0.45 ? 'low-conf' : null);
  const seamReasonsFrames = {};
  for (const f of frames) {
    const r = refusedOf(f) ?? softOf(f);
    if (!r) continue;
    seamReasonsFrames[r] = (seamReasonsFrames[r] || 0) + 1;
  }
  const seamReasonsFramesSec = {};
  for (const [k, v] of Object.entries(seamReasonsFrames)) seamReasonsFramesSec[k] = +(v * step).toFixed(2);
  const softLowConfFrames = frames.filter((f) => softOf(f) !== null).length;
  for (const s2 of seams) {
    s2.coversVoiced = voicedAt(s2.t0);
    s2.frames = frames.filter((f) => f.tContent >= s2.t0 && f.tContent < s2.t1 &&
      (refusedOf(f) === s2.reason || softOf(f) === s2.reason)).length;
    // refused = «движок не судил»: либо причина сама по себе отказ, либо внутри есть кадры source≠ref
    // (в режиме CONF_GATE часть low-conf-кадров становится отказом — шов это обязан отражать).
    const span = frames.filter((f) => f.tContent >= s2.t0 && f.tContent < s2.t1 && f.voiced &&
      (refusedOf(f) === s2.reason || softOf(f) === s2.reason));
    s2.refused = s2.reason !== 'low-conf' || span.some((f) => f.source !== 'ref');
    // 3 знака: при 2 знаках сумма по швам теряла 1,6 % (8,13 против 7,97 с) и рождала «третье число».
    s2.framesSec = +(s2.frames * step).toFixed(3);
    s2.fill = +(s2.framesSec / Math.max(1e-6, (s2.t1 - s2.t0) / sr)).toFixed(3);
  }

  const seamMergedSec = {};
  for (const s2 of seams) seamMergedSec[s2.reason] = +((seamMergedSec[s2.reason] || 0) + (s2.t1 - s2.t0) / sr).toFixed(2);
  const countA = (a) => frames.filter((f) => f.acoustic === a).length;
  const voicedN = frames.filter((f) => f.voiced).length;
  const judgedN = frames.filter((f) => f.source === 'ref').length;
  // overview: агрегат по ФРАЗАМ (а не по кадрам) — для обзора всего трека
  const px = [];
  for (const [a, b] of u.phrases) {
    const seg = frames.slice(a, b + 1);
    if (!seg.length) continue;
    const judged = seg.filter((f) => f.source === 'ref');
    const settled = judged.filter((f) => (f.conf ?? 0) >= 0.45);
    const refused = seg.filter((f) => f.voiced && f.source !== 'ref');
    const sil = seg.filter((f) => f.acoustic === 'silence');
    const qui = seg.filter((f) => f.acoustic === 'quiet');
    const cs = judged.map((f) => f.f0Cents).filter((v) => v !== null).sort((x, y) => x - y);
    // ДВЕ РАЗНЫЕ ВЕЛИЧИНЫ, и это осознанно:
    //  1) octPairs/octFlips/octSpread — устойчивость СУДИМОГО контура (соседние суждённые пары, шаг ≤ 2 хопа):
    //     именно её видит человек на ленте. На ней и работает режим «показания прибора шумят» (3 и 9 фраз).
    //  2) octUp/octDown — знак прыжков по всем кадрам с высотой (включая soft/residue/mix), соседние кадры
    //     без пропуска: доказательство «прибор шумит симметрично» по всему треку. Определение — Центр_51,
    //     воспроизведено до кадра (↑213/↓212, ↑287/↓290).
    const pairs = [];
    for (let i = 1; i < judged.length; i++) {
      if (judged[i].f0Cents === null || judged[i - 1].f0Cents === null) continue;
      if (judged[i].tContent - judged[i - 1].tContent > 2 * HOP) continue;
      pairs.push(Math.abs(judged[i].f0Cents - judged[i - 1].f0Cents));
    }
    const flips = pairs.filter((v) => v > 1100).length;
    const octSpread = pairs.length ? flips / pairs.length : null;
    let prevC = null, octUp = 0, octDown = 0;
    for (const f of seg) {
      if (f.f0Cents === null) {prevC = null; continue;}
      if (prevC !== null) {const d = f.f0Cents - prevC; if (d > 1100) octUp++; else if (d < -1100) octDown++;}
      prevC = f.f0Cents;
    }
    // C1 (007): «слышу почти всё» нельзя строить на judgeShare — он считает и кадры с conf<0.45.
    // settledShare = суждённые И подтверждённые ядром / все кадры фразы. На нём и слова, и только на нём.
    const settledShare = seg.length ? settled.length / seg.length : null;
    const reasons = {};
    for (const f of refused) if (f.vetoReason) reasons[f.vetoReason] = (reasons[f.vetoReason] || 0) + 1;
    // low-conf не входит в M1-отказы, но рисуется швом (f0 есть, уверенность ниже порога).
    // Считаем его здесь, чтобы `seamReasons` совпадал с тем, что реально штрихуется.
    const lowConf = judged.filter((f) => (f.conf ?? 0) < 0.45).length;
    if (lowConf) {
      reasons['low-conf'] = (reasons['low-conf'] || 0) + lowConf;
      refused.push(...judged.filter((f) => (f.conf ?? 0) < 0.45));
    }
    const topReason = Object.entries(reasons).sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    const pick = (q) => (cs.length ? +(cs[Math.min(cs.length - 1, Math.floor(cs.length * q))]).toFixed(0) : null);
    const seamReasons = Object.fromEntries(
      Object.entries(reasons).map(([k, v]) => [k, +(v * step).toFixed(2)]),
    );
    const refusedTotal = Object.values(seamReasons).reduce((a, b) => a + b, 0);
    const seamReasonsShare = Object.fromEntries(
      Object.entries(seamReasons).map(([k, v]) => [k, refusedTotal ? +(v / refusedTotal).toFixed(3) : 0]),
    );
    const tsec = (f) => +tContentToTransportSec(f.tContent, cm).toFixed(3);
    px.push({
      t0: tsec(seg[0]), t1: tsec(seg[seg.length - 1]),
      median: cs.length ? +cs[cs.length >> 1].toFixed(0) : null,
      p10: pick(0.10), p25: pick(0.25), p75: pick(0.75), p95: pick(0.95),
      judgedSec: +(judged.length * step).toFixed(2),
      refusedSec: +(refused.length * step).toFixed(2),
      silenceSec: +(sil.length * step).toFixed(2),
      quietSec: +(qui.length * step).toFixed(2),
      judgeShare: seg.length ? +(judged.length / seg.length).toFixed(3) : null,
      settledShare: settledShare === null ? null : +settledShare.toFixed(3),
      settledFrames: settled.length,
      judgeFrames: judged.length,
      // P2 (прототип v3): теплополосе и метке «громко, тон не разобрать» нужны знаменатели ФРАЗЫ
      totalFrames: seg.length,
      lnpFrames: seg.filter((f) => f.acoustic === 'loudNoPitch').length,
      lnpShare: seg.length ? +(seg.filter((f) => f.acoustic === 'loudNoPitch').length / seg.length).toFixed(3) : null,
      silenceFrames: sil.length,
      quietFrames: qui.length,
      octSpread: octSpread === null ? null : +octSpread.toFixed(3),
      octPairs: pairs.length,
      octFlips: flips,
      octUp,
      octDown,
      topReason, seamReasons, seamReasonsShare,
    });
  }

  const denominators = {
    framesTotal: frames.length,
    voiced: voicedN,
    judged: judgedN,
    refusedVoiced: voicedN - judgedN,
    silenceFrames: countA('silence'),
    quietFrames: countA('quiet'),
    silenceSec: +(countA('silence') * step).toFixed(2),
    quietSec: +(countA('quiet') * step).toFixed(2),
    loudNoPitchSec: +(countA('loudNoPitch') * step).toFixed(2),
    loudNoPitchFrames: countA('loudNoPitch'),
    voicedSec: +(voicedN * step).toFixed(2),
    judgedSec: +(judgedN * step).toFixed(2),
    refusedVoicedSec: +((voicedN - judgedN) * step).toFixed(2),
  };
  const payload = {
    meta: {
      contract: 'v1',
      // F7 (находка 51): stemSha — хэш содержимого стема, analyzerSha — версия анализатора.
      // Раньше здесь стояли метка-строка и отпечаток ВЫХОДА: для кэша P1b это две коллизии.
      stemSha: String(raw?.meta?.stemSha ?? stableSha('nostem:' + String(raw?.meta?.source ?? label))),
      // C1 (условие 51): эффективный conf-гейт — часть идентичности анализатора, иначе гейт-он/офф
      // прогоны одного стема неотличимы и ломают кэш P1b (precomputeSha).
      analyzerSha: String(raw?.meta?.analyzerSha ?? 'analyzer:unknown') + (CONF_GATE !== null ? ':confgate' + CONF_GATE : ':confgateoff'),
      confGate: CONF_GATE === null ? { enabled: false, value: null } : { enabled: true, value: CONF_GATE },
      // отпечаток самих выходных кадров — отдельное поле, честно названное
      // C3 (условие 51): outputSha видит вердикт — source/cls/vetoReason, а не только измерения,
      // иначе гейт-он и гейт-офф дают один и тот же отпечаток при разных кадрах и швах.
      outputSha: stableSha(JSON.stringify(frames.map((f) => [f.tContent, f.f0Cents, f.conf, f.depth, f.source, f.cls, f.vetoReason]))),
      unitsSha: null,
      sr, hopSamples: HOP, frameSamples: 2048, confFloor: 0.12,
      lagFrames: 0, seamClock: 'tContent',
      draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2, octUnreadable: 0.5 },
      maskId: 'M2', maskDefs: MASK_DEFS, clockMap: cm, unitsClock: 'transport',
      // Q5 (вопрос 51): публикуем ОБЕ маски с знаменателями — визуал не должен уметь пересчитывать
      maskStats: { M1: maskStats(frames, 'M1'), M2: maskStats(frames, 'M2') },
      widths: { rail: 930, fullscreen: 1900 },
      revision: CONF_GATE !== null ? 'v2r1' : 'v1r13',
      octaveSigns: (() => {
        let up = 0, dn = 0, n = 0, prev = null;
        for (const f of frames) {
          if (f.f0Cents === null) {prev = null; continue;}
          if (prev !== null) {n++; const d = f.f0Cents - prev; if (d > 1100) up++; else if (d < -1100) dn++;}
          prev = f.f0Cents;
        }
        return {up, down: dn, pairs: n, rule: 'соседние кадры без пропуска, |Δ| > 1100 ¢, любой источник с высотой'};
      })(),
      octSpreadMin: 0.2, octPairsMin: 8, ghostBand: 'p25-p75',
      quantSettledFloor: 0.45,
      seamReasonsFrames, seamReasonsFramesSec, seamMergedSec, softLowConfFrames,
      refusalRate: ms.refusalRate, denominators,
      quant: { jumpCents: 300, confirm: 2, nMin: 6, confFloor: 0.12 },
      precomputed: true, progress: 1, precomputeSha: null,
      writer: 'bridge',
    },
    ref: frames, voice: [], seams, units, overview: { phrases: px },
  };
  payload.meta.unitsSha = payload.meta.analyzerSha;
  payload.meta.precomputeSha = stableSha('pre:' + payload.meta.analyzerSha + ':' + payload.meta.stemSha);
  writeFileSync(outPath, JSON.stringify(payload));
  const sz = (JSON.stringify(payload).length / 1024 / 1024).toFixed(2);
  console.log(`${label}: кадров ${frames.length} · озвучено ${frames.filter((f) => f.voiced).length}`
    + ` · отказов M1 ${ms.refused}/${ms.denom} = ${(100 * (ms.refusalRate ?? 0)).toFixed(1)} %`
    + ` · швов ${seams.length} (≥1 с: ${seams.filter((s) => s.t1 - s.t0 >= sr).length})`
    + ` · фраз ${units.phrases.length} / строк ${units.lines.length} / блоков ${units.blocks.length}`
    + ` · overview ${px.length} · задержка нет`
    + ` · ${sz} МБ → ${outPath}`);
}

const [, , ...args] = process.argv;
if (args.length < 2) {
  console.error('usage: node pitchviz-export.mjs <contour.json> <out.json> [label]');
  process.exit(2);
}
convert(args[0], args[1], args[2] ?? 'stem');
