# OWNER-GUIDED RUNTIME TESTING PROGRAM · CONSOLIDATED

**Роль:** 006 Diagnostic Supervisor · **Дата:** 2026-12-14
**Режим:** DOCUMENT ONLY · **OWNER GO:** только на подготовку программы
**HEAD:** `b2c77fc` · ветка `pitch-solutions-2026-12-10` · DIRTY 453 (по `STAND-READINESS-2026-12-14.md`, Git не запускался)
**Не трогалось:** стенд не запускался · T3.3 · Astra · Layer 0 · код · конфиг · Git · `$1.96` резерв.
**База:** существующие протоколы 006 (см. §1) + инвентаризация кода + `STAND-READINESS-2026-12-14.md` + черновик `OWNER-GUIDED-RUNTIME-TESTING-PROGRAM-2026-12-14.md` (007/Пич_о).

---

## 0. Статус документа и честные ограничения

```text
STATUS: DRAFT-CONSOLIDATED, PARTIAL
CATALOG T01…T12: НЕ ПРЕДОСТАВЛЕН (нет в рабочем дереве и в Downloads)
QUERY-ПАРАМЕТРЫ ?test=TNN: НЕ СУЩЕСТВУЮТ и не заводятся
RUNS: 0
```

- Каталог `T01…T12` от CEO отсутствует. Я не приписываю тестам чужие имена и не выдумываю маршруты.
- Рабочие имена `T01…T12` в §6 взяты из существующего черновика (ИНФЕРЕНС по 12 runtime-сценариям), это **не** каталог CEO. При получении каталога таблицы пересобираются.
- Стенд по `STAND-READINESS-2026-12-14.md`: **NOT READY FOR LAYER 0** (продуктовая сцена без трека не монтируется, микрофон запрещён, F1-стем отсутствует, Reference скрыт clean-режимом). В этой сессии 006 работал против `http://localhost:3000/beLive/`, где сцена с импортированным ZIP монтируется; readiness-документ проверял `:5173`.

---

## 1. Что взято из существующих протоколов 006 (новый формат не изобретается)

| Источник | Взято | Статус |
|---|---|---|
| `006-GUIDED-MECHANICS-2026-12-12/INTERACTION-PROTOCOL.md` | файловый канал INBOX/OUTBOX, одна активная задача, append-only, immutable screenshots/dom/console/steps, `REPORT-NNN`, четыре метки, step discipline | CONFIRMED |
| `006-GUIDED-MECHANICS-2026-12-12/steps/RULES.md` | подтверждённые механики UI (`RULE-001…022`, `ANOMALY-001…015`) | CONFIRMED |
| `006-PHASE0D-SOURCE-CLOCK-PROOF/` | структура доказательств: PRODUCER-MAP, SOURCE-IDENTITY-PROOF, SEQUENCE-GENERATION-PROOF, CLOCK-BRIDGE-PROOF, LOSS-BOUNDARIES, NOT-VERIFIABLE-REGISTER, SHA256SUMS | CONFIRMED |
| `006-PHASE0E-RUNTIME-IDENTITY-CLOCK-PROOF/` | runtime identity chain, clock sufficiency criteria, non-interference, RAW-EVIDENCE | CONFIRMED |
| `006-PHASE0F-PROOF-OR-DISPROVE/` | FINAL-VERDICT (PROVEN/DISPROVEN/NOT-VERIFIABLE), RAW-EVIDENCE, limitation-дисциплина | CONFIRMED |

Правило: отчёт теста = REPORT-формат 006 + RAW-EVIDENCE + SHA256SUMS + NOT-VERIFIABLE-REGISTER. Ничего нового не выдумывается.

---

## 2. Дисциплина доказательств (из 0D/0E/0F)

```text
PROVEN             только при наличии runtime-доказательства по критерию теста
DISPROVEN          только при доказанном отсутствии/противоречии, не по догадке
NOT-VERIFIABLE     доказательств нет в разрешённом режиме
```

- Отсутствие измерения ≠ ноль. Отсутствие sequence ≠ sequence 0.
- `tAudible` не выдаётся за время источника; adapter-derived индекс не выдаётся за source identity.
- ClockMap не считается доказанным без якорей и validity interval.
- Failed-артефакты сохраняются; silent retry запрещён.
- Каждый шаг: screenshot + DOM/state + console + note.
- Один тест = один REPORT + RAW-EVIDENCE + SHA.

---

## 3. Инвентаризация 006: реально доступные хосты и флаги

### 3.1 UI-поверхности (CONFIRMED в сессии 006)

| Хост | Что там | Доказательство |
|---|---|---|
| `catalog` / `upload` | каталог, МОЯ МУЗЫКА, ЗАГРУЗКА, ПОРТ (file chooser), Плейлисты | RULES, шаги 006–010 |
| `rehearsal` | карта секций, транспорт, док, PitchLine | RULES-001…020 |
| `concert` / `karaoke` / `live` | режимы; Concert/Karaoke = `Voc 0` + текст; Live не активируется | RULES-016, ANOMALY-005 |
| `fullscreen` | полноэкранный PitchLine (`⛶`, `✕`, клик по большому canvas) | RULE-022 |
| `dock` | Studio · Quest · Show · Split · Styles · Notes | RULE-015 |
| `sync` | полноэкранный редактор текста (Back/Loop/Follow/Markers/Blocks/±/M/Add/Undo/Redo/Del/версии/Align/ZIP/TG/Publish/Save) | RULE-017 |
| `ton` / `dna` | генератор тона; STRUCTURE + метаданные + эксперты | RULE-018/019 |
| `billy` / `guest` / `ai-coach` | 🤖, 🎤 Гость, AI Coach | шаги 050–053 |

### 3.2 Dev-флаги в коде (реальные, `file:line`)

**Гейт:** работают только при `import.meta.env.DEV === true` (`src/sandbox702/pitchline/dev-diagnostics.ts:6`). В production-сборке недоступны.

| Флаг | Что включает | Доказательство |
|---|---|---|
| `?s702=1` / `?s702Test=1` | sandbox-режим diagnostics | `dev-diagnostics.ts` (`s702DiagnosticMode`), `PitchTab.tsx:239`, `useLivePitchFeed.ts:399`, `reference-line-feed.ts:161` |
| `?s702PitchV2=1` | V2 pitch adapter | `PitchTab.tsx:241` |
| `?pvizFix` | фиксированный payload для PitchLine | `RehearsalRail.tsx:407-408`, `PitchCanvas.tsx:152` |
| `?pvizSrc=<…>` | явный источник payload | `RehearsalRail.tsx:403`
| `?pvizRaw` | raw-слой кадров | `PitchCanvas.tsx:151` |
| `?clockRaw` | raw clock | `PitchCanvas.tsx:154` |
| `?pvizDemo` | демо-контент PitchLine | `RehearsalRail.tsx:413` |
| `?a8`, `?a8stab`, `?a8octfix`, `?a8octev`, `?octlift`, `?smooth`, `?sublift`, `?octroot`, `?residue`, `?octproven`, `?octmode`, `?oct` | A8/октавные диагностические слои | `a8-raw-source.ts:131-159`, `dev-diagnostics.ts` |
| `?pvizoct`, `?octTier`, `?octDebug`, `?solo` | октавный рендер-фильтр и solo | `dev-diagnostics.ts`, `PitchCanvas.tsx:163-166` |
| `?linev2`, `?linev2win/ph/minblob/mdsrc/full/env/conf/clean/md/solo` | Line V2 слои | `dev-diagnostics.ts` (`canShowLineV2`), `PitchCanvas.tsx` |
| `?r3` | R3-панель | `dev-diagnostics.ts` (`canShowR3Panel`) |
| `?r1dip` | допуск dip-селектора в ядре | `PitchEngineV2Adapter.ts:90-94` |
| `?variant=<…>` | вариант | `dev-diagnostics.ts` (`variantParam`) |
| `?wmode=square` | форма вагонов | `WagonTrain.tsx:39` |
| `?kw=shift` | сдвиг Karaoke-текста | `KaraokeLyricsBoard.tsx:75` |
| `?s702` (presence) | TonOverlay в sandbox-режиме | `TonOverlay.tsx:42` |

**Не диагностические app-параметры** (не тестовые флаги): `auth`, `ticket`, `tgFileId`, `sid`, `role`, `post`, `phone`, `room`, `name`, `email`, `avatar`, `rehearseTrack`, `f1diag`, `r3demo`.

### 3.3 Runtime diagnostics (read-only)

- `window.__belive`: `transport`, `pipeline` (`getBackendState()`, `getRouteCheckReport()`, `assertRouteIntegrity()`, `muteStem()`, `setStemVolume()`, `liveStems`, `stretchPool`, `vocalReferenceTap`), `routeCheck`, `micSource`, `monitorRouter`, `stemOrchestrator`, `deviceManager`, `currentTime`, `trackUrls`, `trackUrlsReady` (Phase 0D/0E).
- `window.__pviz*`: `__pviz`, `__pvizA8`, `__pvizOct`, `__pvizSolo`, `__pvizDraw`, `__pvizBridgeRaw`, `__pitchOwner`, `__pvizR43`, `__pvizJitter` (Phase 0D; данные в этой среде пусты).

### 3.4 Инфраструктура

Isolated Playwright (headless chromium) · file access с `--allow-unrestricted-file-access` (OWNER GO) · субагенты `001/002/004/005/006/009/general/operator/scouts` (008 нельзя) · папки отчётов в `team-m/reports/`.

### 3.5 Чего НЕ существует

- `?test=T01…T12` и любые test-runner query-параметры.
- Отдельный test harness / testsuite-страница.
- Production-сборка в этой среде.
- Микрофон в headless (`permission-denied`).
- Доступ к T3.3 / Astra / Layer 0 в этой сессии.

---

## 4. Каталог T01…T12 CEO

```text
STATUS: WAITING_FOR_CATALOG
```

Что нужно: текст/файл каталога. Пока его нет, §6 использует рабочие имена из черновика 007 и помечает их `NOT-CATALOG`. Мэппинг будет пересобран по каталогу, ничего не считается утверждённым.

Шаблон мэппинга (заполняется по получении):

| CEO ID | Название CEO | Рабочее имя 006 | Подтверждено |
|---|---|---|---|
| T01 | — | — | NO |
| … | … | … | NO |
| T12 | — | — | NO |

---

## 5. Шаблон записи одного теста (обязательные поля)

```text
TEST ID:            TNN (рабочее имя до каталога CEO)
НАЗВАНИЕ:
КТО ВЫПОЛНЯЕТ:       OWNER / 006 / оба
PRECONDITION:       трек · vocals · mic · mock · код · флаги
ХОСТ / ФЛАГИ:
ЧТО СНИМАЕТСЯ:       screenshot · DOM · console · network · probe JSON · transport time
АРТЕФАКТ:           team-m/reports/<session>/REPORT-NNN/ + SHA-256
КРИТЕРИЙ:           PROVEN / DISPROVEN / NOT-VERIFIABLE (формулировка на тест)
ЗАВИСИМОСТЬ:        предыдущий тест / нет
КАТЕГОРИЯ:          сейчас / OWNER-only / mic / track-vocals / T3.3
ОГРАНИЧЕНИЕ:        почему критерий неполон
```

Запрещено: `PROVEN` по отсутствию ошибки; `DISPROVEN` по статическому коду; `NOT-VERIFIABLE` подменять предположением.

---

## 6. Тест-карты (рабочие имена · НЕ каталог CEO)

### Сессия 1 · без микрофона · T01–T05 + T07

| ID | Название | Кто | Precondition | Снимается | Артефакт | Критерий | Зависимость | Категория |
|---|---|---|---|---|---|---|---|---|
| T01 | continuous playback | OWNER + 006 | трек импортирован, Репетиция, `?s702=1` опционально | screenshot, DOM, console, network, t0/t1, `__belive.transport.state/currentTime` | `REPORT-001` + `RAW-EVIDENCE/T01.json` + SHA | PROVEN: позиция растёт ~1:1 по wall time, state=playing, нет unhandled errors. DISPROVEN: стоит/скачет без seek. NV: сцена/трек недоступны | старт | сейчас |
| T02 | pause / resume | OWNER + 006 | T01 | позиция до паузы, через 2 s паузы, после resume; `aria-pressed` | `REPORT-002` + JSON | PROVEN: пауза Δ≈0, resume продолжает, длина паузы не съедена. DISPROVEN: позиция идёт на паузе. NV: нет доступа к транспорту | T01 | сейчас |
| T03 | seek forward | OWNER + 006 | T01 | позиция до/после клика по блоку, cursor/вагон, state | `REPORT-003` + JSON | PROVEN: позиция = началу блока ±2 s, курсор согласован. DISPROVEN: противоречие. NV: блок не кликается | T01 | сейчас |
| T04 | seek backward | OWNER + 006 | T03 | то же | `REPORT-004` + JSON | PROVEN: позиция уменьшилась, линия не рвётся/не замирает. DISPROVEN: обратный seek не работает | T03 | сейчас |
| T05 | rate (темп) | OWNER + 006 | T01 + доступный контрол темпа | Δtransport / Δwall time | `REPORT-005` + JSON | PROVEN: rate 0.95 → отношение ≈ 0.95 ± ε. NV: контрол недоступен (`#bpm-*` layout 0×0 в Phase 0D) | T01 | сейчас (NV по контролу) |
| T07 | reference switch | OWNER + 006 | трек с vocals, `?pvizFix` / `?pvizSrc` | shownRef/storeRef/offline, canvas, console | `REPORT-007` + JSON | PROVEN: показанный источник = выбранному. NV: Reference скрыт clean-режимом (Stand R4) | T01 | track-vocals |

### Сессия 2 · после базовой фиксации

| ID | Название | Кто | Precondition | Снимается | Артефакт | Критерий | Зависимость | Категория |
|---|---|---|---|---|---|---|---|---|
| T06 | track change | OWNER + 006 | два трека | old/new sessionId, generation, canvas | `REPORT-006` | PROVEN: старые кадры не воскресают. NV: второй трек недоступен | сессия 1 | сейчас (нужен 2-й трек) |
| T08 | silence → vocal attack | OWNER (mic) | микрофон | OTP/PCM, probe | `REPORT-008` | PROVEN: атака не искажена историей. NV: mic denied | сессия 1 | mic |
| T09 | mic disconnect/reconnect | OWNER (mic) | микрофон | device state, probe | `REPORT-009` | PROVEN: reconnect без stale. NV: mic denied | T08 | mic |
| T10 | real sample rates (44.1/48k) | OWNER + 006 | контроль устройства | `meta.sr`, `clockMap.sr`, probe | `REPORT-010` | PROVEN: ключи и домены согласованы. NV: нет контроля | сессия 1 | T3.3-смежный |
| T11 | DEV V2 | OWNER + 006 | трек + vocals tap + `?s702PitchV2=1` | adapter path, stamp | `REPORT-011` | PROVEN: домен штампа валидируется. NV: нет vocals tap | T06 | track-vocals |
| T12 | PROD | OWNER + 006 | production build | legacy path, stamp | `REPORT-012` | PROVEN: потреблённый timestamp определён. NV: prod недоступен здесь | T06 | сейчас (NV) |

> ID-имена рабочих тестов соответствуют черновику 007/Пич_о; они не цитата CEO-каталога.

---

## 7. Категории доступности

| Категория | Тесты | Основание |
|---|---|---|
| **Доступно сейчас** (в этой сессии на `:3000` с треком) | T01–T04; T07 частично (флаги есть, Reference может быть скрыт); T05 — контрол недоступен | Phase 0D/0E/0F, RULES |
| **Только с OWNER за клавиатурой** | импорт трека, реальное прослушивание звука, разрешение микрофона, смена устройства/частоты, решение о clean-режиме | Stand R2/R5/R6/R7 |
| **Требует микрофона (OTP PCM)** | T08, T09 | Stand R6, `permission-denied` |
| **Требует тестового трека / vocals stem** | T07, T11, T12 (прод-сборка) | Stand R5/R7 |
| **Требует T3.3** | T10 и любые проверки «исходный timestamp + clock domain пары ref/voice · F0 ↔ время · publish → render» | OUT OF SCOPE, отдельный GO |

---

## 8. Правило повторяемости

```text
Isolated-профиль НЕ durable (наблюдено 3+ раза: IndexedDB пуст после краха/рестарта).
Каждое начало = подготовка состояния С НУЛЯ.
```

Старт каждой сессии: свежий профиль → приложение → «Пропустить» → импорт трека через file chooser (не drag) → вход в Репетицию → фиксация версии/состояния → только затем шаг 1. Любое отклонение (другой трек, другой профиль, изменённый конфиг) = новая сессия, а не продолжение.

---

## 9. Ограничение первой сессии

```text
Сессия 1: T01–T05 + T07, БЕЗ микрофона.
T06 / T09 / T10: отдельная сессия после базовой фиксации.
T08 / T11 / T12: только когда появятся mic / vocals tap / prod-сборка.
```

---

## 10. Таблица сессии 1: шаг → OWNER → 006 → 702_1 → критерий

| Шаг | Действие OWNER | Что фиксирует 006 | Что проверяет 702_1 | Критерий результата |
|---|---|---|---|---|
| S0 | Открыть isolated-профиль, стенд, «Пропустить» | URL, время, состояние, версия, профиль | совпадение с манифестом сессии | состояние с нуля зафиксировано |
| S1 | Импортировать тестовый трек через file chooser | screenshot, DOM, console, track id, `FULL` | трек реально в IDB | трек готов |
| S2 | Войти в Репетицию, дождаться рейла | screenshot, DOM, console, rail state | рейл смонтирован, Reference видим или причина | сцена готова |
| T01 | Нажать Play, подождать | t0/t1 позиции, probe, console | позиция растёт, нет ошибок | PROVEN / DISPROVEN / NV |
| T02 | Pause, затем Play | позиции, `aria-pressed` | пауза стоит, resume идёт | то же |
| T03 | Seek вперёд (блок) | до/после, cursor | согласованность | то же |
| T04 | Seek назад | до/после, cursor | линия не рвётся | то же |
| T05 | Сменить темп | transport vs wall | следование | то же (NV если контрол недоступен) |
| T07 | Переключить reference (`?pvizFix` → `?pvizSrc`) | shownRef/storeRef/offline | показанный = выбранный | то же |
| S-END | Остановить, сохранить RAW | OUTBOX REPORT + SHA256SUMS | полнота артефактов | сессия закрыта |

Одна инструкция OWNER = одно UI-действие = один шаг. Failed actions остаются в evidence.

---

## 11. STOP-условия и запреты

STOP и доклад, если:

- требуется правка кода/конфига;
- isolated-профиль невозможен;
- нужен микрофон, а он недоступен → `NOT-VERIFIABLE`, не симуляция;
- нужна PCM-запись;
- нужна внешняя передача;
- результат зависит от синтетических данных;
- инструментация меняет продуктовое поведение;
- доказательство не отличает PROVEN от NOT-VERIFIABLE.

Запрещено: запускать сценарии на стенде в рамках этого документа; включать T3.3; писать код/править конфиг; вызывать Astra; трогать `$1.96` резерв; commit/push/deploy; production/R2/FROZEN/engine-v3.

---

## 12. Чего не хватает для завершения документа

1. Текст каталога `T01…T12` от CEO.
2. Подтверждение, какие T относятся к Pitch, а какие к общим механикам.
3. Решение OWNER: чинить стенд (R5/R6/R7) до первой сессии или проводить в sandbox с ограничениями.
4. Решение по T3.3-зависимым тестам (вне программы до отдельного GO).
5. Решение по `?r3=1` / clean-режиму для видимости Reference.

---

## 13. STOP

Документ подготовлен. Ничего не запускалось: ни тест, ни стенд, ни 006/001/002/009, ни T3.3, ни Astra. `$1.96` не тронуты. Commit/push/deploy не выполнялись. Жду каталог `T01…T12` и решение CEO/OWNER о первой разрешённой сессии.
