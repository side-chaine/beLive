# WAVE 1 · MANIFEST · 2026-12-14

**Пакет:** RUN A · WAVE 1 · WHITELIST EXPANSION (delta, preparation only).
**OWNER GO:** на подготовку. **001/002 НЕ запускались.** Astra, Browser QA, runtime, T3.3, Run B не запускались. Commit/push/checkout/reset/clean/stash не выполнялись.
**Код, конфигурация, тесты, документация, frozen-файлы:** не менялись.

## 1. Сведения о репозитории (read-only)

| Поле | Значение |
|---|---|
| Repository | `/home/nikit/projects/beLive` |
| Branch | `pitch-solutions-2026-12-10` |
| HEAD на старте | `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` |
| DIRTY | 453 записи `git status --porcelain` |

## 2. Frozen-check (независимый, 007)

Источник: `tools/dsh/frozen-paths.mjs`, SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`.
Метод: `frozenHit(relPath)` для каждого пути.

```text
SAFE  src/sandbox702/pitch/pitchviz.ts
SAFE  src/sandbox702/pitch/config.ts
```

Ни один файл не входит в FROZEN_PATHS. SOURCE-REPORTED данные 702_1 подтверждены собственной проверкой 007.

## 3. Whitelist = ровно два пути

```text
W1  src/sandbox702/pitch/pitchviz.ts   (372 строки · 19 262 байта · SHA 60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf)
W2  src/sandbox702/pitch/config.ts     (39 строк · 1 586 байт · SHA 2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162)
```

Третий файл не открывался. Транзитивные импорты, соседние модули, тесты и runtime-логи не открывались.

## 4. Точные line/symbol ranges

Полная таблица — `WAVE1-WHITELIST-MAP.md §2-3`. Ключевое:

**W1:** `LiveClockMap` `:88-100` · `buildLiveClockMap` `:102-113` · `ctxTimeToTransportSec` `:115-118` · `transportSecToCtxTime` `:120-123` · `ClockMap` `:131-164` · `MetaV1` `:328-334` · `PublishInput` `:336-342` · **`validatePublish` `:344-372`**.

**W2:** `frameSize` `:21` · `hop` `:22` · `lag` `:27` · `tickMs` `:23` · определение `PITCH_V2_CONFIG` `:1-31`.

## 5. SHA-256 созданных файлов

| Файл | SHA-256 |
|---|---|
| `WAVE1-TASK.md` | `2910427268d064ebdccd44f7b0c8ea17035b48ec01e1ddf916590b46fd662cfb` |
| `WAVE1-WHITELIST-MAP.md` | `18632d81d052bcc574f3045af39eca4fc75d6195cff484dfb51987ffa8e4532b` |
| `WAVE1-QUESTIONS.md` | `ff988a87ef4efc3297b7756adaca523c54b775c4ed39de57ee182a1a9b376dbe` |
| `WAVE1-ERRATA.md` | `d38b1e38d0d837441287b58d900f2e770f787e4ec11fb6f9ed2ad3727117db56` |
| `WAVE1-MANIFEST.md` | не включён (self-reference) |

Проверка: `cd team-m/reports/run-a-wave1-expansion-2026-12-14 && sha256sum WAVE1-*.md`.

## 6. Нейтральность вопросов

Проверено 007 по правилу §4 CEO: все 7 вопросов (W1-Q1…Q4, W2-Q1…Q3) не содержат ведущей лексики («признай», «подтверди», «очевидно», «наша формулировка была слабой») и не предполагают заранее заданного ответа. Таблица проверки — `WAVE1-QUESTIONS.md` (NEUTRAL ×7). PASS 2 может опровергнуть PASS 1.

## 7. EXECUTION DATUM requirements (W2-Q1)

Для каждого из `frameSize`, `hop`, `lag`, `tickMs` агент обязан выдать блок:

```text
PARAMETER · VALUE · SOURCE TYPE · DEFINITION LOCATION · OVERRIDE LOCATION ·
RUNTIME HANDOFF LOCATION · DEV/PROD CONDITION · CONFIDENCE · LIMITATIONS
```

Правила:
- default ≠ фактическое runtime-значение;
- импорт без источника в области → `SOURCE OUTSIDE WHITELIST — NOT-DETERMINABLE`;
- `captureHopSamples` и `sampleRate` в W2 отсутствуют → их runtime-значения `NOT-DETERMINABLE`;
- текущая конфигурация (`config.ts`) не приписывается историческому дампу.

## 8. Блокеры и флаги

| ID | Наблюдение | Решение |
|---|---|---|
| BLK-01 | `pitchviz.ts` имеет git-статус `M` (предсуществующая модификация рабочего дерева) | НЕ обход: текущий SHA `60143857…` объявлен execution datum. Перед запуском PASS 1 OWNER должен подтвердить, что рабочая версия допустима. При изменении SHA пакет недействителен. |
| BLK-02 | `captureHopSamples`/`sampleRate` отсутствуют в W2 | ожидаемо: `NOT-DETERMINABLE`, агенты обязаны это написать, а не угадывать |
| BLK-03 | Лимит ответа 001 «40 строк» может усечь 7 вопросов × формат | не меняется без OWNER GO; статус `TRUNCATED` обязателен |

Других блокеров нет.

## 9. Подтверждения

- PASS 1/2/3 Run A **не запускались повторно**; их артефакты не изменялись.
- Код, Git (без commit/push/checkout/reset/clean/stash), runtime, Astra, T3.3, Run B **не трогались**.
- Агенты 001/002 **не запускались**.
- Конфигурация и frozen-файлы не менялись.

## 10. Статус

```text
WAVE1 DELTA PACKAGE READY · NOT LAUNCHED
```
Запуск PASS 1 требует отдельного OWNER GO.
