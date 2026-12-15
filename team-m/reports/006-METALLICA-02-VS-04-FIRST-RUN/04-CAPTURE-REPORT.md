# 04-CAPTURE-REPORT · 04-side only

**TASK:** TASK-006-METALLICA-02-VS-04-EXACT-PASS · **MODE:** OPTION 3 (04-side capture only)
**DATE:** 2026-12-12 · **RUN FOLDER:** `team-m/reports/006-METALLICA-02-VS-04-FIRST-RUN/`

## Вывод

04-сторона снята полностью и воспроизводимо: ZIP импортирован через file chooser, строка каталога подтверждена (`FULL`), Репетиция открыта, compact и fullscreen PitchLine сняты, read-only diagnostics сохранены, 9 окон сняты по предварительным временам с `ALIGNMENT UNCERTAIN`. 02-сторона отсутствует → сравнение не выполнялось, победитель не выбирался.

## Проверено

| # | Проверка | Результат | Артефакт |
|---|---|---|---|
| 1 | ZIP SHA-256 | `5dd8a15b99b9bd99a29690712492446c221b50c2dd5ea5a1bdd4f4e7f0d9a54f` = совпадает с контрактом | shell |
| 2 | Импорт | только file chooser (ПОРТ → File chooser → setFiles), без drag-drop | `diagnostics/003-import.log` |
| 3 | Строка каталога | `Metallica — The Unforgiven II`, бейдж `FULL` | `diagnostics/003-import-verify.json` |
| 4 | Стемы | routeCheck: `vocals, drums, bass, keys, guitar, other` на bus A, все audible, `hasBuffer=true` | `diagnostics/007-diagnostics.json` |
| 5 | Репетиция | вход выполнен, длительность `396.46 s` (6:36) | `diagnostics/004-rehearsal.json` |
| 6 | Compact PitchLine | canvas `[640,110,640×252]` | `screenshots/005-compact-pitchline.png`, `diagnostics/005-compact-pitchline.json` |
| 7 | Fullscreen PitchLine | открыт (`Пич · вся партия`), закрыт через `✕` | `screenshots/006-fullscreen-pitchline.png`, `diagnostics/006-fullscreen-pitchline.json` |
| 8 | Diagnostics | read-only снимок `window.__belive`; мутаций не было | `diagnostics/007-diagnostics.json` |
| 9 | Окна W1-W9 | 9 пар compact/full; фактические позиции записаны | `screenshots/010..027`, `04-SECTION-MAPPING.md` |
| 10 | Pitch-globals | `__pviz*` существуют, но пусты (`refFrames=0`, `oct=null`) и на паузе, и при игре в fullscreen | `diagnostics/008-pviz-globals.json`, `009-pviz-shapes.json`, `010-pviz-shapes-playing.json` |

### Окна (04-сторона, только предварительные времена)

| W | target (02, предв.) | actual 04 | Δ | Alignment |
|---:|---|---|---:|---|
| 1 | 0:40 | 0:40 | 0 | ALIGNMENT UNCERTAIN |
| 2 | 0:52 | 0:52 | 0 | ALIGNMENT UNCERTAIN |
| 3 | 1:24 | 1:25 | +1 s | ALIGNMENT UNCERTAIN |
| 4 | 1:44 | 1:45 | +1 s | ALIGNMENT UNCERTAIN |
| 5 | 2:12 | 2:12 | 0 | ALIGNMENT UNCERTAIN |
| 6 | 2:44 | 2:44 | 0 | ALIGNMENT UNCERTAIN |
| 7 | 3:08 | 3:08 | 0 | ALIGNMENT UNCERTAIN |
| 8 | 3:28 | 3:29 | +1 s | ALIGNMENT UNCERTAIN |
| 9 | 3:32 | 3:33 | +1 s | ALIGNMENT UNCERTAIN |

Позиции читались из мм:сс индикатора → точность ±1 s; окна с 02 не сверялись и не подгонялись.

### Diag snapshot (кратко)

- transport: `state=playing`, `rate=1`, `duration=396.46`, `loopEnabled=false`, `pos≈58.9` на момент снятия;
- backendState: `activeBackend=stretch`, `intendedBackend=direct`, `stemCountA=6`, `audibleBusCount=1`;
- routeCheck: `ok=true`, 6 audible routes;
- `trackUrlsReady`: `trackId=1797083606958`, `generation=1`;
- pitch-globals: `__pviz, __pvizA8, __pvizOct, __pvizSolo, __pvizDraw, __pvizBridgeRaw, __pitchOwner=bridge, __pvizR43, __pvizJitter`.

## Риск

- Нормализация имён: 6 fullscreen-снимков W4–W9 были созданы с именами `0161/0181/…` (склейка вместо +1) и переименованы в `017/019/021/023/025/027`. Содержимое не менялось; SHA256SUMS.txt пересчитан после переименования.
- Октавные события по 04 числом не извлечены: pitch-globals пусты. Оценка возможна только глазами по PNG (vision NOT-VERIFIED).
- `activeBackend=stretch` при `intendedBackend=direct` — наблюдение; нормален ли фолбэк, не установлено (NOT-VERIFIED).
- Приложение в isolated-профиле дважды теряло состояние при крашах в этой сессии (ANOMALY-015): артефакты прогона сохранены на диске, но IDB не durable.
- Микрофон запрещён (headless) → живой ввод Пич не проверялся.
- Времена окон взяты с чужих глаз (02-скриншоты) и не перепроверены → alignment uncertain by construction.

## Следующий шаг

Для настоящего сравнения нужен один вход: машинно-читаемый экспорт контура 02 (MIDI не годится) **или** отдельно одобренный vision-путь. Тогда Phase A заполняется, и я собираю 02-карту + сравнительный отчёт по уже снятым 04-окнам.
