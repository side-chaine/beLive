# MICRO-PACK · MR-4a «Сериализатор записи журнала + детайл-фиксы + guard/retry»
**2026-10-27 · 007 · для operator · референс: ветка temp/center1/007/journal-mr-4a-etap4 (реализация Центр_1)**
> Наш ствол каноничен: UI UserRoom (принят) и схема IDB (TextAppDB v10, store `practice_log`, kind-дискриминатор) НЕ меняются по структуре. Переносим МЕХАНИЗМЫ Центра, не его ствол.

## 0. ЦЕЛЬ
Закрыть 5 must-fix ревью Центр_1 (Q1, Q2, Q4, Q5 + CSS-клапан Q8) на НАШИХ файлах. Этап 4 (TempoList/rollup) — НЕ в этом паке.

## 1. Q1 — сериализатор записи (главное)
**Файл:** `src/services/practice-journal/idb.ts`
**Проблема:** `init.ts:74-79` `onPassComplete` → `appendPass` + `patchSession` двумя асинхронными цепочками; быстрый «завершить» → `closeSession` пишет раньше патча → патч теряется молча.

**Фикс (референс: `journal.queue.ts` Центра):**
- В `idb.ts` добавить модульную очередь:
```ts
let _tail: Promise<unknown> = Promise.resolve();
export function enqueueWrite<T>(op: () => Promise<T>): Promise<T> {
  const run = _tail.then(op, op); // провал чужой операции не отменяет нас
  _tail = run.then(() => {}, () => {});
  return run;
}
```
- ЗАВЕРНУТЬ все мутации: `appendSession`, `closeSession`, `patchSession`, `heartbeat`, `appendPass`, `prune`, `migrateGuest`, `closeStale` — тела через `enqueueWrite` (усечённо: heartbeat можно оставить мимо, если помечен комментарий; решение توkа оператора: завернуть и его — простота).
- **Одна tx на прогоны:** в `init.ts` заменить пару вызовов `await appendPass(...); await patchSession({...})` на НОВЫЙ API `appendPassAndPatch(pass, patch)` в `idb.ts` — ОДНА транзакция readwrite пишет pass и патчит session (real fix гонки, не только очередь).

## 2. Q2 — полный detail событий
**Файлы:** `src/stores/practice-session.store.ts` (`:426/:431` и соседние эмиты), `src/services/practice-journal/init.ts`
- Все `emitPracticeEvent('...', {})` с пустым detail → заполнить: `{ trackId, passesCount, currentRate, at }` (что есть в момент).
- `paused/resumed` несут `{ at, pausedElapsedMs }` (если elapsed есть в сторе; иначе только `at`).
- `init.ts`: читаем из `event.detail`, где возможно, а не из `getState()` (геттер state остаётся fallback там, где detail не хватает).
- Добавить `practice:cancelled` в списки refresh-событий `useJournal` и `init`.
- BroadcastChannel — НЕ делаем (ждёт карты Центра, п.7 его промта).

## 3. Q4 — guard миграции гостя внутрь tx
**Файл:** `src/services/practice-journal/idb.ts` (`migrateGuest`, ~:284)
- Сейчас guard («у аккаунта уже есть записи?») читается отдельной транзакцией ДО миграционной → окно гонки.
- Фикс: count + read-modify-write внутри ОДНОЙ readwrite-транзакции; guard внутри неё же.

## 4. Q5 — VersionError-retry
**Файл:** `src/services/idb.service.ts`
- Проблема: если версия открытой БД ушла вперёд (застрявшая вкладка), `open` с pinned версией кидает VersionError → `_dbPromise=null` → журнал глушится навсегда.
- Фикс (референс `openIdbWithVersionRetry` Центра): на VersionError — один ретрай `open без версии` (браузер отдаст фактическую), probe-версию можно не сохранять. Не сломать TextAppDB v10 upgrade (общая БД с текстами!).

## 5. Q8 — клапан 640px
**Файл:** `src/components/profile/UserRoom.css` (~:35-39)
- `@media (max-height:640px) { overflow-y:auto }` → убрать клапан, оставить `overflow-y:auto` постоянно на контенте (desktop тоже), со скрытым тонким скроллбаром. Комментарий в CSS почему (решение ревью Q8).

## 6. ПРИЁМКА (гейты)
- [ ] Новые тесты: (а) гонка Q1 — «pass без await + мгновенный close ⇒ patch на месте, session closed»; (б) инвариант одной tx — appendPassAndPatch пишет pass+patch атомарно; (в) guard внутри tx — нет внешнего count; (г) VersionError → ретай resolution, не глушение
- [ ] Весь текущий suite зелёный: `TMPDIR=$HOME/.cache/tmp npx vitest run` → **906+**, без красных
- [ ] `npx tsc --noEmit` → 181 (0 новых)
- [ ] `TMPDIR=... npm run build` → exit 0
- [ ]Frozen: не менять `UserRoom.tsx` разметку, схему `practice_log`, имена экспортов UI

## 7. НЕ ДЕЛАТЬ
❌ TempoList / rollup / «Освоено N из M» (этап 4 — после карты Центра) ❌ BroadcastChannel ❌ новая БД (только наш `practice_log`) ❌ переносы из `src/journal/*` Центра целиком ❌ пуш

## Референс
- Ветка: `git show temp/center1/007/journal-mr-4a-etap4:src/journal/journal.queue.ts` — очередь (адаптируй имя/стиль наших файлов).
- Его `journal.db.test.ts` — сколько смоук-тестов для guard/retry можно пере-идею форм.
