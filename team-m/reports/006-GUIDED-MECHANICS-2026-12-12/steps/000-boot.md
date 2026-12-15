# STEP 000 · boot

- **owner_instruction:** start app
- **action:** navigate to `http://localhost:3000/beLive/` in isolated Playwright profile
- **state_before:** fresh isolated browser, about:blank
- **state_after:** page loaded (readyState=complete), title «beLive — вокальная студия в браузере: репетиции, караоке, концерты», но приложение осталось на статическом boot-splash: module graph не загрузился.
- **dev server:** HTTP 200 на `http://localhost:3000/beLive/` (curl).

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/000-boot.png | `b08a6cefbabd73c27f91c9a2b322164dce8e9181a0a0351794731bcd15553047` |
| dom/000-boot.json | `474de93778d9fae1b86b4f51c21e975e0c6b731b07281030d07f398bd1abe753` |
| console/000-boot.log | `8ef712c3638f34d59271c555f286441a5ba966a0009147b1bdc41fb5f3e4c5e6` |

## Наблюдения

- console: 144 сообщения, **141 error**, 0 warnings. Все 141 ошибки — `Failed to load resource: net::ERR_NETWORK_CHANGED`: 140 на `http://localhost:3000/beLive/src/...` (весь module graph) + 1 на `https://fonts.googleapis.com/css2?...`.
- DOM (44K): присутствует `#bl-boot-splash` («Static first-paint splash»), приложение дальше splash не пошло.
- network: 179 запросов; внешних хостов — 1 (`fonts.googleapis.com`), инициирован самим приложением, завершился `[FAILED] net::ERR_NETWORK_CHANGED`. Никаких account/production действий не выполнялось.
- Vite HMR: `[vite] connecting...` → `[vite] connected.`

## Статус

Boot частичный: HTML отдан, module graph не загружен. Retry не выполнялся (правило: без silent retry). Нужно решение OWNER: один явный reload для проверки, транзиентная ли это ошибка.
