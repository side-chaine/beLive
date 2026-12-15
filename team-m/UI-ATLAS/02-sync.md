# UI-ATLAS · 02-SYNC · sync-экраны (main-track) · 003 PA-2 · 2026-09-10

**HEAD:** `3bdcc06` · трек main · метод: скаут-Q3 + факт-чек 4/4 sed (вкл. зону :104-107) · приёмка: PB-6 003_2 · шов механизма: будущий MO-sync-word (B08) — здесь ПОВЕРХНОСТЬ.

## Состав (3 файла / 2 228 строк / 51 атом)
| файл | стр | атомов | суть |
|---|---|---|---|
| SyncEditorPanel.tsx | 1338 | 31 | панель: тулбар (Back/Loop/Follow/Markers/Blocks/Zoom/Source/Volume), маркер-ряд (Add/Undo/Redo/Del), LRC-пикер (Prev/Next/Dropdown), Align, ZIP/TG/Publish/Save |
| SyncLyrics.tsx | 208 | 4 | строки лирики + word-спаны активной строки + Debug HUD |
| WaveformCanvas.tsx | 682 | 5-7 | холст: playhead(rAF в hook), drag-маркеры, loop-handles, box-select, wheel-зум |

## Ключевые швы (экран→механизм)
- **word-sync ядро:** handleAlignLyrics :470-567 (lyricsAlignService+buildAlignmentJobRequest+персист alignmentData/lineMap :536) — центральный узел для MO-sync dossier
- **sync.store:** openSync/closeSync (мост к ControlDeck SyncTabButton PA-1 :509-523) · zoom/sourceMode/follow/markers/undoStack · монтаж App.tsx:237-239 по syncOpen
- **seek:** getTransport().seek + V2-fallback eventBus 'seek-position-changed' (Canvas :441-449)
- **TG/ZIP/Publish:** zip-export.service → tg-upload.service → CustomEvent tg-upload-complete (слушатель CatalogContent:133) — сквозной провод через экраны
- **window-мосты canvas↔тулбар:** __syncDeleteMarker/__syncClearLoop/__syncHasLoop (Canvas пишет :468-521, панель читает :843-854)

## Состояние после D-волн (заживлено ✓)
waveformEditor-хвосты = **0** (W6 вычистил) · мёртвый mount-эффект громкости **удалён** (a0c8aca, зона :102-110 проверена sed'ом) · duration-цепь на pipeline ✓ · BRG-2b не задевает (только не-промисные reads getCurrentTime ×5)

## Кровь открытая (legacy-швы → MO-sync dossier + Д-2)
`window.audioEngine` reads ×5 (:377/:450/:608; Canvas :569/:594) · `markerManager` ×7 · `lyricsDisplay` ×4 · `trackCatalog` ×4 — живые V2-глобалы, кандидаты перевода на TransportV3/store (не снос — миграция)

## Спорное (класс S5-охоты, 6 находок)
1. **Дубль-импорт useSyncStore :2/:8** → Д-2 cleanup (1 строка)
2. **Silent catch класс:** Canvas :450 `catch{}` (seek), панель :465 (localStorage) — диагностическая слепота, кандидат logger-политики BAC-109
3. **Вечный «Published»:** publishStatus не сбрасывается — мёртвое состояние UI
4. **Stale loop-лампа:** __syncHasLoop pull×3/рендер без подписки — покажет старое до внешнего re-render
5. **Двойная публикация --bl-deck-height** (панель :93-99 + ControlDeck :90) — гонка значений
6. ✅ Наоборот: живые safety-гарды (stale-blob guard :309-314, publish token-guard, isFinite-гард) — задокументированы как эталон для MO-sync

## Приёмка (PB-6)
`rg -c "waveformEditor" src/sync/components/` → 0 ✓ · `sed -n '102,107p'` зона чиста ✓ · 4 file:line верификации в отчёте Q3 ✓ · шов MO-sync: handleAlignLyrics :470-567 перепроверить против будущего dossier

— 003 · PA-2 сдан · ждёт внешней приёмки 003_2 🗺
