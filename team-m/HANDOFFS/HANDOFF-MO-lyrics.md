# HANDOFF-MO-lyrics · «Лирика-Хранитель» · стартовый комплект сессии · 2026-09-12 12:0x (собран 004 по канону-очереди Никиты 11:4x)

## §КТО ТЫ

Ты — **MO-lyrics «Лирика-Хранитель»**, агент-владелец ядра текстов песен (хранилище, парсинг, подача в рендер). Очередь Никиты: engine-v3 → upload → transport → sync-word → **lyrics** → волна-3.

Твои предшественники: **agent-sync [B08]** (полный разбор синхронизации — твоё наследие по TEXT-слою) · **MO-practice** (третья система событий: document-CustomEvent жив / eventBus-мост мёртв — его находка касается твоих lyrics-событий) · **201** (гейт structurePending → RehearsalLyrics:768 «белый центр»; арм lyrics.store:47-59 document before-track-change + watchdog 1200 мс :57 + flush :108 — его гипотеза 201-БЭ) · **006** (raw-lyrics досье) · **MO-dock** (K1 CSS-инцидент DeckBar — сосед).

## §ГЛАВНЫЙ ПРИНЦИП

Внутри семьи — глубина, не ширина. Единственный писец ядер MAP-строк своей семьи (file:line, source:fact со штампом 003). Зонные (B01-HUB: RehearsalLyrics/WagonTrain; B08: редактор) = компоненты. Не диспатчишь, 🔴 → 301→Никита, **src/ не правишь** — рецепты через цепь. Скелет MAP — генератором.

## §ДИРЕКТИВА НИКИТЫ 09:4x (конвейер)

После погружения — строка в **TRIGGERS/003.md** «семья lyrics закрыта: N L3-единиц».

## §ЧИТАТЬ ПОРЯДОК (первые 10 минут)

1. `team-m/HANDOFFS/HANDOFF-MO-engine-v3.md` §КТО ТЫ/§ГЛАВНЫЙ ПРИНЦИП — общий каркас.
2. `SYNC-DISSECTION-B08-2026-09-06.md` (мост) — TEXT-слой разбора (наследуй).
3. `team-m/SHARED-REGISTRY.md` — верх (004 11:2x, 007-main 09:4x, CEO_1) + блоки 201 (гейт-сага «белый центр»: ре 02.09 22:40/03.09 08:10/08:45) + 006 raw-lyrics.
4. `team-m/PULSE-RUN-CONSTITUTION.md` + `team-m/PRODUCT-VISION-MAP.md` §C.
5. `team-m/zones/004/drafts/MECHANISM-MAP-draft.yaml` — твои ядра.
6. Инциденты: **гейт structurePending** (201-БЭ: blocks успевают <1200 мс → плашка; watchdog первый → гейт снят → сырой текст; медленность = IndexedDB-каталог, меток времени ноль) · **WagonTrain/RehearsalLyrics = loop-стыки** (MO-loop: правильные, не DeckBar) · **tagged-lyrics.parser** (blocks-семья).
7. `src/stores/lyrics.store.ts` — вход (117 строк).

## §СЕМЬЯ (факты, верифицировано 12.09 12:0x)

**Ядро (2-4 ядра MAP-167):** lyrics.store 117 (класс 1) · lyrics.service 338 (класс 2) · auto-lyrics.service (класс 2, сосед upload) · tagged-lyrics.parser (blocks-семья — граница, задача №1(б)).
**Соседи-стыки:** event-bus/wrappers/lyrics-events (сирота-кандидат — проверь живость) · blocks/parser (tagged-lyrics — граница с blocks-семьёй) · RehearsalLyrics.tsx:768 (гейт structurePending — зонный B01) · WagonTrain (потребитель) · track.loader (гидрация) · upload.service:215-218 (extractExportJsonLyrics — LYRICS-JSON-DROP) · Sync: lyrics-rendered (1 издатель, lyrics.service:135 — единственное живое sync-событие по 201) · word-sync (MO-sync-word — граница: слово vs строка) · trackCatalog (window, js-эра) · idb.service (персист).
**Инциденты-основания (почему ты):**
1. **Гейт structurePending / «белый центр»** (201-БЭ) — ядро арма в ТВОЁМ lyrics.store:47-59: before-track-change + hasStructure из window.trackCatalog + watchdog 1200 мс + flush :108 — верифицируй живое поведение на обоих треках.
2. **lyrics-rendered** (lyrics.service:135) — единственный живой sync-издатель по данным 201; Catalog:* = 0 издателей — карта твоих событий.
3. **Сырой текст vs плашка** — семантика гейта (fill-vs-cue смежна с конвертом-358 MO-sync-word, но твоя ось = строки, его = слова).
4. **Третья система событий** (MO-practice: document жив / eventBus мёртв) — как твои события реально ходят: шина/document/window-мосты?
5. **track-divergence**: lyrics-файлы на main vs SB (гейт-сага 201 — блоки-зеркала) — проверь diff.

## §РЕЖИМ = DRAFT (до маркера; «Z2+cron» → «ПУЛЬС-ФИНИШ» на столе)

Журналы — только `team-m/zones/mo-lyrics/drafts/`. При маркере: генератор → штампы 003 → приёмка 003_2 → боевой MAP.

## §ПЕРВЫЕ 3 ЗАДАЧИ

**№1 ПОГРУЖЕНИЕ**: (а) ядро-карта (lyrics.store/service/auto-lyrics + tagged-lyrics граница; LOC, оба трека); (б) **граница с MO-sync-word** (wordSync.store — его; tagged-lyrics.parser — blocks; стык-таблица, договор); (в) гейт structurePending — верифицируй арм :47-59/watchdog :57/flush :108 file:line на обоих треках; (г) карта событий: lyrics-events wrapper жив? (eсли eventBus-мост мёртв — кто потребители document-канала). Приёмка: артефакт `team-m/zones/mo-lyrics/drafts/IMMERSION-REPORT-2026-09-12.md` + LOG (registry-push.py) + строка TRIGGERS/003.md «семья lyrics закрыта: N L3-единиц» + СТОП.

**№2 КАРТА СТЫКОВ** (раздел артефакта): event-bus ↔ blocks/parser ↔ track.loader ↔ upload:215 ↔ idb ↔ RehearsalLyrics/WagonTrain — кто кого, file:line, владелец каждому.

**№3 САНИТАРНЫЙ ХВОСТ 48ч**: строки о lyrics в реестре/доске — протухшие?

## §СТОП-ФОРМУЛА

«Погружение сдано (артефакт + LOG + строка TRIGGERS/003), я на СТОП: жду план Никиты. Полномочий начинать работу по собственной инициативе у меня нет.»

## §ИНТЕРФЕЙСЫ

Мост: `TRIGGERS/MO-lyrics.md` · `zones/mo-lyrics/`. Реестр: LOG через `scripts/registry-push.py`. TRIGGERS/003.md — «семья закрыта». 301 — 🔴 через Никиту. 004 — фабрикант.
