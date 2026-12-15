# 🗄 ЛЕГАСИ-ПОВЕРХНОСТЬ И ПОРЯДОК СНЯТИЯ

**Срез 11.12:** `js/` · `src/js/` · `index.html` · все `window.*`-хосты и их потребители.

---

## 1. Глобал-хосты (то, что держит эру)

| # | Глобал | Ставит | Главные потребители | Класс |
|---|---|---|---|---|
| G1 | `window.audioEngine` | `js/audio-facade-v3.js:293` | ≥34 прод-файла; `ControlDeck`, `MixerPanel`, `VolumeControls`, `MonitorMixPanel`, `track.loader:221,518`, `takes.time`, `ai-tools` | 🔴 блокер |
| G2 | `window.lyricsDisplay` | `js/lyrics-display.js:56` | `legacyHost.ts:50`, `lyrics-events`, `blocks-events`, `SyncEditorPanel:127,178,194,705`, `track.loader:76` | 🔴 блокер |
| G3 | `window.markerManager` | `js/marker-manager.js:82` | `legacyHost:53-279`, `markers-events:36-50`, `SyncEditorPanel:109,124,177,370,427,706`, 11 файлов | 🔴 блокер |
| G4 | `window.trackCatalog` | `js/track-catalog.js:319` | 14 файлов: `App`, `CatalogLayout`, `track.loader:35,517,594`, `track.actions`, `SyncEditorPanel:616,702`, `block-scene` | 🔴 блокер |
| G5 | `window.monitorMix` / `window.MonitorMix` | `js/monitor-mix.js:1218` | `monitor-events:33`, `MonitorEngine`, `monitor.store:174` | 🔴 блокер |
| G6 | `window.app` host-stub | `legacyHost.ts:21-39` | `MonitorEngine:49`, `monitor.store:174`, `mode-switch.service:16`, `useBackgroundManagers:69` | 🔴 блокер |
| G7 | `window.idbService` | `legacyHost.ts:392-394` | `upload.service:608,627,1172`, `UploadPanel:667`, `MixerPanel:162`, `QuickToggles:119,162` | 🔴 блокер |
| G8 | `window.pianoKeyboard` | legacy-слой | `pitch-visual-bridge.ts:10-30` | 🟠 |
| G9 | `window.ModalBlockEditor` + `modalBlockEditorInstance` | `index.html:531-548` shim | `block-editor-events.ts:18` (no-op) | 🟡 |
| G10 | `window.Log`, `__BUILD__`, `__ADMIN__`, `__DEBUG__`, `__DB_NAME`, `__DB_NAME__FALLBACK` | `index.html:135-162` | весь legacy-слой, `idb.service.ts:10` | 🟠 |
| G11 | `window.trackOrchestrator`, `queueTrackJump` | `track.loader.ts:606-609` | legacy-вызовы | 🟠 |
| G12 | `window.__v3Active` | `aetherBoot.ts:26-27` | 9+ файлов, 15 копий условия | 🔴 (нет source-of-truth) |
| G13 | `window.__belive` (namespace: pipeline, micSource, trackUrls, trackUrlsReady, currentTime, transport…) | `aetherBoot`, `track-urls`, `main` | десятки файлов | 🟠 контракт без типа |
| G14 | `window.__pitchOwner` | `PitchVizBridge.tsx:168-170` | `PitchVizBridge`, `useLivePitchFeed:167-172` | 🟠 handshake двух писателей |
| G15 | `window.__syncDeleteMarker/__syncClearLoop/__syncHasLoop` | `WaveformCanvas.tsx:468,507,517` | `SyncEditorPanel` JSX | 🟠 |
| G16 | `window.__pviz*`, `__linev2*`, `__s702R1Dump`, `__pvizA8` | `PitchCanvas`, `LineV2Layer`, `r1-live-dump` | DEV-диагностика | 🟡
| G17 | MediaPipe-глобалы (`FaceMesh`, `Hands`, `Holistic`, `Pose`, …) | CDN `index.html:90-98` | avatar/camera | 🟠 внешний CDN |

---

## 2. JS-оболочки (корень `js/`, 5 файлов / 1 975 строк)

| Файл | Строк | Глобалы | Что внутри |
|---|---:|---|---|
| `audio-facade-v3.js` | 294 | `audioEngine` | фасад к V3 Transport + старые члены V2 |
| `monitor-mix.js` | 1 224 | `monitorMix`, `MonitorMix` | целый монитор-микшер V2-эры |
| `track-catalog.js` | 319 | `trackCatalog` | каталог в памяти + открытие TextAppDB с v9 |
| `marker-manager.js` | 83 | `markerManager` | CRUD маркеров |
| `lyrics-display.js` | 55 | `lyricsDisplay` | отображение лирики |
| **Итого** | **1 975** | 6 глобалов | |

Грузятся `index.html:522-527` ДО `main.tsx:671`. Сборка копирует их в dist (`package.json:16`).

---

## 3. TS-«проводники» `src/js/` (10 файлов / 1 437 строк)

| Файл | Строк |
|---|---:|
| `ui/ai-chat-ui.ts` | 354 |
| `ai/providers/openrouter-direct.provider.ts` | 233 |
| `ai/providers/gateway-provider.ts` | 232 |
| `ai/providers/belive.provider.ts` | 163 |
| `ai/registry.ts` | 160 |
| `ui/model-dropdown-ui.ts` | 92 |
| `utils/voice-input.ts` | 72 |
| `ai/types.ts` | 70 |
| `utils/scroll-lock.ts` | 35 |
| `utils/performance-monitor.ts` | 26 |

Это уже TS, но живёт в «js»-пространстве имён и импортируется из `legacyHost.ts:4-10`.

---

## 4. Порядок снятия (от безопасного к блокерам)

| Этап | Что | Критерий готовности | Проверка |
|---|---|---|---|
| **S1** | Мёртвые глобалы и шимы: `ModalBlockEditor` shim, `_onCompareModeChange`, мёртвые `__sync*` | grep потребителей = 0 | `verify:reach`, тесты Sync |
| **S2** | `src/js/utils/*` (133 строки) → обычные TS-утилиты | нет импортов из `legacyHost` | typecheck |
| **S3** | AI-слой `src/js/ai/*` (858) → `src/features/ai/` | `main.tsx`/`legacyHost` без `src/js/ai` | тесты AI |
| **S4** | `ai-chat-ui` + `model-dropdown-ui` (446) → React-компоненты | нет `src/js/ui` | UI-смоук |
| **S5** | `lyrics-display.js` (55) → `lyrics.service.ts` | удалён тег `index.html:523`; `window.lyricsDisplay` = 0 | `verify:reach` |
| **S6** | `marker-manager.js` (83) → `markers.store` (сейчас стор делегирует ему) | `window.markerManager` = 0; undo/redo и save в сторе | Sync-смоук |
| **S7** | `track-catalog.js` (319) → `catalog.store` + один владелец IDB | `window.trackCatalog` = 0; **P0-1 закрыт** | загрузка/удаление трека |
| **S8** | `audio-facade-v3.js` (294) → типизированный фасад V3 | 34 файла без `(window as any).audioEngine` | `verify:asany` держит храповик |
| **S9** | `monitor-mix.js` (1 224) → `MonitorEngine/Router` | удалён тег `index.html:527`; W-2 закрыт | калибровка/монитор-смоук |
| **S10** | `index.html` без inline boot-скриптов (135-162, 272, 494, 531) | `main.tsx` единственная точка входа | `verify:junction` |
| **S11** | `build` без `cp -r js dist/js` | `js/` пуст или удалён | `npm run build` |

**Зависимости этапов:** S7 закрывает P0-1 (два владельца IDB) и должен идти раньше, чем любое удаление `idb.service`-глобала. S8 и S9 можно параллелить. S10 последний.

**Определение готовности легаси:** `grep -rn "window.audioEngine\|window.lyricsDisplay\|window.markerManager\|window.trackCatalog\|window.monitorMix" src | wc -l` = **0**, `index.html` без `<script src="js/`, `package.json` без `cp -r js`.
