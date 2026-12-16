# 702_1 · QG F1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · DESIGN · 2026-12-16

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Статус:** **DESIGN ONLY · NOT A RUN.** Запуск — отдельным GO после review/принятия. Код/конфиги/Git/golden #1/rev 3.4 не трогаются; QG F1 остаётся DRAFT/DESIGN INPUT.
**Основание:** CEO REPLY-05 (`b372f05c…`): SYN проверяет offline-путь, не F1 runtime; нужен отдельный контур; STAB-01 verify (`23ed4ded…`); SYN spec/verify (`4dd367a9…`, `5f88e44a…`); QG v0.2.2 (`6289c591…`); addendum «Контуры» (`702_1-QG-F1-CONTOURS-ADDENDUM-2026-12-16.md`).

## 1. Цель и объект

Проверить **known-truth (S) для F1 runtime-контура**: `stabilizeFrames → f1RowsToFrames → buildF1Source/buildContour` (вариант **Y**: `jumpCents 300, confirmFrames 2, gapBreakMs 32 мс, minNoteMs 128, lineConfFloor .5, confFloor .12, windowMs 149.33, transitionMs 0`) и, в end-to-end варианте, `ensureF1Source` (`f1-source.ts:134-185`: `decodeVocals` → `analyzeVocalsFrames` → `stabilizeFrames` `:169` → `buildF1Source` `:182`).

**Не объект:** offline `R`/`L` med7nc (это Offline QG); A/held-out; детектор/YIN; live-mic (`yin-processor`); Phase 3b/`pitch-core-v2`; визуальный вкус.

**Два уровня (предлагается выполнить оба, R1 — основной):**
- **R0 · pure tail (Node, без DOM):** вход — raw frames (`analyzeVocalsFrames`/`frameStream` выход, как `raw/R.json` в STAB-01) → `stabilizeFrames(rows,{octaveDipLift:false})` → `f1RowsToFrames` → `buildContour(..., variantContourParams(f1Params(48000,1024),'Y'))`. Проверяет post-processing F1, не трогает decode/DOM.
- **R1 · end-to-end F1 runtime (Chrome-runner):** SYN WAV → в странице dev `:3000/beLive/` вызвать `ensureF1Source({url: blobUrl, trackId, generation:1, opts:{chunkSec:0.25}})` на тех же served-модулях, что golden/D1 (проверка served SHA); получить `F1Source.frames/contour`. Закрывает `ensureF1Source` end-to-end, который в Node `NOT-VERIFIABLE` (DOM/OfflineAudioContext, `upcoming-notes.ts:847-856`).

## 2. Known-truth корпус (S)

**Базовый вход:** существующие `SYN-01..12.wav` + `truth/*.json` (`quality-gate/syn/`, SHA из `manifest.json`/`SHA256SUMS.txt`) — без нового генератора на первом проходе; повторно использовать truth (f0/midi/voiced на сетке hop 1024, `lag*=0`).

**Адаптации под F1 runtime (пред-регистрируются):**
- **SYN-01:** gate — только in-range тоны **65.4…1046.5 Гц** (12 тонов; вне диапазона `detectFrameMidi` `[65.04, 1066.67]` Гц); **58 и 1080 Гц** — boundary probes `report-only` (ожидаемое ограничение детектора, не gate-FAIL; не скрывать из отчёта).
- **SYN-07:** −12 дБ (s02/s04) — gate; **−6 дБ (s01/s03)** — gate по тем же критериям ИЛИ `report-only`? Предложение: gate (ожидается известный S-finding, как offline FAIL), но вердикт кейса помечать `KNOWN-S-FINDING`, не блокирующий общий замер; окончательно — решение 007/OWNER до запуска.
- **SYN-08:** gate; определение «inherited» зафиксировать явно (как в SYN verify: voiced-кадры с центром в предшествующей тишине; отдельно первые 2 кадра); порог 25¢ не менять задним числом.
- **SYN-02..06, 09..12:** как в SYN spec/verify (SYN-09 SNR0 и SYN-11 40 мс — INCONCLUSIVE/report-only; 60 мс — report-only).
- **Опционально (новое, отдельным решением):** SYN-13 «long gap» (напр., 1.3 с тишины между тонами) для проверки, что F1-контур не склеивает сегменты через gap (gapBreakMs 32 мс) — можно взять dense-gap фикстуру PROBE-006 как отдельный вход; не обязательно для первого прохода.

**Truth vs F1 contour:** truth — акустическая (тон звучит/не звучит); F1-точка voiced = `cents!==null && conf>=lineConfFloor(0.5)` (`conf=clamp(1−depth,.05,1)`, `f1RowsToFrames:67`). Поэтому **truth-voiced ≠ F1-voiced**: низкий conf может отбросить точку; это метрика coverage/precision, а не ошибка truth.

## 3. Метрики (адаптация QG v0.2.2 §2/§4 + F1-специфичные)

**Общие правила:** `e_i = point.cents/100 − truthMidi_i` (¢); paired = F1 point voiced ∧ truth voiced; missing-политика §3.1 v0.2.2; octave-like `[950,1450]¢`; gross `200<|e|<950`; far `|e|≥1450`; события — V3-канон по **последовательным индексам точек**: event `n≥2`, sustained `n≥3`, long `n≥8`, `D_cov=((n−1)·1024+2048)/48000`; края тона 50 мс (100 мс SYN-02); квантили type-7; `lag=0` (truth на той же сетке); один прогон.

| ID | Метрика F1 runtime | Определение / знаменатель |
|---|---|---|
| **F-M1** | MAE / median / p95 / max `|e|` | paired voiced F1 points vs truth (¢) |
| **F-M2** | octave-like rate + runs | кадры/события по V3; up/down; count n≥2 / n≥3 / n≥8, `ΣD_cov`, max `D_cov` |
| **F-M3** | gross non-octave / far | доли `200<|e|<950` / `|e|≥1450` |
| **F-M4** | coverage / precision voicing | `coverage = |F1 voiced ∩ truth voiced| / |truth voiced|` (интерьер); `precision = |F1 voiced ∩ truth voiced| / |F1 voiced|`; отдельно voiced в тишине (false voicing) |
| **F-M5** | boundary / first-voiced | для каждого tone-сегмента: первый F1 voiced-кадр после тишины: `|e|≤25¢` (SYN-08) и delay (кадры); SYN-12: первый кадр новой октавы ≤2 шагов |
| **F-M6** | notes (M8) | detected note = run voiced F1-точек с постоянным `round(cents/100)` длиной `n≥3`; match к truth note: overlap ≥50% + `|Δmidi|=0` (exact) / ≤1 st (near); precision/recall/octave-note (SYN-11: 80/120 ≥90%; 40 INCONCLUSIVE; 60 report-only) |
| **F-M7** | contour structure (новое) | `segments` F1-контура vs truth-сегменты: segment recall (`перекрытие ≥50%`), fragmentation (`segments / truth segments`), max unvoiced run; `gap-glue`: число F1-сегментов, пересекающих truth-тишину >50 мс (ожидание 0 на SYN-08/SYN-10/SYN-12) |
| **F-M8** | latency/offset | `lag*` (ожидание 0; фиксируется), grid max `|t−truth|` (≤0.5 мс), pitch bias median(e) |

## 4. Пред-регистрируемые пороги (draft; фиксируются до прогона, после — не менять)

- **Чистые тоны (SYN-01 in-range 12):** coverage ≥95% интерьера; `|e|≤10¢`; 0 octave-кадров; 0 sustained.
- **SYN-02:** p95 `|e|≤35¢` (интерьер 100 мс).
- **SYN-03:** gross ≤5%; 0 sustained octave.
- **SYN-04/05/06:** 0 sustained octave-up (n≥3); n=1 допустимы.
- **SYN-07:** −12 дБ: 0 sustained octave-down, `|e|≤25¢`; −6 дБ: ожидаемый S-finding (по решению 007/OWNER: gate или KNOWN-S-FINDING).
- **SYN-08:** первый voiced после тишины `|e|≤25¢`; inherited 0 (по явному определению).
- **SYN-09:** SNR20 p95≤50¢; SNR10 p95≤100¢; SNR0 INCONCLUSIVE.
- **SYN-10:** false voiced ≤1% (от truth unvoiced кадров).
- **SYN-11:** 80/120 мс exact ≥90%; 40 мс INCONCLUSIVE; 60 мс report-only.
- **SYN-12:** octave jump delay ≤2 кадра; нет sustained-ошибки >2 кадров.
- **Структурные (draft, требуют утверждения):** gap-glue = 0 на SYN-08/10/12; segment recall ≥80% на SYN-01 in-range; fragmentation на SYN-01 in-range — report-first (порог не фиксировать до первого прогона; иначе риск подгонки); coverage/precision — report + gate coverage ≥95% на чистых тонах.
- **Вердикт:** по каждому кейсу PASS/PARTIAL/FAIL/INCONCLUSIVE; общий вердикт — **F1 runtime contour (S)**: PASS только если все gate-кейсы PASS; известные S-findings (SYN-01 boundary, SYN-07 −6 дБ, SYN-08 marginal) перечисляются отдельно и не маскируются.

## 5. Как не смешивать с Offline QG

- Результаты — **только F1 runtime контур**; offline R/L med7nc-метрики, SYN offline PASS/FAIL и A/held-out в одну таблицу/цифру не сливаются; отчёт печатает `contour: 'F1-runtime'`, `params: Y`, SHA модулей.
- F1 runtime PASS ≠ QG PASS; не заменяет A/held-out; не является F1 accuracy на реальной музыке; не P4/Phase 3b.
- Offline golden-метрики не используются как доказательство F1 runtime (addendum «Контуры» §3).
- `stabilizeFrames` — однократно (повторное применение к себе — запрещено); `ensureF1Source` end-to-end проверяется только в R1.

## 6. Что нужно от 007/006/OWNER для запуска

1. **Принятие дизайна** (007/CEO/OWNER) и фиксация SHA; решение по R1+R0 vs R0-only (рекомендую R1 основной + R0 контроль).
2. **OWNER GO на запуск** (отдельно от GO на SYN) — код не меняется; скрипты только в `team-m/reports/quality-gate/f1-runtime/` (gitignored).
3. **Исполнитель 006:** Chrome-runner (Playwright headless, как `capture_syn.mjs`) для R1: served SHA модулей = golden/D1; в странице импорт served-модуля `f1-source` и вызов `ensureF1Source` на blob URL SYN WAV; выгрузка `F1Source.frames/contour` в JSON. R0: Node/vitest-конфиг как STAB-01 (pure tail от raw frames, снятых в R1 или из SYN capture).
4. **Артефакты:** `quality-gate/f1-runtime/out/SYN-xx/{f1-frames,f1-contour}.json` + `006-F1-RUNTIME-KNOWN-TRUTH-REPORT-<дата>.md/.json` (TREE-ID/SHA, команды, метрики/критерии, вердикты, NOT-VERIFIABLE) → verify 702_1 `702_1-F1-RUNTIME-KNOWN-TRUTH-VERIFY-<дата>.md`.
5. **Решение по открытым вопросам** (§7) до прогона: пороги, SYN-01 boundary, SYN-07 −6 дБ, SYN-08 inherited, доп. сигналы.

## 7. Открытые вопросы (решить до запуска)

1. R1 end-to-end (Chrome `ensureF1Source`) — основной? (рекомендую да; закрывает NOT-VERIFIABLE).
2. Утвердить draft-пороги §4 (особенно структурные: segment recall/gap-glue/fragmentation; fragmentation — report-first?).
3. SYN-01: 58/1080 — report-only boundary probes (не gate) — согласны?
4. SYN-07 −6 дБ: gate-FAIL как offline или KNOWN-S-FINDING (не блокирует общий вердикт)? 
5. SYN-08: явное определение inherited (центр в тишине vs первые 2 кадра) — какое каноническое?
6. Нужны ли новые F1-специфичные сигналы (SYN-13 long gap, границы нот/паузы) или достаточно SYN-01..12?
7. Вариант Y только (X — диагностический, вне QG) — подтвердить.
8. Связь с Phase 3b/`pitch-core-v2`: F1 runtime validation — независимый измеритель; результаты — вход, не gate для Phase 3b.

## 8. Границы

DESIGN ONLY, не запуск; код/Git/runtime не трогаются; детектор/пороги/golden #1/rev 3.4 не меняются; QG F1 остаётся DRAFT; SYN offline результаты и F1 runtime результаты не смешиваются; F1 accuracy на реальной музыке/P4/Phase 3b — отдельные контуры; в Downloads/буфер/CEO-пакет не класть.
