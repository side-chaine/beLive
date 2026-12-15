# ИМПУЛЬС-ОТЧЁТ ПОГРУЖЕНИЕ · MO-mode-switch «Режим-Хранитель» · 2026-09-10 09:0x · DRAFT

**FINGERPRINT:** `ИМПУЛЬС MO-mode-switch · mechanism:mode.store · class:immersion-map`

Трек: main f19ecd6 (наблюдение) + SB feature/yt-prep (primary по реформе). Все факты — живые чтения (cat/sed/grep/git show/diff), каждое с file:line. НЕ ПРОВЕРЕНО в рантайме: ничего (чисто статический обход).

## §КАРТА СЕМЬИ (7 строк)

1. **Ядро-стор** `src/stores/mode.store.ts` (14 строк): AppMode='concert'|'karaoke'|'rehearsal'|'live' :3, mode:'rehearsal' default :11, setMode :12; БЕЗ persist — подтверждено (cat). Идентичен main↔SB (git diff пуст).
2. **Сервис-ядро** `src/services/mode-switch.service.ts` (238 main / 248 SB): switchMode :216-234 (main) / :224-242 (SB); четыре активатора activate{Concert:155,Karaoke:164,Rehearsal:173,Live:196} (main) → каждый: setBodyMode → setTransportOpen → setLyricsContainerStyle → bpm-controls → emitModeChanged → applyModeVolumePreset; legacy-экспорт `(window).beLiveSwitchMode = switchMode` :238/:246. **НЕ идентичен main↔SB** (детали §СЮРПРИЗЫ №4).
3. **Event-bus-мост** `src/foundation/event-bus/wrappers/mode-events.ts` (93 строки, идентичен): initModeEvents :66 — syncModeFromBody :70-79 (старт-синх из body-class → setMode + volume-policy) + подписка UI/mode-changed :81-87 (→ setMode + body-class + volume-policy через setTimeout 100мс). Зарегистрирован бутом: main.tsx:74 registerInit({'mode-events'}) (main), SB main.tsx:75 — идентично.
4. **Фасад-мост dual-transport** `src/foundation/event-bus/facade.ts` (279 строк): LEGACY_EVENT_MAP 'mode-changed'→{UI,'mode-changed'} :49; monkey-patch EventTarget.prototype :105-158 — патченный dispatchEvent :143-158 перехватывает window-CustomEvent и репаблишит в eventBus :153; **init() вызывается на module-eval: main.tsx:59 `void bridgeFacade.init()`** (SB :60, идентично). Это соединяет два транспорта.
5. **App-развилки** `src/App.tsx` :224 (rehearsal-гейт: !syncOpen && !showActive && !featureActive), :232 (SyncLyrics: только syncOpen && !showActive && !featureActive), :233 (KaraokeLyricsBoard: (karaoke||concert) && !showActive && !featureActive) — **syncOpen НЕ гейтит karaoke-центр**; подтверждено на main и SB (git show идентичен). → два центра лирики при syncOpen+karaoke.
6. **Мёртвый близнец** `src/foundation/event-bus/wrappers/mode-switch-events.ts` (26 строк): initModeSwitchEvents — подписка UI/mode-changed → body-classList. **Существует ТОЛЬКО на SB** (git ls-tree main: файла нет; feature/yt-prep: есть). SB-комментарии самопNếu: «Wrapper = dead code: вне бута (registerInit нет), кандидат retire Волной D».
7. **Потребители mode-changed** (10 файлов, живые подписки eventBus + тесты): mode-events :81 (→React-мир), loop-events :95 (loop-resync), lyrics-events :150 (50мс-синк лирики), event-bus.test.ts :53 (тест), billy.constants :125 (константа-массив ZONE_CACHE_REFRESH_EVENTS — НИГДЕ не используется), ai-tools :872 (список-наблюдение), + каналы ui.ts :5 (modeChanged-метод без живых вызовов), types.ts :53, facade :49, README. Прямых window.addEventListener('mode-changed') в src/ НЕТ (grep 09:0x) — весь React-мир получает событие через eventBus-репаблиш фасада.

## §СВЕРКА С ФАКТОМ MO-dock (ATOM-DOSSIER §F)

**Утверждение брата:** mode-switch-events.ts = DEAD CODE; единственный React-писатель mode.store = mode-events.ts:81.

**Мой вердикт: ПОДТВЕРЖДАЮ частично — карта брата точна по сути, но неполна и имеет одну фактическую ошибку.**

1. ✅ mode-switch-events.ts = DEAD CODE — подтверждено (0 импортёров на SB; самопризнание в шапке файла; registerInit нет).
2. ✅ mode-events.ts:81 → setMode — подтверждено живым чтением.
3. ❌ **«единственный React-писатель» — НЕВЕРНО.** Прод-писатели mode.store — ТРИ (grep setMode+useModeStore.getState().setMode по src, 09:0x):
   - `mode-events.ts:77` (syncModeFromBody, старт-синх из body-class при буте) — брат его не назвал;
   - `mode-events.ts:82` (подписка mode-changed → setMode) — названо братом;
   - `ai-tools.ts:969` (store-fallback, когда beLiveSwitchMode недоступен) — живой прод-путь;
   - `practice-session.store.ts:148` (store-fallback при restoreSnapshot, когда beLiveSwitchMode недоступен) — живой прод-путь.
   Итого 4 call-site setMode в прод-коде (77/82/969/148), из них 2 в mode-events (77 старт-синх, 82 событие). Fallback-путь ai-tools/practice срабатывает, когда `window.app` отсутствует (тогда switchMode молча выходит :218) — т.е. карта брата «единственный писатель» держится только в мире, где window.app жив.
4. ⚠️ Существенное дополнение брата не опровергнуто, но расширено: «настоящий persist = window.app.currentMode + body-class» — добавляю: getCurrentMode :90-97 спит в module-scope переменной currentMode (:87-88) + window.app.currentMode + body-class = **три источника истины режима** (не два): module-scope currentMode / window.app.currentMode / document.body.className. getCurrentMode приозвращает module-scope, если уже был switchMode (currentMode≠undefined); при холодном буте читает body-class → 'rehearsal' default.

## §СЮРПРИЗЫ (3 факта-сюрприза, file:line)

**СЮРПРИЗ №1 · Мост dual-transport — facade monkey-patch, без init() цепь мертва.**
`facade.ts:143-158` + `main.tsx:59` — вся связь window-CustomEvent('mode-changed') :33 сервиса с eventBus-подписчиками (mode-events/loop-events/lyrics-events) идёт через патченный `EventTarget.prototype.dispatchEvent`. Facade.init() вызывается на module-eval (main.tsx:59, `void bridgeFacade.init()`, fire-and-forget). Это значит: (а) dual-transport = НЕ «два равноправных транспорта», а «один источник + фасад-репаблиш; подписчики eventBus-стороны зависят от живости патча; (б) потенциальный Н-1-инцидент: facade.destroy() (main.tsx:321 beforeunload / HMR dispose :272-275) или падение init() разрывает React-мир от mode-changed, при этом legacy-DOM-сторона (body-class, #transport-controls) продолжит работать — класс «тихий убийца» (наблюдатель не увидит разрыва).
**Класс наблюдения:** `dual-transport/facade-single-point`.

**СЮРПРИЗ №2 · window.app — старт-гейт всего переключения: нет window.app → нет ничего (молча).**
`mode-switch.service.ts:216-218`: `getApp()` → `if (!a) return;` — молчаливый early-return. `window.app` создаётся ТОЛЬКО в main.tsx:297-310 (DOMContentLoaded, host-stub) с `currentMode: null` :299. При нормальном буте React-приложения он есть; но: (а) `a.currentMode === mode` same-mode-guard :219 работает уже при null (null≠'rehearsal' → ок); (б) **в тестах/smoke-окружениях без window.app switchMode = полный молчаливый no-op** — потому ai-tools:967 и practice-session:144-149 держат store-fallback (сам код не доверяет себе). Итого: сервис имеет встроенную зависимость от legacy-хоста, ради которой существуют два отдельных fallback-писателя сторa — т.е. **источник «пёстрого» набора из 4 call-site setMode — сам same-gate сервиса**.
**Класс наблюдения:** `host-gate/silent-noop`.

**СЮРПРИЗ №3 · mode-switch.service НЕ идентичен main↔SB: SB живёт с fan-out в отсутствие провайдера.**
`git diff main feature/yt-prep -- src/services/mode-switch.service.ts`: SB добавляет (а) хелпер `deactivateLiveIfActive` :19-21 (window.liveMode?.isActive → deactivate()) — **0 вызовов по всему SB-дереву = мёртвый хелпер**; (б) `activateLive` :209-212 вызывает `window.liveMode.activate().catch(() => {})` — **провайдера window.liveMode НЕТ нигде на SB (src/js/index.html, grep 09:0x)** = фантомный вызов, всегда no-op (мягкая проверка `typeof === 'function'` спасает от краша, но нет ни одного места, где liveMode был бы определён). Т.е. на primary-треке (SB, где реформа) live-режим имеет **двойную мёртвую проводку**: residual overlay из legacy DOM (#live-lyrics-container :207-212, main) + фантомный liveMode.activate (SB). Уход в live-режим реально жив только через CSS-мир body.mode-live — ни один JS-провайдер liveMode не существует.
**Класс наблюдения:** `track-divergence/phantom-provider`.

## §ОТКРЫТЫЕ ВОПРОСЫ (для плана Никиты; БЕЗ правок — только наблюдение)

1. mode.store: без persist — это намеренное («режим не переживает перезагрузку»)? body-class тоже сбрасывается (body голый в index.html:211 — без mode-*). Т.е. **после F5 режим всегда rehearsal** — если это не спека, то кандидат на импульс после плана.
2. Три источника истины режима (module-scope / window.app.currentMode / body-class) — синхронизируются только в сторону body-class (setBodyMode) и window.app (saveCurrentMode). body-class пишется ДВАЖДЫ: сервисом setBodyMode :19-23 И mode-events:83-85 (репаблиш-подписка тоже пишет body-class) — двойная запись одного и того же, рассинхрон невозможен (одинаковый payload), но дубль архитектурный.
3. ai-tools:972+ после switchFn/fallback красит RU-словарь — вне моего слоя (Billy), отмечено для B01-HUB.
4. Map-расхождение: MECHANISM-MAP-draft содержит mode.store :1889 и mode-switch.service :1451, но НЕ содержит mode-switch-events.ts (SB-only файл в wrappers-классе охвата, 27 строк event-bus) — reconcile-кандидат для 004 (класс-7 wrappers glob: файл есть на SB, строки нет).

## §ГРАНИЦА ОТЧЁТА

Наблюдение, не соприкосновение. Код не тронут (0 правок, git status чист по src/). Рецепты — через цепь после плана Никиты. СТОП: жду план Никиты.

— MO-mode-switch «Режим-Хранитель» · первый вход · дежурство 00-режим · 2026-09-10 09:0x
