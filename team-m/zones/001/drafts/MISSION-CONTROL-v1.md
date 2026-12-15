# MISSION CONTROL v1 · спека · 001 · 2026-10-18

> Вход: PULSE 3f9b940 (M0 StepCard/GlobalMap/skin + M1/P2 claim/queue/pack/verify/apply), beLive f40fce9.
> Канон: HARNESS-AGENT-TEAM-BRIEF, ARCH-AGENT-TEAM-v2 §7–8, ARCH-ADDENDUM-v2.1-009, PROPOSAL-PULSE-SKIN.
> Данные — только файлы team-m; новый сервис/порт/бэкенд запрещены.

**Переформулировка:** экран по умолчанию за 5 секунд отвечает: кто работает, над какой задачей/шагом, что ждёт Никиту.
**Сверка с диспатчем:** расхождений нет; чат-центричность снимается с главного, чат остаётся drawer'ом.

## 1. ИНФОРМАЦИОННАЯ АРХИТЕКТУРА

| Экран | Содержимое | Источник | Убрано с главного |
|---|---|---|---|
| **Пульт** (default) | ЭКИПАЖ · СЕЙЧАС · ЖДУТ ТЕБЯ + предполётная сводка | ROADMAP-*.json, claims/*/owner.json, RUNS/<runId>/{run.json,events.jsonl}, /permission, operator.lock/phase.json | чат, 68 старых мыслей, composer, RoadmapStrip, StatusStrip, «Вне зон», старые чипы |
| **Карта** | матрица «агент × задача», прогресс шагов, claim/live | те же + done/*/result.json | legacy-контакты как главный список |
| **Журнал** | timeline step/operator/done, фильтры агент/задача | events.jsonl, operator.jsonl, done/*/result.json | сырые сообщения и мысли |

Навигация: 3 таба TopBar: Пульт (`nav=desk`), Карта (`visual`), Журнал (`journal`); `project` скрыт. Чат — drawer по клику на агента/карточку, не экран.

## 2. ЭКРАН ПУЛЬТ

Сетка: существующий AppShell — левая панель 260–320 = ЭКИПАЖ, центр = СЕЙЧАС, правая 320–420 = ЖДУТ ТЕБЯ; PreflightStrip — full-width под TopBar. Вложенный 3-колоночный контейнер не создаётся.

### 2.1 ЭКИПАЖ (left)
- **Поля:** sigil, `agent · zone`, текущий `taskId`, статус-точка, возраст `lastEvent`.
- **Состояния:** `busy` (live busy/retry) · `waiting` (permission/waiting-owner) · `idle` · `stale` (>120с без события) · `error` (карта/claim не прочитаны).
- **Сортировка:** attention-first `waiting → busy → idle → error`; внутри — по `agent` (стабильно, без прыжков).
- **Лимит:** 12 строк; далее «ещё N».
- **Пусто:** «экипаж не объявлен — нет ни одного ROADMAP-*.json» (только при успешном find).
- **Ошибка:** «карты экипажа не прочитаны: `{missing|parse|http|network|find}`», retry; не «задач нет».

### 2.2 СЕЙЧАС (center)
- **Поля карточки:** `taskId · title`, `owner`, прогресс `done/total`, текущий шаг, `lastEvent (type · возраст)`, чипы `truth {plan,journal,live}`, бейдж applied/rejected.
- **Состояния:** `failed` · `waiting` (step.waiting/waiting-owner) · `active` (busy или открытый шаг) · `idle` (claim есть, live idle, шаг открыт → «молчит, шаг не закрыт») · `done`.
- **Сортировка:** `failed → waiting → active → idle`; внутри — `lastEvent` desc; `done` свёрнуты в одну строку.
- **Лимит:** 8 карточек; done — «завершено сегодня: N».
- **Пусто:** «сейчас никто не работает — 0 claim, 0 открытых шагов» (только при успешных данных).
- **Ошибка:** баннер с `errorKind`; карточки из кэша помечены «устарело Nс»; никакого «задач нет».

### 2.3 ЖДУТ ТЕБЯ (right)
- **Поля:** тип, `agent · taskId · stepId`, `reason`, возраст, действие.
- **Типы (ровно 3):** `нужен ты` (permission; step.waiting) · `заблокирован` (waiting-owner `base|conflict|dirty|crash`, lease истёк) · `упал` (step.failed, done rejected, gates fail).
- **Сортировка:** `нужен ты` (старые первыми) → `упал` → `заблокирован`; внутри — возраст desc.
- **Лимит:** 5 карточек + «ещё N»; permission не прячется: минимум 3 видимы.
- **Пусто:** «тебя никто не ждёт» (нейтрально, не тревога).
- **Ошибка:** «очередь разрешений не прочитана: `{errorKind}`»; не «никто не ждёт».
- **Оператор:** `phase` из operator.lock/phase.json, возраст, `inflight`/idem, очередь N; при молчании >10 мин — «молчит Nм».

### 2.4 Предполётная сводка
Одна строка: `экипаж N/M на связи · сейчас A активных / W ждут · план X/Y · Оператор: idle|применяет <task>|молчит Nм · данные Nс {errorKind}`.
Нет данных → `—` с причиной; `0` из отсутствия данных не выводится.

## 3. TASK-CENTRIC МОДЕЛЬ

`TaskCard = f(claim, ROADMAP, journal, done, operator, live)`; ключ `agent:taskId` (namespace 009-01).
- **claim:** `find.files('owner.json')` → активный `claims/<agent>:<taskId>/<token>/owner.json` (не released|archive); даёт `sid`, `runId`, `leaseUntil`, `paths`.
- **ROADMAP:** `find.files('ROADMAP-')` → `brick.steps[]`, `planRev`, `status`; нет claim → текущая задача по `active → waiting-owner → planned`.
- **journal:** `RUNS/<runId>/run.json + events.jsonl`; `foldJournal` по `seq`, только текущий `planRev`; чужая ревизия → `orphans:N`.
- **done:** `find.files('request.json')` → `done/<idem>/result.json`; `status:'applied'` → applied; `rejected` → failed. `fixture:true` игнорируется.
- **operator:** `operator.lock/phase.json` + `operator.inflight/<phase.idem>.json`; очередь — `queue/<idem>/request.json`.
- **live:** `claim.sid` приоритетнее контактов; `sid_src` виден; расхождение — «сессия сменилась», не offline.
- **Приоритет:** `done.applied` > `journal` (все шаги done) > `live`; live никогда не даёт applied.
- **idle/stale:** idle + открытый шаг = «молчит, шаг не закрыт»; stale >120с = бейдж, не уведомление; истёкший lease = `заблокирован`.
- **unknown:** нет файла/поля → `—` + причина в `truth`; отсутствие данных не равно «готово/нет задач».

## 4. ШУМ-КОНТРОЛЬ

- Ровно **3** типа уведомлений: `нужен ты / заблокирован / упал`. Всё остальное — факт в карточке, не уведомление.
- `idle` и `stale` сворачиваются: idle — в счётчик «спят N», stale — в бейдж возраста; отдельных панелей нет.
- Чат — только drawer по клику; `CenterStage`/`MessageRenderer` не монтируются на Пульте; история 60 сообщений грузится только при открытии.
- На главном — только задача/шаг/evidence; ни сырых сообщений, ни tool-call, ни мыслей.
- «Вне зон» и legacy-контакты убраны из экипажа; в Карте — свёрнутая группа «прочие N».
- Никаких старых чипов/лент карт на Пульте: RoadmapStrip, PulseNotes, StatusStrip живут в Карте/Журнале/drawer.

## 5. КОМПОНЕНТЫ И ФАЙЛЫ

| Действие | Файл | Роль |
|---|---|---|
| новый | `src/lib/missionData.ts` | один loader: find-индекс, параллельные чтения, TaskCard, уведомления, кэш, errorKind |
| новый | `src/panels/PreflightStrip.tsx` | предполётная сводка одной строкой |
| новый | `src/panels/CrewColumn.tsx` | ЭКИПАЖ |
| новый | `src/panels/NowColumn.tsx` | СЕЙЧАС |
| новый | `src/panels/WaitingColumn.tsx` | ЖДУТ ТЕБЯ + оператор |
| новый | `src/panels/TaskCard.tsx` | карточка задачи; тело переиспользует StepCard |
| новый | `src/panels/ChatDrawer.tsx` | drawer: CenterStage + MessageRenderer/VisualRenderer без изменений |
| правка | `src/layout/AppShell.tsx` | default → три колонки; StepCard убран из `.pulse-dock`; drawer |
| правка | `src/state/appStore.ts` | +`crewFilter`, +`drawer`; nav остаётся desk/visual/journal; presets/chat скрыты |
| правка | `src/layout/TopBar.tsx` | табы Пульт/Карта/Журнал; Текст/Визуал — только в drawer |
| правка | `src/panels/GlobalMap.tsx` | Карта на missionData: все агенты, claim, «прочие N», без хардкода |
| правка | `src/panels/ProjectHQ.tsx` | permissions/operator → ЖДУТ ТЕБЯ; карта → Карта; пресеты скрыты |
| правка | `src/panels/AgentNavigator.tsx` | только Карта/Журнал; «Вне зон» не на главном |
| переиспользовать | `src/lib/stepCard.ts`, `runJournal.ts`, `roadmap.ts` | precedence, fold, errorKind — без дублей |
| скрыть | CenterStage, StatusStrip, PulseNotes, RoadmapStrip, composer | не на Пульте; drawer/Карта/Журнал |

## 6. ДАННЫЕ И КЭШ

- Один `loadMissionData(force?)`; никаких новых сервисов, портов, зависимостей; только `:4097`.
- Индекс: 4 `find.files` (`ROADMAP-`, `owner.json`, `request.json`, `run.json`) + bounded 12 параллельных `api.file`.
- Если find не поддерживает префикс — fallback на явный список зон, помеченный `find:fallback`; пустой результат ≠ «нет задач».
- Кэш: TTL 5с при busy/permission, 15с idle, 30с `document.hidden`; `inflight`-дедуп; `stale` после TTL.
- `errorKind`: `missing|parse|http|network|find`; пустой `content` = `missing` (фикс 7); агрегат — худший.
- `find` вернул 200 — чип «индекс обрезан», не молчание; `Promise.allSettled` — падение одного не обнуляет экран.
- SSE — только live (`statuses`, `permissions`); план/журнал/очередь — файлы. `fixture:true` игнорируется.

## 7. КРИТЕРИИ ПРИЁМКИ

1. **5-секундный тест:** на 1600×900 человек без кликов называет (а) кто работает, (б) задача/шаг, (в) что ждёт его.
2. **0 сырых сообщений** на Пульте/Карте/Журнале: DOM-проба `[data-raw-message] = 0`, composer отсутствует.
3. **Empty/error:** фикстуры zero-crew, zero-claims, zero-permissions и `missing|parse|http|network|find` дают разные честные состояния; ни в одном нет «задач нет»/«готово».
4. **Гейты:** `npm run typecheck` 0, `npm run build` success, `probe:visual`/`verify:visual` зелёные, новый `probe:mission` зелёный; `probe:steps`/`probe:finish` обновлены под TaskCard с сохранением смысла ассертов.
5. **Скриншот 1600×900:** `team-m/design/MISSION-CONTROL-v1.png`; 3 колонки, preflight, 0 чата.
6. **beLive delta 0:** `git -C beLive status --porcelain` пуст (кроме team-m артефактов); tsc=181, vitest 886/74, PARITY PASS.
7. **Модель:** фикстуры (а) done applied > открытый шаг/idle; (б) idle+открытый шаг = «молчит, шаг не закрыт»; (в) claim.sid≠contact.sid = «сессия сменилась»; (г) orphans считаются; (д) rejected = «упал», не applied.
8. **Ни одного нового сервиса/порта/зависимости**; единственный бэкенд — существующий `:4097`.

## 8. ПЛАН

- **MC-1 · Пульт v1:** missionData + 3 колонки + preflight + drawer; критерии 1–8. Выход: Никита видит команду без чата.
- **MC-2 · Dispatch console:** операторский лейн целиком (lock/inflight/queue/done), approve/reject, деталка задачи, фильтры. Выход: действия из Пульта.
- **MC-3 · Preflight/stale:** lease/stale-политика, «почему стоит», timeline, orphan/error-таксономия, throttle hidden. Выход: stale ясен, не шумит.
- **MC-4 · Skin polish:** плотность, motion, sigil, 1280/1600, reduced-motion, контраст ≥4.5:1. Выход: скриншот-паритет с макетом.

— 001 · 2026-10-18

## 9. ПОПРАВКА 003 · RUNS/INDEX.json (листинг каталогов недоступен)

`opencode /file/content` не отдаёт листинг каталога (500). Поэтому единая точка чтения — **`team-m/RUNS/INDEX.json`**, генерируется CLI:

```json
{
  "v": 2, "updatedAt": "...",
  "claims": [{ "key":"001:AGT-19","agent":"001","taskId":"AGT-19","runId":"...","sid":"...","token":"...","leaseUntil":"...","paths":[],"dir":"..." }],
  "queue":  [{ "idem":"...","taskId":"...","stepId":"...","agent":"...","runId":"...","pack":"...","baseCommit":"...","paths":[],"mtime":"..." }],
  "done":   [{ "idem":"...","taskId":"...","agent":"...","status":"applied|rejected","commit":null,"at":"..." }],
  "operator": { "lock": null, "phase": null, "inflight": [] },
  "runs":   [{ "runId":"...","taskId":"...","agent":"...","dir":"..." }]
}
```
Правила: генерируется только `team.mjs` (команда `index` + авто-refresh после claim/renew/release/takeover/enqueue/resolve/apply); атомарно tmp+rename; PULSE читает **один** файл; отсутствие INDEX = `errorKind:missing`, не «нет задач»; ROADMAP-файлы читаются отдельно по списку агентов `["001","002","003","005","009"]` (+ те, чьи файлы явно известны).

— 003 · 2026-10-18
