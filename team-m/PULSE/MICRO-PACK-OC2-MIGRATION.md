# MICRO-PACK · OC2-MIGRATION · 2026-10-23

Причина: OpenCode обновился до **2.1.4**. Легаси-пути (`/session`, `/session/:id/prompt_async`, `/file/content`,
`/session/status`) больше не API — они отдают **HTML со статусом 200** (SPA-fallback). Настоящий API:
`/api/*` + **HTTP Basic** (`opencode:<пароль из ~/.config/opencode/server-password>`).
Дверь на 100% легаси (`grep -c '/api/' pulse-door.mjs` = 0) → конвейер мёртв: `sent=12 / delivered=0`.

## Архитектурное решение (обязательно)

**Секрет живёт только в двери.** Браузер ходит в дверь (`:4100`), дверь ходит в OpenCode с Basic-авторизацией.
Никаких паролей в бандле, никакого Vite-прокси с кредами.

## Часть 1 · Дверь `team-m/tools/pulse-door.mjs`

1. Константы:
   - `SERVE` уже есть (`PULSE_SERVE_URL`, деф. `http://127.0.0.1:4097`).
   - `SERVE_PASSWORD` = `process.env.PULSE_SERVE_PASSWORD ?? readFileSync(join(homedir(), '.config/opencode/server-password'), 'utf8').trim()`; файла нет → `''`.
   - `SERVE_AUTH = 'Basic ' + Buffer.from('opencode:' + SERVE_PASSWORD).toString('base64')`.
2. `serveFetch(path, init)`: добавляет `Authorization: SERVE_AUTH` ко всем запросам. Отдельно: если ответ `content-type` содержит `text/html` → бросить `Error('serve вернул HTML (неверный путь или авторизация): ' + path)` — чтобы больше не было «тихой лжи».
3. Миграция путей (все — с префиксом `/api`):
   | было | стало |
   |---|---|
   | `GET /session?limit=300&roots=true` | `GET /api/session?limit=300` (фильтр `parentID == null` локально) |
   | `GET /session/:id` | `GET /api/session/:id` |
   | `POST /session` | `POST /api/session` body `{title, agent:'mo', location:{directory:'/home/nikit/projects/beLive'}}` |
   | `POST /session/:id/prompt_async` (ждёт 204) | `POST /api/session/:id/prompt` body `{text}` (ждёт **200**, тело `{data:{...}}`) |
   | `GET /session/:id/message?limit=50` | `GET /api/session/:id/message?limit=50` (ответ `{data:[...]}`) |
   | `GET /session/status` | `GET /api/session/active` (bucket по активным) |
4. `dispatch()`: **409 Conflict** = сессия занята. Поведение: один раз `POST /api/session/:id/interrupt`, затем повтор `prompt`; снова 409 → статус `failed` с `reason:'busy'` (честно, без бесконечных ретраев).
5. Прокси для браузера (одна точка креда): маршрут `ALL /oc/*` → `SERVE + '/' + <путь без /oc>` с `SERVE_AUTH`, CORS как у остальных маршрутов двери (`http://localhost:5173`, `http://127.0.0.1:5173`).
   - SSE (`/oc/api/event`): не буферизовать — `Readable.fromWeb(res.body).pipe(res)` (или `res.write` по чанкам), `Content-Type: text/event-stream`, `Cache-Control: no-cache`, без таймаута.
   - Остальное: пробросить метод, тело, статус и `content-type`.
6. Не ломать: `/health`, `/status`, `/assignments`, `/assign`, `/unassign`, `/approve`, `/chat`, `/dispatch`, TABS-логику, `closeAgentTabs`.

## Часть 2 · Харнесс `pulse-harness/src/api/client.ts`

1. База: все запросы → `http://127.0.0.1:4100/oc/api` (дверь). `VITE_DOOR_URL`/`?door=` — уважать.
2. Пути (v2):
   - список сессий: `GET /session?limit=N` → `{data, cursor}`
   - сообщения: `GET /session/:id/message?limit=N` → `{data}`
   - создание: `POST /session` body `{title, agent:'mo', location:{directory}}`
   - отправка: `POST /session/:id/prompt` body `{text}` (не `prompt_async`)
   - abort: `POST /session/:id/interrupt`
   - компакция: `POST /session/:id/compact`
   - провайдеры: `GET /provider`, агенты: `GET /agent`, модели: `GET /model`
   - файлы: `GET /fs/read/<path>?location=<dir>` (НЕ `/file/content`)
   - события: `GET /event` (SSE)
   - пермишены: `GET /permission/request`, ответ `POST /session/:id/permission/:reqId/reply` body `{decision:'once'|'always'|'reject'}`, ответ **204 без тела**.
3. `status()` (сейчас заглушка `{}`) и очередь пермишенов (сейчас заглушка `[]`): либо реально читать `/session/active` и `/permission/request`, либо убрать заглушки и честно возвращать пустое с комментарием «v2: не реализовано» — но не выдавать себя за живой источник.
4. `client.ts:77` — не парсить JSON при `content-type: text/html`: кидать `ApiError(status, 'serve вернул HTML')`.
5. `src/lib/shots.ts` и `src/lib/labels.ts`: `/file/content?path=…` → `/api/fs/read/<path>` через дверь (`/oc/api/fs/read/...`). Ошибка чтения файла = «файл не найден», а не «карта битая».
6. `src/state/liveBridge.ts:168 sendChat()` — удалить (мёртвый и запрещённый путь: прямой prompt в обход двери).

## Часть 3 · Гейты (обязательны после правок)

```bash
node --check /home/nikit/projects/beLive/team-m/tools/pulse-door.mjs
cd /home/nikit/projects/pulse-harness && npm run typecheck && npm run build
systemctl --user restart pulse-door.service && sleep 2
curl -s http://127.0.0.1:4100/health
curl -s -u "opencode:$(cat ~/.config/opencode/server-password)" "http://127.0.0.1:4100/oc/api/session?limit=2" | head -c 300
```

Ожидается: `node --check` = 0, `typecheck` = 0, `build` = 0, health `ok:true`, прокси отдаёт JSON `{"data":[...]}`
(НЕ HTML, НЕ 401).

## Запреты

- ❌ не трогать продуктовый `src/` beLive;
- ❌ не делать коммитов;
- ❌ не отправлять промтов в живые сессии (smoke — только GET);
- ❌ не менять `~/.config/opencode/*` и не перезапускать сам OpenCode.
