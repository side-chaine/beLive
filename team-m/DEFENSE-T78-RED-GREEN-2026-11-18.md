# DEFENSE T78 · S7 red-green доказательство (18.11.2026)

**Автор:** 806 · **Заказчик:** CEO_Orch · **Основание:** GO Бро 18.11 на дозащиту после мержа t78 (PR #94).
**Требование S7:** `team-m/REVIEW-GWEN-CORE-PACKAGE-V2-2026-11-18.md:80` — «Red-green доказательство для t78: тест падает на `origin/main` без фикса»; волна 1, до пуша. Уточнение `:55`: «тест обязан падать на `origin/main` без фикса». Волна 1 GO `:93`: «t78 + гвард P4 (S8) + red-green (S7)» при условии «тест падает на родителе».

## 1. Что проверялось

Регресс-тест t78 `src/slot-matrix/__tests__/subblock-map-regression.test.ts` (48 строк, blob `56d9932c7d7bcd3a51389752b29524022e0f2c21`) проверяет, что индекс активного подблока указывает в тот же массив `subBlocksOf`, по которому строится сетка: паттерн `[a,b,c,a,b,c,x,y,z]` даёт smart-сетку `[6,3]`, legacy `createSubBlocks` — `[4,5]`; активная строка `4` обязана лежать в подблоке `0`.

**Метод:** отдельный worktree от **родителя** `b52e542` (до PR #94), в который добавлен **только** файл теста — без правок `compute-slot-matrix.ts` и `block-utils.ts`. Затем тот же самый тест прогоняется на залитом `bc6f11e` (PR #94, фикс t78 в main).

## 2. Живые SHA замеров

| Замер | Worktree | HEAD (SHA) | Код `compute-slot-matrix.ts:110` | Результат |
|---|---|---|---|---|
| **RED** (родитель) | `/home/nikit/wt-806-s7-red` | `b3996f04db7e08b7a4f5bcb5c3077a1f8fe7f971` (ветка `s7-redgreen-parent`, parent `b52e542`) | `Math.max(0, …)` | 2 теста **упали**, exit 1 |
| **GREEN** (main) | `/home/nikit/wt-806-s7-green` | `bc6f11ec729277c9aed483b5d32844949ff705b0` (detached, `Merge pull request #94`) | `Math.max(-1, …)` | 2 теста **прошли**, exit 0 |

База: `b52e542` = `Merge pull request #93 from side-chaine/hotfix/a6-team-m-untrack-2026-11-17`; `origin/main` на момент замера = `bc6f11e`. `git branch -r --contains 43a5583` → `origin/main`, `origin/806/subblock-map-fix` (фикс в main, PR #94).

Diff фикса между замерами ровно по двум файлам: `git diff --numstat b52e542..bc6f11e -- src/slot-matrix/compute-slot-matrix.ts src/utils/block-utils.ts` → `1 1` и `2 1`.

## 3. Команды (воспроизводимо)

```bash
# RED: родитель + только тест
cd /home/nikit/projects/beLive
git worktree add -b s7-redgreen-parent /home/nikit/wt-806-s7-red b52e542
ln -s /home/nikit/projects/beLive/node_modules /home/nikit/wt-806-s7-red/node_modules
cp /home/nikit/wt-806-mapfix/src/slot-matrix/__tests__/subblock-map-regression.test.ts \
   /home/nikit/wt-806-s7-red/src/slot-matrix/__tests__/
cd /home/nikit/wt-806-s7-red
git add src/slot-matrix/__tests__/subblock-map-regression.test.ts
git commit -m 'test(slot-matrix): S7 red-green — only regression test on parent b52e542'
./node_modules/.bin/vitest run src/slot-matrix/__tests__/subblock-map-regression.test.ts

# GREEN: залитый main, тот же тест (уже в дереве)
cd /home/nikit/projects/beLive
git worktree add --detach /home/nikit/wt-806-s7-green bc6f11e
ln -s /home/nikit/projects/beLive/node_modules /home/nikit/wt-806-s7-green/node_modules
cd /home/nikit/wt-806-s7-green
./node_modules/.bin/vitest run src/slot-matrix/__tests__/subblock-map-regression.test.ts

# Идентичность теста во всех трёх местах
git hash-object src/slot-matrix/__tests__/subblock-map-regression.test.ts
```

Blob-хэш теста совпал во всех трёх деревьях — `red`, `green` и источник `43a5583`: `56d9932c7d7bcd3a51389752b29524022e0f2c21`. Код теста **не правился**.

## 4. Дословный вывод RED (exit 1)

```
 RUN  v4.1.6 /home/nikit/wt-806-s7-red

 ❯  app  src/slot-matrix/__tests__/subblock-map-regression.test.ts (2 tests | 2 failed) 12ms
     × активная строка → индекс подблока в МАССИВЕ subBlocksOf 7ms
     × активный подблок не уезжает на предыдущий: только свои lineIndices 3ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL   app  src/slot-matrix/__tests__/subblock-map-regression.test.ts > REGRESSION: activeSubIdx индексирует массив subBlocksOf > активная строка → индекс подблока в МАССИВЕ subBlocksOf
AssertionError: expected [ 6, 7, 8 ] to include 4
 ❯ src/slot-matrix/__tests__/subblock-map-regression.test.ts:28:35
     28|     expect(grid[idx].lineIndices).toContain(activeLine);
       |                                   ^

 FAIL   app  src/slot-matrix/__tests__/subblock-map-regression.test.ts > REGRESSION: activeSubIdx индексирует массив subBlocksOf > активный подблок не уезжает на предыдущий: только свои lineIndices
AssertionError: expected 1 not to be 1 // Object.is equality
 ❯ src/slot-matrix/__tests__/subblock-map-regression.test.ts:41:27
     41|     expect(legacyIdx).not.toBe(idx);
       |                           ^

 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  15:58:35
   Duration  1.42s (transform 103ms, setup 42ms, import 84ms, tests 12ms, environment 1.08s)
```

Ключевая строка `expected [ 6, 7, 8 ] to include 4` — ровно тот баг «подсветка уезжает на previous block», который описал владелец по первому Unforgiven (Outro → Chorus3).

## 5. Дословный вывод GREEN (exit 0)

```
 RUN  v4.1.6 /home/nikit/wt-806-s7-green

 ✓  app  src/slot-matrix/__tests__/subblock-map-regression.test.ts (2 tests) 7ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  15:58:37
   Duration  764ms (transform 128ms, setup 37ms, import 116ms, tests 7ms, environment 477ms)
```

## 6. Честные оговорки

- **Red воспроизведён вживую**, не смоделирован: 2 падения на родителе, 2 прохода на main, один и тот же blob теста.
- В выводе обоих прогонов есть шум `vite-tsconfig-paths` / `TSConfckParseError` по `seo/tsconfig.json` (`astro/tsconfigs/strict` не резолвится в symlink-среде worktree). Он предшествует `RUN` и **не влияет** на результат: тесты запустились и дали детерминированный red/green. Полные логи (129 и 100 строк) сохранены в `/tmp/s7-red-806.log` и `/tmp/s7-green-806.log`; выше приведены дословные блоки `RUN` → `Duration`.
- red-коммит `b3996f0` — **локальный**, в ветке `s7-redgreen-parent`, на origin нет. Замер green сделан в detached worktree от `bc6f11e` — рабочее дерево Бро (`bb0fc37`, `sandbox`) не тронуто.
- S8 (аудит домена `-1` и гвард) — отдельная задача t4, этим отчётом не закрывается.

## 7. Границы

Не пушил, не коммитил в main, не менял код теста, не трогал staged-индекс (662 записи), не трогал ветки `906/lrc-name-split` и АЛЬТ. Созданы только локальные worktree и локальная ветка `s7-redgreen-parent` ради воспроизводимого red-замера.
