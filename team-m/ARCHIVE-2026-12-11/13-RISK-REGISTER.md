# 🗄 ЕДИНЫЙ РЕЕСТР РИСКОВ И ДЫР

**Свод всех объектов на 11.12.** Шкала: **P0** = потеря данных/звука у пользователя; **P1** = неверный продукт или контракт; **P2** = долг, чистота, дрейф доков; **P3** = косметика.

---

## P0

| ID | Область | Риск | Доказательство |
|---|---|---|---|
| P0-1 | Track/Catalog | **Два владельца TextAppDB.** Legacy `js/track-catalog.js:48-59` открывает базу с жёсткой v9 и при ошибке вызывает `deleteDatabase`; `idb.service.ts:10-13,149` открывает без пина и помнит историю до v10. На v10-диске legacy получает VersionError и может стереть библиотеку. | `js/track-catalog.js:48-59` · `idb.service.ts:10-13,149` · `team-m/SHARED-REGISTRY.md:7772,2002` |
| P0-2 | Takes | **Молчаливый выход глобальной записи в V3** уже после `getDisplayMedia`: display-stream не остановлен, ошибки нет, UI не уведомлён. | `recording.store.ts:32,50-53` |
| P0-3 | Pitch | **AutoCal режет диапазон до 600 Гц** после 50 уверенных кадров с медианой <200 Гц; вокал выше 600 Гц молча делится пополам (`rangeClamp`), а `octLock` дополнительно правит октаву эвристикой. Это главный кандидат на «болтание по октавам». | `yin-detect.ts:174-198` · `yin-processor.js:189-218` |

---

## P1

| ID | Область | Риск | Доказательство |
|---|---|---|---|
| P1-1 | Engine | **Три источника времени.** Транспорт на `performance.now` компенсирует suspend, пайплайн на `ctx.currentTime` — нет, а публикуется транспорт. После iOS-interrupt позиции расходятся. | `HybridClock.ts:104-119` · `HybridPipelineService.ts:154-158,413-415` · `V3StatePublisher.ts:156-212` |
| P1-2 | Engine | **Два пути natural-end**, идемпотент-гард только у одного. | `TransportV3.ts:293-297` · `V3StatePublisher.ts:184-198` |
| P1-3 | Engine | **Четыре копии playbackRate** и три кэша duration, синхронизация вручную. | `TransportV3.ts:44,103` · `HybridPipelineService.ts:65,487` · `HybridClock.ts:133` |
| P1-4 | Sync | **Смена LRC-версии не чистит word-sync**: старые `alignmentData`/`lineMap` живут против нового текста до перезагрузки. | `SyncEditorPanel.tsx:756-764` |
| P1-5 | Sync | **Несогласованный time-base VOC:** fill вычитает offset, cue — нет, ai-coach берёт сырое время; ошибка до ±3 с. | `word-line.detector.ts:65` · `wordSync.store.ts:93-111,139-152` · `ai-coach.context.ts:76` |
| P1-6 | Sync | **M2-маркеры используются как якоря Align**, хотя active-line их пропускает. | `SyncEditorPanel.tsx:496-503` |
| P1-7 | Sync | **Два продюсера alignment с разными confidence-семантиками** (gateway any-cast; lrclib всегда 1.0) → гейт 0.55 бессмыслен для lrclib. | `gateway-align.provider.ts:47-60` · `lrclib-word-alignment.service.ts:195,207,280,286` |
| P1-8 | Sync | **Плейхед канваса и seek на разных движках** (`window.audioEngine` vs Transport V3). | `useWaveformViewport.ts:64-65` · `WaveformCanvas.tsx:438-449` |
| P1-9 | Takes | **Три commit-пайплайна blob→assets→meta→decode→peaks** уже разошлись; in-flight finalize теряет `tempoRate/takeKind` и `bumpAssetRevision`. | `TakesControlStrip.tsx:389-506,668-735,740-829` |
| P1-10 | Takes | **FFT mismatch:** analyser 1024, scratch-буфер 2048 → хвост выборки не обновляется. | `takes.recorder.ts:132` · `waveform-tier-config.ts:35` · `live-trail-controller.ts:61` |
| P1-11 | Takes | **`rampMs` игнорируется** — плавный fade вокала не работает. | `takes.duck.ts:14-18` |
| P1-12 | Takes | **Тейки session-only**: исчезают при смене трека/перезагрузке. | `takes.assets.ts:19-20` · `takes.store.ts:165-177` |
| P1-13 | Track | **Lost update в IDB:** read-modify-write без изоляции конкурируют cover-art, VOC, scene import. | `idb.service.ts:369-378` |
| P1-14 | Track | **Расхождение индексов каталога:** `window.trackCatalog` vs `tracksMeta` из IDB. | `track-events.ts:29,58` · `track.actions.ts:52-69` · `upload.service.ts:637` |
| P1-15 | Track | **id = `Date.now()`**, а IDB при совпадении id мержит новую запись в существующую → перезапись чужого трека. | `upload.service.ts:514,1178` · `idb.service.ts:348-355` |
| P1-16 | Track | **Потеря стемов MVSEP:** `completeMvsepTrack` знает 5 ролей, классификатор даёт больше (`backing`, `unknown_i`) → молча теряются. | `upload.service.ts:1232` · `mvsep.service.ts:507-508` |
| P1-17 | Pitch | **В проде работает V1-YIN**, а весь V2-исследовательский контур включается только в DEV. | `createPitchEngine.ts:18` |
| P1-18 | Pitch | **Две `deriveDipDepth` дают разные ответы** на `q90C == 0`. | `run-populations.ts:51-68` vs `granularity.ts:101-113` |
| P1-19 | Pitch | **Пороги карточки захардкожены** (7 / 0.5 / 600) вопреки контракту «приходят в meta». | `hit-signal.ts:216-235` |
| P1-20 | Monitor | **Двойной audio-движок:** legacy `monitor-mix.js` инициализируется до V3-фасада и усыновляется как `_legacy`; W-2 жив. | `index.html:527` · `MonitorEngine.ts:8-10,28-29,44-49` · `js/monitor-mix.js:207` |
| P1-21 | Monitor | **`devicechange` никогда не подписан** → BT-устройства не обновляются. | `DeviceManager.ts:121-125` |
| P1-22 | Monitor | **Калибровка всегда `confidence:'high'`** при ручном сохранении; TAP-статистика считается, но не вызывается. | `MonitorMixPanel.tsx:143-156,604-609` · `monitor.store.ts:488` |
| P1-23 | Theme | **CSS-алиасы не выставляются:** `--bl-surface-overlay`, `--bl-surface-sunken`, `--bl-font-family`, `--bl-border-subtle` читаются, но инжектор их не пишет → вечные fallback. | `css-injector.ts:49-65` · `StylesDeck.module.css:28` · `ControlDeck.module.css:21-22,112` |
| P1-24 | Foundation | **Шесть глобал-хостов** (`audioEngine`, `lyricsDisplay`, `markerManager`, `trackCatalog`, `monitorMix`, `app`) + `window.idbService` удерживают legacy-эру. | см. `09-OBJECT-FOUNDATION.md` §7 |
| P1-25 | Foundation | **`__v3Active` без source-of-truth**: 15 копий условия `orchestrator.all().length > 0` в 9+ файлах. | `aetherBoot.ts:26-27` · `stem-engine-sync.ts:24` · `loop-events.ts:27,52,92` и др. |
| P1-26 | Foundation | **EventBus-док врёт про механизм:** нет dedup, нет error isolation, нет source-tag. | `eventbus-v2.md:66-68` vs `event-bus.ts:18-50` |
| P1-27 | Foundation | **Facade monkey-patch `EventTarget.prototype`** — глобальная мутация платформы, на которой держится весь legacy-слой. | `facade.ts:101-159` |
| P1-28 | ZIP | **Экспорт/импорт несимметричны:** экспорт пишет только backgrounds, импорт ждёт scenes. | `zip-export.service.ts:187,190` · `upload.service.ts:1105` |

---

## P2

| ID | Область | Долг | Масштаб |
|---|---|---|---|
| P2-1 | Все | **46 файлов-сирот** (7.6 % от 607) | см. `01-INVENTORY.md` §4 |
| P2-2 | Pitch | **21 лабораторный модуль** без прод-импортёра | 3 293 строки |
| P2-3 | Pitch | Три YIN-реализации; ≥8 копий `median`; ≥5 копий квантиля; 3 копии `c1Need`; ≥8 Frame-контрактов | `02-OBJECT-PITCH.md` §4 |
| P2-4 | Pitch | `upcoming-notes.ts` — 965-строчный монолит (детект + октавы + слои + сегментация + кэши + decode + URL) | `upcoming-notes.ts` |
| P2-5 | Engine | Мёртвый Bus B: ~150 строк варится в живом классе | `03-OBJECT-AUDIO-ENGINE.md` §2.5 |
| P2-6 | Engine | `StemChain.muteStem/setStemVolume`, `switchBackend`, `assignStem` — заглушки в живом API | `StemChain.ts:74-81` · `HybridPipelineService.ts:505-507,672-675` |
| P2-7 | UI | Сироты `AIChatPanel` 104 · `ControlPanel` 74 · `VolumeControls` 186 · `BpmControl` 43; 3 CSS-модуля без компонентов | `05-OBJECT-REHEARSAL-UI.md` §3 |
| P2-8 | UI | `RehearsalLyrics` 1 128 строк, две параллельные рендер-системы, мёртвые ветки | там же |
| P2-9 | Sync | Мёртвые `line-link`, `artist-title`, 3/4 `word-selectors`, `repair-window`, optional-поля `AlignmentResult` | `07-OBJECT-SYNC.md` §3 |
| P2-10 | Takes/Ex | ~25 мёртвых членов и 94 теста на одну функцию-гард | `06-OBJECT-TAKES-EXERCISES.md` §3 |
| P2-11 | Monitor/Styles | 2 мёртвых ядра slot-matrix + 56 тестов; мёртвые экспорты monitor/theme | `08-OBJECT-MONITOR-STYLES.md` §3 |
| P2-12 | Foundation | `js/` = 1 975 строк, из них monitor-mix 1 224; 3 мёртвых wrapper’а; Practice-канал без подписчиков | `09-OBJECT-FOUNDATION.md` §3 |
| P2-13 | Docs | **~80 мёртвых ссылок** из доков; 20+ живых доков с содержательным дрейфом | `11-DOCS-DRIFT.md` |
| P2-14 | Docs | `docs/` дерево: 178 удалений не зафиксированы | `01-INVENTORY.md` §2 |
| P2-15 | Names | **~120 подписей агентов/моделей** в комментариях кода | `10-NAMES-MATRIX.md` |
| P2-16 | Stack | 402 `window as any` · 568 `as any` · 207 `: any` · 732 `console.*` · 85 `localStorage` · 168 `setTimeout` | `01-INVENTORY.md` §3 |
| P2-17 | Stack | `ENGINE_MODE` ещё разветвлён в 23 файлах; `__v3Active` в 9; FROZEN-реестр в 4 расходящихся носителях с 5 мёртвыми путями | `04-MIGRATION-HOLES.md` §3 |

---

## P3 (косметика)

| ID | Факт |
|---|---|
| P3-1 | `hit-signal`-комментарии и `card-params:24` — латинская транслитерация вместо русского |
| P3-2 | Лишние side-effect импорты т��мы (`theme-store.ts:9`, `neon-night.ts:6`) |
| P3-3 | `PROGRESS`-проценты в ZIP (6→8→10) как магические шаги |
| P3-4 | Дубли `MODE_COLORS` (6 копий) и фейдеров (3 копии) в UI |

---

## Счёт

| Уровень | Кол-во |
|---|---:|
| P0 | **3** |
| P1 | **28** |
| P2 | **17** |
| P3 | **4** |

**Первые три шага, которые дают максимум:** (1) закрыть P0-1 (один владелец IDB), (2) закрыть P0-2 (честная ошибка записи), (3) измерить P0-3 на живом вокале и выключить AutoCal/rangeClamp флагом.
