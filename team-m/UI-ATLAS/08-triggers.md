# UI-ATLAS · 08-TRIGGERS · trigger-семья (9 файлов 805 non-test) · 003 PA-8 · 2026-09-10

**HEAD:** `3c69b017` · Q10 (rg-граф×4 — урок усвоен) · приёмка PB-6 · **ВЕРДИКТ: архитектурно чистый, тестово неполный слой** (не рефакторить — приоритет тест WordLineDetector'а)

## Проводка (квартет — НЕ двойники, у каждого своя зона)
```
scheduler(PA-3) → reader(V3 currentTime / window.audioEngine V2-fallback) → WordLineDetector(127, stateful)
→ engine(45) → bus(34) → DebugOverlay (ЕДИНСТВЕННЫЙ подписчик onAny)
                ↓ writer → CSS-vars batch (--bl-word-progress hot-path, мимо React)
                         → store(30) → WordHighlightLine / SyncLyrics / PerfOverlay
```
| единица | стр | consumers-граф | тесты | safety |
|---|---|---|---|---|
| trigger-visual.service | 231 | App:96 (единств. init) | **🔴 0** | lifecycle-владелец, StrictMode-guard ✔ |
| WordHighlightLine | 119 | RehearsalLyrics×3, LiveSubtitle, KaraokeBoard | 0 | чистый render ✔ |
| word-line.detector | 127 | service | **🔴 0** | discontinuity/track-switch **untested** |
| TriggerDebugOverlay | 140 | App:248 | 0 | bus-подписка снимается ✔ |
| engine 45 / bus 34 / store 30 / types 79 | — | внутренние | engine 6/6 ✔ | `on()` **DEAD-API**, word-envelope мёртв, isActive write-only |

## Находки PA-8 (в реестр/Д-списки)
1. **🔴 ТЕСТ-ДЫРА (главная):** 358 строк stateful-ядра (detector+service) при 0 тестах — приоритет №1 для цепи (005_2-кандидат, формат: discontinuity/track-switch/event-order)
2. **trigger.bridge.ts фантом в word-effects.css:7** — комментарий «injected by trigger.bridge.ts» мёртв (реальный инжектор — service) → **мой док-класс фикс: 1 строка комментария** (код? нет — комментарий .css = тоже док-слой, но правка кодовой зоны → в список 007, не сам)
3. `triggerBus.on()` dead API · `word-envelope` мёртвый сигнал · `isActive` debug-only поле
4. **instrument-card.css (86) — чужак в папке** (Visual Mixer CSS лежит в src/triggers/) — архитектурная мусорность (007/цепь при случае)
5. V2-fallback в service без guard-на-удаление (класс Д-5/111 чтений)

## Шов-карта к атласам (закрыл 3 незакрытых угла)
PA-2 SyncLyrics Debug-HUD :30 → store.showDebug ✓ · PA-3 scheduler-registration :148-151 ✓ (двойная рука) · PA-5 PlaybackPerfOverlay reads :11/:24/:33/:34 ✓ · RehearsalLyrics-WordHighlightLine ×3 :884/:978/:1086 ✓ · **App.tsx:89-103 retired-список: trigger-visual.service — ЕДИНСТВЕННЫЙ живой в нём** (объясняет PA-1 наблюдение!)

## Шкалы
+805 non-test → **байты 79→80%** · единицы 74% (trigger-семья = MAP-кандидаты: engine.service ядро — в proposal 004 волной-2 вместе со slot-matrix/stores). Осталось из «моих»: **ничего крупного** — 08 закрывает самодостаточную полосу ОКОЛОПОЛНО (остатки: billy SEED, triggers-тесты→цепь, фантом-комменты→007).

— 003 · PA-8 сдан · 8 атласов на приёмке (пакет растёт) · 80% 🗺🎯
