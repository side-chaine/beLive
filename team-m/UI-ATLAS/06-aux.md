# UI-ATLAS · 06-AUX · slot-matrix МЕХАНИЗМ-КАРТА + data/types · 003 PA-6 · 2026-09-10

**HEAD:** `3c69b017` · скаут-Q8 (import-граф проверен сам — урок PA-5 принят) · приёмка PB-6 · **ЖИВОЙ ДОК АЛГОРИТМОВ ОТСУТСТВУЕТ: v2.2 = tombstone (и тот врёт про MAX_SUB_BLOCK_LINES=4, факт 6)** → proposal ниже

## Механизм-карта slot-matrix (src/slot-matrix/ 8 файлов 1 488 строк + 3 теста 1 594 = 106 тестов)
| функция | вход→выход | инварианты | test-доказательство | статус |
|---|---|---|---|---|
| **computeSlotMatrix** :43-218 | TextBlock+activeLine+lines+fontScale → SlotMatrix (slots/y/offsetY/subBlocks) | offsetY центрирует по КОНТЕНТУ не totalHeight; ПС L1(sub→sub)+L2(block→block); slot.y=idx*step | slot-matrix.test.ts:517-534/:356-370/:303-315 | 🟢 ЖИВОЕ ЯДРО (через hook) |
| **useSlotMatrix** :27-195 | 6 store-reads (lyrics/blocks/textStyle/loop) → memo (matrix/offsetY/gridTemplateRows/activeSlotGroup) | 3 documented FIXa деривации; ⚠️ GRID_GAP=16 хардкодOverride DEFAULT 8 | через compute-тесты | 🟢 живой хук RehearsalLyrics:173 |
| **measureNextBlock** :49-159 | DOM shadow-один-reflow → NextBlockMeasurement | travel-цель = containerHeight (С ПС), не contentHeight (−38px просадка!) | ⚠️ НЕТ юнит-тестов (DOM-dep) | 🟢 живой RehearsalLyrics:432 |
| computeSlotGroups :47-193 | ≈дубль ядра → SlotGroup[] | 100% overlap формул с ядром; SubBlockRange БЕЗ lineIndices | slot-groups.test.ts 24 теста | 🔴 **DEAD (rg-граф: импортёров 0)** — «призрак Phase 3.3» |
| computeSlotCanvas :51-119 | matrix+viewport → SlotCanvas | preview=1 слот, key с zoom×viewport | slot-canvas.test.ts 13 | 🔴 **DEAD (Phase 3.5 orphan)** |

## Мёртвые экспорты (import-граф Q8 — УРОК PA-5 применён!)
`computeSlotGroups`+тип · `computeSlotCanvas`+тип · `SlotCanvas` · `TransitionPhase` · `CURRENT_PRESET_VERSION` · `computeOffsetY` (**dead-import**: use-slot-matrix:4 импортирует, не вызывает!) — 6 мёртвых + 3 reservation-типа (QuestSlotState/Meta, WordBreakPoint — Phase 4/5) = **Д-2-кандидаты с оговоркой: функции спланированы (тесты как зарезервированный контракт), удалять не 003**

## Потребители (шов к атласам): RehearsalLyrics (главный, PA-5) · WagonTrain MAX_SUB_BLOCK_LINES · BlockScenesModal createSubBlocks (PA-3!) · StylesDeck TRANSITION_PRESETS (PA-5)
## Тип-граф: src/types/ 9 файлов — все живые (1-5 импортёров/файл, таблица Q8) · transition-preset.types: 8/9 внутренние, 1 живой TransitionPreset→data/transition-presets (5 пресетов)

## 🔴 ДРЕЙФЫ (safety-класс)
1. **MAX_SUB_BLOCK_LINES = 6** (utils:17, test:454 подтверждает) vs **tombstone v2.2: «4»** — архив не правим, но живой док должен нести 6
2. **Двойной gap:** DEFAULT 8 (utils) vs GRID_GAP 16 (hook) — «подтверждённый dual» (tombstone сам признаёт)
3. **Tombstone перечисляет несуществующие файлы** (validate-transition-preset.ts, use-slot-canvas.ts) — архив vs факт
4. **measureNextBlock без юнит-тестов** (DOM-dep) — дыра тестового контракта

## Предложение доске (для решения 200/004, не самодеятельность)
**Вариант А: `docs/architecture/slot-matrix.md`** (новый живой док, algorithm-centric) — черновик структуры 7 секций готов у Q8. Tombstone v2.2 остаётся как есть (HISTORICAL, не осквернять правками). 5-7 секций: механизм-карта (эта таблица) → формулы → transition-система (5 пресетов→CSS vars) → тест-контракт 106 → потребители → dead inventory → drifts. **Если GO — текст атласа переезжает в док без переписывания.**

## Итог шкал
+2 474 строки aux (slot-matrix 1 488 + data 530 + types 456) покрыто механизмом-картой → **байты 71→74%**. Единицы 74% без Δ (алгоритмы не MAP-классы 1-4; в предложении MAP-строки для 004 — как и stores, на волне фабрики).

— 003 · PA-6 сдан · 9 артефактов на приёмке · пакет для брата: 06-aux + slot-matrix.md-proposal 🗺
