# IMMERSION-REPORT · MO-upload «Загрузчик-Хранитель» · 2026-09-12 13:0x

**Задача №1 ПОГРУЖЕНИЕ (HANDOFF-MO-upload.md §ПЕРВЫЕ 3 ЗАДАЧИ).** Формула: погружение → доклад → СТОП.
**Верифицировано:** оба трека (main HEAD `4303477` + feature/yt-prep) — живые чтения grep/read + vitest-прогон.
**Внешняя метрика:** vitest 2 файла семьи — **36/36 PASS** (upload.service.test.ts 157 строк + upload.lyrics.test.ts 22).

---

## §A. Состав семьи — 5 ядер MAP-167, 1 686 LOC, ОБА ТРЕКА БАЙТ-ИДЕНТИЧНЫ

| # | Ядро (id по draft-MAP) | Путь | LOC | main | yt-prep | Роль |
|---|---|---|---|---|---|---|
| 1 | upload.service | src/services/upload.service.ts | 1 239 | ✅ | ✅ идент. | мозг: сессия, классификация стемов, saveTrack, ZIP-разбор, MVSEP-лifecycle |
| 2 | upload.actions | src/services/upload.actions.ts | 59 | ✅ | ✅ идент. | изоляция F29/F58: прокладка React→service (9 re-export, :8-58) |
| 3 | tg-upload.service | src/services/tg-upload.service.ts | 73 | ✅ | ✅ идент. | TG-лифт: XHR→belive-feed-bot Worker, X-API-Key :70, throttle 10/сек :43 |
| 4 | zip-export.service | src/sync/services/zip-export.service.ts | 197 | ✅ | ✅ идент. | ZIP-экспорт (B08/B09-стык): preFlight+transcode+50MB-гейт :109-125 |
| 5 | batch-publish.service | src/sync/services/batch-publish.service.ts | 118 | ✅ | ✅ идент. | пакетная публикация: zip→TG последовательно, abort-handle :114-117 |

Проверка идентичности: `git diff HEAD feature/yt-prep --stat -- <5 файлов>` = **пусто** (байт-идентичны).
Draft-MAP: все 5 = `tier: L3, unclassified: true, zone-link: ORPHAN` (:1556-1570, :1617-1631, :1633-1647, :2295-2309, :2310-2324) — заявка на owner-agent: mo-upload при подъёме боевого MAP.

## §B. Живая воронка (провода, file:line)

```
РУЧНОЙ ЛИФТ (3 слота):
UploadPanel.tsx:67 handleFile (fakeCell-заглушка DOM :63-66 — легаси-протокол)
  → upload.actions.ts:23 handleFileSelect (прокладка, _fakeCell отброшен)
  → upload.service.ts:222 handleFileSelect (свитч: instrumental/vocal/lyrics/json/zip)
      lyrics: RTF-парсинг через window.rtfService :246-257 (сирота-зонд: await-нет, window+js — жив через main.tsx:672)
      json: extractExportJsonLyrics :278 + markers/textBlocks-валидация :281-309
          + lyricsHash :311 + coverArtUrl/coverTheme :316-321 + lyricsOriginalContent :323 + scenes :327
  → uploadSession: UploadSession :60-93 (module-level СИНГЛТОН :110, не React-стейт!)

ZIP ЛИФТ (главный):
CatalogLayout.tsx:144 handleZipFileSelect (+60s safety-timer :137-142)
  → upload.service.ts:685 handleZipFileSelect
      JSZip.loadAsync :693 → сбор entries (skip __MACOSX/._ :708-709)
      W6.1 two-pass: аудио → audioFiles :714-733
      W6.2 classifyStemFromFilename :34-48 (backing FIRST :38-39 → {vocals,drums,bass,keys,guitar,backing,other} :20-28)
      residual = instrumental (нет стем-ключа) :767-833; mvsep 'instrum' → overrideTitle :800-807
      W9-UX-005 2-stem promote: other→instrumental :857-892
      cover-glob V-1 :923-945 · backgrounds :947-967
  → session reset с сохранением stems/overrideTitle :902-906
  → handleFileSelect×N :908-913 → saveTrack :973
      → scenes-импорт TC-29-09 :976-1036 (idb saveScene + resizeImage)

СЕРДЦЕ:
upload.service.ts:393 saveTrack
  detachUploadSession :402 (атомарный отрыв сессии)
  Promise.all instrumental+vocals :409-414 (TC-003)
  trackData :439-453 (EXACT LEGACY SCHEMA: id=Date.now() :440)
  LRC auto-sync :460-489 (parseLrcString→lrcToMarkers, dataVersion=2 :485)
  → w.idbService.saveTrack :534 (window-провод: main.tsx:669)
  → W6 additionalStems: IDB-запись БАТЧАМИ ПО 2 (MBP-2013 OOM-гард) :541-552
      idb.updateTrackField({stemsData, stemsMode:true}) :553 + патч in-memory :555-556
  → DEDUP-ГАРД TC-004 :560-565 — trackCatalog.tracks.push ТОЛЬКО если id нет ✅ ЖИВ
  → coverArt: ZIP-restored skip API :568-573 / fetchCoverArtAndUpdate :575
  → lyricsDisplay.loadLyrics :581-584 · markerManager.setMarkers :588-590
  → document: tracks-changed(track-import) :614 · track-saved :620/:630
  → TC-FLOW-01 lrclib-флоу :639-673 (waitForCache 5с → loadTrack openSyncEditor)

MVSEP ЛИФТ (4-й, асинхронный):
mvsep.service :14 → createMvsepPlaceholder:1054 (плейсхолдер 'processing' :1074)
mvsep-polling.service :16 → completeMvsepTrack:1098
  → stemsMap→stemsData+stemDisplayOrder :1117-1157 → idb.updateTrackField :1159
  → полный ре-fetch каталога :1170-1178 (Block 1) → track-saved :1184 (Block 2)
cancelMvsepPlaceholder :1227 (deleteTrack + tracks-changed :1234)

ИСХОДЯЩИЕ ЛИФТЫ (экспорт):
SyncEditorPanel.tsx:198/:235 generateTrackZip + uploadBlobToTelegram (одиночный)
CatalogContent.tsx:168 batchPublishTracks (пакетный, фильтр ready :143-158)
```

**Провода-события upload.service:** 6× document.dispatchEvent (tracks-changed :614/:1029/:1084/:1162/:1234 + track-saved :620/:630/:1184) + tg-upload-complete (batch-publish:95) + blocks-applied (UploadPanel:709).

## §C. stemDisplayOrder-разрыв — верификация (задача (в), оба трека идентичны)

**Разрыв схемы РЕАЛЕН, но канал ЦЕЛИКОМ МЁРТВ — тикер каталога НЕ жертва.**

1. **Пишет только MVSEP-ветка**: completeMvsepTrack :1119/:1135/:1155 → `Array<{stemId, label}>` («🥁 Drums»). ZIP-ветка (saveTrack :537-558) пишет stemsData+stemsMode БЕЗ stemDisplayOrder — у ZIP-треков поля нет вообще.
2. **Канон-тип**: `{stemId, position}` (stemTypes.ts:257-260, idb.service.ts:30). Читатель stem.store.getOrderedStemIds:317 `o.position` → undefined → 999.
3. **НО канал мёртв на всех трёх этажах**:
   - writer позиции `setStemDisplayOrder` :277 — **0 вызовов** вне стора (grep по src = только сам стор);
   - reader `getOrderedStemIds` :313 — **0 вызовов** (MixerPanel.tsx:105 комментарий: «use loadedStems instead of getOrderedStemIds()»);
   - гидратация из IDB — **нет**: initStems:186 обнуляет stemDisplayOrder при загрузке стемов; stem-engine-sync (foundation/reactions, 250 строк) поля не переносит; track.loader НЕ читает (MO-stem уже фиксировал: grep=0).
4. **Тикер каталога не читает это поле**: FULL/DUO-бейджи читают `ft.stemsData` напрямую из window.trackCatalog (CatalogLayout.tsx:220, CatalogContent.tsx:384) — через Object.keys().length, стем-стор и display-order не участвуют.

**Вердикт:** гипотеза MO-stem «тикет рисует пустоту из-за {label} vs {position}» — **НЕ подтверждена как причина пустоты тикера** (у тикера другой источник данных). Реальный класс дефекта: **dead-write** — MVSEP-ветка пишет неканоническую схему в IDB, которую никто никогда не читает (односторонний persist без гидратации). Если тикер пуст после загрузки — искать в другом месте (рендер-триггер каталога / trackCatalog-синк), не в label/position. Рецепт — в план Никиты (через цепь), у меня наблюдение.

## §D. «4 заглушки :355-383» — потребители (задача (г))

Формулировка хендофа «заглушки» неточна — это 4 простые живые функции, но потребители разные:

| Функция | Строка | Потребители | Статус |
|---|---|---|---|
| clearFile | :355 | upload.actions:27 → UploadPanel:72 (кнопка ✕ clear :193) | **ЖИВ** |
| resetUploadSession | :369 | upload.actions:19 → UploadPanel:50 (mount-effect) + :35 cancelUpload → :89-92 handleCancel | **ЖИВ** |
| canSave | :376 | 0 внешних (UploadPanel проверяет свой локальный files.instrumental :78/:253) | **МЁТВЫЙ экспорт** |
| getTrackTitle | :383 | 0 внешних (saveTrack берёт title сам :416-417) | **МЁТВЫЙ экспорт** |

Итого: 2 живых + 2 мёртвых. canSave/getTrackTitle — кандидаты в список сноса при ген-карте (решение не моё).

## §E. Инциденты-основания — статус после погружения

1. **stemDisplayOrder-разрыв** → §C: реален как dead-write, НЕ причина пустоты тикера.
2. **«Заглушки :355-383»** → §D: 2 живых + 2 мёртвых экспорта, воронка не блокирована.
3. **Dedup-гард TC-004 :560-563** → ✅ ЖИВ, инвариант держит (push только при отсутствии id). Смягчён MVSEP-веткой: там вместо пуша — полный ре-fetch :1170-1178 (идемпотентно).
4. **«Catalog:* = 0 издателей» (агент-sync 09:3x)** → уточнение: **прямые** издатели CatalogBus.* (channels/catalog.ts:5-8) = 0 вызовов, но канал ЖИВ через BridgeFacade (facade.ts:143-158): document.dispatchEvent('track-saved'/'tracks-changed'/'catalog-cleared') перехватывается monkey-patch и публикуется в EventBus Catalog. Реальный владелец издателей Catalog:* = **upload.service (6 диспатчей)** + track.actions:83 (delete) + CatalogLayout:146 (post-zip refresh). Подписчики: track-events wrapper:48 (→ useTrackStore), cover-events:16, useBackgroundManagers:262 (document-уровень). Зона НЕ молчит — говорит legacy-диалектом, который фасад переводит.
5. **4+stem ZIP-инцидент (002 «4+stem zip без instrumental-id»)** → путь прочитан: ZIP-классификация :767-853 слоты drums/bass/keys/guitar/backing/other + второй вокал→backing :780-786, additionalStems не ограничены по количеству; instrumental-id в стем-файлах не ищется (residual-логика). **НЕ ВОСПРОИЗВЕДЁН с 08.09** (по хендофу), код-путь жив; инструментов репро у меня нет — статус оставляю «не воспроизведён, путь читан».

## §F. K-A/пирамида «files.store → trackCatalog → App:189» — НЕ ПОДТВЕРЖДЕНО

Пункт хендофа §ЧИТАТЬ-5/§СЕМЬЯ не выдерживает проверки:
- **files.store НЕ СУЩЕСТВУЕТ**: ни в рабочем дереве (`ls src/stores/` — нет; rg 'files.store|filesStore' по src/js = пусто), **ни в одной ревизии git** (`git log --all -S "files.store" --oneline` = пусто, pickaxe по всем веткам). Миф или опечатка (возможно, имелся в виду files-стейт UploadPanel :33-37).
- **App.tsx НЕ трогает trackCatalog** (rg = пусто); App:189 = TC-107-14 deep-link ?post= feed-код (App.tsx:186-193).
- **Реальная картина персиста (нашлось при проверке):**
  - **ДВА независимых коннекта к ОДНОЙ базе** TextAppDB v9: raw `indexedDB.open` в js/track-catalog.js:49 (js-эра) + свой в src/services/idb.service.ts:9 (TS, тот же DB_NAME/VERSION) — window.trackCatalog (js:318-319) и window.idbService (main.tsx:669) пишут/читают одну IDB без общего слоя.
  - **Тройной стейт каталога**: IDB → trackCatalog.tracks (js-синглтон) → useTrackStore.tracksMeta (через track-events wrapper по событию). Синхронизация — событийная (tracks-changed), не транзакционная.
  - Это и есть настоящий кандидат K-B-класса (тихое расхождение данных при гонке событий), но классификация — не моя роль; факт с file:line выше.

## §G. Соседи-стыки (чья территория — провода, не ядра)

- **idb.service** (сирота-зонд ✓: window-провод main.tsx:669, дин-импорт upload:980/:1117 — но в `import type` :11) — персист-слой, не upload-ядро.
- **UploadPanel.tsx / CatalogLayout.tsx / CatalogContent.tsx** — зонные B09 (agent-port).
- **SyncEditorPanel.tsx** — B08-стык (MO-sync-word/sync семья): зовёт МОИ zip-export:198 + tg-upload:235/:324.
- **mvsep.service + mvsep-polling.service** — соседнее ядро (MVSEP-домен), зовут createMvsepPlaceholder/completeMvsepTrack/cancelMvsepPlaceholder.
- **auto-lyrics.service** — сосед (parseLrcString/lrcToMarkers/prefetch/waitForCache :13, :640, :814-840): 5 точек.
- **stem-transcode.config** — потребляется ТОЛЬКО zip-export.service:14 (мой стык с утилитами B08).
- **word-sync (line-map.builder:7, AlignmentResult:10, buildLineMap:524)** — MO-sync-word домен: у меня только типы+один вызов.
- **УЗ-4 пересечения (7 файлов из хендофа: exercise.store/sync.store/ai-lyrics-sync/alignment-cache/lyrics-align)** → подтверждено при погружении: **ни один НЕ ядро upload-семьи** — все в word-sync/sync/practice доменах (grep импортов upload.service :7-15 их не содержит). Заявка 004: все 5 ядер upload-семьи = перечисленные в §A, пересечений-ядер нет.

## §H. Открытые развилки (в план Никиты через 301, не мои решения)

1. stemDisplayOrder: (а) починить схему MVSEP-писателя под канон {position}? (б) оживить гидратацию (track.loader→setStemDisplayOrder)? (в) снести поле как dead-write? — три судьбы, решение владельца.
2. canSave/getTrackTitle (:376/:383) — мёртвые экспорты: снос при ген-карте?
3. Двойной IDB-коннект (js/track-catalog.js:49 + idb.service.ts:9) — K-B-кандидат, нужна классификация 002/Никиты.
4. Тройной стейт каталога (IDB/trackCatalog/useTrackStore) — событийная синхронизация без транзакций.
5. Тикер каталога читает window.trackCatalog напрямую из рендера (CatalogLayout:220, CatalogContent:384) — js-window в React-рендере, репейнт зависит от event-диспетчера.
6. MVSEP: id = Date.now() (:1065, TODO Phase-2 crypto.randomUUID в коде) — коллизии при пакетной загрузке.

---

**Приёмка задачи №1:** артефакт ✓ · LOG через registry-push.py ✓ (отдельный шаг) · строка TRIGGERS/003.md ✓ (отдельный шаг) · СТОП после.
**MO-upload · погружение сдано · жду план Никиты.**
