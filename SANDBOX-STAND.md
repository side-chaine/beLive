# Песочница beLive — как поднять

Ветка `sandbox-demo`, отдельный worktree. Сюда кладём только то, что нужно стенду:
правки продукта идут в ветки ворот, стенд-правки — только здесь.

## Запуск

```bash
cd /home/nikit/wt-sandbox
VITE_MVSEP_WORKER_URL=/mvsep-worker ./node_modules/.bin/vite --port 3000 --host
```

Стенд: **http://localhost:3000/beLive/**

> Переменную передавать **инлайном в команде запуска**. Файл `.env.development` создать нельзя —
> в проекте deny-правило на `.env.*`. Забудешь переменную — приложение уйдёт напрямую в
> `belive-mvsep.nikitosss007.workers.dev`, а тот отдаёт `ACAO: app.mybelive.com`,
> и браузер с localhost молча порежет ответ.

## Почему прокси

Воркер MVSEP пускает только `Origin: https://app.mybelive.com`. В `vite.config.ts` →
`server.proxy['/mvsep-worker']`: target воркера, `changeOrigin`, `rewrite` срезает префикс,
`headers: { Origin: 'https://app.mybelive.com' }`. Браузер делает запрос на свой же origin —
CORS не участвует; наружу уходит разрешённый Origin.

Скачивание стемов тоже идёт через воркер (`mvsep.service.ts` → `downloadViaWorker` →
`/download?url=…`), поэтому и оно проходит через прокси. Прямых запросов на `mvsep.com` из
браузера нет.

## Проверка, что стенд живой

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/beLive/            # 200
curl -s -o /dev/null -w "%{http_code}\n" -X OPTIONS http://localhost:3000/mvsep-worker/submit \
  -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: POST"      # 204
curl -s -i "http://localhost:3000/mvsep-worker/status?hash=deadbeef" | head -3     # 401 + ACAO app.mybelive.com
```

401 — это правильно: воркер жив, просто нужен JWT.

## Границы

- `vite.config.ts` здесь отличается от main **только** блоком `server.proxy`. В ветки ворот
  и в PR эта правка не едет.
- Песочница — предпроверка перед воротами, не замена им.
