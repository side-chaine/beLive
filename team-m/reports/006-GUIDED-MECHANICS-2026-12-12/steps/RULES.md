# RULES · Rehearsal mechanics (006 autonomous watch · 2026-12-12)

Каждое правило подтверждено действием в isolated Playwright; где не подтверждено — помечено.

## Подтверждённые правила

### RULE-001 · автозапуск
trigger: вход в трек из каталога
expected_ui: воспроизведение стартует само (позиция растёт без клика)
uncertainty: none

### RULE-002 · индикатор Play/Pause
trigger: автозапуск; затем клики Play/Pause
expected_ui: после входа `aria-pressed=false` при реальном воспроизведении (десинк). После явного клика индикатор синхронизируется (`true` = играет)
uncertainty: почему начальное состояние не синхронизировано — NOT-VERIFIED

### RULE-003 · пауза
trigger: клик Play/Pause во время воспроизведения
expected_ui: позиция замирает (2:03 → 2:03), `aria-pressed=false`
uncertainty: none

### RULE-004 · seek по блоку трекмапа
trigger: клик по блоку `Verse 2`
expected_ui: позиция переходит к началу блока (2:05 → 1:21)
uncertainty: none

### RULE-005 · подсегменты блока
trigger: клик `II` внутри `Verse 2`; клик `∞`
expected_ui: `I/II/III` = порядковые вхождения блока; клик = seek к началу вхождения (`Verse 2 II`: 1:21 → 1:35; `Chorus 3`: I=299 s, II=324 s, III=342 s). `∞` = loop-toggle: диапазон блока включается в транспорте (81.33–107.27), внутренний текст `∞` меняется, className нет; при игре позиция перескакивает с конца в начало (103.5 → 87.66)
uncertainty: none по seek-семантике; loop-wrap подтверждён

### RULE-006 · режимы Concert / Karaoke
trigger: переключение режима
expected_ui: Voc → 0, остаются только строки текущего текста + индикатор `2→4` (Concert и Karaoke одинаково). `Rehearsal` воз��ращает полный UI

### RULE-007 · Studio (нижний док)
trigger: кнопка `Studio`
expected_ui: док с табами `Stems | Visual`, микшер стемов `Bas Drm Gtr Key Oth Vox` с тумблерами `M`/`S` (активный получает класс `_active_`), выбор микрофона, текст песни
uncertainty: `S` (solo) не проверялся

### RULE-008 · Sync (редактор)
trigger: кнопка `Sync`
expected_ui: полноэкранный редактор текста, тулбар: `Back · Loop · Follow · Markers · Blocks · − · + · M · Add · Undo · Redo · Del · ‹ Lines › · Align · ZIP · TG · Publish · Save`
uncertainty: Loop/Follow кликнулись, но внешнего изменения состояния не видно (NOT-VERIFIED)

### RULE-009 · Тон
trigger: кнопка `Тон`
expected_ui: «Тон · генератор партий для проверки Пич»; `Space` сустейн, `↑↓` октава, `←→` транспон, `Esc` закрыть; закрывается кнопкой `✕`
uncertainty: Esc при фокусе вне панели НЕ закрыл (проверено); работа Space/↑↓ визуально не подтверждена (NOT-VERIFIED)

### RULE-010 · DNA
trigger: кнопка `DNA`
expected_ui: панель `STRUCTURE` (сегменты A/P/B/S/C/O, последовательность, `↻`), метаданные (GENRE/KEY/BPM/ENERGY/LABEL/RELEASE/SIMILAR), `Analyze Audio`, эксперты `Coach/Analyst/Structure/Harmonic`; закрывается кнопкой `ESC ✕`

### RULE-011 · док
trigger: `▾` (title `Collapse dock`) / `▴`
expected_ui: док сворачивается и разворачивается

### RULE-012 · VMix
trigger: кнопка `VMix OFF`
expected_ui: переключается в `VMix ON` и обратно, независимо от микрофона

### RULE-013 · Space
trigger: `Space`
expected_ui: play/pause; `aria-pressed` переключается корректно

### RULE-014 · стрелки
trigger: `←` / `→` на паузе
expected_ui: seek ровно ±2 s. `Shift+→` позицию не меняет

### RULE-015 · dock-панели
trigger: кнопки дока
expected_ui: `Studio` = микшер стемов (M/S, активный класс `_active_`); `Quest` = запись тейков (`Scenario · COMPARE Off/Solo · I/V/M · Take 1-3 ● RECORD`); `Show` = «Сценарий презентации» (`Начать сценарий`); `Split` = routing/mix (`ROUTE · SPLIT Music with me 15% · TIMING · LINE UP 🔒 · ADJUST · AUTO MIX · Back Vocal 30% · уро��ни секций 30%`); `Notes` = панель тейков (`🎤 Mic · V1 · старый · vocal · ⏸ · C2-C6`)
uncertainty: `Styles` — видимого эффекта нет (NOT-VERIFIED)

### RULE-016 · Concert / Karaoke
trigger: переключение режима
expected_ui: `Voc 0`, только текущие строки текста, индикатор `2→4`. Полный UI возвращается в `Rehearsal`

### RULE-017 · Sync editor
trigger: `Sync`
expected_ui: тулбар `Back · Loop · Follow · Markers · Blocks · − · + · M · Add · Undo · Redo · Del · ‹ Lines › · Align · ZIP · TG · Publish · Save`

### RULE-018 · DNA
trigger: `DNA`
expected_ui: STRUCTURE-карта (A/P/B/S/C/O + последовательность), метаданные, `Analyze Audio`, эксперты; закрытие кнопкой `ESC ✕`

### RULE-019 · Тон
trigger: `Тон`
expected_ui: генератор партий (`Space` сустейн · `↑↓` октава · `←→` транспон · `Esc` закрыть); закрывается `✕`; `Esc` при фокусе вне панели не работает (проверено)

## Аномалии (продолжение)

### ANOMALY-010 · контролы под оверлеем
`mic-btn` [1055,672,53×21] top=`_tab_ah0ur_30`; `bot-🤖` [419,671,43×22] top=`DIV`; `live-btn` [813,10,63×33] top=`DIV` → клики перехватываются чужим слоем (Playwright timeout). `guest-🎤` — topIsSelfOrChild=true, кликается.

### ANOMALY-011 · контролы 0×0
`#bpm-down`, `#bpm-up`, `#bpm-value`, `#instrumental-volume`, `#vocals-volume`, `#ai-input`, `Prev`, `Next` → rect 0×0 при `display/visibility` нормальных. Клики невозможны.

### ANOMALY-012 · внешние сервисы (сеть песочницы)
- `lrclib.net`, `is1-ssl.mzstatic.com`, `api.getsong.co` → QUIC/network timeout;
- `ws.audioscrobbler.com` → CORS blocked;
- `musicbrainz.org` → ERR_CONNECTION_CLOSED;
- `telegram.org/js/telegram-widget.js` → ERR_CONNECTION_CLOSED;
- AI Coach suggestion → `Failed to fetch`.

### RULE-020 · loop по блоку
trigger: `∞` на блоке
expected_ui: `transport.loopEnabled=true`, `loopStart/loopEnd` = границы блока (Verse 2: 81.33–107.27). При воспроизведении позиция доходит до конца и перескакивает в начало: `103.5 → 87.66` после 9 с.

### RULE-021 · diagnostics API
`window.__belive` = живой диагностический объект: `transport, routeCheck, pipeline, micSource, monitorRouter, stemOrchestrator, deviceManager, currentTime, trackUrls, trackUrlsReady`.
- `pipeline`: `getBackendState()`, `getRouteCheckReport()`, `assertRouteIntegrity()`, `muteStem()`, `setStemVolume()`, `liveStems`, `stretchPool`, `vocalReferenceTap`;
- `transport`: `state`, `playbackRate`, `loopEnabled/loopStart/loopEnd`, `play/pause/stop/seek/setPlaybackRate/setLoop/clearLoop`;
- `stemOrchestrator`: `addStem/get/all/playAllAt/pauseAll/…`.

### ANOMALY-014 · backend mismatch
`getBackendState()`: `activeBackend: "stretch"`, `intendedBackend: "direct"`, `stemCountA: 6`, `audibleBusCount: 1`. Route-check: `ok: true`, 6 audible routes (vocals/drums/bass/keys/guitar/other). Нормален ли фолбэк в stretch при intended=direct — NOT-VERIFIED.

### RULE-022 · PitchLine fullscreen (поведение)
trigger: `⛶` (title `Fullscreen PitchLine`) в панели Пич
expected_ui: открывается полноэкранный оверлей. В нём ДВА canvas: sidebar `[640,110,640×252]` и полноэкранный `[12,57,1256×631]`; клик по БОЛЬШОМУ canvas закрывает оверлей. `✕` тоже закрывает. `Esc` НЕ закрывает (проверено дважды).
uncertainty: OWNER сообщает, что клик по канвасу «иногда делает как было, а иногда сворачивает». В моей среде: 7/7 кликов = корректный выход в обычный layout. Вариант «свернуло» не воспроизведён → NOT-VERIFIED. Возможные факторы: точка клика (центр/край), открытая нижняя панель, гонка рендера.

### ANOMALY-015 · потеря состояния при рестарте isolated-браузера
После краха страницы / рестарта MCP браузер открывается на `about:blank`, IndexedDB пуст → импортированный трек исчезает (наблюдено дважды). Состояние не durable.




## Аномалии

### ANOMALY-001 · темп-кластер 0×0
`#bpm-down`, `#bpm-up`, `#bpm-value`: layout 0×0 → клики невозможны (timeout). Текст `−5 100% +5` при этом есть в innerText.

### ANOMALY-002 · stem pan инертен
`[StemEngineSync] stem pan not supported by any engine (FR-007) — fader is inert` (console warning).

### ANOMALY-003 · микрофон
`[s702:v2] initFromMic failed: MicAcquireError … permission-denied` (headless — ожидаемо). Кнопка `🎤` не кликается (timeout).

### ANOMALY-004 · слайдеры громкости 0×0
`#instrumental-volume`, `#vocals-volume`, `.volume-control`: layout 0×0 → клики невозможны.

### ANOMALY-005 · Live-режим
Кнопка `Live` не кликается (timeout; вероятно disabled «Скоро»).

### ANOMALY-006 · кнопка 🤖
Не кликается (timeout).

### ANOMALY-007 · #ai-input
Поле чата найдено, но не кликается/не типизируется (timeout).

### ANOMALY-008 · AI Coach
Клик по подсказке «Разбери структуру трека» → в панели `✦ Failed to fetch` (внешний AI-сервис недоступен из песочницы).

### ANOMALY-009 · паттерн «resolved but not actionable»
Пять разных контролов (bpm, mic, 🤖, #ai-input, Live) резолвятся, но не проходят actionability. Причина не установлена: 0×0, disabled или перекрытие слоем. NOT-VERIFIED.
