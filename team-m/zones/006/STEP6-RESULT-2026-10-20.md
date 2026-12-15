# STEP 6 · REFERENCE LEFT RAIL · 2026-10-20

Левая колонка приведена к канону reference: **ШТАБ 17 + поиск + 2 staff + «АКТИВНЫЕ ЗАДАЧИ · 3» + 3 task-card**.
Каталог MO (`live`/`formed`/`new`) убран из постоянного rail — появляется только под поиском.

## Файлы (только разрешённые)

```text
src/panels/AgentNavigator.tsx   EDIT
src/styles/pulse-skin.css       EDIT
```

TopBar / RoadmapStrip / CenterStage / StepsPanel / AppShell, данные назначений и fixture — не тронуты.

## Проверки

```text
npm run typecheck   exit 0
npm run build       exit 0
```

Build печатает css-warning `Unexpected "}"` — он **до шага** (`src/styles/skeleton.css:36`, лишняя `}`; файл вне разрешённого списка).
Баланс скобок в `pulse-skin.css` после правок: 462/462.

### DOM-боксы · 1672×941 (`?fixture=reference`, chromium 1243, --no-sandbox, wait 2500ms)

```text
left     x16   y92   w300  h833    ✓
roadmap  x334  y92   w1312 h106    ✓
center   x334  y214  w940  h711    ✓
right    x1290 y214  w356  h711    ✓
doc      scrollW 1672 = clientW · scrollH 941 = clientH   → overflow none ✓
```

### Содержимое левого rail (пустой search)

```text
.an-head                 «ШТАБ 17»              ✓ (содержит ШТАБ и 17)
.an-q placeholder        «Поиск агентов...»    ✓
.an-group.staff rows     2                      ✓ (.an-gname скрыт — display:none)
.an-active               есть                   ✓
.an-task-card            3                      ✓
titles    B08 · fix · B08 · markers · MO-release          ✓
states    Работает · Ждёт проверки · Блокер                ✓
pct       65% · 0% · 0%                                   ✓
.an-group всего          1 (только staff)                  ✓
MO live/formed/new       0 при пустом search                ✓
.an scrollHeight 831 = clientHeight 831 → скролла нет      ✓
```

### Search check

```text
ввод «MO»   → группы: ШТАБ, MO · live, MO · formed, MO · new  (4)  ✓
очистка     → группы: ШТАБ                                        (1)  ✓
```

### Fixture-факты (не изменились)

```text
?fixture=reference : .report-card 1 · .report-row 4 · .agent-sub «Свободен»  ✓
normal live        : 3 карточки с живыми данными
                     «B08 · боевая фиксация (Ф0)» / БРИФИНГ / 0%
                     «B08 · маркеры: статус P0» / БРИФИНГ / 0%
                     «MO-release · первый аудит контура» / БРИФИНГ / 0%
                     fixture-подписей нет · pageerror 0  ✓
клик по карточке    → openTab(a.agents[0]): центр 003_Dock → MO-sync-word  ✓
```

Live-вьюпорты (дополнительно): 1920 → left 300×833 · 1440 → 260×792 · 1280 → 260×692;
скролла rail нет, doc overflow = 0, карточки не переполняются.

## Screenshot

```text
team-m/zones/006/artifacts/reference-left-1672x941.png   1672×941
team-m/zones/006/artifacts/step6-left-measure.json      сырые замеры
```

## Deviations — честно

1. **Старый блок «АКТИВНЫЕ · <назначение>» (3 × `an-group.active`) убран из рендера** и заменён
   карточками «АКТИВНЫЕ ЗАДАЧИ». Отдельным пунктом пак этого не перечислял, но канон
   («reference left = ШТАБ 17 + search + 2 staff + АКТИВНЫЕ ЗАДАЧИ · 3 + 3 task-card») перечисляет
   содержимое rail исчерпывающе, а собственный гейт пака «scrollHeight ≤ clientHeight» со старыми
   группами не проходит: 831 → 913px. Старые группы были второй копией тех же трёх назначений.
   Вычисления `activeRows`/`groups`/`rows`, лампы, сессии и `openTab` — не тронуты.
2. **Счётчик записан как `.an-head .an-count`**, а не `.an-count`: в файле есть более специфичное
   правило `.an-head .an-count { color: var(--acc) }`, буквальное `.an-count` его не перебьёт.
   Намерение пака (11px, `--mut`) выполнено.
3. **Добавлено `.an-q::placeholder { color: var(--mut); opacity: 1; }`** — в скине нет правила для
   placeholder, иначе на тёмном фоне он не виден (пункт B.3 «placeholder visible»).
4. **Поиск остался в одной строке с «ШТАБ 17»** (текущая раскладка `.an-head`); reference рисует
   поиск отдельной строкой, но пак не просил менять раскладку head, а A.8 запрещает трогать разметку.
5. **Наблюдение, не чинил (вне области):** label строки staff уезжает в «00…» — колонка `1fr`
   сжата пилюлей статуса. Это следствие `padding: 16px` и снятой рамки staff из пака при
   существующей разметке `an-row` (A.8: staff rows не трогать).
6. Pre-existing css-warning в build (`skeleton.css:36`) — до шага, вне разрешённых файлов.
7. **Коммит не делал** (HEAD = `c7de30e`, всё в рабочем дереве).

## Одно предложение

Постоянный rail теперь отвечает на один вопрос — «кто занят», а не на семнадцать: 17 контактов
живут под поиском, три активные задачи видны сразу и помещаются в 833px без скролла.
