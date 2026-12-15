# IMMERSION-REPORT · MO-track-loader «Загрузчик-Хранитель» · 2026-09-17

> Карта семейства собрана 004 (17.09 14:3x). **Погружение агента-владельца проведено 17.09 ~17:45** — добавлены §2.1 атом-карта Steps 1-14 с file:line, §2.2 верификация стыков, §2.3 находки расхождений. Исходная рекогносцировка 004 сохранена без потерь.

## §1 СЕМЬЯ — 1 ядро (584 LOC, перемерено 17.09)

| файл | LOC | класс MAP | роль |
|---|---|---|---|
| `src/services/track.loader.ts` | 584 | L3-ядро | loadTrack + loadStemsOnDemand + queueTrackJump |

**Экспорты (4):** `loadTrack(index, opts)` · `loadStemsOnDemand()` · `queueTrackJump(delta)` · `LoadTrackOptions`

**Потребители (3, проверены 17.09 grep'ом):**
- `src/services/track.actions.ts:7` — static import `loadTrack as orchestrateLoadTrack`
- `src/components/MixerPanel.tsx:179` — dynamic import `loadStemsOnDemand`
- `src/components/QuickActions.tsx:214` — dynamic import `loadStemsOnDemand`

## §2 СТРУКТУРА loadTrack (Steps 1-14)

Шапка: «SAFE-перенос loadTrack/loadStemsOnDemand/queueTrackJump (W4). 1:1 копия track.orchestrator.ts:5-592 (FROZEN), кроме Step-6/Step-14 WE-refs. НЕ импортирует frozen.»

Module state: `_autoplayTimer` (:20, legacy 200ms) · `_prevStemUrls: Map<stemId,blobUrl>` (:22, W3min cleanup) · `_pendingJump: {direction, timer}` (:24-27, debounce 250ms)

### §2.1 АТОМ-КАРТА Steps 1-14 (file:line, прочитано целиком 17.09)

| Step | line | действие |
|---|---|---|
| — | 29-34 | `loadTrack(index, opts)`; cancel prev `_autoplayTimer` |
| — | 35-36 | guard: `window.trackCatalog.tracks` + index bounds |
| — | 39-45 | `_mark()` timing instrumentation (DEV only) |
| 1-2 | 47-51 | `prevId` из currentTrackIndex; `track = tracks[index]`; **`currentTrackIndex = index` ДО событий** |
| 1b | 53-68 | **TC-85-03**: always re-read IDB `getTrackFromIDB(track.id)` → `tracks[index] = freshTrack`; fallback = catalog snapshot |
| 3 | 72-73 | dispatch `before-track-change` {fromTrackId, toTrackId} (слушают loop.bridge + lyrics.bridge) |
| 4 | 76-79 | `ld.clearAllTextBlocks()` + `ld.fullReset()` + `clearWordSyncLayer()` |
| 5 | 83-84 | loading-overlay show (`classList.remove('hidden')`) |
| 6-7 | 88-95 | RTF: `raw.startsWith('{\\rtf')` → `window.rtfService.parseRtf` (window-сервис, **Step-6 WE-refs мертвы с W6**) |
| 8 | 99-117 | ZIP-DIAG лог → ветвление: `blocksData?.length>0` → `ld.loadImportedBlocks` / иначе `ld.reloadLyrics(lyrics, duration)` |
| 8b | 121-133 | **TC-003**: DEV-assertion max marker lineIndex < ld.lyrics.length |
| 8c | 136-209 | **TC-006/TC-007**: auto-migrate bracket-tags → `extractCleanLyrics` (dyn-import :167), `ld.lyrics = cleanLines` :171, invalidate word-sync :181-185, persist :196 |
| 9 | 212-219 | revoke prev `_prevStemUrls` → **instrumental Blob URL — всегда** (master clock) |
| 9b | 221-237 | `stemsEnabled` ← `useStemStore` (**TC-10.15**: решение по `stemsMode`, не по `stemsEnabled`); boot-restore :229-234 |
| 9c | 239-280 | **PROGRESSIVE**-ветка: vocals+stems как **ArrayBuffer** (без доп. Blob URL); ★1 dup-vocals guard :259; `ae.loadTrack(iUrl, null, additionalStems, {progressive:true})` :273-278 |
| 9c' | 281-320 | **NON-PROGRESSIVE**-ветка: inst+voc Blob URLs; ★6 stems только при `stemsEnabled` :294; `ae.loadTrack(iUrl, vUrl, …, {progressive:false})` :313-318 |
| 11a | 322-332 | markers ПОСЛЕ аудио: `mm.setMarkers(syncMarkers)` + `updateMarkerColors()` / `resetMarkers()` |
| 11a' | 335-347 | **TC-85-02**: DEV-гуард lyrics/marker mismatch (повреждённый IDB) |
| 11a.5 | 349-428 | **VOC** (fire-and-forget): `needsL3`(dv<4+blocksData) / `needsL2`(dv<3) → `ae.awaitStemReady('vocals',15s)` :361 → `ae.getStemAudioBuffer('vocals')` :367 → `runtimeUpdate = playback<5s` :374-375 → dyn-import `vocal-onset.service` :378 → L3 multi-anchor / L2 fallback; **TC-85-05: persist dataVersion=4** (разрыв ∞-цикла) :390/:404/:418 |
| 11b | 431-445 | word-sync hydration: `prepareWordSyncLayer({displayLyrics, hashSourceLyrics, audioSource, cachedLineMap, cachedAlignmentData})` :440 |
| 11.5 | 449-456 | `transitionPreset` → dyn-import `plate.store.setTransitionPreset` (guard `!= null`) |
| 12 | 459-463 | setTimeout 100ms → `ld._sanitizeBlocks(ld.textBlocks)` |
| 13 | 466-478 | autoplay: setTimeout 200ms → **ARC-2d gate `if (ENGINE_MODE==='v3') return`** :475; V2 → `ae.play()` |
| 14 | — | **МЁРТВ**: Step-14 (waveformEditor) вырезан W6 (коммит `8f0b3ad`); `opts.openSyncEditor` в коде **не читается** |
| catch | 481-485 | AbortError swallow; **TC-COVER-05**: dispatch `track-load-failed` |
| finally | 486-488 | overlay hide |

**loadStemsOnDemand** (:491-556): guard tc/`ae.loadAdditionalStems` → fresh `stemsData` из IDB (:500-511) → vocals если `!ae.stems.has('vocals')` :516 → loop skip 'vocals' + skip already-loaded :524-534 → `ae.loadAdditionalStems` :543 → mute instrumental 0 / stems+vocals 1 если stemsEnabled :546-555

**queueTrackJump** (:558-579): accumulate direction → debounce 250ms → clamp 0..length-1 → `loadTrack(target, {autoplay:true, openSyncEditor:false})` :576

**Legacy-регистрации:** `(window).queueTrackJump` :581 · `(window).trackOrchestrator = loadTrack` :584 (F40)

### §2.2 СТЫКИ — верификация (17.09, grep + file-exists)

**Потребители (4, не 3 — хэндоф 4-го не учёл):**
- `src/services/track.actions.ts:7` — static import ✅ (MVSEP guard + TC-099-01 optimistic name — единственный React-facing путь)
- `src/components/MixerPanel.tsx:179` — dynamic import ✅ (путь жив, `loadStemsOnDemand` с fallback-mute)
- `src/components/QuickActions.tsx:214` — dynamic import ✅ (+ `setStemsLoading(false)` в finally)
- **`src/hooks/useKeyboardShortcuts.ts:35` — `(window as any).queueTrackJump?.(delta)`** — НОВЫЙ потребитель через window-регистрацию :581, в HANDOFF не указан

**Импорты — все 10 путей живы (file-exists PASS):**
- static: `sync/word-sync/services/ai-lyrics-sync.service` (clearWordSyncLayer/prepareWordSyncLayer) · `stem/stemTypes` (BUILTIN_STEMS/StemLoadMap) · `services/idb.service` (getTrack/StemDataEntry) · `stem/stem.store` (useStemStore) · `engine-mode` (ENGINE_MODE)
- dynamic: `services/auto-lyrics.service` (extractCleanLyrics :167) · `services/idb.service` (updateTrackField ×2) · `services/vocal-onset.service` (:378) · `stores/plate.store` (:452)

**Семейства-соседи:** MO-engine-v3/MO-v3-interceptor — **через фасад `window.audioEngine.loadTrack`** (:273/:313), НЕ прямой вызов (интерцептор сидит внутри фасада, hijack-resolve); MO-stem (BUILTIN_STEMS, `_prevStemUrls`); MO-mode-switch (ENGINE_MODE gate :475); MO-sync-word (:5-7/:79/:440); MO-upload (косвенно — данные в IDB)

### §2.3 НАХОДКИ РАСХОЖДЕНИЙ (для плана Никиты)

1. **HANDOFF §СТЫКИ говорит «track.loader.ts:473 вызывает V3DataInterceptor.loadTrack()»** — на :473 находится комментарий ARC-2d-hotfix, а реальный вызов `ae.loadTrack` на :273/:313 через **фасад**. Стык с интерцептором **опосредованный** — поправить HANDOFF.
2. **`LoadTrackOptions.openSyncEditor` — мёртвое поле**: объявлено :16-17, передаётся из `queueTrackJump` :576, но **в `loadTrack` не читается** (Step-14 вырезан W6). 6 callers из коммита `8f0b3ad` ретейнят его — кандидат на cleanup.
3. **`role≠stemId`** (:266/:306/:533 — `role: stemDef?.role ?? 'music'`): stemId='vocals' → role='vocal' (:252/:521), остальные из `BUILTIN_STEMS[stemId].role` — основание для MAP-draft (инцидент 3 HANDOFF).
4. **Двойная семантика `stemsEnabled`/`stemsMode`** (TC-10.15 :222-237) + boot-restore флаг `_stemsBootRestored` — тонкое место: 3 источника истины в одной функции.

## §3 ИЗВЕСТНЫЕ ИНЦИДЕНТЫ (2)

1. **ARC-2d-регрессия** (hotfix `4965200`): legacy autoplay-таймер активировался после наполнения фасада → стемы загружены, но transport не запущен → тишина. Фикс: `if (ENGINE_MODE === 'v3') return` (:475, коммент-блок :469-474). Урок вшит в реестр 30.08.
2. **TC-85-03**: `needsFreshRead` оптимизация вызывала stale data (VOC re-runs, LRC Picker changes lost). Фикс: всегда re-read из IDB (:60-68, ~50-100ms, приемлемо).

## §4 СТАТУС ЗАДАЧ ХЭНДОФА (погружение 17.09 ~17:45)

1. ✅ Прочитан целиком (584 LOC) — атом-карта Steps 1-14 в **§2.1**
2. ✅ Верифицированы потребители — **4, не 3** (новый: `useKeyboardShortcuts.ts:35`), все import-пути живы — **§2.2**
3. ✅ `role≠stemId` разобран (:266/:306/:533) — **§2.3 п.3**
4. ✅ Расхождения задокументированы без правок кода — **§2.3** (V3DataInterceptor-стык через фасад; `openSyncEditor` — мёртвое поле)
5. ⏳ Строка в TRIGGERS/003.md — не вписана, ждёт решения по процедуре закрытия семьи
6. 🛑 **СТОП — жду план Никиты.** В `src/` ничего не тронуто.

## §5 ❄️ FROZEN

`track.orchestrator.ts` — FROZEN, не трогать. Работать только с `track.loader.ts` (живая W4-замена).
