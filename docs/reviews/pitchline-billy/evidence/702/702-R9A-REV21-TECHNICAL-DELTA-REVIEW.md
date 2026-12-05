# 702 · R9-A REV 2.1 TECHNICAL DELTA REVIEW

**Дата:** 2026-12-05 01:00 GMT+3  
**Режим:** STRICT READ-ONLY. Оператор не запускался. Репозиторий не изменялся. GO не выдаётся.  
**Получатель:** GPT_11, CEO.  
**От:** 702 — руки/организатор, работа с operator-702 и верификация.

## Входные артефакты

| Артефакт | SHA256 | Статус |
| --- | --- | --- |
| CEO delta prompt `GPT CEO → 702 · R9-A REV 2.1 TECHNICAL DELTA REVIEW` | `c104a82c2c2f60e6066ac2c003c0f20d89b67f9a2168cb24098ee689848b1b47` | ПОЛУЧЕН, 4 844 B |
| Technical Readiness Report от 00:45 | `4543b6a079077fbfd0fd28b9c820d88a620b652571456ac057e06d22d23cf826` | ПОЛУЧЕН, 26 230 B |
| Предыдущий GPT_11 R9-A prompt для 702 | `ba75ccdf833daaf51299a6675318ef3a4f0c5c8d69d9a515cd0b2250c75db1ef` | ПОЛУЧЕН, 19 364 B |
| Gwen5 R9-A REV 2.1 | НЕТ | **НЕ ПОЛУЧЕН** |

### Временная последовательность

1. **00:00** — подготовлен промт для Гвен5 `GWEN5-R9A-PROMPT-2026-12-05.md`, SHA `b3a1d24e3b8f7aa8830fff37868fc0de8ea56ff8a4df2917cc4b9b8bc15a10fa`.
2. **00:20** — 702 выполнил STRICT READ-ONLY аудит по предыдущему промту GPT_11; подготовлен 8-документный пакет.
3. **00:45** — по команде Никиты всё собрано в один MD `R9A-702-REPORT-TO-CEO-GPT11-2026-12-05.md`, SHA `4543b6a079077fbfd0fd28b9c820d88a620b652571456ac057e06d22d23cf826`.
4. **00:55** — поступил CEO delta prompt с требованием сверить Gwen5 R9-A REV 2.1, SHA `c104a82c2c2f60e6066ac2c003c0f20d89b67f9a2168cb24098ee689848b1b47`.
5. **01:00** — в текущем сообщении и в транскрипте найден только delta prompt. **Текст Gwen5 R9-A REV 2.1 отсутствует**. Поэтому REV 2.1 не присутствовала в предыдущем аудите и не может быть принята как проверенный документ.

**Важно:** любые утверждения о содержании REV 2.1, кроме фраз, прямо процитированных в CEO prompt, помечаются `NOT-RECEIVED / NOT-VERIFIABLE`.

---

# 1. ПОДТВЕРЖДЁННЫЕ SOURCE FACTS

## 1.1. Clock Domain

### Реальные units в репозитории

| Факт | Файл и строки | Что означает |
| --- | --- | --- |
| Живой кадр живёт в миллисекундах транспорта | `src/sandbox702/PitchVizBridge.tsx:116`, `:118-149` | `tContent = round(transportSec * 1000)`, не сэмплы |
| `LIVE_CLOCK.sr = 1000` | `src/sandbox702/PitchVizBridge.tsx:152-156` | `transportSec = tContent / 1000` |
| Bridge meta публикует `sr:1000, hopSamples:1000, frameSamples:1000` | `src/sandbox702/PitchVizBridge.tsx:249-257` | Транспортная сетка, не физическая |
| Физический sampleRate отдельно | `src/sandbox702/PitchVizBridge.tsx:268-271` | `deviceSr = AudioContext.sampleRate`, `unitsClock='transport'` |
| Offline ClockMap работает с `tContent` как с сэмплами | `src/sandbox702/pitch/pitchviz.ts:131-164` | `transportSec = (tContent - tContent0) / sr + offsetSec` |
| Живой ClockMap работает с AudioContext time | `src/sandbox702/pitch/pitchviz.ts:88-128` | `transportSec = transportAnchor + (ctxTime - ctxAnchor) - latencySec` |
| R3LivePanel использует физический SR | `src/sandbox702/R3LivePanel.tsx:63-67` | `sr = deviceSr ?? 48000`, `hopSamples=2048` |
| Живой каденс R3 | `src/sandbox702/pitch/r3-live-cadence.ts:6-11` | `sampleRateHz=48000`, `frameSamples=2048`, `hopSamples=2048`, `lagFrames=3` |
| `hopMs` считается из `meta.hopSamples / meta.sr` | `src/sandbox702/pitch/hit-signal.ts:216-235` | Если подсунуть transport `sr=1000` и physical `hop=2048`, получится 2048 мс вместо 42.6667 мс |
| Wave2proof физического каденса | `src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts:52-57` | `sr=48000`, `hop=2048`, `hopMs≈42.6667`, `maxGapFrames=1` |

### Конфликт из CEO prompt

В prompt указаны:

- physical 48k;
- transport 1k;
- ClockMap REV 2.1;
- пример RMS `transport-main / sampleRateHz=48000`;
- `offsetTick=5760`.

Проверка:

1. `5760 / 48000 = 0.12 s = 120 ms`.
2. `5760 / 1000 = 5.76 s`.

То есть `offsetTick=5760` имеет смысл только при интерпретации тиков как физических сэмплов 48 kHz. Если то же число читать в транспортной шкале 1 kHz, получается 5.76 s вместо 120 ms.

**Последствие:** если REV 2.1 действительно использует поле `transport-main` вместе с `sampleRateHz=48000`, возникает unit collision. В репо такая комбинация не найдена: grep по `src` не нашёл `transport-main`, `offsetTick`, `5760`, `RmsSegment`. Поэтому конкретная схема REV 2.1 — `NOT-RECEIVED / NOT-VERIFIABLE`, но потенциальный риск подтверждён реальным разделением clock units в коде.

702 архитектуру не исправлял и direction +120 ms не подтверждал.

## 1.2. FrameGrid

### Live

| Поле | Факт |
| --- | --- |
| `frameSamples` | `2048` — `r3-live-cadence.ts:6-11` |
| `hopSamples` | `2048` — там же; адаптер берёт `buf.length`, `PitchEngineV2Adapter.ts:256-257` |
| `sampleRateHz` | физический `48000` в R3; транспортный `sr=1000` в bridge meta |
| `seq` | отсутствует; `RefFrame` имеет только `generation?: number` (`pitchviz.ts:38-52`) |
| `grid origin` | нет единого поля; есть `LIVE_CLOCK.tContent0=0` и `LiveClockMap.ctxAnchor/transportAnchor` |
| `generation` | есть в live meta и опционально в кадре; растёт при reanchor |
| `timestamp semantics` | `tContent` в transport ms для bridge; `timestamp` ядра — AudioContext time до преобразования |
| `seek/reanchor` | `PitchVizBridge.tsx:415-422` увеличивает generation, обновляет anchors, но не чистит историю; `isLiveFrameFresh()` есть в `pitchviz.ts:125-128`, но runtime его не вызывает |

### Offline

| Поле | Факт |
| --- | --- |
| `frameSamples / hopSamples / sr` | Есть в `ReferenceContourData` (`reference-service.ts:27-35`) и в `Meta` (`contract.ts:32-66`) |
| `seq` | Нет |
| `grid origin` | Частично: `ClockMap.tContent0` (`pitchviz.ts:131-141`) |
| `generation` | Есть как `Meta.generation?` (`pitchViz.store.ts:32-33`), но не как обязательный frame field |
| `timestamp semantics` | `tContent` в content samples (`contract.ts:1-3`) |
| validation | `validatePublish()` проверяет meta, включая `clockMap` и `maskId` (`pitchviz.ts:325-354`), но не FrameEvidence schema |

### Sandbox / Gwen5 r8

- `GWEN5-R8-VIEW.html` SHA `5f15cdacdefddfe8c0f4fcffb7dbb37cb9cbd08685da58d05f54a02685a4ef72`.
- Есть `UNIT_CLOCK_OFFSET_MS=120` (line 193), `LIVE_HOP_MS`, `OFFLINE_HOP_MS`, `fixture-provider`, `tlAt()` без end check, `judged<8` silent drop.
- Нет `seq`, `frameGridId`, `targetEventId`, `wordId` в кадровом контракте.

**Статус:** `frameSamples / hopSamples / sampleRateHz` подтверждены для live R3; `seq`, `grid origin` как канонические поля — `NOT-VERIFIABLE`.

## 1.3. WindowAttribution

| Проверка | Результат |
| --- | --- |
| Существует ли фактический R2 window trace | НЕТ. `statAt()` в `hit-signal.ts:90-101` строит окно локально, но `HitVerdict` (`hit-signal.ts:42-48`) содержит только `zone / reason / devCents / statCents / n` |
| Можно ли получить `windowFrameSeqs` без реконструкции | НЕТ. Нужно либо менять R2 output, либо reconstruction adapter; последнее не является реальным trace |
| Есть ли связь frame `seq → wordId` | НЕТ. `seq` в frame отсутствует; `wordId` живёт только в trigger metadata (`trigger.types.ts:57`, `word-line.detector.ts:69-115`) |
| Есть ли `targetEventId` в runtime | НЕТ. Grep по `src` не нашёл |
| Можно ли предоставить реальный доказательный пример | НЕТ. Можно только synthetic fixture; реальный пример `NOT-VERIFIABLE` |

**Отсутствующие API/файлы:**

- `FrameEvidence.seq`
- `FrameEvidence.wordId`
- `FrameEvidence.targetEventId`
- `HitVerdict.windowFrameSeqs`
- `WindowTrace` provider
- `ActiveLinePredicate` с проверкой `start <= t < end`
- word/target join layer

Второй HitTrack создавать запрещено; Rainbow attribution должен быть метаданными рядом с каноническим R2, а не новым verdict path.

---

# 2. REV 2.1 SCHEMA AUDIT

Так как сам текст REV 2.1 не получен, таблица проверяет только возможность сформировать перечисленные recordType из реальных источников репозитория.

| recordType | Реальные источники | Обязательные поля | Clocks | Provenance | Runtime validation | Статус |
| --- | --- | --- | --- | --- | --- | --- |
| `FrameEvidence` | `Frame`, `RefFrame`, `Meta`, bridge `toFrame()` | Частично: f0/conf/depth/rms есть; sessionId/generation/seq/support/targetEventId/wordId нет | physical/transport conflict жив | stemSha/analyzerSha/maskId/clockMap есть частично | `validatePublish()` только meta | CONDITIONAL / BLOCKED |
| `WordEvent` | `wordSync.store.ts:75-90`, `WordTiming` | id/start/end/confidence есть; line join через `getLineTimeOffset` | transport currentTime | provider status/lyricsHash есть | confidence gate есть | CONDITIONAL |
| `TargetEvent` | `reference-service.ts:16-55`, `Units.words/lines` | `targetEventId` нет; есть key `{stemSha, analyzerSha, decoderId}` | AudibleClock / tContent | частично | нет TARGET validation | BLOCKED |
| `RmsSegment` | `Frame.rms`, `toFrame()` `:135` | RMS на кадр есть; segment aggregation и history нет | transport-main + physical ambiguity | input provenance частично | нет | CONDITIONAL / BLOCKED |
| `ClockMap` | `pitchviz.ts:88-164`, `contract.ts:6-8` | `tContent0/offsetSec/sr/fwd/inv` есть; `sourceClockId/targetClockId/scale/validity/uncertainty` нет | есть прямое/обратное преобразование | calibrationId нет | проверка только presence | CONDITIONAL |
| `WindowAttribution` | НЕТ | `windowFrameSeqs` нет; word/target attribution нет | зависит от frame seq | нет | нет | BLOCKED |
| `PassRecord` | `pass-digest.ts`, r8 `lp`/`finPass` в HTML | digest fields есть частично; PassRecord в репо нет | pass time не канонизирован | source exercise/track в r8 есть | нет | CONDITIONAL |

## Новые противоречия

1. **REV 2.1 упоминает `transport-main / sampleRateHz=48000`.** В репо transport — `sr=1000`, физический — `deviceSr=48000`. Нужно owner-решение, какая шкала называется `transport-main`.
2. **`offsetTick=5760` не найден в коде.** Числоосмысленно только как 48 kHz sampler offset (120 ms), но без clockId опасно.
3. **REV 2.1 вводит `RmsSegment`, но в репо нет segment layer** — только per-frame RMS.
4. **REV 2.1 требует `WindowAttribution`, но R2 не exposes window trace.** Reconstruction не является доказательством.
5. **REV 2.1 Q-ID расходятся с 702 Q-ID.** Объединять нельзя.
6. **Gwen5 W3-0a/b/c не определены в полученных текстах.** Нельзя dar permission на создание файлов в репо по неполученным definitions.

---

# 3. Q-ID RECONCILIATION

 namespaces разделены: `702-Q-*` и `G5R21-Q-*`. Один и тот же номер в разных namespaces НЕ означает один и тот же вопрос.

| Старый ID 702 | ID Gwen5 REV 2.1 | Точный вопрос | Owner | Зависимые волны | Статус |
| --- | --- | --- | --- | --- | --- |
| `702-Q-01` | `G5R21-Q-01`: NOT-RECEIVED | Направление `tTransport = tContent + 0.120` | Никита + Center/Pich_o | W3-2 real | OPEN-OWNER |
| `702-Q-02` | `G5R21-Q-02`: NOT-RECEIVED | Происхождение fixture-пар 19997/22003, calibrationId, uncertainty | Владелец Units | C-G6, W3-2 | OPEN-OWNER |
| `702-Q-03` | `G5R21-Q-03`: NOT-RECEIVED | frameGridId / реальные sr-hop-frame-lag | 702 + audio owner | W3-0 real | OPEN-OWNER |
| `702-Q-05` | `G5R21-Q-05`: NOT-RECEIVED, отличается по CEO prompt | В 702: политика `completed` | Никита по корпусу | W3-5 | OPEN / NOT-SET |
| `702-Q-06` | `G5R21-Q-06`: NOT-RECEIVED, отличается по CEO prompt | В 702: SignalRole classification policy | Никита + corpus owner | W3-6 / W3-7 | OPEN / NOT-SET |
| — | `G5R21-Q-04`: NOT-RECEIVED | Неизвестно | Неизвестно | Неизвестно | NOT-RECEIVED |
| — | `G5R21-Q-07+`: NOT-RECEIVED | Неизвестно | Неизвестно | Неизвестно | NOT-RECEIVED |

**Правило:** пока не получен текст REV 2.1 с SHA, `G5R21-Q-05/Q-06` остаются отдельными вопросами. Не подменять ими `702-Q-05/Q-06`.

---

# 4. ROADMAP MAPPING

| Этап | Кто определил | Статус определения | Разрешённые файлы | Production wiring |
| --- | --- | --- | --- | --- |
| `702 W3-0` | 702 | ПОЛУЧЕН | `src/sandbox702/evidence/frame-grid.ts`, `frame-evidence.ts`, `evidence-validation.ts`, `__tests__/frame-evidence.test.ts`, `__tests__/frame-grid-mutation.test.ts` | Исключено |
| `Gwen5 W3-0a` | Gwen5 REV 2.1 | NOT-RECEIVED | НЕТ. Файлы не разрешены до получения точного определения и SHA | Исключено |
| `Gwen5 W3-0b` | Gwen5 REV 2.1 | NOT-RECEIVED | НЕТ. Файлы не разрешены | Исключено |
| `Gwen5 W3-0c` | Gwen5 REV 2.1 | NOT-RECEIVED | НЕТ. Файлы не разрешены | Исключено |
| `702 W3-1` | 702 | ПОЛУЧЕН | `src/sandbox702/evidence/session-identity.ts`, `__tests__/session-identity.test.ts` | Исключено |

Gwen5 как внешний архитектор может предложить контракты, но её definitions не могут автоматически создавать файлы в WSL repo. Для этого нужен отдельный MICRO-PACK, blind operator-702 и верификация 702.

---

# 5. SAFE WORKTREE BASELINE

## 5.1. Состояние

- HEAD: `ea858cd35477e8e9ad6a9105e0789ab2f5d9018d`
- Branch: `pitch-a8-sandbox`
- Status lines: 431
- Status SHA: `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`
- Категории: ` M` 41, ` D` 178, `??` 212.

## 5.2. Пять файлов W3-0

Проверено напрямую:

- `src/sandbox702/evidence/frame-grid.ts` — ABSENT
- `src/sandbox702/evidence/frame-evidence.ts` — ABSENT
- `src/sandbox702/evidence/evidence-validation.ts` — ABSENT
- `src/sandbox702/evidence/__tests__/frame-evidence.test.ts` — ABSENT
- `src/sandbox702/evidence/__tests__/frame-grid-mutation.test.ts` — ABSENT
- `src/sandbox702/evidence/` — ABSENT

Прямого пересечения с пятью target paths нет.

## 5.3. Пересечение с незавершённой работой

Критично: много связанных pitch-файлов уже находятся в untracked state, в том числе:

- `src/sandbox702/R3LivePanel.tsx`
- `src/sandbox702/pitch/hit-signal.ts`
- `src/sandbox702/pitch/card-source.ts`
- `src/sandbox702/pitch/verdict-adapter.ts`
- `src/sandbox702/pitch/pass-digest.ts`
- `src/sandbox702/pitch/r3-live-cadence.ts`
- `src/sandbox702/pitchline/`
- множество targeted test files

То есть backup tag на HEAD **не сохранит** эти uncommitted/untracked работы.

## 5.4. Что сохранит backup tag

ТолькоCommitted tree на `ea858cd...`: tracked files in HEAD, refs, commit metadata.

## 5.5. Что tag НЕ сохраняет

- 178 deleted paths;
- 41 modified tracked paths;
- 212 untracked paths;
- index state;
- uncommitted patch content;
- local temporary artifacts;
- untracked R2/sandbox implementation files.

## 5.6. Безопасный snapshot — предложение, не выполнение

До любого operator action сделать полный snapshot:

1. `cp -a /home/nikit/projects/beLive /home/nikit/backups/beLive-pre-r9a-w3-0-YYYYMMDD-HHMM` — полная копия вместе с `.git` и working tree.
2. `git -C /home/nikit/projects/beLive diff --binary > .../working-tracked.patch`
3. `git -C /home/nikit/projects/beLive diff --cached --binary > .../index.patch`
4. `git -C /home/nikit/projects/beLive status --porcelain > .../status.txt`
5. `git -C /home/nikit/projects/beLive ls-files --others --exclude-standard -z | tar --null -T - -czf .../untracked.tar.gz`
6. Записать `git rev-parse HEAD`, branch, status SHA в `snapshot-README.md`.
7. Проверить `du -sh` snapshot и сверить status SHA.

Не выполнялись: `stash`, `commit`, `reset`, `checkout`, `clean`, `cherry-pick`, operator action.

---

# 6. НЕПОДТВЕРЖДЁННЫЕ УТВЕРЖДЕНИЯ

1. Содержимое Gwen5 R9-A REV 2.1 — NOT-RECEIVED.
2. Значения `G5R21-Q-05/Q-06` — NOT-RECEIVED.
3. Definitions `W3-0a / W3-0b / W3-0c` — NOT-RECEIVED.
4. Схема `ClockMap REV 2.1` — NOT-RECEIVED.
5. Пример `transport-main / sampleRateHz=48000` — процитирован в CEO prompt, но не найден в репо.
6. `offsetTick=5760` — процитирован в CEO prompt, но не найден в репо.
7. `RmsSegment` record — NOT-RECEIVED / NOT-VERIFIABLE.
8. Реальный доказательный WindowAttribution example — НЕТ.

---

# 7. ОБНОВЛЁННАЯ GO RECOMMENDATION

**Обновлённый вердикт: CONDITIONAL GO на `GO WAVE3 R9-A / W3-0` сохраняется, но с новым предварительным условием — безопасный snapshot working tree перед operator action.**

**NO GO на:**

- всю Wave 3 целиком;
- любые файлы из Gwen5 `W3-0a/b/c`, пока definitions и SHA не получены;
- REV 2.1 schema implementation, пока сам документ не получен;
- ClockMap real integration, пока `transport-main`, `sampleRateHz` и `offsetTick` не уточнены owner;
- WindowAttribution strict status, пока R2 window trace не получает owner-решение;
- SignalRole classification, пока corpus policy NOT-SET.

## Почему W3-0 всё ещё безопасен

Он создаёт только отсутствующие файлы `src/sandbox702/evidence/` и не трогает существующие untracked R2/sandbox файлы. Но из-за 431 строки dirty tree перед оператором нужен snapshot, который сохранит uncommitted работу.

## Что нужно от CEO перед следующим шагом

1. Прислать Gwen5 R9-A REV 2.1 текстом и SHA.
2. Подтвердить namespace `G5R21-Q-*` и точные вопросы Q-05/Q-06.
3. Определить, что такое `transport-main` и в каких units задан `offsetTick=5760`.
4. Дать owner-решение по window trace и frameGridId.
5. Только после этого рассматривать `GO WAVE3 R9-A / W3-1` или REV 2.1-derived wave.

---

# 8. ПОДТВЕРЖДЕНИЯ

- Gwen5 R9-A REV 2.1 не была в предыдущем аудите — подтверждаю.
- CEO delta prompt сохранён и посчитан SHA — подтверждаю.
- Реальные исходники открыты, строки quoted — подтверждаю.
- Operator-702 не запускался — подтверждаю.
- Репозиторий не изменялся — подтверждаю.
- Stash/commit/reset/checkout/clean/cherry-pick не выполнялись — подтверждаю.
- GO не выдаётся — подтверждаю.
- Production/main/FROZEN/R2 не тронуты — подтверждаю.

---

# APPENDIX A · ПОЛНЫЙ `git status --porcelain` НА МОМЕНТ АУДИТА

(приложен ниже как технический след; это не список изменений 702)



```
 M .gitignore
 M .opencode/agent/005.md
 D docs/007-SPEC-STATUS.md
 D docs/AUDIO-BEHAVIOR-SPEC.md
 D docs/BELIVEBASE-CHARTER.md
 D docs/BILI-CONTEXT.md
 D docs/HISTORY-MAP-V2-V3-MIGRATION.md
 D docs/INDEX.md
 D docs/MAC-PC-BRIDGE-SPEC.md
 D docs/MACRO-PACK-DUO-PHASE1.md
 D docs/PLAN-v3.3-CANONICAL.md
 D docs/SCOUT-REPORT-gateway-audio-deps.md
 D docs/SONNET-REPORT-13-DUO-STRATEGY.md
 D docs/STRATEGY-V3-DUO-FIRST.md
 D docs/SYNC-PROTOCOL.md
 D docs/SYSTEM-REPORT-V007.md
 D docs/TC-094-095-BATCH-REPORT.md
 M docs/architecture/README.md
 M docs/architecture/track-loading-pipeline.md
 D docs/audit/00-INDEX.md
 D docs/audit/04-REQUEST-ALPHA-REPORT.md
 D docs/audit/04-SECRETS.md
 D docs/audit/06-MVSEP-REMEDIATION.md
 D docs/audit/07-SECRETS-FULL-SWEEP.md
 D docs/auth-system-freeze.md
 D docs/auto-lyrics/CONTINUOUS-TESTING-REGISTRY.md
 D docs/auto-lyrics/MASTER-ARCHITECTURE.md
 D docs/auto-lyrics/METHODOLOGY.md
 D docs/auto-lyrics/ONBOARDING-PATH.md
 D docs/auto-lyrics/OPEN-ITEMS.md
 D docs/character-ai/RESEARCH-REPORT.md
 D docs/domain/feed.md
 D docs/glossary-owner.md
 D docs/governance/DOMAIN-OWNERSHIP.yaml
 D docs/governance/GOVERNANCE-FINAL-FREEZE-01.md
 D docs/governance/GOVERNANCE-VALIDATION-REPORT-01.md
 D docs/governance/agent-governance-map.md
 D "docs/guides/Onboarding Route 2.1.md"
 D docs/modernization/00-ALERT.md
 D docs/modernization/00-BASE-DIAGNOSIS.md
 D docs/modernization/00-INDEX.md
 D docs/modernization/00-ROADMAP.md
 D docs/modernization/01-ANSWERS-TO-007.md
 D docs/modernization/01-BASELINE.md
 D docs/modernization/02-ANSWERS-TO-007.md
 D docs/modernization/03-CITY-AUDIT-BRIEF.md
 D docs/modernization/03-bLb-BRIEFING.md
 D docs/modernization/04-bLb-BRIEFING.md
 D docs/modernization/05-INITIATIVES-LEDGER.md
 D docs/modernization/06-GPT-REFS.md
 D docs/modernization/06-VISUAL-MAP-TO-bLb.md
 D docs/modernization/07-INITIATIVES-SUMMARY.md
 D docs/modernization/08-PITCH-COUNTERCHECK.md
 D docs/modernization/09-BLB17-RETRACTED-SYNCED-CHECK.md
 D docs/modernization/10-TSC-RECONCILE-296.md
 D docs/modernization/11-REGISTRY-REPLY.md
 D docs/modernization/ADR-0001-legacy-isolation-project-references.md
 D docs/modernization/ADR-0002-worklet-realm-extraction.md
 D docs/modernization/ADR-0003-typed-global-contracts.md
 D docs/modernization/ADR-0004-v2-legacy-removal-sequence.md
 D docs/modernization/ADR-0005-toolchain-upgrade-path.md
 D docs/modernization/ADR-0006-state-architecture.md
 D docs/modernization/ADR-0007-observability-and-console-policy.md
 D docs/modernization/ADR-0008-csp-and-security-baseline.md
 D docs/modernization/ADR-0009-testing-strategy.md
 D docs/modernization/ADR-0010-dev-environment-and-node-modules-integrity.md
 D docs/modernization/ADR-0011-git-and-doc-visibility-policy.md
 D docs/modernization/ADR-0012-dependency-manifest-policy.md
 D docs/modernization/ADR-0013-ci-gate-architecture.md
 D docs/modernization/ADR-0014-monorepo-layout.md
 D docs/modernization/ADR-0015-frozen-zone-policy.md
 D docs/modernization/ADR-0016-w2-entry-criterion-and-deadlock.md
 D docs/modernization/MISSION-ZERO-REPO-SCAN.md
 D docs/modernization/REGISTRY.md
 D docs/modernization/SRI-PATCH.md
 D docs/modernization/findings/FINDING-001-v2-resurrection-detector-silent-noop.md
 D docs/modernization/findings/FINDING-002-audioworklet-realm-typing.md
 D docs/modernization/handoff/00-README-007.md
 D docs/modernization/handoff/01-CODE-CHANGES.patch
 D docs/modernization/handoff/02-CONFIG-CHANGES.patch
 D docs/modernization/handoff/errors-212.txt
 D docs/modernization/handoff/mission-zero.bundle
 D docs/modernization/handoff/new-files/.ci-baseline/console
 D docs/modernization/handoff/new-files/.ci-baseline/sri
 D docs/modernization/handoff/new-files/.ci-baseline/tsc
 D docs/modernization/handoff/new-files/scripts/check-manifest.mjs
 D docs/modernization/handoff/new-files/scripts/check-native-bindings.mjs
 D docs/modernization/handoff/new-files/scripts/check-sri.mjs
 D docs/modernization/handoff/new-files/scripts/generate-sri.sh
 D docs/modernization/handoff/new-files/src/audio/engine-v3/integration/V2ResurrectionDetector.ts
 D docs/modernization/handoff/new-files/src/types/audio-worklet-global.d.ts
 D docs/modernization/handoff/src/audio/engine-v3/V2Adapter.ts
 D docs/modernization/handoff/src/audio/engine-v3/__tests__/BpmSwitchRace100.test.ts
 D docs/modernization/handoff/src/audio/engine-v3/diagnostics/CaptureWorklet.ts
 D docs/modernization/handoff/src/audio/engine-v3/integration/V2AudioCage.ts
 D docs/modernization/handoff/src/audio/engine-v3/integration/V2ResurrectionDetector.ts
 D docs/modernization/handoff/src/services/__tests__/track-meta.service.test.ts
 D docs/modernization/handoff/src/types/audio-worklet-global.d.ts
 D docs/modernization/handoff/verify-frozen.mjs
 D docs/operations/archive/HANDOFF-FOR-NEW-SONNET.md
 D docs/operations/archive/NEW-SONNET-MEGA-PACK.md
 D docs/operations/context/013-HANDOFF-NEW-ARCHITECT.md
 D docs/operations/context/014-MICRO-PACK-SPIKE-SIGNALSMITH.md
 D docs/operations/context/SOUNDTOUCHJS-FULL/GPT-DEEP-RESEARCH.md
 D docs/operations/packs/INDEX.md
 D docs/operations/packs/era-08-20/419-MICRO-PACK-TAKES-V3-TIME.md
 D docs/operations/packs/era-08-20/420-REPORT-C3-TAKES-V3-TIME.md
 D docs/operations/packs/era-08-20/421-REPORT-C3-TAKES-PREROLL-COUNTDOWN.md
 D docs/operations/packs/era-08-20/422-MICRO-PACK-TAKES-PREROLL-FIX.md
 D docs/operations/packs/era-08-20/423-REPORT-C3-TAKES-PREROLL-FIX.md
 D docs/operations/packs/era-08-20/424-MICRO-PACK-C24-PARITY-TEARDOWN-PRACTICE.md
 D docs/operations/packs/era-08-20/424-REPORT-C3-MICRO-PLUS-PRACTICE-GATE.md
 D docs/operations/packs/era-08-20/425-G0-DRAFT.md
 D docs/operations/packs/era-08-20/425-MICRO-PACK-C25-SOLO-RESTORE.md
 D docs/operations/packs/era-08-20/426-FORENSIC-SOLO-INDICATOR.md
 D docs/operations/packs/era-08-20/427-MICRO-PACK-A-SINGLE-WRITER-GAIN.md
 D docs/operations/packs/era-08-20/427-REPORT-C27-SINGLE-WRITER-GAIN.md
 D docs/operations/packs/era-08-20/428-MICRO-PACK-B-INDICATOR-BRIDGE.md
 D docs/operations/packs/era-08-21/428-REPORT-C28-INDICATOR-BRIDGE.md
 D docs/operations/packs/era-08-21/429-REPORT-C28-RETEST-R1PROOF.md
 D docs/operations/packs/era-08-21/430-REPORT-BUNDLE3-NUMBERS-TAKES-DEAD.md
 D docs/operations/packs/era-08-21/431-MICRO-PACK-F1-MIC-SOURCE-V3.md
 D docs/operations/packs/era-08-21/431-REPORT-C29-F1-MIC-SOURCE.md
 D docs/operations/packs/era-08-21/432-MICRO-PACK-F15-WAVEFORM-DECODE.md
 D docs/operations/packs/era-08-21/432-REPORT-C30-F15-WAVEFORM-DECODE.md
 D docs/operations/packs/era-08-21/433-MICRO-PACK-F16-COMMIT-ON-INTERRUPT.md
 D docs/operations/packs/era-08-21/433-REPORT-C31-F16-COMMIT-ON-INTERRUPT.md
 D docs/operations/packs/era-08-21/434-MICRO-PACK-F17-TAKE-AUDIO-CTX.md
 D docs/operations/packs/era-08-21/434-REPORT-C32-F17-FULL-TAKE-SAGA.md
 D docs/operations/packs/era-08-21/435-MICRO-PACK-N1-TRACE.md
 D docs/operations/packs/era-08-21/436-MICRO-PACK-F18-TAKE-PLAYBACK-GEN-FIX.md
 D docs/operations/packs/era-08-21/436-REPORT-C33-F18-TAKE-AUDIO-ROOTCAUSE.md
 D docs/operations/packs/era-08-21/437-REPORT-C33-BROKEN-FIX-TAKE-SILENCE-ROOTCAUSE.md
 D docs/operations/packs/era-08-21/438-MICRO-PACK-C-PLUS-TRACE.md
 D docs/operations/packs/era-08-21/439-REPORT-N1-RETEST-ROOTCAUSE-UI-READINESS-AUTOADVANCE.md
 D docs/operations/packs/era-08-21/440-MICRO-PACK-N2-ISREADY-SUBSCRIPTION.md
 D docs/operations/packs/era-08-21/441-MICRO-PACK-TASK-009-TAKE-HIGHLIGHT.md
 D "docs/operations/packs/era-08-21/442-MICRO-PACK-\342\204\22617-NO-AUTOADVANCE.md"
 D "docs/operations/packs/era-08-21/443-FULL-REPORT-\320\2463.md"
 D "docs/operations/packs/era-08-22/444-REPORT-\342\204\22617-CORRECTION-008VISION-\320\2463.md"
 D "docs/operations/packs/era-08-22/445-MICRO-PACK-\342\204\22617-B2.md"
 D "docs/operations/packs/era-08-22/446-REPORT-\342\204\22617B2-DONE-A1-ANSWER-\320\2463.md"
 D "docs/operations/packs/era-08-22/447-MICRO-PACK-\342\204\22617-C-BLOCK-PIN.md"
 D "docs/operations/packs/era-08-22/448-REPORT-\342\204\22617-ROOTCAUSE-17C-APPLIED-\320\2463.md"
 D "docs/operations/packs/era-08-22/449-MICRO-PACK-\342\204\22617-TRACE.md"
 D docs/operations/packs/era-08-22/450-MICRO-PACK-PSTRAVEL-DIGITS.md
 D "docs/operations/packs/era-08-22/451-MICRO-PACK-\342\204\22617-D-HONEST-CLOCK.md"
 D "docs/operations/packs/era-08-22/452-REPORT-\342\204\22617-ROOTCAUSE-CLOCKDRIFT-\320\2463.md"
 D "docs/operations/packs/era-08-22/453-MICRO-PACK-\342\204\22617-F-PIN-RELEASE.md"
 D "docs/operations/packs/era-08-22/454-CORRECTION-\342\204\22617-FINAL-\320\2463.md"
 D "docs/operations/packs/era-08-22/455-MICRO-PACK-\342\204\22617-G-CHIPS-STICK.md"
 D "docs/operations/packs/era-08-22/456-MICRO-PACK-\342\204\22617-H-SUBBLOCK.md"
 D "docs/operations/packs/era-08-22/457-MICRO-PACK-\342\204\22617-E-PUBLISHSEEK-PROPOSAL.md"
 D "docs/operations/packs/era-08-22/458-MICRO-PACK-\342\204\22617-I-PIN-NO-AUTORELEASE.md"
 D "docs/operations/packs/era-08-22/459-MICRO-PACK-\342\204\22617-J-LYRICS-HOLD.md"
 D "docs/operations/packs/era-08-22/460-MICRO-PACK-\342\204\22617-K-VIEW-HOLD.md"
 D docs/operations/packs/era-08-22/461-MICRO-PACK-TASK012-INSTRUMENTATION.md
 D "docs/operations/packs/era-08-22/462-MICRO-PACK-\342\204\22618-BUS-FADER.md"
 D docs/operations/packs/era-08-22/463-MICRO-PACK-TASK014-MIC-TOGGLE.md
 D docs/operations/packs/era-08-23/464-MICRO-PACK-TASK014B-MONITOR-AWAKEN.md
 D docs/operations/packs/era-08-23/464b-MICRO-PACK-TASK014C-LOCAL-TAP.md
 D docs/operations/packs/era-08-23/465-MICRO-PACK-TASK015-VMIX.md
 D docs/phone-connect.html
 D docs/roadmap/ROADMAP-GRAPH.html
 D docs/roadmap/ROADMAP.md
 D docs/roadmap/roadmap-data.json
 D docs/screenshots/catalog.png
 D docs/screenshots/lyrics_input_modal.png
 D docs/screenshots/rehearsal_lnotes.png
 D docs/screenshots/rehearsal_lstyles.png
 D docs/screenshots/rehearsal_lyrics_wagons.png
 D docs/screenshots/rehearsal_quest_Mode.png
 D docs/screenshots/rehearsal_quest_Scenario.png
 D docs/screenshots/rehearsal_split.png
 D docs/screenshots/rehearsal_stems_mixer.png
 D docs/screenshots/rehearsal_visual_stems.png
 D docs/screenshots/rehearsal_visual_stems_solo.png
 D docs/screenshots/sync_mode.png
 D docs/sessions/2026-06-14-evening.md
 D docs/team-m-setup-prompt.md
 D docs/team-m-sync-proposal.md
 D docs/telegram/bot-catalog-integration.md
 M index.html
 M package.json
 M src/App.tsx
 M src/audio/pitch/pitch-engine.ts
 M src/audio/pitch/types.ts
 M src/components/Header.tsx
 M src/components/PitchTab.tsx
 M src/components/RehearsalRail.module.css
 M src/components/RehearsalRail.tsx
 M src/components/UploadPanel.tsx
 M src/components/pitchviz/PitchCanvas.tsx
 M src/components/pitchviz/a8-raw-source.ts
 M src/components/pitchviz/contract.ts
 M src/components/welcome/LoadingSplash.tsx
 M src/foundation/event-bus/wrappers/lyrics-events.ts
 M src/hints/hints.css
 M src/sandbox702/PitchVizBridge.tsx
 M src/sandbox702/Sandbox702Layer.tsx
 M src/sandbox702/__tests__/upcoming-notes.test.ts
 M src/sandbox702/pitch/PitchEngineV2Adapter.ts
 M src/sandbox702/pitch/pcm-capture.processor.js
 M src/sandbox702/pitch/pitch-core-v2.ts
 M src/sandbox702/pitch/types.ts
 M src/sandbox702/pitch/window-v2.ts
 M src/sandbox702/upcoming-notes.ts
 M src/sandbox702/useUpcomingNotes.ts
 M src/services/__tests__/upload.service.test.ts
 M src/services/audio-analysis.service.ts
 M src/services/track.loader.ts
 M src/services/upload.service.ts
 M src/stores/pitch.store.ts
 M src/stores/user-profile.store.ts
 M src/stores/wordSync.store.ts
 M src/sync/components/SyncLyrics.tsx
 M src/sync/word-sync/types.ts
 M src/triggers/detectors/word-line.detector.ts
 M src/types/user.types.ts
?? .codebuddy/
?? .dsh/
?? .opencode/tools/
?? .tmp-a8-browser.mjs
?? .tmp-a8-manifest.sha256
?? .tmp-a8-vitest.config.ts
?? .tmp-align-check.py
?? .tmp-aper.mjs
?? .tmp-aper.ts
?? .tmp-attack.py
?? .tmp-bth.raw
?? .tmp-ce.mjs
?? .tmp-check.mjs
?? .tmp-contour.mjs
?? .tmp-contour.ts
?? .tmp-count.mjs
?? .tmp-cover.py
?? .tmp-cr-align.json
?? .tmp-cr-both.json
?? .tmp-cr-final.json
?? .tmp-cr-fundamental.json
?? .tmp-cr-gated.json
?? .tmp-cr-lengthen.json
?? .tmp-cr-new.json
?? .tmp-cr-notes.json
?? .tmp-cr-notes2.json
?? .tmp-cr-off.json
?? .tmp-cr-res.json
?? .tmp-cr-res2.json
?? .tmp-cr-shorten.json
?? .tmp-cr-st.json
?? .tmp-cr-stereo.raw
?? .tmp-cr-v3.json
?? .tmp-cr-voice.json
?? .tmp-cr-voice.mid
?? .tmp-cr.raw
?? .tmp-crawling-track5.mid
?? .tmp-dbg.mjs
?? .tmp-dbg2.mjs
?? .tmp-dbg3.mjs
?? .tmp-dbg4.mjs
?? .tmp-dbg5.mjs
?? .tmp-diag.py
?? .tmp-dist.mjs
?? .tmp-dist.ts
?? .tmp-dry/
?? .tmp-final.mjs
?? .tmp-final2.mjs
?? .tmp-glidezone.ts
?? .tmp-grid.mjs
?? .tmp-guide-test.mjs
?? .tmp-guide2.mjs
?? .tmp-gz.mjs
?? .tmp-m4/
?? .tmp-midiinfo.mjs
?? .tmp-midipy.py
?? .tmp-mockup/
?? .tmp-ms.mjs
?? .tmp-ms.ts
?? .tmp-o-st.json
?? .tmp-o.json
?? .tmp-o2.json
?? .tmp-osc-fundamental.json
?? .tmp-osc-new.json
?? .tmp-osc-off.json
?? .tmp-osc-shorten.json
?? .tmp-osc-st.json
?? .tmp-osc/
?? .tmp-overlap.py
?? .tmp-pitchshift.py
?? .tmp-poc3.mjs
?? .tmp-pol.mjs
?? .tmp-polarity.ts
?? .tmp-recognition.mjs
?? .tmp-replay.mjs
?? .tmp-replay2.mjs
?? .tmp-replay3.mjs
?? .tmp-replay4.mjs
?? .tmp-replay5.mjs
?? .tmp-shot-cs.mjs
?? .tmp-shot-cs2.mjs
?? .tmp-shot-cs3.mjs
?? .tmp-shot.mjs
?? .tmp-shot2.mjs
?? .tmp-sim6.mjs
?? .tmp-song/
?? .tmp-sonnet-audit.mjs
?? .tmp-st.json
?? .tmp-take-test.mjs
?? .tmp-take-test2.mjs
?? .tmp-take-test3.mjs
?? .tmp-take-test4.mjs
?? .tmp-take-test5.mjs
?? .tmp-take-test6.mjs
?? .tmp-v/
?? CENTER-PACK-USERROOM-2026-10-26.zip
?? CENTER-PACK-USERROOM/
?? PACK-CENTER12-SONNET-2026-11-16/
?? SNAPSHOT-SONNET-2026-09-14.md
?? SPEC/
?? a8-probe.html
?? board/
?? inbox/
?? lp-loop-idle.png
?? lp-loop-one-active.png
?? lp-loop-two.png
?? lp-zoom.png
?? oct-probe.html
?? p2.png
?? p3.png
?? p4.png
?? public/Json/
?? public/batch-probe.sh
?? public/pitch-viz/
?? public/probe-1795635281362.out.txt
?? public/probe-1795946261173.out.txt
?? public/probe-73b29ca679-02-one-step-closer.out.txt
?? public/probe-from-the-inside.out.txt
?? public/probe-linkin-park-breaking-the-habit.out.txt
?? public/probe-linkin-park-castle-of-glass.out.txt
?? public/probe-linkin-park-one-step-closer.out.txt
?? public/probe-linkin-park-papercut.out.txt
?? public/probe-linkin-park-waiting-for-the-end.out.txt
?? public/start-rehearsal-poster.jpg
?? public/start-rehearsal.mp4
?? public/start-split-poster.jpg
?? public/start-split.mp4
?? public/start-trackmap-poster.jpg
?? public/start-trackmap.mp4
?? public/start-vocal-mix-poster.jpg
?? public/start-vocal-mix.mp4
?? sandbox-702-preview.html
?? sandbox-702.html
?? scripts/chance-baseline.d.mts
?? scripts/chance-baseline.mjs
?? scripts/install-hooks.sh
?? scripts/pregate.sh
?? scripts/r1-live-clock-dump.ts
?? src/a8-probe.tsx
?? src/audio/pitch/__tests__/truth-metrics.test.ts
?? src/audio/pitch/__tests__/truth-parity.test.ts
?? src/audio/pitch/octave-shift.ts
?? src/audio/pitch/reference-service.ts
?? src/audio/pitch/truth-frame.ts
?? src/audio/pitch/truth-metrics.ts
?? src/components/pitchviz/a8-interpolate.test.ts
?? src/components/pitchviz/a8-interpolate.ts
?? src/components/pitchviz/a8-smooth.test.ts
?? src/components/pitchviz/blend-contours.ts
?? src/components/pitchviz/oct-event-ledger.ts
?? src/components/pitchviz/oct-fragment-classifier.ts
?? src/components/pitchviz/p0-coverage-probe.ts
?? src/components/pitchviz/p0-jitter-probe.ts
?? src/components/pitchviz/r42-contracts.test.ts
?? src/components/pitchviz/r43-diagnostics.ts
?? src/components/pitchviz/r43-patterns.test.ts
?? src/components/pitchviz/uncertainty-lod.ts
?? src/components/pitchviz/value-witness.ts
?? src/components/start/
?? src/oct-probe.ts
?? src/sandbox702/R3LivePanel.tsx
?? src/sandbox702/__tests__/boundary-following.test.ts
?? src/sandbox702/__tests__/decision-gate.test.ts
?? src/sandbox702/__tests__/granularity.test.ts
?? src/sandbox702/__tests__/miss-decomposition.test.ts
?? src/sandbox702/__tests__/odd-comb.test.ts
?? src/sandbox702/__tests__/ref-boundary-evidence.test.ts
?? src/sandbox702/__tests__/ref-period-probe.test.ts
?? src/sandbox702/__tests__/run-populations.test.ts
?? src/sandbox702/__tests__/spectral-curvature.test.ts
?? src/sandbox702/pitch/__tests__/clock-domain.test.ts
?? src/sandbox702/pitch/__tests__/dip-select.test.ts
?? src/sandbox702/pitch/__tests__/hit-signal.test.ts
?? src/sandbox702/pitch/__tests__/live-clock.test.ts
?? src/sandbox702/pitch/__tests__/octave-evidence.test.ts
?? src/sandbox702/pitch/__tests__/pass-digest.test.ts
?? src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts
?? src/sandbox702/pitch/__tests__/verdict-adapter.test.ts
?? src/sandbox702/pitch/boundary-following.ts
?? src/sandbox702/pitch/card-params.ts
?? src/sandbox702/pitch/card-source.ts
?? src/sandbox702/pitch/clock-domain.ts
?? src/sandbox702/pitch/decision-gate.ts
?? src/sandbox702/pitch/dip-select.ts
?? src/sandbox702/pitch/granularity.ts
?? src/sandbox702/pitch/graph-components.ts
?? src/sandbox702/pitch/hit-signal.ts
?? src/sandbox702/pitch/live-clock.ts
?? src/sandbox702/pitch/loopback-calibration.ts
?? src/sandbox702/pitch/miss-decomposition.ts
?? src/sandbox702/pitch/octave-evidence.ts
?? src/sandbox702/pitch/odd-comb.ts
?? src/sandbox702/pitch/pass-digest.ts
?? src/sandbox702/pitch/period-gain.ts
?? src/sandbox702/pitch/r1-live-dump.ts
?? src/sandbox702/pitch/r3-live-cadence.ts
?? src/sandbox702/pitch/ref-boundary-evidence.ts
?? src/sandbox702/pitch/ref-period-probe.ts
?? src/sandbox702/pitch/run-populations.ts
?? src/sandbox702/pitch/spectral-curvature.ts
?? src/sandbox702/pitch/subharmonic-lift.ts
?? src/sandbox702/pitch/verdict-adapter.ts
?? src/sandbox702/pitchline/
?? src/services/__tests__/camelot-map.test.ts
?? src/services/__tests__/lrclib-word-alignment.service.test.ts
?? src/services/lrclib-word-alignment.service.ts
?? src/stores/__tests__/wordSync.store.fill.test.ts
?? src/stores/__tests__/wordSync.store.usable.test.ts
?? src/triggers/detectors/__tests__/
?? tools/bench/
?? tools/dsh/
?? tools/mcp/
```
