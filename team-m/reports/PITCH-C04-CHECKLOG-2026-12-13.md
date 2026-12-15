# PITCH · C-04 · REAL SPLIT / TEMPORAL SAFETY · CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `b2c77fc`
**OWNER GO:** только C-04. C-03b runtime, C-05, C-06, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-04 Real split / Temporal Safety | **DONE (static/unit)** · runtime NOT-RUN | split = две диагностические области с независимыми шкалами; shared — только VERIFIED; без общего overlay и сравнительных подписей |

Основание: MTA §5 — «Только VERIFIED разрешает shared synchronized overlay. Split не показывает синхронизированную точность и не делает выводов о сравнении».

## 2. Файлы и blob SHA (проверено 007)

| файл | blob |
|---|---|
| `src/components/pitchviz/PitchCanvas.tsx` | `76fee4b01de1dc244a71a87ba5c4e9cca727f94b` |
| `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` (новый) | `ee0a951e03ce1238b032468cd9b143f17523052c` |

## 3. Что сделано

- `voicePanelModel()` — чистая production-функция независимой шкалы Voice: свой time span по кадрам, свой cents-диапазон (квантование 200¢), fallback без кадров, минимальный span 0.5 с.
- В split Reference рисуется в верхней полосе (`H/2`), Voice — в нижней через `Xv/Yv` из `voicePanelModel`; `wideVoice` в split не фильтруется окном Reference.
- `paint()` принимает необязательную геометрию (`xf/yf/yMin/yMax`); режимы `shared`/`reference-only`/`voice-only` сохраняют прежний единый путь.
- Курсор и hover в split не пересекают границу полос; статусные тексты не попадают на границу.
- `shared` остаётся единственным overlay-путём и достижим только при `VERIFIED` (резолвер уже гарантирует).

## 4. Критерии C-04

| # | критерий | статус | доказательство |
|---|---|---|---|
| 1 | split: ref сверху, voice снизу | **PASS** | тест 1: `#FFB020` y≤120, `#60A5FA` y≥120, оба непусты |
| 2 | независимая шкала Voice | **PASS** | тест 2 split span >700 px; unit 6: `w0≈2, w1≈3`, lo/hi ≠ fallback |
| 3 | split не использует общий overlay | **PASS** | тест 2: shared span <200 px на том же payload |
| 4 | нет сравнительных подписей | **PASS** | тест 3: ни один `fillText` не матчит сравнение |
| 5 | курсор не пересекает границу | **PASS** | тест 4: dashed cursor y≤120 |
| 6 | shared — единый overlay-путь | **PASS** | тест 5: voice x внутри ref x, voice span <200 |
| 7 | fallback и минимальный span | **PASS** | unit 7 |
| 8 | визуальный runtime | **NOT-RUN** | jsdom + fake 2D ctx; браузер не запускался |

## 5. Гейты (прогнал 007 после оператора)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| `canvas-split-temporal-safety.test.tsx` | **7/7 passed** |
| broad (+ bridge wiring): `pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`, `pitch-viz-bridge-wiring` | **67 файлов / 489 тестов passed** |

## 6. Protected zones

`engine-v3` / `R2` / `FROZEN`: в этой копии дерева каталога `engine-v3` и маркеров FROZEN нет (не установлено) — ничего не менялось. `src/sandbox702/pitch/config.ts`, `hit-signal.ts`, `card-params.ts` не тронуты. `package.json` остаётся dirty от прежней чужой правки (`prebuild`), оператором не менялся.

## 7. HEAD / DIRTY / TARGET_ONLY

- HEAD `b2c77fc` не двигался; коммитов и push нет.
- Dirty: **448** записей (было 447; +1 новый untracked тест).
- TARGET_ONLY: ` M src/components/pitchviz/PitchCanvas.tsx` · `?? src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx`.

## 8. Отклонения от буквы MICRO-PACK (документированы)

1. Данные теста: ref расширен до 0…3 с, voice 2…3 с — иначе containment в shared-тесте недостижим по геометрии окна.
2. Атрибуция цвета в тесте по типу операции (line → stroke, arc/fillRect → fill) вместо «stroke ИЛИ fill»: буквальный вариант приписывал залипший `fillStyle` чужой дорожке.

## Одна строка

**C-04: split разведён на две диагностические области с независимой шкалой Voice, shared остаётся единым overlay только для VERIFIED, сравнительных подписей нет; tsc 0, focused 7/7, broad 67 файлов/489 тестов; визуальный runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
