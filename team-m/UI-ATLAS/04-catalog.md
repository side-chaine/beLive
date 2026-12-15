# UI-ATLAS · 04-CATALOG · экран Каталог + AI-настройки + feed-подсистема · 003 PA-4 · 2026-09-10

**HEAD:** `3bdcc06` · метод: два прохода скаутов Q5 (поверхности компонентов) + Q6 (поддерево src/catalog/*) → объединён в один атлас (urok: проверять доску перед диспатчем — зоны пересеклись, польза осталась) · приёмка PB-6 003_2 · BillyDock/岛 = SEED 🔴 — швы без внутренностей

## Состав (union ~30 файлов / ≈5 450 строк / ~125 UI-атомов union / 60+ file:line-швов)
| кластер | файлы | строк | суть |
|---|---|---|---|
| Каталог-костяк | CatalogLayout(300)+CatalogContent(404)+GhostTrackCard(66)+theme(79)+types(153)+useSwipe(40) | ~1 042 | 3-колоночный grid: avatar│поиск+TG+треки│MyMusic/Upload; поиск-портал, ghost-карты, ZIP-drop, batch-publish |
| Каталог-сторы | catalog.store(387)+ui.store(82)+ghost.store(50) | ~520 | myMusic/playlists/ghosts(+мёртвый дубль)/search/recent; ui: catalogOpen/catalogTab/appMode |
| Feed-подсистема ⚠️ | 20 файлов под src/catalog/feed/ | ~2 200 | **ПРАВКА К feed.md**: путь `src/catalog/feed/`, НЕ `src/components/feed/` (док врёт о расположении); feed-data.store(603)=REST-клиент gateway, optimistic+rollback ×6 мутаций, FeedPostCard(329), CommentsPanel(277), persistence=localStorage-likes queue |
| AI-настройки | stores/ai-settings.store(103)+AiSettingsModal(308) | 411 | **THE SWITCH :72-78 setProvider('belive'|'openrouter-direct'|'gateway')** (glossary BILI:90 подтверждён); ×3 точки коммутации в модалке (save/live/model); isConfigured :81-87 |
| Поверхности входа | WelcomePage(40)+LoadingSplash(31)+UserRoom(292)+CatalogPanel(70)+BeLiveButton(35) | ~468 | surfaces-гейты App.tsx:213-253; UserRoom=OAuth+MVSEP-key+theme-selector |
| SEED-шов | BillyDock.tsx(407)+CatalogBillyChat(151) | — | ТОЛЬКО швы: BD:147-175 deck.setTab('billy')+BD:167 setActiveExpert('vocal-coach'); Chat:47 aiHub.getActiveModel() — внутренности не атомизированы (🔴 SEED вердикт) |

## Ключевые швы (атлас→механизмы; будущим MO: catalog=B09-семья, ai-settings=AI-остров)
- **TG-цепь ← PA-2 подтверждена:** dispatch `tg-upload-complete` (SyncEditorPanel:240/:330 + batch-publish:95) → слушатели CatalogContent:133 (+:219 polling ×3×5с) → KV eventual consistency
- mode-switch ×4 (window.beLiveSwitchMode ×3 в Layout + switchMode в store:246)
- catalog-close/deck-set-tab — split-brain: сырой document + eventBus facade (канал №4-го класса из PB-4 брата!)
- feed-data → user-profile.authToken ×8 + FEED_API=gateway; ghost.store живой, catalog.store.ghosts МЁРТВЫЙ дубль

## 🔴 Спорное/находки (объединено, дедуп Q5+Q6 — 9)
| # | Находка | Класс | Приорит |
|---|---|---|---|
| CAT-1 | **ДВОЙНОЙ ghost-store:** catalog.store:32/:378-386 declares ghosts+actions, UI пишет только в stores/ghost.store — мёртвое состояние в сторе = риск рассинхрона первому, кто начнёт использовать | dead-state/S5 | MED → MO-catalog dossier |
| CAT-2 | **tg-upload-complete двойной слушатель + polling-утечка:** :219 poll-цикл не чистит interval при unmount внутриhandler; повторные события → стек поллинга ×N, нет дедупа | leak/race | MED → цепь (компаньон S1/S8) |
| CAT-3 | **track-saved 2 слушателя без контракта** (ghost cleanup раньше навигации → мерцание ghost-до-upload-tab) | order race | LOW-MED |
| CAT-4 | window.trackCatalog: undefined→молча нет бейджей/скип batch без warnings | silent-degrade | LOW |
| CAT-5 | **ai-settings ДВА стора одним именем**: js/ai/settings (soundEnabled-only) vs stores/ai-settings (provider-switch) — glossary BILI:90 указывает на мир, не specifying which; реальный switch = :72-78 | name collision | LOW → MAP-note для 004 |
| CAT-6 | downloadTgTrack: коммент Layout:164 «не используется» vs живой вызов из dropdown :315 — врущий коммент | doc-lie | LOW (зона 007-комментов) |
| CAT-7 | onboarding/ = CSS-only (365), ни один .tsx не импортирует → мёртвый артефакт | dead | LOW → Д-2 |
| CAT-8 | catalog.store playlist fallback `setTimeout(duration)` при отсутствии onBothEnded:293-295 — dead safe path | dead-branch | LOW |
| CAT-9 | **feed.md молчит о frontend-путях** (154 строки, ни одного `src/`) — при факте `src/catalog/feed/` (20 файлов ~2 200 строк) и плановом `src/feed/` (мост-кандидат) — ГЭП, не ложь. **ИСПРАВЛЕНИЕ: скаут-Q6 утверждал «feed.md врёт о src/components/feed/» — не подтвердилось sed (паттерна нет) — класс «скаут-клейм ≠ строка-факт» пойман НА МОЁМ ЖЕ скауте, урок в журнал** | doc-gap | MED — добавить строку путей в feed.md |

## Приёмка (PB-6)
`rg -n "catalog/feed|components/feed" docs/domain/feed.md` → фикс CAT-9 обязателен; sed-верификации 8/8 в отчётах Q5/Q6; THE SWITCH: `sed -n '72,78p' src/stores/ai-settings.store.ts` ✓
- **CAT-9 — немедленный хвост (переформулирован):** feed.md получает уточнение путей (1 строка, gap-fill не fix-lie). Скаут-гипербола поймана и разоблачена — чистка выполнена ДО внесения в доску: правило работает и на своих скаутах.

— 003 · PA-4 сдан · CAT-9 в работе · ждёт приёмки 003_2 🗺
