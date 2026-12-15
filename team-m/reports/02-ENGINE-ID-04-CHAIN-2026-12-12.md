# 02 → 04 · DETECTION ENGINE IDENTIFICATION · CHAIN REPORT · 2026-12-12

**Режим:** READ-ONLY. Код не писался, build/operator/commit/push не запускались.
**Репо:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD на origin `b9fdeb0` + неопубликованный diff (2 файла).
**Задание:** `02_Code_Proofs.md` + `02_to_04_Migration.md` (SHA ниже), вопрос: можно ли подключить реальный detection engine из 02 к 04 вместо текущего механизма сегментации?

## Источники

| файл | SHA-256 |
|---|---|
| `C:/Users/nikit/Desktop/02_to_04_Migration.md` | `348cdd8e241a4f09bd1bffce6f195091312d2f2b93c034a7a39a6c8b60a15f32` |
| `C:/Users/nikit/Desktop/02_Code_Proofs.md` | `a41b490585c699a62b48293a249431862f51bef748b4ea5d396a244c0a379207` |

## Агенты цепочки и что вернула каждая роль

| stage | роль | сессия | вклад |
|---|---|---|---|
| A | `explore` repo scout | `ses_d96cac02…` | карта файлов/символов/флагов 04, два пути сегментации, unresolved-список |
| B–D | 001 CEO-Архитектор | `ses_d9e3206c…` | фактический path, сопоставление A/B, `DIRECT REUSE: NO`, миграция D |
| E | 002 Скептик-Стрессор | `ses_d96c529d…` | red team: ТРЕБУЕТ ПАТЧА по подпунктам A7/I-O, ядро NO/D держится |
| B–D rev | 001 | `ses_d9e3206c…` | все 5 ударов приняты, исправленный §3 |
| вердикт | 009 Независимый эксперт | `ses_da0d18c2…` | PASS ядра, уточнения по A7/D05/грейдам, golden-банк да |

## Stage A · карта 04 (скаут, file:line)

- Прод-F1: `f1-precompute.service.ts:183` → `ensureF1Source` `f1-source.ts:131` → `analyzeVocalsFrames` `upcoming-notes.ts:882` (только кадры) → `stabilizeFrames` `f1-source.ts:166` → `buildF1Source:179` → `buildContour` `buildContour.ts:82`.
- Второй путь (без прод-вызывающего): `analyzeVocalsUrl` `upcoming-notes.ts:923` → `analyzePcmChunked:727` → `frameStream:741` → stabilize `:755` → `segmentByHysteresis:760` → `markOctaveAmbiguity:766` (или `framesToNotes:759` при `legacySegmentation`).
- Ядро: `detectFrameMidi:204`, `computeCmnd` `yin-core.ts:16`, `fundamentalAbsent` `odd-comb.ts:36`, `applyOctaveEvidence` `octave-evidence.ts:171`, `applySubharmonicLift` `subharmonic-lift.ts:155`, `pickWindowV2` `window-v2.ts:17`.
- Мик-путь: `yin-detect.ts:57`, `yin-processor.js:76`.
- Флаги: `octMode :68`, `preferHarmonicOctave :70` (default true, `:244`), `residueMode :76`, `octProvenMode :87`, `octMargin :94`, `tolerance :96`, `octaveEvidence :110`, `subharmonicLift :120`, `octaveDipLift :60`, `legacySegmentation :56`, `keepSpikes :58`, `hystCents/confirmFrames/bridgeFrames :52-54` (70/2/4, `:518-520`), `?variant` `ab-variant.ts:7-21`.

## Stage B · фактический detection path 04

```
Audio
 → frames: analyzeVocalsFrames upcoming-notes.ts:882 (frameStream:650)
 → F0/cents: detectFrameMidi:204 (computeCmnd yin-core.ts:16; clamp :221-222,:365;
   octave branches :283-346; fundamentalAbsent :245,:352; preferHarmonicOctave :244; midiF :370)
 → frame decision: depth/amb/octFlag (:362) + octave branches
 → stabilize: stabilizeFrames upcoming-notes.ts:405 (вызов f1-source.ts:166; заливка дыр ≤2 кадров :434-446)
 → segment decision: buildContour buildContour.ts:110-138 (jumpCents 300 f1-source.ts:85,
   confirmFrames 2, gapBreakMs 1.5 hop; якорь следует за высотой :124-135; моста нет)
 → note events: buildContour.ts:142-165 (minNoteMs = 6 hop)
 → F1/reference/verdict: buildF1Source f1-source.ts:96-105, identity :149-157, R2 r2.ts:110
```

Timebase: `tContent / sampleRateHz` (`buildContour.ts:84`). Смещений границ +15/−35 мс нет.

## Stage C · сопоставление с 02 (после ревизии и вердикта 009)

| пункт | вердикт | основание |
|---|---|---|
| A1 нота/центы | совпадает | `buildContour.ts:28-31,155`; Proofs:30-40 `[в]` |
| A2 имена | совпадает по имени | `midiToName upcoming-notes.ts:127`; reference-пресеты 04 не сверены `[?]` |
| A3–A6 | Product Canon, не detection | MD:33-80 |
| A7 сегментация | РАСХОДИТСЯ | slide: 02 = 2 ноты (Proofs:76 `[в]`), 04 = 1 нота (`buildContour.test.ts:100-106`); breath/s: 02 = не ноты (MD:90, грейд `[?]`), 04 заливает дыры ≤2 кадров (`:434-446`); vibrato ±60@3 Гц = 1 нота у обоих |
| A8 acceptance | банк тестов, не детектор | MD:96-111 |
| A9 MPE | контракт данных | MD:113-120 |
| B1 октавная устойчивость | `[?]` расходится | `pickWindowV2 window-v2.ts:17` + `preferHarmonicOctave :244` против MD:127-130 |
| B2 правило k | `[?]` расходится, НЕ мигрирует | Proofs D05:84-90 против D03:54-66 |
| B3 математика F0 | `[?]` NOT AVAILABLE | Proofs D06:92-94 |

Грейд-поправка 009: A7 `[в]` только по PASS-фразам; числа «135–140 мс, +15/−35 мс, гейт 0.0024–0.0026» (MD:88-90) не имеют witness-строки → `[?]`, а −35 мс противоречит PASS «within 30 ms» (Proofs:72).

## Stage D · единый ответ

```
02 ENGINE TYPE:
нативный C++/MSVC Windows-x64 (MD:3; Proofs:277), монофонический гармонический
period-анализ F0 [и] за SIMD-диспетчеризацией, без символов [в] (Proofs:21-22);
точная математика [?] (MD B3:137-140; Proofs D06:92-94).

02 ACTUAL DETECTION FUNCTION:
НЕ идентифицирована. 0x1423D5D60 = sqrt/NaN-хелпер внутри 0x1423D5CC0,
не API детектора (Proofs:9-19). Якорь: pitch→note→cents 0x1421D8B60..B93 (D01)
+ конверсия ноты 0x1423C8010.

02 INPUT/OUTPUT CONTRACT:
вход — аудиокадры; выход пробы — MIDI-float, note=round(pitch), cents=(pitch−note)·100 [в] (D01).
D05-пробник фолдит в диапазон (1080→1083, 1090→546, 2000→1003, 2093→698, 3000→1003,
4000→1002 Гц) [в] (Proofs:84-90), но нотный путь D03 читает C7 2093 Гц с ±0.5 цента [в]
(Proofs:54-66) ⇒ «наружу не F0» доказано только для D05-пробника, для движка [?]; k-правило [?].
Ноты: 135–140 мс, старт +15 мс, конец −35 мс, гейт 0.0024–0.0026 [?] (MD:88-90);
timebase/latency кадров [?].

04 CURRENT DETECTION FUNCTION:
прод-F1 f1-precompute.service.ts:183 → ensureF1Source f1-source.ts:131 →
analyzeVocalsFrames upcoming-notes.ts:882 → stabilizeFrames f1-source.ts:166 →
buildF1Source:179 → buildContour buildContour.ts:82 (jump 300, confirm 2, gap 1.5 hop,
моста нет; segmentByHysteresis :514-582 вне прод-пути).

DIRECT REUSE POSSIBLE: NO
RECOMMENDED MIGRATION: D
  A = параметры/имена (A3–A5), B = чистые функции нот (A1–A2),
  C = сегментация/acceptance (A7–A9), D = детектор за флагом после оракула (B1–B3), E = отказ.
```

## Stage E · red team (002) и ревизия

Пять ударов, все ПРИНЯТЫ 001: slide (02 2 ноты против 04 1), breath/s (заливка дыр + voicing по depth), octave-extreme (D05 против D03), legato 250¢ (порог 02 не доказан), scoop >300¢ (артефакта нет). Vibrato-кейс вывод NO/D не опроверг.

## Вердикт 009

- DIRECT REUSE NO — **PASS** `[в]`; миграция D, порядок A→B→C — **PASS с условием**; A7 «расходится» — **PASS частично** (slide да, breath риск, vibrato нет); D05 = пробник, B2 не мигрирует — **PASS с уточнением**; ACTUAL DETECTION FUNCTION не идентифицирована — **PASS** (самое прочное); golden-банк как критерий — **PASS с условиями**; FROZEN-чистота — **да**.
- Решения: golden-банк вводить — **да**; два флага (интервал-накопление, no-breath-bridge) — **по одному**; B2 — **держать `[?]`-решением, не мигрировать**.
- Одна строка: **прорыва пока нет** — 02 не переиспользуем, ядро не идентифицировано; мигрируется только доказанная периферия.

## Best evidence

1. 02 собран из C++/MSVC: манглинг `.?AV…@@`, `std::` RTTI, `.hpp` в assert-строке (Proofs §9.4:277) `[в]`.
2. Функция детектора 02 не найдена: `0x1423D5D60` = sqrt/NaN-хелпер (Proofs:9-19) `[в]`; имя ядра не сохранилось (:21-22).
3. Формула pitch→note→cents доказана в 02 и уже реализована в 04 (Proofs:30-40; `buildContour.ts:28-31,155`).
4. Прод-путь 04 проверен до file:line; `segmentByHysteresis` в нём не участвует.
5. A7 доказан поведенчески (PASS-фразы бинаря), а не кодом; числа длительности/смещений `[?]`.

## Falsification tests

1. Отладчик от `0x1423C8010` наверх найдёт вход детектора frame→F0 ⇒ DIRECT REUSE пересмотреть.
2. Golden `tauPick/CMND` на синтетике совпадёт с TS-портом ⇒ B3 мигрируем точно (D→C).
3. Если нотный выход на 2093 Гц = C7, а не 698 ⇒ D05 отдельный пробник, «наружу не F0» снимается для нотного пути.
4. Golden-банк шести кейсов (slide, breath, legato 250¢, scoop 400¢, vibrato ±60, minNote) как критерий D: флаг проходит, только если не ухудшает R2 и проходит банк.

## Unresolved

1. Где вход детектора 02 (точка на `0x1423C8010` + стек наверх)?
2. Правило выбора k (D05) и намерен ли фолд диапазона?
3. Frame/hop/window 02 для timebase и latency?
4. Сегментация 02 отделена от детектора или это один конвейер?
5. Зависит ли поведение 02 при вибрато от частоты/размаха (измерено только ±60¢@3Гц)?

## NOT-VERIFIED

- Точная математика ядра 02 (SIMD, нет символов), k-правило, стадия фолда на 2093 Гц.
- Числа длительности и смещений границ 02 (`[?]`, без witness-строки).
- Breath/s-риск в 04: не прогонялся на банке.
- Полный UI playback/render 04 не проверялся в этой цепочке.
