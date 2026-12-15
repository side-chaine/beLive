# INCIDENT-B08 · маркеры клавиш 1/2 не появляются в UI (прод 18.10) + кривая обработка лирики

**Зона:** B08 «Башня Sync» · **Агент:** agent-sync · **Дата:** 2026-10-18 · **Прод:** app.mybelive.com (main-K_cLBshf.js == HEAD, по вскрытию B04 05.10)
**Симптомы Босса:** трек Adriano Celentano «Ja tebia liubliu» — лирика слиплась + первая строка с мусорным заголовком; **маркеры на клавишу 1 не появляются**; закрывающий маркер на клавишу 2 — тот же канал.
**Скрины:** `chrome_tVsQsgRXG3.png` / `chrome_s87OklUwk3.png` (Sync открыт, маркеров 0, `gateway-align:missing`) · эталон `chrome_SULx1STtU6.jpg` (Linkin Park, 46 маркеров, строки окрашены).

---

## 1. ГЛАВНОЕ: КЛАВИШИ 1/2 — РЕГРЕССИЯ ВОЛНЫ C (02.09), real-time мост маркеров потерян

### Цепочка (верифицирована по коду)

1. **Клавиша «1» (Sync открыт):** `SyncEditorPanel.tsx:425-445` (capture) → `placeMarker()` `:376-415` → `useMarkersStore.getState().addMarker(targetLine, currentTime)` `:413`.
2. **Store делегирует в legacy:** `markers.store.ts:63-66` → `mm.addMarker(marker)`.
3. **Legacy патч создаёт маркер:** `main.tsx:385-414` — bounds-check `lineIndex < ld.lyrics.length`; `ld.lyrics` НЕ пуст (лирика видна в SyncLyrics = store lines ← `ld.lyrics`, lyrics-events:121-124) ⇒ маркер **реально создаётся** в `mm.markers`, время = `ae.getCurrentTime()` (`:392-393`).
4. **Уведомление:** `mm._notifySubscribers?.('markerAdded', marker)` — `main.tsx:411`. Для M2: `:651`.
5. **Подписчиков — НОЛЬ.** `rg "mm.subscribe"` по src = 0. `markers-events.ts` подписан ТОЛЬКО на `track-loaded` и `sections-updated` (`:66-67`).
6. **Store не обновляется** → `WaveformCanvas` (читает `useMarkersStore((s)=>s.markers)`, `:58`) не перерисовывается → **маркер невидим**. То же для `markerUpdated` (drag), `markerDeleted` (Del), `markersReset` (цвета) и для **клавиши 2** (`_addM2Marker` → тот же notify, `main.tsx:651`).

### Откуда регрессия (точная дата и коммит)

`bc4de88` · **2026-09-02 16:59** · «refactor(wave-c): #8 retire markers.bridge — atomic triple» — при ретирации `src/bridges/markers.bridge.ts` в wrapper `src/foundation/event-bus/wrappers/markers-events.ts` перенесли **только bulk-синк** (track-loaded + sections-updated). Потерян блок старого моста (`git show bc4de88^:src/bridges/markers.bridge.ts:61-105`):

```js
mm.subscribe('markerAdded',  () => syncMarkers());
mm.subscribe('markerUpdated',() => syncMarkers());
mm.subscribe('markerDeleted',() => syncMarkers());
mm.subscribe('markersReset',() => syncMarkers());
```

**Почему не поймали:** единственный тест `wrappers.smoke.test.ts:17` проверяет только доставку `sections-updated`; CRUD→store parity-теста нет. Гейт волны C проверял frozen-SHA/manifest, не поведение. **Почему эталон работает:** маркеры 1–46 на скрине-примере — либо сборка до 02.09, либо загружены из IDB и подтянуты bulk-синком на `track-loaded` (поэтому после Save+перезагрузки маркеры появятся — «вслепую» их можно наставить, но живого фидбека нет).

### ФИКС-СПЕКА (для цепи 001→002→009 → Оператор; я src не правлю)

**Файл:** `src/foundation/event-bus/wrappers/markers-events.ts` (+ ~25 строк)
1. Добавить второй канал синка: `mm.subscribe('markerAdded'|'markerUpdated'|'markerDeleted'|'markersReset') → syncMarkers()`.
2. Дожидаться mm: если `mm?.subscribe` ещё нет — poll 100–200мс до появления (как в retired-мосте); после подписки очищать poll.
3. Складывать возвращённые unsubscribe-функции (`main.tsx:446-455` их возвращает) в `subs` для teardown.
4. **Тест** в `wrappers.smoke.test.ts`: fake-mm с `subscribe/subscribers`, эмит `markerAdded` → `useMarkersStore.markers` обновился; то же `markersReset`.
**Приёмка:** «1» → маркер мгновенно на канвасе (Sync) и в лирике; «2» → M2 мгновенно; Del/drag работают; перезагрузка трека не дублирует.

---

## 2. ОБРАБОТКА ЛИРИКИ: fallback «интеллектуальное разделение» + незачищенный заголовок

**Лог:** `Недостаточно строк после обработки, применяем интеллектуальное разделение` — `src/services/lyrics.service.ts:262-264`.
**Условие:** после парсинга `lines.length < 3 && processedText.length > 100` ⇒ `ps.intelligentLineSplitting(processedText)` (`:266`) — режет по точкам/заглавным, склеивает в длинные «абзацы» (скрин 2: «Sei come me La vita ci ha insegnato…»).

**Мусорный заголовок:** первая строка `[Testo di "Ja tebia liubliu"]Mi sto lavando…` — заголовок приклеен к первой строке в ИСХОДНОМ тексте (в репо строки «Testo di» нет — это данные трека).
- `parseLrcFile` (`parsing.service.ts:16-30`) запускается только если в тексте есть `[mm:ss]`; заголовок `[Testo di …]` таймстампом не считается ⇒ идёт `cleanText` (`:161-185`), который **скобочные заголовки не срезает**;
- если бы LRC-тайминги были — `parseLrcFile` **выбросил бы всю строку** (`!textOnly.startsWith('[')`), т.е. потерял бы первую лирическую строку. Обе ветки неверны для inline-заголовка.

**ФИКС-СПЕКА (зона B09/upload+parsing — передать 007/001, я src не правлю):**
1. `parseLrcFile`: не выбрасывать строку целиком, а срезать ведущий `[ … ]`: `textOnly = line.replace(timeTagRegex,'').replace(/^\[[^\]]*\]\s*/,'').trim()`; затем фильтр metadata/пустых.
2. `cleanText`: срезать ведущий мета-заголовок вида `[Testo di …]` / `[ti:…]` / `[ar:…]`, НЕ трогая строковые теги `[Verse]/[Chorus]` (их обрабатывает parseTaggedLyrics).
3. `intelligentLineSplitting`: после среза заголовка — при <3 строках резать по предложениям, но не оставлять простыни >~60 символов (сейчас первая ветка `split('. ')` возвращает длинные куски).
**Приёмка:** трек Celentano → строки по одной, без `[Testo di …]`, блок-цвета появляются после первых маркеров.

---

## 3. ГРАНИЦЫ / ЧЕСТНО

- Маркерный фикс — моя зона (wrapper), 1 файл + тест. Парсинг — B09 (upload/parsing); диагноз точный, правку отдаю владельцу зоны.
- **НЕ ПРОВЕРЕНО:** прод-поведение после фикса (нужен локальный БТ/смоук Никиты); M2-визуал на старом эталоне (давность скрина неизвестна).
- Frozen не тронут; src/ = 0 правок этой сессией (read-only разбор).

— agent-sync [B08] · 18.10.2026 · инцидент вскрыт, спека готова к цепи
