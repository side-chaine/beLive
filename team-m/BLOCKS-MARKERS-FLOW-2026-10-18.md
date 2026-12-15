# BLOCKS → MARKERS · связка блоков и маркеров: как устроена, где ломается, как починить

**Зона:** B08 (Sync) × blocks/upload (B01/B09) · **Агент:** agent-sync · **Дата:** 2026-10-18 · **HEAD:** `67e5e92`
**Повод:** трек Celentano — блоков нет, маркеры зелёные (fallback), лирика серая; Босс: «сначала блоки, потом маркеры».

---

## 1. КОНТРАКТ: кто на кого опирается

| Сущность | Где живёт | Что хранит |
|---|---|---|
| **Блоки** (структура) | `track.blocksData` (IDB) → `lyricsDisplay.textBlocks` (runtime) → `blocks.store` (read-only зеркало) | `{ id, type, lineIndices[] }` |
| **Маркеры** (тайминг) | `track.syncMarkers` (IDB) → `mm.markers` (legacy SSOT) → `markers.store` (зеркало) | `{ lineIndex, time, blockType, color, markerType: M1/M2 }` |

**Маркер НАСЛЕДУЕТ тип/цвет от блока:**
- при создании: `main.tsx:394-403` — `blockType = _getBlockTypeForLine(lineIndex)` (читает `ld.textBlocks`), `markerColor = blockType !== 'unknown' ? color : undefined`;
- **нет блока → `unknown` → color = undefined → канвас рисует FALLBACK зелёным** (`canvas/draw-markers.ts:11`: `FALLBACK_COLOR = '#4caf50'`). Именно поэтому маркеры 1–7 на скрине зелёные, а лирика серая (`SyncLyrics` красит строку только если `isMarked` + цвет блока, `SyncLyrics.tsx:129-165`).
- после сохранения блоков: `blockEditor.service.ts:109-111` → `mm.updateMarkerColors()` (`main.tsx:342-356`) — перекрашивает существующие маркеры по блокам.

**M2 (клавиша 2)** — не привязан к строке (`lineIndex:-1`), закрывает блок (`afterBlockId`, `main.tsx:561-654`). Без блоков уходит в fallback `block-0`.

**Вывод:** порядок «блоки → маркеры» — не пожелание, а контракт: тип/цвет маркера вычисляется из блоков. Обратный порядок даёт `unknown` до первого `updateMarkerColors()`.

---

## 2. КАК LRCLIB «ЗАМЕНЯЕТ БЛОК-РЕДАКТОР»

`parseLrcVersion(version, geniusText)` (`auto-lyrics.service.ts:1877-1898`):
- **есть geniusText** → `blockFirstLineSync(geniusText, lrcResult)` → **маркеры + блоки** сразу;
- **нет geniusText** → `lrcToMarkers` → только маркеры, **`blocks: []`**.

`blockFirstLineSync` (`:1134+`) строит блоки из `parseTaggedLyrics(geniusText)`; `hasStructure = compositeBlocks.length > 0` (`tagged-lyrics.parser.ts:323`) — **только если в тексте есть теги** `[Verse]/[Chorus]/…`. Untagged-текст → блоков нет даже при живом lrclib.

После авто-синка: `markAutoSyncApplied` → `shouldSkipEditorsForTrack` (`:1695-1706`) → редакторы пропускаются. Это и есть «lrclib заменяет блок-редактор» — **при условии тегированного текста**.

---

## 3. ГДЕ СЛОМАН ПОРЯДОК (находки 18.10)

**3.1. Ветки «нет lrclib → сначала блоки» в коде НЕТ.**
После сохранения трека `upload.service.ts:640-675`: auto-sync был → skip; lrclib найден → «auto-sync через UploadPanel»; **lrclib не найден → `loadTrack(..., { openSyncEditor: true })`**. Блок-редактор после загрузки не открывается нигде — единственные входы: кнопка Blocks в Sync (`SyncEditorPanel.tsx:885-898`) и ControlPanel (`ControlPanel.tsx:30`).

**3.2. `openSyncEditor` — мёртвый флаг.**
В WAVE6 (`8f0b3ad`) auto-open объявлен «dead bLb-era feature»; `LoadTrackOptions.openSyncEditor` оставили ради 6 callers, но **ни один код его не читает** (`rg "openSyncEditor"` = только объявления/передачи). Т.е. после загрузки не открывается вообще ничего — пользователь заходит в редакторы руками.

**3.3. БАГ: сдвиг `lineIndices` в untagged-ветке блок-редактора.**
`parseText` (`blockEditor.store.ts:34-59`) строит `lyricsLines = text.split('\n')` **с пустыми строками**, а `lineIndices` считает `indexOf` по этому массиву. Сохранение: `save(): lyricsText = lyricsLines.join('\n')` (`:358`) → `loadImportedBlocks` (`lyrics.service.ts:311-316`) и `_processLyrics` (`:300-305`) **пустые строки фильтруют**. Итог: блоки после первого абзаца смещаются на число пустых строк, out-of-bounds дропает `sanitizeBlocks` (`parsing.service.ts:405-443`).
Репликация (точная логика): текст `L1\nL2\n\nL3\nL4` → блоки `[[0,1],[3,4]]` вместо `[[0,1],[2,3]]`; `ld.lyrics = [L1,L2,L3,L4]` (пустых нет). **Tagged-ветка чистая** (`cleanLyricsLines` без пустых, `:75-101`) — баг только untagged.
Следствие: у Celentano (untagged) сохранение блоков с типами испортит привязку блоков после первой пары строк.

**3.4. LRC-in-ZIP оставляет блоки пустыми.** `upload.service.ts:470-480`: при LRC в ZIP `trackData.blocksData = []` («No blocks without Genius text») → маркеры без типов (зелёные). Тот же класс проблемы.

---

## 4. ПРАВИЛЬНЫЙ FLOW (предложение)

```
Загрузка/вставка лирики
├─ lrclib найден + текст с тегами → blockFirstLineSync → маркеры+блоки → редакторы skip ✅
├─ lrclib найден, текст БЕЗ тегов → маркеры есть, блоков нет → Block Editor первым ⚠️
└─ lrclib НЕТ → Block Editor первым → Save (блоки+updateMarkerColors) → Sync Editor (маркеры)
```

**Фикс-пакет (P0, 2 скоупа):**
- **A · blocks store (untagged index):** в `parseText` фильтровать пустые строки при построении `lyricsLines` (как tagged-ветка) — индексы совпадут с `ld.lyrics`. + тест `blockEditor.store` (untagged, 2 абзаца: ожидание `[[0,1],[2,3]]`).
- **B · оркестрация:** после upload без auto-sync → `openBlockEditor({ afterSave: () => useSyncStore.getState().openSync() })` (или событие `blocks-applied` → wrapper открывает Sync). Плюс оживить `openSyncEditor` в `track.loader.loadTrack` (потреблять opts) — либо явный `openSync()` в callback.
- **C · B09 (следом):** `blockFirstLineSync` fallback для untagged (абзацы/2 строки), чтобы lrclib без тегов тоже давал блоки; LRC-in-ZIP path — вести в Block Editor, не молча `blocksData: []`.

**Зона:** `src/blocks/**` не закреплён в PULSE-ZONES — предложить B01-screen или отдельный агент; upload-оркестрация — B09.

---

## 5. ПРАКТИКА СЕЙЧАС (Celentano)

1. Sync → **Blocks** → выставить типы (Verse/Chorus/Bridge/…) → **Save** → маркеры 1–7 перекрасятся через `updateMarkerColors()`.
2. ⚠️ Пока не исправлен п.3.3: после Save проверь привязку блоков после первого абзаца (сдвиг индексов). Безопасно: сначала фикс A, затем блоки.
3. Дальше — маркеры по порядку (тип/цвет уже будут известны).

**НЕ ПРОВЕРЕНО:** живой прогон Save блоков на untagged (логика воспроизведена точной репликацией, не UI-тестом); HMR; поведение при правке текста в блок-редакторе (может дополнительно сдвигать индексы).

— agent-sync [B08] · 18.10.2026 · связка вскрыта, 3 разрыва, спека готова
