# 🗄 ОБЪЕКТ 8+9 · STYLES / SLOT MATRIX / THEME + MONITOR MIX / SPLIT

**Разведчик:** explore · **Принято:** 007, 11.12 · ветка `pitch-solutions-2026-12-10`, HEAD `93abfd9` · READ-ONLY.
**Масштаб:** slot-matrix 11 файлов / 3 119 строк · theme 11 / 707 · monitor-подсистема ~2 500.

---

## 1. Инвентарь по слоям

### 1.1 slot-matrix — 11 файлов / 3 119 строк (8 src + 3 теста)

| Файл | LOC | Слой | Роль | Живость |
|---|---:|---|---|---|
| `slot-matrix.types.ts` | 234 | контракт | Slot/SlotGroup/SlotCanvas/SubBlockRange/LayoutMode + Phase4 reservations | типы всех модулей |
| `slot-matrix.utils.ts` | 153 | утилиты | константы, позиционная математика, bracket-парсер, кэш root font | 5 файлов зоны + `RehearsalLyrics.tsx:22`, `WagonTrain.tsx:11`, `BlockScenesModal.tsx:21`, `loop.store.ts:8`, `KaraokeLyricsBoard.tsx:12` |
| `compute-slot-matrix.ts` | 218 | ядро | подблоки→слоты→ПС(2 уровня)→offsetY | `use-slot-matrix.ts:3` |
| `use-slot-matrix.ts` | 197 | React-слой | 6 store-reads → memo, activeSlotGroup | `RehearsalLyrics.tsx:20` |
| `measure-next-block.ts` | 160 | DOM | shadow-измерение следующего блока (1 reflow) | `RehearsalLyrics.tsx:21` |
| `transition-preset.types.ts` | 120 | контракт | TransitionPreset | `data/transition-presets.ts:6` |
| `compute-slot-groups.ts` | 194 | **мёртвое ядро** | ≈дубль ядра → SlotGroup[] | только `slot-groups.test.ts:2` |
| `compute-slot-canvas.ts` | 213 | **мёртвое ядро** | matrix+viewport → SlotCanvas | только `slot-canvas.test.ts:2` |
| тесты | 699 / 555 / 376 | — | 50 + 43 + 13 = **106 тестов** | цифра `slot-matrix.md:141` верна |

### 1.2 theme — 11 файлов / 707 строк, **0 тестов**

| Файл | LOC | Слой | Импортёры |
|---|---:|---|---|
| `types.ts` | 186 | контракт | все |
| `tokens/primitive.ts` | 41 | токены | semantic, component, default |
| `tokens/semantic.ts` | 35 | токены | component, default |
| `tokens/component.ts` | 36 | токены | default |
| `themes/default.ts` | 82 | тема | themes/index, resolver, neon-night, theme-store |
| `themes/neon-night.ts` | 40 | тема | themes/index |
| `themes/index.ts` | 18 | реестр | theme-store, StylesDeck, UserRoom |
| `engine/css-injector.ts` | 114 | движок | theme-store, UserRoom |
| `engine/resolver.ts` | 52 | движок | neon-night |
| `store/theme-store.ts` | 71 | стор | ThemeProvider, StylesDeck, UserRoom |
| `components/ThemeProvider.tsx` | 32 | React | `main.tsx:60` |

### 1.3 styles / components / monitor / services / stores

| Файл | LOC | Роль | Живость |
|---|---:|---|---|
| `styles/style-recipes.ts` | 95 | 6 rehearsal-рецептов | `StylesDeck.tsx:19`; `getRecipeById:90` — 0 вызовов |
| `styles/cover-theme.css` | 24 | CSS-переменные обложки | **0 импортёров** |
| `styles/pulse-skin.css` | 1 | скин PULSE | **0 импортёров** |
| `components/StylesDeck.tsx` + CSS | 688 + 645 | UI стилей | `deck/modules.ts:44-45` |
| `components/MonitorMixPanel.tsx` + CSS | 771 + 1 271 | UI Split | `deck/modules.ts:89-90` |
| `components/VolumeControls.tsx` | 186 | слайдеры громкости | **0 импортёров** |
| `engine-v3/monitor/MonitorRouter.ts` | 313 | статический Web Audio граф | `engine-v3/index.ts:60`, `aetherBoot.ts:45` |
| `.../MonitorEngine.ts` | 307 | фасад `window.monitorMix` | `aetherBoot.ts:47` |
| `.../DeviceManager.ts` | 144 | hidden `<audio>` + setSinkId | `aetherBoot.ts:48` |
| `.../AutoMixController.ts` | 120 | AutoMix по active-line | только `MonitorEngine.ts:15,69` |
| `.../PulseCalibrator.ts` | 114 | BT-калибровка | только `MonitorEngine.ts:14,68` |
| `monitor/__tests__/MonitorAwaken.test.ts` | 125 | 7 тестов | **0 тестов на AutoMix/Pulse** |
| `services/device-calibrations.ts` | 143 | калибровки в localStorage | `MonitorMixPanel.tsx:4,65,432,604`; 4 экспорта без вызовов |
| `stores/monitor.store.ts` | 560 | Zustand → `window.monitorMix` | MonitorMixPanel, ControlDeck, ControlPanel, monitor-events |
| `stores/textStyle.store.ts` | 393 | стили текста + localStorage | 8 потребителей |
| `stores/plate.store.ts` | 65 | плашка (persist) | StylesDeck, RehearsalLyrics, RehearsalRail, track.loader |

---

## 2. Потоки

### 2.1 Конфиг стилей → CSS-переменные

```
defaultTheme (themes/default.ts:10-82) ← primitive/semantic/component tokens
   ↓ themeRegistry (themes/index.ts:9-12)
theme-store.hydrate() (theme-store.ts:56-61)
   ↓ applyTheme() (css-injector.ts:83-87)
buildCSSVars() (:34-68) → flattenObject (:14-31) → rAF setProperty на :root (:71-78)
   ↓ applyMode() (:90-100) перекрывает --bl-accent/--bl-accent-text/--bl-surface-base
```

🔴 **Доказанный разрыв:** CSS читает `--bl-surface-overlay`, `--bl-surface-sunken`, `--bl-font-family`, `--bl-border-subtle` (`StylesDeck.module.css:28`, `ControlDeck.module.css:21-22,112`, `BpmControl.module.css:14,19`), но инжектор их **не выставляет** (`css-injector.ts:49-65`). Фактически всегда работают fallback-значения.
- `UserRoom.tsx:171-173` обходит `setTheme`: `setState({activeThemeId})` + прямые `applyTheme/applyMode`.
- `resolver.ts:4` обещает «все 95 CSS variables»; по подсчёту `buildCSSVars` даёт 94.

### 2.2 Style recipes

```
textStyle.store (14 полей, localStorage 'belive-text-style':24,52-56)
   ↓ StylesDeck reads 14 селекторов (:229-252)
activeRehearsalRecipeId = точное совпадение 5 полей (:275-286)
   ↓ клик → applyRehearsalRecipe (:296-304) → 5 сеттеров → persist
Random: веса рецептов (:310-321), шрифт/переход (:324-334), пороги word FX (:350-358)
```
Пресеты karaoke/concert/live меняют только локальный `selectedPreset` (`StylesDeck.tsx:572-581`) — на рендер не влияют. Поля `MODE_UI` (`:69-110`) нигде не читаются, кроме `label`/`presets` (`:266,270,550`).

### 2.3 Monitor Mix / Split

```
MonitorMixPanel.tsx (771) → monitor.store actions (:283-320)
   ↓ getMix() = window.app?.monitorMix ?? window.monitorMix (monitor.store.ts:172-181)
MonitorEngine (:27,44-49)
   ├─ _mode==='v3' && router → Router/Pulse/AutoMix/DeviceManager (:99-118)
   └─ иначе _legacy delegate (:28-29,119-122)
```
- `_mode` становится `'v3'` только после первой загрузки V3-трека (`aetherBoot.ts:185`); до этого живёт legacy `js/monitor-mix.js` (1 224 строки, грузится `index.html:527` до Vite-модуля).
- Граф `MonitorRouter.ts:120-163`: `pipeline.outputNode→programInput`; `programInput→defaultBranch→destination`, `→mainBranch→mainDelay→hallMaster→mainStream`, `→captureGain→captureStream`, `→musicGain→monitorMaster→monitorStream`; mic: `micInput→micDelay→monitorGain→vmixMicGate→monitorMaster→localTap→destination`; V-Mix mux `→vmixMaster→destination` (`:155-162`).
- Устройства: 2 hidden `<audio>` (`DeviceManager.ts:10-11,69-77`), `setSinkId` только Chromium (`:108`), persist `monitor:deviceId`/`monitor:mainDeviceId` (`:89,109`).
- Калибровка: `PulseCalibrator` 880 Гц × 6 гармоник (`:11-14,36-45`) → `monitorStream` + вход `_mainDelay` (`:52-53`); lookahead 150 мс / чек 80 мс (`:11-12`); seed → `router.setDelayMs` (`:62,111-112`); интервал 667 мс (`:21`, `MonitorMixPanel.tsx:195,454`).
- AutoMix: EventBus `'active-line-changed'` (`AutoMixController.ts:53-60`) → resolver/legacy `lyricsDisplay` (`:76-94`) → exact-match (`:99-103`) → ramp `vocalHallInput.gain` (`:106-112`).
- Line Up: калибровки в `monitor:deviceCalibrations` (`device-calibrations.ts:10-11`), staleness 7 дней (`MonitorMixPanel.tsx:70`), ручное сохранение всегда `confidence:'high'` (`:604-609`).

---

## 3. Мёртвое / сиротское

| Объект | Evidence | Класс |
|---|---|---|
| `compute-slot-groups.ts` | только `slot-groups.test.ts:2`; `slot-matrix.md:34` «DEAD, Phase 3.3» | зарезервировано |
| `compute-slot-canvas.ts` | только `slot-canvas.test.ts:2`; `slot-matrix.md:35` «DEAD, Phase 3.5» | зарезервировано |
| `styles/pulse-skin.css` | 0 ссылок | сирота |
| `styles/cover-theme.css` | 0 импортёров | сирота |
| `components/VolumeControls.tsx` | 0 импортёров | сирота (186) |
| `device-calibrations` 4 экспорта (`:116,125,133,141`) | 0 вызовов | мёртвые |
| `monitor.store` `syncFromLegacy:279`, `setWasPlayingBeforeTest:445`, `setTapResultMs:488`, `testPulse:524` | 0 вызовов | мёртвые |
| `monitor.store` `setHallVolume:498`, `setMonitorVolume:503` | V3-роутер методы есть (`MonitorRouter.ts:255-262`), UI не зовёт | мёртвый UI-путь |
| `monitor.store.open:12` | `@deprecated Panel visibility owned by dock` | legacy |
| `MonitorEngine.adoptState:294` | комментарий «кандидат W4/W5» | мёртвое |
| `AutoMixController.applyForLine:64` | внешних вызовов нет | мёртвый API |
| `DeviceManager.enableChangeListener:121` | 0 вызовов → `devicechange` **никогда не подписан** | мёртвое + дыра |
| `DeviceManager.monitorElementLive:51` | 0 читателей | мёртвый геттер |
| `MonitorRouter.isVMixOn:213` | 0 вызовов | мёртвый метод |
| `style-recipes.getRecipeById:90` | 0 вызовов | мёртвый экспорт |
| `css-injector.removeTheme:103` | 0 вызовов | мёртвый экспорт |
| `theme.reactive` (`types.ts:139-146`, `default.ts:77-81`) | никто не читает | мёртвая конфигурация |
| `TransitionPhase` (`transition-preset.types.ts:12`) | только объявление | мёртвый тип |
| `SlotCanvas` (`slot-matrix.types.ts:92`) | только мёртвый canvas-модуль/тест | мёртвый тип |
| Reserved-поля Slot (`types.ts:17,163,169,171,174`) | никто не присваивает | Phase 4/5 |
| `theme-store.ts:9` `import '../themes/default'` | default уже импортирован через `themes/index.ts:5` | лишний side-effect |
| `neon-night.ts:6` `import './default'` | resolver уже импортирует default (`resolver.ts:6`) | лишний side-effect |
| `block-utils.createSubBlocks` (`block-utils.ts:370`) | runtime не использует, только тесты; runtime ходит через `subBlocksOf` (`subblocks.ts:66`) | legacy-дубль |

---

## 4. Магические числа (выборка)

| Место | Значение | Комментарий |
|---|---|---|
| `slot-matrix.utils.ts:8-17` | 1.25 / 8 / 24 / 6 | «из CSS»; 6 = MAX_SUB_BLOCK_LINES |
| `use-slot-matrix.ts:16` | `GRID_GAP = 16` | дубль `DEFAULT_SLOT_GAP=8` (двойной gap) |
| `measure-next-block.ts:63-64,133` | 16 / 24; `parseFloat(psFontSize) * 16 * 1.25` | хардкод root-font и line-height |
| `compute-slot-canvas.ts:61-63,211` | `zoom=1.0`, `gapPx=16`, `0.95/0.3` | не `DEFAULT_SLOT_GAP` |
| `compute-slot-groups.ts:189` | `0.6` | opacity неактивной группы |
| `themes/default.ts:24-73` | палитра + 14/12/16/20px, 4–24px, 150/250/400ms | сырые токены |
| `MonitorRouter.ts:185,196,218,293` | `now + 0.02` | 20 мс ramp (4×) |
| `MonitorRouter.ts:229-261` | `0.015` | time constant (6×) |
| `MonitorRouter.ts:266` | clamp 0..1000 ms | iOS-лимит |
| `PulseCalibrator.ts:11-14,21,31-37,44,50,65` | 880 Гц, 6 гармоник, 0.15/80/0.12/0.028/0.35/0.5/0.667/0.05 | часть inline
| `MonitorEngine.ts:36-39` | 120 ms / 0.15 / 0.2 | **дубль** `monitor.store.ts:195-196` |
| `MonitorMixPanel.tsx:70,91,109,143-151,195,454,232,487-518` | 7 дней · 200 мс · '5' · CV 0.15/0.30 · 667 мс · 0..1000 мс · ±5/±10 · max 500 | UI-калибровка
| `textStyle.store.ts:102-106,198` | дефолты · clamp 0.5..3.0 | fontScale |
| `plate.store.ts:37-50` | width 80 (50-100), glow 40, vignette 30 | дефолты
| `StylesDeck.module.css:80`, `MonitorMixPanel.module.css:44` | fallback `#0dcaf0` | ≠ accent темы `#9b59b6` (`semantic.ts:21`) |

---

## 5. Имена моделей/агентов

| file:line | Что |
|---|---|
| `components/StylesDeck.tsx:329,340` | `randomSet === 'A' ? 'claude' : 'gemini'` — **код, не комментарий** |
| `components/MonitorMixPanel.tsx:560,622` | «HOTFIX FM-9 + Sonnet fix» |
| `types/textStyle.types.ts:39,109-138` | `source: 'claude' \| 'gemini'` у 31 transition-пресета |
| `docs/architecture/monitor-mix-v2.md:8` | «Authors: Centre 1.5 + Agent 007 + Куратор Соннет 4.6» |
| `docs/architecture/slot-matrix-system-v2.2.md:18` | «Авторы: Центры 73-85 + Соннет» |
| `docs/architecture/slot-matrix.md:4,8` | «(003 …)», «003 · Ш-конвой» |
| `docs/architecture/styles-system.md:6` | «Owner: Center1.1 + Styles Architect» |

В `src/theme/`, `src/slot-matrix/`, `src/audio/engine-v3/monitor/` имён моделей нет.

---

## 6. Сверка доков с кодом

| Док:строка | Утверждение | Код | Вердикт |
|---|---|---|---|
| `styles-system.md:41` | app theme owned by `ThemeSelector.tsx` | файла нет; старый манифест уже числил его D0 | 🔴 устарело |
| `styles-system.md:212-233` | recipe-based Random — будущее | реализовано `StylesDeck.tsx:275-335` + `style-recipes.ts:30-85` | 🟠 док отстаёт |
| `control-surface-semantics.md:194-199` | Others должен прийти к TrackMap-toggle + presence rail | уже реализовано `StylesDeck.tsx:508-532`, `RehearsalLyrics.module.css:432-534` | 🟠 док отстаёт |
| `control-surface-semantics.md:302-305` | Focus Off = true line-first mode | в зоне нет кода, читающего `wordFocusLevel` | ❓ не установлено |
| `dock-standard.md:87-95` | rubber-tab | совпадает (`StylesDeck.module.css:1-5`), dock-токены `index.html:260-266` есть | ✅ |
| `monitor-mix-v2.md:63-77` | владелец — legacy `js/monitor-mix.js` | теперь фасад `MonitorEngine.ts:27`, но legacy всё ещё грузится `index.html:527` | 🟠 двойной движок |
| `monitor-mix-v2.md:72` | `monitor-mix.js` ~420 строк | **1 224** | 🔴 |
| `monitor-mix-v2.md:319` | `monitor.store.ts` 545 | 560 | 🟡 |
| `monitor-mix-v2.md:366` | `MonitorMixPanel.tsx` 919 | 771 | 🟡 |
| `monitor-mix-v2.md:477` | block type fuzzy `.includes()` | exact-match `AutoMixController.ts:98-103` | 🟡 устарело |
| `monitor-mix-v2.md:480` | `setHallVolume/setMonitorVolume` dead | V3-роутер реализует, но UI не зовёт | 🟡 частично живо |
| `monitor-mix-v2.md:415-423` | Back Vocal UI-only Stage 1 | подтверждается (в MonitorEngine BV-методов нет) | ✅ |
| `monitor-mix-v2.md:3,477` | живой баг W-2 `instrumentalGain` нет на V3-фасаде | подтверждается: grep = 0; legacy-гард `js/monitor-mix.js:207,217` | ✅ актуально |
| `slot-matrix-system-v2.2.md:295` | `MAX_SUB_BLOCK_LINES = 4` | 6 (`slot-matrix.utils.ts:17`) | 🔴 |
| `slot-matrix-system-v2.2.md:84,87` | `use-slot-canvas.ts`, `validate-transition-preset.ts` | файлов нет | 🔴 |
| `slot-matrix-system-v2.2.md:194-233` | форма `TransitionPreset` | реальная отличается (`transition-preset.types.ts:15-120`) | 🔴 |
| `slot-matrix-system-v2.2.md:92,794` | ядро деления — `createSubBlocks` | runtime использует `subBlocksOf` (`subblocks.ts:66`) | 🔴 |
| `slot-matrix.md:24,29,34,35,109,141-144` | LOC 1488, use 196, groups 193, canvas 214, dead-import `computeOffsetY` | 1489, 197, 194, 213, импорта нет | 🟡 мелкий дрифт |
| `slot-matrix.md:149-152` | MAX 6, двойной gap 8/16, measureNextBlock без тестов | подтверждено | ✅ |
| `team-m/MICRO-PACK-V3-WIRES-2026-09-12.md:23-25` | W-2: `instrumentalGain` отсутствует на фасаде | подтверждено | ✅ |

---

## 7. Топ-риски

| # | Риск | Доказательство |
|---|---|---|
| R1 | **Двойной audio-движок**: legacy `monitor-mix.js` грузится и инициализируется до `MonitorEngine`, затем усыновляется как `_legacy`; в v2-режиме активны оба пути, W-2 жив | `index.html:527`, `MonitorEngine.ts:8-10,28-29,44-49`, `js/monitor-mix.js:207` |
| R2 | **Theme-алиасы не покрыты**: массовые CSS-ссылки на несуществующие `--bl-*` → fallback; fallback accent `#0dcaf0` ≠ теме `#9b59b6` | `css-injector.ts:49-65`, `semantic.ts:21` |
| R3 | **Стор монитора = тонкая обёртка над глобалом**: `getMix()` с «retry», который ничего не ретраит; половина actions недостижима; UI подписан на весь store → ререндер на каждое изменение | `monitor.store.ts:172-181`, `MonitorMixPanel.tsx:12` |
| R4 | **Калибровки без доверия**: ручное сохранение всегда `confidence:'high'`; staleness 7 дней; TAP-статистика считается, но `setTapResultMs` не вызывается; тестов на Pulse/AutoMix нет | `MonitorMixPanel.tsx:70,143-156,604-609`, `monitor.store.ts:488` |
| R5 | **Дубль дефолтов monitor** store ↔ facade → рассинхрон | `monitor.store.ts:195-208` vs `MonitorEngine.ts:36-39` |
| R6 | **Мёртвые контракты тянут тесты**: 2 неиспользуемых ядра + 56 тестов | `slot-groups.test.ts:2`, `slot-canvas.test.ts:2` |
| R7 | **`devicechange` не подписан** → BT-устройства не обновляются | `DeviceManager.ts:121-125` |
| R8 | **`TransitionPreset` контракт дока ≠ код**; ZIP-сериализация может разойтись с документацией | `slot-matrix-system-v2.2.md:194-233` vs `transition-preset.types.ts` |
| R9 | **Inline-стили и CSS-хардкоды** в панелях (VolumeControls полностью inline; MonitorMixPanel 1 271 строка CSS) | `VolumeControls.tsx:20-180`, `MonitorMixPanel.tsx:656-674` |

---

## 8. Кандидаты на удаление

| Приоритет | Объект | Обоснование |
|---|---|---|
| P0 | `components/VolumeControls.tsx` (186) | 0 импортёров |
| P0 | `styles/pulse-skin.css`, `styles/cover-theme.css` | 0 импортёров |
| P1 | `device-calibrations.ts:116-143` (4 экспорта) | 0 вызовов |
| P1 | `monitor.store.ts` `syncFromLegacy`, `setWasPlayingBeforeTest`, `setTapResultMs`, `testPulse`, `open` | 0 вызовов / deprecated |
| P1 | `MonitorEngine.adoptState:294` | 0 вызовов |
| P1 | `AutoMixController.applyForLine:64`, `MonitorRouter.isVMixOn:213`, `DeviceManager.monitorElementLive:51` | 0 вызовов |
| P1 | `style-recipes.getRecipeById:90`, `css-injector.removeTheme:103` | 0 вызовов |
| P2 | `compute-slot-groups.ts` + `compute-slot-canvas.ts` + 56 тестов | только если Phase 3.3/3.5 официально отменены |
| P2 | `theme.reactive`, `TransitionPhase`, `SlotCanvas`, reserved Slot-поля | только объявления |
| P3 | `monitor-mix.js` (1 224) | после закрытия W-2 и полного перевода на V3 |
| P3 | `block-utils.createSubBlocks:370` | runtime не использует |

**Итог:** три системных долга: тема не покрывает используемые CSS-алиасы (R2), монитор живёт на смеси legacy+V3 (R1), slot-matrix держит два мёртвых ядра с 56 тестами. Самое дешёвое к удалению — `VolumeControls.tsx`, два CSS-файла и 4 экспорта калибровок.
