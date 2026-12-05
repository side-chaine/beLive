# 702 · R9-A REV 2.2 INDEPENDENT TECHNICAL DELTA REVIEW

**Дата:** 2026-12-05 10:32 GMT+3  
**Режим:** STRICT READ-ONLY. Operator не запускался. Репозиторий не изменялся. GO не выдаётся.  
**Получатель:** GPT_11, CEO.  
**От:** 702 — технический координатор / руки, работа с operator-702 и верификация.

## Входные артефакты

| Артефакт | SHA256 | Статус |
| --- | --- | --- |
| CEO REV 2.2 audit message | `40aefddfb1e3e034802176d4a347f0711bec3d157f8068a37db7203e970f198c` | ПОЛУЧЕН, 32 515 B |
| 702 REV 2.1 delta review от 01:00 | `f29b80f778bed8ee98473f8e4811a8829e64a3c51a302ec75c6f77d649ab0f2e` | ПОЛУЧЕН, 40 495 B |
| Gwen5 R9-A REV 2.2 полный текст | НЕТ | **НЕ ПОЛУЧЕН** |

### Важное разграничение

Отчёт от 01:00 проверял **REV 2.1** и не является технической приёмкой REV 2.2. Настоящий отчёт проверяет только те утверждения REV 2.2, которые процитированы в CEO сообщении: `rateRatio=1/48`, `offsetTargetTick=+120`, `roundingRule=floor`, пары `seq=943/1037`, поля `input/analysisAvailable/clockValid`, набор из 12 recordType и Q-16…Q-21.

Полный текст REV 2.2, её SHA и полные TypeScript interface’ы не получены. Поэтому все непроцитированные части REV 2.2 помечены `NOT-RECEIVED / NOT-VERIFIABLE`.

---

# 1. НОВЫЕ ФАКТЫ И ИСТОЧНИКИ

## 1.1. Проверенные пути

| Путь из CEO prompt | Факт |
| --- | --- |
| `src/sandbox702/PitchVizBridge.tsx` | EXISTS |
| `src/sandbox702/pitch/pitchviz.ts` | EXISTS |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | EXISTS |
| `src/sandbox702/R3LivePanel.tsx` | EXISTS |
| `src/sandbox702/pitch/r3-live-cadence.ts` | EXISTS |
| `src/audio/pitch/reference-service.ts` | EXISTS |
| `src/sandbox702/pitch/contract.ts` | **ABSENT** |
| `src/components/pitchviz/contract.ts` | EXISTS — реальный путь контракта |

SHA подтверждённых исходников:

- `hit-signal.ts` — `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918`
- `card-source.ts` — `aa5fa40beb7c92756d12fe5dc5fac5c2068e51489d2115206fedcd716c1b755c`
- `verdict-adapter.ts` — `8b48500f596970673781595f47c74e700d9def69f44415b580c5c191d43c65a5`
- `R3LivePanel.tsx` — `0319dd7b60cda691e00ceeb78fe6a48ff05953d44e6ef8fd72799a24069a2803`
- `pitchviz.ts` — `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982`
- `PitchVizBridge.tsx` — `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6`

---

# 2. CLOCK DOMAIN DIAGRAM И РЕАЛЬНАЯ СЕМАНТИКА

## 2.1. Три домена подтверждаются кодом

```
[1] AUDIO CAPTURE / CONTEXT
    tAudible / ctxTime / ctxAnchor / latencySec / ctx.sampleRate
    PitchEngineV2Adapter.ts:256-264, 273-295
    pitchviz.ts:79-87, 88-128
              |
              | buildLiveClockMap / ctxTimeToTransportSec
              v
[3] TRANSPORT TIMELINE
    transportSec / transportAnchor / sr=1000 / tContent ms
    PitchVizBridge.tsx:116-156, 249-271
    pause / seek / rate / generation reanchor: PitchVizBridge.tsx:415-422
              ^
              | buildClockMap / tContentToTransportSec
              |
[2] CONTENT / REFERENCE
    tContent / tContent0 / sr / hopSamples / offsetSec
    reference-service.ts:16-35
    contract.ts:1-8
    pitchviz.ts:130-164
```

**Вывод:** одинаковые 48 kHz не доказывают тождество AudioContext capture clock и content/reference clock. В коде это разные поля, разные anchor’ы и разные conversion path.

## 2.2. Реальные факты по доменам

| Домен | Units | Источник | Origin / anchor | Monotonic / seek | Conversion |
| --- | --- | --- | --- | --- | --- |
| Audio capture | `ctxTime` seconds, physical `ctx.sampleRate` | `PitchEngineV2Adapter.ts:256-264`, `:273-295`; `pitchviz.ts:79-87` | `ctxAnchor`, `latencySec`, `measured` | AudioContext монотонен; привязка к треку через anchor | `ctxTimeToTransportSec` |
| Content/reference | `tContent` samples или content seconds | `reference-service.ts:16-35`, `contract.ts:1-8`, `pitchviz.ts:130-164` | `tContent0`, `offsetSec`, `sr` | Контент монотонен внутри трека; seek меняет якорь | `tContentToTransportSec` / inverse |
| Transport | seconds или ms | `PitchVizBridge.tsx:116-156`, `:249-271` | `transportAnchor`, `LIVE_CLOCK.tContent0=0`, `sr=1000` | Может стоять, перематываться, менять rate; `generation` растёт | `transportSec = tContent / 1000` |

### Конкретные строки

- `PitchVizBridge.tsx:116` — «живой кадр живёт в миллисекундах транспорта (`clockMap.sr = 1000`)».
- `PitchVizBridge.tsx:129` — `tContent: Math.round(transportSec * 1000)`.
- `PitchVizBridge.tsx:152-156` — `LIVE_CLOCK = { tContent0: 0, offsetSec: 0, sr: 1000, ... }`.
- `PitchVizBridge.tsx:249-257` — bridge meta: `sr:1000`, `hopSamples:1000`, `frameSamples:1000`.
- `PitchVizBridge.tsx:268-271` — `deviceSr` физический, `unitsClock='transport'`.
- `PitchEngineV2Adapter.ts:256-257` — `sr=ctx.sampleRate`, `hop=buf.length`.
- `PitchEngineV2Adapter.ts:271-275` — mic path center from block stamp; fallback uses `performance.now`.
- `pitchviz.ts:111-118` — live conversion formula.
- `pitchviz.ts:151-164` — offline ClockMap direct/inverse.
- `reference-service.ts:16-35` — RefSample `tContentSec`, ReferenceContourData `sr/hopSamples`.
- `useLivePitchFeed.ts:28-29` — offline/tab path `SR=44100`, `HOP=4410`; `:264` uses `frameSamples: HOP*2`.

**Отдельный факт:** в prompt указан путь `src/sandbox702/pitch/contract.ts`, но его нет. Реальный контракт: `src/components/pitchviz/contract.ts`.

---

# 3. CLOCKMAP ARITHMETIC AUDIT

Проверяем только процитированную формулу REV 2.2:

- `sourceClockId = "audio-48k"`
- `targetClockId = "transport-1k"`
- `rateRatio = 1/48`
- `offsetTargetTick = +120`
- `roundingRule = floor`

| seq | source tick | raw = source / 48 | +120, floor | observed | diff | -120, floor | -120, round |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 943 | 965632 | 20117.333333 | **20237** | 19997 | +240 | 19997 | 19997 |
| 1037 | 1061888 | 22122.666667 | **22242** | 22003 | +239 | 22002 | 22003 |

## Вывод

1. Объявленная формула `+120, floor` **не воспроизводит** обе контрольные пары: расхождение +240 и +239 target ticks.
2. `−120, floor` совпадает только с первой парой; вторая расходится на −1.
3. `−120, round` совпадает с обеими парами, но в REV 2.2 объявлен `floor`, а не `round`.
4. Знак смещения и правило округления нельзя выбирать догадкой. Q-01/Q-02 остаются OPEN-OWNER.
5. Rate-only conversion сам по себе корректен как арифметика (`source/48`), но не подтверждает полный affine map.
6. P-20/P-21 не могут маркироваться какproof полного ClockMap, пока predicted value не совпадает с observed без подмены roundingRule.

Не исправляю архитектуру и не меняю знак за Gwen5. Показываю только независимый расчёт.

---

# 4. FRAMEGRID READINESS

| Параметр | R3LivePanel / live R3 | PitchVizBridge / live transport | Offline / tab path | Статус |
| --- | --- | --- | --- | --- |
| physical sample rate | 48000 — `r3-live-cadence.ts:6-11`, `R3LivePanel.tsx:63-67` | `deviceSr` from AudioContext — `PitchVizBridge.tsx:268-269` | `SR=44100` — `useLivePitchFeed.ts:28` | CONFIRMED, разные sources |
| frameSamples | 2048 — `r3-live-cadence.ts:8` | 1000 transport ticks — `PitchVizBridge.tsx:256` | `HOP*2=8820` — `useLivePitchFeed.ts:264` | CONFIRMED, разные grids |
| hopSamples | 2048 — `r3-live-cadence.ts:9` | 1000 transport ticks — `PitchVizBridge.tsx:256` | `HOP=4410` — `useLivePitchFeed.ts:29,264` | CONFIRMED, разные grids |
| sampleRateHz | physical 48000 | transport 1000; physical separate | 44100 | CONFIRMED |
| seq | НЕТ | НЕТ | НЕТ | NOT-VERIFIABLE |
| gridOriginTick | НЕТ как каноническое поле; есть `LIVE_CLOCK.tContent0=0` и anchors | есть `tContent0=0`, `ctxAnchor/transportAnchor` | есть `tContent0` in offline ClockMap | PARTIAL |
| generation | есть live meta, `RefFrame.generation?` (`pitchviz.ts:38-52`) | растёт в `PitchVizBridge.tsx:415-422` | `Meta.generation?` | PARTIAL |
| timestamp semantics | physical/content center, R3 panel builds Meta | transport ms | content samples / reference seconds | CONFIRMED different |
| seek/reanchor | — | generation++, anchors обновляются, история НЕ чистится | — | CONFIRMED |

## Новое противоречие REV 2.2

`centerTick = gridOriginTick + seq * hopSamples` корректно только в sample-based clock, где 1 sample = 1 tick. Для transport-1k прибавление `hopSamples=1024` как 1024 ticks даёт 1024 ms вместо 21.333 ms при 48 kHz. Это подтверждает CEO-блокер P0-4.

**Статус FrameGrid:** NOT READY для GO. Нельзя фиксировать `W3-0` контракт, пока `hopSamples → hopTicks` и `frameSupportTicks` не определены.

---

# 5. WINDOWTRACE READINESS

| Проверка | Факт |
| --- | --- |
| REV 2.2 `windowAttributionId` | В репо НЕТ; grep no matches |
| REV 2.2 `windowFrameSeqs` | В репо НЕТ; grep no matches |
| Фактический R2 window trace | НЕТ. `statAt()` (`hit-signal.ts:89-101`) строит окно локально |
| Output API без второго HitTrack | НЕТ. `HitVerdict` (`hit-signal.ts:42-48`) отдаёт только `zone/reason/dev/stat/n` |
| `hitAt()` | `hit-signal.ts:207-213` пересчитывает tail через `hitTrack()` |
| `frame.seq → wordId` | НЕТ. `seq` в Frame отсутствует; `wordId` есть только в trigger metadata (`trigger.types.ts:57`, `word-line.detector.ts:69-115`) |
| `targetEventId` runtime | НЕТ; grep no matches |
| Реальный допуск неполного окна | НЕТ. R2 фильтрует по `vals.length>0`; confirm приходит из `meta.draw.confirm` |

**Вывод:** geometry fixture REV 2.2 может быть полезен, но production admission remains NOT-VERIFIABLE. Реконструкцию окна делать запрещено без owner-решения; второй HitTrack не создавать.

---

# 6. SCHEMA READINESS · 12 RECORDTYPE

Так как полный текст REV 2.2 не получен, таблица проверяет realizability по процитированным CEO recordType и реальным источникам repo.

| recordType | Источники в repo | Что можно получить | Чего нет | Clock | Provenance | Validation | Статус |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WordEventRecord | `wordSync.store.ts:75-90`, `WordTiming` | id/start/end/confidence | lineId как record field, wordId в frame | transport currentTime | lyricsHash/status есть | confidence gate | CONDITIONAL |
| TargetEventRecord | `reference-service.ts:16-55`, `Units.words/lines` | key `{stemSha, analyzerSha, decoderId}`, spans | targetEventId, event identity | AudibleClock/content | частично | НЕТ | BLOCKED |
| RmsSegment | `Frame.rms`, `PitchVizBridge.tsx:135` | per-frame RMS | segment aggregation, time weighting, calibration | transport-main + physical ambiguity | частично | НЕТ | BLOCKED |
| ExerciseManifest | `src/exercises/generators/*` | generators types | отдельный R9 `ExerciseManifest` type | НЕТ | НЕТ | НЕТ | NOT-RECEIVED |
| FrameGridDescriptor | `Meta`, `R3_LIVE_CADENCE`, `LIVE_CLOCK` | sr/hop/frame/lag в нескольких sources | единый gridId/seq/origin | 3 домена | частично | meta validation only | BLOCKED |
| FrameEvidence | `Frame`, `RefFrame`, `toFrame()` | f0/conf/depth/rms/acoustic | seq, targetEventId, wordId, rational ticks | conflict | stemSha/analyzerSha/maskId | `validatePublish()` только meta | BLOCKED |
| WindowAttribution | НЕТ | НЕТ | все поля | зависит от seq | НЕТ | НЕТ | BLOCKED |
| ClockDescriptor | `LiveClockMap`, `ClockMap`, `contract.ts:6-8` | anchors/fwd/inv | source/target ids, scale, validity, uncertainty | 2 частичных пути | calibrationId НЕТ | presence only | CONDITIONAL |
| ClockMap | `pitchviz.ts:130-164`, `contract.ts:6-8` | tContent0/offsetSec/sr/fwd/inv | rational residual, clockId, calibrationId | direct/inverse есть | частично | presence only | BLOCKED for R9 |
| WordEvidenceRecord | `pass-digest.ts` только качественный helper | НЕТ полного aggregation | все обязательные поля WordEvidence | НЕТ | НЕТ | тесты helper есть | CONDITIONAL |
| PassRecord | r8 HTML `lp/finPass`, repo `pass-digest.ts` | digest идея | repo PassRecord, pass status, reasons | pass time не канонизирован | exercise/track в r8 | НЕТ | CONDITIONAL |
| Manifest | repo SHA manifests как файлы | практика SHA | R9 `belive.analysis-session/1` Manifest | НЕТ | НЕТ | НЕТ | NOT-RECEIVED |

## Отдельные отсутствующие поля

Grep по `src` не нашёл:

- `ExerciseManifest`
- `WordEventRecord`
- `TargetEventRecord`
- `RmsSegment`
- `ClockDescriptor`
- `WordEvidenceRecord`
- `windowAttributionId`
- `analysisAvailable`
- `clockValid`
- `gridOriginTick`
- `targetEventId`
- `frameGridId`

---

# 7. НОВЫЕ ОШИБКИ И ПРОТИВОРЕЧИЯ REV 2.2

1. **ClockMap +120/floor не воспроизводит fixture** — подтверждено расчётом: +240/+239 ticks.
2. **`roundingRule=floor` конфликтует с парой 22003**, если используется −120; совпадение даёт только `round`.
3. **`audio-48k` слишком общий clockId** — в репо разделены AudioContext capture и content/reference.
4. **`hopSamples` прибавляется к timestamp в transport ticks** — единичная ошибка; 1024 samples ≠ 1024 ms.
5. **`frameSamples` может быть нечётным** — при integer support boundaries возможны половины тиков.
6. **`input / analysisAvailable / clockValid` не определены** как recordType или EvaluationContext.
7. **`RmsSegment` отсутствует** как тип; есть только `Frame.rms`.
8. **12 recordType не сведены к одному source of truth** — полные TypeScript/Machine schema не получены.
9. **`windowAttributionId` и `windowFrameSeqs` отсутствуют**; R2 window trace не exposится.
10. **P-11b остаётся synthetic**; production admission NOT-VERIFIABLE.
11. **Billy/Publication orders расходятся**; единого PublicationDecision в repo нет.
12. **Путь `src/sandbox702/pitch/contract.ts` из prompt отсутствует**; реальный путь `src/components/pitchviz/contract.ts`.

---

# 8. Q-ID MAP

Namespaces не смешиваются.

| Namespace | ID | Вопрос | Owner | Статус | Техническое основание |
| --- | --- | --- | --- | --- | --- |
| 702 old | `702-Q-01` | Clock direction +120 | Никита + Center/Pich_o | OPEN-OWNER | `pitchviz.ts:130-164`, fixture pair |
| 702 old | `702-Q-02` | Fixture origin/calibration | Владелец Units | OPEN-OWNER | 19997/22003 pair |
| 702 old | `702-Q-03` | frameGridId | 702 + audio owner | OPEN-OWNER | 3 grids, no seq |
| 702 old | `702-Q-05` | completed policy | Никита | NOT-SET | PassStatus blocked |
| 702 old | `702-Q-06` | SignalRole policy | Никита + corpus | NOT-SET | speech/rehearsal classification |
| G5 REV 2.2 | `G5R22-Q-01/Q-02` | CEO message: remain OPEN-OWNER | CEO/owner | OPEN | clock direction/calibration |
| G5 REV 2.2 | `G5R22-Q-16` | PitchVizBridge semantics | 702/audio owner | TECHNICALLY GROUNDED | `PitchVizBridge.tsx:116-156,249-271` |
| G5 REV 2.2 | `G5R22-Q-17` | Grid origin | 702/audio owner | GROUNDED / PARTIAL | `LIVE_CLOCK.tContent0`, anchors |
| G5 REV 2.2 | `G5R22-Q-18` | Word attribution | sync owner | GROUNDED / BLOCKED | wordId only trigger metadata |
| G5 REV 2.2 | `G5R22-Q-19` | Rounding | Gwen5 + owner | GROUNDED / CONFLICT | repo uses `Math.round`, REV says floor |
| G5 REV 2.2 | `G5R22-Q-20` | Calibration issuer | owner | NOT-RECEIVED detail | `calibrationId` absent in repo |
| G5 REV 2.2 | `G5R22-Q-21` | Seq convention | Gwen5 + 702 | GROUNDED / ABSENT | `seq` absent in Frame |
| G5 REV 2.2 | `G5R22-Q-03…Q-15, Q-22` | Не получены | — | NOT-RECEIVED | нет текста REV 2.2 |
| C-G gates | `C-G6` | Formal closure | Center/Pich_o | OPEN | owner decision |
| C-G gates | `C-G8` | Real provider | integration owner | OPEN | fixture only |
| U-ID | U-IDs | Не получены | — | NOT-RECEIVED | нет текста |

Не переименовывать вопросы и не объединять `702-Q-05` с `G5R22-Q-05` без текста REV 2.2.

---

# 9. WORKTREE BASELINE И SAFETY

## 9.1. Baseline drift

| Параметр | Предыдущий отчёт 01:00 | Факт 10:32 |
| --- | --- | --- |
| HEAD | `ea858cd35477e8e9ad6a9105e0789ab2f5d9018d` | `f8f33c357d8055f52797c6b3b4123863d9594c33` |
| Commit | 27.11 snapshot | 05.12 10:23 handoff `_h`, автор Nikita Cheremisinov |
| Diff previous→current | — | только `team-m/HANDOFFS/HANDOFF-CURRENT.md`, 82 insertions / 104 deletions |
| Branch | `pitch-a8-sandbox` | `pitch-a8-sandbox` |
| Status lines | 431 | 431 |
| Status SHA | `1c42fbad...` | `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` |
| Категории | 41 M / 178 D / 212 ?? | 41 M / 178 D / 212 ?? |

Исходные pitch-файлы, проверенные по SHA, не изменились. HEAD drift — только handoff doc.

## 9.2. W3-0 target paths

Пять файлов ABSENT:

- `src/sandbox702/evidence/frame-grid.ts`
- `src/sandbox702/evidence/frame-evidence.ts`
- `src/sandbox702/evidence/evidence-validation.ts`
- `src/sandbox702/evidence/__tests__/frame-evidence.test.ts`
- `src/sandbox702/evidence/__tests__/frame-grid-mutation.test.ts`

`src/sandbox702/evidence/` ABSENT.

## 9.3. Что сохраняет tag и что нет

Backup tag сохраняет только commit `f8f33c...` и его tracked tree. Он **не сохраняет**:

- 41 modified tracked path;
- 178 deleted path;
- 212 untracked path;
- uncommitted R2/sandbox implementation, включая `hit-signal.ts`, `card-source.ts`, `verdict-adapter.ts`, `pass-digest.ts`, `r3-live-cadence.ts`;
- index state.

## 9.4. Безопасный snapshot — предложение, не выполнение

До operator action:

1. `cp -a /home/nikit/projects/beLive /home/nikit/backups/beLive-pre-r9a-YYYYMMDD-HHMM` — вместе с `.git`.
2. `git -C ... diff --binary > .../working-tracked.patch`
3. `git -C ... diff --cached --binary > .../index.patch`
4. `git -C ... status --porcelain > .../status.txt`
5. `git -C ... ls-files --others --exclude-standard -z | tar --null -T - -czf .../untracked.tar.gz`
6. Зафиксировать HEAD, branch, status SHA в `snapshot-README.md`.
7. Проверить `du -sh` и статус SHA.

Не выполнялись: stash, commit, reset, checkout, clean, cherry-pick, operator action, snapshot.

---

# 10. ROADMAP MAPPING

| Этап | Статус определения | Разрешённые файлы | Production wiring |
| --- | --- | --- | --- |
| 702 W3-0 old | ПОЛУЧЕН, но под NO GO | Пять файлов `src/sandbox702/evidence/*` | Исключено |
| Gwen5 W3-0a | NOT-RECEIVED | НЕТ | Исключено |
| Gwen5 W3-0b | NOT-RECEIVED | НЕТ | Исключено |
| Gwen5 W3-0c | NOT-RECEIVED | НЕТ | Исключено |
| 702 W3-1 | ПОЛУЧЕН, но зависит от W3-0 | `session-identity.ts`, `__tests__/session-identity.test.ts` | Исключено |

Gwen5 definitions не могут автоматически создавать файлы в WSL repo. Нужен отдельный MICRO-PACK, blind operator-702 и верификация 702.

---

# 11. НЕЗАВИСИМАЯ RECOMMENDATION

**Обновлённый вердикт: NO GO на W3-0 в его предыдущей формулировке.**

Предыдущая recommendation `CONDITIONAL GO на W3-0` от 00:45/01:00 **снимается** как устаревшая: новая фактура REV 2.2 и CEO review показывают, что чистый контракт закрепил бы неверную модель времени.

**NO GO также на:**

- REV 2.2-derived implementation до получения полного текста и SHA;
- W3-0a/b/c до definitions и SHA;
- ClockMap real integration до owner-решения Q-01/Q-02;
- FrameGrid GO до разделения samples/ticks и rational residual;
- WindowAttribution production admission до R2 window trace;
- SignalRole classification до corpus policy;
- production wiring, main, FROZEN, R2, operator actions.

**Что можно делать дальше:** только READ-ONLY уточнение REV 2.3 у Gwen5, затем новая независимая проверка 702. После снятия P0-блокеров можно предложить переформулированный W3-0 с другим набором файлов и gates.

---

# 12. ПОДТВЕРЖДЕНИЯ

- Полный текст REV 2.2 не получен — подтверждаю.
- 01:00 report проверял REV 2.1, не REV 2.2 — подтверждаю.
- ClockMap арифметика проверена независимо — подтверждаю.
- Три clock domain подтверждены исходниками — подтверждаю.
- WindowTrace отсутствует — подтверждаю.
- 12 recordType не готовы к implementation как единая схема — подтверждаю.
- HEAD drift зафиксирован; source SHA неизменны — подтверждаю.
- W3-0 paths ABSENT — подтверждаю.
- Operator не запускался, репозиторий не менялся — подтверждаю.
- Git mutations и snapshot не выполнялись — подтверждаю.
- GO не выдаётся — подтверждаю.

---

# APPENDIX · FULL BASELINE STATUS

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
