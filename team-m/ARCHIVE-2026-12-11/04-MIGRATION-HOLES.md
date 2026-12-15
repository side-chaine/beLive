# 🗄 МИГРАЦИИ И ДЫРЫ ПЕРЕХОДА НА СОВРЕМЕННЫЙ СТЕК

**Паспорт:** ветка `pitch-solutions-2026-12-10` · HEAD `93abfd9` · 11.12.
**Метод:** разведка arch-scout (полный отчёт принят) + собственная проверка ключевых фактов 007 (frozen-paths.mjs, frozen-guard.yml, package.json, engine-mode.ts). Стран-непроверенное помечено «по скауту».
**Две миграции:** M1 = полный JS → React/TS · M2 = Audio Engine V2 → V3.

---

## 1. M1 · JS → React/TS

### Закрыто
- React/TS владеет рантаймом: `docs/architecture/architecture-doctrine.md:36`.
- `index.html:671` грузит только `/src/main.tsx` (по скауту).
- `src/bridges/` больше нет; 15 graveyard-мостов снесены.
- Доктрина объявляет легаси-JS «пограничными оболочками» (:37, :140).

### Осталось (живые legacy-точки)

| Точка | Файл:строка | Строк |
|---|---|---:|
| `window.audioEngine` = фасад | `js/audio-facade-v3.js:293` | 294 |
| `window.trackCatalog` | `js/track-catalog.js:319` | 319 |
| `window.MonitorMix` | `js/monitor-mix.js:1215,1218` | 1 224 |
| `window.markerManager` | `js/marker-manager.js:82-83` | 83 |
| `window.lyricsDisplay` | `js/lyrics-display.js:56` | 56 |
| Загрузка 5 скриптов | `index.html:522-527` | — |
| Инлайн boot-скрипт (env/Log) | `index.html:135-162` | — |
| Шим `ModalBlockEditor` | `index.html:530-546` | — |
| `window.app`-хост | `src/boot/legacyHost.ts:22-29` | — |
| `build` разносит `js/` в dist | `package.json:16` | — |

**Итого 5 js-файлов · 1 976 строк** (мой замер: 1 975 + округление скаута; порядок тот же).

⚠️ Потребители глобалов живые TS: `trackCatalog` читают `track.actions.ts:45,90,101,156,189`, `track.loader.ts:35,517,594`, `block-scene.service.ts:282,331`; `markerManager`/`lyricsDisplay` — `mode-switch.service.ts:173-179`, `track.loader.ts:76,323`, `V3DataInterceptor.ts:269`, `AutoMixController.ts:80`. Это не мёртвые оболочки, а действующий контракт.

---

## 2. M2 · Audio Engine V2 → V3

### Закрыто
- `AudioEngineV2.ts` снесён D-1 (`transport-v3.md:84`).
- `patchV1.ts`, `track.orchestrator.ts` удалены 01.09 (`frozen-zones-v2.md:18,24`).
- `V2Adapter`/`IV2PublicContract` снесены Волной B (`transport-v3.md:84`; старые упоминания V2Adapter остались в 4 тестах: `BusFader18.test.ts:486`, `stem-engine-sync.test.ts:15,52,66`).
- `VITE_ENGINE` дефолт = `v3` (`src/engine-mode.ts:5`).
- `V2AudioCage`/`V2Resurrection` в src = 0 (grep).

### Осталось

| Класс | Якоря | Объём |
|---|---|---|
| **Мёртвый Bus B (varispeed)** | `HybridPipelineService.ts:36,43,100,114-120,143,161,168,183-184,212,308,356,395,548,575,582-586,631,679,747,752,795` · `StemChain.ts:4-6,40-41,113-115` · `StemPlayerV3.ts:274-289` · `HybridLoopStrategy.ts:4` · `DuplicateAudioRouteChecker.ts:20,105` · `TransportV3.ts:74` | ≈52 строки |
| **V2/V3-ветвления `__v3Active`** | `transport-control.ts:14-31` · `loop-events.ts:27,52,92` · `position-sync.ts:47` · `audio-events.ts:76,112` · `takes.duck.ts:22,45,60` · `takes.time.ts:11,24,33,41` · `stem-engine-sync.ts:23-24` · `trigger-visual.service.ts:55` · `useKeyboardShortcuts.ts:48` | 9 живых файлов |
| **Флаг `ENGINE_MODE` ('v2'\|'v3')** | `engine-mode.ts:4-5` + 8 потребителей: `MixerPanel.tsx:140,308`, `ControlDeck.tsx:429`, `VolumeControls.tsx:96,111`, `TakesPanel.tsx:486,539`, `TakesControlStrip.tsx:172,569`, `takes.recorder.ts:90`, `recording.store.ts:49`, `track.loader.ts:500` | шаг 9 ADR-0004 не снят |
| **`window.audioEngine` как контракт** | ≥34 прод-файла, 100+ вхождений: `ControlDeck.tsx:229…534`, `MixerPanel.tsx:141…314`, `VolumeControls.tsx:76…174`, `MonitorMixPanel.tsx:390,558,620`, `track.loader.ts:221,518`, `takes.time.ts:19,36,45`, `ai-tools.ts:585…927` | без типизированного интерфейса |
| **Dual-fire события** | `V3StatePublisher.ts:101-103,136-138` · `facade.ts:16-61` LEGACY_EVENT_MAP = **32 legacy-события** · `facade.ts:7` «dual-publish» | — |
| **V2-паритет-комменты** | `AudioEngineV2` упомянут 11 раз в src: `TransportV3.ts:262,279`, `V3DataInterceptor.ts:259,265`, `V3StatePublisher.ts:135,163`, `position-sync.ts:41`, `MixerPanel.tsx:6`, `stemTypes.ts:520`, `CharacterSoundManager.ts:2` + `event-bus/README.md:58` | — |
| **Мёртвые чтения в js** | `monitor-mix.js:128,207-208,215,267` читает `instrumentalGain`/`microphoneSource`/`vocalsSourceNode` — в фасаде их НЕТ (grep 0) | 4 |

---

## 3. Что такое «FROZEN» сегодня

**Защищённых V2-файлов нет:** `src/bridges/*`, `AudioEngineV2.ts`, `patchV1.ts`, `track.orchestrator.ts` — пусто; `src/audio/core/` = 1 файл (`audioContext.ts`).

Но FROZEN-реестр живёт **в четырёх расходящихся носителях**, и в нём мёртвые пути:

| Носитель | Содержимое |
|---|---|
| `tools/dsh/frozen-paths.mjs:13-21` (объединение 7 источников) | `engine-v3/` · `AudioEngineV2.ts` · `patchV1.ts` · `Rehearsal/bridge/` · `bridges/` · `track.orchestrator.ts` · `vendor/` |
| `team-m/tools/team.mjs:52-57` | 4 пути, все мёртвые (по скауту) |
| `.codebuddy/hooks/frozen-trace.sh:30` | 6 шаблонов |
| `.github/workflows/frozen-guard.yml` PROTECTED | `engine-v3/`, `Rehearsal/bridge/`, `vendor/` + конфиги, scripts, package.json |
| MCP `belive_frozen_check` | возвращает «frozen» и для снесённых путей |

🔴 **Прямое противоречие:** `src/audio/engine-v3/` считается FROZEN хуком/гардом, но `transport-v3.md:83` и `frozen-zones-v2.md:46` называют его «не frozen». Пока это не решено, любой аудит engine-v3 спотыкается о двойное правило.

### Гейты (реальность)
- G-1 `verify:reach` (`scripts/verify-reach.mjs:2`) — граф от `index.html` + `main.tsx`.
- G-3b `verify:docvis` · G-4 `verify:refs` · G-5 `verify:inert` (warn-only) · G-7 `verify:junction`.
- `verify:ci` = events + parity + reach + inert + docvis + junction + eslint (`package.json:24`).
- ⚠️ **G-2 в коде не существует**, хотя доки на него ссылаются (`ADR-0015:3`, `frozen-zones-v2.md:2`, `README.md:82`, `event-bus/README.md:55`). По истории его роль занял G-5.

---

## 4. Дыры перехода

| Класс | Дыра | Якоря |
|---|---|---|
| **Архитектурная** | V2-модель двух шин живёт в V3-коде (Bus B мёртв, но сконструирован) | `HybridPipelineService.ts:100,114-120` · `StemChain.ts:4-6` |
| **Архитектурная** | V2/V3-дуальность рантайма (`__v3Active`) + флаг `ENGINE_MODE` | `transport-control.ts:14-31` · `engine-mode.ts:4-5` |
| **Контрактная** | `window.audioEngine` — фактический контракт без объявленного интерфейса (`IV2PublicContract` удалён, V3-замены нет); js ждёт членов, которых нет | `monitor-mix.js:207,215,267`; ≥34 файла |
| **Контрактная** | Двойная публикация событий (document/window + EventBus) | `V3StatePublisher.ts:102,137` · `facade.ts:16-61` |
| **Контрактная** | Двойные центры повтора (store→engine, V3 + V2-ветка фасада) | `loop-events.ts:21,44,60-73` |
| **Процессная** | Живые доки описывают снесённый V2 как живой | `audio-engine.md:11-14,57,68` · `transport-v3.md:4,33,76` · `README.md:23,56,90-93` · `event-bus/README.md:55,58` |
| **Процессная** | FROZEN-STOP в HANDOFF указывает на несуществующие файлы | `team-m/HANDOFF-CURRENT.md:48` |
| **Процессная** | ADR-0015 ссылается на несуществующий G-2; «V2 = 0 живых строк» верно лишь для файла движка | `README.md:82` · `ADR-0015:3` |
| **Техническая** | 5 js-оболочек = 1 976 строк дублирующей поверхности | `js/` |
| **Техническая** | Мёртвые тесты/комменты Bus B | `BpmSwitchRace100.test.ts:172,197,213` · `BusFader18.test.ts:486` |
| **Техническая** | Старый worktree с копией `src/` и `js/` | `.codebuddy/worktrees/…` (по скауту) |

---

## 5. План снятия frozen-эры (8 шагов, каждый с критерием)

| # | Шаг | Критерий готовности | Проверка |
|---|---|---|---|
| 1 | **Frozen-реестр к реальности** | `belive_frozen_check` → null для 5 мёртвых путей; решение владельца по `engine-v3`/`vendor` | `node tools/dsh/frozen-guard.mjs` + grep по `frozen-paths.mjs` |
| 2 | **Вычистить Bus B** | `grep -rn "_chainB\|_busBGain\|setBusBDelay\|setLiveRate" src/` пуст; `getBackendState` без busB | `npx vitest run src/audio/engine-v3` + обновить BusFader18/BpmSwitchRace |
| 3 | **Снять `__v3Active`-ветки** (V3-only) | нет `__v3Active` в прод-ветвлениях | vitest + смоук Space/loop/seek |
| 4 | **Убрать `VITE_ENGINE`/`ENGINE_MODE`** (шаг 9 ADR-0004) | `grep -rn "VITE_ENGINE\|ENGINE_MODE" src/` пуст | typecheck + Takes/Mixer смоук |
| 5 | **Контракт фасада** | census чтений членов `window.audioEngine` ⊆ объявление | расширить G-5 на «необъявленные члены», vitest фасада |
| 6 | **js/* → TS по одному** (от 56 строк к 1 224) | `index.html` без `<script src="js/...">`; 0 потребителей глобалов; `package.json:16` без `cp -r js` | `verify:reach` + `verify:inert` + `vite build` |
| 7 | **Доки** | `grep -rn "V2Adapter" docs/architecture --include=*.md \| grep -v adr \| grep -v SUPERSEDED` пуст | `verify:docvis` + DOC-CENSUS |
| 8 | **Dual-fire** | у каждого из 32 legacy-событий статус «permanent» или 0 подписчиков | `verify:events`/`verify:parity` + census |

---

## 6. Числа для отчёта Бро

| Класс | Число |
|---|---|
| JS-оболочки | 5 файлов / 1 976 строк |
| Потребители `window.audioEngine` | ≥34 прод-файла |
| Упоминания `AudioEngineV2` | 11 в src-комментах + README |
| Мёртвый Bus B | ≈52 строки в 6 прод-файлах |
| `__v3Active`-ветки | 9 прод-файлов |
| `ENGINE_MODE`-потребители | 8 прод-файлов |
| Dual-fire | 32 legacy-события, 3 dispatch-точки |
| V2-файлы движка | 0 |
| FROZEN-носители | 4 расходящихся + MCP |
| Мёртвые пути в FROZEN-реестре | 5 из 7 |
