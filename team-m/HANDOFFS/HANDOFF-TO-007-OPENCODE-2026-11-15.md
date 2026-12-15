# HANDOFF → 007 (OpenCode) · полное погружение в живой фронт beLive

**Снимок:** 2026-11-15 · **Автор:** CEO_Orch (Agent Home, канал `beLive-HQ`)
**Назначение:** 007 возвращается на OpenCode с восстановленным доступом. Этот файл — точка входа: всё, что происходит, все мосты, все схемы, все источники истины.
**Статус:** активный. Если дата снимка старше 2 дней — сначала контент-рефреш (§10 ниже), потом работа.
**Формат:** 12 слоёв протокола `_h` + карта мостов + схемы + живые команды.

> ⚠️ **Правило чтения:** все факты ниже — с путём/командой. Число без команды — не факт. Расхождение между этим файлом и живым репо/доской → верить живому, файл править.

---

## 0. БЫСТРЫЙ СТАРТ (сделать в этом порядке, до любой работы)

```bash
cd /home/nikit/projects/beLive
# 1. живое состояние (НЕ из этого файла)
git branch --show-current && git log -1 --format='%h %ad %s' --date=short
git log -1 --format='%h %ad %s' --date=short origin/main
git status --short | head -40
# 2. SSOT-источники (читать целиком, не по памяти)
cat team-m/HANDOFFS/HANDOFF-TO-007-OPENCODE-2026-11-15.md   # этот файл
tail -80 team-m/REGISTRY.md
tail -60 team-m/DECISIONS.md
cat team-m/AGENT-HOME-PROTOCOL.md                          # v1.8
cat team-m/BRIEF-CENTER-BLOCKS-SEAMS.md                    # §12 = ядро фронта
# 3. доска — единственная правда о работе
# ChannelTasks action=list channel=338eb474-9414-4db5-ade2-e9e7dcdf156b
```

**Первый вопрос Бро после чтения:** подтвердить, что 007 видит канал `beLive-HQ` и доску. Если нет — работает по этому файлу + `team-m/INBOX.md`.

---

## 1. РОЛЬ

- **007 (OpenCode)** — primary-агент, разведчик, упаковщик контекста (MACRO-PACK / MICRO-PACK), DOC-CHECK first pass, координатор цепи 001→002→001→009. Профиль: `.opencode/agent/007.md` (15595 байт, 117 строк, обновлён 12.11).
- **007 НЕ пишет код** — это Оператор / 806 / 007_c. **007 НЕ принимает архитектуру** — это Центр (001/002/CEO). **007 НЕ трогает frozen** без OVERRIDE.
- **CEO_Orch (я, Agent Home)** — оркестратор, лид канала `beLive-HQ`, точка входа для Бро. Остаюсь на месте; 007 присоединяется, не заменяет. Разделение: Agent Home = доска/диспатч/приёмка; OpenCode 007 = разведка/упаковка/цепочка агентов в репо.
- **Бро (Никита)** — владелец. Единственное слово на 🔴 (деньги, пуш, деплой, удаления, внешние сервисы, секреты, публикация).

## 2. КУРС (слово Бро, последние директивы)

1. **Полный анализ Центров 43.1 / 43.2 / RUN2 завершён**, выводы доведены до исполняемой спецификации (BRIEF §12).
2. **Собрать все принятые заключения** — сделано: BL-048/050/049 влиты в `origin/main` (PR #92, `a04006c`, 15.11).
3. **Центры проверяют ПОСЛЕ сборки** — исследование НЕ закрыто.
4. **UI: римские I–IV только, без глифов/цветов**, не смешивать с арабскими индексами блоков (Verse 2 ≠ подблок II).
5. **АЛЬТ выбран дефолтом** (`kw=shift` + `wmode=square`) — НО не зафиксирован в PR #92 (GAP §12.16). Это живой долг.
6. **Ввести 007 в контекст** — текущая задача. 806 продолжает debugger Unforgiven по `?c36debug=1`; после дебага возврат к тумблерам.
7. **Пуш — только по слову Бро.** Локальные проверки/тесты/коммиты — можно; пуш/деплой — нет.

## 3. СОСТОЯНИЕ (живые чтения 15.11)

| Что | Факт | Команда/якорь |
|---|---|---|
| `origin/main` | `a04006c` (2026-11-15) Merge PR #92 from `806/bl-048-050` | `git log -1 origin/main` |
| Локальная ветка репо | `sandbox` @ `bb0fc37` (12.11) — **НЕ main** | `git branch --show-current` |
| Ветка 806 | `806/bl-048-050` @ `2e1ec0a`; `origin/806/bl-048-050` @ `880cb74` | `git branch -a --sort=-committerdate` |
| Debug-ветка | `806/c36debug` @ `a04006c` → wt `/home/nikit/wt-806-c36debug` | `git worktree list` |
| Peс sandbox | `/home/nikit/wt-sandbox` @ `7b476f8` (`sandbox-fixes`), dev-сервер :3000 занят им | AGENTS/BRIEF §12.14 |
|fst Песок 806 | `/home/nikit/wt-806-t72` @ `2e1ec0a`, `:3001`, `:3001/beLive/?kw=shift&wmode=square` | BRIEF §12.14 |
| WIP в `/home/nikit/projects/beLive` | ~40 untracked/staged файлов: c36 tests, team-m docs. **Не трогать без разбора** | `git status --short` |
| BRIEF SSOT | `team-m/BRIEF-CENTER-BLOCKS-SEAMS.md` 41340 B, **untracked** в sandbox — читать с диска, не `git show` | `git status --short team-m/` |

**Ключевой долг (GAP §12.16):** PR #92 влит со СТАРЫМИ дефолтами: `KaraokeLyricsBoard.tsx:76` → `'clamp'`, `WagonTrain.tsx:40` → `'all'`. Бро выбрал АЛЬТ, но GO 806 не дошёл (Agent Home инструменты упали). В prod АЛЬТ только через URL `?kw=shift&wmode=square`.

## 4. АРХИТЕКТУРА (три контура, не путать)

```
┌───────────────────── КОНТУР A · ДАННЫЕ/ЛИРИКА ─────────────────────┐
│ lrclib.net → LRC (67 строк) ─┐                                     │
│ Genius → structure (12 блоков) ─┤→ auto-lyrics.service.ts           │
│ TC-122 DP → CGP Pass 2.5 → blockFirstLineSync → PersistedTextBlock  │
│   contentLines = LRC-копии (НЕ Genius!) · logicalLines/logicalToLrc  │
└───────────────────────┬─────────────────────────────────────────────┘
                        ▼
┌───────────────────── КОНТУР B · РАЗРЕЗ (c36) ──────────────────────┐
│ src/blocks/c36/square-full.ts :: splitSquareFull                    │
│   unison → exact-train → rondo(g≥4) → near-train(θ=0.8,strict)      │
│   → anaphora → fallback           → { mode, units, roman, conf, tRatio }
│ GIGO: GGG k≥3 · tail-giant b≥3a · anaphora-anchor · font-guard [6,2]│
│ BL-049 router (bl049-router.ts) → AUTO | AI(dual-oracle) | HUMAN     │
└───────────────────────┬─────────────────────────────────────────────┘
                        ▼
┌───────────────────── КОНТУР C · UI ────────────────────────────────┐
│ utils/subblocks.ts :: createSubBlocksSmart/subBlocksOf (единый вход)│
│ → slot-matrix · WagonTrain · BlockScenesModal · RehearsalLyrics    │
│ → loop.store · SubSegmentRow (Римские I–IV) · KaraokeLyricsBoard    │
│ ширина flex ∝ времени; kw=shift|clamp; wmode=square|all             │
└─────────────────────────────────────────────────────────────────────┘
```

**FROZEN (profile 007.md :25):** `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`, приватные `_`. Триггер: любое упоминание любым агентом = автоматический СТОП, вопрос Бро напрямую. Фактически защищённых файлов нет (верифицировано 17.09), но триггер жив как системный.

**Модули c36 на диске** (`ls src/blocks/c36/`): `apply.ts` · `attribution.ts` · `bl049-router.ts` · `gate.ts` · `hungarian.ts` · `learned-splits.ts` · `legacy.ts` · `metrics.ts` · `model.ts` · `parse.ts` · `square-full.ts` · `wiring.ts` · `corpus/` · `__tests__/`.

## 5. ЧТО ПОСТРОЕНО (BL-order 0→5, все этапы закрыты в main)

| # | Этап | Результат / якорь |
|---|---|---|
| 0 | Brief | fact 806 опровергнут (К2), dual-oracle в контракт, +20-combo map, S19/S20 |
| 1 | BL-048 corpus | 645 треков живого lrclib, 339332 окна. rule D matched 3.9%; rondo g≥4 держится (чистых 40.8%/ложных 59.2%); anaphora 42.4%; unison 0.23%; echo 2.4%; font-guard [6,2]=248; GGG k≥3=1839 (0.54%); tail-giant b≥3a=1282 (0.38%). 4 гейта сняты. Ветка `806/bl-048-050` |
| 2 | BL-050-lite | LRC-поезд точный [6,3] V1/V2, без wiring |
| 3 | BL-050-full | `splitSquareFull` (4559180), θ-калибровка (1c05d03), strict default (53b4e0d); c36 124/124, service 76/76, tsc 0 |
| 4 | BL-050-ui | `46ab3d7` (вплавка в 5 точек) → `6eca0e8` (Римские+время+караоке) → `4579868` (both behaviors toggleable). full suite 132 файла/1456 тестов; `vite build` 6.1 s |
| 5 | BL-049 | `e5036b7` governance: router + learned-splits + line-link + dual-oracle; fix gate `2e1ec0a`; merge PR #92 `a04006c` |

**Ключевые исправления-коррекции (К1/К2/К3, BRIEF §12.2):**
- **К1:** `PersistedTextBlock.contentLines` — копии LRC-строк, не Genius. Genius доступен в точке `runC36Gate(..., tagResult.blocks, ...)` (service:1089); wiring новых полей `logicalLines`/`logicalToLrc` сделан до перезаписи contentLines.
- **К2:** «уборка identical-skip ломает MJ → [3,4]» ОПРОВЕРГНУТ. [3,4] — просто `computeBalancedSplit(7)`; MJ V2 защищён gap≥2 (коммит `8bad171`, 19.05).
- **К3:** таблица Unforgiven §3 = gold (mode3), прод зовёт gate с `mode3:false` → legacy-диапазоны. Отсюда **dual-oracle**: регрессия и на prod, и на gold ветках.

**Валидация гвардов** — `src/blocks/c36/__tests__/bl048-guard-contract.test.ts` (8f228a0): 10 детерминированных тестов без сети, c36 suite 104/104 → позже 124/124. Регрессия не перевернёт g<4→rondo / k<2→collapse / b<3a→tail-giant.

**BL-049 router — таблица (первая match wins):**

| № | Условие | Решение |
|---|---|---|
| 1 | learned-hit + гварды OK + повторно подтверждён | AUTO |
| 2 | learned-hit + первое обучение | HUMAN |
| 3 | `mode==='fallback'` ‖ `effConf < 0.55` | HUMAN |
| 4 | `0.55 ≤ effConf < 0.65` (anaphora) | AI → dual-oracle |
| 5 | `effConf ≥ 0.65` (near/pair/rondo) | AUTO |
| 6 | dual-oracle: оба сошлись + валидно | AUTO |
| 7 | dual-oracle: разногласие ‖ невалидно | HUMAN |

Инварианты: без хардкод-имён треков, CONF не меняется (`anaphora` 0.55 / `rondo` 0.65), frozen не трогается, effConf = `result.conf` как есть (isochrony-бамп уже внутри, двойной бамп убран патчем B), третий ИИ не заводится, `isValidLrcProjection` один predicates и для движка, и для LineLink.

## 6. ПРАВИЛА (в силе, нарушение = шум/стоп)

- **Доска = единственная правда о работе.** Работа существует только как задача в `beLive-HQ` (`ChannelTasks`). Один шаг = один `stepId`. Один файл = один владелец.
- **Контент-рефреш §10 перед ЛЮБЫМ действием** (особенно после рестарта/компакции): скауты по git/REGISTRY/INBOX, дайджест ≤250 слов, только потом действовать. Исключение — контекст дан в текущем сообщении.
- **Цепь строго последовательна:** `001 → 002 → 001 → 009`; параллельно — только скауты по разным фронтам. `GO_001 = [001→002→001→009]`, `GO_005 = [005→002→009]`, `GO_009/GO_002` standalone.
- **Сквад-память:** агент, работающий 2-й раз в прогоне, получает свой прошлый вклад; полный контекст «на блюдечке», ноль re-derivation.
- **DISPATCH v2** (007.md :40): канон-строка дословно, миниатюра 3–6 строк, лимиты 001≤40 / 002≤50 / 005≤60 / 009≤40, FROZEN-стоп в каждом диспатче.
- **Никто не коммитит и не пушит без явного разрешения в задаче.** Пуш/деплой/🔴 — только Бро.
- **Фикстуры/дампы — доказательство, не чернила.** Записанный дамп нельзя править, чтобы тест стал зелёным; перегенерировать из живого прогона с командой ИЛИ исправить ожидание теста. (Зафиксировано в памяти после BL-042.)
- **Доказательства:** utterance о коде = `file:line` или команда + вывод. Число без команды — не факт. `complete` без реального `refs` — не выполненная задача. Ref доказывает работу, а не существование.
- **РОЛЬ-ГЕЙТ доска v1.8:** critic/arbiter/synthesist ждут приёмки specialist того же `correlationId`; независимую критику — другим `correlationId`. Приёмка только для `done`; не-`done` снимается удалением.
- **`pkill -f 'name'` убивает собственную обёртку** — использовать `[n]ame`.
- **`/tmp` переполнен** — для тестов/билда `TMPDIR=/home/nikit/.cache/tmp`.
- **Clipboard для выдачи наружу:** `team-m/tools/clipboard.sh` (UTF-8 через base64, сверка байт-в-байт; `OK` — только при точном совпадении). `📋 УЖЕ В БУФЕРЕ — НЕСИ!` пишет только основной агент, чей результат реально уходит Бро. Субагенты (001–009, 806, MO, скауты) — в буфер НЕ кладут. **Внутренние артефакты (хэндоффы, спеки, реестры) в буфер НЕ идут.**

## 7. РЕЕСТРЫ И МОСТЫ (карта связей)

### 7.1 Файловые источники истины

| Путь | Роль |
|---|---|
| `team-m/BRIEF-CENTER-BLOCKS-SEAMS.md` | SSOT фронта c36/square/швы. §12 = вердикты Центров и все решения |
| `team-m/HANDOFFS/HANDOFF-CURRENT.md` |>Staryй снимок 26.10 (auth/gateway). **Устарел**, смотри этот файл |
| `team-m/REGISTRY.md` | durable-память, статусы, §7. Медленно меняется — сверять с git |
| `team-m/SHARED-REGISTRY.md` | общий мост, пишут несколько агентов параллельно (2.18 MB) |
| `team-m/DECISIONS.md` | журнал решений (канон-триада: DECISIONS→CEO_1, canon.mjs→007, CANON.md→200) |
| `team-m/AGENT-HOME-PROTOCOL.md` | протокол Agent Home v1.8 (доска/диспатч/приёмка/роли) |
| `team-m/AGENT-EXEC-MODEL.md` | модель исполнения: скауты ∥, цепь после sequentially |
| `team-m/BL-049-CONTRACT-v2.md` | финальный контракт governance (есть в main, staged) |
| `team-m/INBOX.md` | входящие задачи/сигналы |
| `team-m/DOC-100-BOARD.md` | пульсометр достоверности документации |
| `.opencode/agent/*.md` | 29 агентов OpenCode (007, 001–009, CEO_1, MO-*, scouts, operator, release, pulse) |

### 7.2 🌉 МОСТ-ДОМИНАНТ: SHARED-REGISTRY (Windows↔WSL)

Путь моста: `/mnt/c/Users/nikit/beLive-bridge/SHARED-REGISTRY.md` ↔ `team-m/SHARED-REGISTRY.md`.

**Запрещён слепой `cp team-m → мост`** — затирает чужие блоки (инцидент 30.08, 201 дважды потерял блоки). Протокол записи (007.md :59–72):

```bash
# 1. СВЕРКА
diff -q team-m/SHARED-REGISTRY.md /mnt/c/Users/nikit/beLive-bridge/SHARED-REGISTRY.md
# 2. мост новее/другое → сначала забери мост в team-m, потом вставляй свой блок в ОБА
# 3. только идентичны → вставка в team-m (python-insert после якоря) → cp на мост → git
# После cp — перечитай мост (grep своего заголовка)
```

Гонка записи: между `diff` и `cp` другой агент может записать. Блок собирается в `/tmp`, вставляется одним python-проходом. Хелпер `scripts/registry-push.py` — в списке TODO, пока вручную.

### 7.3 Другие мосты

- **Мост Agent Home ↔ OpenCode:** я (CEO_Orch) диспатчу на доске `beLive-HQ`, 007 исполняет цепь в репо через `.opencode/agent/*`. Статус/вопросы одному — `MessageColleague`; решение для зала — `SpeakInChannel`. 007 НЕ закрывает волну вместо CEO_Orch.
- **Мост данных lrclib ↔ Genius ↔ LRC:** `logicalToLrc` (K1/В10) — отображение логических строк Genius на LRC-индексы; `isValidLrcProjection(bounds,n)` = `bounds[0]===0 && строго возрастает && last===n`, один предикат для `square-full.ts:244` И `line-link.ts`.
- **Мост если `mode3`:** gold vs prod (К3) — оба оракула обязательны для регрессии.
- **Мост dev-серверов:** :3000 = `/home/nikit/wt-sandbox` (занят); :3001 = `/home/nikit/wt-806-t72` (песок 806, нужна авторизация Бро на второй сервер или мерж).
- **Мост ИИ:** `AiCoachService` → Gateway → Belive → OpenRouter. `sendWithProvider` обязан обходить single-flight (`generation++`), `send()` нетронут.

## 8. ЛЮДИ / ВНЕШНИЕ

- **Бро (Никита)** — приёмка, визуальные тесты, единственное слово на пуш и 🔴.
- **CEO_Orch** — я, оркестратор Agent Home, лид канала, приёмка задач.
- **007_c** (`b3ef3df4…`) — пуши/PR/gate, t77/t70/t68/t67 и др.
- **806** (`a834c7fe…`) — исполнитель BL-048/050/049, сейчас debugger Unforgiven; ветки `806/bl-048-050`, `806/c36debug`.
- **805, 709, 709, 709** — 805 roadmap/CI/frozen-guard; 709 user-room.
- **001 / 002 / 003 / 004 / 005 / 006 / 008 / 009 / VERIFY / Харнесс / BOOST** — цепь архитектуры, стресс-тест, достоверность, реестры, research, диагностика, vision, независимая верификация, настройка харнесса, разведка.
- **MO-агенты** — 15 доменных агентов (catalog/dock/engine-v3/loop/lyrics/mode-switch/practice/session-SP/stem/sync-word/track-loader/transport/upload/usage/user-room/v3-interceptor/welcome).
- **Внешние:** lrclib.net (LRC), Genius (структура), OpenRouter (ИИ), Cloudflare Workers/KV/Pages (gateway/auth), GLM 5.3 (внешнее ревью, доступ только к публичному beLive).

## 9. ОТКРЫТО (по приоритету)

1. **GAP АЛЬТ-дефолта (§12.16)** — Karaoke `clamp`→`shift`, WagonTrain `all`→`square` отдельным коммитом; вынести тумблеры из URL в настройки сессии; тесты; новый PR. Порядок: после дебага Unforgiven.
2. **Debug Unforgiven (806 прямо сейчас)** — новая песочница показывает пустой трек; предыдущая версия и I Disappear рендерятся нормально. Гипотеза: трек/данные-specific, likely нет synced LRC; обложка `maxresdefault.jpg` + iTunes 403 — пре-существующий шум. Директива 806: `?c36debug=1`, дамп в dev console, вытащить все данные, проанализировать с Бро. Артефакт: `/home/nikit/wt-806-c36debug/src/boot/c36debug.ts` (неинвазивный хелпер, WIP, **не запушен**).
3. **t76 BL-049 governance** (open, 806) — LineLink + research-backlog + ИИ-контур. Контракт v2 есть; нужно завести задачи/провести по доске.
4. **t75 BL-048 corpus** (open, 806) — формально открыта, но стейджинг закрыт по BRIEF §12.10; сверить и закрыть/переименовать.
5. **t74 BL-050** (claimed 806), **t77 push t73** (claimed 007_c), **t72 вайринг N10** (open, ждёт GO), **t71 N10 port**, **t63 Центр_35 LRCLIB** (claimed CEO_Orch), **t39 FROZEN AB memory** (open, ждёт Бро).
6. **Фикстуры для Nirvana/Adele/Hey Jude/SoY/Despacito/Yellow/SLTS** — `[4,2]` и `[4,3,4,3]` покрыты синтетикой, живых дампов нет; перед локом подтвердить каждый размер.
7. **Пороги θ=0.8** — ровно на границе, запас ноль (loose давал 45% weakAnchor; strict 0%; решение strict=default). Калибровка на corps — вне BL-048, сделана в BL-050-full.
8. **Auth/gateway P0 (из архивного HANDOFF-CURRENT, требует сверки)** — непушенные коммиты `07a13ee` и деплой gateway; **статус «не установлено» на 15.11**, проверить перед тем как поднимать тему.
9. **Реестры отстают** — staged/untracked team-m в sandbox; сверить с живым main перед записью.

## 10. ДЕНЬГИ / ВНЕШНИЕ СИСТЕМЫ

- Балансы провайдеров **не проверялись** — «не установлено».
- Cloudflare (Workers/KV/Pages) — в бесплатных лимитах по факту нагрузки.
- OpenRouter — только через gateway (классический контур).
- Подписка/usage — не начато, отдельный агент MO-usage.
- Секреты: в хэндоф/канал/доску/буфер **только имена переменных**, не значения. История git уже чистилась (29.08); 값 ключей ротировались — детали в REGISTRY.

## 11. СЛЕДУЮЩИЙ ШАГ (конкретный)

1. **007:** прочитать §0 + BRIEF §12 + протокол v1.8; сверить git/доску; подтвердить Бро готовность.
2. **806 (уже в работе):** завершить `?c36debug=1` прогон на новой Unforgiven → выдать Бро console dump + вывод по данным → после этого принять долг АЛЬТ-дефолта (§9.1).
3. **CEO_Orch:** держать доску; после результата 806 — диспатч на фиксацию АЛЬТ (отдельная ветка от `a04006c`), затем приёмка и пуш только по слову Бро.
4. **Центры:** проверка после сборки (слово Бро уже было) — исследование не закрывать.

## 12. САМОПРОВЕРКА (живые чтения, 15.11; сверить перед действием)

| Проверка | Команда | Результат/якорь |
|---|---|---|
| main | `git log -1 --format=%h origin/main` | `a04006c` |
| BRIEF объём | `wc -c team-m/BRIEF-CENTER-BLOCKS-SEAMS.md` | 41340 B, §12 = 210–451 строка |
| BL-049 контракт | `wc -l team-m/BL-049-CONTRACT-v2.md` | 78 строк |
| c36 suite | `cd wt-806-t72 && npx vitest run src/blocks/c36` | 124/124 (на 53b4e0d); после merge — сверить заново |
| full suite | `npx vitest run` (на BL-050-ui) | 132 файла / 1456 тестов |
| types | `npm run typecheck` | 0 (на ветке 806); на sandbox — сверять |
| build | `npm run build` | exit 0, 6.1 s |
| debug WIP | `cd /home/nikit/wt-806-c36debug && git status --short` | `c36debug.ts` + 4 файла, **не запушено** |
| доска | `ChannelTasks list channel=338eb474-9414-4db5-ade2-e9e7dcdf156b` | 48 задач, t73 done/accepted; t74/t76/t77 открыты/claimed |
| агенты OpenCode | `ls .opencode/agent/*.md \| wc -l` | 29 |

---

## ПРИЛОЖЕНИЕ A · СХЕМЫ (для быстрого погружения)

### A.1 Жизнь бага Unforgiven → решение (одна нить)

```
Симптом (песочница Бро)                    BRIEF §1
   ↓ 67 маркеров vs lrclib → mismatches 0  §2  (источник чист)
   ↓ эталон Genius 12/66 vs LRC 67         §3  (склейка/разбиение строк)
   ↓ DP старты + CGP skip<0.9 + cap        §4  (механизм: шовная строка уезжает +1)
   ↓ правила A–E: 7 красных               §5  (прототип откачен)
   ↓ offline стенд blockFirstLineSync     §6  (воспроизведение 1:1)
   ↓ вопросы Центра / альтернативы A–D    §7–8
   ↓ критерии приёмки + датасет + delta   §9–11
   ↓ Центр_43.1/43.2/RUN2: 10/10 фактов   §12.1
   ↓ К1/К2/К3 коррекции                   §12.2
   ↓ BL-048 corpus → BL-050 lite/full/ui  §12.10–12.14
   ↓ АЛЬТ дефолт                          §12.15  ← GAP §12.16 (не зафиксирован)
```

### A.2 Карта фронта «подблоки» (что где лежит)

| Слой | Файл | Отвечает на вопрос |
|---|---|---|
| Корпус/калибровка | `src/blocks/c36/corpus/*`, `__tests__/bl048-guard-contract.test.ts` | «какие паттерны реально встречаются и где пороги» |
| Движок | `square-full.ts` | «на сколько юнитов резать блок и с какой уверенностью» |
| Governance | `bl049-router.ts`, `learned-splits.ts`, `ai-coach.service.ts`, `line-link.ts` | « AUTO / AI / HUMAN, и можно ли верить проеции» |
| Единый вход | `utils/subblocks.ts` | «какой список подблоков отдаём UI, не ломая legacy» |
| UI | `SubSegmentRow`, `KaraokeLyricsBoard`, `WagonTrain`, slot-matrix | «как это выглядит и где границы окна» |
| Тесты | `__tests__/bl050-full.test.ts` (21), `bl049.test.ts` (8), dumps/ | «что доказано, а что гипотеза» |

### A.3 Раскладка песочниц

| Порт | Worktree | Ветка | Статус |
|---|---|---|---|
| :3000 | `/home/nikit/wt-sandbox` | `sandbox-fixes` | занят, ветки 806 нет |
| :3001 | `/home/nikit/wt-806-t72` | `806/bl-048-050` @ `2e1ec0a` | песок BL-050-ui, URL-флаги |
| — | `/home/nikit/wt-806-c36debug` | `806/c36debug` @ `a04006c` | WIP диагностика Unforgiven |

### A.4 Схема dispatching-цепи (007.md / AGENT-EXEC-MODEL)

```
scouts (parallel, разные фронты) ─┐
   ↓ (данные «на блюдечке»)        ├→ 001 → 002 → 001 → 009 → 007(doc-reconcile) → [GO Бро] → Operator
mid-run scouts (если всплыл фронт) ┘
```
Parallel ТОЛЬКО скауты. 001/002/005/008/009/Operator — строго последовательно. Кап ретраев роли = 2 → стоп + доклад Бро.

### A.5 Мост-протокол записи в SHARED-REGISTRY

```
 team-m/SHARED-REGISTRY.md  ←──diff -q──→  /mnt/c/Users/nikit/beLive-bridge/SHARED-REGISTRY.md
        │                                             │
        └── мост новее → ЗАБРАТЬ мост в team-m ────────┘
                    ↓ идентичны
        python-insert блока в team-m → cp на мост → grep-подтверждение → git
```

---

*Хэндофф подготовил CEO_Orch 2026-11-15. Внутренний артефакт — в буфер НЕ класть. При расхождении с живым репо/доской верить живому и править этот файл.*
