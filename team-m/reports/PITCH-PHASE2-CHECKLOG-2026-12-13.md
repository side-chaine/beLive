# PITCH · PHASE 2 CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **Ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**OWNER GO:** Phase 2 (T2.1–T2.4) под существующим GO; Phase 3 / T3.3 / TB.1 не открывались.
**Режим:** код только по T2.1–T2.4; commit/push НЕ выполнялись.
**Ссылка на Phase 1:** `PITCH-PHASE1-CHECKLOG-2026-12-13.md` (`33dc414d…`) + `PITCH-PHASE1-CHECKLOG-FIX-2026-12-13.md` (`9cb2325e…`).

## 1. Задачи

| задача | статус | кратко |
|---|---|---|
| T2.3 Presentation Resolver | **DONE (unit)** | типы в `contract.ts`, `resolvePresentation` в `RehearsalRail` (таблица §1.3), `temporalCompatibility='PROVISIONAL'` единственный источник, prop проведён в compact и оба fullscreen |
| T2.1 Независимые painter'ы | **DONE (unit), runtime NOT-RUN** | F1 рисуется по собственному `f1OwnView` даже без payload (TDZ-safe через hoisted function), voice-слой независим (`paintVoiceLayer`), выбор ветки по `presentationMode` |
| T2.2 Цвета | **DONE** | F1/Reference `#FFB020` + amber fill `rgba(255,176,32,0.13)`; Voice `#60A5FA` не тронут |
| T2.4 Blind provenance | **DONE (unit), runtime NOT-RUN** | `presentation?: {ref, voice}` в `PitchVizData`; чистая `toPresentation()` переносит blind из ref в voice по происхождению; `store.ref` и legacy-поля не меняются; Canvas читает presentation-слои |

## 2. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `3f06f0e19b5e616068185a810d153a9c428ffb15` |
| `src/components/pitchviz/PitchCanvas.tsx` | `c3d82fadf7e4ac1403214ac3c7b888237aaf41f3` |
| `src/components/pitchviz/PitchFullscreen.tsx` | `e005f4ccb1dabb3a116a128809ac09603a3dc10f` |
| `src/components/pitchviz/contract.ts` | `7af2122aae61729e18a3404484878701bedbfc3c` |
| `src/components/pitchviz/useLivePitchFeed.ts` | `f48739055f36fb83ca5203c98099c6f0c24b836d` |
| `src/sandbox702/pitch/pitchviz.ts` (B2) | `a98f8b327fd06ad182f94f6965417864a82dd006` |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` (R-2b) | `2a2fd5a9994bdd51727ba943a23c3eb4bb6bd6a7` |
| `src/components/pitchviz/__tests__/blind-provenance.test.ts` (new) | `fdbd07725bb77fe21ad2f44de7e475d052a9f4a5` |
| `src/components/pitchviz/__tests__/f1-own-view.test.ts` (new) | `cf04732bf383654476ed4542173a0e441ca0f624` |
| `src/components/pitchviz/__tests__/presentation-resolver.test.ts` (new) | `bc991b17214ca45b08c927edde104ea526ab3772` |
| `src/stores/__tests__/pitchViz.store.test.ts` (new, из фикса B2) | `7a7c10aebc9a379c962ba074561503cb8e176a90` |

Точный diff: `git diff` по tracked-файлам выше; новые тесты — untracked (полный текст в рабочем дереве).

## 3. Тесты

| прогон | команда | результат |
|---|---|---|
| presentation | `npx vitest run src/components/pitchviz/__tests__/presentation-resolver.test.ts` | **12/12 passed** |
| f1 own view | `npx vitest run src/components/pitchviz/__tests__/f1-own-view.test.ts` | **3/3 passed** |
| blind provenance | `npx vitest run src/components/pitchviz/__tests__/blind-provenance.test.ts` | **5/5 passed** |
| store (фикс B2) | `npx vitest run src/stores/__tests__/pitchViz.store.test.ts` | **5/5 passed** |
| broad | `npx vitest run src/sandbox702/pitchline/__tests__ src/components/pitchviz/__tests__ src/stores/__tests__ src/sandbox702/pitch/__tests__ src/sandbox702/__tests__/r2.test.ts src/sandbox702/__tests__/pitch-p1-bench.test.ts` | **55 файлов / 404 теста passed** |

## 4. tsc

`npx tsc --noEmit` → **exit 0**, 0 ошибок (проверено 007 после всех пакетов).

## 5. Protected zones

`git status --porcelain -- src/audio/engine-v3 src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/card-params.ts src/sandbox702/pitch/config.ts` → **пусто (0 файлов)**.
R2-пороги, pitch-алгоритмы/пороги, FROZEN, engine-v3 не менялись; `r2.test.ts` 11/11 в broad-прогоне.

## 6. HEAD и отсутствие коммитов

`git log --oneline -1` → `d4b3ade pitch: publish current engine snapshot for CEO review`. Новых коммитов нет; push не выполнялся.

## 7. Дельта грязного дерева

- До Phase 1 (pre-flight): **419** записей.
- Сейчас: **434** записей.
- Дельта **+15** = ровно артефакты Phase 1/2: Phase 1 `7` (6 M + 1 new test) + `pitch/pitchviz.ts` + `pitch/__tests__/pitchviz.test.ts` + Phase 2 `4` M (`RehearsalRail`, `PitchCanvas`, `PitchFullscreen`, `contract`, `useLivePitchFeed` = 5 M) + 4 new tests. Посторонние 419 не тронуты.

## 8. Честные ограничения

- **Runtime/визуальная приёмка T2.1/T2.4 НЕ выполнялась** (gate A → RUNTIME_REQUIRED; T3.3 вне scope) → NOT-RUN.
- F1-only-отрисовка проверена unit-тестом `f1OwnView` и структурой кода, но не глазами в браузере.
- FTI browser octave остаётся `MISSING`.
- `presentation`-путь не влияет на legacy-потребителей (`store.ref` не меняется); проверено unit-тестами, не браузером.

## 9. Рекомендация

**PROCEED TO REVIEW**: Phase 2 применена, все тесты и tsc зелёные, protected zones чисты. Передать 702_1 на независимый READ-ONLY review по T2.1–T2.4. Phase 3 не открывать.

## Одна строка

**Phase 2 (T2.1–T2.4) применена: tsc 0, 55 файлов/404 теста, FROZEN 0, 11 файлов (7 M + 4 новых теста), HEAD d4b3ade без коммитов; runtime-приёмка painter'ов NOT-RUN.**

— 007 / Пич_о, 2026-12-13
