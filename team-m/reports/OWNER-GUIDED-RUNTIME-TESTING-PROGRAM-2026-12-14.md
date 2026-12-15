# OWNER-GUIDED RUNTIME TESTING PROGRAM · DRAFT · 2026-12-14

**Авторы:** 007 / Пич_о + 006 (по существующим протоколам 006)
**OWNER GO:** только на подготовку программы. Прогоны не выполнялись. Стенд не запускался. T3.3, Astra, Layer 0, код, конфиг, Git не трогались.
**База:** HEAD `b2c77fc` · ветка `pitch-solutions-2026-12-10` · DIRTY 453.

## 0. Статус документа

**REV 2 · каталог CEO получен 2026-12-14 через OWNER.** Сведение каталога CEO с моим прежним предложением выполнено в §7. Я не выдумываю query-параметры: `?test=TNN` не существует. Реальный подтверждённый флаг DEV V2: `?s702PitchV2=1` (`PitchTab.tsx:241`, `createPitchEngine.ts:6`; проверен OWNER по коду). Статусы доступности взяты только из `STAND-READINESS-2026-12-14.md` и не повышены.

## 1. Что взято из существующих протоколов 006

| Источник | Что взято |
|---|---|
| `team-m/reports/006-GUIDED-MECHANICS-2026-12-12/INTERACTION-PROTOCOL.md` | файловый канал INBOX/OUTBOX, одна активная задача, append-only, immutable screenshots/dom/console/steps, формат REPORT-NNN, четыре метки «Вывод/Проверено/Риск/Следующий шаг», step discipline (1 инструкция OWNER = 1 UI-действие = screenshot+DOM+console+note) |
| `006-GUIDED-MECHANICS-2026-12-12/steps/RULES.md` | подтверждённые механики UI (RULE-001…): автозапуск, Play/Pause, пауза, seek по блоку/подсегменту, loop, режимы Concert/Karaoke, Studio/Sync/Тон/DNA, док, VMix |
| `006-PHASE0D-SOURCE-CLOCK-PROOF/` | структура: PRODUCER-MAP, CLOCK-BRIDGE-PROOF, SOURCE-IDENTITY-PROOF, SEQUENCE-GENERATION-PROOF, LOSS-BOUNDARIES, NOT-VERIFIABLE-REGISTER, SHA256SUMS |
| `006-PHASE0E-RUNTIME-IDENTITY-CLOCK-PROOF/` | runtime-цепь identity, критерии достаточности клока, non-interference инструментации, NOT-VERIFIABLE-REGISTER, diagnostics/*.json |
| `006-PHASE0F-PROOF-OR-DISPROVE/` | формат FINAL-VERDICT, RAW-EVIDENCE, честные вердикты PROVEN/DISPROVEN с limitations |

Правило структуры: новый формат доказательств **не изобретается**; используется REPORT-формат 006 + RAW-EVIDENCE + SHA256SUMS + NOT-VERIFIABLE-REGISTER.

## 2. Инвентаризация маршрутов и флагов (реальные факты, не догадки)

- В материалах 006 встречается ровно один sandbox-флаг: `?s702=1` (2 вхождения). **`?test=T01…T12` не существует** и не заводится.
- Тесты выполняются UI-действиями, а не query-параметрами. Наблюдённые хосты/маршруты в шагах 006: `catalog`, `upload`, `rehearsal`, `live`, `fullscreen`, `dock`, `pitchline`, `styles`, `quest`, `billy`, `sync`.
- Внешние запросы в материалах 006 (Metallica/audioscrobbler) относятся к метаданным трека, не к тестам.
- Стенд и его ограничения на 2026-12-14: `team-m/reports/STAND-READINESS-2026-12-14.md` (NOT READY FOR LAYER 0: продуктовая сцена не монтируется, mic denied, F1-стем отсутствует, Reference скрыт clean-режимом).

## 3. Шаблон записи одного теста (обязательные поля)

```text
TEST ID:            TNN (рабочее имя до каталога CEO)
НАЗВАНИЕ:
КТО ВЫПОЛНЯЕТ:       OWNER / 006 / оба
PRECONDITION:       трек · vocals · mic · mock · код
ЧТО СНИМАЕТСЯ:       screenshot · DOM · console · network · probe JSON · transport time
АРТЕФАКТ:           путь в team-m/reports/... + SHA-256
КРИТЕРИЙ:           PROVEN / DISPROVEN / NOT-VERIFIABLE
ЗАВИСИМОСТЬ:        предыдущий тест / нет
ОГРАНИЧЕНИЕ:        почему не весь критерий
```

Запрещено: PROVEN по отсутствию ошибки; DISPROVEN по статическому коду; NOT-VERIFIABLE подменять предположением.

## 4. Категории доступности

| Категория | Что относится |
|---|---|
| **Доступно сейчас** (стенд в sandbox `?s702Test=1`) | explicit ready/error через `?pvizFix`/`?pvizSrc`, pin, WholeSong close; но Reference в clean-режиме скрыт |
| **Только с OWNER за клавиатурой** | импорт трека, вход в Репетицию, Sync/Markers, реальное воспроизведение, Fullscreen, загрузка ZIP |
| **Требует микрофона (OTP PCM)** | voice-only, split, silence → attack, mic disconnect/reconnect, rate-дрейф с живым голосом |
| **Требует тестового трека / vocals stem** | F1 ready, DEV V2 live path, PROD live path, реальные sample rates |
| **Требует T3.3** | исходный timestamp + clock domain пары ref/voice, F0 ↔ время оценки, publish → render корреляция |

## 5. Правило повторяемости

```text
Isolated-профиль НЕ durable. Каждое начало = подготовка состояния с нуля.
```

Каждая сессия начинается с: свежий профиль → dev-стенд → «Пропустить» → загрузка тестового трека → фиксация HEAD/DIRTY и SHA стенда → только затем шаг 1. Любое отклонение состояния (другой трек, другой профиль, изменённый конфиг) = новая сессия, а не продолжение.

## 6. Ограничение первой сессии

```text
Первая сессия: T01–T05 + T07, БЕЗ микрофона.
T06 / T09 / T10: отдельная сессия после базовой фиксации.
```

## 7. СВЕДЁННЫЙ КАТАЛОГ: CEO (авторитет) + прежнее предложение 007

Каталог CEO авторитетен. Колонка «прежнее предложение 007» — мой ранний мэппинг из REV 1; где он расходится, это помечено явно. **Статусы доступности не повышены** и взяты из `STAND-READINESS-2026-12-14.md`. `?test=TNN` не существует; единственный реальный флаг из этой области — `?s702PitchV2=1` (DEV V2, `PitchTab.tsx:241`, `createPitchEngine.ts:6`).

| ID | Каталог CEO | Прежнее предложение 007 | Расхождение | Кто | Precondition | Доступность сейчас |
|---|---|---|---|---|---|---|
| T01 | запуск | T01 continuous playback | CEO шире: запуск приложения, а не только непрерывное воспроизведение | OWNER + 006 | — | **PARTIAL** (boot есть; без трека только sandbox) |
| T02 | трек/stems | T06 track change (частично) | Разные предметы: у CEO импорт/стемы, у меня смена трека | OWNER + 006 | тестовый трек/ZIP | **NOT-REACHABLE** (свежий профиль без треков; импорт возможен только OWNER) |
| T03 | transport | T02 pause/resume + T03 seek fwd + T04 seek back + T05 rate | CEO объединяет четыре моих теста в один | OWNER + 006 | трек | **NOT-REACHABLE** сейчас; возможен после T02 |
| T04 | TrackMap/loop | — | В моём списке отсутствовал | OWNER + 006 | трек | **NOT-REACHABLE** |
| T05 | режимы | — | В моём списке отсутствовал | OWNER + 006 | трек | **NOT-REACHABLE** (не проверялось без трека) |
| T06 | Pitch источник/F0 | T07 reference switch + H-semantic | CEO добавляет F0-семантику; мой список ограничивался источником Reference | OWNER + 006 | vocals/фикстура | **PARTIAL** (Reference через `?pvizFix`/`?pvizSrc`; F0 без vocals/T3.3 недостижим) |
| T07 | PitchLine компакт/fullscreen | — (fullscreen был только хостом) | В моём списке отдельного теста не было | OWNER + 006 | pitch-данные | **PARTIAL** (fullscreen открывается; Reference в clean-режиме скрыт) |
| T08 | Reference/source | T07 reference switch | ID сдвинут: у CEO Reference = T08, у меня был T07 | OWNER + 006 | `?pvizFix`/`?pvizSrc` | **PARTIAL** |
| T09 | mic permission/reconnect | T08 silence→attack + T09 mic disconnect | CEO объединяет; у меня было два теста | OWNER (mic) | mic | **NOT-REACHABLE** (`NotAllowedError` в headless) |
| T10 | Clock | T10 real sample rates + T11 DEV V2 + T12 PROD (частично) | CEO охватывает клок шире: rate/sr/epoch/DEV-PROD | OWNER + 006 | трек + DEV/PROD | **NOT-VERIFIABLE** без T3.3/runtime |
| T11 | потери кадров/generation/writers | T06 track change (частично) + F-04 dead writer | CEO шире: потери и writers, не только смена трека | OWNER + 006 | трек + bridge | **RUNTIME-REQUIRED** (частично T3.3) |
| T12 | влияние диагностики на performance | — | В моём списке отсутствовал | OWNER + 006 | профилирование | **NOT-VERIFIABLE** (headless, нужен профиль) |

**Итог сведения:** совпадают по смыслу T01/T08 (с переносом ID); CEO объединяет мои T02–T05 в T03; добавляет T04, T05, T07, T12; разводит иначе T06, T09, T10, T11. Ни один мой прежний ID не считается утверждённым.

## 8. Таблица сессии 1: шаг → OWNER → 006 → 702_1 → критерий

| Шаг | Действие OWNER | Что фиксирует 006 | Что проверяет 702_1 | Критерий результата |
|---|---|---|---|---|
| S0 | Открыть isolated-профиль, поднять стенд, «Пропустить» | URL, время, версия, HEAD/DIRTY, SHA стенда | совпадение с манифестом сессии | состояние с нуля зафиксировано |
| S1 | Загрузить тестовый трек через UploadPanel (file chooser, не drag) | screenshot, DOM, console, track id | трек реально в IDB, не временный | трек готов |
| S2 | Войти в Репетицию, дождаться рейла | screenshot, DOM, console, rail state | рейл смонтирован, Reference видим или причина | сцена готова |
| T01 | Запустить приложение, «Пропустить» | URL, console, rail state | состояние с нуля | PROVEN / DISPROVEN / NOT-VERIFIABLE |
| T02 | Импортировать трек через UploadPanel | screenshot, DOM, console, track id | трек в IDB, стемы | то же |
| T03 | Play/Pause, seek вперёд, seek назад, темп +/− | позиции до/после, cursor, probe, transport vs wall | пауза стоит, resume идёт, seek согласован, темп следует | то же |
| T04 | Клик по блоку TrackMap, loop | позиция, loop-диапазон | seek к блоку, loop-wrap | то же |
| T05 | Переключить Concert/Karaoke/Rehearsal | режим, видимость UI | режимы различаются, Rehearsal возвращает UI | то же |
| T07 | PitchLine: компакт → Fullscreen → закрыть | canvas, presentationMode, viewport target | окно возвращается в practice | то же |
| S-END | Остановить, сохранить RAW | OUTBOX REPORT + SHA256SUMS | полнота артефактов | сессия закрыта |

Одна инструкция OWNER = одно UI-действие = один шаг. Failed actions остаются в evidence; silent retry запрещён.

## 9. Два решения для CEO + OWNER

### Решение 1 · Какую сессию разрешить первой

**Рекомендация 007: T01–T05 + T07, без микрофона.**
Обоснование: это базовый контур «запуск → трек → транспорт → TrackMap/loop → режимы → PitchLine», он не требует mic, а его результаты нужны как фундамент для T06/T09/T10/T11. Ограничение: T02–T05 требуют, чтобы OWNER был за клавиатурой и импортировал трек; сейчас свежий профиль пуст, поэтому без OWNER сессия даст NOT-REACHABLE.

### Решение 2 · Отдельно по mic / vocals / Reference / T3.3

```text
mic        T09 (permission/reconnect) и mic-части T06, T11
           сейчас NOT-REACHABLE: NotAllowedError в headless.
           Нужно: реальное устройство OWNER или fake-audio в тестовом браузере.
vocals     F1/F0-части T06, T10: нужен vocals stem тестового трека.
Reference  видимость Reference скрыта clean-режимом песочницы;
           ?r3=1 ранее дал пустую страницу с 145 console errors (причина не установлена).
           Нужно решение: чинить r3 или документировать sandbox-ограничение.
T3.3       T10 Clock, T11 losses/generation/writers, F0↔время:
           без инструментации не доказуемы. Отдельный OWNER GO.
```

## 10. STOP

Документ подготовлен (REV 2). Ничего не запускалось: ни тест, ни стенд, ни 006/001/002/009, ни T3.3, ни Astra. `$1.96` не тронуты. Код, конфиг и Git не менялись. Жду два решения CEO/OWNER из §9.
