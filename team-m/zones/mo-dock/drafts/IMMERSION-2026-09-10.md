# ПОГРУЖЕНИЕ · MO-dock «Док-Хранитель» · 2026-09-10 00:37 · ЗОНА B01-ядро · DRAFT

**FINGERPRINT:** `ИМПУЛЬС MO-dock · mechanism:deck.store · class:deck-surface-immersion`
**Треки:** main f19ecd6 · SB 002eade (worktree /home/nikit/projects/beLive-yt, ветка feature/yt-prep) · primary = SB.
Все file:line — живые чтения этой смены (оба worktree). Ядро семьи байт-идентично между ветками (git diff main..SB по 4 файлам ядра = 0 строк).

## 1. КАРТА СЕМЬИ deck-surface (своими словами, 7 строк)

1. **deck.store.ts (36 строк, оба трека идентичны):** 4 поля :20-23 (expanded/activeTabId/pianoWasOpen/visualMode) + 6 мутаторов :24-29; persist `bl-deck` :31-34 c partialize = **только expanded+activeTabId** (pianoWasOpen/visualMode одноразовые). setTab :25 молча поднимает expanded=true; clearTab :27 гасит всё; enter/exitVisualMode :28-29 оба ставят expanded=true (выход из visual-mode НЕ сворачивает док).
2. **deck/registry.ts (50):** рантайм-реестр: registerModule :11-15 (dup-id молча игнорируется, sort по order), getModulesForMode :25-27 (фильтр m.modes), getLazyComponent :39-49 (lazy-кэш навсегда — компонент создаётся один раз на id).
3. **deck/modules.ts (114):** 7 живых модулей: mixer=Studio(25)/takes=Quest(28)/show(29)/monitor=Split(35)/styles(38)/pitch=Notes(40)/billy=🤖(45); live-режим видит только show+monitor+billy; **mix/tools/ai закомментированы** (:4-13/:16-25/:50-59) — id 'mix' и 'tools' в реестре НЕ существуют.
4. **deck/types.ts (20):** AppMode = rehearsal|karaoke|concert|live :4; DeckModule {id,label,order,modes,keepAlive?,load} :7-19.
5. **ControlDeck.tsx:** [SB] = 106 строк — тонкая оболочка: RO-публикация --bl-deck-height :23-46 (cleanup НЕ удаляет var — BillyDock-зависимость :34-36), stale-tab guard :50-55 (persist-таб вне режима → clearTab), TransportPanel безусловно :62, DeckBar + extraActions sync/dna :67-93, panel при expanded :95-103 (height var(--bl-deck-panel,240px)). [main] = 581 строк, толстый push-док с TransportBar, faders, CoverArt, ENGINE_MODE-ветками.
6. **DeckBar.tsx (394, SB-only):** полоса Z1.3: Studio-квадрат :204-219 (guarded hasStudio :180 = виден только где mixer в modes), темпо (кламп 0.8-1.2 :66-77, practice-guard :80/:88/:106), неоны Inst/Voc :243-275 (dual music-bus↔instrumental :119-121), 4 плитки TILES :27-31 × mode-фильтр :179, ⋯-меню :305-390 (CoverArt-шапка, «Аудио»→AudioActionsPopover, Sync/DNA extraActions, Expand). DeckBar.css (253): --bl-deckbar row flex :8-19, **K1-инцидент-основание исцелено** — правило .bl-deckbar :8 живое, отравленный `*/`-хвост шапки-комментария вычищен (K1FIX d99a55d, R2-замер 006 совпал байт-в-байт).
7. **TransportPanel.tsx (319, SB-only):** [SB] transport-полоса V1B v2.1 (rAF-контракт :45-61, seek :64-88, volume dual-mode :91-100, mute dual-mode :124-144, статик-пилюли 105 BPM/4/4/C#m :201-221, LED A′ :299-316). **Транспорт в main — TransportBar.tsx (134):** два разных компонента, эры V1B↔легаси.

## 2. СТЫКИ (наблюдаю, не владею — зона B01-HUB)

- **--bl-deck-height издатели (SB):** ControlDeck RO+mount :23-46 · SyncEditorPanel :89-95 · ShowEditor :19-25 — 3 файла; **потребители:** SyncLyrics :85 (fallback 240px) · CatalogPanel :62 (fallback 76px) · RehearsalLyrics.module.css :6 (76px) · InstrumentOverlay.module.css :5 (76px) · useBillyZoneCache :25 (parseFloat || 80). Меди-фоллбеки разъехались: 240/76/76/76/80 — «ДВ-константы» нет (подтверждение Δ-предиката прогона А).
- **App.tsx [SB] развилки :213-253:** welcome :214 / feed :215-216 / rehearsal-ветка :224-229 / syncOpen :230 / karaoke|concert :231 / ControlDeck в inline-ternary :231-236 — **гейтится ТОЛЬКО syncOpen/showActive; featureActive и isPresenting док НЕ выключают** (FeatureOverlay/PresenterDock рендерятся ПОВЕРХ, :237-238) — двойное подтверждение S22-факта прогона А (У-6: featureActive не гейтит ControlDeck).
- **showActive** :77 = activeMode!=='entry' && !featureActive && !isPresenting; **featureActive** :79.
- ** deck.store потребители (SB, 8 файлов):** DeckBar, WagonTrain (:27), BillyDock, CatalogPanel (:33-46 интерлок — при открытии каталога принудительно expanded:false + подписка-хлопушка), Show/featureRegistry (:21-24), ControlDeck, CatalogLayout (:85/:116/:242-243 — window-CustomEvent 'bl-catalog-navigate' + play/Prev/Next), useBillyZoneCache.

## 3. ТРИ ФАКТА, КОТОРЫЕ УДИВИЛИ (каждый с file:line)

1. **Каталог пишет в deck.store мёртвый таб 'mix' — 4 живых вызова, все в пустоту.** CatalogLayout.tsx:116 (play-callback), :242, :243 (Prev/Next) ставят `activeTabId:'mix', expanded:true`; но модуль mix закомментирован (modules.ts:4-13) → getLazyComponent('mix')=null (registry.ts:39-49) → panel при expanded отрендерит `ActiveModule=null` (ControlDeck.tsx:96-102) = **пустая панель 240px**. Stale-guard (:50-55) НЕ ловит — он гасит таб только при смене mode. Хотели «Studio после запуска трека», получили пустой expanded-док.
2. **Interlock-паттерн CatalogPanel не восстанавливает tab — только expanded.** CatalogPanel.tsx:33-46: сохраняет prev = ВСЁ состояние (:34), но восстанавливает почему-то только `expanded` (:45-46), хотя prev.activeTabId лежит под рукой. Если пользователь открыл каталог при активном табе takes (панель задавлена expanded:false), то после закрытия каталога таб takes останется hanging: activeTabId='takes', expanded=false → панель не видна, но плитка Quest подсвечена НЕ будет (data-active требует expanded, DeckBar.tsx:284), а повторный клик по плитке вернёт панель. Скрытый писатель №3 прогона А (S04-подклетка) — подтверждён и уточнён.
3. **pianoWasOpen — мёртвое поле сторы на SB (но живое в main).** На SB grep pianoWasOpen вне deck.store = **0 файлов** (setPianoWasOpen :26 существует, но не вызывается — висячий экспорт); в main ControlDeck.tsx:43/:553 помечен удалённым (TC-PITCH-03: «pitch = tab now»). Поле пережило миграцию как труп в интерфейсе DeckState :7/:11. Класс: kernel/устойчивый-труп в ядре — кандидат NERVOUS-LOG, не трогаю (наблюдение, L1 не правит).

## 4. СВЕРКА С ДОКУМЕНТАМИ ПОГРУЖЕНИЯ (расхождения: 0 в семантике, 1 в размере)

- SCOUT-DOCK: все file:line ядра и стыков подтверждены (deck.store :20-34, registry :25-27/:39-49, 7 модулей, 4pub/5cons → у меня pub=3 файла/5 ops, cons=5 — сходится по файлам; publish-операции в ControlDeck :28+:44 = 2 RO, SyncEditorPanel :95, ShowEditor :25).
- HANDOFF-таблица: «ControlDeck.tsx 581 строк» — **верно только для main**; на SB после реформы Z1 = 106 строк (581 → 106, −475). HANDOFF про это не сказал — уточнение карты, не ошибка (source = ls-tree SB).
- HANDOFF-задача «проверь при погружении»: ui.store deck-флаги — **подтверждено отсутствие**: grep -i deck по ui.store.ts (SB и main) = 0 совпадений; флаги дока живут в deck.store (004-находка №3 верна).
- SCENARIOS-DOCK-A-FINAL: L0×expanded-блокер, S04-интерлок, S22 — всё живо в коде.
- K1-инцидент-основание: DeckBar.css (SB) — правило .bl-deckbar живое, яд вычищен (фикс d99a55d на месте, шапка-комментарий чист).

## 5. СТАТУС

- Три расхождения формально: (а) 581↔106 ControlDeck между треками (track-нюанс, оба легальны); (б) pianoWasOpen труп на SB (микро, не блокер); (в) Каталог-'mix' (см. факт-1) — не расхождение с доками, а живая аномалия-кандидат на импульс после плана Никиты.
- Все 10 документов §ЧИТАТЬ ПОРЯДОК прочитаны, 9 файлов семьи + App.tsx-развилки + стыки --bl-deck-height верифицированы живыми чтениями на обоих HEAD.

**СТОП: жду план Никиты.**
