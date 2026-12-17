# OPERATOR · MICRO-PACK 02 · REVERT PILOT P1 (render-only) · 2026-12-17

**От:** 007 · **Основание:** OWNER RETEST-01 feedback (~20:xx): пилот P1 — **`worsened`** (лишние тонкие линии/«пыль» на полотне; «лишние линии нужно убрать»); 006-леджер `RETEST-01-2026-12-17.md` §6; OWNER GO 19:00 «идём с тестами».
**Repo:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `c83c4ee`, dirty 465. НЕ коммитить; НЕ трогать другие файлы/конфиги; **не откатывать чужие dirty-изменения** (в файлах есть прежние правки voice fix и др. — удалить только то, что вставил MICRO-PACK 01).
**Цель:** убрать пилот P1 (тонкие штрихи) полностью и вернуть `src/` к состоянию до пилота (porcelain 82).

## Действия (точно; НЕ git checkout — дерево dirty)
1) `src/components/pitchviz/core.ts` — **удалить функцию `unnotedSegments` целиком** (блок от `export function unnotedSegments(contour: {` до его закрывающей `}` — ~строки 303–321; включая возможный комментарий над ней, который относится только к ней). Ничего больше в файле не менять.
2) `src/components/pitchviz/PitchCanvas.tsx` — **убрать `unnotedSegments` из импорта** из `'./core'` (из списка `{ ... unnotedSegments ... }`); **удалить вставленный блок в `paintF1Reference`**: комментарий `// Короткие voiced-сегменты без ноты: тонкий штрих (pilot v1, render-only).`, установку `ctx.strokeStyle = 'rgba(96,165,250,0.35)'` / `ctx.lineWidth = 1.5` / `ctx.lineCap = 'round'` / `ctx.setLineDash([])` и весь цикл `for (const seg of unnotedSegments(input.contour)) { ... }` (до строки перед `// Сквозной счёт коридора`/corridor diagnostics). Другие циклы, `drawnRef`, диагностику не трогать; ничего не восстанавливать сверх удаления вставленного.
3) **Удалить** новый файл `src/components/pitchviz/__tests__/f1-fragments.test.ts` (он был добавлен MICRO-PACK 01; удалить с диска).
4) Проверки (обязательны):
   - `grep -rn "unnotedSegments" src/` → **0 совпадений** (если где-то осталось — удалить); `grep -rn "f1-fragments" src/` → 0;
   - `npx tsc --noEmit` → 0 ошибок (exit 0);
   - `npx vitest run src/components/pitchviz/__tests__/voice-render-contract.test.ts src/components/pitchviz/__tests__/whole-voice-bricks.test.tsx src/components/pitchviz/__tests__/f1-own-view.test.ts src/sandbox702/pitchline/buildContour.test.ts src/sandbox702/pitchline/contract.test.ts src/sandbox702/pitchline/__tests__/f1-source.test.ts src/sandbox702/pitchline/__tests__/options-key.test.ts` → все зелёные (7 файлов; ожидаем 81 тест passed — без f1-fragments);
   - `git status --porcelain -- src/ | wc -l` → должно снова стать **82** (было 83 с новым тестом); `git status --porcelain -- src/components/pitchviz/__tests__/f1-fragments.test.ts` → пусто;
   - `git status --porcelain -- src/` — не должно появиться новых имён файлов сверх прежних 82 (только прежние dirty; core.ts/PitchCanvas.tsx остаются modified из-за прежних правок).
5) НЕ делать: не менять другие файлы/тесты/конфиги; не коммитить; не запускать полный прогон.

## Отчёт 007 (≤15 строк)
- Подтверждение: `unnotedSegments` удалён (core.ts), импорт+цикл удалены (PitchCanvas.tsx), `f1-fragments.test.ts` удалён;
- grep 0; tsc exit 0; vitest: 7 файлов, passed/failed; `src` porcelain = 82; diff-stat (какие файлы затронуты);
- отклонения/замечания (честно).
