# STAND READINESS CHECK · 2026-12-14

**Режим:** проверка готовности стенда перед Layer 0. Код, конфиг и frozen-зоны не менялись. Проверка выполнена по OWNER GO; Layer 0 не запускался.
**Репозиторий:** `/home/nikit/projects/beLive` · HEAD `b2c77fc` · DIRTY 453.
**Браузер:** Playwright Chromium (headless) · dev-стенд Vite `http://localhost:5173/beLive/` (поднят и погашен после проверки).

## 1. Результаты

| # | Условие | Результат | Доказательство |
|---|---|---|---|
| R1 | Dev-стенд отвечает | **PASS** | `curl` → HTTP 200 |
| R2 | Вход в приложение без логина | **PASS** | Welcome-экран → кнопка «Пропустить →» → рабочее приложение |
| R3 | Sandbox-рейл монтируется в `?s702Test=1&pvizFix` | **PASS** | `aside[data-rail]` + canvas существуют; после шага R2 |
| R4 | Reference видим в песочнице | **FAIL (by design)** | clean-режим: `refInvisible = clean && !r3Ref` (`PitchCanvas.tsx:755`); `?r3=1` ранее дал пустую страницу + 145 console errors, причина не установлена → NOT-VERIFIABLE |
| R5 | Продуктовая сцена репетиции с рейлом | **FAIL** | Свежий профиль браузера: `TextAppDB_DEV.tracks = []`; каталог без логина не открывается; в прошлый прогон даже при треке с lyrics+markers рейл не монтировался |
| R6 | Микрофон | **FAIL** | `getUserMedia({audio:true})` → `NotAllowedError: Permission denied` |
| R7 | F1-источник (vocals stem) | **FAIL** | В свежем профиле нет треков; у локально загруженного ранее трека vocals-стема не было |
| R8 | Token accounting | **PASS** | `opencode session export` отдаёт `info.tokens/cost` |

## 2. Матрица достижимости сценариев (из 12)

```text
continuous                PARTIAL (sandbox fixture, без живого producer)
pause/resume              PARTIAL (Play переключается, кадров нет)
seek вперёд / назад       NOT-REACHABLE
rate                      PARTIAL (кнопки есть, кадров нет)
track change              NOT-REACHABLE
reference switch          PARTIAL (?pvizFix / ?pvizSrc)
silence → vocal attack    NOT-REACHABLE (mic)
mic disconnect/reconnect  NOT-REACHABLE (mic)
реальные sample rates     NOT-REACHABLE
DEV V2                    NOT-REACHABLE (нужен трек + vocal tap)
PROD                      NOT-RUN
```

## 3. Вывод

```text
STAND READINESS: NOT READY FOR LAYER 0
```

Причины: продуктовая сцена не монтируется, микрофон запрещён, F1-стема нет, Reference скрыт clean-режимом песочницы. Пассивный слой сейчас дал бы снова `NOT-REACHABLE` для большинства сценариев.

## 4. Минимальные требования для READY

1. Повторяемая продуктовая сцена без логина (демо-трек или документированный QA-стенд) — возможно, требует правки кода и отдельного GO.
2. Разрешение микрофона или fake-audio device в тестовом браузере.
3. Тестовый трек с vocals-стемом для F1.
4. Решение по clean-режиму/`?r3=1` (Reference видимость).
5. Подтверждение, что 12 сценариев достижимы хотя бы в DEV V2 и Legacy.

До этого выполнение Layer 0 не имеет доказательной ценности. Решение о способе исправления стенда — за OWNER/CEO; в этом пакете ничего не исправлялось.
