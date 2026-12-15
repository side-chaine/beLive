# PITCH · C-06 · F1 CACHE PROVENANCE · CHECKLOG · 2026-12-14

**Репо:** `/home/nikit/projects/beLive` · **ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `b2c77fc`
**OWNER GO:** только C-06. C-03b runtime, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-06 F1 cache provenance | **DONE (static/unit)** · runtime NOT-RUN | read key = write key, самосогласованная запись, storage key ↔ record key, provenance на runtime-границе |

## 2. Файлы и blob SHA (проверено 007)

| файл | blob |
|---|---|
| `src/sandbox702/pitchline/f1-source.ts` | `99887228c840769b7cf1033c26ba0c5040670c32` |
| `src/sandbox702/pitchline/f1-persistent-cache.ts` | `0ffa1951d1e7cf5ee8f4023a6979007ddc54410a` |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | `7fc8be00d3893b2a7982d6c9a4b191b484173d75` |
| `src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts` | `e0e76773275a97633758de48bc0ca80b77d4715d` |
| `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | `3b0a264fd727c9eb3ff03002d3fecd66ed029505` |

## 3. Что сделано

1. **Один ключ чтения и записи:** `f1CacheParams(opts) = f1Params(opts.sampleRate ?? 48000, opts.hopSize ?? 1024)`; захардкоженный `PRECOMPUTE_PARAMS` удалён. `decodeVocals` создаёт OfflineAudioContext с тем же `opts.sampleRate`, поэтому ключ чтения совпадает с фактической identity записи.
2. **Самосогласованная запись:** `isValidF1PersistentRecord` пересчитывает `cacheKey` из собственных полей и сверяет identity (`optionsKey`, `sampleRateHz`, `hopSamples`) с params.
3. **Storage key ↔ record key:** `loadF1PersistentRecord` отклоняет запись, лежащую под чужим ключом.
4. **Provenance:** `F1Identity` получил опциональные `contentHash`/`algorithmVersion`; они заполняются и для кэш-пути (`f1ReferenceFromRecord`), и для живого контура в `processReady`.
5. `F1_ALGORITHM_VERSION` не менялся (сверено с HEAD: `f1-v2-2026-12-11-ab`).

Честная оговорка: сегодня `opts` в сервисе не задаёт `sampleRate`/`hopSize`, поэтому живое поведение остаётся 48k/1024; исправлен структурный инвариант, доказанный тестом на 44.1k.

## 4. Критерии C-06

| # | критерий | статус | доказательство |
|---|---|---|---|
| 1 | read key = write key на 44.1k | **PASS** | тест через `buildF1CacheKey` + `toF1PersistentRecord(params)` |
| 2 | запись самосогласована | **PASS** | подмена `params`/`cacheKey` → `false` |
| 3 | storage key ↔ record.cacheKey | **PASS** | `loadF1PersistentRecord('other-key')` → `null` |
| 4 | provenance contentHash/algorithmVersion | **PASS** | identity в reference совпадает с записью |
| 5 | невалидная запись отклонена | **PASS** | оба теста выше |
| 6 | runtime | **NOT-RUN** | звук не прогонялся |

## 5. Гейты (прогнал 007 после оператора)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| focused (2 файла) | **22/22 passed** |
| broad: `pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`, `pitch-viz-bridge-wiring` | **69 файлов / 500 тестов passed** |

## 6. Protected zones

`engine-v3` / `hit-signal` / `card-params` / `config` → **0 файлов**. `F1_ALGORITHM_VERSION` не менялся; pitch-алгоритмы и пороги не тронуты; `package.json` и посторонние dirty-файлы не тронуты.

## 7. HEAD / DIRTY / TARGET_ONLY

- HEAD `b2c77fc` не двигался; коммитов и push нет.
- Dirty: **453** записей (было 450; +3 production-файла, 2 теста уже были dirty).
- TARGET_ONLY: 5 файлов (3 production + 2 теста).

## Одна строка

**C-06: ключ чтения выводится из тех же opts, что и запись (44.1k доказан), запись самосогласована, storage key сверяется с record key, provenance contentHash/algorithmVersion доходит до runtime-границы; tsc 0, focused 22/22, broad 69 файлов/500 тестов; runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-14
