# 702_1 · QG F1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · DESIGN v0.2 · 2026-12-16

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Статус:** **DESIGN ONLY · NOT A RUN.** Запуск — отдельным GO после review/принятия. Код/конфиги/Git/golden #1/rev 3.4 не трогаются; QG F1 остаётся DRAFT/DESIGN INPUT. Пороги §4 — **draft**, не gate без отдельного review.
**Основание:** v0.1 (`702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-2026-12-16.md`, `c7ed3074…` — история); **CEO REPLY-06** (`team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-06.md`, `6f461d2ee1810bf4…`): QG v0.2.3 ACCEPT as DRAFT, §2.1 ACCEPT, §12 ACCEPT с уточнениями, 8 рекомендаций + 3 технических уточнения (A/B/C); CEO REPLY-05 (`b372f05c…`); QG v0.2.3 (`a147ba97…`); addendum «Контуры» (`5e73301c…`); STAB-01 verify (`23ed4ded…`); SYN verify (`5f88e44a…`); SYN spec (`4dd367a9…`).

**Что нового в v0.2 vs v0.1:** (1) **CEO recommendations 1–8** зафиксированы как «CEO recommendations (OWNER decisions pending)»: R1 основной/R0 контроль; пороги §4 — draft; 58/1080 — report-only; −6 дБ — KNOWN-S-FINDING (не блокирует общий PASS, показывается); inherited = центр кадра в предшествующей тишине, первые 2 кадра — отдельная категория post-silence transient; SYN-13 отложить; только Y для основного QG (X — диагностика); не gate Phase 3b. (2) **A — изоляция R1-прогонов** (§6): уникальный `trackId` на кейс, чистое состояние, `generation:1`, без случайных повторных `stabilizeFrames`. (3) **B — знаменатели F-M1–F-M7 разделены** (§3): paired voiced error / coverage от truth-voiced / false voicing от truth-unvoiced / event-level от truth-сегментов. (4) **C — R0/R1 на одном raw input** (§6): R0 получает те же raw frames, что R1-прогон; SHA source vs served сохраняются раздельно.

## 1. Цель и объект

Проверить **known-truth (S) для F1 runtime-контура**: `stabilizeFrames → f1RowsToFrames → buildF1Source/buildContour` (вариант **Y**: `jumpCents 300, confirmFrames 2, gapBreakMs 32 мс, minNoteMs 128, lineConfFloor .5, confFloor .12, windowMs 149.33, transitionMs 0`) и, в end-to-end варианте, `ensureF1Source` (`f1-source.ts:134-185`: `decodeVocals` → `analyzeVocalsFrames` → `stabilizeFrames` `:169` → `buildF1Source` `:182`).

**Не объект:** offline `R`/`L` med7nc (это Offline QG); A/held-out; детектор/YIN; live-mic (`yin-processor`); Phase 3b/`pitch-core-v2`; визуальный вкус.

**Два уровня (CEO rec 1: R1 — основной, R0 — контроль; OWNER decision pending):**
- **R1 · end-to-end F1 runtime (Chrome-runner, основной):** SYN WAV → в странице dev `:3000/beLive/` вызвать `ensureF1Source({url: blobUrl, trackId, generation:1, opts:{chunkSec:0.25}})` на served-модулях (проверка served SHA = golden/D1); получить `F1Source.frames/contour`. Закрывает `ensureF1Source` end-to-end, который в Node `NOT-VERIFIABLE` (DOM/OfflineAudioContext, `upcoming-notes.ts:847-856`). Изоляция и SHA-уровни — §6.
- **R0 · pure tail (Node, без DOM, контроль):** вход — **те же raw frames, что получены в соответствующем R1-прогоне** (C; не отдельный независимый capture) → `stabilizeFrames(rows,{octaveDipLift:false})` → `f1RowsToFrames` → `buildContour(..., variantContourParams(f1Params(48000,1024),'Y'))`. Разность R1−R0 локализует расхождения по этапам pipeline (decode/ensureF1Source vs pure tail), а не по разным входам.
- **Вариант:** только **Y** для основного QG (CEO rec 7); X — диагностическое сравнение, вне основного результата/вердикта.

## 2. Known-truth корпус (S)

**Базовый вход:** существующие `SYN-01..12.wav` + `truth/*.json` (`quality-gate/syn/`, SHA из `manifest.json`/`SHA256SUMS.txt`) — без нового генератора на первом проходе; повторно использовать truth (f0/midi/voiced на сетке hop 1024, `lag*=0`).

**Адаптации под F1 runtime (пред-регистрируются):**
- **SYN-01:** gate — только in-range тоны **65.4…1046.5 Гц** (12 тонов); **58 и 1080 Гц** — boundary probes **`report-only`** (CEO rec 3: не gate, но обязательно показывать в отчёте; вне `[65.04, 1066.67]` Гц).
- **SYN-07:** −12 дБ (s02/s04) — gate; **−6 дБ (s01/s03)** — **`KNOWN-S-FINDING`** (CEO rec 4: не блокирует общий PASS, но обязательно показывается; не называть одновременно gate-FAIL и «не влияет»).
- **SYN-08:** gate; **inherited = кадр, центр которого находится в предшествующей тишине** (CEO rec 5; канон); **первые 2 кадра после тишины — отдельная категория `post-silence transient`**, не смешивать с inherited; порог 25¢ не менять задним числом.
- **SYN-02..06, 09..12:** как в SYN spec/verify (SYN-09 SNR0 и SYN-11 40 мс — INCONCLUSIVE/report-only; 60 мс — report-only).
- **SYN-13 «long gap»:** **пока не добавлять** (CEO rec 6) — сначала минимальный воспроизводимый SYN-01..12; long-gap — отдельной версией/отдельным решением.

**Truth vs F1 contour:** truth — акустическая (тон звучит/не звучит); F1-точка voiced = `cents!==null && conf>=lineConfFloor(0.5)` (`conf=clamp(1−depth,.05,1)`, `f1RowsToFrames:67`). Поэтому **truth-voiced ≠ F1-voiced**: низкий conf может отбросить точку; это метрика coverage/precision, а не ошибка truth.

## 3. Метрики (адаптация QG v0.2.2 §2/§4 + F1-специфичные; знаменатели разделены — B)

**Общие правила:** `e_i = point.cents/100 − truthMidi_i` (¢); paired = F1 point voiced ∧ truth voiced; missing-политика §3.1 v0.2.2; octave-like `[950,1450]¢`; gross `200<|e|<950`; far `|e|≥1450`; события — V3-канон по последовательным индексам точек: event `n≥2`, sustained `n≥3`, long `n≥8`, `D_cov=((n−1)·1024+2048)/48000`; края тона 50 мс (100 мс SYN-02); квантили type-7; `lag=0` (truth на той же сетке); один прогон.

**B · Знаменатели явно разделены (нельзя позволить хорошему MAE скрыть потерю voiced-точек):**
- **error-метрики (F-M1, F-M2 frame, F-M3, F-M8 bias):** знаменатель = **paired voiced points** (F1 voiced ∩ truth voiced);
- **coverage (F-M4a):** знаменатель = **truth-voiced points** (интерьер);
- **false voicing (F-M4b):** знаменатель = **truth-unvoiced points** (интерьер/тишина);
- **precision voicing (F-M4c):** знаменатель = **F1 voiced points**;
- **event-level / boundary / notes / structure (F-M2 events, F-M5, F-M6, F-M7):** знаменатель = **truth-сегменты/truth-ноты/truth-границы/truth-тишины** (не кадры); для каждого показателя отчёт печатает `N` и знаменатель.

| ID | Метрика F1 runtime | Числитель / знаменатель |
|---|---|---|
| **F-M1** | MAE / median / p95 / max `|e|` | `e_i` по paired voiced points / **N = paired voiced points** (¢) |
| **F-M2** | octave-like + runs | frame: octave-like points / **N paired voiced points**; events (V3, up/down, n≥2/n≥3/n≥8, `ΣD_cov`, max `D_cov`): абсолютные counts + per **truth-сегмент** |
| **F-M3** | gross non-octave / far | `200<|e|<950` и `|e|≥1450` / **N paired voiced points** |
| **F-M4a** | coverage | `|F1 voiced ∩ truth voiced|` / **N truth-voiced points** (интерьер) |
| **F-M4b** | false voicing | `|F1 voiced ∩ truth unvoiced|` / **N truth-unvoiced points** |
| **F-M4c** | voicing precision | `|F1 voiced ∩ truth voiced|` / **N F1 voiced points** |
| **F-M5** | boundary / first-voiced / inherited / transient | first voiced после тишины `|e|≤25¢`: / **N truth tone-сегментов** (SYN-08); inherited (центр в предшествующей тишине): count / **N truth-unvoiced frames в тишине**; **post-silence transient** (первые 2 кадра после тишины): отдельная категория, report-only; SYN-12 delay: / **N truth octave-jump steps** |
| **F-M6** | notes (M8) | detected note = run voiced F1-точек с постоянным `round(cents/100)`, n≥3; match к truth note: overlap ≥50% + `|Δmidi|=0` (exact) / ≤1 st (near); precision / **N detected notes**; recall и octave-note / **N truth notes**; SYN-11 80/120 ≥90%; 40 INCONCLUSIVE; 60 report-only |
| **F-M7** | contour structure | segment recall: matched F1 segments / **N truth tone-сегментов**; fragmentation: `N F1 segments / N truth segments`; gap-glue: число F1-сегментов, пересекающих truth-тишину >50 мс / **N truth-тишин >50 мс** (ожидание 0 на SYN-08/10/12); max unvoiced run — абсолютно |
| **F-M8** | latency/offset | `lag*` (ожидание 0; фиксируется), grid max `|t−truth|` (≤0.5 мс) — без знаменателя; pitch bias median(e) / **N paired voiced points** |

**Запрет подмены:** если coverage падает (потеря voiced-точек), MAE по оставшимся paired точкам не считается «улучшением»; вердикт требует одновременного выполнения accuracy- и coverage-критериев.

## 4. Пороги — **DRAFT** (CEO rec 2: не gate без отдельного review; OWNER decisions pending; фиксируются до прогона, после — не менять)

- **Чистые тоны (SYN-01 in-range 12):** coverage ≥95% интерьера; `|e|≤10¢`; 0 octave-кадров; 0 sustained; **58/1080 — report-only (CEO rec 3)**.
- **SYN-02:** p95 `|e|≤35¢` (интерьер 100 мс).
- **SYN-03:** gross ≤5%; 0 sustained octave.
- **SYN-04/05/06:** 0 sustained octave-up (n≥3); n=1 допустимы.
- **SYN-07:** −12 дБ: 0 sustained octave-down, `|e|≤25¢`; **−6 дБ: KNOWN-S-FINDING** (CEO rec 4: не блокирует общий PASS, показывается в отчёте).
- **SYN-08:** первый voiced после тишины `|e|≤25¢` (gate); **inherited (центр кадра в предшествующей тишине) = 0** (канон CEO rec 5); **post-silence transient (первые 2 кадра после тишины)** — отдельная категория, report-only, не смешивать с inherited.
- **SYN-09:** SNR20 p95≤50¢; SNR10 p95≤100¢; SNR0 INCONCLUSIVE.
- **SYN-10:** false voiced ≤1% (от truth unvoiced кадров).
- **SYN-11:** 80/120 мс exact ≥90%; 40 мс INCONCLUSIVE; 60 мс report-only.
- **SYN-12:** octave jump delay ≤2 кадра; нет sustained-ошибки >2 кадров.
- **Структурные (draft, требуют отдельного review):** gap-glue = 0 на SYN-08/10/12; segment recall ≥80% на SYN-01 in-range; fragmentation на SYN-01 in-range — report-first; coverage/precision — report + coverage ≥95% на чистых тонах.
- **Вердикт:** по каждому кейсу PASS/PARTIAL/FAIL/INCONCLUSIVE; общий вердикт — **F1 runtime contour (S)** (отдельный контур/вердикт/артефакты): PASS только если все gate-кейсы PASS; **KNOWN-S-FINDING** (−6 дБ), **report-only** boundary probes (58/1080) и **post-silence transient** перечисляются отдельно и не маскируются; пороги — draft (не gate без отдельного review).

## 5. Как не смешивать с Offline QG

- Результаты — **только F1 runtime контур**; offline R/L med7nc-метрики, SYN offline PASS/FAIL и A/held-out в одну таблицу/цифру не сливаются; отчёт печатает `contour: 'F1-runtime'`, `params: Y`, SHA модулей.
- F1 runtime PASS ≠ QG PASS; не заменяет A/held-out; не является F1 accuracy на реальной музыке; не P4/Phase 3b.
- Offline golden-метрики не используются как доказательство F1 runtime (addendum «Контуры» §3).
- `stabilizeFrames` — однократно (повторное применение к себе — запрещено); `ensureF1Source` end-to-end проверяется только в R1.
- **Отдельный контур / вердикт / артефакты** (CEO §12): F1 runtime validation имеет свой отчёт, свой вердикт и свои артефакты; не сливается с offline QG/SYN и A/held-out.
- **Не gate Phase 3b** (CEO rec 8): результаты F1 runtime validation — полезный вход для Phase 3b/`pitch-core-v2`, но не блокируют её и не сертифицируют её автоматически.
- **Только Y** (CEO rec 7): X — диагностическое сравнение, вне основного QG-результата.

## 6. Изоляция прогонов и SHA-уровни (A, C)

**A · Изоляция R1-прогонов (обязательно):**
- **уникальный `trackId`** на каждый SYN-кейс и прогон: напр. `f1rt-<SYN-xx>-<runId>` (исключает переиспользование `f1Cache`, ключ которого включает `trackId|generation|url|optionsKey|variant`, `f1-source.ts:113-120,154-161`);
- **чистое состояние между прогонами:** свежая страница/контекст браузера на кейс (предпочтительно) и/или явная очистка: `clearF1Source()` (`f1-source.ts:187`), `clearVocalsFramesCache()`/`clearDecodedCache()` (`upcoming-notes.ts:842,865,915`);
- **фиксация `generation: 1`** и `opts:{chunkSec:0.25}`; в отчёт — `trackId/generation/optionsKey/variant` по каждому кейсу;
- **никаких случайных повторных вызовов `stabilizeFrames`:** `ensureF1Source` вызывает `stabilizeFrames` один раз на источник (`f1-source.ts:169`) и кэширует `F1Source` (`:161-183`); повторный вызов на том же ключе должен возвращать кэш, а не пересчитывать; отчёт фиксирует, что на кейс был ровно один прогон (свежее состояние), и не делает повторный `stabilizeFrames` поверх результата.

**C · Одинаковый raw input для R0/R1:**
- R1-прогон сохраняет **raw frames**, полученные `analyzeVocalsFrames(blobUrl,{chunkSec:0.25})` на том же page/blobUrl/served-модулях, в `out/<case>/raw-frames.json` + SHA (как `raw/R.json` в STAB-01);
- **R0 получает ровно этот файл** (тот же SHA); отчёт фиксирует `rawShaR1 == rawShaR0`; разность R1−R0 локализуется по этапам pipeline (decode/ensureF1Source vs pure tail), а не по разным входам.

**SHA-уровни (сохранять раздельно):**
- **source tree SHA** — sha256 исходных файлов репо (`upcoming-notes.ts`, `yin-core.ts`, `octave-evidence.ts`, `subharmonic-lift.ts`, `period-gain.ts`, `odd-comb.ts`, `f1-source.ts`, `buildContour.ts`, `ab-variant.ts`, `dev-diagnostics.ts`, `contract.ts` — по фактическому импорту; в отчёте — список и SHA);
- **served SHA** — sha256 реально отданных dev-сервером трансформированных JS-модулей (как `servedShas` в `capture_syn.mjs`); для R1 — сверить с golden/D1, где применимо; в отчёте — оба уровня отдельно (source ≠ served — разные уровни доказательства);
- артефакты кейса: `raw-frames.json` (R0 input), `f1-frames.json`, `f1-contour.json` (R1), `r0-frames.json`, `r0-contour.json`, `call-meta.json` (trackId/generation/optionsKey/variant/served+source SHA).

## 7. Что нужно от 007/006/OWNER для запуска

1. **Принятие дизайна** (007/CEO/OWNER) и фиксация SHA; решение по R1+R0 vs R0-only (рекомендую R1 основной + R0 контроль).
2. **OWNER GO на запуск** (отдельно от GO на SYN) — код не меняется; скрипты только в `team-m/reports/quality-gate/f1-runtime/` (gitignored).
3. **Исполнитель 006:** Chrome-runner (Playwright headless, как `capture_syn.mjs`) для R1: served SHA модулей = golden/D1; в странице импорт served-модуля `f1-source` и вызов `ensureF1Source` на blob URL SYN WAV; выгрузка `F1Source.frames/contour` в JSON. R0: Node/vitest-конфиг как STAB-01 (pure tail от raw frames, снятых в R1 или из SYN capture).
4. **Артефакты:** `quality-gate/f1-runtime/out/SYN-xx/{f1-frames,f1-contour}.json` + `006-F1-RUNTIME-KNOWN-TRUTH-REPORT-<дата>.md/.json` (TREE-ID/SHA, команды, метрики/критерии, вердикты, NOT-VERIFIABLE) → verify 702_1 `702_1-F1-RUNTIME-KNOWN-TRUTH-VERIFY-<дата>.md`.
5. **Решение по открытым вопросам** (§7) до прогона: пороги, SYN-01 boundary, SYN-07 −6 дБ, SYN-08 inherited, доп. сигналы.

## 8. Открытые вопросы: что закрыто рекомендациями CEO, что осталось OWNER/CEO

**Закрыто рекомендациями CEO (CEO recommendations 1–8; OWNER decisions pending — формальное принятие OWNER):**
1. R1 — основной, R0 — контроль (rec 1).
2. Пороги §4 — draft, не gate без отдельного review (rec 2).
3. SYN-01 58/1080 — report-only, показывать в отчёте (rec 3).
4. SYN-07 −6 дБ — KNOWN-S-FINDING, не блокирует общий PASS, показывается (rec 4).
5. SYN-08 inherited = центр кадра в предшествующей тишине; первые 2 кадра — отдельная категория post-silence transient (rec 5).
6. SYN-13 пока не добавлять; long-gap — отдельной версией (rec 6).
7. Только Y для основного QG; X — диагностика (rec 7).
8. Независимый измерительный контур, не gate Phase 3b (rec 8).

**Осталось за OWNER/CEO:**
- (i) формальное OWNER-принятие рекомендаций CEO 1–8 и design v0.2 (после чего — фиксация SHA);
- (ii) **отдельный GO на запуск** F1 runtime validation (сейчас design only);
- (iii) отдельный review порогов §4 перед приданием им статуса gate (сейчас — draft);
- (iv) когда/в какой версии добавлять SYN-13 long-gap (отложено rec 6);
- (v) исполнитель/тайминг (предлагается 006), формат артефактов R1/R0 подтвердить с 006;
- (vi) нужен ли позже диагностический прогон X (вне QG) — отдельным решением;
- (vii) связь с Phase 3b: подтверждено rec 8 (не gate); отдельных действий не требуется.

## 9. Границы

DESIGN ONLY, не запуск; код/Git/runtime не трогаются; детектор/пороги/golden #1/rev 3.4 не меняются; QG F1 остаётся DRAFT; SYN offline результаты и F1 runtime результаты не смешиваются; F1 accuracy на реальной музыке/P4/Phase 3b — отдельные контуры; F1 runtime validation — не gate Phase 3b; пороги §4 — draft; SYN-13 отложен; в Downloads/буфер/CEO-пакет не класть. v0.1 (`c7ed3074…`) — история.
