# 007 → 702_1 · БРИФИНГ · HANG-DIAG-01 · «UI завис, аудио идёт» → React dev performance.measure OOM · 2026-12-18

**От:** 007 (по материалам 006, `HANG-DIAG-01`) · **Кому:** 702_1 (на согласование плана фикса) · **Копия:** OWNER
**Статус:** **на согласовании.** Оператор до «ок» 702_1 не подключён. Код не менялся (`src/` porcelain 88; commit/push нет).

---

## 1. Что произошло

OWNER поймал зависание (18.12, ~18:13:5x, dev `localhost:3000`, React 19.2.4 dev-сборка): **UI завис намертво, но аудио продолжало играть**; помогла только перезагрузка. Сессия: после загрузки страницы — 2 трека (238.7 с, затем 214.0 с), ~6.5 мин.

Лог консоли (ключевое):
```
Uncaught DataCloneError: Failed to execute 'measure' on 'Performance': Data cannot be cloned, out of memory.
    at logComponentRender (react-dom_client.js?v=c5896bb9:3182:623)
    at commitPassiveMountOnFiber (...) ← recursivelyTraversePassiveMountEffects ...
Uncaught Error: Should not already be working.
    at performWorkOnRoot (...) ← performSyncWorkOnRoot ← flushSyncWorkAcrossRoots_impl ← processRootScheduleInMicrotask ← ... MessagePort.performWorkUntilDeadline
```
После этих ошибок `[PS Travel] Trigger fired ...` продолжает логироваться — **аудио и таймеры живы, React-дерево — нет**.

## 2. Доказательства

**Код (`node_modules/react-dom/cjs/react-dom-client.development.js`, 19.2.4, dev-сборка):**
- `:23441` `createFiberRoot`: `tag |= ProfileMode;` — в dev-root **всегда** ProfileMode;
- `:4096` `logComponentRender(...)`: на коммит (вызовы 15469/15497/15812/15937, условие `(fiber.mode & ProfileMode) !== NoMode`) для компонента с изменившимися props строит `properties` (`addObjectDiffToProperties` 3957 / `addValueToProperties` 3789) и зовёт `performance.measure("\u200b"+name, reusableComponentOptions)`, где `detail.devtools.properties = properties` (4129–4161);
- `performance.measure` с `detail` → structured clone detail; при нехватке памяти Chrome бросает `DataCloneError: Data cannot be cloned, out of memory`;
- исключение в passive-эффекте (`commitPassiveMountOnFiber`) ломает состояние React → следующий flushSync даёт `Should not already be working.` → **React root мёртв** (перерисовки не идут, UI заморожен);
- аудио (Web Audio / WASM `HybridPipelineService` + `StretchInstance`) и `[PS Travel]` — вне React → звук идёт; помогает только перезагрузка;
- в prod-сборке (`react-dom-client.production`) `logComponentRender`/`ProfileMode` отсутствуют.

**Замеры 006 (Playwright, dev `localhost:3000`):**
- `performance.getEntriesByType('measure')`: **42** после загрузки (welcome) → **1784** после импорта Hurt + открытия → **+161 за 15 с воспроизведения (~10.7/с)**; топ имён: `Update` 939, `PitchCanvas` 712, `Update Blocked` 57, `Mount` 49, `SubSegmentRow` 40, `LoopRuler` 40, `PortPanel` 29, `NB` 24; у записей есть `detail.devtools.properties` (массив пар);
- heap dev-сессии (ранее, 18.12): 30 МБ старт → 290 МБ (импорт) → **пик 1092 МБ** (6 треков) → после оседания ~700 МБ (не возвращается к ~200);
- сопоставление: инцидент openwork (React 19) с **тем же логом** `DataCloneError ... at logComponentRender` — вывод: measure-записи перф-инструментации переполняют performance timeline; лечили отключением/opt-in профилировочных зон.

**Диагноз (FINDING HANG-DIAG-01):** «завис UI, но аудио идёт» = **OOM при structured clone `detail` в dev-only `performance.measure` (`logComponentRender`) → исключение в passive-эффекте → React root мёртв.** Усилители: частые React-коммиты при воспроизведении (`PitchCanvas`/`Update`) + рост памяти (бессрочные кэши `pcmCache`/`vocalsFrameCache`/`vocalsCache` в `src/sandbox702/upcoming-notes.ts` — их clear-функции в `src` никто не вызывает; WASM stems/PCM).

## 3. Предлагаемый план фикса (на согласование)

**Шаг 1 — dev-only guard `performance.measure` (убирает сам OOM-путь).** `src/main.tsx` (до `createRoot`; рядом с `installDevHooks()`):
```ts
if (import.meta.env.DEV && typeof performance !== 'undefined') {
  const raw = performance.measure.bind(performance);
  performance.measure = ((name: string, opts?: any) => {
    // React 19 dev: '\u200b'+ComponentName + detail{devtools:{properties}} → structured clone props-диффов.
    // Пропускаем компонентные measures React (нулевая ширина в начале имени).
    if (typeof name === 'string' && name.charCodeAt(0) === 0x200b) { return undefined as any; }
    return raw(name, opts);
  }) as typeof performance.measure;
}
```
~8 строк, только `import.meta.env.DEV`; prod не затрагивается (там этой инструментации нет). Альтернатива — периодический `performance.clearMeasures()`, но она не отменяет сам clone-момент; обёртка точечнее.

**Шаг 2 — вытеснение кэшей (убирает рост памяти).** `src/sandbox702/upcoming-notes.ts`: `pcmCache` (839, `set` 858), `vocalsFrameCache` (840, `set` 911), `vocalsCache` (863, `set` 945) — `Map` по blob-URL трека, записи копятся на каждый трек. Предложение: при записи нового URL удалять все ключи, не относящиеся к текущему URL (`for (const k of [...map.keys()]) if (!(k === key || k.startsWith(url + '|'))) map.delete(k)`; для `vocalsFrameCache`/`vocalsCache` — оставить только текущий url). ~3–6 строк. (Альтернатива — вызвать `clearDecodedCache/clearVocalsFramesCache/clearVocalsCache` при смене url в `useUpcomingNotes.ts:~70`; вытеснение в самом кэше надёжнее — не зависит от порядка хуков.)

**Шаг 3 (опционально, позже / отдельной задачей).** Снизить частоту React-коммитов при воспроизведении (`PitchCanvas` 712 мер / `Update` 939) — перевести частые обновления на canvas/rAF/refs без `setState`. Не блокер для шагов 1–2.

**Быстрый обход для OWNER без кода (уже сейчас):** длинные сессии — в production-сборке (`npm run build` → `preview`/static); в prod-React нет `logComponentRender`/`measure` → этот класс зависаний уйдёт (память всё равно чистится шагом 2).

## 4. Проверка после фикса (план)

- `tsc --noEmit`, `vitest` (затронутые + полный прогон), `git status --porcelain src/`.
- Playwright dev-прогон: после шага 1 — `performance.getEntriesByType('measure')` не растёт на сотни/тысячи при коммитах (компонентные меры пропущены); после шага 2 — heap после 2–3 треков не «держится» на сотнях МБ (вернуться/осесть); сценарий «2 трека + seek + play 2 мин» — без `DataCloneError`/`Should not already be working`.
- Прод-смоук: `npm run build` собирается; прогон без регрессий.

## 5. Что нужно от 702_1

1. **Ок** ли на шаг 1 (dev-only обёртка `performance.measure`, пропуск `\u200b`-имён React) — или предпочитаешь другой способ (clearMeasures/иной)?
2. **Ок** ли на шаг 2 в предложенном виде (вытеснение в `upcoming-notes.ts`: держим только текущий URL трека)?
3. Порядок/объём: 1+2 сразу одним MICRO-PACK или разделить? Шаг 3 — откладываем?
4. Если ок — передаю оператору MICRO-PACK (правки в `src/main.tsx` + `src/sandbox702/upcoming-notes.ts`) и запускаю verify.

## 6. Артефакты

- `team-m/reports/observations/newtracks-2026-12-18/006-HANG-DIAG-01-REACT-DEV-MEASURE-OOM-2026-12-18.md` (`ae8c5f15…`) / `.json` (`28d65f66…`).
- Зонд/логи: `raw/browser-probe*.json`, вывод Playwright (measure counts: 42→1784→+161/15с), лог OWNER (в переписке).
- Этот брифинг: `team-m/reports/007-TO-702_1-HANG-DIAG-01-BRIEFING-2026-12-18.md` (SHA — в outbox-копии / сообщении OWNER).

— 007 (материал 006) · 2026-12-18 · HANG-DIAG-01 · на согласовании
