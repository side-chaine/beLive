# RUN B · STAND STATE · 2026-12-14

**Режим:** PREPARATION ONLY. Runtime в этом прогоне НЕ запускался. Последние живые факты — из Browser QA 2026-12-14 и сегодняшней разведки кода.

## 1. Состояние стенда

| факт | значение | источник |
|---|---|---|
| Dev-сервер | Vite, `http://localhost:5173/beLive/` (поднимается `npx vite --port 5173`) | проверено сегодня |
| Версия OpenCode | `2.5.1` | CLI |
| HEAD / ветка / DIRTY | `b2c77fc` · `pitch-solutions-2026-12-10` · 453 | git |
| Рейл Pitch монтируется | только в sandbox `?s702Test=1` или при `rehearsalSceneReady` | `Sandbox702Layer.tsx:164`; `App.tsx:343` |
| `rehearsalSceneReady` | `hasTrack && linesCount>0 && markersCount>0` | `App.tsx:82-88` |
| Продуктовая сцена с рейлом | в прошлом прогоне НЕ смонтировалась даже с локальным треком (lyrics+2 markers в IDB); серверный каталог требует логина | Browser QA отчёт |
| Clean-режим песочницы | скрывает Reference (`refInvisible = clean && !r3Ref`) | `PitchCanvas.tsx:755` |
| `?r3=1` | дал пустую страницу + 145 console errors; причина не установлена | Browser QA отчёт |
| Микрофон | `getUserMedia({audio:true})` → `NotAllowedError: Permission denied` (headless) | Browser QA отчёт |
| F1 vocals stem | у локально загруженного трека нет vocals-стема → F1 не запускается | Browser QA отчёт |
| Локальные треки в IDB | 2 записи `TextAppDB_DEV.tracks` (у одной lyrics + 2 markers) — в текущем профиле Playwright; могут не пережить перезапуск профиля | проверено evaluate |
| Последний Browser QA | **PASS 3 · FAIL 0 · NOT-REACHABLE 9** | `PITCH-BROWSER-QA-2026-12-14.md` |

## 2. Что уже доступно как внешнее наблюдение (без правок кода)

| источник | что отдаёт | file:line |
|---|---|---|
| `__pvizFeed.probe()` | owner (bridge/visual), bridge-статус, storeRef, shownRef, offline.frames, time/shownTime, localRef, voice, line | `useLivePitchFeed.ts:418-450` |
| `__pvizBridgeRaw` | raw tally и windowed ref/voice снапшоты | `PitchVizBridge.tsx:248` |
| `__s702S2Log.lines()` | строки S2: micCtx/mainCtx/deltaMs/sr/state/event/gen | `PitchVizBridge.tsx:230` |
| `__pviz` / `__pvizA8` / `__pvizOct` / `__pvizR43` | dev-диагностика Canvas | `PitchCanvas.tsx:556-575` |
| Canvas `getImageData` | фактический bitmap (цвета Reference/Voice) | `PitchCanvas.tsx:636` |
| React fiber props | `presentationMode`, `explicitPayload`, `data`, `viewport.getTarget()/isPinned()` | наблюдение 007 |
| `window.__belive.transport.currentTime` | транспортный now | `RehearsalRail.tsx:462` |
| `opencode session export` | usage/cost и лог сессии | CLI |

## 3. Чего НЕ хватает для полной трассы

Поля, которых нет в пассивном наблюдении: **source domain · source timestamp · sample rate из meta · mapping anchor · latency components · per-frame published tContent · track/session identity (stemSha)**.
Причина: стор и liveMap не опубликованы наружу, а доступные диагностики дают сводки, не покадровые значения.

**Вывод:** полная синхронная трасса всех 12 полей по одному кадру требует инструментации (новые хуки/логи в коде) → это отдельная задача **T3.3**, и она НЕ реализуется без отдельного OWNER GO. В рамках подготовки описан только минимальный способ и границы пассивного наблюдения.
