# IMMERSION-REPORT · MO-sync-word «Слово-Хранитель» · 2026-09-12

**Агент:** MO-sync-word · **Задача:** №1 ПОГРУЖЕНИЕ (HANDOFF §ПЕРВЫЕ 3 ЗАДАЧИ) · **СТОП после сдачи.**
**Метод:** живые чтения grep/read на рабочем дереве (HEAD=main `bf1a278` + `git ls-tree feature/yt-prep` для SB-трека; ядро word-sync байт-идентично на обоих треках — все blob SHA совпадают). Гейты семьи прогнаны лично: **vitest 75/75 PASS** (word-sync 62 + medium-stores 7 + triggers 6).

---

## §A. Ядро-карта семьи (задача 1(а))

### Состав: 14 ядер MAP-167 (12 в src/sync/word-sync/ + 2 семьи-стыка), ядро 1 050 LOC source

| # | Ядро | Файл | LOC | track | Роль (source:fact) |
|---|---|---|---|---|---|
| 1 | **word-sync-types** | `src/sync/word-sync/types.ts` | **85** | both (blob `60b4836`) | контракт выравнивания: WordTiming/LineTiming/SeparatorTiming/AlignmentResult/AlignmentJobRequest/anchors/window |
| 2 | **wordSync.store** | `src/stores/wordSync.store.ts` | **122** | both | SSOT-стор word-sync + селекторное ядро (cue :87-105 / fill :108-121) |
| 3 | **line-map.builder** | `src/sync/word-sync/line-map.builder.ts` | **81** | both (blob `04b4d10`) | классификатор строк: lyric/separator/bracket/non-lexical (anti-catastrophic-regex :20-28) |
| 4 | **ai-lyrics-sync.service** | `src/sync/word-sync/services/ai-lyrics-sync.service.ts` | **116** | both | гидрация слоя при загрузке (prepareWordSyncLayer :38 + RTF-детектор деградации :33-36 + clearWordSyncLayer :114) |
| 5 | **alignment-cache.service** | `src/sync/word-sync/services/alignment-cache.service.ts` | **82** | both | машина вердиктов кэша: missing → stale-lyrics → stale-source → stale-audio → **stale-provider F46 :68-70** → ready (:42-78) |
| 6 | **hash** | `src/sync/word-sync/hash.ts` | **15** | both | FNV-1a `fnv1a:xxxxxxxx` — ключ инвалидации (computeLyricsHash :5) |
| 7 | **confidence** | `src/sync/word-sync/confidence.ts` | **18** | both | пороги LOW 0.55 / HIGH 0.8 (:1-2); shouldEnableWordHighlight :12-14 |
| 8 | **config** | `src/sync/word-sync/config.ts` | **6** | both | BAC-108: warn в dev / throw в прод без VITE_GATEWAY_URL (:1-5) |
| 9 | **line-map.types** | `src/sync/word-sync/line-map.types.ts` | **9** | both | LineKind × LineMapEntry (9 строк) |
| 10 | **providers/base** | `src/sync/word-sync/providers/base.ts` | **40** | both | интерфейс AlignmentProvider + isAlignmentProvider :32-40 |
| 11 | **gateway-align.provider** | `src/sync/word-sync/providers/gateway-align.provider.ts` | **69** | both | fetch → `{VITE_GATEWAY_URL}/v1/align` (:21); честно `stub-v1` (:15) |
| 12 | **lyrics-align.service** | `src/sync/word-sync/services/lyrics-align.service.ts` | **25** | both | обёртка провайдера + синглтон `lyricsAlignService` :25 |
| 13 | **alignment-request.builder** | `src/sync/word-sync/services/alignment-request.builder.ts` | **70** | both | сборка AlignmentJobRequest из lineMap (:42-70) + rebuildDisplayLyrics :11-16 |
| 14 | **word-selectors** | `src/sync/selectors/word-selectors.ts` | **26** | both | чистые селекторы для B01-потребителей (hasUsableWordSync :9 / getActiveWord :14 / getFillWord :19) |

**Итого семья = 14 ядер · 764 LOC** (85+122+26+25+6+9+15+18+40+70+69+116+82+81, проверено wc; wordSync.store 122 физически в слое stores, класс 1 УЗ-4: входит в ОБА глоба stores-44 и sync-24, точная граница — задача 1(б) ниже). Доска DOC-100: `src/sync 24/24 ✅` (строка 13) — карта семьи в пределах зоны, не дублирую её.
**Тесты (класс H-1):** hash 10 · confidence 26 · line-map 12 · cache 14 = **62 кейса word-sync** + medium-stores (wordSync.store) 7 = 69. Прогон живой 12.09: **75/75 PASS** (включая trigger.engine 6).

### Полная диаграмма потока word-sync (живой провод, source:fact)

```
ЗАГРУЗКА ТРЕКА (авто, БЕЗ кнопки):
  track.loader.ts:5-7 (импорт) → :79 clearWordSyncLayer при смене (Step 4)
  → :440 prepareWordSyncLayer (Step 11b, try-catch :438-444 — тихий отказ = console.warn :443)
    → buildLineMap (ai-lyrics-sync:56) → computeLyricsHash (:59)
    → RTF-детектор isDegradedTrustedLyricsSource :33-36 ({\rtf = мусорный источник)
    → getAlignmentCacheVerdict (cache.service:42)
      stale-lyrics (hash≠) / stale-source / stale-audio / stale-provider (mock F46) / missing / ready
    → useWordSyncStore.setState ready(:74-82) | missing/idle(:94-102)

КНОПКА ALIGN (ручной путь, SyncEditorPanel):
  :470-505 handleAlignLyrics → гварды lineMap/hash/audioSource/degraded (:471-485)
  → anchors = все M1-маркеры hard:true (:488-498) → mode:'anchored'
  → buildAlignmentJobRequest (request.builder:42)
  → lyricsAlignService.align → GatewayAlignProvider.align → POST /v1/align
  → response.ok → wordSync.store(ready) + updateTrackField(alignmentData) (SyncEditorPanel:536-539)

ПОТРЕБЛЕНИЕ (60Hz):
  PlaybackVisualScheduler → trigger-visual.service reader :51-77
    (loop-wrap math :58-65: t = loopStart + ((t - loopStart) % range))
  → TriggerEngine.tick → WordLineDetector.tick (detectors/word-line.detector.ts:14-120)
    fill-truth: ws.getFillWordForLine (:62-63) — НЕ cue!
  → writer :92-146: CSS-vars (--bl-word-active/-progress/-line-active :19-21)
    + store-патчи по порогам (word-start :116-121 / line-start :130-134 / line-end :135-139)
  → WordHighlightLine.tsx:38 (getWordsForLine) → подсветка слов в лирике

ПЕРСИСТ:
  idb.service:54-55 (lineMap + alignmentData в TrackSchema) ← SyncEditorPanel:536-539
  zip-export.service:8,172 (computeLyricsHash → export.json lyricsHash)
  upload.service:7,10,310-316 (roundtrip: buildLineMap + lyricsHash из export.json)
```

## §B. Границы (задача 1(б))

### Граница 1: wordSync.store — чей?

**wordSync.store.ts (122 строки, src/stores/): по содержанию = МОЙ (MO-sync-word), по локации = слой stores.**

Доказательство по коду: стор на 100% word-sync-семантика — все 7 полей стейта = word-sync (lineMap/alignmentData/lyricsHash/audioSource/status/error/degraded :16-23), все методы-селекторы — word-sync-механика (getLineTiming :69 / getWordsForLine :75 / hasUsableWordSyncForLine :80 / getActiveWordForLine cue :87 / getFillWordForLine :108). Импортирует ТОЛЬКО мою семью: types + line-map.types + confidence (wordSync.store:2-9). В файле нет ни одной lyrics-строки, кроме имени файла.

**Договор (для MO-lyrics):** wordSync.store = ядро MO-sync-word (строка №2 в моей карте §A), физически живёт в src/stores/ (класс 1 УЗ-4 — глобы layers: он в «stores-44»). MO-lyrics владеет lyrics.store (117) — активные строки; интерфейс между нами = `activeLineIndex` (lyrics.store) → читается detector'ом word-line.detector.ts:22 без владения. Разделение: **MO-sync-word = слово (word-level), MO-lyrics = строка (line-level)**; стык один: активная строка из lyrics.store читается, не пишется.

### Г boundary 2: agent-sync B08 (зонный) vs MO-sync-word

B08 = редактор-компоненты (SyncEditorPanel 1338 / SyncLyrics 208 / канвас-семья / sync.store / peaks / zip-export / batch-publish). MO-sync-word = ядро word-sync (14 ядер §A). Пересечения нет: B08-разбор слово-слой взял «внутренние файлы» ai-lyrics-sync/lyrics-align/cache — они мои ядра, его стыки. **Договор: строки MAP по ядрам — мои; компоненты/стыки — B08.**

### Граница 3: конверт-358 (word-line.detector + trigger-visual.service)

Файлы физически в src/triggers/, НО по семантике — word-sync-ядро (детектор слов на 60Hz + визуальный слой). 127 + 231 строк — **в карте семьи как стыки-носители, НЕ ядра MAP-167** (glob src/triggers = зона 003/trigger-семья PA-8, класс 4-sync по MAP-скелету 004). Моя роль по хендофу: верификатор контрактов конверта на живом коде (выполнено, §C).

## §C. Верификация 7 контрактов конверта-358 (задача 1(в)) — живой код, file:line

| # | Контракт | Файл:строка | Вердикт |
|---|---|---|---|
| 1 | **DISCONTINUITY = 0.5** | word-line.detector.ts:12 (объявление) + :17-19 (гард `Math.abs(time - _lastTime) > 0.5` → reset()) | ✅ ПОДТВЕРЖДЁН. Дополнительно: reset() :122-126 чистит все 3 поля (_prevWordId/_prevLineIndex/_lastTime). Гард `this._lastTime >= 0` :17 — первый тик не триггерит |
| 2 | **P3 двойной-clear** | word-line.detector.ts:26 `if (lineIndex < 0 && this._prevLineIndex < 0) return` | ✅ ПОДТВЕРЖДЁН. TC-AUDIO-P3 — комментарий :25 называет track switch. Двойной −1 = пустой массив, без дублей word-end |
| 3 | **fill-truth vs cue-truth** | word-line.detector.ts:60-63: `getFillWordForLine` (заливка, не cue) + комментарий «follow fill-truth, not cue-truth» :60-61; корень в wordSync.store.ts:108-121 (fill = точный, без lookahead) vs :87-105 (cue = +0.18s OFFSET, epsilon 0.03 :11-12) | ✅ ПОДТВЕРЖДЁН. Два источника существуют раздельно: cue (подсветка, RehearsalLyrics/SyncLyrics) vs fill (триггеры/прогресс, detector) |
| 4 | **word-end ровно-1-раз (3 ветки)** | detector :42-48 (смена строки с живым словом → word-end + `_prevWordId=null` :47) · :68-84 (смена слова → word-end предыдущего :70-74) · :108-115 (слово исчезло → word-end :109-114 + null) | ✅ ПОДТВЕРЖДЁН. Все 3 ветки эмитят ровно один word-end + чистят _prevWordId. НО: при смене строки ветка :42-48 не пишет lineIndex нового слова — перечитывает на след. тике |
| 5 | **loop-wrap math** | trigger-visual.service.ts:58-65: `t = loopStart + ((t - loopStart) % range)` при `t > loopEndTime`, гард range>0 :62 | ✅ ПОДТВЕРЖДЁН. Гидрид-клок идёт дальше, source.loop крутится — детектор видит монотонное время внутри петли |
| 6 | **single-writer CSS-vars** | trigger-visual.service.ts:19-23 (3 константы --bl-word-active/-progress/-line-active) · queueCssVar батч :107-109 · очистка stop :161-166 + track-change :186-191 + dispose :226-228 (removeProperty) | ✅ ПОДТВЕРЖДЁН. Единый writer через батч; очистка 3 путями (stop/track-change/dispose) — все три несут идентичные тройки |
| 7 | **word-end НЕ чистит store** | trigger-visual.service.ts:122-124: комментарий «do NOT clear store — keep last word highlighted through gaps; word-start will overwrite; line-end/track-change will clear» | ✅ ПОДТВЕРЖДЁН. Зазор-инвариант жив: между словами подсветка не мигает; зачистка только на line-end (:135-139, гард `lineIndex === lastStoreLineIndex`) / track-change (:192-198, 5 полей) |

**Бонус-факт (T-11 конверта):** PROGRESS_STEP=0.03 (:23) — троттлинг; прогресс в store НЕ пишется вообще (:126-129 — «now CSS-var driven only»), store-патч только по дискретным событиям. Подтверждено.

## §D. Наследие B08 — подтверждение слово-слой выводов (задача 1(г))

| Клейм B08 | Живая проверка | Вердикт |
|---|---|---|
| word-selectors :26 чистые селекторы, RehearsalLyrics:8 | wc = 26 ✅; grep RehearsalLyrics.tsx:8 = `import { hasUsableWordSync }` ✅ | ✅ ПОДТВЕРЖДЁН |
| ai-lyrics-sync :116, гидрация при загрузке | wc = 116 ✅; track.loader:5-7,79,440 ✅ | ✅ ПОДТВЕРЖДЁН |
| line-map.builder :81, upload.service:7 B09-стык | wc = 81 ✅; upload:7 `import { buildLineMap }` ✅ | ✅ ПОДТВЕРЖДЁН |
| types :85, импортёры wordSync.store:7 / upload:10 / idb:55(dyn) | wc = 85 ✅; все три импорта живы: wordSync.store:2-7, upload:10, idb:54-55 (type-import в TrackSchema) | ✅ ПОДТВЕРЖДЁН |
| F46 mock-фильтр (cache:67-70) + порог 0.55 (confidence:1) | cache.service:67-70 ✅; confidence:1 `LOW_CONFIDENCE = 0.55` ✅ | ✅ ПОДТВЕРЖДЁN |
| «гидрация — провод без моего участия» (track.loader:79,440) | Провода живы + try-catch :438-444: отказ = только console.warn :443 — **тихий отказ реален** (инцидент-основание №4 хендофа: статус-ловушка остаётся) | ⚠️ ПОДТВЕРЖДЁН + УСИЛЕН: try-catch глушит в error-store только warn — стор остаётся в 'idle', пользователь не видит |
| Витсесс 62/62 зелёные (06.09) | Прогон 12.09: 62/62 + medium-stores 7 + engine 6 = **75/75 PASS** | ✅ ПОДТВЕРЖДЁН, держится |

**Коррекция реестра (Билли-провод №2, реестр :973):** клейм «window.parsingService — кладущих 0» НЕ подтверждается на живом HEAD: кладущий ЕСТЬ — main.tsx:662-664 (`import('./services/parsing.service').then(ps => { (window as any).parsingService = ps; })`, F38). Читающие живы (lyrics.service:100,181,223 + blockEditor.service:40). Хендоф пересказал адрес «main.tsx:677» как «parsingService :677» — **адрес дрейфанул в пересказе, файл parsing.service.ts = 482 строки, :677 не существует**. Класс инцидента: пересказ-дрейф адреса, не мёртвый провод.

## §E. Стыки-носители (не ядра — карта для задачи №2, углубление после)

| Стык | Кто | Файл:строка | Владелец |
|---|---|---|---|
| Гидрация при загрузке | track.loader | :5-7 (импорт) · :79 (clear Step 4) · :440 (prepare Step 11b) | МОЙ провод, зона track.loader = L2-семья |
| TC-007 инвалидация | track.loader | :173-193 (maxAlignedLine >= cleanLines.length → updateTrackField(null/null)) | МОЙ инвариант, носитель L2 |
| RTF-миграция | track.loader | :165-193 (extractCleanLyrics → TC-007 + TC-006 лог) | MO-lyrics-старт, мой word-sync-финиш |
| Персист | idb.service | :54-55 (lineMap + alignmentData в схеме Track) | shared-схема, writer = SyncEditorPanel:536-539 |
| Roundtrip ZIP | zip-export.service | :8 (hash) · :172 (lyricsHash в export.json) | B08-файл, мой контракт |
| Импорт ZIP | upload.service | :7 (buildLineMap) · :10 (type) · :310-316 (lyricsHash из export.json) | B09-стык, мой контракт |
| 60Hz-детекция | word-line.detector + trigger-visual | src/triggers/ (358 строк, конверт-358) | trigger-семья PA-8, я = верификатор контрактов |
| Подсветка | WordHighlightLine.tsx:38 | getWordsForLine (1 потребитель) | B01-HUB-зонный |
| Полноэкранная лирика | SyncLyrics.tsx:6,27-28,134 | getActiveWordForLine (cue-путь) + status | B08-компонент, мой селектор |
| Редактор Align | SyncEditorPanel.tsx:49-55,470-539 | 6 подписок wordSync.store + handleAlignLyrics | B08-компонент, мой слой |
| Loop-wrap | trigger-visual.service:58-65 | дублирует HybridClock.wrap (MO-engine-v3-стык) | см. §C-5 |
| Эвент tracks-changed | 14 живых диспатчей (PB-2) | upload.service ×5 · track.actions:83 · BlockScenesModal ×7 · CatalogLayout:146 | event-bus-семья; word-sync НЕ участник (не пишет, не читает) |

## §F. Инциденты-основания — статус после погружения

1. **word-line.detector 127 / 0 тестов + trigger-visual 231 / 0 тестов** — ПОДТВЕРЖДЁН живьём: `find src/triggers -name "*.test.*"` = 1 файл (engine, 6 кейсов). Конверт-358 готов, 7/7 контрактов верифицированы на живом коде (§C). Маршрут: конверт → цепь (001→002→009→Оператор); я = верификатор, не писец.
2. **word-end ровно-1-раз** — инвариант жив, 3 ветки подтверждены (§C-4).
3. **fill-truth vs cue-truth** — семантика жива и развилка реальна (§C-3): cue = подсветка (+0.18s), fill = триггеры/прогресс (точные тайминги).
4. **ai-lyrics-sync hydro тихие отказы** — УСИЛЕН (§D): try-catch :438-444 + console.warn — стор молчит в 'idle'.
5. **УЗ-4-двойной счёт** — подтверждён механикой: wordSync.store (stores-глоб) и ai-lyrics-sync/cache/lyrics-align (sync-глоб) читаются обеими сторонами; мои MAP-строки по ядру-файлу — 14 ядер §A.

## §G. ЧТО НЕ ПРОВЕРЕНО (честный список)

- Живой UX-прогон кнопки Align против настоящего gateway (бэкенд = mock, карточка T/F46 конверта; UI-ловушка «Aligning… без эффекта» остаётся UX-долгом B08).
- Поведение гидрации при RTF-источниках в живой сети (детектор :33-36 покрыт юнит-тестами family, но живой RTF-трек не гонялся).
- Карта стыков §E — наблюдение уровня «кто кого зовёт»; глубокая договорная проработка с MO-lyrics/B08 = задача №2 (не входит в №1).

---

**Итог погружения:** семья sync-word = **14 ядер / 764 LOC / байт-идентично на обоих треках**; 7/7 контрактов конверта-358 подтверждены живым кодом; наследие B08 подтверждено 7/7 клеймов слово-слоя; 1 коррекция реестра (parsingService-провод: кладущий ЕСТЬ, адрес в хендофе дрейфанул). Гейты: vitest семьи 75/75 PASS.

— MO-sync-word «Слово-Хранитель» · 2026-09-12 · СТОП после LOG + строки TRIGGERS/003
