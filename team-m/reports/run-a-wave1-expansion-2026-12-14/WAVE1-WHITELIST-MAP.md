# WAVE 1 · WHITELIST MAP · 2026-12-14

**Проверка frozen выполнена 007 до включения** через `tools/dsh/frozen-paths.mjs` (SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`).

## 1. Frozen check (независимый, не со слов 702_1)

| # | Путь | frozenHit | Существует | Строк | Байт | Git-статус | SHA-256 рабочего дерева |
|---|---|---|---|---:|---:|---|---|
| W1 | `src/sandbox702/pitch/pitchviz.ts` | **SAFE** | да | 372 | 19 262 | `M` относительно HEAD | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` |
| W2 | `src/sandbox702/pitch/config.ts` | **SAFE** | да | 39 | 1 586 | чистый | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` |

**Whitelist = ровно 2 файла.** Ни один не frozen.

**Флаг для OWNER:** `pitchviz.ts` имеет статус `M` (предсуществующая модификация рабочего дерева, не от этого пакета). Baseline для проверки дрейфа отсутствует; поэтому текущий SHA `60143857…` объявляется **execution datum**: если перед запуском PASS 1 SHA изменится, пакет недействителен. `config.ts` чистый, SHA `2723a912…`.

**Read-only сведения:** HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401`, ветка `pitch-solutions-2026-12-10`, DIRTY 453.

## 2. W1 · pitchviz.ts · карта символов и диапазонов

| Диапазон | Символ | Что важно для вопросов |
|---|---|---|
| 88–100 | `interface LiveClockMap` | поля `ctxAnchor`, `transportAnchor`, `latencySec`, `measured`, `generation`, `fwd` |
| 102–113 | `buildLiveClockMap()` | `latencySec` присваивается в `:108`; текст формулы `:111` |
| 115–118 | `ctxTimeToTransportSec()` | **единственное** вычитание `latencySec` в этом файле: `:117` |
| 120–123 | `transportSecToCtxTime()` | обратная формула, `latencySec` прибавляется `:122` |
| 125–128 | `isLiveFrameFresh()` | generation-проверка для кадров |
| 131–164 | офлайн `ClockMap` и `buildClockMap/tContentToTransportSec/transportSecToTContent` | `fwd` `:151`, `inv` `:152`; `offsetSec` default `:146` |
| 166–197 | маски `MaskStats/maskStats` | не относится к времени |
| 199–239 | `SeamReason/seamReason` | не относится к времени |
| 241–288 | `buildSeams()` | не относится к времени |
| 290–311 | `unitsToTransport()` | секунды транспорта |
| 313–321 | `stableSha()` | не относится к времени |
| 328–334 | `MetaV1` | `clockMap?` |
| 336–342 | `PublishInput` | `meta`, `ref`, `voice?`, `seams?`, `units?` |
| 344–372 | **`validatePublish()`** | полное тело: проверки `:348-357`, монотонность ref `:360-364`, seams `:365-370` |

## 3. W2 · config.ts · карта символов

| Строка | Параметр | Значение |
|---|---:|---:|
| `:21` | `frameSize` | 2048 |
| `:22` | `hop` | 512 |
| `:27` | `lag` | 3 |
| `:23` | `tickMs` | 46 |
| `:1-31` | `PITCH_V2_CONFIG` | один литеральный объект `as const`, единственное определение |
| `:33-39` | `WINDOW_V2_CONFIG` | производный объект; F/H/lag/tick не участвуют |

**Что НЕ в config.ts:** `captureHopSamples` (фактический шаг захвата), `sampleRate`, любые DEV/PROD-ветки, переопределения. Их источник — вне whitelist: `SOURCE OUTSIDE WHITELIST — NOT-DETERMINABLE` для фактического runtime-значения H/sr.

## 4. Что агенты не смогут проверить

- SHA/HEAD/diff/tsc/tests: `bash: deny`.
- Фактический `captureHopSamples` и `sampleRate` устройства: вне whitelist.
- Runtime-эффекты инверсии, кратности и epoch-сдвига: статикой не закрываются.
