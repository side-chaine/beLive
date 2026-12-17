# 006 · E2-SYN + E7 · ОТЧЁТ (ДИАГНОСТИКА) · 2026-12-17

**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 (для цепочки 001→002→001→009 / OWNER)
**Основание:** pre-reg manifest E2-E7 (`team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json`) 
**SHA manifest:** `a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951` · **ADDENDUM-1:** `1811d55ee8f22061b8020a8605ca1d6bdd10b68db91c6796c5be755813c25c2f` (D_cov units + разнесение E2/E7/SYN-08 — учтено: §1/2/3/4/5 отдельно).
**Режим:** READ-ONLY диагностика. `src/` не тронут; дефолты/`F1_ALGORITHM_VERSION` (f1-v2-2026-12-11-ab)/golden #1/rev 3.4/§4 пороги не менялись; новые файлы только под `team-m/reports/research-detector-2026-12-17/e2e7/`; dev-флаги `?octmode`/`?variant` не использовались (URL search пуст).
**RUN-ID:** `20261217a` (E2 и E7). **TREE-ID:** ветка `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 (до/после всех прогонов — идентично).
**Ключевые артефакты (SHA-256):** 
- JSON результатов: `team-m/reports/research-detector-2026-12-17/e2e7/out/e2e7-result-20261217a.json` — `2fcbdfc2e306a29bf488e4a144106ed9c592484e72d9c6a729cbc42c8169cebb`
- `e2_capture.mjs` — `3f043c517b7e3629c6175b8bedeba07786854df47012990f214b13d43ebda24a` · `e7_arms.test.ts` — `2028533e67750c0b600012d6af762c2dad83af8b660776151b59435fe870eed2` · `e2e7_analyze.py` — `c6c494fa1b8f7307ad03f7ab9b96444ec1b8af8842f2f2597c1f51de3b2359b5` · `vitest.config.ts` — `aba23f41976c0a8d2e83efdae42d80a3e80b8169085b9967113e082566967299` · `make_report.py` — `692d298788297d7d024efd64c5433bed876ebddd452424c697e140967bd4337f`
- сырые выходы: `e2e7/out/e2/{A1,A2,A3}/SYN-xx/{raw-frames.json,f1-frames.json,f1-contour.json,call-meta.json}` (48 `call-meta.json`), `e2e7/out/a4/SYN-xx/{deepest-raw.json,call-meta.json}`, `e2e7/out/e7/{B1..B6}/SYN-xx/{f1-frames.json,f1-contour.json,call-meta.json}` (72 `call-meta.json`), `run-*.json` на плечо.

## 0. Определения (per manifest + ADDENDUM-1)

- `e_i` (¢) = `point.cents − truthMidi_i*100`; `paired` = out voiced && truth voiced; F1RT out voiced = `cents!==null && conf>=0.5`.
- **классы (E1 §0, взаимоисключающие, приоритет сверху вниз):** range (truth f0 <65.04 или >1066.67 Гц; подклассы range-missed/range-octdown/range-octup/range-other), octave-down/up (in-range paired, |e|∈[950,1450]¢), onset/tail (onset_pitch |e|>50 не октава на краю 50 мс; onset_missed — пропуск voiced на краю; inherited — out voiced на truth-unvoiced кадре, окно 2048 сэмплов перекрывает truth-сегмент), other (medium 50<|e|≤200; gross 200<|e|<950; far ≥1450; missed interior; false_clean — false-voiced в чистой тишине), ok (|e|≤50, отдельно ok>25).
- **E-сетка:** interior `[t0+edge; t1−edge]`, edge 50 мс (SYN-02 — 100 мс); SYN-10/11 — все кадры; SYN-12 — кадры внутри truth-сегментов.
- **События V3:** строгие серии по последовательным индексам точек (paired, octave-like, один знак) на полной последовательности кейса: n≥2 событие, n≥3 sustained, n≥8 long; `D_cov_ms = ((n−1)*1024+2048)/48000*1000` мс (ADDENDUM-1 §1).
- **Знаменатели per class:** `tv` = truth-voiced кадры кейса; `pair` = paired-кадры; `tu` = truth-unvoiced кадры. В таблицах ячейка = `num/den/share%`; сопоставление класса знаменателю — по `DEN` (range*/onset_missed/other_missed→tv; octdown/octup/onset_pitch/other_medium,gross,far/ok/ok>25→pair; onset_inherited/other_false_clean→tu).
- **Цель success_target (общий ориентир, не доказательство фикса):** SYN-07 sub−6 (`segs6`): octave-down E-кадры ≤89 (baseline 178 = 89+89) И sustained octave-down события в segs6 ≤1 (baseline 2; по старту run в segs6).
- **Правила ухудшения (manifest criteria):** новое sustained octave событие (n≥3) в любом из 12 SYN → регрессия; новое sustained opposite-octave → безусловная; рост кадров класса >1 кадр или рост доли >10% vs baseline → ухудшение; baseline=0: 1 новый кадр — единичное наблюдение, ≥2 — ухудшение; sustained — всегда регрессия. Относительный рост считается по долям со своими знаменателями.
- **Матрица:** Fixed / Worsened same-class / New opposite-octave / New other-class / Unchanged (1 новый кадр при baseline 0 — «Unchanged (single observation)»).
- Без значимостей/CI; описательно; per-track/LOTO — к A (не к SYN). Отрицательный результат = FINDING (без подгонки параметров).
- **Ограничение:** baseline F1RT = 11 PASS / 1 FAIL (SYN-08); offline-S (`syn/out`) — отдельный слой, НЕ пулился; A4 — offline-диагностика без критериев.

## 1. Главное (сводка по плечам)

| плечо | слой | override/fixed | SYN-07 sub−6 oct↓ E (цель ≤89 из 178) | sustained sub−6 (цель ≤1 из 2) | target | регрессии vs baseline (правила manifest) | матрица (Fixed/Worsened/NewOpp/NewOther/Unchanged-1obs) |
|---|---|---|---|---|---|---|---|
| baseline | F1RT | octMode off, harm1, tol 0.1, dip0 | 178 | 2 | — (ориентир) | — | — |
| A1 | E2/F1RT | preferHarmonicOctave:false (harm0; tol 0.1) | 178 | 2 | НЕ ДОСТИГНУТ | нет (0) | 0/0/0/0/0 |
| A2 | E2/F1RT | tolerance:0.05 (harm1) | 178 | 2 | НЕ ДОСТИГНУТ | ДА (6) | 3/6/0/0/1 |
| A3 | E2/F1RT | tolerance:0.07 (harm1) | 178 | 2 | НЕ ДОСТИГНУТ | ДА (5) | 1/5/0/0/1 |
| A4 | offline deepest-min (отдельно, без критериев) | prefHarm false, tolerance:0 | 178 (описательно) | 2 (описательно) | — (критерии НЕ применяются) | — | — |
| B1 | E7/Node pure-tail | raw (no stabilizeFrames) | 178 | 2 | НЕ ДОСТИГНУТ | ДА (3) | 7/2/0/1/0 |
| B2 | E7/Node pure-tail | product stabilizeFrames (median-5 ±2, gap-fill, snap) — КОНТРОЛЬ | 178 | 2 | НЕ ДОСТИГНУТ | нет (0) | 0/0/0/0/0 |
| B3 | E7/Node pure-tail | median-3 (±1) / gap-fill OFF / snap OFF | 178 | 2 | НЕ ДОСТИГНУТ | ДА (3) | 7/2/0/1/0 |
| B4 | E7/Node pure-tail | median-3 + gap-fill | 178 | 2 | НЕ ДОСТИГНУТ | ДА (3) | 7/2/0/1/0 |
| B5 | E7/Node pure-tail | median-3 + snap | 178 | 2 | НЕ ДОСТИГНУТ | ДА (1) | 4/1/0/0/2 |
| B6 | E7/Node pure-tail | median-3 + gap-fill + snap | 178 | 2 | НЕ ДОСТИГНУТ | ДА (1) | 4/1/0/0/2 |

**Вердикт:** target SYN-07 sub−6 (≤89 oct-down E-кадров / ≤1 sustained) **НЕ достигнут ни одним плечом** (все A1–A3 и B1–B6 дают 178/2; A4 — offline, критерии не применяются). **FINDING** (отрицательный результат); параметр/плечо не подбирались; на A (E3/E5) без сигнала не идём — решение за OWNER.

**Кратко о матрице:** A1 — 0 изменений vs baseline (12/12 контуров байт-идентичны); A2 — регрессия: SYN-07 sub−12 сломан (178 oct↓ в sub12, 2 новых sustained) + SYN-09 деградация (`other_medium`, `other_gross`, `ok`, новые oct↓ кадры, новое sustained); A3 — регрессия: SYN-09 (`other_medium`, `other_gross`, `ok`, 2 новых oct↓ кадра); B1/B3/B4 — идентичны между собой по контурам (в пределах матрицы): различия vs baseline на SYN-06/07/09 (в т.ч. new 2 oct↑ frames SYN-06, new 4 oct↓ кадров SYN-09, new other_far 2 SYN-09), SYN-07 oct↓ −1 кадр (187→186, sub6 без изменений); B2 = baseline (контроль, 12/12 byte-identical); B5/B6 — как B3, но snap убирает часть отличий SYN-09 (1 new oct↓ кадр = single observation, new other_far 1 = single observation).

> **Критично (ADDENDUM-1 §2):** совпадение общего target по SYN-07/E7 не является доказательством причины/исправления. E2 — сигнал настроек детектора; E7 — эффект стабилизации; SYN-08 — отдельный onset/inherited результат; атрибуция ветки — только E3 (не запускалась).

## 2. E2 · сигнал по настройкам детектора (F1RT-слой: A1 / A2 / A3)

**Единое для E2:** свежий browser-процесс на плечо, свежий browser context (чистый module realm) на кейс; порядок вызова: `clearF1Source()/clearVocalsFramesCache()/clearDecodedCache()` → fetch WAV (+SHA=manifest) → `analyzeVocalsFrames(blob, reqOpts)` (RAW, до `ensureF1Source`) → `ensureF1Source({url,trackId,generation:1,opts:reqOpts})`; opts через `ensureF1Source` (внутри: `{octMode:'off', ...opts, octaveDipLift:false}`); `chunkSec:0.25` фиксирован; вариант Y; `F1_ALGORITHM_VERSION=f1-v2-2026-12-11-ab`. Асcерты (12/12 на каждое плечо): `overrideApplied` 12/12 (A1 optionsKey[4]=`harm0`, A2/A3 optionsKey[11]=`0.05`/`0.07`), `optionsKeyMatchesEffective` 12/12, opts[3]=`off`, opts[20]=`dip0`, `stabilizeHits==1` (CDP breakpoint в served `stabilizeFrames`, pause function `stabilizeFrames`) 12/12, `wavShaOk` 12/12, `locationSearch==''` 12/12, identity 48000/1024/2048 gen1, `variant=='Y'` 12/12; `assertFailures=0`.

### 2.A1 · A1 (preferHarmonicOctave:false (harm0; tol 0.1))

**target SYN-07 sub−6:** oct-down E-кадры = **178** (цель ≤89 из 178) → НЕТ; sustained sub−6 = **2** (цель ≤1 из 2) → НЕТ; **target НЕ ДОСТИГНУТ**.
SYN-07 контекст: sub−12 octave-like = 0 (octdown 0), sub−12 sustained down = 0; full-sequence sustained down = 2; sub6 octave-like = 178 (octdown 178); sub12 n=178, paired=178, maxAbs=0.6417¢.

**per-case per-class (num/den/share%)** — см. Приложение A (A.0/A.A1–A.A3); **per-case события V3 (полная последовательность):**

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 210@4.5013:d94(2026.67) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**Сравнение с baseline:** **матрица A1** — `hasRegression=False`; summary: {}

**sustained-события (изменения):** новых sustained-событий нет

**Регрессия?** нет.

### 2.A2 · A2 (tolerance:0.05 (harm1))

**target SYN-07 sub−6:** oct-down E-кадры = **178** (цель ≤89 из 178) → НЕТ; sustained sub−6 = **2** (цель ≤1 из 2) → НЕТ; **target НЕ ДОСТИГНУТ**.
SYN-07 контекст: sub−12 octave-like = 178 (octdown 178), sub−12 sustained down = 2; full-sequence sustained down = 4; sub6 octave-like = 178 (octdown 178); sub12 n=178, paired=178, maxAbs=1200.005¢.

**per-case per-class (num/den/share%)** — см. Приложение A (A.0/A.A1–A.A3); **per-case события V3 (полная последовательность):**

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 4 | 4 | 4 | 0 | 4 | 0@0.0213:d93(2005.33), 105@2.2613:d92(1984.0), 210@4.5013:d94(2026.67), 316@6.7627:d92(1984.0) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 1 | 1 | 0 | 0 | 1 | 541@11.5627:d3(85.33) |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**Сравнение с baseline:** **матрица A2** — `hasRegression=True`; summary: {"Worsened same-class": 6, "Fixed": 3, "Unchanged (single observation: 1 new frame)": 1}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-07 | octdown | Worsened same-class | 187 | 371 | ['+184 frames > 1', 'share +98.4% > 10%'] |
| SYN-07 | ok | Fixed | 188 | 4 |  |
| SYN-09 | octdown | Worsened same-class | 0 | 5 | ['new 5 frames (baseline 0)'] |
| SYN-09 | onset_missed | Fixed | 9 | 8 |  |
| SYN-09 | other_medium | Worsened same-class | 63 | 89 | ['+26 frames > 1', 'share +28.32% > 10%'] |
| SYN-09 | other_gross | Worsened same-class | 2 | 6 | ['+4 frames > 1', 'share +172.48% > 10%'] |
| SYN-09 | other_far | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | other_missed | Fixed | 128 | 86 |  |
| SYN-09 | ok | Worsened same-class | 355 | 361 | ['+6 frames > 1'] |
| SYN-09 | ok_gt25 | Worsened same-class | 52 | 57 | ['+5 frames > 1'] |

**sustained-события (изменения):** SYN-07: down 2→4, up 0→0, new sustained=2 [{'start': 105, 'end': 196, 'n': 92, 'tStart': 2.2613, 'dir': 'down'}, {'start': 316, 'end': 407, 'n': 92, 'tStart': 6.7627, 'dir': 'down'}]+[]; SYN-09: down 0→1, up 0→0, new sustained=1 [{'start': 541, 'end': 543, 'n': 3, 'tStart': 11.5627, 'dir': 'down'}]+[]

**Регрессия?** ДА.

### 2.A3 · A3 (tolerance:0.07 (harm1))

**target SYN-07 sub−6:** oct-down E-кадры = **178** (цель ≤89 из 178) → НЕТ; sustained sub−6 = **2** (цель ≤1 из 2) → НЕТ; **target НЕ ДОСТИГНУТ**.
SYN-07 контекст: sub−12 octave-like = 0 (octdown 0), sub−12 sustained down = 0; full-sequence sustained down = 2; sub6 octave-like = 178 (octdown 178); sub12 n=178, paired=178, maxAbs=0.6417¢.

**per-case per-class (num/den/share%)** — см. Приложение A (A.0/A.A1–A.A3); **per-case события V3 (полная последовательность):**

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 210@4.5013:d94(2026.67) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**Сравнение с baseline:** **матрица A3** — `hasRegression=True`; summary: {"Worsened same-class": 5, "Unchanged (single observation: 1 new frame)": 1, "Fixed": 1}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-09 | octdown | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-09 | other_medium | Worsened same-class | 63 | 69 | ['+6 frames > 1'] |
| SYN-09 | other_gross | Worsened same-class | 2 | 3 | ['share +45.88% > 10%'] |
| SYN-09 | other_far | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | other_missed | Fixed | 128 | 116 |  |
| SYN-09 | ok | Worsened same-class | 355 | 357 | ['+2 frames > 1'] |
| SYN-09 | ok_gt25 | Worsened same-class | 52 | 54 | ['+2 frames > 1'] |

**sustained-события (изменения):** новых sustained-событий нет

**Регрессия?** ДА.

## 3. A4 · offline «глубочайший» (отдельный диагностический материал, БЕЗ критериев/порогов)

**Интерпретация (тех.заметка, до просмотра результата не использовалась):** `analyzeVocalsFrames(blobUrl, {chunkSec:0.25, preferHarmonicOctave:false, tolerance:0})` — `tolerance:0` + `preferHarmonicOctave:false` → «глубочайший» локальный минимум CMND (порог `depthMin+0`, tie→раньше); **только raw rows**, без `stabilizeFrames`, без контура/сегментов; optsKey `...|harm0|...|0|...|dip0`. Это НЕ F1RT-плечо: критерии success_target/worsening/матрица к A4 НЕ применяются; значения приведены только как диагностический материал. Асcерты A4 (12/12): optsKey `harm0`, опция tolerance=`0`, opts[3]=`off`, opts[20]=`dip0`, wavSha OK, `framesLenEqTruth` OK, `locationSearch==''`; `allPassed=true`.

**A4 · описательная per-case таблица классов (raw rows, `midi*100` как cents; та же классификация E1; БЕЗ вердиктов):**

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 94/1312/7.16% | 1/1312/0.08% | 0/1312/0 | 91/1312/6.94% | 91/1217/7.48% | 0/1217/0 | 7/1217/0.58% | 1/1312/0.08% | 9/163/5.52% | 0/1217/0 | 0/1217/0 | 446/1217/36.65% | 0/1312/0 | 0/163/0 | 581/1217/47.74% | 0/1217/0 |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 31/561/5.53% | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 8/561/1.43% | 0/561/0 | 0/47/0 | 522/561/93.05% | 184/561/32.80% |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 1/93/1.08% | 0/93/0 | 2/23/8.70% | 7/93/7.53% | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 85/93/91.40% | 39/93/41.94% |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 1/22/4.55% | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 370/375/98.67% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 5/375/1.33% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 0/233/0 |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 147/561/26.20% | 0/561/0 | 6/561/1.07% | 2/563/0.36% | 3/68/4.41% | 16/561/2.85% | 0/561/0 | 142/561/25.31% | 0/563/0 | 0/68/0 | 250/561/44.56% | 0/561/0 |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 2/142/1.41% | 0/142/0 | 2/142/1.41% | 0/142/0 | 32/147/21.77% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 138/142/97.18% | 0/142/0 |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 1/197/0.51% | 0/197/0 | 7/83/8.43% | 0/197/0 | 0/197/0 | 19/197/9.64% | 0/197/0 | 0/83/0 | 177/197/89.85% | 0/197/0 |

**SYN-07 (A4, описательно):** sub−6 octave-down E-кадров = 178, octave-like = 178, sustained down в segs6 = 2 (baseline F1RT: 178/178/2). Числа совпадают по величине с «деградировавшим» поведением tolerance-плеч и НЕ являются вердиктом; причина — вне этого отчёта (E3 не запускалась).

## 4. E7 · эффект стабилизации (Node pure-tail, одни и те же raw-кадры baseline runId `20261216b`)

**Дизайн E7:** вход — канонические baseline `f1rt/out/SYN-xx/raw-frames.json` (runId `20261216b`), SHA каждого файла сверен с `f1rt/out/r1-run.json cases[].sha256['raw-frames.json']` (`rawRunsMatch=true` 12/12 во всех B1–B6). Хвост на арму (как R0): `rows' → f1RowsToFrames(rows',48000) → buildContour(frames, variantContourParams(f1Params(48000,1024),'Y'))`. Свежий процесс на арму (`vitest` env `E7E7_ARMS`), на каждый SYN — чистая stateless-реинтерпретация raw-файла (свежий parse → свежие массивы; pure-функции; caches/состояние не сохраняются). Армы: B1 raw; B2 `stabilizeFrames(rows,{octaveDipLift:false})` (продуктовый, **контроль**); B3 median-3 (±1, окно `[i−1,i,i+1]`, применяется когда в окне 3 voiced, медиана по snapshot исходных `midi`; иначе без изменений); B4 B3 + gap-fill (≤2, before===after, код продукта); B5 B3 + midiF snap ±6 st (код продукта); B6 B3 + gap-fill + snap. **Контроль B2:** 12/12 `f1-frames.json` и `f1-contour.json` байт-в-байт совпали с baseline `f1rt/out/SYN-xx` (и SHA) — `b2ControlAll12=true`. Фиксировано: octMode off, octaveDipLift false, variant Y, chunkSec 0.25, hop 1024, frame 2048, sr 48000.

**E7 target SYN-07 sub−6 (печатается как общий ориентир; НЕ читать как «стабилизация исправлена»):**

| плечо | oct↓ E sub−6 | sustained sub−6 | target | full sustained down | sub−12 octave-like |
|---|---:|---:|---|---:|---:|
| B1 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |
| B2 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |
| B3 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |
| B4 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |
| B5 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |
| B6 | 178 | 2 | НЕ ДОСТИГНУТ | 2 | 0 |

### 4.B1 · B1 — raw (no stabilizeFrames)

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 211@4.5227:d93(2005.33) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B1** — `hasRegression=True`; summary: {"Worsened same-class": 2, "Fixed": 7, "New other-class": 1}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-06 | octup | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-06 | ok | Fixed | 375 | 373 |  |
| SYN-06 | ok_gt25 | Fixed | 1 | 0 |  |
| SYN-07 | octdown | Fixed | 187 | 186 |  |
| SYN-09 | octdown | Worsened same-class | 0 | 4 | ['new 4 frames (baseline 0)'] |
| SYN-09 | other_medium | Fixed | 63 | 61 |  |
| SYN-09 | other_gross | Fixed | 2 | 0 |  |
| SYN-09 | other_far | New other-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-09 | ok | Fixed | 355 | 353 |  |
| SYN-09 | ok_gt25 | Fixed | 52 | 51 |  |

sustained-события (изменения): новых sustained-событий нет

### 4.B2 · B2 — product stabilizeFrames (median-5 ±2, gap-fill, snap) — КОНТРОЛЬ

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 210@4.5013:d94(2026.67) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B2** — `hasRegression=False`; summary: {}

sustained-события (изменения): новых sustained-событий нет

### 4.B3 · B3 — median-3 (±1) / gap-fill OFF / snap OFF

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 211@4.5227:d93(2005.33) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B3** — `hasRegression=True`; summary: {"Worsened same-class": 2, "Fixed": 7, "New other-class": 1}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-06 | octup | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-06 | ok | Fixed | 375 | 373 |  |
| SYN-06 | ok_gt25 | Fixed | 1 | 0 |  |
| SYN-07 | octdown | Fixed | 187 | 186 |  |
| SYN-09 | octdown | Worsened same-class | 0 | 4 | ['new 4 frames (baseline 0)'] |
| SYN-09 | other_medium | Fixed | 63 | 61 |  |
| SYN-09 | other_gross | Fixed | 2 | 0 |  |
| SYN-09 | other_far | New other-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-09 | ok | Fixed | 355 | 353 |  |
| SYN-09 | ok_gt25 | Fixed | 52 | 51 |  |

sustained-события (изменения): новых sustained-событий нет

### 4.B4 · B4 — median-3 + gap-fill

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 211@4.5227:d93(2005.33) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B4** — `hasRegression=True`; summary: {"Worsened same-class": 2, "Fixed": 7, "New other-class": 1}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-06 | octup | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-06 | ok | Fixed | 375 | 373 |  |
| SYN-06 | ok_gt25 | Fixed | 1 | 0 |  |
| SYN-07 | octdown | Fixed | 187 | 186 |  |
| SYN-09 | octdown | Worsened same-class | 0 | 4 | ['new 4 frames (baseline 0)'] |
| SYN-09 | other_medium | Fixed | 63 | 61 |  |
| SYN-09 | other_gross | Fixed | 2 | 0 |  |
| SYN-09 | other_far | New other-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-09 | ok | Fixed | 355 | 353 |  |
| SYN-09 | ok_gt25 | Fixed | 52 | 51 |  |

sustained-события (изменения): новых sustained-событий нет

### 4.B5 · B5 — median-3 + snap

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 211@4.5227:d93(2005.33) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B5** — `hasRegression=True`; summary: {"Worsened same-class": 1, "Fixed": 4, "Unchanged (single observation: 1 new frame)": 2}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-06 | octup | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-06 | ok | Fixed | 375 | 373 |  |
| SYN-06 | ok_gt25 | Fixed | 1 | 0 |  |
| SYN-07 | octdown | Fixed | 187 | 186 |  |
| SYN-09 | octdown | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | other_far | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | ok | Fixed | 355 | 353 |  |

sustained-события (изменения): новых sustained-событий нет

### 4.B6 · B6 — median-3 + gap-fill + snap

per-case события V3:

| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |
|---|---:|---:|---:|---:|---:|---|
| SYN-01 | 1 | 1 | 1 | 0 | 1 | 1371@29.2693:d93(2005.33) |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-07 | 2 | 2 | 2 | 0 | 2 | 0@0.0213:d93(2005.33), 211@4.5227:d93(2005.33) |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | — |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | — |

**матрица B6** — `hasRegression=True`; summary: {"Worsened same-class": 1, "Fixed": 4, "Unchanged (single observation: 1 new frame)": 2}

| кейс | класс | категория | base | arm | основание |
|---|---|---|---:|---:|---|
| SYN-06 | octup | Worsened same-class | 0 | 2 | ['new 2 frames (baseline 0)'] |
| SYN-06 | ok | Fixed | 375 | 373 |  |
| SYN-06 | ok_gt25 | Fixed | 1 | 0 |  |
| SYN-07 | octdown | Fixed | 187 | 186 |  |
| SYN-09 | octdown | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | other_far | Unchanged (single observation: 1 new frame) | 0 | 1 |  |
| SYN-09 | ok | Fixed | 355 | 353 |  |

sustained-события (изменения): новых sustained-событий нет

## 5. SYN-08 · отдельный onset/inherited результат (НЕ смешивается с octave-классом)

SYN-08 — единственный FAIL baseline (first-voiced 5-й повтор 26.26¢ >25). Ниже — отдельно invited inherited frames (truth-unvoiced кадры, out voiced; окно 2048 сэмплов перекрывает truth-сегмент) и first-voiced после тишины (первый voiced кадр после `t0` каждого повтора; e = out−truth на первом voiced; порог 25¢).

| плечо | inherited count / truthUnvoiced | share % | индексы (t, с) | leading / inter_tone | first-voiced повторы, ¢ | allOk≤25 | failed |
|---|---:|---:|---|---|---|---|---|
| baseline | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| A1 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| A2 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| A3 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B1 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B2 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B3 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B4 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B5 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |
| B6 | 2/117 | 1.7094 | 140 (3.008), 210 (4.5013) | 0/23 / 2/94 | [7.36, 13.74, 6.26, 11.91, 26.26] | НЕТ | [5] |

**Наблюдение:** inherited и first-voiced не изменились ни в одном плече (2/117, индексы 140 (t=3.008) и 210 (t=4.5013); first-voiced [7.36, 13.74, 6.26, 11.91, 26.26], 5-й повтор >25 → FAIL сохраняется). Эти данные — отдельный результат, не заменяют основной target и не смешиваются с octave-классом.

## 6. Технические заметки и проверки

- **overrideApplied 12/12** на A1/A2/A3; effective optionsKey = ожидаемому raw-key (`optionsKeyMatchesEffective` 12/12, `optionsKeyMatchesRaw` 12/12): A1 → `48000|2048|1024|off|harm0|...|0.1|...|dip0|spk0`; A2 → `...|harm1|...|0.05|...`; A3 → `...|harm1|...|0.07|...`. `octMode` остался `off` (spread не перебил), `octaveDipLift` dip0; `chunkSec` не в optsKey.
- **A4 optsKey:** `48000|2048|1024|off|harm0|res0|off|dbg0|0.15|0.012|0.8|0|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`; запрошено `{chunkSec:0.25, preferHarmonicOctave:false, tolerance:0}`; optsKeyTolerance0=12/12, harm0=12/12.
- **stabilizeHits==1** (CDP `Debugger.setBreakpointByUrl` в served `upcoming-notes.ts`, строка `frames.map` в теле `stabilizeFrames`; pause `functionName==stabilizeFrames`) — 12/12 на каждое F1RT-плечо; `readyEvents==0` (init-скрипт на `belive:track-urls-ready`), `locationSearch==''` (dev-флаги `?octmode`/`?variant` не использовались; urlFlags.octmode=null, variant=null).
- **served vs source SHA:** `servedEqualSource=0/13` — served-модули отдаются Vite-транспиллированными (TS→JS), поэтому SHA served ≠ SHA source по определению; в `run-*.json` сохранены и `sourceShas` (файлы репо), и `servedShas` (то, что реально исполнял браузер). Baseline-проверка — `F1_ALGORITHM_VERSION=f1-v2-2026-12-11-ab`, `variant=Y`.
- **F1_ALGORITHM_VERSION** во всех 48 call-meta = `f1-v2-2026-12-11-ab`; **variant** = `Y`; identity: 48000/1024/2048/generation 1; URL search пуст; `wavShaOk` 12/12 (SHA WAV сверен с `syn/manifest.json`).
- **Сырьё/агрегаты:** JSON результатов содержит per-case/per-class `num/den/sharePct/denName` для baseline и всех 9 плеч (A1–A3, B1–B6), события V3 (runs n≥2/n≥3/n≥8 + списки n≥2 с D_cov), `syn07` детали (sub6/sub12, sustained-раны), `syn08` (inherited breakdown + first-voiced транзиенты по каждому повтору), `a4_descriptive`, SHAs скриптов; полные SHA сырых контуров — в `cases[arm][cid].contourSha256` и `call-meta.json`.
- **STATUS:** E2 — 48/48 процессов-кейсов (3 F1RT-плеча ×12 + A4 ×12), `assertFailures=0`; E7 — 6 плеч ×12 = 72 `call-meta.json`, все 6 vitest exit 0, B2-контроль 12/12, rawRunsMatch 12/12.
- **Матрица «hasRegression»:** A1 — нет (контуры 12/12 байт-идентичны baseline — изменение опции harm0 на SYN-наборе не дало эффекта); A2 — ДА (SYN-07 sub−12 сломан: +178 oct↓, 2 новых sustained down; SYN-09: oct↓ 5 (новые), other_medium 63→89, other_gross 2→6, ok 355→361, ok>25 52→57, 1 новое sustained oct down); A3 — ДА (SYN-09: oct↓ 2 новых, other_medium 63→69, other_gross 2→3, ok 355→357, ok>25 52→54); B1/B3/B4 — ДА (SYN-06 new 2 oct↑, SYN-09 new 4 oct↓ + new other_far 2, SYN-07 oct↓ −1 кадр); B2 — нет (контроль = baseline); B5/B6 — ДА (SYN-06 new 2 oct↑; SYN-09 oct↓ 1 = single observation, other_far 1 = single observation; SYN-07 oct↓ −1).
- **Что НЕ доказывает отчёт:** причинность/ветку (атрибуция — E3, не запускалась); перенос на A-корпус/held-out (SYN ≠ A; 5 held-out треков не трогались); «исправление» по совпадению общего target; значимость/CI (описательно); отсутствие иных эффектов вне SYN (только 12 SYN). Диагностика ≠ внедрение: production default, `F1_ALGORITHM_VERSION`, golden #1, rev 3.4, §4 пороги не менялись; любая реализация — только через отдельный OWNER GO + регресс-гейт.
- **Не трогалось:** `src/` (porcelain 82 до/после), golden #1, rev 3.4, §4, `F1_ALGORITHM_VERSION`, дефолты; коммитов нет; в буфер/Downloads/CEO-пакет не клалось.

## Приложение A · per-case per-class `num/den/share%` (все 17 классов; baseline + A1–A3 + B1–B6)

Формат ячейки: `num/den/share%`; знаменатель класса — см. §0 (`tv` truth-voiced, `pair` paired, `tu` truth-unvoiced). Для каждого кейса 12 SYN; 12-SYN сумма НЕ заменяет per-case таблицы. Полные per-segment/events детали — в JSON (`e2e7-result-20261217a.json`) и `call-meta.json`.

### A.0 · baseline (F1RT, runId 20261216b)

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 1/375/0.27% |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 187/375/49.87% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 188/375/50.13% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/426/0 | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 63/426/14.79% | 2/426/0.47% | 0/426/0 | 128/563/22.74% | 0/68/0 | 355/426/83.33% | 52/426/12.21% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.A1 · A1

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 1/375/0.27% |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 187/375/49.87% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 188/375/50.13% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/426/0 | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 63/426/14.79% | 2/426/0.47% | 0/426/0 | 128/563/22.74% | 0/68/0 | 355/426/83.33% | 52/426/12.21% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.A2 · A2

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 1/375/0.27% |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 371/375/98.93% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 4/375/1.07% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 5/469/1.07% | 0/469/0 | 7/469/1.49% | 8/563/1.42% | 2/68/2.94% | 89/469/18.98% | 6/469/1.28% | 1/469/0.21% | 86/563/15.28% | 0/68/0 | 361/469/76.97% | 57/469/12.15% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.A3 · A3

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 1/375/0.27% |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 187/375/49.87% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 188/375/50.13% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 2/438/0.46% | 0/438/0 | 6/438/1.37% | 9/563/1.60% | 2/68/2.94% | 69/438/15.75% | 3/438/0.68% | 1/438/0.23% | 116/563/20.60% | 0/68/0 | 357/438/81.51% | 54/438/12.33% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B1 · B1

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/375/0.53% | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 373/375/99.47% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 186/375/49.60% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 189/375/50.40% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 4/426/0.94% | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 61/426/14.32% | 0/426/0 | 2/426/0.47% | 128/563/22.74% | 0/68/0 | 353/426/82.86% | 51/426/11.97% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B2 · B2

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 1/375/0.27% |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 187/375/49.87% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 188/375/50.13% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/426/0 | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 63/426/14.79% | 2/426/0.47% | 0/426/0 | 128/563/22.74% | 0/68/0 | 355/426/83.33% | 52/426/12.21% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B3 · B3

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/375/0.53% | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 373/375/99.47% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 186/375/49.60% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 189/375/50.40% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 4/426/0.94% | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 61/426/14.32% | 0/426/0 | 2/426/0.47% | 128/563/22.74% | 0/68/0 | 353/426/82.86% | 51/426/11.97% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B4 · B4

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/375/0.53% | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 373/375/99.47% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 186/375/49.60% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 189/375/50.40% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 4/426/0.94% | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 61/426/14.32% | 0/426/0 | 2/426/0.47% | 128/563/22.74% | 0/68/0 | 353/426/82.86% | 51/426/11.97% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B5 · B5

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/375/0.53% | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 373/375/99.47% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 186/375/49.60% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 189/375/50.40% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 1/426/0.23% | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 63/426/14.79% | 2/426/0.47% | 1/426/0.23% | 128/563/22.74% | 0/68/0 | 353/426/82.86% | 52/426/12.21% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

### A.B6 · B6

| кейс | range | r_miss | r_octD | r_octU | r_oth | oct↓ | oct↑ | on_pitch | on_miss | on_inh | o_med | o_gross | o_far | o_miss | o_fc | ok | ok>25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 186/1312/14.18% | 93/1312/7.09% | 93/1312/7.09% | 0/1312/0 | 0/1312/0 | 0/1216/0 | 0/1216/0 | 1/1216/0.08% | 3/1312/0.23% | 9/163/5.52% | 0/1216/0 | 0/1216/0 | 0/1216/0 | 0/1312/0 | 0/163/0 | 1122/1216/92.27% | 1/1216/0.08% |
| SYN-02 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 5/47/10.64% | 0/561/0 | 0/561/0 | 0/561/0 | 0/561/0 | 0/47/0 | 561/561/100.00% | 0/561/0 |
| SYN-03 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 2/23/8.70% | 0/93/0 | 0/93/0 | 0/93/0 | 0/93/0 | 0/23/0 | 93/93/100.00% | 0/93/0 |
| SYN-04 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/187/0 | 0/22/0 | 187/187/100.00% | 0/187/0 |
| SYN-05 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 375/375/100.00% | 0/375/0 |
| SYN-06 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 2/375/0.53% | 0/375/0 | 0/375/0 | 1/45/2.22% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 373/375/99.47% | 0/375/0 |
| SYN-07 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 186/375/49.60% | 0/375/0 | 0/375/0 | 0/375/0 | 2/45/4.44% | 0/375/0 | 0/375/0 | 0/375/0 | 0/375/0 | 0/45/0 | 189/375/50.40% | 0/375/0 |
| SYN-08 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 2/117/1.71% | 0/233/0 | 0/233/0 | 0/233/0 | 0/233/0 | 0/117/0 | 233/233/100.00% | 1/233/0.43% |
| SYN-09 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 0/563/0 | 1/426/0.23% | 0/426/0 | 6/426/1.41% | 9/563/1.60% | 2/68/2.94% | 63/426/14.79% | 2/426/0.47% | 1/426/0.23% | 128/563/22.74% | 0/68/0 | 353/426/82.86% | 52/426/12.21% |
| SYN-10 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— | 0/0/— | 0/0/— | 0/92/0 | 0/0/— | 0/0/— |
| SYN-11 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 28/147/19.05% | 0/142/0 | 0/142/0 | 0/142/0 | 0/142/0 | 0/147/0 | 142/142/100.00% | 4/142/2.82% |
| SYN-12 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 6/83/7.23% | 0/197/0 | 0/197/0 | 0/197/0 | 0/197/0 | 0/83/0 | 197/197/100.00% | 1/197/0.51% |

## Приложение B · SHA артефактов и TREE

- TREE: `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 (все прогоны: tree before == after).
- JSON: `e2e7/out/e2e7-result-20261217a.json` SHA-256 `2fcbdfc2e306a29bf488e4a144106ed9c592484e72d9c6a729cbc42c8169cebb`
- scripts: e2_capture.mjs `3f043c517b7e3629c6175b8bedeba07786854df47012990f214b13d43ebda24a`; e7_arms.test.ts `2028533e67750c0b600012d6af762c2dad83af8b660776151b59435fe870eed2`; e2e7_analyze.py `c6c494fa1b8f7307ad03f7ab9b96444ec1b8af8842f2f2597c1f51de3b2359b5`; vitest.config.ts `aba23f41976c0a8d2e83efdae42d80a3e80b8169085b9967113e082566967299`; make_report.py `692d298788297d7d024efd64c5433bed876ebddd452424c697e140967bd4337f`
- manifest `a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951`; ADDENDUM-1 `1811d55ee8f22061b8020a8605ca1d6bdd10b68db91c6796c5be755813c25c2f`
- этот отчёт: SHA считать после записи (`team-m/reports/research-detector-2026-12-17/E2-SYN-E7-REPORT-2026-12-17.md`).

