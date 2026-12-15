# АТОМ-ДОСЬЕ ДОКА · MO-dock · 2026-09-10 00:5x · SB 002eade (primary) + main f19ecd6 · DRAFT

**FINGERPRINT:** `mechanism:deck.store · class:deck-surface-atom-dive`
Источники: собственные живые чтения (все file:line) + 3 скаут-пакета (keyboard-каннибализация, mode×deck, z-геометрия). Канон-снапшот SB 10.09 00:5x: **tsc=276 (Δ0, истор. TS6133) · vitest 67/803 PASS · PARITY PASS**.

## A. ЯДРО (байт-идентично main↔SB)

**deck.store.ts (36):** поля :20-23 expanded/activeTabId/pianoWasOpen/visualMode · мутаторы :24-29: toggle, setTab (молча expanded=true), setPianoWasOpen (висячий), clearTab (гасит всё), enter/exitVisualMode (оба expanded=true — выход не сворачивает) · persist `bl-deck` :31-34 partialize= expanded+activeTabId (pianoWasOpen/visualMode одноразовые).
**registry.ts (50):** registerModule :11-15 — dup-id МОЛЧА игнорируется, sort по order · getModulesForMode :25-27 · getLazyComponent :39-49 — lazy-кэш навсегда.
**modules.ts (114):** живые: mixer=Studio(order 25, reh/kar/conc) · takes=Quest(28) · show(29, +live) · monitor=Split(35, +live) · styles(38) · pitch=Notes(40) · billy=🤖(45, +live) · **mix/tools/ai закомментированы** :4-59 → id 'mix' НЕ существует · live видит show+monitor+billy.
**types.ts (20):** AppMode='rehearsal'|'karaoke'|'concert'|'live' :4 · DeckModule :7-19 (keepAlive? есть, но grep использования — 0; поле-резерв).

## B. ДОК-КОМПОНЕНТЫ [SB]

**ControlDeck.tsx (106):** RO-публикация `--bl-deck-height` :23-46 (cleanup НЕ удаляет var — BillyDock-зависимость :34-36; SyncEditorPanel/ShowEditor дубль-покрытие) · stale-tab guard :50-55 (чистит таб при смене mode, НЕ при setTab с мёртвым id) · TransportPanel безусловно :62 · DeckBar + extraActions sync/dna :67-93 (оба через interruptPracticeSession) · panel при expanded :95-103.
**ControlDeck.module.css (27):** .root fixed bottom z999995 flex-column · .panel height/min/max=var(--bl-deck-panel,240px) :15-17 — **издателей var(--bl-deck-panel) НЕТ во всём src (всегда 240)** · .panel[data-visual-mode] прозрачная.
**DeckBar.tsx (394):** TILES :27-31 takes/pitch/show/monitor · modeTiles :179 (фильтр по visibleModules) · hasStudio :180 · Studio-кнопка :204-219 · tempo :222-241 (кламп 0.8-1.2 :66-77; practice-guard :80/:88/:106; drag pointer+document :87-102) · неоны :243-275 (Inst dual music-bus↔instrumental :115-121: hasMusicStems = loadedStems.some(BUILTIN_STEMS[id]?.role==='music'); instrumental имеет role='master' (stemTypes:158-168) → 4-stem basic = instrumental-путь; 6+stem = music-bus) · **неоны: практика-гейта НЕТ** :169-176, interrupt НЕТ · ⋯-меню :305-390 (CoverArt-шапка, аудио→AudioActionsPopover, extraActions, Expand=toggle) · **:focus-visible стилей в DeckBar.css НЕТ** (плитки/Studio/⋯ не показывают фокус-индикацию).
**DeckBar.css (253):** .bl-deckbar flex row min-height 110 pad 12/24 :8-19 · **K1-ядро исцелено** (правило живое, отравленный `*/`-комментарий вычищен, K1FIX d99a55d) · меди ≤1080: плитки 64, tempo-label скрыт :241-249 · ≤820: подписи скрыты, неон 48 :250-253.
**TransportPanel.tsx (319):** rAF-контракт :45-61 (getState каждый кадр, DOM-мутация мимо setState, prevTime-dedup) · seek :64-88 (V3 transport или legacy audioEngine+eventBus publish) · volume dual :91-100 · mute dual :124-144 (V3: кэш+setBusVolume(0); no-stems: setStemMute('instrumental') Master Mute Invariant) · **пустышки: Undo (нет onClick), Prev :226/Next :242/Stop :248 (нет onClick), Record :255/Metronome :260 (local toggle, ни к чему не подключены), пилюли 105 BPM/4/4/C#m :201-221 (статик-литералы, сторы нет)** · Play :232 — единственная полная кнопка · LED A′ :299-316 (fill/thumb/time через refs; hit-зона tabIndex=0 **БЕЗ onKeyDown** — стрелки при фокусе уходят в глобальный хук ±2s).
**TransportPanel.css (418):** 20 токенов --bl-transport-* :12-51 · панель 76px :34/:56 · gap clamp(24,4.5vw,80) :61 · play-ring Ø57 градиент border-box :170-188 · LED hit 18px z0 ниже кнопок :392-398 · меди ≤1280 (лейблы скрыты) :402-406 / ≤1080 :408-412 · prefers-reduced-motion :415-418 · :focus-visible ЕСТЬ у пилюль/кнопок :92/:167/:188/:231/:296.

## C. ДВ-ИНВАРИАНТ (высота дока) — 4 несовместимых модели

- **Издатели (3 файла, RO→documentElement):** ControlDeck :28+:44 · SyncEditorPanel :95 (панель 240) · ShowEditor :25 (full-viewport).
- **Потребители (5):** SyncLyrics:85 **fallback 240** · CatalogPanel:62 **76** · RehearsalLyrics.module.css:6 **76** · InstrumentOverlay.module.css:5 **76** · useBillyZoneCache:25 **|| 80**.
- **Реальная арифметика (по коду):** collapsed >1080: 76+112=**188** (плитка 88+пад 24>min 110) · ≤1080: 76+110=**186** · expanded: +240=**428/426**.
- **Ни один фоллбек не равен реальной ДВ.** Происхождение (blame): 3 фоллбека из одного коммита миграции b04d9c6 (03-08) с разными моделями (sync-240 vs панель-76), 80 — freeze-коммит 749147f (05-27). «ДВ-константы» не существует — подтверждён Δ-предикат прогона А.

## D. Z-СТЕК (полный, от скаута-3)

9999999 LoadingSplash · 9999998 WelcomePage · 999999 ShowEditor.root/PresenterDock.lightbox/AiSettings/PlaybackPerf/QuickActions/toast · 999998 **InstrumentOverlay (bottom=var(--bl-deck-height,76))**/LineFx/NowPlaying/StepStrip · 999997 TrackInfoBoard/PresenterDock.dock(bottom 60) · 999996 **Header (fixed top, h64, шапка над доком)**/BillyDock/FeatureOverlay · **999995 ControlDeck.root (ДОК) + BottomBar + UserRoom + TrackInfo.debug** · **999994 CatalogPanel (единственный НА 1 НИЖЕ дока)** · 10000-9999 модалки · 1000 ⋯-меню дока · 150 LiveControls (**bottom 100 — погребён**) · 100 LiveSubtitle (**bottom 40 — погребён**) · 90 SyncEditorPanel · 50 SyncLyrics + **KaraokeLyricsBoard (bottom 80 — борт ПОД доком на 108px)** · 10 WagonTrain · 5 RehearsalLyrics (bottom=var ДВ) · 1 CameraPreview(фон live).
Live-виджеты: 40/100 < ДВ 186-188 И z 100/150 < 999995 → «погребены» дважды (геометрия+слои) — S16-🔴 прогона А подтверждён арифметикой.

## E. КЛАВИАТУРА×ДОК (скаут-1)

- **Глобал (window keydown):** useKeyboardShortcuts SB :13-17 гард INPUT/TEXTAREA/SELECT(+SB contentEditable) — **BUTTON НЕ гардится** · J/L seek±10s (обёрнут interrupt) :20-40 · **K play/pause БЕЗ interrupt** :43-54 (единственный K, «дубль» семантический) · Arrows: Focus-гард :58, show-гард :60-68, Shift=track-jump :70-76, Cmd/Ctrl no-op :77-78, plain seek±2s :79-102 · **Space :107-128: preventDefault :113 БЕЗ button-guard → нативная Space-активация фокус-кнопок дока УБИТА** (все кнопки DeckBar/TransportPanel — button type=button; подавление на keydown глушит keyup-клик). Каннибализация жила в main :67-73, SB не менял её.
- **В доке:** tempo keydown :105-112 (гейт практики ЕСТЬ, preventDefault+stopPropagation) · неоны keydown :169-176 (гейта НЕТ) · Escape ⋯-меню :183-197 (document, только при menuMode) · seek hit-зона :307-314 (tabIndex=0, onKeyDown НЕТ).
- **Конкуренты:** useBillyKeyboard :138 capture (Focus Mode: Space/Escape/стрелки, stopImmediatePropagation) · BillyDock onKeyDown :274 (Enter/Space→handleClick БЕЗ stopPropagation → дубль с глобалом вне Focus) · ещё 18 глобальных слушателей (Escape-закрыватели, PresenterDock Space, SyncEditor «1»/«2» маркеры capture и др.).
- main↔SB diff хука: SB добавил contentEditable-гард + J/L/K; Space/Arrows не тронуты.

## F. MODE×DECK (скаут-2)

- mode.store (13 строк): НЕ persist → reconnect=rehearsal; настоящий persist = window.app.currentMode + body.mode-* (легаси-каналы).
- mode-switch.service: emitModeChanged :35-39 (CustomEvent→facade репаблиш EventBusChannel.UI) ← activate* :165/:174/:183/:207 ← switchMode :225-243 (guard same-mode). Вызыватели: ModeButtons :20, catalog.store :246 (loadPlaylist), **CatalogLayout :114/:242/:243 (play/Prev/Next — рядом с мёртвым 'mix')**, deep-link :69, ai-tools :963-965, practice restore :144-146.
- Подписчики mode-changed: **mode-events :81 — единственный, кто ведёт React** (→useModeStore→ре-рендер→stale-guard ControlDeck :50-55 чистит невалидный persist-таб, док СВОРАЧИВАЕТСЯ clearTab) · lyrics-events :150 (50ms синк лирик) · loop-events :95 (resync) · mode-switch-events :17 — **DEAD CODE (registerInit нет в main.tsx)** · ai-tools :872/:879 (лог) · billy.constants :125 ZONE_CACHE_REFRESH_EVENTS — **константа нигде не используется** (реальный пересчёт зон = deck.subscribe в useBillyZoneCache :59-64).
- **Двойной мир легаси:** mode-switch.service :30-33 setTransportOpen пишет класс is-open на #transport-controls из **index.html:255 (legacy DOM)**; React-TransportPanel такого id не имеет. #bpm-controls :216 — display меняется concert/karaoke/live→none (service :164/:173/:205). React-мир этого не видит.
- **Пустышки-атомы mode:** live: hasStudio=false, живы 2 плитки из 4 (Show/Split), ⋯-меню = billy+Аудио+Sync/DNA+Expand; kar/conc — полный бар.
- practice restore: captureSnapshot :82-96 (mode/playbackRate/stemVolumes/hadLoop/vocalMix/stems) → restoreSnapshot :101-156, шаг-5 :143-150 beLiveSwitchMode(snapshot.mode) → полный mode-lifecycle; триггеры: endPractice :265, restoreAndCancel :306-318 (AiExpertPanel :627 при падении); cancelPractice :294-304 restore НЕ делает.
- **Два центра лирики ПОДТВЕРЖДЕНЫ арифметикой условий:** App :224 (rehearsal: !syncOpen && !showActive && !featureActive) vs :232 (syncOpen && !showActive && !featureActive) vs :233 (kar/conc && !showActive && !featureActive) — **syncOpen проверяется ТОЛЬКО в rehearsal-ветке** → syncOpen+karaoke = SyncLyrics И KaraokeLyricsBoard одновременно; KaraokeLyricsBoard рендерит контейнер даже с пустыми lines; док при этом размонтирован (SyncEditorPanel заместил), --bl-deck-height публикует SyncEditorPanel.

## G. INTERRUPT-ОРБИТА

exercise.interruption.ts (187): isPracticeSessionActive :55-58 (activeExercise && phase!=='idle' && !=='exercise-complete') · interruptPracticeSession :72-124: no-op-путь :76-82 (просто действие) · активная: все зарегистрированные хендлеры :85-91 → восстановление volumes :94-110 (window.audioEngine.setVolumes legacy + audio.store mirror) → cancelExercise :114 (тейки сохраняются) → действие :117-123. 25 вызовов/8 файлов (DeckBar 5, TakesControlStrip 5, WagonTrain 4, shortcuts 3, ControlDeck 2, TransportPanel 2, TakesPanel 2, ExerciseStrip 2).

## H. СВОДНЫЙ СПИСОК АНОМАЛИЙ-КЛАССА К1-стиля (мои кандидаты на импульсы; БЕЗ правок — рецепты через цепь)

1. **TransportPanel-пустышки** (Undo/Prev/Next/Stop/Record/Metronome/статик-пилюли) — референс-музей без механики.
2. **Space-каннибализация** кнопок дока (a11y-провал, main↔SB одинаково).
3. **Неоны без practice-гейта** + без interrupt (K-A-осколок прогона А).
4. **Фоллбеки ДВ 240/76/76/76/80 vs реальная 188/186** — 5 разных «правд» при пустой var.
5. **Karaoke-борт под доком** (bottom 80 vs ДВ 188; z50 vs 999995).
6. **Live-виджеты погребены** (дважды: bottom+z).
7. **Каталог-'mix' мёртвый таб** (CatalogLayout :116/:242/:243 + catalog.store :247 deck-set-tab) → пустая панель 240px; stale-guard не ловит (сработает лишь при смене mode).
8. **Интерлок каталога не восстанавливает таб** (CatalogPanel :33-46 — только expanded).
9. **pianoWasOpen труп** (SB: 0 вызовов; main: помечен удалённым).
10. **deck-types keepAlive — резерв-поле, 0 использований.**
11. **Два центра лирики sync×karaoke** (App :232-233).
12. **Seek hit-зона focusable без onKeyDown** (стрелки — в глобал).
13. **DeckBar без :focus-visible** (TransportPanel имеет).
14. **mode-switch-events.ts DEAD CODE** + billy ZONE_CACHE_REFRESH_EVENTS неиспользуемая + setTransportOpen в legacy DOM.
15. **L0×expanded непроходим** (Z2-блокер N3: DeckBar скрыт → панель нечем закрыть).
16. **BillyDock Space-дубль** без stopPropagation.

— MO-dock · 10.09 00:5x · ядро+поверхность+орбиты = каждый атом семьи имеет file:line 🫀
