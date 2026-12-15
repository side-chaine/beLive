# UI-ATLAS · 07-HOOKS+UTILS · 11 хуков / 16 utils = 3 280 строк · 003 PA-7 · 2026-09-10

**HEAD:** `3c69b017` · скаут-Q9 (rg-граф ×4 — урок принят) · приёмка PB-6 · **ВЕРДИКТ: хук-слой чистый с локальными швами** (все слушатели с cleanup, rAF/observer/HMR-guard)

## Хуки (топы; полная таблица у Q9)
| хук | стр | контракт | consumers | safety-заметка |
|---|---|---|---|---|
| useBillyLocomotion | 312 | FSM+DOM-transform (SEED-шов, не атомизирован глубже) | BillyDock | rAF-cleanup+мод-guard ✔ |
| useBackgroundManagers | 269 | 3 менеджера фонов | App:80 | 4 слушателя+cleanup ✔; window.trackCatalog read |
| useStemWaveform | 281 | canvas-бары+AGC | InstrumentCard | cleanup ✔; tier-read не-реакт (осознанно) |
| **useKeyboardShortcuts** | 93 | **полная карта клавиш**: Shift+Arrow jump (Ctrl-блок), Space play/pause (e.repeat+showSlide-гейты) | App:81 | ⚠️ `console.log` Space **без DEV-гейта** (:69) → debug-шум в проде |
| useBillyZoneCache | 77 | CSS-var→zone-кэш | BillyDock | 🔴 **дрена-таймеры 50/300/600ms (:61-63) вне cleanup** — после unmount допишут в store |
| useBillyAudioReactive/Control/Keyboard/State | 517 | билли-слой | BillyDock | **useBillyState+useBillyHasTrack — мёртвые экспорты** (rg-граф 0; SEED-территория — кандидаты, удаление не наше) |
| useAutoResize 31 / usePerformanceTier 20 | — | textarea-высота / CSS-attr tier | StepWorkspace(×3) / App | ⚠️ **usePerformanceTier = ИМЯ-КОЛЛИЗИЯ** с performance/performance.hooks:48 (6+ потребителей, другой контракт) |

## Utils (карта формул; test-proof в Q9)
block-utils(432, 13 потребителей — сплит 6-15 таблица, echo-gap≥2/fontJump≤0.65) · block-time-range(118 — M2→nextM1→+30s приоритет-цепь, test полный) · mp3-transcoder+worker(320 — TC-PERF-001 overlap; **abortWorker мёртв** тест-mock не счёт) · image-resize(70, 4 потребителя) · markerUtils(99 — F22 single-source) · zip-трио (preflight/transcode-pipeline/zip-logger, 315) · notification(34) · structure-formula(41 — **getBlockLetter мёртв**) · storage-quota(47) · **storage.ts(67) — ЦЕЛИКОМ МЁРТВЫЙ МОДУЛЬ** (rg-граф 0, test-Map не импорт!) · slugify(43) · audio-context-manager(47 — iOS-6ctx гард) · block-migration(47)

## Находки PA-7 (в Д-2/цепь — не правки 003)
1. **Двойники×4:** usePerformanceTier имя-коллизия (2 разных контракта!) · getNextBlock дубль (block-utils vs use-slot-matrix локальный, возврат null|undefined отличается) · isBillyControlActive локальный переопределён в ShowEditor:34 (не импортирует живой API) · useStableNote/useStableVocalData — внутрифайловый дубль PitchTab (в hooks-слое двойника НЕТ — запрос опровергнут честно)
2. **Мёртвые×5:** storage.ts модуль · useBillyState/useBillyHasTrack · getBlockLetter · abortWorker
3. **Safety-дрени:** ZoneCache таймеры вне cleanup; Space-console без DEV
4. Space-шов capture/StopImmediatePropagation — **сквозно верифицирован корректным** (моё S1-пониждение из PA-3 подтверждено второй рукой)

## Шкалы
+3 280 строк (hooks+utils) → **байты 74→79%** · единицы без Δ (хук/utile = не MAP-классы 1-4). **Не покрыто из моих зон больше НЕТ: остались factory-классы (stores-44→004), gateway (ждёт CF-скрины), billy SEED (ждёт вердикт), triggers 259 + slot-matrix-тесты — MAP-волна.**

— 003 · PA-7 сдан · 10 артефактов на приёмке брата · моя полоса шкал закрыта до внешних решений 🗺✅
