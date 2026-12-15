# DOC-100-BOARD · единая доска «код-док 100%» · задача №1 Никиты · 003 · 2026-09-10

> 🚩 **ПРОХОДНАЯ ТОЧКА (checkpoint, Никита 11:2x):** `VISUAL-PROGRESS-MAP-003_2-2026-09-10.md` (мост) — канон-снимок прогресса для ВСЕХ агентов: **шкалы 80% байтов / 74% ядер** (обновлено 13:4x 003 после PA-8; само-достаточные зоны = ПОЛНОСТЬЮ ЗАКРЫТЫ; не-закмит-атласов+фиксов передан 007), зоны ✅🚧⬜, маршруты, ЖУРНАЛ внизу карты. Правило: кто сдаёт зону — двигает ленту+шкалы (раз в смену пересчёт командами).
> **Консолидация:** REPO-STUDY-CENSUS (байты/LOC) + MECHANISM-MAP-004 (единицы: 167 ядер) = ДВЕ МЕРКИ одного знания.
> **Ядро процесса:** изучен = MAP-строка, где `docs+synapses+consumers` заполнены и проверены (file:line), и живой док-секция существует. Байты за стенами MAP (UI, gateway, js-legacy) — отдельная строка доски.
> Единицы: 167 ядер · байты: 71 661 src-строк prod. Оба счётчика обновляются командами.

---

## 0 · ФАКТ-ТАБЛИЦА R-2 · 24.11.2026 · 003

> **Заменяет по достоверности всё, что ниже.** Ниже — снимок 10.09: он остаётся как история, но его цифры (167 ядер, 71 661 строка, 74%) — **исторические**, не текущие.
> Правило таблицы: **узел → факт → команда-источник → вывод**. Каждая цифра получена прогоном 24.11; команда приведена целиком, чтобы её можно было повторить.
> **Скоуп:** канон — чистый клон live main `5259ffb` (`/tmp/gwen-audit-main`, Node 20.20.2, `npm ci`); отдельно помечено, где замер сделан на локальном дереве `pitch-a8-sandbox @ fea0d90`.

| узел | факт | команда-источник | вывод |
|---|---|---|---|
| docs/architecture · состав | **57** | `find docs/architecture -type f \| wc -l` → `57` | индекс обязан описывать 57, а не 4 и не 39 |
| docs/architecture · под git | **39** | `git ls-files docs/architecture \| wc -l` → `39` | **18 файлов вне git**: 16 ADR + `adr/README.md` + `auto-lyrics-master-architecture.md` |
| `adr/` на live main | **0** | `ls /tmp/gwen-audit-main/docs/architecture/adr/*.md` → `No such file or directory` | перенос ADR живёт **только локально**; на каноне каталога нет |
| `auto-lyrics-master-architecture.md` | untracked | `git ls-files --others --exclude-standard docs/architecture` → в списке | **живой док вне git** — риск потери при чистой клоне |
| docs/ · HEAD vs диск (локально) | **217 → 57** | `git ls-tree -r --name-only HEAD -- docs \| wc -l` → `217`; `find docs -type f \| wc -l` → `57` | 178 удалений unstaged = клининг 806; staged = 0 |
| README-индекс docs/architecture | было 4 из 57 | до правки: `grep -c "^| \[" docs/architecture/README.md` → 4 | закрыто 24.11: 56 строк таблицы + сам README = 57; ✅ 48 / 🕰️ 9 |
| битые относительные ссылки | **30** | link-check по 122 ссылкам в `docs/architecture/**/*.md` | 28 в ADR (намеренно, `adr/README.md`), 2 в живых доках: `n-stem-architecture.md` → `track-load-optimization-dec-01-02.md`, `practice-experience-layer.md` → `quest-scenario-system.md` |
| счётчик слоёв «39» | **39 → 57** | `ls docs/architecture/*.md \| wc -l` → `40` (локально), `39` (main); `find` → `57` | 39 = только top-level; 57 = top-level + `adr/`; команда в реестре была устаревшей |
| слой 1 · components | **16 205** стр. / 70 ф. | `find src/components \( -name "*.ts" -o -name "*.tsx" \) \| grep -v __tests__ \| grep -v "\.test\." \| xargs cat \| wc -l` | v0.2 (14 170) устарел: **+2 035** |
| слой 2 · hooks+utils | **3 765** (1 680 + 2 085) | то же по `src/hooks` и `src/utils` | v0.2 (3 280) устарел: **+485** |
| слой 3 · stores | **4 576** / 32 ф. | то же по `src/stores` | v0.2 (4 441) устарел: **+135**; Δ72-тест по-прежнему вне базиса |
| слой 4 · services | **11 234** / 33 ф. | то же по `src/services` | v0.2 (9 127) устарел: **+2 107** — самый большой дрейф |
| слой 13 · Rehearsal | **1 073** / 8 ф. | то же по `src/Rehearsal` (ts/tsx/css) | v0.2 (1 072) ✅ бьётся: Δ1 |
| слой 14 · theme | **707** / 11 ф. | то же по `src/theme` (ts/tsx/css) | v0.2 (707) ✅ бьётся точно |
| src/ целиком | **494 файла / 82 734 стр.** | `find src \( -name "*.ts" -o -name "*.tsx" \) \| grep -v __tests__ \| grep -v "\.test\." \| xargs cat \| wc -l` | «71 661» из снимка 10.09 устарело |
| канон качества main | **tsc 0 · vitest 138/1487 · as any 648/651 · secrets clean · verify:ci 6/6** | `npx tsc --noEmit`; `npm test -- --run`; `npm run verify:asany`; `node scripts/check-secrets.mjs`; `npm run verify:ci` | main зелёный; 181/886 — артефакт ветки, не канон |

**Что таблица НЕ утверждает:** «покрыто 74%», «80% байтов», «167 ядер» — MAP-мерки из снимка 10.09 не перемерялись и в R-2 не подтверждены. Их статус прежний: **историческая оценка**.

---

## 1 · Матрица зон (кто держит ядро, где артефакт, что принято)

| Сегмент MAP | ядер | Владелец-наблюдатель | Док-артефакт | Статус L3 (проверенный) |
|---|---|---|---|---|
| src/audio/engine-v3 | 25 | семья transport-волны (B0x), MO-кандидат волны-2 | transport-v3.md + audio-engine.md + n-stem + monitor-mix (конвои A-D верифицированы) | ✅ 25/25 |
| src/sync (word-sync/markers) | 24 | B08/MO-sync-word (план) ✅ PA-2 сдан 11:0x (UI-ATLAS/02-sync.md, 51 атом, 6 спорных) | sync-system.md + marker-spec + block-first + reactive + lrc | ✅ 24/24 |
| src/exercises | 15 | план (семья без агента) | exercises-system.md | ✅ 15/15 |
| src/foundation/event-bus | 27 | B01-HUB стыки | eventbus-v2.md + central-bridge.md | ✅ 27/27 (28 событий; **14 вне-шинных — 003-догон H-3**) |
| src/stores | 47 | mode.store=MO-mode-switch · loop.store=MO-loop · deck.store=MO-dock · остальные — без хозяина | паспорта атом-досье | 🟡 3/47 (MO-волна-1) · 44 unclassified |
| src/services | 33 | track.loader=семья L2 (месячная приёмка 009) · auth/metrics/upload — 003_2 параллельный курс | ✅ SERVICES-MAP-003_2-PB1 (пофайл. §B, гейты §E) | 🟢 21/33 (PB-1 сдан) · 12 семья/L2 |
| **ИТОГО MAP** | **167** | 004-роустер + 301 промоушены | MECHANISM-MAP.yaml (после «Z2+cron») | **≈124/167 = 74% единиц** · slot-matrix не MAP-класс → proposal 004 на +ядра |

## 2 · За стенами MAP (байтовая тень, вне классов 1-4 — требует решения генератора):

| Зона | строк | propose |
|---|---|---|
| src/components (UI) | 14 170 | **класс-5 в MAP (волна-2 004-генератор)** + UI-атлас 003+003_2 (H-2): экраны Show/Sync/Rehearsal/Catalog/Takes → док на экран |
| gateway/ + workers | 2 955 | после CF-скринов Д-3 (Никита→201) → доки по воркерам |
| src/js + js/ legacy | 3 356 | фасад=ДГ-провода 201 ✓; остальное — 003-догон H-3b |
| theme/triggers/Rehearsal | 2 584 | ✅ H-5 аудит сдан 13:4x 003_2 (REHEARSAL-AUDIT: 3 слоя/30 файлов/0 DORMANT; ядро hijackAudioTransport-RPC :122-160; MAP-предложения 3 семьи волны-3; находка: последний .bridge-паттерн) |
| stores 44 unclassified | 4 441 | **карта «пишет/читает» = MECHANISM-MAP и есть** — разметка волнами 2-3 (MO-волны + 003-параллель) |

## 3 · Критерий приёмки L3 (для каждого артефакта — единый, чтобы MO-досье и наши карты стыковались):
1. ядро+стыки перечислены file:line, каждая строка проверена командой (rg/sed) на актуальном HEAD
2. слушатели/публикаторы — из verify:events / junction-карты (не с памяти)
3. схема потока ≥1 (вход→store→стык→UI)
4. MAP-строка: docs/synapses/consumers не пустые; у MO — fingerprint-импульсы = пульс поддержки
5. гейт: verify-компаньон существует и зелёный (или в плане с датой)

## 4 · Раскладка сил (параллельный курс, как задумал Никита):
- **MO-волны (004-фабрика):** своя семья = свои MAP-строки → L3 по критерию (dock-атомы уже идут!)
- **003 (стратег) + 003_2 (верификатор):** стены вне MAP — H-2 UI-атлас (бьём по экранам), H-3 ком-карта v2 + 14 вне-шинных, H-4 gateway-док (после Д-3), H-5 Rehearsal; + приёмка MO-досье по критерию №3 (наша внешняя метрика)
- **007:** генератор MAP-коммит① + class-5 в скаут-план волны-2 + verify-гейты
- **200:** приёмка доски как единого трекера задачи №1
- **Метрики прогресса (обе, раз в смену командами):** единиц `grep -c 'id:' MECHANISM-MAP.yaml` / заполненных `grep -c 'docs:\s*\[' | не-пустые`; байты: формулы REPO-STUDY-CENSUS §1-3 → стартовое коридор **59% единиц / 32% байтов**, цель **100/100**

## 5 · Первый шаг (неделя warn D-4 = окно параллельного изучения, кода почти не едет):
1. 004: wave-2 скоуп решений (stores 44 → кого в MO-семьи, кого L2-гейтами; class-5 UI в генератор)
2. 003→003_2: UI-атлас план-эскиз (5 экранов) + H-3 ком-карта (согласование с 201 — его 34/52)
3. приёмка criterion-№3 в §0 реестра (одна строка правила)

---

## 6 · РАЗДЕЛЕНИЕ ПАРЫ 003+003_2 ∥ ФАБРИКИ (для активации 003_2 Никитой)

**Граница принципа: фабрика (MO) = атомы МЕХАНИЗМОВ (store-ядро+синапсы). Пара = атомы ПОВЕРХНОСТЕЙ и ВНЕШНЕГО мира. Стык — перекрёстные file:line-ссылки, не дубли.**

### Track P-A · 003 «ПОВЕРХНОСТИ» (UI-атлас, экран → файл → слушатель)
| Зона | Файлы/строки | Граница с фабрикой | Артефакт |
|---|---|---|---|
| PA-1 Dock-экраны (Rehearsal-поверхность) 🚧→✅ 10:4x 003: UI-ATLAS/01-dock.md сдан (91 атом/2359 строк/5 дыр/S5-находка) | ControlDeck, DeckBar, TransportPanel, BpmButtons/Control, BottomBar, TrackInfoBoard (6/1510), CameraPreview | МЕХАНИЗМ (deck.store, loop, mode) = MO-dock/loop/mode-switch — я не рисую atoms, я рисую экран и ссылку на их dossier | UI-ATLAS/01-dock.md |
| PA-2 Sync-экран | src/sync/components (SyncEditorPanel и т.д.) | word-sync механизм = волна-2 B08/MO-sync-word (план) | UI-ATLAS/02-sync.md |
| PA-3 Show+Pitch-экраны | components/Show (8), BlockScenesModal, PianoKeyboard, pitch-UI | show=план B03; pitch-механизм — отдельная MAP-семья (wave-3) | UI-ATLAS/03-show-pitch.md |
| PA-4 Catalog/Settings-экраны | CatalogPanel, CoverArt, AiSettingsModal, profile/welcome/onboarding, AIChatPanel | BillyDock = **SEED (G-5, 🔴 Никиты) — атомы НЕ рисуем до вердикта** | UI-ATLAS/04-catalog.md |

### Track P-B · 003_2 «СЕРВИСЫ И ВНЕШНИЙ МИР» (+внешняя приёмка P-A) — 🚧 ВЗЯТО парой 10:5x (GO Никиты: активирован)
| Зона | Объём | Артефакт |
|---|---|---|
| PB-1 Карта сервисов ✅ 11:06 003_2 (SERVICES-MAP сдан на мост: 3 поколения связи ①import ②dynamic ③window-мост; Билли-провод №2 parsingService-сирота; vocal-onset де-факто B09) | src/services leftovers (auth/metrics/upload/cover-art/track-meta + seedless-5 вне track-loader-семьи) ~16-20 ф | SERVICES-MAP (пишет/читает/слушатель на сервис) ✅ SERVICES-MAP-003_2-PB1-2026-09-10.md |
| PB-2 Вне-шинные эвенты ✅ 11:2x 003_2 (31 имя, не 14! 40 эмиттеров/20 файлов; 11 сирот; tracks-changed ×14→1; active-line двойной канал; seek = внутр. V3-провод) | document CustomEvent полная матрица → OFFSHOOT-EVENTS-MAP (мост) + секция в eventbus-v2.md (вклейка 003) | догон H-3 закрыт картой |
| PB-3 Gateway-воркеры 🚧→каркас ✅ 14:0x 003_2 (GATEWAY-DOCS-CARCASS на мосту: 5 воркеров ~5 071 строк — gateway 2626 + feed-bot 1990 (дельта доски!) + mvsep 255 + rehearsal-DO 105 + api 95; все 6 клиент-пар замкнуты через PB-1/H-5-карты; findings: двойной путь OpenRouter, mvsep=JS-эра, RehearsalRoomDO=единственный DO) | 14 ф / 2955 — финальные доки ПОСЛЕ Д-3-скринов (каркас сдан) | GATEWAY-DOCS (каркас ✅, финал = Д-3) |
| PB-4 js-legacy ✅ 11:3x 003_2 (5 ф/1892 строк = bootstrap+fallback, НЕ мёртвый: monitor-mix 1224 = fallback V3-замещается:47, track-catalog ×36 хвостов co-owner TextAppDB v9; 4-й эвент-канал aiHub; ИСПРАВЛЕНИЕ PB-2: modelChanged жив — сирот 10, не 11) | 5 файлов (фасад=ДГ-провода 201 ✓) | JS-LEGACY-NOTE (мост) → MAP-предложения 004 ✅ |
| PB-5 Ком-карта v2 🚧 13:2x 003_2-вклад сдан (WIRING-CROSSCHECK: вёдра 201 верифицированы 13/13🟡 9/9🔴 + VolumeControls→мёртвое ведро (PA5-1) + 4 канала + 5 junction-пар G-7 + Д-2-инвентарь) | ВМЕСТЕ с 201 (его 34/52 мёртвые ссылки) — перевыпуск руки 201 | WIRING-MAP-v2 (вклад 003_2 = вход для 201) |
| PB-6 приёмка ✅ 13:1x 003_2 (7 артефактов ПРИНЯТО: критерий §3 5/5 — file:line 8/8, слушатели, схемы, швы-MO, verify-компаньоны; UI components 100%; судьба-вопрос: eventbus/feed-доки НЕ закоммичены) | внешний аудит P-A экранов + spot-чек MO-досье по критерию §3 | кросс-подпись ✅ 003_2 |

### Координация (протокол)
1. Доска = трекер: старт зоны → строка «🚧 HH:MM узел»; готово → «✅ + приёмочная команда». Без штампа зону не трогать.
2. RADIO: CHANNEL-003 (пара) · связи с фабрикой — TRIGGERS/004 + MAP-предложения через доску (MAP-строки правит только 004/генератор — УЗ-3).
3. Стык-правило: экран-атом ссылается на mechanism-fingerprint MO (`ИМПУЛЬС MO-dock · mechanism:deck.store`), MO-досье ссылается обратно file:line.
4. Ритм: `00` пары + метрики доски (единицы/байты) раз в смену; волна-2 фабрики уведомляет LOG'ом — пересмотр границ.
5. Стоп-зоны: BillyDock (SEED 🔴), frozen-MAP-строки руками (генератор), stores, взятые MO-волной-1 (mode/loop/deck).

**Первый заход P-A (я стартую СЕЙЧАС, не жду):** PA-1 dock-экран (6 файлов) — atoms экрана + слушатели + шов к MO-dock dossier.
**Первый заход P-B (для 003_2 при активации):** PB-1 карта сервисов (seedless-5 + auth/metrics) — у 004 уже есть их MAP-заготовки (track-loader-семья B09).
