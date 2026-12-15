# PITCH · C-01 CHECKLOG · EXPLICIT ARBITRATION · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**OWNER GO:** только C-01. C-02–C-06, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-01 Explicit arbitration + terminal failure | **DONE (unit + Canvas integration)** | `referenceArbitration`: explicit → valid F1 → fallback → none; explicit status участвует; explicit error терминален; при explicit F1 не подаётся в Canvas |

## 2. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `715227033cd0504c9b6d620a36bb1a46d6678722` |
| `src/components/pitchviz/__tests__/reference-arbitration.test.ts` (new) | `94cee53b03a207647d2c29accc1ab8fa0535cf40` |
| `src/components/pitchviz/__tests__/canvas-reference-integration.test.tsx` (new) | `a82006b99dae62a5c41e5cdb5449a25eea257389` |

`PitchCanvas.tsx` в этом пакете не менялся (прод-код не тронут).

## 3. Acceptance

| # | критерий | результат |
|---|---|---|
| 1 | explicit ready + нет live/F1 → Reference виден | **PASS** (`referenceReady:true`, F1 не разрешён; integration: explicit-payload рисуется) |
| 2 | explicit ready + F1 ready → виден explicit, не F1 | **PASS** (`allowF1:false`) |
| 3 | explicit error + F1 ready → F1 НЕ нарисован | **PASS** (`terminal:true`, `f1ForCanvas=null`) |
| 4 | explicit loading → fallback не включается | **PASS** (`referenceReady:false`, F1 не разрешён) |
| 5 | `load` участвует в решении | **PASS** (передан `explicitStatus: explicitLoad`) |
| + | Canvas integration test, не только чистая функция | **PASS** (реальный `PitchCanvas` в jsdom с записывающим 2D-контекстом) |

## 4. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| focused (arbitration + Canvas integration) | **8/8 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **62 файла / 458 тестов passed** |

## 5. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. Pitch-алгоритмы и пороги не менялись. `package.json` не тронут этим пакетом. Второй loader/store не создавался.

## 6. HEAD / dirty

HEAD `d4b3ade`; dirty **442** (унаследованное + этот пакет). Коммитов и push нет.

## 7. Runtime

**Runtime browser explicit path: NOT-RUN.** jsdom integration не заменяет живой браузер.

## Одна строка

**C-01: explicit → F1 → fallback арбитраж в RehearsalRail, explicit error терминален, F1 не подаётся в Canvas при explicit; tsc 0, 8/8 focused (вкл. Canvas integration), broad 62 файла/458 тестов, protected 0, runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
