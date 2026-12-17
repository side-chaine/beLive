# OPERATOR · MICRO-PACK 04 · ОТКАТ PILOT 2 (`subharmonicLift: true`) · 2026-12-17

**От:** 007 · **Кому:** operator (Blind Executor)
**Основание:** OWNER 17.12 ~22:35 — «откат» (после RETEST-01c: на окнах OWNER 1:04/1:20/1:27/1:33/2:01/2:10 видимого выигрыша нет; ledger `RETEST-01c-2026-12-17.md` SHA `3a9b1355…`). Возврат F1 precompute к baseline (как откат P1).
**Repo:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `b44d2b1`. НЕ коммитить; НЕ трогать другие файлы; НЕ менять тесты/конфиги/golden/§4; `F1_ALGORITHM_VERSION` не менять.

## Действие (ровно 1 строка)
В `src/sandbox702/pitchline/f1-precompute.service.ts` строку 50:
```ts
const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false, subharmonicLift: true } as const
```
заменить на:
```ts
const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false } as const
```
**ВНИМАНИЕ (важно):** файл содержит прежние dirty-правки (voice-fix: `f1CacheParams`, `isCurrentReady`, `AnalyzeOptions`, импорты и т.п.) — их **НЕ трогать**, не делать `git checkout`/`git restore` файла, не переписывать файл целиком. Только эта одна замена строки 50. Больше в файле/проекте ничего не менять.

## Проверки (обязательны)
1. `npx tsc --noEmit` → exit 0, 0 ошибок.
2. `npx vitest run src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts src/sandbox702/pitchline/__tests__/f1-source.test.ts src/sandbox702/pitchline/__tests__/options-key.test.ts src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts src/sandbox702/pitchline/__tests__/dev-diagnostics.test.ts src/sandbox702/pitchline/buildContour.test.ts src/sandbox702/pitchline/contract.test.ts src/components/pitchviz/__tests__/voice-render-contract.test.ts src/components/pitchviz/__tests__/whole-voice-bricks.test.tsx src/components/pitchviz/__tests__/f1-own-view.test.ts` → все зелёные (10 файлов; ожидаем 108/108 passed).
3. `grep -n "BASE_PRECOMPUTE_OPTIONS" src/sandbox702/pitchline/f1-precompute.service.ts` → строка 50 без `subharmonicLift`.
4. `git diff --stat -- src/sandbox702/pitchline/f1-precompute.service.ts` и `git diff -- src/sandbox702/pitchline/f1-precompute.service.ts | grep -n "subharmonic\\|BASE_PRECOMPUTE"` → `subharmonicLift` в диффе НЕТ; прежние dirty-строки (f1CacheParams/isCurrentReady/…) на месте; `git status --porcelain -- src/ | wc -l` → **82**; новых файлов нет.
5. НЕ делать: не менять `octaveDipLift` (остаётся false), `octMode` (off), tolerance, `F1_ALGORITHM_VERSION`, `upcoming-notes.ts`/`pitch/*`/тесты/конфиги; не коммитить; полный прогон не запускать.

## Отчёт 007 (≤12 строк)
- diff строки 50 до/после (1 строка);
- tsc (0/ошибки);
- vitest: passed/failed по файлам (ожидаем 10/10, 108/108);
- grep строки 50; `git diff` — subharmonicLift отсутствует, прочие dirty-строки на месте; `src/` porcelain = 82; новых файлов нет;
- отклонения/замечания.
