# MICRO-PACK · B08 — клавиши 1/2 не рисуют маркеры (real-time мост mm → store)

**Роль:** 001 (спека, круг 3) · **Сохранено:** agent-sync/007 18.10 (у 001 не было write-инструмента) · **Дата:** 2026-10-18
**База:** HEAD `67e5e92` · **Снапшот:** tsc=181 (18.10), vitest=831 (B04 07.10)
**Frozen:** защищённых файлов нет; не создаются и не трактуются.
**Скоуп:** один wrapper + один новый тест. Парсинг/лирика/B09 — вне.

## 0. Сверка якорей (перепроверено чтением)

| Якорь | Факт |
|---|---|
| `markers-events.ts:16-19` | `subs: Subscription[]`, `pendingTimer`, `settleTimer` |
| `markers-events.ts:21-24` | `clearPending()` чистит только pending/settle |
| `markers-events.ts:26-41` | `syncMarkers()` резолвит `window.markerManager` заново; M2 не фильтруется |
| `markers-events.ts:66-67` | только `track-loaded`, `sections-updated`; `mm.subscribe` = 0 |
| `markers-events.ts:69` | teardown: `clearPending()` + `subs.forEach(s => s.unsubscribe())` |
| `main.tsx:78` | `runAll()` на module-eval — раньше DOMContentLoaded |
| `main.tsx:328,446-455` | `mm.subscribe` появляется только в DOMContentLoaded-патче; возвращает `() => void` |
| `main.tsx:411,425,437,651` | notify после мутации `mm.markers` (added/updated/deleted/M2-added) |
| `main.tsx:339,355,383` | `markersReset` эмитится после `mm.markers` изменён |
| `js/marker-manager.js:19-24` | контракт `subscribers = {4 массива}` |
| `main.tsx:452-454` | unsub = фильтр массива по callback (НЕ `Subscription`) |

## 1. Контракты

- **События (строки, не EventBus):** `'markerAdded'`, `'markerUpdated'`, `'markerDeleted'`, `'markersReset'`. Ноль правок `EventBusChannel`/`types.ts`.
- **Callback:** один и тот же `syncMarkers` на все 4 события. Payload игнорируется: источник истины — `mm.markers` (эмиттеры мутируют до notify, `main.tsx:405-411,421-425,436-437,649-651`).
- **Unsub:** `mm.subscribe(...)` возвращает `() => void` (`main.tsx:446-455`). Хранится в отдельном `mmUnsubs: Array<() => void>`, **не** в `subs: Subscription[]` (иначе на teardown `s.unsubscribe is not a function`).
- **Retry:** первый тик синхронно в `initMarkersEvents`, далее `setInterval` 100 мс; дедлайн 5000 мс отдельным `setTimeout`. `retryTimer`/`retryDeadline` — отдельные переменные: `clearPending()` (`:21-24`) их не трогает и вызывается из `sections-updated` (`:67`) — retry обязан переживать.
- **Валидация каждого тика:** `mm = window.markerManager` (резолв заново, не из замыкания); bind только если `typeof mm?.subscribe === 'function'` **и** `Array.isArray(mm.subscribers?.[ev])` для всех 4.
- **Дедлайн:** bind не состоялся → `console.error('[MARKERS] B08 realtime bind timeout (5000ms): mm.subscribe unavailable — live markers disabled')`, retry остановлен. Класс B08 не уходит молча.
- **Gap-sync:** сразу после успешной привязки — `syncMarkers()`, затем `stopRetry()`. Закрывает маркеры, созданные в окне до привязки (события не replay'ятся).
- **Идемпотентность:** флаг `bound` — повторный тик не дублирует подписки.

## 2. Extents `markers-events.ts`

Порядок вставок сверху вниз (номера — текущие строки файла):

| # | Якорь | Действие |
|---|---|---|
| I1 | после `:19` (`settleTimer`) | +4 объявления: `mmUnsubs: Array<() => void> = []`, `retryTimer`, `retryDeadline`, `bound = false` |
| I2 | после `:41` (конец `syncMarkers`) | +`stopRetry()` (чистит interval+timeout) и `bindRealtime()` (~20 строк): резолв mm → валидация 4 событий → 4×`subscribe(ev, syncMarkers)` с push в `mmUnsubs` → `bound = true` → `stopRetry()` → `syncMarkers()` |
| I3 | перед `:66` (регистрация шины) | +старт: `bindRealtime()`, `retryTimer = setInterval(bindRealtime, 100)`, `retryDeadline = setTimeout(<дедлайн-error>, 5000)` |
| M1 | `:69` | teardown строго в порядке: (1) `stopRetry()` (2) `clearPending()` (3) `subs.forEach(s => s.unsubscribe())` (4) `mmUnsubs.splice(0).forEach(u => u())` |

**Не менять:** `clearPending` (`:21-24`), `syncMarkers` (`:26-41`), `scheduleSyncForTrack` (`:43-64`), существующие 2 подписки (`:66-67`) кроме вставки I3. Ожидаемый дельта: **+36/−1**.

Порядок cleanup обоснован: retry не должен привязаться после teardown; mm-unsub — простые функции, throw внутри них ловит `initRegistry` (`initRegistry.ts:88-92`) на уровне wrapper'а.

## 3. Тест `markers-events.realtime.test.ts` (8 кейсов)

**Harness (обязательно):**
- `vi.useFakeTimers()` в `beforeEach`, `vi.useRealTimers()` + `cleanup()` + `delete window.markerManager` в `afterEach`.
- Fake-mm строго по контракту: `markers: []`, `sections: []`, `trackDuration: 0`, `subscribers` с 4 массивами (`js/marker-manager.js:19-24`), `subscribe(ev, cb)` → unsub-фильтр (`main.tsx:446-455`), `_notifySubscribers(ev, data)` → forEach.
- `window.audioEngine = { awaitStemReady: () => Promise.resolve() }` (иначе `console.warn` на `:62`).
- Изоляция: `useMarkersStore.setState({ markers: [], sections: [], trackDuration: 0 })`, `useLyricsStore.setState({ lines: ['a','b'] })`.
- `console.error`/`warn` — `vi.spyOn` в кейсах 3 и 8.

| # | Кейс | Ожидание |
|---|---|---|
| 1 | bind-all-four | subscribe есть до init → сразу в каждом из 4 массивов ровно 1; `advanceTimersByTime(1000)` → по-прежнему 1 (дублей нет); `vi.getTimerCount() === 0` |
| 2 | retry-late-patch | init без subscribe (прод module-eval) → `advance 250` без bind и без error → присвоить `subscribe`+`subscribers` (DOMContentLoaded-патч) → `advance 100` → 4×1, error не звался |
| 3 | deadline | subscribe не появляется никогда → `advance 5000` → `console.error` 1 раз, аргумент содержит `'B08'`; `advance 5000` ещё → вызовов всё ещё 1 (interval снят) |
| 4 | markerAdded parity | bind; push M1 в `mm.markers`, notify `'markerAdded'` → `store.markers.length === 1`, `lineIndex/time` совпадают |
| 5 | markerUpdated + markerDeleted | bind; added → меняем `time`, notify `'markerUpdated'` → store видит новый time; splice, notify `'markerDeleted'` → store.length 0 |
| 6 | gap-sync | init без subscribe; push M1 в `mm.markers` **до** патча (нажатие в окне retry); патч; `advance 100` → store уже содержит маркер без единого notify |
| 7 | M1/M2 фильтр | bind; `mm.markers = [M1 lineIndex -1, M1 lineIndex 1, M2 lineIndex -1]`; notify `'markerAdded'` → store: ровно 2 (валидный M1 + M2), невалидный M1 отброшен |
| 8 | teardown | (а) init без subscribe → `cleanup()` → `advance 6000`: subscribe-спай 0, error 0, `getTimerCount() === 0`; (б) init с subscribe → 4×1 → `cleanup()` → все массивы 0; `eventBus.publish(Audio,'track-loaded',…)` → store не изменился |

## 4. Приёмка

1. `npx vitest run src/foundation/event-bus/__tests__/` → **19/19** (11 существующих + 8 новых).
2. `npx tsc --noEmit` → **≤181** (снапшот 18.10; в этой сессии не перемерялся — НЕ ПРОВЕРЕНО, нет shell).
3. `npx vitest run` → 0 fail; total ≥ **839** (831+8); дрейф базы зафиксировать.
4. `rg -n "mm\.subscribe\(" src` → ровно один файл `markers-events.ts`, 1 совпадение в `bindRealtime`.
5. `git diff --name-only` → ровно 2 файла (wrapper + новый тест).
6. Ручной смоук (dev + preview-сборка):
   - «1» во время play → маркер мгновенно на `WaveformCanvas` и в `SyncLyrics`;
   - «2» → M2 мгновенно, store +1;
   - Del выбранного → исчезает сразу; drag → время не откатывается;
   - reload трека → маркеры на месте, дублей нет;
   - консоль без `[MARKERS] B08 ... timeout`.

## 5. Что НЕ трогаем

`markers.store.ts:63-74` · `SyncEditorPanel.tsx:376-445` (сигнатура `addMarker(marker)` не «исправляется», зов `:413` с числом держится legacy-патчем `main.tsx:385-393`) · `main.tsx:328-555, 385-414, 446-465, 561-654` · `js/marker-manager.js` · `WaveformCanvas.tsx` · EventBus-типы · парсинг/лирика/B09 · Undo/M2-потеря (pre-existing, отдельный конверт).

## 6. Остаточные риски

1. **HMR/`__BELIVE_BOOTED__`:** патч `mm.subscribe` живёт в DOMContentLoaded-хендлере (`main.tsx:293`), при повторном boot флаг блокирует повторный патч → bind не состоится, будет 5с error. Проверить HMR-перезагрузку `main.tsx`; полный F5 — штатный путь.
2. **Fake-mm дублирует контракт вручную:** изменение `js/marker-manager.js`/`main.tsx` не покраснит тест. Держать fake синхронным с `js/marker-manager.js:19-24` + `main.tsx:446-465`.
3. **Pre-existing:** wake-таймер 2000 мс (`markers-events.ts:56`) не трекается и переживает teardown (сейчас no-op). Не чиним в B08; если `clearPending` когда-либо начнёт писать в store — teardown-гарантия сломается.

## 7. Чек-лист 009

- [ ] Перемер `npx tsc --noEmit` и `npx vitest run` (не доверять снапшоту).
- [ ] `markers-events.ts` diff = I1+I3+M1, `syncMarkers`/`scheduleSyncForTrack`/`clearPending` байт-в-байт.
- [ ] `retryTimer` и `pendingTimer` — разные переменные; `sections-updated` не убивает retry.
- [ ] `mmUnsubs` — `Array<() => void>`, не `Subscription[]`.
- [ ] Fake-mm построчно сверен с `js/marker-manager.js:19-24` и `main.tsx:446-465`.
- [ ] Teardown: порядок 4 шагов, повторный `cleanup()` безопасен (`splice(0)`).
- [ ] Ручной смоук именно в preview-сборке (порядок module-eval ↔ DOMContentLoaded как в прод).
- [ ] M2 (`lineIndex -1`) и `markersReset(null)` проходят фильтр/синк.
- [ ] `git diff --name-only` = 2 файла; frozen не тронут.

— 001 · MICRO-PACK готов к Оператору · 2026-10-18

---

## 8. ОБЯЗАТЕЛЬНЫЕ ПРАВКИ ПО ВЕРДИКТУ 009 (круг 4) — ФИНАЛ

**Вердикт 009: РЕШЕНО С УСЛОВИЯМИ.** Условия вшиты в пакет:

- **У-1 (блокер I3):** `retryTimer`/`retryDeadline` создаются **ДО** `bindRealtime()`. Успешный bind сам зовёт `stopRetry()` — оба таймера снимаются. Дополнительно в deadline-callback: `if (bound) return;` — ложный `B08 timeout` на 5000 мс невозможен.
- **У-2 (тест-план → 10 кейсов):** + кейс 9 «retry переживает `Sync/sections-updated`» (init без subscribe → advance 250 → publish `sections-updated` → патч mm → advance 100 → 4×1); + кейс 10 «`markersReset` поведенческий» (`mm.setMarkers([...])` → notify `markersReset` → store = новые маркеры). Fake-mm-фабрика стартует **БЕЗ** `subscribe` (для кейсов 2/6/8а), не «удаляет» его.
- **У-3 (приёмка):** bind реализуется **циклом** `for (const ev of MM_EVENTS) mm.subscribe(ev, syncMarkers)` → ровно **1** call-site; `rg -n "mm\.subscribe\(" src` = 1 совпадение в `markers-events.ts`.
- **У-4 (замер):** перед merge — `npm run typecheck` (дельта к 181) и `npx vitest run src/foundation/event-bus/__tests__/` = **21/21** (11 существующих + 10 новых), полный `npx vitest run` ≥ **841** (831+10). TS2554 у `SyncEditorPanel:413` — **НЕ** «чинить» сменой сигнатуры store.

**Уточнения 009 (зафиксировать):**
- Риск §6.1 объяснён точнее: HMR не даёт «5с error» (старый `mm.subscribe` живёт на `window`); реальный эффект — тихое отсутствие realtime после HMR, лечится полным F5. `initRegistry` не сбрасывает `done` — pre-existing для ВСЕХ wrapper'ов.
- **Смоук-факт:** при stale-store `placeMarker` целится в строку 0, а `mm.addMarker` перезаписывает тот же маркер (`main.tsx:404-407`) — проверять фикс нажатием «1» несколько раз с РАЗНЫМИ lineIndex (0,1,2…), а не одним маркером.
- Pre-existing вне скоупа (отдельные конверты): teardown не отменяет `awaitStemReady(...).then(syncMarkers)` (`markers-events.ts:57-63`); wake-таймер 2000 мс (`:56`); Undo/M2-потеря (`main.tsx:363`).

— 009 → финал · 2026-10-18
