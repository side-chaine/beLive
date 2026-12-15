# PITCH · PHASE 4 CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **Ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**OWNER GO + CEO GO:** Phase 4 = T4.1 и T4.2. **T4.3 (Phase 5), T3.3, TB.1, Phase 5 не открывались.**
**Режим:** код только по T4.1/T4.2; commit/push НЕ выполнялись.
**Прежние CHECKLOG:** Phase 1 `33dc414d…` (+fix `9cb2325e…`), Phase 2 `8c68b846…` (+fix `344d6951…`), Phase 3 `9790f6c0…` — не изменялись.

## 1. Задачи

| задача | статус | кратко |
|---|---|---|
| T4.1 Session Viewport API | **DONE (unit)** | пассивный `session-viewport.ts` (замыкание, без React/RAF/таймеров); RehearsalRail владеет им; Canvas внутри своего RAF зовёт `tick(now)` и читает `getWindow()`; Fullscreen запрашивает режим, span не считает; сброс только по track/session |
| T4.2 focusAt pin | **DONE (unit)** | `focusAt/clearPin/isPinned`; t в 0.4 ширины; pin > follow; переживает `setSurface`/`requestMode`; снимается `clearPin()` или `reset()`; `closeSurface()` pin не трогает; `onFocus(t)` доводит t до API |
| T4.3 Explicit parity | **NOT DONE** | Phase 5, после T5.1 |
| T3.3 Diagnostics | **NOT DONE** | нужен отдельный OWNER GO |
| TB.1 Temporal VERIFIED | **NOT DONE** | BLOCKED |

## 2. Файлы и blob SHA

| файл | blob | что |
|---|---|---|
| `src/components/RehearsalRail.tsx` | `659f11edccd3082aa09350133868a543920ff210` | владелец viewport, `onFocus(t)` |
| `src/components/pitchviz/PitchCanvas.tsx` | `4276d2bb58943b03bf2acef1932381856b1332da` | tick/getWindow, presentation-range |
| `src/components/pitchviz/PitchFullscreen.tsx` | `391dc46329c4ca5c1bfee1574b9fbd8bb9efbf6b` | requestMode, без span |
| `src/components/pitchviz/session-viewport.ts` (new) | `195ae0b844e0eeddc3ad100f873f956ae4c15508` | API окна/pin |
| `src/components/pitchviz/__tests__/session-viewport.test.ts` (new) | `916036820c1f8c3759c1a0eafa2eaf8a31f4fb32` | 12 тестов |

## 3. Тесты

| прогон | результат |
|---|---|
| `session-viewport.test.ts` | **12/12 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **58 файлов / 434 теста passed** |

## 4. TypeScript

`npx tsc --noEmit` → **exit 0**, 0 ошибок (проверено 007 после T4.1-коррекции и T4.2).

## 5. Protected zones

`git status --porcelain -- src/audio/engine-v3 src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/card-params.ts src/sandbox702/pitch/config.ts` → **пусто (0 файлов)**. R2-пороги, pitch-алгоритмы, FROZEN не менялись; `r2.test.ts` 11/11 в broad-прогоне.

## 6. HEAD и коммиты

`git log --oneline -1` → `d4b3ade`. Новых коммитов нет; push не выполнялся.

## 7. Дельта грязного дерева

- После Phase 3: **436**.
- Сейчас: **438** (+2 = `session-viewport.ts`, `session-viewport.test.ts`; правки `RehearsalRail/PitchCanvas/PitchFullscreen` были в грязном наборе).
- Посторонние файлы не тронуты.

## 8. Честные ограничения

- **Runtime viewport parity НЕ выполнялась** (T3.3 вне scope) → **NOT-RUN**. Gate D закрыт unit-тестами политики окна и code review, не runtime.
- Pin проверен unit-тестами, не браузером.
- Зрительная проверка Compact ↔ Fullscreen не выполнялась.
- T4.1-коррекция: `referenceRange` теперь из presentation-слоя (`PitchCanvas.tsx:411`), найденный 007 дефект того же класса, что T2.4 blocker.

## 9. Рекомендация

**PROCEED TO REVIEW**: Phase 4 (T4.1, T4.2) применена, tsc 0, broad 58/434, protected zones чисты. Передать 702_1 READ-ONLY review. Phase 5 не открывать.

## Одна строка

**Phase 4 (T4.1–T4.2) применена: tsc 0, 58 файлов/434 теста, FROZEN 0, 5 файлов (3 M + 2 new), HEAD d4b3ade без коммитов; runtime viewport parity NOT-RUN (T3.3 запрещён).**

— 007 / Пич_о, 2026-12-13
