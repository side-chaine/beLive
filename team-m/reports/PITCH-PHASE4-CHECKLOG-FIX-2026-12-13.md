# PITCH · PHASE 4 · T4.2 FIX CHECKLOG ADDENDUM · 2026-12-13

**Причина:** CEO GO только на T4.2 FIX (порядок `onFocus` и действенность pin после переключения в practice).
**Исходный Phase 4 CHECKLOG НЕ переписан.**
**Режим:** узкий фикс; commit/push НЕ выполнялись. Phase 5 BLOCKED.

## 1. Исходный CHECKLOG

`team-m/reports/PITCH-PHASE4-CHECKLOG-2026-12-13.md`
SHA-256 `1733c3a6a0a8908fd89b26c6c41f13063f06440c95f5624c041b4c0b8041d046` (не изменён).

## 2. Этот addendum

`team-m/reports/PITCH-PHASE4-CHECKLOG-FIX-2026-12-13.md`
SHA-256 — в отчёте 007 после записи.

## 3. Что исправлено

1. **Порядок `onFocus`** в обоих обработчиках `RehearsalRail.tsx` (wholeSong и practiceFullscreen):
```ts
onFocus={(t) => {
  viewportRef.current?.focusAt(t)
  viewportRef.current?.requestMode('practice', 'line')
  closeSurface()
  setLevel('line')
}}
```
2. **Действенность pin:** `session-viewport.ts` в `tick` при активном pin делает `view = next` (снап), иначе прежняя экспонента. Обычный follow не изменён; вертикальный hold и voice-fallback не тронуты.
3. **Тест:** `focusAt in whole mode becomes effective after switching to practice` (whole → focusAt(10) → requestMode practice → tick → `isPinned()` true, окно `[6.8, 14.8]`).

## 4. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `5f43f1bd6fba94922b505bbd8751c9d8884c84bf` |
| `src/components/pitchviz/session-viewport.ts` | `140723deaa93f922e294839dd54a732556acb11e` |
| `src/components/pitchviz/__tests__/session-viewport.test.ts` | `55a159957dfc6b0a99821ebf16f74d99d5a95002` |

## 5. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0**, 0 ошибок |
| `session-viewport.test.ts` | **13/13 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **58 файлов / 435 тестов passed** |

## 6. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. T4.1-код вне участка не менялся; `notes.ts` не тронут; текст теста не подгонялся.

## 7. HEAD и dirty

HEAD `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`; dirty **438** (без новых файлов: правки в уже грязных/untracked файлах Phase 4). Коммитов и push нет.

## 8. Честные ограничения

- **Runtime viewport parity:** NOT-RUN (T3.3 вне scope).
- Pin проверен unit-тестами и снап-семантикой, не в браузере.
- Полный UI playback/render не проверялся.

## Одна строка

**T4.2 FIX применён: onFocus-порядок focusAt → requestMode(practice) → closeSurface → setLevel; pin снапит окно; tsc 0, 13/13, broad 58 файлов/435 тестов, protected 0; runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
