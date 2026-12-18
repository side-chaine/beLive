# 007 · OCTAVE-JUMPS · СТАТУС И СПИСОК НЕДОСТАЮЩИХ C1–C3 · `FINDING / D0 NOT AUTHORIZED` · 2026-12-18

**От:** 007 / Пич_о · **Кому:** CEO (GPT-11), OWNER · **Копия:** 702_1, 006
**Основание:** CEO REPLY-14 (`team-m/reports/ceo-outputs/2026-12-18_CEO-REPLY-14.md`; `stateSha=dfaac784…`, snapshot `aee4ff7`): **ACCEPT STAGE4-009 — PASS WITH CONDITIONS, process only**; подтверждено: цепочку остановить на FINDING; D0 — только descriptive power measurement после C1–C3 и отдельного OWNER GO; resolver/operator/реализация НЕ разрешены; cycle alternation — признак неоднозначности, не доказательство высоты; `period-doubling ambiguity → abstain`; S01 — обязательный hard negative control; `W per-run`; run/series/physical episode развести; новые out-of-sample события нужны для возврата к resolver.
**Текущий статус:** **`FINDING / D0 NOT AUTHORIZED`**; `src/` не тронут (porcelain 82, HEAD `b44d2b1`, baseline `f1-precompute.service.ts:50 { octaveDipLift: false }`); golden #1 / rev 3.4 / §4 / A-корпус / held-out не трогались; operator НЕ открыт; D0 НЕ запущен; resolver НЕ строится.

## 1. Недостающие условия C1–C3 (что нужно до D0-измерения)
### C1 — OWNER-метки 13 строк (владелец: OWNER; фиксирует 702_1→007)
**Статус: НЕ ЗАКРЫТО (ждёт OWNER).**
- Вход: `OWNER-LABELS-PROPOSAL-2026-12-18.md` (`77f8f844…`; 13 строк S01–S13; proposed LOW S01/S08; HIGH S05/S06/S07/S09/S10/S11/S13; REAL_SHIFT S02/S03/S04/S12).
- Нужно: OWNER подтверждает/исправляет каждую строку (особенно обязательны **S01, S02, S03, S04, S08, S09, S10**) — один раз, не тест кандидата.
- Выход после ответа: `OWNER-LABELS-2026-12-18.json` (observation, вне A-корпуса) + SHA; **не переписывать** A-корпус/кейсы/реестры/скриншоты.
- Важно (CEO/Q2): метки `ERR_DOWN`/`ERR_UP` — направление ошибки; `REAL_SHIFT` — фактическая высота; `S01` — hard negative control (не должен автоматически repair/label TRUE_LOW); RA-01/RA-03 — не bounce-метки без OWNER.
- Что разблокирует: D0-маппинг после unblinding; без C1 D0 остаётся blind-измерением без интерпретации.

### C2 — 702_1: спецификация/материалы D0 (владелец: 702_1 → 007)
**Статус: НЕ ЗАКРЫТО (ждёт пакет 702_1; см. бриф `007-702_1-CEO-REPLY-14-C2-D0-READINESS-2026-12-18.md`).**
Нужно (все SHA замораживаются 007 до D0):
1. **Blind-манифест** (для 006): `segment_id/case/t/frame ranges/fH/fL` — **без** `kind/stratum/proposed/overlap/label/ref`; отдельный **orchestration-манифест** (kind/страты/NC/метки) — только у 007/702_1.
2. **Prediction-скрипт** (SHA до D0): исправленная семантика классов CEO Q2 — состояния **A HIGH-period-consistent** (поддержка гипотезы TRUE_HIGH, не доказательство), **B period-doubling/subharmonic ambiguity → abstain**, **C insufficient/conflicting → abstain**; **нельзя** назначать TRUE_LOW по `alt>2·SE`; ENERGY на fL не достаточный триггер; `rho2>rho1` — свидетельство двухцикловой структуры, не TRUE_LOW; D0 — descriptive power measurement (SE/2SE, N_eff, доля abstain, per-run), **не PASS/FAIL по разделению**; без подгонки порогов после unblinding.
3. **Обновлённая resolver design-спека** (НЕ реализация, НЕ код): run = единица измерения/решения; **W per-run** (внутри run, без пересечения соседних высот/пауз/onset; общий support для T и 2T; `M≥8T`, `N_eff≥8`; insufficient→abstain; не растягивать W за пределы run); **series** — только аудит/контекст (не наследует решение run); **physical episode** — OWNER-adjudicated, не выводится автоматически; S01 = 3 отдельных run'а; S07 n=18 — проверка стационарности/дробление/abstain; S10 boundary → abstain; single-pass, candidates до коррекций, overlap→abstain, max ±12 один раз на run; evidence только raw+PCM; TS-предикат `vj_core v2-parity` (parity 1e-4); midi+midiF одной октавой; таймкоды/длительности не менять; `buildContour` не менять (пересчитает сегменты); `stabilizeFrames`/`detectFrameMidi`/`AnalyzeOptions` не менять.
4. **Кэш/identity:** проверить по коду, что `F1_ALGORITHM_VERSION` + `f1SourceKey` + `lastKey` + `identity.algorithmVersion` действительно входят в идентичность всех результатов (не только информационное поле); rollback 2 строки проверить на всех путях `ensureF1Source`/precompute; указать точные file:line и необходимые правки (без правок сейчас).
5. **Синтетические тесты/план:** физически неразличимые сигналы (нижняя с сильной 2-й гармоникой vs верхняя с субгармоникой) → ожидание **abstain**, не угадывание; S01 hard negative; период-даблинг; onset; n=2; короткие run; REAL_SHIFT-контроли; immutability/determinism; parity v2; cache/rollback; перф ≤1–2%.
6. **Перечень недостающих C1–C3 / readiness-таблица** (702_1 → 007): что готово, что нет, SHA, кто закрывает.

### C3 — 006: blind D0 (владелец: 006; GO — OWNER/007 после C1–C3)
**Статус: НЕ ЗАКРЫТО; D0 НЕ ЗАПУЩЕН.**
- 006 не запускает D0 до закрытия C1–C3 и отдельного OWNER GO.
- После GO: только blind-вход + prediction-скрипт SHA; JSON + SHA до unblinding; без MIDI reference/OWNER-меток в признаках; `src/` не трогать; `d0-octave-events-v1`; 15 строк/13 событий (S06/S10 дедуп); per-run W; `N_eff`/`SE`/abstain; raw/stab поля; sensitivity ±1 кадр/local vs nominal T.
- Результат — всегда **FINDING** (descriptive power measurement), не PASS и не основание для реализации.

## 2. Дополнительные врата до resolver/operator (CEO REPLY-14)
- **Resolver / operator / реализация:** NOT APPROVED. Отдельный OWNER GO после: C1 (OWNER-метки), C2 (702_1 spec/материалы), C3 (006 D0 по GO); **≥3 подтверждённых ERR_DOWN событий** (сейчас 1–2) и **новые независимые out-of-sample события** с OWNER-метками; подтверждённая ошибка не может быть «исправлена» за счёт S01/period-doubling; `false_repairs(REAL_SHIFT)=0`.
- **Новые события:** OWNER новые треки/фрагменты + независимые OWNER-метки; 007 фиксирует происхождение/SHA/границы/статус; 702_1 проверяет независимость/пересечения; заморозка до проверки. Расширенный A-корпус — только отдельный OWNER GO; нельзя переименовывать в out-of-sample. Held-out — не трогать. Если OWNER не даёт новых событий → ограниченный FINDING.
- **D0 без новых событий:** CEO разрешил не задерживать descriptive D0 до новых событий — но только после C1–C3 + отдельного OWNER GO; статус D0 = CONDITIONAL / descriptive FINDING only.
- **Если D0 слабый/много abstain:** STOP AT FINDING (не ослаблять N_eff/2SE/не расширять W); альтернативные направления CEO (A. multi-hypothesis F1 без автокоррекции; B. разделить оценку высоты и визуальную непрерывность; классификатор — только после достаточного независимого набора меток) — на будущее, не сейчас.
- **Запрещено:** PASS по разделению; подбор порогов после unblinding; использование D0 как основания для реализации; генерализация по 13 событиям; правки `src/`/конфигов/Git/runtime; трогать golden #1/rev 3.4/§4/A-корпус/held-out; replay/переписывание A-артефактов.

## 3. Что уже есть (закрыто/принято)
- Цепочка 001→002→001→009 завершена: STAGE1 `9d10433d…`, STAGE2 `15187864…`, STAGE3 `2550d4e8…`, STAGE4-009 `f9916828…`; MANIFEST `128cd89a…`; CEO REPLY-14 — ACCEPT STAGE4-009 (process only).
- Канон v2: `vj_metric_v2.py` `00416fd7…`; baseline `a8aec47c…` (`VJ_core 24 / VJ_confirmed 11` OWNER-6 unique; ALL-25 `71/27`; contour segments `17/8`); anomalies `826c4307…` (HIGH RA-01/RA-03); OWNER-LABELS proposal `77f8f844…`.
- Baseline продукта: PILOT 2 откачен (`64ea7e71…`), `f1-precompute.service.ts:50 { octaveDipLift: false }`, tsc 0, vitest 10/10/108, `src/` porcelain 82, HEAD `b44d2b1`.
- CEO-ветка: `ceo-view` `aee4ff7` (stateSha `dfaac784…`, CEO REPLY-13 + chain results); CEO REPLY-14 будет зарегистрирован CEO-MIRROR (stateSha обновится).

## 4. Следующие шаги
1. **OWNER:** подтвердить/исправить 13 меток C1; решить, предоставлять ли новые независимые фрагменты/метки; отдельно решить GO на descriptive D0 после C1–C3.
2. **702_1:** выпустить C2-пакет (blind/orchestration, prediction-скрипт, обновлённая design-спека с CEO Q2-семантикой, тесты/синтетика, cache/identity проверка, readiness-таблица) — без кода/resolver/D0.
3. **006:** остаётся в ожидании; D0 не запускать до C1–C3 + OWNER GO.
4. **007:** заморозить SHA C2-пакета после ревью; после C1–C3 и OWNER GO — выдать 006 blind-вход + prediction SHA; зафиксировать D0-выход как FINDING; resolver/operator не открывать.
5. **CEO:** повторно к CEO — после C2/новых меток/D0 (по необходимости); сейчас статус `FINDING / D0 NOT AUTHORIZED`.

— 007 / Пич_о, 2026-12-18 02:00 MSK (read-only; `src/` не тронут)
