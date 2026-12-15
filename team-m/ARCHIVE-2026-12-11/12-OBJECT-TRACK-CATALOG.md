# 🗄 ОБЪЕКТ 5 · TRACK LOADING + CATALOG

**Разведчик:** explore · **Принято:** 007, 11.12 · ветка `pitch-solutions-2026-12-10` · READ-ONLY.
**Срез:** `src/services` — 54 файла / 17 293 строки (34 не-тестовых = 11 619) · `src/catalog` — 29 файлов / 4 759 · `src/stem` + `src/data` — 5 / 1 326.

---

## 1. Инвентарь по доменам

| Домен | Файл | Строк | Ключевые потребители |
|---|---|---:|---|
| Загрузка/импорт | `upload.service.ts` | 1 350 | `upload.actions.ts`, `mvsep.service.ts:16`, `mvsep-polling.service.ts:33`, `first-path.service.ts:19`, `UploadPanel.tsx`, `CatalogLayout.tsx` |
| Загрузка/импорт | `upload.actions.ts` | 60 | `UploadPanel.tsx:2`, `CatalogLayout.tsx:7` |
| Загрузка/импорт | `track.actions.ts` | 242 | `App.tsx:9`, `CatalogLayout.tsx:6`, `catalog.store.ts:8`, `UploadPanel.tsx:739` |
| Загрузка/импорт | `parsing.service.ts` | 486 | только `legacyHost.ts:387,401` → `window.parsingService` |
| Метаданные | `track-meta.service.ts` | 315 | `TrackInfoBoard.tsx:4`, `track-facts.service.ts:16` |
| IDB | `idb.service.ts` | 724 | **35 импортов** |
| IDB/журнал | `practice-journal/*` | 459+162+151+26+18+49 | `boot/registry.ts:20,47`; `useJournal`, `WeekStrip`, `ContinueCard` |
| MVSEP | `mvsep.service.ts` | 596 | `first-path.service.ts:13`, `mvsep-polling.service.ts:21`, `PortPanel.tsx:17`, `mvsep.store.ts:7` |
| MVSEP | `mvsep-polling.service.ts` | 511 | `App.tsx:66,132`, `first-path.service.ts:20`, `PortPanel.tsx:18` |
| MVSEP | `mvsep-queue-log.ts` / `first-path.service.ts` | 81 / 82 | `mvsep-polling.service.ts:29` / `PortPanel.tsx:19-24` |
| Каталог | `catalog/store/catalog.store.ts` | 387 | `CatalogLayout.tsx:8`, `CatalogContent.tsx:5` |
| Фид | `catalog/feed/feed-data.store.ts` | 603 | `FeedLayout`, `FeedPostCard`, `PostComposer`, `CommentsPanel`, `App.tsx:68` |
| Фид | `feed-ui.store` / `feed.persistence` / `feed.store` / `feed.types` | 27 / 61 / 6 / 167 | barrel; `feed-data.store.ts:5`; 9 импортёров barrel |
| Обложки/мета | `cover-art.service.ts` / `cover-theme-applicator.ts` | 348 / 55 | `upload.service.ts:12`, `block-scene.service.ts:23`, `track-facts.service.ts:15` / `useBackgroundManagers.ts:9` |
| Анализ | `track-facts.service.ts` / `audio-analysis.service.ts` | 106 / 289 | `PortPanel.tsx:25` / `TrackInfoBoard.tsx:295` |
| Калибровки | `device-calibrations.ts` | 143 | `MonitorMixPanel.tsx:4` |
| Лирика/LRC | `auto-lyrics.service.ts` | 2 325 | **17 импортов**: `UploadPanel`, `upload.service.ts:13`, `cover-art.service.ts:2`, `track.loader.ts:167`, `track-facts.service.ts:18`, `blocks/c36` |
| Лирика | `lyrics.service.ts` | 338 | только `legacyHost.ts:3` |
| Лирика | `lrclib-word-alignment.service.ts` | 317 | `upload.service.ts:461`, `track.loader.ts:448`, `UploadPanel.tsx` |
| Auth | `auth.service.ts` | 232 | `App.tsx`, `mvsep.service.ts:12`, `CatalogContent.tsx:69`, `UserRoom.tsx`, `AiSection.tsx`, `WelcomePage.tsx` |
| Режимы/стемы | `mode-switch.service` / `stem.store` / `stemTypes` | 229 / 339 / 521 | `catalog.store.ts:5`, `ModeButtons`; десятки стем-потребителей |
| Прочее | `block-scene.service` / `show.html.service` / `show.image.service` / `tg-upload.service` | 375 / 52 / 64 / 85 | `BlockScenesModal`, `useBackgroundManagers`; Show-компоненты; `SyncEditorPanel.tsx:16`, `batch-publish.service.ts:5` |
| Прочее | `metrics-sync.service` / `vocal-onset.service` / `playback-orchestrator.service` | 134 / 533 / 73 | `App.tsx:74,128` / `track.loader.ts:378` / `audio-reactive.ts:15`, `stem-reactive.ts:17`, `billy.service.ts:9`, `trigger-visual.service.ts:14` |
| Presets | `data/transition-presets.ts` / `data/textStylePresets.ts` | 265 / 113 | `StylesDeck.tsx:8`, `RehearsalLyrics.tsx:13` / `text-style-events.ts:13` |

---

## 2. Главный путь загрузки трека

| Шаг | Код | Факт |
|---|---|---|
| UI → сессия | `UploadPanel.tsx:67` → `upload.actions.ts:23` → `upload.service.ts:273` | `uploadSession` — module-level singleton (`upload.service.ts:161`), не на инстанс панели |
| ZIP | `CatalogLayout.tsx:126,143` → `upload.actions.ts:39` → `upload.service.ts:760` | два прохода классификации (`:807-960`); ручное сохранение `additionalStems/overrideTitle` при сбросе (`:1009-1013`) |
| Save → IDB | `upload.service.ts:442` → `:608` | `w.idbService.saveTrack` (глобал!), id = `Date.now()` (`:514`) |
| Стемы | `upload.service.ts:611-632` | отдельная запись `updateTrackField({stemsData, stemsMode:true})` после основной; патч in-memory (`:628-630`) |
| Каталог | `upload.service.ts:635-638` | push в `window.trackCatalog.tracks` с dedup по id |
| MVSEP | `PortPanel.tsx:219` → `first-path.service.ts:54` → `mvsep.service.ts:294` → `upload.service.ts:1166` → `mvsep-polling.service.ts:132,380` → `upload.service.ts:1212` | placeholder id `Date.now()` (`:1178`), финал диспатчит `tracks-changed` (`:1276`) |
| Load | `CatalogLayout.tsx:112` → `track.actions.ts:11` (guard `:15`) → `track.loader.ts:29` | свежее чтение IDB (`:61`), лирика (`:113-117`), аудио (`:239-320`), маркеры (`:322-332`), VOC (`:353-428`), word-sync (`:430-470`) |
| Catalog UI | `track-events.ts:18-36` | `getAllTracks()` → `useTrackStore.tracksMeta`; индекс из `window.trackCatalog.currentTrackIndex` (`:29,58`) |

### Разрывы и дубли пути

| Тип | Где | Факт |
|---|---|---|
| 🔴 Два источника индекса | `track.loader.ts:35`, `track.actions.ts:13-14`, `track-events.ts:29` | play-индекс по `window.trackCatalog`, React-список и `currentTrack` — по `tracksMeta` из IDB; после push/splice порядки ра��ходятся |
| 🔴 Глобал `idbService` | `upload.service.ts:608,627,1172,1217,1340`; `track.actions.ts:44-46`; `legacyHost.ts:393` | ставится асинхронно; `deleteTrack` молча выходит без него (`track.actions.ts:46`), placeholder бросает (`upload.service.ts:1173`) |
| 🟠 Обход guard’а | `track.loader.ts:601,609` | `queueTrackJump` и `window.trackOrchestrator` зовут raw loader без MVSEP-guard (`track.actions.ts:15`) |
| 🟠 Дубль путей стемов | `track.loader.ts:239-280` vs `:281-320` vs `:516-581` | три сборки `StemLoadMap`, дважды vocals; blob URL только в non-progressive |
| 🟠 Пять реестров ObjectURL | `track.loader.ts:22,212-219`; `block-scene.service.ts:30-37`; `show.html.service.ts:5-25`; `show.image.service.ts:9-31`; `cover-art.service.ts:194-200` | единого владельца нет |
| 🟠 `stemsData` | запись `upload.service.ts:627,1268-1272`; чтение `track.loader.ts:237,256,294,525` | `stemDisplayOrder` пишется (`:1270`), не читается нигде |
| 🟠 Два save-пути | `UploadPanel.tsx:81` vs `CatalogLayout.tsx:143` | делят singleton; ZIP вручную переносит поля сессии |
| 🟠 `track-saved` | `upload.service.ts:693,702`; `CatalogLayout.tsx:107-108`; `UploadPanel.tsx:647` | событие диспатчит saveTrack, но не loader; UI-подписки зависят от порядка |

---

## 3. Мёртвое

| Что | file:line | Доказательство |
|---|---|---|
| Компоненты | `CatalogBillyChat.tsx` (151), `HeroStack.tsx` (39), `EventList.tsx` (45), `TrackScroll.tsx` (64) | 0 импортёров; `feed.types.ts:121` хранит backward-compat |
| `feed-ui.store.ts` | `:1-27` | только re-export из barrel; дубль полей в `feed-data.store.ts:30-31,40` |
| Ghost-slice в catalog.store | `catalog.store.ts:378-386` | дубль `stores/ghost.store.ts:21-29` |
| Deprecated getters | `stem.store.ts:123-128,328-338` | 0 потребителей |
| `stemDisplayOrder`/`stemAutomation` | `idb.service.ts:32-34`; запись `upload.service.ts:1270` | 0 читателей |
| 8 функций parsing.service | `parsing.service.ts:48,66,89,106,134,144,335,357` | 0 вызовов вне файла |
| 13 exports idb.service | `:314,382,416,421,427,433,438,445,473,541,557,600,681` | 0 импортёров; `migrateGuestMyMusicToProfile` (`:473-477`) — no-op |
| upload helpers | `upload.service.ts:425` (`canSave`), `:432` (`getTrackTitle`) | 0 потребителей |
| MVSEP usage-слой | `mvsep.service.ts:184`; `mvsep.store.ts:41-49,71,174-184` | 0 потребителей; `dailyUsage` никто не читает/пишет |
| Metrics-остров | `metrics-sync.service.ts:28`; `metrics.store.ts:9-16` | `scheduleSync` вызывается только из себя (`:125`); ни один action store не вызывается |
| Barrel `feed.store.ts` | `:1-6` | помечен deprecated, но 9 импортёров |
| `registerLyricsService` | `lyrics.service.ts:316` | 0 потребителей |
| `playNextInPlaylist` | `catalog.store.ts:308-312` | no-op stub |
| V2-ветка autoplay | `track.loader.ts:499-501` | жива только при `VITE_ENGINE=v2` |
| `parseLrcFile` | `parsing.service.ts:15-16` | deprecated, но жив через `lyrics.service.ts:241` |

---

## 4. Магические числа, таймауты, ретраи

| Зона | Значения | file:line |
|---|---|---|
| MVSEP API | sep_type=63 · format=0 · 50 MB · 3 ч · 10/день · 3 retry · delays 5/15/30 c | `mvsep.service.ts:23-33` |
| MVSEP polling | 6 ч cap · 3× not_found · 5 import attempts · 24 ч resume · 10/15/30/60 c adaptive · backoff 15/30/60/120/300 c · first delay 10 c | `mvsep-polling.service.ts:74-98,155` |
| MVSEP boot | first path 5 c; resume через 2 c | `first-path.service.ts:69`; `App.tsx:135` |
| IDB | open timeout 15 c; ScenesDB v1 | `idb.service.ts:139,482` |
| Upload/ZIP | batch 2 · waitForCache 5 c · progress 30/33/37/75/85/14 | `upload.service.ts:615,723,788,858,1079,1136` |
| track.loader | vocals wait 15 c · playback guard 5 c · sanitize 100 мс · autoplay 200 мс · jump debounce 250 мс | `track.loader.ts:361,375,488,502,603` |
| ZIP UI | safety 60 c · `tracks-changed` +2 c · сброс busy 800 мс | `CatalogLayout.tsx:140,145,158` |
| TG download | 3 attempts · 300 000 B/s · safety ×2 · min timeout 10 мин | `CatalogContent.tsx:23-31` |
| auto-lyrics | lrclib 30 c · cache poll 200 мс / 30 c · tuning 0.40/10/0.15/3/0.25/3 · rescue 0.55+15 c · coverage 0.75 · min conf 0.5 | `auto-lyrics.service.ts:1829,2135,160,179,28-35,1389-1390,1461-1462,2067-2069` |
| lrclib word sync | timeout 15 c · GAP −0.35 · REUSE 0.12 · similarity 0.34 | `lrclib-word-alignment.service.ts:257,124-132` |
| auth | refresh 8 c · keepalive 12 мин (JWT 15 мин) | `auth.service.ts:68,133` |
| metrics | backoff 800 мс→16 c · 5 retries · debounce 2 c | `metrics-sync.service.ts:21-23,39` |
| cover-art | 2 retry base 1 c · canvas 200 px · sample step 7 · 6 buckets · hue 30 · dark 0.4 | `cover-art.service.ts:112-128,209,274,289,329,344` |
| track-meta | MusicBrainz limit=1 · GetSongBPM 8 c · tags 5/8 · similar 5 | `track-meta.service.ts:28,173,42-45,128,133` |
| practice-journal | 365 дней · 10 000 записей · stale 2 ч · heartbeat 30 c · pause 30 мин | `practice-journal/idb.ts:21-24`; `init.ts:22-23` |
| stemTypes | tiers 4/6/8/16 · drift ±0.5 %, 20/80 мс · loop 500 мс/0.3/400 мс | `stemTypes.ts:455-480,435-440,498-500` |
| audio-analysis | 22 050 Hz | `audio-analysis.service.ts:143` |

---

## 5. Имена моделей/агентов в комментариях

| Имя | file:line |
|---|---|
| Центр2 | `cover-theme-applicator.ts:16` |
| Центр_5, 707, Соннет | `mvsep-polling.service.ts:418` |
| 007 | `upload.service.ts:440`; `auto-lyrics.service.ts:255,257,263`; `feed.types.ts:3` |
| 009 | `practice-journal/idb.ts:40`; `feed-data.store.ts:247,267` |
| 002 | `feed-data.store.ts:131,197,240,399` |
| Operator / «3 architects» | `stemTypes.ts:7` |
| Boss | `track.loader.ts:494` |
| Никита | `track-meta.service.ts:94,161`; `cover-art.service.ts:9` |
| Авторы доков | `track-loading-pipeline.md:6` (Центр16.1/007/Operator) · `track-meta-pipeline.md:6` (Центр_33) · `zip-pipeline.md:6` (Centre6/Центр_30/001/002/007/009) · `metrics-system.md:5-6` (001 CEO/009) |

---

## 6. Сверка доков с кодом

| Док | Утверждение | Код |
|---|---|---|
| `track-loading-pipeline.md:12` vs `:94` | пайплайн = track.loader | §3 владелец — «track.orchestrator (удалён)» — самопротиворечие |
| `track-loading-pipeline.md:133` | progressive при `stemsMode=true` | `track.loader.ts:236` — `stemsMode \|\| stemsEnabled` |
| `track-loading-pipeline.md:166` | `AudioEngineV2 → 'track-loaded'` | V2 снесён; живой слой engine-v3 (`:126` сам признаёт) |
| `track-loading-pipeline.md:181` | IDB read 0.2 мс | `track.loader.ts:59` — «~50-100ms» |
| `track-loading-pipeline.md:16` | TG через `CatalogContent.tsx:43` | реальная функция `:92`, `getReader` `:131` |
| `track-loading-pipeline.md:200` | AudioLoader 3 retries + timeout | кода нет — не подтверждено |
| `zip-pipeline.md:182,189,192,200-204` | `jsonBackgrounds`, `sceneBlobs`, `backgroundBlobs`, `loadTrackIntoApp()` | в `UploadSession` таких полей нет (`upload.service.ts:111-144`); фон берётся первый файл (`:1054-1074`), сцены импортируются после save (`:1089-1149`) |
| `track-meta-pipeline.md:36` | «No explicit retry/backoff» | `cover-art.service.ts:112-128` — 2 retry exponential |
| `track-meta-pipeline.md:220` | источник обложки — Last.fm | сначала iTunes, Last.fm третьим (`cover-art.service.ts:74-95`) |
| `track-meta-pipeline.md:279` | `DB_VERSION = 9` | версия не пинуется, история до v10 (`idb.service.ts:11-13`) |
| `track-meta-pipeline.md:317-329` | строки файлов: idb 609, cover 304, track-meta 304, audio-analysis 287, TIB 338, ai-tools 999 | факт: 724, 348, 315, 289, 343, 1035 |
| `metrics-system.md:179` | после 5 попыток → background каждые 30 c | `metrics-sync.service.ts:108` — просто `return false` |
| `metrics-system.md:208` | `src/services/genre-aggregation.service.ts` | файла не существует |
| `team-m/HANDOFFS/HANDOFF-MO-CATALOG.md:28` | `stemDisplayOrder` пишется в `upload.service.ts:1119,1135` | факт: `:1233,1270` |

---

## 7. Топ-риски

1. **P0 — двойной владелец TextAppDB + удаление базы.** `js/track-catalog.js:48-59` открывает `TextAppDB` с жёстким v9, а при ошибке вызывает `deleteDatabase`; `idb.service.ts:10-13,149` открывает без пина и помнит v10. На v10-диске legacy получит VersionError → может стереть библиотеку. Подтверждено `team-m/SHARED-REGISTRY.md:7772` («апгрейд = дедлок ИЛИ стирание библиотеки») и `:2002`.
2. **P1 — lost update в IDB.** `updateTrackField` (`idb.service.ts:369-378`) — read-modify-write без транзакционной изоляции; конкурируют cover-art (`:140,156,167`), VOC (`track.loader.ts:390,404,418`), scene import (`upload.service.ts:1121`).
3. **P1 — расхождение индексов каталога.** `window.trackCatalog` vs `useTrackStore.tracksMeta` (`track-events.ts:29,58`); push в конец (`upload.service.ts:637`) vs splice с ручным декрементом (`track.actions.ts:52-69`).
4. **P1 — id по `Date.now()`.** `upload.service.ts:514,1178`; `catalog.store.ts:215`. `idb.service.ts:348-355` при совпадении id **мержит** новую запись в существующую → перезапись чужого трека/плейсхолдера.
5. **P1 — разная классификация стемов MVSEP и ZIP.** `upload.service.ts:21-49` vs `mvsep.service.ts:432-510`; `completeMvsepTrack` знает только `drums,bass,keys,guitar,other` (`upload.service.ts:1232`) → `backing`/`unknown_i` молча теряются (`mvsep.service.ts:507-508`).
6. **P1 — singleton `uploadSession`.** `upload.service.ts:161`; сброс с ручным переносом полей (`:1009-1013`) ломается при любом новом поле.
7. **P2 — мёртвый metrics-контур.** Писатели и `scheduleSync` отсутствуют (`metrics.store.ts:9-16`; `metrics-sync.service.ts:28`), но `App.tsx:128` инициализирует, `ProfileStats.tsx:48-51` читает.
8. **P2 — UI/производительность.** Подписка на весь store (`CatalogLayout.tsx:27`); per-row поиск в `window.trackCatalog` (`CatalogLayout.tsx:219`, `CatalogContent.tsx:482`); блокирующий `confirm` (`track.actions.ts:179`).

**Кандидаты на удаление:** `CatalogBillyChat.tsx`, `HeroStack.tsx`, `EventList.tsx`, `TrackScroll.tsx`, `feed-ui.store.ts`, ghost-slice `catalog.store.ts:378-386`, deprecated getters `stem.store.ts:123-128,328-338`, 13 exports `idb.service`, 8 функций `parsing.service`, `canSave`/`getTrackTitle`, `getEstimatedProgress`/`dailyUsage`, `registerLyricsService`, `playNextInPlaylist`, `stemDisplayOrder`/`stemAutomation` (или реализовать чтение), `migrateGuestMyMusicToProfile`.
