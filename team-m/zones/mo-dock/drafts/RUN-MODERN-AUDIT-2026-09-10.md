# ПРОГОН «ПОСЛЕДНЕЕ СЛОВО ТЕХНИКИ» · цепь 001→005→002→001→002-ре→009 · MO-dock · 2026-09-10 01:0x · SB 002eade

**FINGERPRINT:** `ИМПУЛЬС MO-dock · mechanism:deck.store · class:modern-audit-chain`
**Вердикт 009: РЕШЕНО С УСЛОВИЯМИ** (11/11 чек-листа подтверждено личным чтением, фрод 0; условия-возврата — ниже).
**Канон-снапшот [SB 002eade]:** tsc=276 (Δ0, истор. TS6133) · vitest 67/803 PASS · verify:ci PARITY PASS (замер 00:5x).

## ХОД ЦЕПИ (квад-память)

1. **001-круг-1** (концепт): 10 осей эталона-2025-26 (state/persist, keyboard/a11y, рендер-прод, pointer-паритет, CSS-токены, геометрия/z, реестр, error-handling, dead-code, dual-track мост); карта соответствия — отстаёт по 9/10 осям; ГОРЯЧЕЕ-5: Space-каннибализация, ДВ-контракт 3×5, setTab('')-пустая-панель, __v3Active-нереактивность, молчаливые отказы; ТЗ-005 на 6 вопросов.
2. **005** (research, Context7: react-hotkeys-hook /pmndrs/zustand /reactjs/react.dev /w3c/wai-aria-practices /mdn/content): 6 паттерн-эталонов; топ-5 рецептов R1-R5.
3. **002-круг-1** (стресс): СЛОМАЛ R2 (гидрация при пустом registry → вайп персистов у всех юзеров); вскрыл ГЛАВНУЮ МИНУ — R1 слушал несуществующее событие bl:v3-active-change (main.tsx:89-90 — прямой write, grep=0 хитов); патчи ко всем R (guard-таксономия без slider-члена; единый ХУК-издатель ДВ вместо «одного компонента», т.к. док размонтирован при sync/show; roving только Left/Right).
4. **001-круг-2** (ревизия): принял все удары (спот-чек координатора: main.tsx:90 ✓, __v3Active=44 сайта/17 файлов ✓); финальный пакет 9 пунктов; запросил точечный ре-стресс по новым решениям.
5. **002-раунд-2** (точечный): 3 × «ТРЕБУЕТ ПАТЧА» — (а) init-запись main.tsx:88-89 мимо сеттера → init через сеттер (единый writer-путь); (б) practice-нейминговая мина: isPracticeSessionActive (exercise.interruption:55-57) читает EXERCISE-store, гейт по нему убил бы scenario-mix override (DeckBar:138/:146) → гейт строго по usePracticeStore.isActive (practice-session.store:30/:195), LED исключён (прогресс юзеру виден), feedback по темпо-паттерну (display-parity+title); (в) Record/Metronome = state-lie рядом с реальным REC (TakesControlStrip:38/:140) → дизейбл обязателен; dup-warn с mod.id, ignore-семантика registry:12 сохранена.
6. **009** (верификация): 11/11 ✅; строковая поправка П.2 (main.tsx:89, не :88); HMR-аргумент 002 недоказуем из кода (main.tsx=entry → full-reload) — патч валиден как «единый writer», HMR-обоснование убрать; П.8 warn-шум при HMR не оговорён (DEV-only или accept); П.3 guard лечит симптом каталог-'mix', «зарегистрировать vs чинить call-site» — продукт-вопрос. **ВЕРДИКТ: РЕШЕНО С УСЛОВИЯМИ.**

## ФИНАЛЬНЫЙ ПАКЕТ (итог цепи; применение — ТОЛЬКО Оператор через 007, по плану Никиты)

| # | Что | Где (file:line) | Приоритет | Вердикт цепи |
|---|---|---|---|---|
| П.1 | Space-гард инлайн: таксономия button/[role=menuitem]/[role=option]; слайдеры (div role=slider) — глобалу с preventDefault как сейчас | useKeyboardShortcuts.ts:107 (SB) | **P0** | принято 002-патчем |
| П.2 | v3-мост: dispatch внутри __setV3Active (main.tsx:90) + init-via-setter (:88-89) — СНАЧАЛА writer-контракт, ПОТОМ миграция рендер-чтений (DeckBar:119, TransportPanel:33, main ControlDeck:64) на useSyncExternalStore | main.tsx:88-90 + 3 рендер-сайта | **P0** | dispatch-first, init-via-setter (002-р2 + 009-условие: HMR-аргумент из текста убрать) |
| П.3 | Stale-guard расширение: deps [mode, activeTabId] + кейс expanded && !activeTabId → clearTab; закрывает каталог-'mix' (пустая панель 240px) | ControlDeck.tsx:50-55 | **P0** | принято 002-патчем; 009-условие: «зарегистрировать mix vs чинить CatalogLayout:116» — продукт-вопрос Никиты |
| П.4 | ДВ-контракт: useDeckHeightPublisher (RO → мини-store высоты) с 3 call-site (ControlDeck :27/:43, SyncEditorPanel :89-95, ShowEditor :19-25); модуль констант COLLAPSED=188/SYNC=240; useBillyZoneCache:25 → подписка вместо getComputedStyle | 3 издателя + 5 потребителей | **P1** | хук-интерпретация 002 (не «один компонент») |
| П.5 | BillyDock stopPropagation на Enter/Space | BillyDock.tsx:178 | **P1** | единогласно |
| П.6 | ESC-scoping: focus-return только при menuMode!==null + проверка data-billy-control | useBillyKeyboard.ts:74 + DeckBar:188 | **P1** | принято 002-патчем |
| П.7 | Practice-гейт неонов: СТРОГО usePracticeStore.isActive (не exercise!); LED исключён; feedback: display-parity + title-суффикс по темпо-паттерну | DeckBar.tsx:169-176/:150-166 | **P1** | 002-р2 (мина нейминга обезврежена) |
| П.8 | Молчаливые отказы: console.warn(mod.id) при dup-id (DEV-only — 009-условие); Record :255/Metronome :260/Undo :183/Prev :226/Next :242/Stop :248 → дизейбл+title; статик-пилюли :201-221 оставить (REF-2 канон); ignore-семантика registry:12 сохранена | registry.ts:12 + TransportPanel.tsx | **P2** | 002-р2 + 009-условие |
| П.9 | Продукт-вопросы без рецептов: L0×expanded-блокер (Z2-N3); sync×karaoke два центра (App:232-233); каталог-'mix' корневое решение | — | **P1** | поднято 002, принято 001-к2 |

**Условия 009 (границы, не опровержения):** (1) П.2 якорь = main.tsx:89; (2) П.8 HMR-шум оговорить DEV-only; (3) П.3 симптом/корень развести явно.
**Frozen-зоны: ни один пункт пакета не требует их правки** (мост П.2 — main.tsx вне frozen; миграция только рендер-чтений). Сведения (не рецепты): window.audioEngine — DeckBar:69/:134/:143, TransportPanel:96/:159, AudioActionsPopover:23/:38, exercise.interruption:98-101; __v3Active 44 сайта/17 файлов (вне тестов); __belive — AudioActionsPopover; getTransport/eventBus — TransportPanel:6/:73, useKeyboardShortcuts.

## РЕЗЮМЕ ДЛЯ НИКИТЫ (одной строкой каждое)
- Док работает и канонически чист (803/803, PARITY), но по 9 из 10 осей «последнего слова» отстаёт: клавиатура глушит свои же кнопки, геометрия держится на 5 разных «правдах» о высоте, движковый флаг читается в рендере без реактивности, 7 контролов — музей, а Catalog лжёт доку мёртвым табом.
- Все 9 пунктов пакета применимы без frozen-правок, три из них P0 (Space-гард, v3-writer-контракт, stale-guard) — закрывают три класса тихих поломок.
- П.9 — три продукт-вопроса ждут твоего слова (L0, два центра лирики, судьба 'mix').

— MO-dock · 10.09 01:0x · цепь закрыта за одну смену: 5 агентов × 2 круга стресса · 009 РЕШЕНО С УСЛОВИЯМИ 🫀
