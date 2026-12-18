# 006 · HANG-DIAG-01 · «UI завис, аудио идёт» → React dev `performance.measure` OOM · 2026-12-18

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / OWNER
**Основание:** лог консоли OWNER (18.12, ~18:13:5x, dev `localhost:3000`) + чтение кода `react-dom` 19.2.4 (dev-сборка) + замеры 006 в Playwright.
**Статус:** **FINDING** (механизм подтверждён кодом и логом; OOM-бросок в Playwright не воспроизведён — there только рост).

## 1. Что случилось по логу

```
Uncaught DataCloneError: Failed to execute 'measure' on 'Performance': Data cannot be cloned, out of memory.
    at logComponentRender (react-dom_client.js?v=c5896bb9:3182:623)
    at commitPassiveMountOnFiber (...) ← recursivelyTraversePassiveMountEffects ...
Uncaught Error: Should not already be working.
    at performWorkOnRoot (...) ← performSyncWorkOnRoot ← flushSyncWorkAcrossRoots_impl ← processRootScheduleInMicrotask ← ... MessagePort.performWorkUntilDeadline
```
После этих двух ошибок `[PS Travel] Trigger fired ...` продолжает логироваться — **audio и таймеры живы, React-дерево — нет**.

## 2. Механизм (по коду react-dom 19.2.4 dev)

1. `react-dom-client.development.js:23441` — `createFiberRoot`: `tag |= ProfileMode;` (**в dev-сборке root всегда ProfileMode**).
2. `:4096` `logComponentRender(...)`: на коммит (passive mount; вызовы 15469/15497/15812/15937, условие `(fiber.mode & ProfileMode) !== NoMode`) для компонента с изменившимися props строит `properties` (`addObjectDiffToProperties` 3957 / `addValueToProperties` 3789) и вызывает `performance.measure("\u200b"+name, reusableComponentOptions)`, где `detail.devtools.properties = properties` (4129–4161).
3. `performance.measure` с `detail` делает structured clone detail. При нехватке памяти рендерера Chrome бросает `DataCloneError: Data cannot be cloned, out of memory`.
4. Исключение вылетает из passive-эффекта (`commitPassiveMountOnFiber`) → внутреннее состояние React (`executionContext`) повреждено → следующий flushSync даёт `Should not already be working.` → **React root мёртв**: перерисовки не идут, UI заморожен.
5. Аудио (Web Audio / WASM `HybridPipelineService` + `StretchInstance`) и `[PS Travel]` — вне React → **звук продолжает идти**, консольные логи идут → «завис, но аудио идёт». Лечение — только перезагрузка (root сломан).

## 3. Замеры (006, Playwright, dev localhost:3000, 18.12)

- `performance.getEntriesByType('measure')`: после загрузки (welcome) — **42**; после импорта Hurt + открытия — **1784**; за 15 с воспроизведения — **+161 (~10.7/с)**. Топ имён (последние 5000): `Update` 939, `PitchCanvas` **712**, `Update Blocked` 57, `Mount` 49, `SubSegmentRow` 40, `LoopRuler` 40, `PortPanel` 29, `NB` 24. (detail есть: `detail.devtools.properties` — массив пар; запись с нулевым пробелом в имени = компонентный measure.)
- Heap dev-сессии (ранее, 18.12): 30 МБ старт → 290 МБ (импорт) → **пик 1092 МБ** (6 треков) → после оседания ~700 МБ (не возвращается к 200).
- В **production**-сборке (`react-dom-client.production`) `logComponentRender`/`ProfileMode` отсутствуют → этот путь смерти UI в prod-сборке невозможен.

## 4. Сопоставление

Аналогичный инцидент openwork (React 19, ровно этот лог `DataCloneError ... at logComponentRender`): причина — measure-записи перф-инструментации переполняют performance timeline при частых коммитах; фикс — отключение/opt-in профилировочных зон. У нас `<Profiler>` в `src` нет, но в React 19 dev `ProfileMode` включён всегда — тем важнее не жить в dev-сборке длинными сессиями и снижать частоту коммитов/память.

## 5. Вывод (FINDING)

Первопричина «завис UI, но аудио идёт» = **OOM при structured clone `detail` в dev-only `performance.measure` (`logComponentRender`) → исключение в passive-эффекте → React root мёртв**. Память в dev-сессии реально растёт (до ~1.09 ГБ JS heap + WASM stems/PCM); усилители — частые React-коммиты (`Update`/`PitchCanvas`) и бессрочные кэши (`pcmCache`, `vocalsFrameCache` в `src/sandbox702/upcoming-notes.ts`: `clearDecodedCache`/`clearVocalsFramesCache` в `src` никто не вызывает).

## 6. Рекомендации

1. **Быстрый обход:** длинные сессии — в **production-сборке** (`vite build` + preview/static) — `logComponentRender`/`measure` нет → этот класс зависаний уйдёт (память всё равно чистить).
2. **Проверка у себя (dev):** `performance.getEntriesByType('measure').length` растёт на тысячи за сессию + `performance.memory.usedJSHeapSize` растёт → подтверждение.
3. **dev-хак (не проверялся):** периодически `performance.clearMeasures()` в консоли — если помогает, measure-гипотеза подтверждена.
4. **Настоящее лечение (после GO, оператор):** (a) снизить частоту React-коммитов при воспроизведении (PitchCanvas/транспорт — canvas/rAF/refs без setState 60 Гц); (b) очистка кэшей PCM/кадров при смене трека; (c) heap-профиль dev-сессии для остальных источников роста.

**Не проверено:** точный размер detail/properties в момент падения (в лог не попал); сам DataCloneError в Playwright не воспроизведён (только рост measure/памяти); prod-сборку в этом расследовании не проверял.

— 006 · 2026-12-18 · HANG-DIAG-01 · FINDING
