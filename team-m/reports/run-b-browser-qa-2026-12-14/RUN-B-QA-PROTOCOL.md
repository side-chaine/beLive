# RUN B · QA PROTOCOL · BROWSER / RUNTIME EVIDENCE · 2026-12-14

**Режим:** PREPARATION ONLY. Runtime не запускался. Протокол готов к запуску после отдельного OWNER GO.
**Граница T3.3:** трассировка кадра = диагностическая инструментация → отдельный OWNER GO. Здесь только подготовка; новые хуки, события и временные записи в код НЕ добавляются.

---

## 1. Матрица сценариев (12)

Доступность на текущем стенде:

| # | Сценарий | Статус подготовки | Причина |
|---|---|---|---|
| 1 | continuous | **PARTIAL** | песочница с фикстурой рисует, но живого producer нет |
| 2 | pause/resume | **PARTIAL** | Play переключает isPlaying; кадров для наблюдения нет |
| 3 | seek вперёд | **NOT-REACHABLE** | нет живого pitch-источника и покадровой трассы |
| 4 | seek назад | **NOT-REACHABLE** | то же |
| 5 | rate | **PARTIAL** | кнопки темпа есть, кадров нет |
| 6 | track change | **NOT-REACHABLE** | продуктовая сцена не монтируется без серверных lyrics/markers |
| 7 | reference switch | **PARTIAL** | `?pvizFix` / `?pvizSrc=` доступны в песочнице |
| 8 | silence → vocal attack | **NOT-REACHABLE** | микрофон запрещён в headless |
| 9 | mic disconnect/reconnect | **NOT-REACHABLE** | то же |
| 10 | реальные sample rates | **NOT-REACHABLE** | устройство 48k; UI-способа форсировать 44.1k нет |
| 11 | DEV V2 | **NOT-REACHABLE** | нужен трек + vocal tap + `?s702PitchV2=1` |
| 12 | PROD | **NOT-RUN** | подготовка; нужна прод-сборка, а сцена всё равно требует логина |

**Итог подготовки:** 4 частично доступны, 7 недостижимы, 1 не запускался.

## 2. Матрица окружений

| Окружение | Как включить | Движок | Что можно наблюдать сейчас |
|---|---|---|---|
| DEV V2 | dev-сборка + `?s702PitchV2=1` (`PitchTab.tsx:241`) | `PitchEngineV2Adapter` (analyser для ref, worklet для mic) | ничего без трека/tap |
| DEV Legacy | dev без флага | `PitchEngine` (`createPitchEngine.ts:18`) | то же |
| PROD | собранное приложение | всегда `PitchEngine` (`:18`) | не запускалось |

## 3. Минимальный способ получить синхронную трассу БЕЗ изменения production-кода

Разрешённые пассивные средства (DevTools / существующие логи / внешнее наблюдение):

1. Открыть сцену (`?s702Test=1&pvizFix` для Reference-пути; продуктовая — если смонтируется).
2. Периодически снимать `__pvizFeed.probe()`, `__pvizBridgeRaw`, `__s702S2Log.lines()`, `__pviz` через `browser_evaluate` и писать NDJSON с меткой времени.
3. Синхронно снимать `getImageData` полотна (hash + счётчики цветов) и `viewport.getTarget()/isPinned()` через fiber.
4. Читать `window.__belive.transport.currentTime`.
5. После прогона экспортировать сессию (`opencode session export`) для usage и логов.

**Покрытие 12 полей трассы:**

| Поле | Пассивно | Чем |
|---|---|---|
| producer | ДА | `__pvizFeed.probe().owner`, writer в bridge-статусе |
| role | ЧАСТИЧНО | атрибуция цветов Canvas / bridge tally |
| track/session identity | ЧАСТИЧНО | generation из bridge-статуса; `stemSha` наружу не отдан |
| generation | ДА | bridge-статус / `__s702S2Log` |
| source domain | НЕТ | требует инструментации |
| source timestamp | НЕТ | требует инструментации |
| sample rate | НЕТ | `meta.sr` не опубликован
| mapping anchor | НЕТ | liveMap внутренний |
| latency components | НЕТ | только сводки bridge-статуса |
| published tContent | ЧАСТИЧНО | сводки `storeRef` (min/max), не покадрово |
| selected consumer source | ДА | `shownRef` / `offline` / `owner` |
| rendered transport position | ДА | транспорт + курсор Canvas |

**Итог: 4 ДА · 3 ЧАСТИЧНО · 5 НЕТ.** Полная трасса = инструментация = T3.3 (отдельная задача, не реализуется).

## 4. Протокол записи

- Каталог прогона: `team-m/reports/run-b-browser-qa-2026-12-14/<run-id>/`.
- Метки: scenario ID, timestamp UTC, URL с query, трек, режим, сборка (dev/prod), движок.
- Скриншоты на каждом шаге: `QA-<scenario>-<step>.png`.
- Console: `browser_console_messages` → файл; Network: `browser_network_requests` → файл (без секретов).
- Probe-снимки: NDJSON `{ts, probe, bridgeRaw, s2Tail, canvasHash, transport, pinned}` каждые 250 мс на 10 с на сценарий.
- Session export после прогона: usage/cost.
- Видео: текущими инструментами недоступно → `NOT-VERIFIABLE` (не имитировать).

## 5. Как идентифицировать фактически отображаемый Reference

1. `__pvizFeed.probe().owner` → `bridge` или `visual`.
2. `probe().shownRef` vs `probe().storeRef` vs `probe().offline.frames` → что реально показывается.
3. `__pvizBridgeRaw.windowedRef()` → что лежит в буфере бриджа.
4. Fiber props Canvas: `explicitPayload`, `data`, `presentationMode`.
5. Цветовая атрибуция bitmap: `#FFB020` Reference, `#60A5FA` Voice, F1-контур.

Ограничение: это доказывает **путь источника**, а не идентичность стема.

## 6. Критерии

| Критерий | Значение |
|---|---|
| **PASS** | сценарий реально выполнен, ожидаемый инвариант наблюдён, есть артефакт (скрин/лог/NDJSON) |
| **FAIL** | сценарий реально выполнен, инвариант нарушен, есть артефакт |
| **NOT-REACHABLE** | сценарий нельзя выполнить на текущем стенде; причина записана |
| **RUNTIME-REQUIRED** | сценарий доступен только после инструментации (T3.3 GO) |

Запрещено: объявлять FAIL по статическому коду; объявлять PASS по отсутствию FAIL.

## 7. Главный критерий доказательства

```text
несовпадение producer clocks ≠ доказанный скачок.
```

Скачок считается доказанным только по трассе конкретного кадра, где указано:
`producer · role · identity · generation · source domain · source timestamp · sr · mapping anchor · latency components · published tContent · selected consumer source · rendered transport position`
и назван **переход**, на котором возникло расхождение (например: source→mapping, mapping→publication, publication→presentation).

## 8. Минимальный план запуска (после GO)

1. Поднять dev-стенд, открыть `?s702Test=1&pvizFix`, снять baseline.
2. Сценарии 1/2/5/7 пассивно (10 с каждый), с probe NDJSON.
3. Повторить при `?pvizSrc=<валидный JSON>` и `<битый URL>`.
4. Если продуктовая сцена смонтируется после фикса стенда — сценарии 3/4/6/10.
5. Сценарии 8/9/11/12 пометить NOT-REACHABLE с причиной.
6. Собрать таблицу: сценарий / результат / evidence / что не проверено.

## 9. Отдельная задача на instrumentation (НЕ реализовывать без GO)

**T3.3-PROPOSAL:** покадровый trace-hook, публикующий 12 полей одного кадра в ring-buffer (без изменения payload и без записи в стор), с выгрузкой NDJSON по команде. Требует OWNER GO на T3.3. В этом пакете только предложение.
