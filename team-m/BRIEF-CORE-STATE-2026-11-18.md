# БРИФ-CORE-STATE · 18.11.2026

**Автор:** 806 (разведчик/упаковщик, канал `beLive-Core`, задача t1) · **Заказчик:** CEO_Orch, по слову Бро 18.11.
**Режим:** read-only разведка. git и код сверены на живом `/home/nikit/projects/beLive`, не по памяти. **НЕ пушил, НЕ коммитил в main, staged не трогал, ветки 906/t78/worktree Босса не менял.**
**Правило цифр:** под каждым фактом — команда, которой он добыт. Чего не проверил — явно «не установлено».

---

## 0. Краткий ответ (три хвоста + два уточнения)

| # | Хвост | Живое состояние 18.11 | В main? | Что делаем |
|---|---|---|---|---|
| 1 | **t78** маппинг подблоков | `43a5583`, ветка `806/subblock-map-fix`, 4 файла `+75/−4`, регресс-тест, 009 8/8 | **НЕТ** | ждём карту пушей 007_c (t2), пуш — только по прямому слову Бро |
| 2 | **906/lrc-name-split** | `9a8d934` + `d15aaa2`, 3 файла `+169/−12`, канон кнопки Lines | **НЕТ** | канон узла A и пуш — только по слову Бро; `d10e4ec` не тащим |
| 3 | **АЛЬТ-дефолт §12.16** | `kw=shift`+`wmode=square` **не зафиксированы**, дефолты `clamp`/`all` | — | фоллоу-ап: дефолты, тумблеры, тесты, URL-override; по GO |

**Два уточнения, которые важно не потерять:**

1. **«47 staged побайтово равны main» — про сравнение содержимого, не про счётчик индекса.** В момент замера индекс содержит **662** файла (51 A / 588 D / 23 M), рабочее дерево — 789 позиций + 118 untracked; но `git diff --cached origin/main --name-only` даёт **ровно 10 файлов** — именно те, что реально отличаются от main. Остальные 652 staged-записи повторяют main побайтово и являются шумом индекса (результат mass-`git add` при hotfix `b52e542`). Разгружать индекс — только по слову Босса.
2. **`d15aaa2` — второй коммит ветки 906, а не весь объём.** Сама ветка от базы `a04006c` = `9a8d934` + `d15aaa2` = 3 файла `+169/−12`. `git show d15aaa2` один даёт лишь 2 файла `+83/−10`. В t1 верна сумма по ветке, цифры сходятся.

---

## 1. База и ветки — живые SHA

```
$ cd /home/nikit/projects/beLive
$ git rev-parse --short origin/main            → b52e542
$ git show -s --format='%h %ad %s' --date=short b52e542
    b52e542 2026-11-18 Merge pull request #93 from side-chaine/hotfix/a6-team-m-untrack-2026-11-17
$ git show -s --format='%h %ad %s' --date=short a04006c
    a04006c 2026-11-15 Merge pull request #92 from side-chaine/806/bl-048-050
$ git rev-parse --short HEAD; git branch --show-current
    bb0fc37 / sandbox
```
**Факт:** `origin/main = b52e542` (PR #93 17–18.11, в основном team-m/hotfix разгрузки). Стек BL-048/050/049 вошёл в main через PR #92 `a04006c` (15.11) и остаётся базовой точкой для обеих веток. HEAD рабочего дерева — `bb0fc37` на ветке `sandbox`, это не main.

```
$ git show -s --format='%h %ad %s' --date=short 4d5e8b4
    4d5e8b4 2026-11-13 fix(lyrics): версия LRC выбирается по кластеру первого таймкода
$ git show -s --format='%h %ad %s' --date=short d10e4ec
    d10e4ec 2026-11-12 fix(lyrics): автовыбор LRC не берёт версию с другим интро
```
**Факт:** `d10e4ec` — ранняя версия того же фикса, **в main не попала** (по данным 906 она шире и частично покрыта `4d5e8b4`). `4d5e8b4` в main и содержит кластер + штраф. **`d10e4ec` в прод не тащить** — согласовано с 906 ещё в BRIEF-906 §5 Q3.

---

## 2. Хвост 1 — t78, маппинг подблоков

```
$ git rev-parse --short 806/subblock-map-fix              → 43a5583
$ git show -s --format='%h %ad %s' --date=short 43a5583
    43a5583 2026-11-16 fix(slot-matrix): t78 — единый сплиттер и -1 для активного подблока
$ git diff --numstat a04006c..43a5583
    24   2  src/slot-matrix/__tests__/slot-matrix.test.ts
    48   0  src/slot-matrix/__tests__/subblock-map-regression.test.ts
     1   1  src/slot-matrix/compute-slot-matrix.ts
     2   1  src/utils/block-utils.ts
    → 4 файла, 75 insertions, 4 deletions
$ git branch -r --contains 43a5583                        → пусто
```
**Факт:** коммит создан локально 16.11 (P0 закрыт по слову CEO_Orch), ровно **1 коммит над `a04006c`**, на **origin нет**. Ветка = `43a5583`, рабочее дерево `wt-806-mapfix` чистое (только симлинк `node_modules`). Раньше в документах значилось «3 файла +27/−4, работа только в грязном worktree» — это состояние **до** P0; оно устарело.

**Суть фикса:** единый сплиттер для сетки и активного подблока + `Math.max(-1, indexOf(...))` вместо `Math.max(0, …)` в `compute-slot-matrix.ts:110`. Регресс-тест покрывает два случая: «активная строка вне видимого подблока → `-1`, а не подсветка строки `[0]`» и расхождение сетки/индекса (`[6,3]` против `[4,5]`).

**Гейты (сняты 16.11, пересматривал 18.11 по факту — без запуска):**
- `tsc --noEmit` = 0; `vitest run src/slot-matrix src/utils/block-utils` = 4 файла / 109 тестов green — **зафиксировано 16.11** в логе моста `opencode-bridge/log/2026-11-16.md:12:55`.
- Принятый полный прогон t78 — **20 файлов / 242 теста**; гейт 009 — **8/8** (review-accepted, зафиксировано в `team-m/BRIEF-806-TO-906-FULL-CONTEXT-2026-11-16.md:25,101` и канале `#beLive-HQ`, 16.11). Повторного прогона 18.11 **не делал** — цифры исторические, не «сегодня замерено».

**Открытый риск P4 (НЕ вошёл в коммит):** `computeOffsetY(-1, 60, 52, 232) = 150` против `90` при `0` — сдвиг ровно на `slotStep` в том самом кейсе, который чинит t78. По решению CEO_Orch 16.11 P4 вынесен в отдельный шаг: тест `offsetY` + скрин в песочнице. В `43a5583` **не смешан**.

**Конфликтная карта:**
```
$ comm -12 <(git diff --name-only a04006c..43a5583 | sort) \
          <(git diff --name-only a04006c..d15aaa2 | sort)   → пусто
```
t78 ↔ 906 — **пересечений ноль**.

---

## 3. Хвост 2 — 906/lrc-name-split

```
$ git rev-parse --short 906/lrc-name-split                 → d15aaa2
$ git log --oneline a04006c..d15aaa2
    d15aaa2 test(lyrics): границы разбора имени зафиксированы тестами
    9a8d934 fix(lyrics): Lines открывается для «Artist-Title», а не только «Artist - Title»
$ git diff --numstat a04006c..d15aaa2
    108   0  src/sync/__tests__/artist-title.test.ts
     48   0  src/sync/artist-title.ts
     13  12  src/sync/components/SyncEditorPanel.tsx
    → 3 файла, 169 insertions, 12 deletions
$ git branch -r --contains d15aaa2                          → пусто
```
**Факт:** ветка собрана от `a04006c`, **2 коммита, 3 файла `+169/−12`**, на origin нет. Канон узла A (`splitArtistTitle`) и живая кнопка Lines для имён вида `Metallica-The Unforgiven II`. По прямому слову Бро ветку собирал 906 в worktree `tmp/wt-906-lrc`; канон и пуш всё ещё ждут GO.

**Что уже в main и НЕ должно тащиться повторно:**
```
$ grep -n "function parseTitleToArtistTrack\|function splitArtistTitle" \
    src/services/auto-lyrics.service.ts src/sync/artist-title.ts
    src/services/auto-lyrics.service.ts:92:export function parseTitleToArtistTrack(
    src/sync/artist-title.ts:8:export function splitArtistTitle(raw: string): { artist: string; title: string } {
```
`src/sync/artist-title.ts` **присутствует в рабочем дереве main**, но в `origin/main` его нет (пока не запушено) — это и есть сущность хвоста. Старый `parseTitleToArtistTrack` в `auto-lyrics.service.ts:92` работает в автопути и имеет отличные правила разбора — отдельная волна **t80/P3**.

**Пересечения 906 с t70-ветками:**
```
$ for b in 806/fix-lrc-picker 806/fix-lrc-picker-rebased; do \
    git diff --name-only a04006c..origin/$b | grep -c 'SyncEditorPanel.tsx'; done
    1
    1
```
Конфликт по `src/sync/components/SyncEditorPanel.tsx` — **есть**, с двумя старыми t70-ветками. Рекомендация (не решение): канон = 906, старые t70 в backlog, четвёртую ветку не создавать.

---

## 4. Хвост 3 — АЛЬТ-дефолт §12.16 не зафиксирован

```
$ grep -nE "'shift'|'clamp'|'square'|'all'" \
    src/components/KaraokeLyricsBoard.tsx src/components/WagonTrain.tsx
    src/components/KaraokeLyricsBoard.tsx:75-76   get('kw') === 'shift' ? 'shift' : 'clamp'
    src/components/WagonTrain.tsx:39-40          get('wmode') === 'square' ? 'square' : 'all'
```
**Факт:** дефолты в рабочем дереве — `clamp` и `all`. `?kw=shift` и `?wmode=square` работают **только как URL-override**. АЛЬТ выбран владельцем 15–16.11 на песочнице §12.15, но в PR #92 не вошёл — GAP §12.16 (**`team-m/BRIEF-CENTER-BLOCKS-SEAMS.md:449-451`**) **не сдвинулся**. Подтверждается и доками 906 (`BRIEF-906-LRCLIB-SUBBLOCKS-2026-11-16.md:77-81`).

**Фоллоу-ап (4 п., по GO):** перевернуть дефолты на `shift`/`square`; вынести тумблеры в Quick Toggles группа «Вид»; добавить тесты; оставить URL-флаги as override. Отдельный PR, не смешивать с t78/906.

---

## 5. Закрытые вопросы из BRIEF-906 и Center — живые подтверждения

| Вопрос | Было | Живое 18.11 | Команда |
|---|---|---|---|
| Регресс-набор физически есть? (906 §5 Q4) | «не установлено» | **ЕСТЬ**: 668 треков, 37 908 B | `wc -c src/blocks/c36/corpus/tracks.json` → 37908; `node -e "const d=require('./src/blocks/c36/corpus/tracks.json'); console.log(d.tracks?.length ?? d.length)"` → 668 |
| 47 staged побайтово равны main (906 §5 Q5) | «разгрузить индекс по слову Босса» | **уточнение см. §0.1**: индекс 662 записей, реально отличаются от main **10 файлов** | `git diff --cached origin/main --name-only \| wc -l` → 10; `git diff --cached --name-only \| wc -l` → 662 |
| GAP §12.16 сдвинулся? | «реальный и не сдвинулся» | **не сдвинулся** — `clamp`/`all` в дефолте | `grep -nE "'shift'\|'clamp'\|'square'\|'all'" …` см. §4 |
| Автовыбор версии в main (906 §3) | кластер+штраф в `4d5e8b4` | **подтверждено чтением кода**: `auto-lyrics.service.ts:1907` `fetchLrcVersions`, `:1930-1950` кластер, `:1962-1967` `driftPenalty`, `:1982` sort | `Read src/services/auto-lyrics.service.ts` — d10e4ec-specific кода в `src/` нет (grep по `src/` → 0) |
| Кнопка Lines жива в main? | 906 чинит | **в main НЕТ**, но код в рабочем дереве есть; `SyncEditorPanel.tsx` всё ещё `trackName.split(' - ')` (`:640,655`), импорта `splitArtistTitle` нет | `grep -n "splitArtistTitle\|artist-title" src/sync/components/SyncEditorPanel.tsx` → пусто |

**Три `%20`-пути (**.trim()** нет ни в одном):**
```
src/services/auto-lyrics.service.ts:1826  encodeURIComponent(artist + ' ' + track)       [под guard !artist||!track → недостижим]
src/services/auto-lyrics.service.ts:1913  encodeURIComponent(`${artist} ${title}`)        [живой, с 906]
src/blocks/c36/corpus/square-corpus.ts:182 encodeURIComponent(`${spec.artist} ${spec.track}`) [мерило корпуса 668]
```
Приоритет по 906: `1913` срочно → `corpus:182` до прогона корпуса → `1826` мёртвая правка. `.trim()` есть только в `splitArtistTitle` (`src/sync/artist-title.ts:9,12,21`) **до** энкодинга. Все три правки — под отдельные GO, в этом брифе **не применены**.

---

## 6. Чего НЕ проверял — «не установлено»

- Повторного `tsc`/`vitest`/`build` 18.11 **не запускал** — цифры 16.11 исторические. Если нужны свежие — дать команду (песочница по правилу «сначала sandbox, потом прод»).
- Реального рендера в браузере (кнопка Lines, `%20`, подсветка Outro, layout `-1`) **не делал** — Chrome DevTools/Playwright в прошлом прогоне были недоступны. Приёмка маркерами `ПР/ЦП/ДГ/СТ/ЗГ-NNN` — только с владельцем.
- Пять вопросов Центра в `BRIEF-CENTER-BLOCKS-SEAMS.md:130-142` (DP/CGP, швы, Genius vs LRC, пустой блок, ручной редактор) и незакрытые зоны `:326-330` — **решение Центра, не моё**; в этом брифе только фиксация, не ответы.
- Зону 706 (следы `d199881`, `1659a07`) и вопросы 906 к 706 — **не установлено**.
- Канон узла A и пуш — **решение Бро**; релей CEO/806 его не заменяет.

---

## 7. Связь с t2 (007_c)

Этот бриф фиксирует **состояние реализации**. Карта пушей, конфликт-строки и порядок прохода — зона **007_c / t2**, результат в `team-m/PUSH-MAP-2026-11-18.md`. Я его не дублирую и не пушу. Разделение по каналам и веткам сохраняем.

**Итог для CEO_Orch:** три хвоста живы, все в main отсутствуют, конфликт t78↔906 = 0, конфликт 906↔t70 = `SyncEditorPanel.tsx`, GAP §12.16 не закрыт, регресс-668 реально есть. Дальше — карта пушей 007_c и прямое слово Бро по канону/пушам/волнам P1–P4. 🛑 Push/commit в main **НЕ делал**.
