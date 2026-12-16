# 702_1 · QUALITY GATE F1 · v0.2.3 (CONTOURS + SYN BASELINE) · 2026-12-16

**От:** 702_1 · **Кому:** 007 (координатор; далее CEO через OWNER)
**Статус:** **DRAFT v0.2.3 · DOCUMENTATION ONLY · PRE-REGISTRATION PROPOSAL.** Не gate, не ACCEPT, не разрешение менять детектор. QG F1 = DRAFT/DESIGN INPUT.
**Режим:** read-only; код/конфиги/Git/runtime/браузер/микрофон не запускались и не менялись. HEAD `37f3240`, DIRTY 465, `src/` porcelain 82; golden #1, contract rev 3.4, Phase 3a, Voice-патч — не тронуты.
**Основание:** QG v0.2.2 (`702_1-QUALITY-GATE-F1-v0.2.2-2026-12-16.md`, `6289c591…`); «Контуры» addendum (`702_1-QG-F1-CONTOURS-ADDENDUM-2026-12-16.md`, `5e73301c…`); SYN verify (`702_1-SYN-VERIFY-2026-12-16.md`, `5f88e44a…`); STAB-01 verify (`702_1-STAB-01-VERIFY-2026-12-16.md`, `23ed4ded…`); F1 runtime design (`702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md`, `c7ed3074…`); CEO REPLY-05 (`team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-05.md`, `b372f05c…`); CEO REPLY 02 (`…-02.md`) §6/§10; ответы OWNER Q1–Q6 16.12 14:08–14:16 (все A); CEO V1–V5 (V1 with correction); `STAGE3-001-RECONCILE.md` (`99eaa4f2…`), `STAGE4-009.md` (`2fa3973d…`), TASK-03/04; QG v0.1 (`4031f3e7…`).
**Контекст (не часть QG):** D1 capture `g-d1-20261216-006` (`phase3a-d1-capture-2026-12-16/REPORT.md` `575cd3f6…`, `cdpLog.json` `4b3befb0…`, verify 007 `566ca508…`); CEO 16.12 ACCEPT Phase 3a P0–P3, P0-BLOCKED снят по совокупности golden #1 + D1-capture; **errata rev 3.4 APPROVED OWNER 16.12 ~14:15** (`PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md`, `62b0ae7e…`); rev 3.4 остаётся `d4876082…`, golden #1 не тронут. Voice runtime PROBE-006 CONFIRMED (verify `702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md`, `002c9f5a…`); SYN offline run выполнен (см. §7.4); STAB-01 CONFIRMED (`23ed4ded…`).

**Что нового в v0.2.3 vs v0.2.2:** (a) интегрирован раздел **§2.1 «Контуры»** из addendum `5e73301c…` (таблица Offline QG / F1 runtime QG / Adjudicated real / Held-out; правило «offline golden-метрики ≠ свидетельство точности F1 runtime»; `stabilizeFrames` одноразово; неидемпотентность 441/141 — не текущий дефект; 245 octave-like — расхождения F1 vs L, не 245 ошибок F1; `ensureF1Source` end-to-end NOT-VERIFIABLE; SYN = offline S); (b) добавлен справочный блок **§7.4 «SYN offline run (S) — результаты baseline v0.2.2»** (PASS 9 / FAIL 3 / INCONCLUSIVE 0; findings SYN-01/07/08/06/09/11); (c) добавлен **§12 «Открытые пункты для v0.3»**; (d) обновлены §0/§9/§10/§11 (версии/SHA/ссылки). **Пороги, канон V3, margins, Q1–Q6 и V1–V5 — не менялись** (Q2-A baseline; V1 with correction; V3 strict run).

---

## 0. Что изменилось после CEO REPLY 02 (кратко)

| Было в v0.1 (15.12) | Стало после CEO REPLY 02 / 009 (16.12) |
|---|---|
| QG v0.1 — черновик, местами читался как готовый контракт | QG F1 = **DRAFT / DESIGN INPUT**; правки детектора **запрещены**; порядок работ: D1 → errata rev 3.4 → Voice contract → Voice implementation → **QG validation** → отдельные исследования N-03/N-02/N-01 |
| pYIN фактически единственный reference в baseline | **три независимых источника**: S = synthetic known-truth, A = adjudicated real, P = pYIN **comparator, не ground truth**; в одну цифру не смешиваются |
| Метрики без полной таблицы знаменателей/missing | §4: M1–M10 — числитель, знаменатель, missing-политика, слой, уровень |
| «событие ≥2 кадров (≥42.7 мс)», baseline-события считались с допуском разрыва ≤1 кадра | §3.2: канон — **строгий последовательный run**; три величины длительности (n, D_cov, T_ts) и legacy n·hop; исправление errata |
| CTRL-01..03 одновременно в baseline и в «известных ошибках» | §5: правила исключения R1–R8; CTRL-01..03 исключены из primary-знаменателя; REG-01..06 — regression controls, не обучающий набор |
| Нет margins, multiple-testing, CI, порога held-out | §6–§7: margins, co-primary + block-bootstrap CI, Holm–Bonferroni, порог held-out ≥5000 paired voiced frames |
| 6 ошибок OWNER — «CTRL-01..05» без чёткой роли | §5: REG-01..06 = regression controls; 5↑/1↓; не тренировочный набор; CTRL-05 (117.08 «04 прав») **отозван** |
| N-01..03 упомянуты в общем списке | §8: отдельный раздел legacy/live-пути; не закрывают P4 и не создают QG PASS |
| v0.2 → v0.2.1 (16.12 ~14:00) | V1 ACCEPT WITH CORRECTION (односторонняя `U_97.5`, B=2000→10000, совместное P2-правило, блоки на границах); V2–V5 ACCEPT A; Q1–Q6 — рекомендации CEO A, OWNER pending; §7.2/§7.3 — обязательная отчётность по трекам/сегментам/направлениям; v0.2 остаётся историей |
| v0.2.1 → v0.2.2 (16.12 ~14:17) | **Q1–Q6 RESOLVED OWNER (все A)**; §7.3 — рабочий корпус LP vs отдельный нетронутый срез для held-out; контекст: errata rev 3.4 APPROVED OWNER, GO на PROBE-006; v0.2.1 (`ff73198b…`) — история |
| v0.2.2 → v0.2.3 (16.12 ~18:50) | §2.1 **«Контуры»** (addendum `5e73301c…`); §7.4 **SYN offline run (S)** baseline (PASS 9 / FAIL 3; findings); §12 открытые пункты v0.3; пороги/канон/V/Q не менялись; v0.2.2 (`6289c591…`) — история |

Границы v0.2: это **формализация**, а не тюнинг. Пороги детектора, `R2`, `med7nc`, `jumpCents`, `midiF`-математика, `F1_ALGORITHM_VERSION`, `confFloor`, golden #1, rev 3.4, Phase 3a parity и Voice-контракт — не меняются.

---

## 1. Объект, слои и сетка времени

| Слой | Что | Файл golden #1 | Роль |
|---|---|---|---|
| **R** | сырой выход детектора `f0Cents` → `midiF` (float) | `layer-R.ndjson` (`74dbf938…`), 18 583 кадра, voiced 11 355 | **primary-метрики гейта** |
| **C** | вход `applyReferenceLine` (квантован 100 ¢) | `layer-C.ndjson` (`7558eb6f…`), 18 583, voiced 11 355 | **контроль** (не accuracy-цель) |
| **L** | финальный контур после `med7nc` | `layer-L.ndjson` (`dd5e37e9…`), 18 583, voiced 11 315 | **вторичные метрики** (что видит пользователь) |

- Golden #1: `golden-04-offline-v2.json`; `producer.opts = {chunkSec: 0.25, frameSize: 2048, hopSize: 1024, sampleRate: 48000}`; `raw/meta.json`: `firstTimeSec 0.021333…`, `lastTimeSec 396.437333…`, `statsDet: {mode: med7, jumpCents: 600, gapMs: 200, markerThresholdCents: 180, source: med7nc}`.
- **Сетка:** `hop = 1024/48000 = 21.3333 мс`; `frameSize = 2048/48000 = 42.6667 мс`; `R.timeSec = (i+1)·hop/sr` (первый кадр 0.021333 с); `C/L.tContent` — мс (первый 21 мс, последний 396 437 мс). pYIN — сетка 10 мс.
- **Excerpt window1:** `i0 9797`, `nLocal 1265`, `t 209.024…235.989 s`; voiced R/C/L = 927/927/923; paired R↔pYIN = 814; octave-like R = 55 (6.76%), L = 14 (1.72%).
- Сопоставление с reference: кадр 04 времени `t` ↔ reference-выборка `round(t·100)/100` (pYIN) или точная функция truth (synthetic/adjudicated) после фиксированного lag (§3.1).

**Почему R primary, L secondary:** `med7nc` маскирует октавные ошибки и сглаживает переходы; если мерить только L, фикс детектора невидим. C — контроль того, что меняется только то, что должно (квантованный вход/эталон); C не оценивается как accuracy.

---

## 2. Три независимых источника (S / A / P) и правило вердикта

| Код | Источник | Что даёт | Что НЕ даёт |
|---|---|---|---|
| **S** | Synthetic known-truth (SYN-01..12) | точная мгновенная F0, sample-exact; абсолютная истина в пределах сгенерированного сигнала | не доказывает поведение на реальном вокале |
| **A** | Adjudicated real: OWNER-разметка + гармонико-спектральный арбитраж (+ второй трекер, если есть) только на размеченных окнах | экспертная истина на конкретных окнах; статусы `OWNER_CONFIRMED / NEEDS_REVIEW`, `CONFIRMED / HYPOTHESIS / UNKNOWN` | не вся песня; выборка мала (сейчас 6 окон, 1 трек) |
| **P** | pYIN (`pyin-full-10ms.csv`) | **comparator**: относительное сравнение «до/после» на одном стеме, регрессия, поиск кандидатов | **не ground truth**; имеет свои ошибки (pYIN-GLITCH) |

**Правила:**
1. S, A, P **никогда не сливаются в одну цифру accuracy**; отчёт по каждому источнику отдельно.
2. PASS не может опираться только на P. P-only = максимум `PARTIAL (comparator-only)`.
3. На окнах, где adjudicated truth противоречит pYIN (например, 6:15.3 и 6:17.0: истина C#4 / A#3 по гармоникам и слуху OWNER, pYIN ошибся вверх; 117.08: истина C#4, 04 C#5 — ошибка 04), **истина A имеет приоритет**, метрики по P считаются как есть и помечаются `pYIN-GLITCH` / `adjudicated-override`.
4. **Frame-level** (кадр = 21.33 мс) и **event-level** (run кадров) считаются раздельно; у каждого свой знаменатель.
5. **Терминология (уточнение CEO, V5):** «независимые источники» = разные источники доказательств и разные механизмы получения reference; это **не** статистическая независимость измерений — S, A и P могут анализировать один и тот же аудиоматериал. На размеченных реальных окнах A имеет приоритет над P.

---

## 2.1 Контуры (интегрировано из addendum `5e73301c…`; CEO REPLY-05)

**Принцип:** метрики одного контура **нельзя** использовать как свидетельство точности другого. Отчёт QG обязан указывать контур и слой; вердикты по разным контурам не суммируются и не переносятся.

| Контур | Что проверяет | Что НЕ доказывает | Статус / вход |
|---|---|---|---|
| **Offline QG** | Измерительный pipeline `R` (сырой выход детектора) / `L` (med7nc), известная истина S (SYN), воспроизводимость, метрики §2/§4 | Точность **F1 runtime**; live/mic-путь; обобщение на реальные треки | **DRAFT**; SYN offline run выполнен (§7.4; verify `5f88e44a…`); A и held-out — отдельно |
| **F1 runtime QG** | Runtime post-processing `stabilizeFrames → f1RowsToFrames → buildF1Source/buildContour` (Y) и (end-to-end) `ensureF1Source`: contour, ошибки относительно known truth, coverage/segments/notes | Offline `med7nc` parity; универсальную точность на реальной музыке | **DESIGN** — `702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md` (`c7ed3074…`); запуск отдельным GO |
| **Adjudicated real (A)** | Реальные октавные отклонения с независимой разметкой (OWNER-слух + гармоники/спектр + скриншоты; REG-01..06 — regression controls) | Универсальную точность на всех треках; не тренировочный набор | PARTIAL: 6 окон / 1 трек; порог Level 2: ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓ (§7.2) |
| **Held-out** | Обобщение на нетронутом наборе (commitment до прогона; ≥5000 paired voiced frames / ≥3 сегмента / ≥2 трека) | Само по себе не заменяет runtime-проверку и A | PLAN; 92 кадра HELD-01 недостаточны; отдельный excerpt-проход по GO (§7.3) |

**Нормативные условия:**
1. **Offline golden-метрики (R/L med7nc) не являются свидетельством точности F1 runtime** (STAB-01: agreement 98.69%, median 19.01¢, p95 665.32¢, 245 octave-like 2.17%, segments 927 vs gaps 40).
2. **`stabilizeFrames` — одноразовое преобразование.** Повторное применение к собственному результату — запрещённый неявный сценарий до отдельного контракта (в проверенном call-graph однократно: `ensureF1Source` `f1-source.ts:169` + кэш `:161-183`; `analyzePcm/Chunked` `upcoming-notes.ts:708,755`; `a8-raw-source.ts:186`).
3. **Неидемпотентность `stabilizeFrames` (441 midi / 141 midiF) не объявлять текущим дефектом** — verify подтверждает однократное применение; это свойство/ограничение.
4. **245 octave-like (F1 vs L) — расхождения контуров, не 245 доказанных ошибок F1**; не accuracy-метрика F1 и не повод для правок детектора.
5. **`ensureF1Source` end-to-end остаётся `NOT-VERIFIABLE`** в Node (DOM/OfflineAudioContext, `upcoming-notes.ts:847-856`); STAB-01 измерял чистый хвост от `raw/R.json`.
6. **SYN-результаты относятся к offline-пути (S), не к F1 runtime.** SYN PASS ≠ QG PASS; SYN не заменяет A и held-out.
7. **F1 runtime QG — отдельный будущий контур** (дизайн-документ `c7ed3074…`); запуск только отдельным GO; результаты не смешивать с offline QG.
8. **Границы неизменны:** QG остаётся DRAFT; детектор/пороги/`med7nc`/`midiF`/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4 не трогать; любые изменения — отдельный GO/контракт.

---

## 3. Формальные определения

### 3.1 Pairing, ошибка кадра, missing-политика

- `e_i = midiF_i − refMidi_i` в полутонах (1 st = 100 ¢); для L: `f0Cents/100 − refMidi`.
- `P` = множество **спаренных voiced-кадров**: 04 voiced (`R: midiF != null`; `L: voiced && f0Cents != null`) **и** reference voiced в сопоставленной точке. `N = |P|`.
- **Lag:** один раз на датасет и reference выбирается `lag* = argmin MAE(R vs ref)` на сетке −100…+100 мс, шаг 10 мс (только по R). `lag*` фиксируется в отчёте и **замораживается**; после фикса заново не оптимизируется. Если lag пересчитан после фикса — это только диагностика M10, а не основание для приёмки.
- **Missing-политика (общая):**
  - непарные кадры (04 voiced, reference unvoiced; reference voiced, 04 unvoiced; нет reference-выборки) **исключаются** из знаменателей accuracy-метрик M1–M5, M9, M10 и учитываются в M6;
  - `null`/непарный кадр **рвёт** событие (M4) и note-run (M8); никакого заполнения, переноса, интерполяции;
  - `null` не равен нулю и не считается octave-ошибкой;
  - если `N < 100` или `N < 10%` кадров окна → метрика окна = `INCONCLUSIVE` (числа не подставляются).
- **Направление:** `down` при `e_i < 0`, `up` при `e_i > 0`; границы octave-like включительно: `9.5 ≤ |e_i| ≤ 14.5 st`; gross non-octave: `2.0 < |e_i| < 9.5 st`; far: `|e_i| ≥ 14.5 st` (отдельный счётчик).

### 3.2 Длительность события — формально (errata к v0.1 и к брифингу)

Событие = **максимальный строгий последовательный run** кадров `i, i+1, …` в `P`, у которых octave-like флаг и **один знак** `e`. Пропуск кадра (`null`/непарный/не-octave) run **терминирует**; смена знака — новый run.

Для run из `n` кадров (hop `h=1024`, frameSize `F=2048`, `sr=48000`, `F=2h`):

| n | `D_legacy = n·h/sr` (мс) | `D_cov = ((n−1)·h + F)/sr` (мс) | `T_ts = (n−1)·h/sr` (мс) |
|---:|---:|---:|---:|
| 1 | 21.33 | 42.67 | 0 |
| 2 | 42.67 | **64.00** | 21.33 |
| 3 | 64.00 | **85.33** | 42.67 |
| 4 | 85.33 | 106.67 | 64.00 |
| 5 | 106.67 | 128.00 | 85.33 |
| 7 | 149.33 | 170.67 | 128.00 |
| 8 | 170.67 | 192.00 | 149.33 |
| 30 | 640.00 | 661.33 | 618.67 |

- **Канон v0.2:** первичная величина — число кадров `n`; физическая длительность покрытия — `D_cov` (объединение перекрывающихся 2048-окон); `T_ts` — расстояние между метками первого и последнего кадра; `D_legacy = n·hop` — соглашение, которым считаны `04-octave-events.csv` и baseline v0.1 §5.
- **Классы:** `n=1` — одиночный глитч; `event` — `n≥2` (`D_cov ≥ 64.00 мс`); **`sustained` — `n≥3`** (`D_cov ≥ 85.33 мс`; эквивалент legacy `≥64.0 мс`); `long` — `n≥8` (`D_cov ≥ 170.67 мс`).
- **Errata к брифингу 007:** «2 кадра = 85.3 мс» — это `2·F/sr` (два **неперекрывающихся** 2048-окна). У перекрывающихся кадров `n=2` даёт `D_cov = 64.0 мс`, `T_ts = 21.33 мс`, `D_legacy = 42.67 мс`. В v0.1 фраза «≥2 кадров (≥42.7 мс)» смешивала legacy `n·hop` с порогом; в v0.2 порог `sustained` фиксируется как `n≥3` (`D_cov ≥ 85.33 мс`).
- **Errata к baseline v0.1 §5:** прежние числа событий (R 310 / L 85; ≥64 мс R 70 / L 35) получены скриптом с допуском разрыва индекса ≤1 кадра (`x.i − last_i > 2` → split) и `dur=(t1−t0)+21.3`. Под каноном v0.2 (строгие run) провизорный пересчёт — §6.2; официальный baseline пересчитывается скриптом гейта с SHA. Наглядный пример: CTRL-02 (`223.659` и `223.701`) в legacy-скрипте — одно событие `n=2`, под строгим каноном — два одиночных кадра `n=1` (между ними `+19.7 st`), т.е. frame-level ошибка есть, sustained-события нет.

---

## 4. Метрики M1–M10: числитель / знаменатель / missing

| ID | Уровень | Слой | Числитель | Знаменатель | Missing-политика |
|---|---|---|---|---|---|
| **M1** MAE | frame | R (primary), L (sec.) | `Σ_{i∈P} |e_i|` (¢) | `N = |P|` | непарные исключены; `N=0` → NOT-COMPUTABLE |
| **M2** median / p90 / p95 `|e|` | frame | R, L | квантили `{|e_i|}` (linear interpolation, type 7) | `N` | как M1 |
| **M3** octave-like rate | frame | R (primary), L | `#{i∈P: 9.5 ≤ |e_i| ≤ 14.5 st}`, отдельно `down`/`up` | `N` | как M1 |
| **M4** octave events | event | R, L | runs: `count(n≥2)`, `count(n≥3)`, `count(n≥8)`, `Σ D_cov` (мс), `max D_cov`, rate = `1000·count(n≥2)/N` | для rate — `N`; для count — число событий | run рвётся на null/непарном/не-octave; missing не считается octave |
| **M5** gross non-octave rate | frame | R, L | `#{i∈P: 2.0 < |e_i| < 9.5 st}`; отдельно `far = #{|e_i| ≥ 14.5}` | `N` | как M1 |
| **M6** coverage / voicing | frame | R, L | `M6a recall = |both voiced| / |ref voiced|`; `M6b false-voicing = |04 voiced & ref unvoiced| / |ref unvoiced|`; `M6c agreement = (both voiced + both unvoiced) / |E|` | `E` = все кадры окна оценки (после исключений §5) с определённым reference-voicing | кадры без reference-метки исключены из `E` и посчитаны отдельно; `ref voiced/unvoiced` — pYIN `voiced` flag (prob не пороговый) |
| **M7** boundary / gap | event | R, L | число gap-окон, где первые 2 voiced-кадра 04 после гэпа дают `|e| > 50 ¢` или octave-like; отдельно «missed attack» (нет voiced в первых 2 кадрах) | число оценённых reference-гэпов (`gap > 200 мс`) | гэп без voiced 04 → в missed attack, не в знаменатель ошибки |
| **M8** false notes | event | R, L | `precision = matched / detected`, `recall = matched / ref notes`, `octave-note errors = octave-matched / ref notes` | precision — detected notes; recall/octave — ref notes | только размеченные note-регионы (synthetic/adjudicated; **не pYIN**); unlabeled исключены; note через границу региона клипается |
| **M9** jump rate | frame | R (primary), L | `#{i: |midiF_{i+1} − midiF_i| ≥ 6.0 st}` × 1000 | число пар соседних voiced-кадров (`i,i+1` оба voiced) | пара с null исключена |
| **M10** latency / offset | frame | R | (a) `lag*` (мс) из §3.1; (b) `bias = median(e_i)` (¢) | для bias — `N`; lag — оценка по `P` | как M1; пересчёт lag после фикса — только диагностика |

**Определения к M7 (правило из кода):** `REFERENCE_CANON = {mode:'med7', width:7, avg:3, gapMs:200, markerThresholdCents:180}` (`src/sandbox702/pitch/reference-line.ts:67-74`); `reference-line-feed.ts:103-126`: на первом voiced-кадре после гэпа ставится `f0Cents=null, source='none', vetoReason='line-gap'` (`gapAtPoint` — `:103,107,117-124`). M7 проверяет детектор на этих же гэпах: первый voiced-кадр 04 после гэпа не должен «прилипать» к прошлому сегменту.

**Определения к M8:** reference note = сегмент известной высоты (synthetic) или размеченная нота (adjudicated real); detected note = максимальный run voiced-кадров 04 с постоянным `round(midiF)` длиной `n≥3`; match: перекрытие по времени ≥ 50% длительности более короткой ноты и `|Δmidi| = 0 st` (exact) / `≤1 st` (near) / `≥9.5 st` (octave-note).

**Уровни вердикта:** `PASS` — критерий продемонстрирован прямо; `FAIL` — нарушен; `PARTIAL` — часть; `INCONCLUSIVE` — данных мало/противоречивы; `NOT-REACHABLE` — сценарий невыполним. Отсутствие ошибки ≠ PASS; один прогон = JSON по схеме 006 + SHA.

---

## 5. CTRL / REG / HELD — реестр ролей и правила исключения

### 5.1 Реестр окон

| ID | Окно (с) | Роль | Содержание / статус |
|---|---|---|---|
| **CTRL-01** | 212.20–212.37 | sensitivity (gate must flag) | 04 down (L, n=8; `D_legacy 170.3 мс`), спектр −92.3 dB; **совпадает с REG-05** |
| **CTRL-02** | 223.66–223.70 | sensitivity | 04 down: R — два одиночных кадра `223.659` и `223.701` (`n=1` каждый; между ними кадр `+19.7 st`, рвущий run); L чист (`63.0`); спектр −89.7 dB. Legacy-скрипт склеивал их в одно `n=2` (64.0 мс) из-за допуска разрыва |
| **CTRL-03** | 230.30–230.40 | sensitivity | 04 up (L, n=5; `D_legacy 106.3`), 2-я гармоника +16 dB; **совпадает с REG-06** |
| **CTRL-04** | 222.26–222.32; 225.88–225.96 | negative (gate must NOT flag 04) | 02-GLITCH, 04 прав (спектр/гармоники) |
| **CTRL-05** | — | **SUPERSEDED / отозван** | v0.1: «117.08 — 04 прав, pYIN вниз». Гармоники + слух OWNER: истина C#4, 04 C#5 → **REG-04** |
| **CTRL-06** | 114.0–117.0 | negative / NEEDS REVIEW | серия мелких отлётов 1:54–1:57 (OWNER); 117.08–117.4 вынесено в REG-04 |
| **CTRL-07** | 187.5–188.4 | negative / NEEDS REVIEW | 02-GLITCH 640 мс (L n=30); гармоники указывают F#2 (низ) → 04/02 могут быть правы; перепроверка 006 |
| **CTRL-08** | 375.3–378.2 | negative (gate must NOT flag 04) | 6:15.3 и 6:17.0: pYIN ошибся вверх (C#5/A#4), 04 прав (C#4/A#3); OWNER + гармоники |
| **REG-01** | 372.67–373.10 | regression control | 6:12.7; 04 B4 vs истина B3; **up**; OWNER_CONFIRMED; скриншот + zoom-пакет (8 файлов на 6 точек) |
| **REG-02** | 148.16–148.44 | regression control | 2:28.2; 04 B4 vs B3; **up**; OWNER_CONFIRMED |
| **REG-03** | 302.93–303.17 | regression control | 5:03.0; 04 C#5 vs C#4; **up**; OWNER_CONFIRMED |
| **REG-04** | 117.08–117.38 | regression control | 1:57.1; 04 C#5 vs C#4; **up**; OWNER_CONFIRMED; заменяет CTRL-05 |
| **REG-05** | 212.20–212.37 | regression control | 3:32.2; 04 D#3 vs D#4; **down**; OWNER_CONFIRMED; = CTRL-01 |
| **REG-06** | 230.30–230.40 | regression control | 3:50.3; 04 B4 vs B3; **up**; OWNER_CONFIRMED; = CTRL-03 |

Итого OWNER: **6 подтверждённых ошибок: 5 up / 1 down**. Это regression controls (проверка «фикс не сломал известные случаи» и «гейт их видит»), **не обучающий набор** и не основание подгонять пороги/`confFloor`/`tolerance`.

### 5.2 Правила исключения (резолюция двойного использования, удар 002)

- **R1. Одна роль на окно в одной оценке.** Каждое временное окно имеет ровно одну роль: `BASELINE_EVAL`, `CTRL_SENS`, `CTRL_NEG`, `REGRESSION_CONTROL`, `HELD_OUT`. Совместный отчёт возможен только отдельными таблицами; знаменатели не суммируются.
- **R2. Primary исключает CTRL_SENS.** Primary baseline/improvement метрики считаются на `P_excl` = `P` минус кадры, чьё время попадает в любое окно `CTRL-01..03` с guard-полосой **±0.25 с**. Вторичная таблица «with CTRL» публикуется для прозрачности и **не используется** для приёмки/улучшения.
- **R3. CTRL-01..03 — только per-window sensitivity.** Их кадры не входят в aggregate-знаменатели baseline/improvement; проверка: гейт обязан пометить каждое окно как octave-событие (иначе gate слеп).
- **R4. CTRL-04, 06, 07, 08 — negative controls.** Окна исключены из aggregate-знаменателей; проверка per-window: гейт не должен помечать 04 ошибкой (для CTRL-06/07 — пока `NEEDS REVIEW`, не PASS/FAIL до перепроверки 006).
- **R5. REG-01..06 исключены из aggregate improvement.** Оцениваются как per-window regression checks: (a) ошибка остаётся обнаруженной гейтом (sensitivity), (b) после фикса ошибка не усилилась (не выросла длительность/амплитуда) и не появилась новая ошибка в окне. В aggregate-знаменатели не входят (выбраны после просмотра данных). Пересечение REG-05=CTRL-01 и REG-06=CTRL-03 оценивается **один раз** в контрольном семействе и исключается из aggregate.
- **R6. Held-out чистый.** Held-out не пересекается ни с CTRL, ни с REG, ни с baseline-окнами, ни с ранее просмотренными окнами; выбирается commitment-процедурой (§7.3) до прогона; после прогона не перевыбирается. Пересечение → held-out невалиден → `INCONCLUSIVE`.
- **R7. Прозрачность знаменателей.** Каждая aggregate-метрика печатает `N_total`, `N_excluded`, `N_used` и список ID исключённых окон.
- **R8. A важнее P.** На окнах adjudicated truth метрики по P публикуются, но вердикт по окну выносится по A; расхождение помечается `pYIN-GLITCH`/`adjudicated-override`, а не замалчивается.

**Guard-полоса исключения:** ±0.25 с вокруг границ окна (≈12 кадров) — покрывает хвосты `med7nc`/pYIN-окна и края события. Для baseline-метрик исключение применяется к кадрам по их `timeSec`/`tContent/1000`.

---

## 6. Margins, критерий улучшения с CI, multiple testing

### 6.1 Margins (non-inferiority, фиксируются до прогона)

Сравнение «после фикса» vs «до» на одном датасете, одном reference, замороженном `lag*`:

| Метрика | Margin (не хуже) |
|---|---|
| M1 MAE (R, L) | `Δ ≤ +5 ¢` абсолютно |
| M2 median / p95 | median `Δ ≤ +2 ¢`; p95 `Δ ≤ +5%` относительно |
| M3 octave-like rate | primary-цель: снижение; guardrail для L: `Δ ≤ +0.5 п.п.` |
| M4 sustained events (n≥3) | count `Δ ≤ 0`; `Σ D_cov` `Δ ≤ +5%`; rate `Δ ≤ +0.5 событий/1000 paired frames` |
| M5 gross non-octave | `Δ ≤ +0.5 п.п.` |
| M6 voicing | recall `≥ before − 1.0 п.п.`; false-voicing `≤ before + 1.0 п.п.`; agreement `≥ before − 1.0 п.п.` |
| M7 boundary error | `Δ ≤ +1.0 п.п.`; ни одно REG-окно не ухудшилось |
| M8 notes | precision `≥ before − 1.0 п.п.`; recall `≥ before − 1.0 п.п.`; octave-note errors `≤ before` |
| M9 jump rate | `≤ before × 1.10` (R и L) |
| M10 bias / lag | `|bias| ≤ before + 2 ¢`; `|lag*|` не изменился > 10 мс (пересчёт lag после фикса — только диагностика) |

### 6.2 Критерий улучшения с CI

- **Co-primary endpoints** (на R, датасет pYIN-comparator, CTRL/REG исключены): **P1** = M3 R octave-like rate; **P2** = M4 R sustained (n≥3) rate (событий/1000 paired frames) с контролем `Σ D_cov`. Они не дублируют друг друга: P1 — частота ошибочных кадров, P2 — длительные ошибочные события.
- **Уровень значимости и граница (V1, редакция CEO):** для каждого co-primary — односторонний α=0.025; решение принимается по **односторонней верхней 97.5% границе `U_97.5(Δ)`** распределения bootstrap-разностей (97.5-й перцентиль `Δ`; это не «верхняя граница обычного 95% CI»). Два co-primary вместе дают FWER 0.05 (Bonferroni).
- **Bootstrap:** paired block bootstrap, блок 5 с; одинаковые блоки before/after в каждом ресемпле; `Δ = after − before`. **B=2000** — для черновых/промежуточных прогонов; **B=10 000** (seed `20261216`) — для финальной регистрации; если `U_97.5` попадает в пограничную зону (|U_97.5| ≤ 0.25 п.п. для M3 или в пределах 10% от margin для P2) — обязательный пересчёт с B=10 000 до вердикта. B=2000 имеет ограниченную точность хвоста и не используется для окончательного PASS в пограничной зоне.
- **Правила блоков на границах (V1):**
  - блоки — фиксированная сетка 5 с от начала окна оценки (не от событий); каждый кадр принадлежит ровно одному блоку по своей временной метке; последний неполный блок — отдельный блок (не отбрасывается);
  - исключённые окна (CTRL/REG guard) удаляются из `P` до назначения блоков; сетка блоков при этом не переякоривается; блок без paired-кадров исключается из пула ресемплинга, частично исключённый — сохраняет оставшиеся кадры;
  - **P1 (frame-level):** блоки ресемплируются по кадрам; событие, пересекающее границу блока, делится между блоками по кадрам (для frame-rate это корректно);
  - **P2 (event-level):** событие целиком относится к блоку, содержащему его первый кадр `t0`; при ресемплинге блока событие учитывается целиком (count и `D_cov`) в своём блоке и не пересчитывается/не режется; события, чей `t0` вне `P` (в исключённых окнах), не входят;
  - ресемплинг стратифицирован по трекам/сегментам (в каждом страте блоков ресемплируется столько же, сколько исходно), затем страты объединяются; это не даёт малому треку доминировать;
  - для frame- и event-level допускается раздельный ресемплинг (разные кластеры), но оба отчёта публикуются; выбирать «удобный» показатель после результата запрещено.
- **P2 — совместное правило (оба условия обязательны, V1):**
  - (a) rate: `Δ_rate ≤ 0` **и** `U_97.5(Δ_rate) < 0` (для IMPROVED); non-inferiority margin `+0.5 событий/1000 paired frames` — только как guardrail, не как improvement;
  - (b) `Σ D_cov`: `Δ_rel ≤ +5%` **и** `U_97.5(Δ_rel) < +5%` (non-inferiority);
  - P2 считается выполненным только если выполнены **оба** условия (a) И (b); если хотя бы одно не выполнено — P2 не выполнен; отчёт показывает оба показателя и оба `U_97.5`.
- **IMPROVED** требует одновременно:
  1. P1: `U_97.5(Δ) < 0` **и** относительное снижение point estimate `≥ 10%` **и** абсолютное `≥ 0.5 п.п.`;
  2. P2: выполнено совместное правило (a) И (b) выше;
  3. все guardrail-margins §6.1 выполнены;
  4. все REG-01..06 проходят regression check (R5);
  5. CTRL-01..03 по-прежнему детектируются; CTRL-04/08 не дают новых ложных срабатываний; CTRL-06/07 — отчётно, пока `NEEDS REVIEW`.
- **Уровни вердикта гейта:**
  - **Level 0 · COMPARATOR-ONLY** — только P; максимум `PARTIAL`.
  - **Level 1 · SYN + P** — SYN PASS + IMPROVED по P → `PASS (synthetic + comparator)`; не полный QG PASS.
  - **Level 2 · S + A + P** — плюс adjudicated real ≥ порога (§7.2) без регрессий → `PASS (S+A+P)`.
  - **Level 3 · QG F1 PASS** — плюс независимый held-out ≥ порога (§7.3) PASS.
- **Провизорный baseline под канон v0.2** (702_1, read-only по golden R/L + pYIN, lag 0; **PROVISIONAL**, официальный пересчёт — скриптом гейта с SHA):

| Метрика | R full | R excl CTRL/REG | L full | L excl CTRL/REG |
|---|---:|---:|---:|---:|
| paired voiced frames N | 9 209 | — | 9 195 | — |
| octave-like frames / rate | 800 / 8.69% | — | 449 / 4.88% | — |
| gross non-octave | 164 / 1.78% | — | 502 / 5.46% | — |
| strict runs n≥1 | 363 | 318 | 86 | 72 |
| strict events n≥2 | 136 (64↑/72↓) | 105 (50↑/55↓) | 52 (28↑/24↓) | 39 (19↑/20↓) |
| sustained n≥3 | 64 | 43 | 40 | 28 |
| frames в событиях n≥2 | 573 | 303 | 415 | 164 |
| `Σ D_cov` n≥2, мс | 15 125.3 | 8 704.0 | 9 962.7 | 4 330.7 |
| max `D_cov`, мс | 1 429.3 | 234.7 | 1 408.0 | 256.0 |

Excerpt window1 (nLocal 1265, 209.02–235.99 s): R paired 814, oct 55 (6.76%), strict n≥2 = 12, n≥3 = 4; L paired 816, oct 14 (1.72%), n≥2 = 2, n≥3 = 2. Исключение CTRL/REG оставляет в excerpt R n≥2 = 5, n≥3 = 1; L — 0.

### 6.3 Multiple-testing policy

| Семейство | Состав | Политика |
|---|---|---|
| **F1 · SYN** | QG-F1-SYN-01..12 (+SNR-варианты) | детерминированные критерии — точные проверки; статистические (p95/p-value) — Holm–Bonferroni, FWER α=0.05 |
| **F2 · CTRL** | CTRL-01..03 (sensitivity), CTRL-04/06/07/08 (negative) | все обязательны; α не делится (gate validation); провал любого = гейт невалиден |
| **F3 · REG** | REG-01..06 | все обязательны; статистические сравнения — Holm внутри семейства |
| **F4 · Real/P** | co-primary P1/P2 + вторичные M1,M2,M4,M5,M6,M7,M8,M9,M10 | P1 и P2 — α=0.025 one-sided каждый (`U_97.5`, Bonferroni); вторичные — exploratory, Holm α=0.05, **не** могут поддерживать PASS |
| **F5 · N-01..03** | QG-F1-MED-01..03 | отдельное семейство, Holm α=0.05; не входит в QG PASS |

Правило: все ID тестов и первичные endpoints фиксируются **до** прогона; любой тест, добавленный после просмотра данных, идёт в `exploratory` и не влияет на вердикт.

---

## 7. Корпус: SYN, adjudicated real, held-out

### 7.1 Synthetic known-truth (S) — SYN-01..12

Генератор — отдельный скрипт в `team-m/reports/quality-gate/` (gitignored; решение 007 15.12), запуск и SHA фиксируются отдельным движением по GO. Формат: float32 WAV/raw + JSON истинных `(t, midi)`, 48 kHz mono, seeds фиксированы. Кейсы и ожидания — как v0.1 §3.1 (SYN-01 тоны 58–1080 Гц; SYN-02 вибрато ±25/50 ¢; SYN-03 глиссандо; SYN-04 missing fundamental; SYN-05 слабый фундамент −12/−20 dB; SYN-06 сильная 2-я гармоника +6/+12 dB; SYN-07 субгармоника f0/2 −6/−12 dB; SYN-08 silence→attack; SYN-09 шум SNR 20/10/0; SYN-10 тишина; SYN-11 короткие ноты 40/60/80/120 мс; SYN-12 ступеньки/реальные октавные прыжки). Терминология обновлена: «0 sustained» = 0 событий `n≥3` (`D_cov ≥ 85.33 мс`); SYN-11: 40 мс короче одного 2048-окна (42.67 мс) → `INCONCLUSIVE`; SYN-12: реальный октавный прыжок распознан в пределах 2 шагов (≤42.67 мс). Пороги §3.1 v0.1 приняты 007 как baseline-черновик; менять только новой версией до acceptance.

### 7.2 Adjudicated real (A) — формат и порог

- **Хранение:** `team-m/reports/quality-gate/adjudicated-real/` (gitignored): `ADJ-REGISTRY.md`, `cases/ADJ-xx.json`, скриншоты `ADJ-xx.png`; оригиналы OWNER (`C:\Users\nikit\Desktop\Референсы`) не перемещаются; копии — с SHA.
- **JSON-схема кейса:** `id`, `track_title`, `track_file`, `track_sha256`, `time_start_s`, `time_end_s`, `direction` (`up`/`down`/`none`), `expected_note`/`observed_note` (или midi), `reference_source` (`OWNER_EAR` / `HARMONIC_SPECTRAL` / `SECOND_TRACKER` / `MORNINGDAW_MIDI`), `label_status` (`OWNER_CONFIRMED` / `NEEDS_REVIEW`), `technical_status` (`CONFIRMED` / `HYPOTHESIS` / `UNKNOWN`), `role` (`REGRESSION_CONTROL` / `ADJUDICATED_REAL`), `screenshot_path`, `screenshot_sha256`, `screenshot_evidence`, `notes`, `excluded_from_training: true`.
- **Три слоя на кейс:** `ETALON` (что реально звучит: слух OWNER + гармоники/спектр), `OBSERVATION` (что показывает 04), `DIAGNOSIS` (почему: CONFIRMED / HYPOTHESIS / UNKNOWN). Не смешивать.
- **Вход от OWNER (через 007, когда реально понадобится):** эталонные треки `C:\Users\nikit\Desktop\Референсы` + скриншоты с тайм-кодом и направлением (↑/↓) октавных отклонений. Каждый кейс: трек + время + направление + скриншот + SHA. Сейчас уже есть 6 кейсов (REG-01..06, 1 трек, 5↑/1↓) — это `PARTIAL`, не полный A-корпус.
- **Порог для Level 2:** ≥ **20** adjudicated окон из ≥ **3** разных треков, из них ≥ **8** up и ≥ **5** down, каждое с `OWNER_CONFIRMED` или adjudicated truth. Ниже порога — A = `PARTIAL`.
- **Обязательная отчётность по A (замечание CEO):** для каждого прогона/вердикта печатать: число треков; число отдельных временных сегментов; число подтверждённых событий каждого направления (up/down); распределение по `reference_source` и типам ошибок. Число окон ≠ независимость: окна из одной песни/близкие окна могут быть сильно коррелированы — указывать кластеризацию (трек/сегмент) и не заявлять независимость по счёту окон. Level 2 не объявляется PASS при текущих 6 окнах / 1 треке (Q4-условие CEO).

### 7.3 Held-out — порог размера и процедура

- **Почему 92 кадра мало:** HELD-01 (второе окно golden, `nLocal 92`) при baseline L 4.9% даёт ~4.5 octave-кадра и ~0.35 sustained-события — мощности нет. Для обнаружения снижения 4.9% → 2.45% (50% относительно) при α=0.05 двусторонний и power 80% нужно ~922 кадра на группу (i.i.d.); с design effect 3–5 из-за кластеризации событий → ~2 800–4 600. **Пол размера: ≥ 5 000 paired voiced frames** (≈107 с voiced-времени), ≥ 3 непересекающихся сегмента по ≥ 1 000 paired voiced frames, из ≥ 2 треков, не использованных в baseline/тюнинге; ожидаемо ≥ 20 sustained-событий при baseline-частоте. Иначе вердикт `INCONCLUSIVE` (не FAIL).
- **Процедура:** пул кандидатных окон/треков → SHA-256 commitment → CEO выбирает k → прогон один раз после заморозки конфигурации → раскрытие пула → проверка SHA. Перевыбор после просмотра запрещён. PCM вне golden #1 — отдельный excerpt-проход по GO; golden #1 не трогать.
- **Дополнительно (замечание CEO):** 5000 paired voiced frames — необходимое, но недостаточное условие: обязательны независимые сегменты/треки и проверка отсутствия пересечений с CTRL/REG/baseline (по реестру §5.1 + guard ±0.25 с); отчёт печатает число треков, сегментов, paired voiced frames, ожидаемых/наблюдённых sustained-событий; выбор held-out после просмотра результатов запрещён (commitment до прогона); при любом пересечении — held-out невалиден → `INCONCLUSIVE`.
- **Рабочий корпус vs закрытый экзамен (Q3, OWNER 16.12):** LP-материал (`C://Users//nikit//OneDrive//Документы//Linkin Park`: рэп, вокальный мелодический материал, расщепление) используется как рабочий корпус настройки (~месяц) и источник adjudicated real / regression controls; **закрытый экзамен — отдельный нетронутый срез** (2–3 трека или длинные сегменты, суммарно ≥5000 paired voiced frames; либо отдельный трек вне LP), не используемый при настройке и выборе порогов/фиксов, выбирается commitment-процедурой до прогона.

### 7.4 SYN offline run (S) — результаты baseline v0.2.2 (справочно; пороги не менялись)

**Статус:** выполнен 006 по принятой спеке (`4dd367a9…`) и baseline Q2-A; verify 702_1 — **CONFIRMED** (`702_1-SYN-VERIFY-2026-12-16.md`, `5f88e44a…`); отчёт 006 `syn/006-SYN-RUN-REPORT-2026-12-16.md` (`6ba3387f…`). **Итог: PASS 9 · FAIL 3 · INCONCLUSIVE 0** (FAIL: SYN-01, SYN-07, SYN-08; подрежимы SYN-09 SNR0 и SYN-11 40 мс — INCONCLUSIVE/report-only по спеке). Прогон — **offline-путь** (`analyzeVocalsFrames`→R; `applyReferenceLine` med7nc→L), **не F1 runtime**.

| ID | Вердикт | Ключевые факты (R primary; L — secondary) |
|---|---|---|
| SYN-01 | **FAIL** | 58 Гц — 0% voiced; 1080 Гц — sustained −12 st (n=93, `−1199.9¢`); 12 тонов 65.4…1046.5 Гц — чисто (max ≤0.382¢). Причина: вне диапазона `detectFrameMidi` `[65.04, 1066.67]` Гц (`tauMax/tauMin`, `upcoming-notes.ts:220-223`) — свойство детектора, не генератора |
| SYN-02 | PASS | p95 10.58¢ (интерьер 100 мс) |
| SYN-03 | PASS | gross non-octave 0.0%; sustained 0 |
| SYN-04 / 05 | PASS | 0 sustained octave-up |
| SYN-06 | PASS | 0 sustained octave-up; 2 одиночных (n=1) boundary-кадра — допустимо по критерию «0 sustained (n≥3)» |
| SYN-07 | **FAIL** | субгармоника −6 дБ (220 и 311 Гц) → вся фраза октавой вниз (2 sustained n=93, `−1200.0¢`); при −12 дБ — точно (`+0.24¢`). S-finding для детектор-исследований (без правок) |
| SYN-08 | **FAIL** | первый voiced-кадр после тишины: `[7.356, 13.741, 6.261, 11.906, 26.261]¢` (5-й, attack 80 мс, 26.261 > 25); 2 «унаследованных» кадра в тишине (t=3.008, 4.5013; 2048-окно задевает хвост прошлой фразы); L = 0.0 |
| SYN-09 | PASS | p95: white20 5.97 / white10 87.23 / pink20 3.12 / pink10 15.13; SNR0 — report-only (INCONCLUSIVE по спеке) |
| SYN-10 | PASS | false voiced 0/92 = 0.0% |
| SYN-11 | PASS | exact: 40 мс 5/10 (50%) → INCONCLUSIVE; 60 мс 10/10 (report-only); 80 мс 10/10; 120 мс 10/10 |
| SYN-12 | PASS | октавные прыжки: delay 0 / 0 кадров; sustained-ошибок нет |

**Явно:** SYN — источник S (known-truth) для offline-пути; **PASS отдельных кейсов ≠ QG PASS**; пороги/критерии задним числом не менялись; FAIL-ы — валидные S-findings (SYN-01 диапазон, SYN-07 субгармоника, SYN-08 порог/хвост окна), не ошибки измерения. Errata: `out/capture-run.json` факт `815a401a…` (в MD-отчёте/handoff 007 — опечатка `54c2a6ee…`, на числа не влияет).

---

## 8. N-01 / N-02 / N-03 — отдельный раздел (legacy/live path, НЕ QG F1)

**Статус:** статически подтверждены чтением кода (STAGE1/STAGE3/STAGE4, TASK-04); runtime-величины **не подтверждены**; offline F1 идёт другим путём (`analyzeVocalsFrames` `src/sandbox702/upcoming-notes.ts:882` → `stabilizeFrames` `:405` → `buildF1Source`; `ensureF1Source` `src/sandbox702/pitchline/f1-source.ts:169`; YIN-медианы в offline F1 нет). **N-риски не объясняют offline 8.69%, не закрывают P4 и не создают QG PASS.**

| ID | Где | Статический факт | Runtime |
|---|---|---|---|
| **N-01** | `src/audio/pitch/yin-processor.js:40-43,156,170,197-208` | `_medW=5`, медиана кольца; блок `_size=2048` (`:19`), анализ раз в 2048 (`:82-85`); 4 записи кольца = `4·2048/sr` = **170.7 мс@48k / 185.8 мс@44.1k**, типично 2 блока ≈85–93 мс; выход из старого значения после 3 новых voiced ≈128–139 мс; `timestamp: currentTime` (`:170`) — начало рендер-кванта (128 сэмплов), блок 2048 центрирован ~1024 сэмпла раньше → систематический сдвиг ≈21.3 мс@48k (23.2 мс@44.1k) | не подтверждён |
| **N-02** | `yin-processor.js:102-106,132-135` (сброс только `:64-71`) | silence/no_pitch не очищают медиану; первая нота после тишины может наследовать старую высоту | не подтверждён |
| **N-03** | `src/sandbox702/pitch/pcm-capture.processor.js:20-22,26-29,40`; `src/sandbox702/PitchVizBridge.tsx:380` | ранний `return` при `!input[0]` не сбрасывает `_filled/_blockStartFrame`; блок склеивается из до- и после-разрыва, метка старая; бридж отбрасывает `tContent<=last` → дыра; похожий класс: `yin-processor.js:78 if (!ch) return true` не сбрасывает `_pos` | не подтверждён |

**Матрица путей:** `src/sandbox702/pitch/createPitchEngine.ts:18` — `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` → **прод = V1** (`yin-processor`/`YinDetector`, N-01/N-02); **DEV = V2** (`PitchEngineV2Adapter`), DEV-mic → `pcm-capture` (N-03); offline F1 — отдельный путь без медианы.

**Порядок исследований:** N-03 → N-02 → N-01 (порядок CEO как research-order; 009: приоритет зависит от сборки — для прода V1 важнее N-02/N-01, для DEV-mic — N-03).

**Юнит-тесты (отдельное семейство F5, отдельный OWNER GO; не трогают golden и не входят в QG PASS):**
- `QG-F1-MED-01` (N-01): 5 разных высот; oracle: опубликованная высота в момент `t` не старше допустимой задержки `L_max = 4·2048/sr` (170.7 мс@48k); отдельно тест центрового сдвига `timestamp` (постоянный тон → ступенька; сдвиг метки ≤ 1 hop = 21.3 мс).
- `QG-F1-MED-02` (N-02): фикстура «тишина ≥100 мс → нота»; после тишины первый voiced-кадр в пределах 25 ¢ новой ноты, 0 кадров со старой высотой.
- `QG-F1-MED-03` (N-03): фикстура «вход пропал → вернулся»; блок не содержит сэмплов до разрыва; `blockStartFrame` монотонен и соответствует началу нового непрерывного блока; бридж не теряет кадр.

---

## 9. Статус решений: V1–V5 (CEO) и Q1–Q6 (OWNER)

### 9.1 V1–V5 — решения CEO (16.12 ~13:50)

| ID | Решение CEO | Что зафиксировано в v0.2.1 |
|---|---|---|
| **V1** | **ACCEPT WITH CORRECTION** | Co-primary P1/P2 сохранены; α=0.025 one-sided; односторонняя верхняя 97.5% граница `U_97.5`; B=2000 (черновик) / 10 000 (финальная регистрация; пограничная зона); совместное P2-правило rate И ΣD_cov; правила блоков на границах событий/окон (§6.2) |
| **V2** | **ACCEPT A** | R1–R8 без изменений (§5.2): CTRL-01..03 вне aggregate; REG-01..06 вне aggregate и не тренировочные; REG-05=CTRL-01, REG-06=CTRL-03 один раз; CTRL-05 отозван; CTRL-06/07 NEEDS REVIEW |
| **V3** | **ACCEPT A** | Строгий run: event n≥2, sustained n≥3, long n≥8; `D_cov=((n−1)h+F)/sr`; `T_ts`; `D_legacy` только историческая; провизорный baseline v0.1 не окончательный — пересчёт единым скриптом с SHA (§3.2, §6.2) |
| **V4** | **ACCEPT A** | pYIN — comparator, не истина; P-only = максимум `PARTIAL (comparator-only)`; полный QG PASS только при S + A + held-out |
| **V5** | **ACCEPT A** | S/A/P не сливаются в одну accuracy-цифру; A имеет приоритет над P на adjudicated окнах; уточнение: «независимые» = разные источники/механизмы reference, не статистическая независимость измерений |

### 9.2 Q1–Q6 — решения OWNER (RESOLVED, 16.12 14:08–14:16, все A)

| ID | Вопрос | Ответ OWNER | Время | Примечание |
|---|---|---|---|---|
| **Q1** | Где живёт генератор SYN | **A** | 14:08 | Локально в `team-m/reports/quality-gate/` (gitignored); перенос в основной репо — позже отдельным GO, когда всё заработает |
| **Q2** | Пороги SYN/margins | **A** | 14:09 | Принять как baseline-черновик; изменения — только новой версией до acceptance |
| **Q3** | Held-out: процедура и размер | **A** | 14:12 | Commitment; ≥5000 paired voiced frames / ≥3 сегмента / ≥2 трека / без пересечений; рабочий корпус LP, закрытый экзамен — отдельный нетронутый срез |
| **Q4** | Корпус и порог adjudicated real | **A** | 14:14 | Порог A ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓; сбор в т.ч. на LP; при 6 окнах/1 треке Level 2 PASS не объявлять |
| **Q5** | QG-F1-STAB-01 первым шагом | **A** | 14:15 | STAB-01 первым шагом после ACCEPT Phase 3a (ACCEPT получен), отдельным GO, без браузера |
| **Q6** | Связь с Phase 3b | **A** | 14:16 | QG — отдельный измерительный контур; не блокирует и не заменяет Phase 3b |

Детали диалога и формулировки OWNER — `team-m/reports/quality-gate/702_1-QG-F1-v0.2-OWNER-ANSWERS-2026-12-16.md`. Все Q1–Q6 закрыты; v0.2.2/v0.2.3 фиксируют их как `RESOLVED (OWNER)`.

**v0.2.3 не меняет Q1–Q6/V1–V5:** SYN-01/07/08 — findings (не пороги); открытые пункты для v0.3 — §12; пороги/канон V3/margins — без изменений (Q2-A baseline, V1 with correction).

**Границы:** ответы V1–V5 и будущие ответы Q1–Q6 не дают GO на изменение детектора, порогов, golden #1, rev 3.4, Phase 3a, Voice или runtime. Правки детектора — отдельный GO/контракт после QG validation.

---

## 10. Процедура запуска (не сейчас) и границы

1. Q1–Q6 закрыты OWNER (16.12), V1–V5 решены CEO (V1 с поправкой внесён в §6.2); фиксируется SHA этой версии (v0.2.3); далее — review 007/CEO и принятие; v0.2.2 и ранее — история.
2. Генератор SYN пишется отдельным движением (007 → operator, по GO); SHA фиксируется.
3. Baseline пересчёт под канон v0.2 (QG-F1-PROFILE-01) — тем же скриптом с SHA; провизорные числа §6.2 заменяются официальными.
4. Прогоны: Chrome-runner (как Phase 3a) для F1-пути / Node для чистых функций (MED-*, STAB-01); артефакты — JSON на кейс по схеме 006 + SHA.
5. Валидатор гейта сам проходит CTRL-01..03 (ловит) и CTRL-04/08 (не ловит), иначе гейт невалиден.
6. Вердикт по каждому ID: PASS / PARTIAL / FAIL / INCONCLUSIVE / NOT-REACHABLE; далее — обсуждение фиксов детектора только отдельным GO/контрактом.

**Границы:** не менять пороги/`R2`/`QUANT_PORT`/`confFloor`/`med7nc`/`jumpCents=600`/`midiF`/`F1_ALGORITHM_VERSION`; не трогать golden #1 и rev 3.4; не смешивать с Phase 3a parity, Voice-патчем и Phase 3b; не запускать код/браузер/микрофон/runtime; не коммитить/пушить; не паковать для CEO (упаковка — CEO-MIRROR); не класть в Downloads/буфер.

---

## 11. Артефакты и ссылки

- QG v0.1: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md` (`4031f3e7…`).
- Этот файл: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md` (SHA — в докладе 007; самоссылку не вставляю).
- «Контуры» addendum: `702_1-QG-F1-CONTOURS-ADDENDUM-2026-12-16.md` (`5e73301c…`); SYN verify: `702_1-SYN-VERIFY-2026-12-16.md` (`5f88e44a…`); SYN report: `syn/006-SYN-RUN-REPORT-2026-12-16.md` (`6ba3387f…`); STAB-01 verify: `702_1-STAB-01-VERIFY-2026-12-16.md` (`23ed4ded…`); F1 runtime design: `702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md` (`c7ed3074…`); CEO REPLY-05: `team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-05.md` (`b372f05c…`).
- Ответы OWNER Q1–Q6: `team-m/reports/quality-gate/702_1-QG-F1-v0.2-OWNER-ANSWERS-2026-12-16.md`.
- Errata rev 3.4 (APPROVED OWNER 16.12 ~14:15): `team-m/reports/PHASE-3A-CONTRACT-v2-rev3.4-ERRATA-2026-12-16.md` (`62b0ae7e…`); rev 3.4 SHA `d4876082…` не менялся.
- Golden #1: `team-m/reports/phase3a-golden-2026-12-15/` — `golden-04-offline-v2.json`, `layer-R.ndjson` (`74dbf938…`), `layer-C.ndjson` (`7558eb6f…`), `layer-L.ndjson` (`dd5e37e9…`), `raw/meta.json`.
- pYIN comparator: `team-m/reports/006/02-VS-04-COMPARE/02-AUDIO-REF/pyin-full-10ms.csv` (`c7ed57e7…`); `02-vs-audio-events.csv` (`3c6f77e1…`).
- Baseline 04 vs Source 03: `702_1-04-VS-SOURCE03-2026-12-15/REPORT-04-VS-SOURCE03-2026-12-15.md` (`57f8d7ac…`), `04-octave-events.csv`, `spectral-adjudication-stem.json`.
- OWNER evidence: `702_1-OWNER-EAR-EVIDENCE-2026-12-15.md` (`7e5b894d…`); скриншоты `clipboard-images/clipboard-2026-12-15T09-30-15-*` (8 файлов).
- CEO REPLY 02: `team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-02.md`; 007 decisions: `team-m/reports/007-OWNER-DECISIONS-2026-12-16.md` (`f8e857d7…`).
- Цепочка: `team-m/reports/chain/2026-12-16/STAGE3-001-RECONCILE.md` (`99eaa4f2…`), `STAGE4-009.md` (`2fa3973d…`), `PROBE-006-VOICE-2026-12-16.md` (`1533e7ff…`).
- D1 capture (по сообщению 006, не перепроверялся 702_1): `team-m/reports/phase3a-d1-capture-2026-12-16/REPORT.md` (`575cd3f6…`), `cdpLog.json` (`4b3befb0…`), `capture-result.json` (`f24cab8c…`); verify 007 `PHASE3A-D1-CAPTURE-VERIFY-007-2026-12-16.md` (`566ca508…`).
- **Версии QG F1 (история):** v0.1 `702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md` (`4031f3e7…`) → v0.2 `702_1-QUALITY-GATE-F1-v0.2-2026-12-16.md` (`55c816a8…`) → v0.2.1 `702_1-QUALITY-GATE-F1-v0.2.1-2026-12-16.md` (`ff73198b…`, CEO V1–V5) → v0.2.2 `702_1-QUALITY-GATE-F1-v0.2.2-2026-12-16.md` (`6289c591…`, Q1–Q6 OWNER) → **v0.2.3 (этот файл; §2.1 Контуры + §7.4 SYN baseline + §12 open v0.3)**.
- CEO REPLY 03: `team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-03.md` (`c274e797…` — SHA в файле/докладе 007; V1 ACCEPT WITH CORRECTION, V2–V5 ACCEPT A, Q1–Q6 рекомендации A; Phase 3a P0–P3 ACCEPT); Errata rev 3.4 утверждена OWNER 16.12 ~14:15 (файл выше).

## 12. Открытые пункты для v0.3 (не решения; список)

- **(a) SYN-01 58/1080 Гц:** boundary probes `report-only` в следующей версии SYN-спеки (вне диапазона детектора `[65.04, 1066.67]` Гц); gate — только in-range тоны; пороги задним числом не менять.
- **(b) SYN-08 inherited:** каноническое определение «унаследованных» кадров (центр в предшествующей тишине vs первые 2 кадра после тишины) — уточнить в следующей версии спеки; порог 25¢ не менять.
- **(c) F1 runtime known-truth validation:** design only (`c7ed3074…`); 8 открытых вопросов §7 (R1 основной? пороги/структурные метрики; SYN-01 boundary; SYN-07 −6 дБ gate vs KNOWN-S-FINDING; SYN-08 inherited; доп. сигналы; Y only; связь с Phase 3b) — ждут OWNER/007/CEO; запуск отдельным GO.
- **(d) QG validation:** ждёт A-корпус (OWNER-окна ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓; сейчас 6/1) и held-out (commitment, ≥5000 paired voiced frames / ≥3 сегмента / ≥2 трека); отдельные GO/проходы.

**Границы v0.3-списка:** это не решения и не разрешение менять код/пороги/golden/rev 3.4; v0.2.2 и ранее не переписываются (история по SHA); QG остаётся DRAFT/DESIGN INPUT.

---

**Статус:** DRAFT v0.2.3 · DOCUMENTATION ONLY. Q1–Q6 (OWNER) и V1–V5 (CEO) зафиксированы; §2.1 «Контуры» и §7.4 SYN baseline включены; пороги/канон не менялись; ничего не запускалось; ждёт review 007/CEO. Детектор/пороги/golden #1/rev 3.4 не тронуты.
