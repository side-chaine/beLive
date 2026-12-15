# DEFENSE T78 · P4/S8 аудит домена −1 и минимальный гвард (18.11.2026)

**Автор:** 806 · **Заказчик:** CEO_Orch · **Основание:** GO Бро 18.11 на дозащиту после мержа t78 (PR #94).
**Требование S8:** `team-m/REVIEW-GWEN-CORE-PACKAGE-V2-2026-11-18.md:81` — «Правило аудита домена сентинела: 0→−1 ⇒ перечислить потребителей»; вопрос 4 `:54` — «перечислить всех потребителей + 1-строчный гвард»; must-have до лока `:105` — P4-гвард. Риск из `team-m/BRIEF-906-TO-806-RECOMMENDATIONS-2026-11-16.md:106-109`: `computeOffsetY` умножает индекс без охраны; при −1 блок съезжает на `slotStep`.

**База замера:** `origin/main = bc6f11e` (Merge PR #94, t78 влит). Все `file:line` ниже — по дереву `bc6f11e`, **не** по sandbox `bb0fc37`, где `compute-slot-matrix.ts:110` ещё `Math.max(0, …)`.

## 1. Аудит потребителей домена −1

| Потребитель | file:line (main `bc6f11e`) | Что делает с −1 | Статус |
|---|---|---|---|
| Источник домена | `src/slot-matrix/compute-slot-matrix.ts:110` | `Math.max(-1, visibleLineIndices.indexOf(activeLineIndex))` — −1 = «активная строка не в видимом подблоке» | **Обработан осознанно** (t78/009; канон −1, 0 был выбросом) |
| Арифметика layout | `src/slot-matrix/compute-slot-matrix.ts:196-198` | единственный живой вызов `computeOffsetY(activeSlotIndex, …)`; без гварда −1 даёт `+slotStep` | **Гвард P4**: `Math.max(0, activeSlotIndex)` на вызове |
| Умножение в утилите | `src/slot-matrix/slot-matrix.utils.ts:78-85` | `activeSlotY = activeSlotIndex * slotStep`; `offsetY = totalHeight/2 − activeSlotY − lineHeight/2` | **Заглушён на вызове**: живой путь один (`:197`), прямых живых вызовов с −1 нет (остальные — тесты с индексами 0/1/2) |
| Публикация в матрицу | `src/slot-matrix/compute-slot-matrix.ts:210` | записывает `activeSlotIndex: -1` в `SlotMatrix` | **Обработан**: downstream не умножает индекс, поле смысловое |
| Чтение offset | `src/slot-matrix/use-slot-matrix.ts:104`, `:191` | `matrix.offsetY ?? 0`, возврат наружу | **Обработан**: получает уже guards-offset |
| Группа | `src/slot-matrix/use-slot-matrix.ts:150`, `:174` | `Math.max(-1, findIndex(...))` → `SlotGroup.activeSlotIndex` | **Заглушён**: поле сохраняется, живых чтений `.activeSlotIndex` нет; `RehearsalLyrics.tsx:164-172` берёт `activeSlotGroup`, но не этот индекс |
| Compute groups | `src/slot-matrix/compute-slot-groups.ts:105-107`, `:182` | `Math.max(-1, …)` → в группу | **Заглушён**: модуль не импортирован в живой `src` (только `__tests__/slot-groups.test.ts`) |
| Canvas preview | `src/slot-matrix/compute-slot-canvas.ts:204`, `:75-76` | `activeSlotIndex: -1`; canvas явно не берёт `matrix.offsetY` | **Заглушён**: модуль не импортирован в живой `src`; поле не читается |
| Переход к следующему подблоку | `src/components/RehearsalLyrics.tsx:316` | `(activeSubBlock?.subBlockIndex ?? -1) + 1` → 0 | **Обработан**: под `if (nextSub && …)`, в массив не идёт |
| Подсветка сегмента | `src/components/WagonTrain.tsx:307` → `src/components/SubSegmentRow.tsx:62` | `activeSubIdx = -1`; `si === activeSubIdx` — только сравнение | **Обработан**: `arr[-1]` нет |
| Loop store | `src/stores/loop.store.ts:74-75`, `:233` | `subBlocks[sIdx]` | **Вне домена**: индекс из ключа цикла, под guard `&& subBlocks[sIdx]`; от `activeSlotIndex` не зависит |
| Публикатор | `src/components/KaraokeLyricsBoard.tsx:78`, `:93` | `if (activeLineIndex >= 0)`, затем `lines[idx]` | **Обработан**: отрицательный индекс отфильтрован до чтения массива |

Проверка мёртвых модулей: `grep -rn "compute-slot-groups\|compute-slot-canvas" src --include='*.ts' --include='*.tsx' | grep -v __tests__` → **NONE in live src**.

## 2. Минимальный гвард

```diff
--- a/src/slot-matrix/compute-slot-matrix.ts
+++ b/src/slot-matrix/compute-slot-matrix.ts
@@ -194,7 +194,7 @@
  // Центрируем по КОНТЕНТУ, не по ПС
  const offsetY = computeOffsetY(
-   activeSlotIndex, slotStep, lineHeight, contentHeight
+   Math.max(0, activeSlotIndex), slotStep, lineHeight, contentHeight
  );
```

**Одна строка, на вызове.** При −1 offsetY становится равным offset слота `0` вместо сдвинутого на `slotStep`; при `>= 0` выражение тождественно прежнему. Утилита `computeOffsetY` не тронута — не меняем её публичный контракт и не переписываем её тесты. Полный редизайн offsetY — отдельная волна, здесь не делался.

Сравнение с примером 906: `computeOffsetY(-1, 60, 52, 232) = 150` против `90` при `0` (сдвиг `60 = slotStep`). В живом тесте конфиг даёт `slotStep = 48`: без гварда `168` против `120`.

## 3. Red-green гварда

Тест добавлен в `src/slot-matrix/__tests__/slot-matrix.test.ts` (27 строк): кейс «активная строка вне видимого подблока → `activeSlotIndex = -1`», сравнивает `offsetY` с baseline активного слота `0` и с `computeOffsetY(0, …)`.

**До гварда (RED, main `bc6f11e` + тест):**
```
 FAIL  ... > computeSlotMatrix > activeSlotIndex = -1 не сдвигает offsetY на slotStep
AssertionError: expected 168 to be 120 // Object.is equality
 Test Files  1 failed (1)
      Tests  1 failed | 51 passed (52)
```
Полный лог: `/tmp/p4-red-806.log`, exit 1.

**После гварда (GREEN, worktree `s8-p4-guard-806` @ `c5a5315`):**
```
 RUN  v4.1.6 /home/nikit/wt-806-p4-guard
 ✓  app  src/slot-matrix/__tests__/slot-matrix.test.ts (52 tests) 19ms
 ✓  app  src/slot-matrix/__tests__/subblock-map-regression.test.ts (2 tests) 7ms
 ✓  app  src/slot-matrix/__tests__/slot-groups.test.ts (43 tests) 145ms
 ✓  app  src/slot-matrix/__tests__/slot-canvas.test.ts (13 tests) 12ms
 Test Files  4 passed (4)
      Tests  110 passed (110)
```
`tsc --noEmit` → **0**. Полный лог: `/tmp/p4-green-806.log`, exit 0.

## 4. Фиксация и честные оговорки

- Локальный коммит `c5a53157b6c3bf66a9903a28fe9d0e702630d14e` в ветке `s8-p4-guard-806`: 2 файла, `+28/−1` (гвард 1/1, тест 27/0). База `bc6f11e`. `git branch -r --contains c5a5315` → пусто: на origin коммита **нет**.
- Гвард стоит **на вызове**, поэтому защищает текущий единственный живой путь. Если появится второй вызов `computeOffsetY` с `-1`, правило S8 надо применить повторно — это не глобальная охрана утилиты.
- `compute-slot-groups.ts` / `compute-slot-canvas.ts` объявлены «заглушёнными» по признаку «не импортированы в живой src»; если их включат обратно, их `activeSlotIndex = -1` нужно аудировать заново.
- Скрин в песочнице не снимался: визуальная проверка сдвига — отдельный шаг владельца. Доказательство здесь — red-green тест, не GUI.
- Скаут P4 читал sandbox `bb0fc37` (там `Math.max(0, …)`), поэтому его вывод «−1 недостижим» для main неверен: по `bc6f11e` −1 доходит до `:197`. Аудит и правка сделаны по main.

## 5. Границы

Не пушил, не коммитил в main, не трогал рабочее дерево Бро (`bb0fc37`, `sandbox`), staged-индекс (662 записи), ветки `906/lrc-name-split` и АЛЬТ. Создан только локальный worktree и локальная ветка `s8-p4-guard-806`.
