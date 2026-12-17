# OPERATOR · MICRO-PACK 03 · PILOT 2 (BP-01/02) · ВКЛЮЧИТЬ `subharmonicLift: true` В F1 PRECOMPUTE · 2026-12-17

**От:** 007 (по кандидату из 006 `LEVERS-SWEEP-2026-12-17.md`, SHA `c8442624…`; A-регресс `88fdcbcd…`) · **Кому:** operator (Blind Executor)
**Основание:** OWNER GO 17.12 ~21:55 («Go») — exploratory pilot 2 по кандидату `subharmonicLift: true`; 006 подготовит RETEST-01c; OWNER ретестит те же треки.
**Repo:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `c83c4ee`, dirty 465 / `src/` 82. НЕ коммитить; НЕ трогать другие файлы; НЕ менять тесты/конфиги; `F1_ALGORITHM_VERSION` НЕ менять (пилот); golden/§4/подписанные артефакты не трогать.

## Действие (ровно 1 строка)
1) В `src/sandbox702/pitchline/f1-precompute.service.ts` изменить строку:
```ts
const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false } as const
```
на:
```ts
const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false, subharmonicLift: true } as const
```
(ровно это; больше в файле/проекте НИЧЕГО не менять; существующий `opts: AnalyzeOptions = { ...BASE_PRECOMPUTE_OPTIONS, octMode }` пробрасывает `subharmonicLift: true` в `ensureF1Source` → `analyzeVocalsFrames` opts → `evidencePass` → `subharmonicLift`; `optionsKey` станет с `sub1:`; кэши ключуются по optionsKey — проверять/чистить не нужно; это сделает 006 в тестах).

## Проверки (обязательны)
1. `npx tsc --noEmit` → 0 ошибок (exit 0).
2. `npx vitest run src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts src/sandbox702/pitchline/__tests__/f1-source.test.ts src/sandbox702/pitchline/__tests__/options-key.test.ts src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts src/sandbox702/pitchline/__tests__/dev-diagnostics.test.ts src/sandbox702/pitchline/buildContour.test.ts src/sandbox702/pitchline/contract.test.ts src/components/pitchviz/__tests__/voice-render-contract.test.ts src/components/pitchviz/__tests__/whole-voice-bricks.test.tsx src/components/pitchviz/__tests__/f1-own-view.test.ts` → все зелёные (10 файлов). Если какой-то тест ожидает старую строку optionsKey и падает — **НЕ править тест**, доложить 007 (это будет условием для 006/регресс-гейта).
3. `git diff -- src/sandbox702/pitchline/f1-precompute.service.ts` — должен быть ровно 1 изменённая строка (возможно + прежние dirty-строки, если файл был dirty до; мы его не трогали — ожидаем только нашу 1 строку); `git status --porcelain -- src/ | wc -l` — 82 (не должно стать 83; новых файлов нет); `grep -n "BASE_PRECOMPUTE_OPTIONS" src/sandbox702/pitchline/f1-precompute.service.ts`.
4. НЕ делать: не менять другие опции (`octaveDipLift` остаётся false; `octMode` off; `tolerance` не трогать), не менять `F1_ALGORITHM_VERSION`, не трогать `src/sandbox702/upcoming-notes.ts`/`pitch/*`/тесты/конфиги; не коммитить; не запускать полный прогон.

## Отчёт 007 (≤15 строк)
- Подтверждение 1 строки (diff до/после);
- tsc (0/ошибки);
- vitest: список файлов, passed/failed (если падение — точный тест/сообщение, БЕЗ правок);
- `git status`/`src` porcelain = 82; новые файлы — нет;
- отклонения/замечания.
