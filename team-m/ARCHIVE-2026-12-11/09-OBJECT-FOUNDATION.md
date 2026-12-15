# 🗄 ОБЪЕКТ 10 · FOUNDATION + PERSISTENCE

**Разведчик:** explore · **Принято:** 007, 11.12 · ветка `pitch-solutions-2026-12-10`, HEAD `93abfd9` · READ-ONLY.
**Зона:** `src/foundation/` · `src/boot/` · `src/services/idb.service.ts` · `src/runtime/` · `src/utils/` · ZIP-конвейер · `js/` и `src/js/`.

---

## 1. Инвентарь

| Слой | Файлы | LOC | Точка входа | Вердикт |
|---|---|---:|---|---|
| EventBus ядро | `event-bus.ts` 124 · `types.ts` 89 · `facade.ts` 279 · `index.ts` 9 | 501 | `main.tsx:5,28` → `boot/registry.ts:1,28` | живой |
| Каналы-хелперы | `channels/*.ts` (6) | 58 | экспорт `index.ts:4-9` | **4 из 6 без потребителей** |
| Wrappers | `wrappers/*.ts` (17) | ~1 360 | 16 через `boot/registry.ts:29-46`; `block-editor-events.ts` не зарегистрирован | 1 сиро��а, 2 пустышки |
| Central Bridge | `reactions/stem-engine-sync.ts` | 250 | `boot/registry.ts:30` | живой, V3-pipeline напрямую |
| initRegistry | `registry/initRegistry.ts` | 104 | `boot/registry.ts:48` + `character/*` | живой |
| boot | `aetherBoot` 227 · `legacyHost` 496 · `registry` 49 · `devHooks` 62 · `track-urls` 87 · `boot-splash` 31 | 952 | `main.tsx:8-12,28-51` | смешанный: V3-boot + legacy-хосты |
| runtime | `visual/css-var-batch.ts` | 71 | 5 потребителей | живой |
| IDB | `services/idb.service.ts` | 724 | **23 файла импортируют** | живой, 3 базы |
| utils (prod) | 20 файлов | 2 071 | — | `storage.ts` мёртв |
| ZIP-конвейер | `zip-export.service` 206 · `zip-preflight` 101 · `zip-transcode-pipeline` 132 · `zip-logger` 87 · `mp3-transcoder` 225 · `mp3-transcoder.worker` 95 | 846 | `SyncEditorPanel.tsx:17,198`; `batch-publish.service.ts:4,66` | живой + тесты |
| js-оболочки (корень) | 5 файлов | 1 975 | `index.html:522-527` | legacy, все грузятся |
| TS-«проводники» `src/js/` | 10 файлов | 1 437 | `legacyHost.ts:4-10` + импортёры aiHub | полу-legacy |

⚠️ **Версия IDB не пинуется:** `indexedDB.open(DB_NAME)` без версии — `idb.service.ts:149`; история «последняя v10» — только комментарий `:11-13`. Тезис «IDB v8» в коде не подтверждается.

---

## 2. Карта зависимостей

| Потребитель | Что реально использует | Факт |
|---|---|---|
| `V3StatePublisher.ts:1,86,100,118` | `eventBus.publish` Audio: seek/rate/playback | прямой обход facade |
| `AutoMixController.ts:10,53` | `eventBus.subscribe` | **единственный prod-subscriber вне foundation** |
| `TransportBar.tsx:6,49`, `WaveformCanvas.tsx:10,446` | publish `seek-position-changed` | прямой publish |
| `V3DataInterceptor.ts:277-278` | `AudioBus.trackLoaded` | единственный потребитель AudioBus |
| `lyrics.service.ts:134-135` | `SyncBus.lyricsRendered` | единственный потребитель SyncBus |
| `main.tsx:5,35`, `legacyHost.ts:1,44`, `boot/registry.ts:1,28` | `bridgeFacade` | destroy/init |
| `boot/registry.ts:29-47` | все 16 wrappers + stem-engine-sync + practice-journal | единственная площадка |
| `character/index.ts:8`, `character/notify-bridge.ts:40` | `registerInit` | 2 живые регистрации |
| `character/layer2-report-emitter.ts:27` | `registerInit` | **мёртво**: файл никто не импортирует |
| `idb.service.ts` | 23 импортёра (`track.loader.ts:11`, `catalog.store.ts:6`, `upload.service.ts:11`, `practice-journal/idb.ts:10`…) | живой центр |
| `zip-export.service.ts` | `SyncEditorPanel.tsx:17,198`, `batch-publish.service.ts:4,66` | 2 потребителя |
| `utils/storage.ts` | 0 prod-импортёров | мёртв, hold-list `scripts/reach-holdlist.json` H-1c |
| `src/js/utils/*` | только `ai-chat-ui.ts:2,4,5` | живые через UI |

**Мёртвые wrappers:** `block-editor-events.ts` (0 импортёров, hold-list `reach-holdlist.json:8`) · `plate-events.ts:14-17` (пустое тело, 0 подписок) · `cover-events.ts:16-23` (две подписки с TODO-пустышками).

**Мёртвые каналы:** **Practice** — 0 подписчиков вне тестов (`types.ts:58-63`, facade `:55-60`; practice-journal слушает document напрямую `init.ts:141-148`). Хелперы `TrackBus`/`CatalogBus`/`UIBus`/`PracticeBus` без prod-потребителей (`index.ts:5-9`). События `sections-updated` (0 dispatchers) и `camera-permission-resolved` (0/0, признано `facade.ts:51`) — мёртвые mapping'и.

---

## 3. Мёртвое / legacy

### js-оболочки (1 975 строк, грузятся `index.html:522-527`)

| Файл | LOC | Глобал | Живые потребители |
|---|---:|---|---|
| `audio-facade-v3.js` | 294 | `window.audioEngine` (`:293`) | 30+ файлов через `(window as any).audioEngine` |
| `lyrics-display.js` | 55 | `window.lyricsDisplay` (`:56`) | `legacyHost.ts:50` патчит TS-прототипом (`lyrics.service.ts:321-340`); `registerLyricsService` (`:316`) не вызывается |
| `track-catalog.js` | 319 | `window.trackCatalog` (`:319`) | 14 файлов |
| `marker-manager.js` | 83 | `window.markerManager` (`:82`) | `legacyHost.ts:53`, `markers-events.ts:36-50`, 11 файлов |
| `monitor-mix.js` | 1 224 | `window.monitorMix` (`:1218`) | `monitor-events.ts:33`, `MonitorEngine.ts`, `monitor.store.ts:174` |

`frozen-zones-v2.md:25` оценивает js-слой в «~1 000» строк — фактически **1 975**.

### V2-упоминания в живых комментариях (носитель мёртв, комментарий врёт)

| file:line | Цитата-факт |
|---|---|
| `stem-engine-sync.ts:3` | «legacy-движок (V2-делегация снесена W2b)» — V2-ветки в файле нет |
| `stem-engine-sync.ts:15` | `V2_POLL_INTERVAL = 200` — опрос ждёт «готовность V2» |
| `position-sync.ts:41` | «AudioEngineV2 имеет getCurrentTime()» — файла нет |
| `position-sync.ts:45,55` | «V2 polling»/«при V3 (есть стемы)» — фактически `getTransport()?.currentTime:48` |
| `audio-events.ts:16` | «seek patching (monkey-patch window.audioEngine — V3 не нужен)» |
| `audio-events.ts:111` | «V2 FR-014 не должен влиять на V3» |
| `loop-events.ts:60` | «V2 path: ae.setLoop» — живая ветка на `window.audioEngine:21,44` |
| `aetherBoot.ts:31` | `if (!transport) {return} // V2 not available` |
| `aetherBoot.ts:55,162-166,209,220` | «параллельно V2», «V2 продолжает играть», «V2 continues» |
| `V3StatePublisher.ts:135` | перечисляет FROZEN-мосты `lyrics.bridge:171`, `audio.bridge:149`, `audio-reactive.bridge:132`, `stem-reactive.bridge:251` и `AudioEngineV2.ts:1962` — **все снесены** |
| `engine-v3/index.ts:3` | «AETHER v3.0 — FINAL (Sonnet)» |

### Неиспользуемые экспорты

| file:line | Экспорт | Prod-потребители |
|---|---|---|
| `event-bus.ts:86,112,117` | `subscribeChannel`, `clearChannel`, `clear` | только тесты |
| `event-bus.ts:16` | `_globalListeners` | нельзя добавить (нет API) |
| `facade.ts:258` | `subscribeOnce` | 0 |
| `initRegistry.ts:43,100` | `unregister`, `_reset` | `_reset` только тесты, `unregister` 0 |
| `idb.service.ts` | `saveMarkers:382`, `getMvsepProcessingTracks:314`, `isCatalogCleared:600`, `clearCatalogClearedFlag:606`, `getUserByName:421`, `migrateGuestTracksToProfile:445`, `migrateGuestMyMusicToProfile:473` (no-op `:473-477`), `getFullScene:541`, `clearScenesForTrack:557`, `deleteStepImagesByPrefix:681` | 0 |

### Дубли IDB-операций
- `saveMarkers:382-389` = `updateTrackField` + JSON-клон.
- `getMvsepProcessingTracks:314` ⊂ `getMvsepResumableTracks:326` (обе читают `getAllTracks()`).
- `setCatalogCleared/isCatalogCleared/clearCatalogClearedFlag:595-611` дублируют generic `load/saveAppStateValue:615-630`.
- Store `temp_audio_files` создаётся (`:164-165`), но не читается/пишется нигде.
- `getDB():297-299` возвращает **журнальную** БД `beLive_journal`, а не `TextAppDB` — имя обманчиво.

---

## 4. Магические числа / хардкоды / ключи

| file:line | Значение | Смысл |
|---|---|---|
| `idb.service.ts:10` | `'TextAppDB'` | fallback; `index.html:146-147` задаёт реальные имена; `__DB_NAME__FALLBACK` никто не читает |
| `idb.service.ts:139` | `OPEN_TIMEOUT_MS = 15000` | открытие без версии |
| `idb.service.ts:256-257` | `'beLive_journal'` / `'practice_log'` | вторая БД |
| `idb.service.ts:481-482` | `'beLive_scenes'`, version 1 | третья БД |
| `idb.service.ts:575-609` | `'playlists_v1'`, `'catalog_cleared_v1'` | ключи app_state |
| `idb.service.ts:649,663-664,689,708-710` | `schemaVersion:1`, `rec_img_`/`rec_html_`, `trackId:'rec'` | строковый trackId в number-поле `BlockScene.trackId` (`:99`) |
| `stem-engine-sync.ts:15,33` | 200 мс · 6 music-stem id | V2-опрос |
| `position-sync.ts:17` | 100 мс | 10 Hz poll |
| `markers-events.ts:77-93` | 120/2000/15000/100/5000 | settle-poll / VOC-await / bind-retry |
| `blocks-events.ts:43,49` | 100 / 300 мс | setTimeout после события |
| `lyrics-events.ts:81,135,155-156,180-181` | 3000/1000/50/250 | throttle/retry |
| `track-events.ts:44` | 2000 мс | холодная синхронизация (не очищается в cleanup `:79-81`) |
| `mode-events.ts:23,29,91` | `'bl-rehearsal-volumes'`, `v===2`, 100 мс | localStorage-схема |
| `loop-events.ts:34-35` | 0.05 / 1200 / 0.01 | окно конца петли |
| `aetherBoot.ts:60-61` | `MAX=3`, `[1000,2000,4000]` | retry pipeline |
| `devHooks.ts:21,41,53` | `4001`, `'belive:user-profile'`, **`'test-rehearsal-secret-2026'`** | 🔴 хардкод-секрет |
| `legacyHost.ts:433,446` | `'deepseek/deepseek-chat-v3-0324'` | дефолтная модель дважды |
| `stem-transcode.config.ts:19-48` | приоритеты · 128/64 kbps · slack 1 MB · 240 s · 50/300 MB | бюджет ZIP |
| `zip-logger.ts:58` | `8 * 1024 * 1024` | SUSPECT-гейт |
| `audio-context-manager.ts:8,22` | 44 100 · 3000 мс | ZIP AudioContext |

---

## 5. Имена моделей/агентов

| file:line | Цитата |
|---|---|
| `foundation/reactions/stem-engine-sync.ts:5` | «Sonnet C: одно место вместо 6 копий dual-call» |
| `foundation/registry/initRegistry.ts:4` | «Phase 2 (002/R2)» |
| `foundation/reactions/stem-engine-sync.ts:23,216,247` | «009: __v3Active…», «009-fix#1», «верификация 009» |
| `foundation/event-bus/wrappers/lyrics-events.ts:74` | «GUARD-36 (30.08, фикс 007)» |
| `boot/aetherBoot.ts:25` | «009-W2b-restore» |
| `js/ai/registry.ts:155` | «TODO(M007/Mac, GPT A–E)» |
| `audio/engine-v3/index.ts:3` | «AETHER v3.0 — FINAL (Sonnet)» |

---

## 6. Сверка доков с кодом

| Док | Утверждение | Факт |
|---|---|---|
| `eventbus-v2.md:66` | «Dedup: 50ms окно» | в `event-bus.ts:18-50` дедупликации нет |
| `eventbus-v2.md:67` | «Error isolation» | в `publish` нет try/catch |
| `eventbus-v2.md:68` | «source-tag `'v2'\|'v3'`» | сигнатура `publish` (`:18-22`) source не имеет |
| `eventbus-v2.md:42` | «~19 wrappers в активном использовании» | 17 файлов, 16 зарегистрированы, 1 сирота |
| `central-bridge.md:16,35,43` | `V2Adapter.delegateSync`, `AudioEngineV2` | файлов нет; код пишет в pipeline (`stem-engine-sync.ts:135-136,148-149,159-160,171-172,191-194`) |
| `central-bridge.md:42,44` | «164 строки», «6 тестов» | **250 строк; 4 `it(`** |
| `init-registry.md:19,47` | `registerInit('id', { init })` | API одноаргументный: `registerInit({ id, init })` (`initRegistry.ts:29`) |
| `init-registry.md:40` | «104 строки» | верно |
| `zip-pipeline.md:108` | «Authority: handleExportZip() in SyncEditorPanel» | логика вынесена в `zip-export.service.ts:42` |
| `zip-pipeline.md:43-47,81-82,102,130-133,141` | экспорт `scenes/` и `export.json.scenes` | `zip-export.service.ts` пишет только `backgrounds` (`:187,190`); scenes считаются для preflight, а импорт (`upload.service.ts:1105`) их ждёт → **экспорт/импорт несимметричны** |
| `zip-pipeline.md:21` | «ZIP ≤ 50MB» | скачивание в браузер 300 MB (`stem-transcode.config.ts:48`, `SyncEditorPanel.tsx:203-205`) |
| `ADR-0004` | 8 шагов удаления V2, `js/` 1832 LOC, 9 мест `VITE_ENGINE` | `AudioEngineV2.ts` уже удалён; `js/` = 1 975; env читается в 1 месте (`engine-mode.ts:5`), но `ENGINE_MODE`-ветки в 23 файлах |
| `ADR-0006` | «запрещено: стор A подписывается на стор B» | нарушено: `stores/lyrics.store.ts:116` (`useBlocksStore.subscribe`) |
| `ADR-0007` | `src/foundation/logger/` | каталога нет; 87 `console.*` в зоне |
| `ADR-0011/.gitignore:96,149` | доки агентов и team-m невидимы для git | `docs/agents` 0 tracked; `team-m` 2 tracked |
| `ADR-0014` | `team-m/`, `test-aether/`, `signalsmith-spike/` убрать/перенести | все три в корне; `belive-api` без своего `.git` в этом чекауте |
| `bridge-manifest.json:24-25,28` | ссылки на `mode-switch-events.ts`, `rehearsal-trigger-writer.ts`, `wrappers/index.ts:16` | всех трёх файлов нет |
| `event-bus/README.md:59-60` | «js-слой снесён Волной A … живой фасад audio-facade-v3.js» | `js/` = 5 файлов/1 975 строк, все грузятся |
| `frozen-zones-v2.md:25` | `js/*.js` ~1 000 строк, «Permanent frozen» | 1 975; `ADR-0004` шаг 7 требует их снести — доки противоречат друг другу |

---

## 7. Что держит frozen-эру (живые зависимости от старого слоя)

| Зависимость | Где живёт | Кто держит | Класс |
|---|---|---|---|
| `window.audioEngine` | `js/audio-facade-v3.js:293` | wrappers `audio-reactive.ts:40`, `stem-reactive.ts:56,104`, `loop-events.ts:21,44`, `markers-events.ts:80`; 30+ файлов | **блокер** |
| `window.lyricsDisplay` | `js/lyrics-display.js:56` | `legacyHost.ts:50`; `lyrics-events.ts:118,130`; `blocks-events.ts:19` | **блокер** |
| `window.markerManager` | `js/marker-manager.js:82` | `legacyHost.ts:53-279`; `markers-events.ts:36-50`; 11 файлов | **блокер** |
| `window.trackCatalog` | `js/track-catalog.js:319` | 14 файлов (App, SyncEditorPanel, track.loader…) | **блокер** |
| `window.monitorMix` | `js/monitor-mix.js:1218` | `monitor-events.ts:33`; `MonitorEngine.ts`; `monitor.store.ts:174` | **блокер** |
| `window.app` host-stub | `legacyHost.ts:21-39` | `MonitorEngine.ts:49`, `monitor.store.ts:174`, `mode-switch.service.ts:16`, `useBackgroundManagers.ts:69` | **блокер** |
| `window.idbService` | `legacyHost.ts:392-394` | `upload.service.ts:608,627,1172`, `UploadPanel.tsx:667`, `MixerPanel.tsx:162`, `QuickToggles.tsx:119,162` | **блокер** |
| флаг `__v3Active` | writer `aetherBoot.ts:26-27`, readers `V3DataInterceptor.ts:145,215,238` + 36 вхождений | 15 копий условия `orchestrator.all().length > 0` | **блокер** (нет source-of-truth) |
| `__belive.pipeline` из `window` | `aetherBoot.ts:109` | `stem-engine-sync.ts:135,148,159,171,191,219` | **блокер** (чтение через any) |
| `ENGINE_MODE` двойные ветки | `engine-mode.ts:5` (default `'v3'`) | 23 файла | средний |
| Facade monkey-patch `EventTarget.prototype` | `facade.ts:101-159` | весь legacy-слой диспатчит CustomEvent'ы | **блокер** по природе |
| `ModalBlockEditor` shim | `index.html:531-548` | `block-editor-events.ts:18` (no-op) | косметика |
| js-фасад в тестах | `audio/audio-facade-v3.test.ts:14` (`?raw`) | держит `js/audio-facade-v3.js` от удаления | средний |

**Итог:** foundation-слой технически готов жить без V2, но **6 глобал-хостов** (`audioEngine`, `lyricsDisplay`, `markerManager`, `trackCatalog`, `monitorMix`, `app`) и `window.idbService` образуют канал, через который legacy-оболочки `js/` связаны с TS-миром. Именно они, а не `AudioEngineV2` (уже удалён), удерживают эру.
