# 04-DIAGNOSTICS-INDEX

**Политика:** только read-only. Читались геттеры и поля (`transport`, `pipeline.getBackendState()`, `getRouteCheckReport()`, `liveStems`, `trackUrlsReady`, pitch-globals). Мутации через diagnostics (`seek`, `muteStem`, `setStemVolume`, `setLoop` и т.п.) **не выполнялись**.

| Файл | Что внутри | Ключевое |
|---|---|---|
| `001-bootstrap.json/.log` | стартовая загрузка приложения | пустой экран до инициализации, welcome ещё не смонтирован |
| `002-catalog-upload-tab.json/.log` | состояние после открытия каталога/вкладки | Welcome-оверлей появился позже — шаг не прошёл, зафиксировано |
| `003-import-verify.json/.log` | проверка после импорта ZIP | трек `Metallica — The Unforgiven II`, `FULL`, стем-слова в каталоге |
| `004-rehearsal.json` | вход в Репетицию | `rehearsal=true`, позиция `0:02` (автостарт) |
| `005-compact-pitchline.json` | canvas compact | один canvas `_canvas_raakm_3` `[640,110,640×252]` |
| `006-fullscreen-pitchline.json` | fullscreen | `fullscreen=true`, текст `Пич · вся партия` |
| `007-diagnostics.json` | полный read-only снимок `window.__belive` | transport playing/rate 1/duration 396.46/loop off; backend `stretch` vs intended `direct`, `stemCountA=6`; routeCheck `ok=true` 6 routes; `trackId=1797083606958`; pitchGlobals перечислены |
| `008-pviz-globals.json` | типы pitch-globals | `__pviz` (selfTest, geometry, a8, oct, r43, jitter, injectOffset), `__pvizDraw`, `__pvizBridgeRaw`, `__pvizJitter` и др. |
| `009-pviz-shapes.json` | формы данных pitch-globals на паузе | `ref/voice/windowed*` = `{}`, `oct=null`, `a8=null`, `refFrames=0` |
| `010-pviz-shapes-playing.json` | то же при игре в fullscreen | без изменений: `refFrames=0`, `notesDrawn=0`, `oct=null` |
| `004-006-rehearsal-pitch.log`, `007-section-map.log`, `010-pviz-playing.log`, `011-final-state.log` | консоль соответствующих шагов | содержит ошибки внешних сервисов (lrclib, mzstatic, telegram-widget) и mic permission-denied (headless) |

**Итог:** числовой контур 04 через diagnostics недоступен; для октавного анализа нужен либо vision-путь, либо числовой экспорт из Pitch-движка.
