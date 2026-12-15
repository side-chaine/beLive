# 🗄 ОБЪЕКТ 3 · REHEARSAL SURFACE (UI)

**Разведчик:** explore · **Принято:** 007, 11.12 · **Корень:** `/home/nikit/projects/beLive` · ветка `pitch-solutions-2026-12-10`.
**Масштаб:** `src/components` = **24 750 строк TS/TSX + 12 421 строк CSS**.

---

## 1. Инвентарь по подсистемам

| Подсистема | Файлы (строки) | Итого | Кто рендерит |
|---|---|---:|---|
| Репетиция/лирика/петля | RehearsalLyrics 1128 · WagonTrain 537 · SubSegmentRow 113 · LoopContour 55 · LoopHandles 89 · LoopRuler 37 · useLoopContourGeometry 149 · useLoopDrag 159 · loop-geometry 259 | 2 978 | App.tsx:313-315; WagonTrain→SubSegmentRow/LoopRuler/LoopContour/LoopHandles (WagonTrain.tsx:447,462,502,525) |
| Питч-рейка | RehearsalRail 272 | 272 | Sandbox702Layer.tsx:211 ← App.tsx:343 |
| pitchviz | 6 961 (вкл. тесты ~1 282) | 6 961 | RehearsalRail→PitchCanvas/PitchFullscreen/useLivePitchFeed (RehearsalRail.tsx:7,11,12); PitchCanvas→~15 модулей; pitchViz.store→contract |
| Notes/PitchTab | PitchTab 589 · PianoKeyboard 164 | 753 | ControlDeck → deck/modules.ts:95-104 |
| Styles | StylesDeck 688 · LineFxSelectorModal 93 | 781 | deck/modules.ts:38-47 |
| Monitor/Split | MonitorMixPanel 771 · CalibrationDrum 87 · DualAutoMixRow 53 · ToggleSliderRow 27 | 938 | deck/modules.ts:83-92 |
| Mixer/Studio | MixerPanel 362 · InstrumentStrip 64 · InstrumentCard 141 | 567 | deck/modules.ts:72-81 |
| Док/хром | ControlDeck 662 · TransportBar 133 · DeckPlayPause 17 · RoundelFace 68 · BpmButtons 92 · CoverArt 54 · CurrentTrackBadge 64 · Header 119 · ModeButtons 88 · QuickActions 201 · BeLiveButton 67 | 1 729 | App.tsx:299,332; ControlDeck→TransportBar:659, DeckPlayPause:307, BpmButtons:396 |
| Каталог/загрузка/сцены | CatalogPanel 70 · UploadPanel 797 · BlockScenesModal 450 | 1 317 | App.tsx:300,304 |
| Show | ShowEditor 153 · StepWorkspace 886 · PresenterDock 655 · StepStrip 214 · PointList 130 · ShowEntry 25 · FeatureOverlay 49 · featureRegistry 81 | 2 193 | deck/modules.ts:27-36; App.tsx:330,334,335 |
| TrackInfoBoard | TrackInfoBoard 343 · AiExpertPanel 805 · StructureDiagram 157 · PracticeSessionCard 211 · ai-expert-prompts 491 · ai-tools 1035 | 3 042 | App.tsx:349 |
| Billy | BillyDock 406 | 406 | App.tsx:336 |
| Profile | UserRoom 283 · room/* 566 | 993 | App.tsx:350 |
| Welcome/Start | LoadingSplash 343 · SplashSimple 65 · TelegramLoginButton 40 · WelcomePage 50 · StartCarousel 605 | 1 103 | App.tsx:291,296,297,309 |
| Ton/usermenu | TonOverlay 69 · QuickToggles 228 | 297 | App.tsx:338 |
| Режимы лирики | KaraokeLyricsBoard 142 · LiveSubtitle 24 · LiveControls 40 · CameraPreview 48 | 254 | App.tsx:323-326 |
| Прочее | PlaybackPerfOverlay 158 | 158 | App.tsx:345 |
| **Сироты** | AIChatPanel 104 · ControlPanel 74 · VolumeControls 186 · BpmControl 43 | **407** | см. §3 |

**CSS:** 12 421 строка; топ: WagonTrain.module.css 1 369 · MonitorMixPanel.module.css 1 271 · TrackInfoBoard.module.css 1 093 · BillyDock.module.css 986 · StepWorkspace.module.css 885.

---

## 2. Точки входа

| Точка | Монтирует |
|---|---|
| App.tsx:299-350 | Header · CatalogPanel · BlockScenesModal · WagonTrain · RehearsalLyrics · StartCarousel · SyncLyrics · KaraokeLyricsBoard · CameraPreview · LiveSubtitle · LiveControls · ControlDeck/ShowEditor/SyncEditorPanel · FeatureOverlay · PresenterDock · BillyDock · AiCoachPanel · TonOverlay · PitchVizBridge · Sandbox702Layer · TriggerDebugOverlay · PlaybackPerfOverlay · TrackInfoBoard · UserRoom |
| App.tsx:291,296,297 | LoadingSplash / SplashSimple / WelcomePage |
| deck/modules.ts:27-112 | Show(29) · Styles(38) · Quest=TakesPanel(28) · Studio=MixerPanel(25) · Split=MonitorMixPanel(35) · Notes=PitchTab(40) · 🤖=BillyChatModule(45) |
| Sandbox702Layer.tsx:77,164 | `enabled = testMode \|\| active` → RehearsalRail; `?s702=1` только окантовка/зонд (:182,98) — **вопреки** App.tsx:339-340 и шапке самого файла :31 |
| PitchVizBridge (App.tsx:342) | Бридж кадров в pitchViz.store; **гейта `?s702` в файле нет** — вопреки App.tsx:341 |

---

## 3. Мёртвое / сиротское

| Место | Строк | Статус | Доказательство |
|---|---:|---|---|
| `AIChatPanel.tsx` | 104 | сирота | 0 импортёров; deck/modules.ts:50-59 закомментирован; `team-m/zones/show/STAGE-0-FACTS.md:62` «ТРУП» |
| `ControlPanel.tsx` | 74 | сирота | 0 импортёров; deck/modules.ts:16-25 закомментирован |
| `VolumeControls.tsx` | 186 | сирота | 0 импортёров; deck/modules.ts:4-13 закомментирован |
| `BpmControl.tsx` | 43 | транзитная сирота | единственный импорт — VolumeControls.tsx:6 |
| `ThemeSelector.module.css` / `BottomBar.module.css` / `InstrumentOverlay.module.css` | 68/119/61 | CSS без TSX | нет компонентов во всём src; `dock-standard.md:414` «Delete dead code (DEFERRED)» |
| `ControlDeck.tsx:144-145,154,159-160` | — | мёртвая ветка `t.id === 'rec'` | модуль 'rec' не зарегистрирован |
| `RehearsalLyrics.tsx:972-1026` | 55 | мёртвый flex-путь | `USE_SLOT_GRID = true` (:171) |
| `RehearsalLyrics.tsx:1073-1088` + `:213-233` | 16+21 | мёртвый Block Cue | условие `!USE_SLOT_CANVAS`, а `USE_SLOT_CANVAS = true` (:174) |
| `BlockScenesModal.tsx:423-441` | 19 | недостижимая вкладка Custom | `setTab('scenes')` — единственный вызов :114 |
| `WagonTrain.tsx:29,423-443` | 21 | отладочный бейдж | `DEBUG_LOOP = false` |
| `StylesDeck.tsx:69-110` | 42 | мёртвая конфигурация MODE_UI | читаются только `meta.presets` и `meta.label` |
| `StylesDeck.tsx:572-581` | 10 | кнопки-пустышки (karaoke/concert/live) | onClick только `setSelectedPreset`, применения стилей нет |
| `MonitorMixPanel.tsx:116-155` | 40 | Tap-assist без UI | TAP-кнопки нет; tap-state никто не читает (monitor.store.ts:76-79) |
| `PianoKeyboard.tsx:101-104` | 4 | deprecated props | `@deprecated … use vocalNotes/micNotes` |

Компонентов «только из тестов» нет: тесты тянут лишь `PitchTab.tsx?raw` и `pitchviz/contract`.

---

## 4. Дубли

| Что | Где |
|---|---|
| `MODE_COLORS` — 6 копий | Header:16 · TransportBar:9 · CatalogPanel:7 · ControlPanel:9 · AIChatPanel:5 · VolumeControls:8 |
| Фейдер-слайдер + drag — 3 копии inline-JSX | ControlDeck:203-302 · :309-390 · :508-569 |
| Dual-mode маршрутизация внутри одного фейдера | ControlDeck:222-233 ↔ :243-254 |
| Возобновление playback после калибровки — 2 копии | MonitorMixPanel:556-572 ↔ :618-634 |
| Throttled-подписка 46 мс — 3 реализации | PitchTab:109-161 · :179-185 · :202-213 |
| Стилизация неактивных строк — 3 места | RehearsalLyrics:782-801 · :876-887 · :977-1002 |
| Две параллельные системы ПС | RehearsalLyrics:171-174 |
| Две системы пресетов | StylesDeck:69-110 ↔ :275-286,561-582 |
| Два BPM-контрола с разными клампами | BpmButtons:23-25 + ControlDeck:401 (0.25–4) ↔ BpmControl:9 (0.5–2) |
| Общий CSS-модуль на многие компоненты | WagonTrain.module.css ← 5 TSX; MonitorMixPanel.module.css ← 4; TrackInfoBoard.module.css ← 4 |
| Две палитры типов блоков | BlockScenesModal:128-139 ↔ blocks/types.ts:48-58 (prechorus #FFEB3B vs #FFC107; нет hook/interlude/solo/postchorus) |
| Две клавиатуры питча | PianoKeyboard ↔ PianoKeyboardS702 |
| Mute/Solo/Volume-хендлеры | MixerPanel:39-55 ↔ InstrumentStrip:21-42 (arbiter vs `audioEngine`) |

---

## 5. Магические числа (выборка)

| Место | Литерал |
|---|---|
| RehearsalLyrics:393 | `6` вместо `MAX_SUB_BLOCK_LINES` (=6, slot-matrix.utils.ts:17) |
| RehearsalLyrics:434-435 | gap 16 / interBlockGap 24 |
| RehearsalLyrics:415-417 | fallback ширины 0.8 / 900 / −80 |
| RehearsalLyrics:537-541,552-553,572 | padding 24 · line-height 52 · font 41.6 · fallback 52 |
| WagonTrain:371-373 | FEATHER 16 · порог 0.5 / 99.5 % |
| RehearsalRail:117/95/105 | троттл 120 мс · header 54 · deck 76 |
| ControlDeck:206-207,394,512-513,484,401 | 180×22 · резерв 424 · 80×22 · setTimeout 150 · clamp 0.25–4 |
| MixerPanel:58,344-345 | шкала метра −60…0 dB · 0.3 s / 0.05 s |
| MonitorMixPanel:195,454,232,487-505,660,70,143-146 | pulse 667 мс · nudge-clamp 1000 · step-clamp 500 · stale 7 дней · cv 0.15/0.30 |
| PitchTab:111,181,204,127,134,350-354,263-265 | 46 мс · 80 мс · EMA .15–.25 · hold 500 · poll 20×500 · metrics 250 |
| UploadPanel:527 | waitForCache 5000 мс при комментарии «максимум 17 сек» |
| Sandbox702Layer:105 ↔ useS702Columns:10-12 ↔ Sandbox702Layer:170-171 | `coachWidth = win.w/2` (≈960 px) против clamp 240–440 |
| PitchVizBridge:29-32 | PUBLISH_MS 60 · BUFFER_MS 600 000 · CONTEXT_WAIT_MS 20 000 |

---

## 6. Имена моделей/агентов в комментариях

| Имя | Файлы:строки |
|---|---|
| Sonnet | MonitorMixPanel:560 · :622 («HOTFIX FM-9 + Sonnet fix») |
| Гвен | TonOverlay:1 · pitchviz/contract:1 · value-witness:1 · uncertainty-lod:1 · oct-event-ledger:1 · reference-line-feed:11 · a8-raw-source:149 · PitchCanvas:1164 · r43-patterns.test:1,69 |
| GPT | StartCarousel:38,265,405 |
| Claude / Gemini | LineFxSelectorModal:25 · StylesDeck:329,340 |
| 902 / 702 | PitchCanvas по 35 · PitchTab по 29 · useLivePitchFeed 12 · reference-line-feed 9 · contract 7 · a8-raw-source 7 · RehearsalRail 5 · r43-diagnostics 4 |
| ОПУС / Opus | **0** в `src/components` |

---

## 7. Сверка доков с кодом

| Док | Обещает | Код |
|---|---|---|
| `dock-standard.md:72,122,129,134-139,368,384` | PianoOverlay — компонент дока | удалён: App.tsx:24 «now PitchTab in dock»; файла нет |
| `dock-standard.md:101-106` | Вкладки Studio/Quest/Split/Styles/Notes | нет Show и 🤖 Billy, реально зарегистрированных deck/modules.ts:27-36,106-112 |
| `dock-standard.md:414` | InstrumentOverlay — «Delete dead code (DEFERRED)» | остался только CSS (61 строка), TSX нет |
| `styles-system.md:41` · `reactive-lyrics-foundation.md:141` | `ThemeSelector.tsx` | только CSS-модуль, TSX нет |
| `show-architecture.md:298` | BottomBar (48px) | только CSS-модуль |
| `block-scenes-editor.md:228` | «Custom tab UI not yet implemented» | UI реализован (BlockScenesModal:423-441), но недостижим (:114) |
| `block-scenes-editor.md:412` | BlockScenesModal «~500» строк | 450 |
| `monitor-mix-v2.md:329` | Line Up 0–500 мс | шаг 0–500, nudge/дисплей до 1000 (MonitorMixPanel:232,660) |
| `architecture-map-2.1.md:1845` | UserRoom = 192 строки | 283 |
| `docs/architecture` целиком | — | **молчит о pitchviz/RehearsalRail/useLivePitchFeed**: grep по докам = 0 файлов при 7 233 строках кода |
| `team-m/zones/show/STAGE-0-FACTS.md:62` | AIChatPanel «ТРУП» | совпадает: 0 импортёров |
| gwen3 `02-CONTRACT` | «пороги не хардкодятся» | DRAW_DEFAULT contract.ts:75 · confFloor 0.12 :113 |

---

## 8. Топ-риски

| # | Риск | Где |
|---|---|---|
| 1 | Ширина пич-колонки: полстраницы против clamp 240–440 → рывок при драге | Sandbox702Layer:105,170-171 · useS702Columns:10-12,49 |
| 2 | RehearsalLyrics 1128 строк, две параллельные рендер-системы; мёртвые ветки маскируют регрессии | RehearsalLyrics:171,174,972-1088 |
| 3 | MonitorMixPanel 771 + 1271 CSS; рассинхрон клампов 500/1000; мёртвый tap-state | MonitorMixPanel:232,487-505,556-634,660 |
| 4 | StylesDeck: кнопки пресетов ничего не применяют; MODE_UI содержит значения вне домена типов | StylesDeck:69-110,572-581 |
| 5 | UploadPanel 797 строк inline-стилей; 5000 мс против комментария 17 с | UploadPanel:484-486,525-527 |
| 6 | ControlDeck: три копии фейдера; мёртвая ветка 'rec' | ControlDeck:144-166,203-569 |
| 7 | BPM-клампы расходятся 0.25–4 vs 0.5–2 | BpmButtons:23-25 · BpmControl:9 |
| 8 | Док-дрейф: PianoOverlay/ThemeSelector/BottomBar/InstrumentOverlay описаны как живые | §7 |
| 9 | Локальные инстансы pitch-engine до ARC-2e: cleanup может убить singleton | audio/pitch/pitch-engine.ts:23-25 |

**Кандидаты на удаление:** AIChatPanel.tsx · ControlPanel.tsx · VolumeControls.tsx + BpmControl.tsx · ThemeSelector.module.css · BottomBar.module.css · InstrumentOverlay.module.css · RehearsalLyrics:972-1026,1073-1088 (+213-233) · BlockScenesModal:423-441 либо UI вкладки · WagonTrain:423-443 · MonitorMixPanel tap-state (116-155) либо TAP-кнопка · StylesDeck:69-110.

---

## 9. Атомы 007 после полного прочтения `RehearsalLyrics.tsx` (1 128)

| # | Факт | file:line | Класс |
|---|---|---|---|
| RL-1 | `USE_SLOT_GRID = true` и `USE_SLOT_CANVAS = true` — жёсткие флаги: flex-ветка (972-1026) и Block Cue (1073-1088) недостижимы по построению | :171, :174 | 🔴 мёртвый код внутри живого компонента |
| RL-2 | `useTakesStore.getState().pinnedBlockId` читается ВНУТРИ `useMemo` без подписки на стор: смена пина не пересчитает `displayBlock`, пока не изменятся `activeLineIndex/blocks` | :140-159 | 🔴 реактивность-баг |
| RL-3 | Два одинаковых блока вычисления `nextLineOpacity` (grid и flex) | :876-880 ↔ :978-982 | 🟡 дубль |
| RL-4 | `getInactiveLineStyle` вызывается в трёх местах (grid, flex, fallback) | :882-884, :1001, :1111 | 🟡 |
| RL-5 | `(window as any).audioEngine` + `__belive.currentTime` + `__v3Active` как часы с fallback | :472-495 | 🟠 |
| RL-6 | Хардкоды: padding 24, line-height 52, font 41.6, gap 16/24, fallback ширины 0.8/900/−80, max subblock 6 | :403-436, :537-556, :572 | 🟡 |
| RL-7 | Несогласованный отступ кода (блок 171-184, ветка 972-1026) — след правок без форматтера | :171-184, :972-1026 | 🟡 |
| RL-8 | `cueTop` вычисляется двумя ResizeObserver-эффектами, но нужен только мёртвой ветке Block Cue | :213-233 | 🟡 |
| RL-9 | Два независимых rAF-цикла (PS travel и loop-scroll) без общего владельца | :476-589, :713-736 | 🟡 |
| RL-10 | Travel читает `getTransport()?.currentTime`, но fallback-цепочка включает дрейфующий `__belive.currentTime` | :489-495 | 🟠 |
