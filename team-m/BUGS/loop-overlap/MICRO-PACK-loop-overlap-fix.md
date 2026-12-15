# MICRO-PACK · loop-overlap-fix (вариант А)

Оператору: применить `MICRO-PACK-loop-overlap-fix.patch` (`git apply`), прогнать гейты, отдать отчёт.

## Суть
Нижняя (и верхняя) луп-граница позиционировалась от `slot.y` матрицы (`RehearsalLyrics.tsx:915`), а grid-ряд при переносе строки растёт (`minmax(52px, auto)` → 104px). Матрица про перенос не знает → граница на 1 lineHeight выше (промах 54px). Фикс: граница — **внутри** строки, `bottom:-2px` / `top:-2px`, позиция следует за фактической высотой DOM-строки. Матрица НЕ трогается.

## Что меняется (2 файла)

### `src/components/RehearsalLyrics.tsx`
- `:673` — drag-хендлер: контейнер ищем `closest('[data-slot-container="true"]')` вместо `parentElement` (граница переехала внутрь `.line`, parent теперь строка, а не контейнер). Логика hit-test не тронута.
- `:870` — на `.line` добавлены `data-loop-start` / `data-loop-end`.
- `:891` — граница рендерится **внутри** `.line` (после контента слова): `top:-2` (start) / `bottom:-2` (end).
- удалён старый блок «Loop boundary rendering with slot.y positioning» (`~:895-921`). Блок стрелок (invisible boundary) остаётся.

### `src/components/RehearsalLyrics.module.css`
- `:95` — мёртвые правила `[data-loop-start/end]` (border+padding) заменены на `position: relative; justify-self: stretch;`. `justify-self: stretch` нужен, чтобы граница осталась **на всю ширину** (трек полный, строки центрованы `justify-items: center`).
- `:311`, `:325`, `:672`, `:687` — селектор `.slotContainer > .loopBoundary` → `.slotMatrixActive .line > .loopBoundary` (base `.loopBoundary` для legacy-пути не тронут).

## Гейты (уже прогнаны на этом патче)
- `tsc --noEmit`: **181 → 181** (новых ошибок нет, diff ошибок пуст).
- `vitest run`: **886 passed / 74 файлов**.
- `git apply --check`: OK.

## Применить
```bash
git apply team-m/BUGS/loop-overlap/MICRO-PACK-loop-overlap-fix.patch
npm run typecheck   # 181 (не выше)
npx vitest run      # 886/886
```

## Проверить после фикса (скринами)
1. Verse 1 (перенос «…awful things / you put me through») — нижняя граница под последней визуальной строкой, зазор 2–6px.
2. Chorus 1 (без переноса) — без изменений, граница на всю ширину.
3. `fontScale` 0.8/1.2 — граница держится (запасная причина закрыта тем же механизмом).
4. drag границы через перенесённую строку — попадает в нужный `lineIndex`.
5. ресайз так, чтобы строка переносилась/переставала — граница следует.

## НЕ трогать
- слот-матрицу: `compute-slot-matrix.ts:88-107`, `slot-matrix.utils.ts:50-65`, `use-slot-matrix.ts`.
- legacy-путь границ (`RehearsalLyrics.tsx:943+`) и его CSS.
