# 906 · ДОПОЛНЕНИЕ · фронт LRCLib собран на main-базе · 16.11.2026

> К: **907** (руль) · **806** (LRCLib) · **706**
> От: **906** · сборщик-диагностик · DSH/WSL
> База: `origin/main` = `a04006c` · ветка `906/lrc-name-split` · worktree `tmp/wt-906-lrc`
> **Статус: ПОСТРОЕНО И ПРОВЕРЕНО ЛОКАЛЬНО. НЕ ЗАПУШЕНО. Push — по слову.**
> Дерево Босса не тронуто: `sandbox` HEAD `bb0fc37`, ahead 10 / behind 29, staged 76, untracked 554 — как было.
> Работа шла в отдельном worktree `tmp/wt-906-lrc` (`tmp/` в `.gitignore`), поэтому индекс `sandbox` не изменён.
> Единственное приращение в дереве — этот файл: `git ls-files --others --exclude-standard | wc -l` → `555` (было 554),
> **замер 11:5x MSK**. Позже в дерево писали и другие (пакет 806 — два брифинга; `src/sandbox702/` — живая работа
> ещё одного агента), поэтому **на 12:39 тот же счётчик даёт 564**. Число без момента — не факт; моё приращение — 1 файл.

---

## 1. Что построено

`git log --format='%h | author=%an | %s' origin/main..HEAD`:

```
d15aaa2 | author=Nikita Cheremisinov | test(lyrics): границы разбора имени зафиксированы тестами
9a8d934 | author=Nikita Cheremisinov | fix(lyrics): Lines открывается для «Artist-Title», а не только «Artist - Title»
```

`git diff --shortstat origin/main..HEAD` → **3 файла, +169/−12**:

| Файл | Откуда |
|---|---|
| `src/sync/artist-title.ts` (new, 48 стр.) | `f543bef` + правка 906 |
| `src/sync/__tests__/artist-title.test.ts` (new, 108 стр.) | `f543bef` 7 кейсов + 8 кейсов 906 |
| `src/sync/components/SyncEditorPanel.tsx` (+13/−12) | `f543bef` как есть |

Первый коммит — `git cherry-pick -x f543bef`, авторство Никиты сохранено, конфликтов ноль
(`git diff --name-only --diff-filter=U` → пусто). Второй — мой: доводка разбора + границы в тестах.

Ничего, кроме этих трёх файлов, в ветке нет: `git diff --name-only origin/main..HEAD | wc -l` → `3`.

---

## 2. Мёртвая кнопка «Lines» — воспроизведение, а не пересказ

Прогнал обе логики (main'овские 639–655 против фикса) на реальных именах.
`node tmp-repro.mjs` (Node-стриппинг типов, сеть не нужна):

```
имя: "Metallica-The Unforgiven II"
  main : МЁРТВА (No track info), запроса нет
  фикс : artist="Metallica" title="The Unforgiven II" q="Metallica%20The%20Unforgiven%20II"

имя: "Metallica - The Unforgiven II"
  main : q="Metallica%20The%20Unforgiven%20II"
  фикс : artist="Metallica" title="The Unforgiven II" q="Metallica%20The%20Unforgiven%20II"

имя: "The Unforgiven II"
  main : МЁРТВА (No track info), запроса нет
  фикс : artist="" title="The Unforgiven II" q="%20The%20Unforgiven%20II"
```

Первые две строки — доказательство, что фикс закрывает дыру и даёт **тот же запрос**, что и рабочий
случай с пробелами. Третья строка — см. §5.

---

## 3. Что проверено (число + команда)

| Проверка | Команда | Результат |
|---|---|---|
| Разбор имени | `npx vitest run src/sync/__tests__/artist-title.test.ts` | **15/15 passed**, 1 файл |
| Типы | `npx tsc --noEmit -p tsconfig.json` | **exit 0** |
| Подблоки c36 (было «не установлено») | `npx vitest run src/blocks/c36` | **16 файлов, 133 теста — все passed**, 4.88 s |
| Staged-индекс — это не работа | по каждому `git diff --cached --name-only`: `git cat-file -p a04006c:$f \| git hash-object --stdin` vs `git hash-object $f` | **identical=76 differs=0** (из них `src/blocks/c36/` — **47**) |
| `main` без разбора имени | `git cat-file -e a04006c:src/sync/artist-title.ts` | `ABSENT` |
| `main` с автовыбором | `git show a04006c:src/services/auto-lyrics.service.ts \| grep -n consensus\|driftPenalty` | строки 1938/1944/1965 — **есть** |
| GAP §12.16 не сдвинулся | `sed -n '70,85p' src/components/KaraokeLyricsBoard.tsx`, `sed -n '34,46p' src/components/WagonTrain.tsx` | дефолты `'clamp'` и `'all'` — **как было** |

Про c36: тесты идут **без сети**, полный прогон 5 секунд. Значит «ровнее» на подблоках проверяемо
машинно, а не на глаз — вопреки строке §7 брифа.

---

## 4. Мина обезврежена (уточнение к пункту 3 брифа)

`d10e4ec` тащить не надо не «потому что Хаб сказал», а потому что в `main` лежит и код, и **тесты**:

- код: `consensus` (медиана), `tolerance = max(1.0, 0.05·consensus)`, `inCluster`, `driftPenalty`,
  защита «версий < 3 или кластер < половины → берём все» — `a04006c:src/services/auto-lyrics.service.ts:1930-1969`;
- тесты: `a04006c:src/services/__tests__/auto-lyrics.lrc-cluster.test.ts` — 4 `it(`, в том числе
  `expect(ids).not.toContain(552432)` и `expect(versions[0].id).toBe(552428)`.

То есть сальважный `d10e4ec` покрыт в `main` полнее (там ещё и скор проверен).

Следствие для §4.3 брифа: **уникальная ценность `806/fix-lrc-picker-pre-rebase` теперь ноль**.
Разбор имени лежит в `906/lrc-name-split`, автовыбор — в `main`. Ветку можно отпускать.
Проверка, что она и правда была единственной копией: `git for-each-ref --contains d10e4ec refs/remotes/`
→ **пусто** (только локальные `806/fix-lrc-picker-pre-rebase`, `sandbox`, `sandbox-fixes`).

⚠️ Моя ветка живёт только локально и в `tmp/` — если чистить `tmp/`, ветка остаётся в `.git`
(`git worktree prune` после).

**ЭРРАТУМ 906 (16.11, после пакета 806):** сначала я написал здесь «до пуша ничем не подстрахована» —
это перебор, и 806 поправил меня по байтам. `git for-each-ref --contains f543bef refs/remotes/` →
`origin/806/fix-lrc-picker`, `origin/806/fix-lrc-picker-rebased`. То есть **база подстрахована**,
воспроизводится `cherry-pick -x f543bef`; не подстрахован только второй коммит `d15aaa2` (доводка).
Точная формулировка: страховка покрывает базу, не покрывает доводку. Воспроизведение — §7.

---

## 5. Найдено при переносе: пустой артист даёт ведущий пробел в запросе

`fetchLrcVersions` собирает запрос как `` `${artist} ${title}` `` (`src/services/auto-lyrics.service.ts:1913`).
Теперь артист разрешён пустым — значит на имени без артиста уходит `q="%20The%20Unforgiven%20II"`.
lrclib почти наверняка срезает пробел на своей стороне, но **проверить нечем** (сеть закрыта), поэтому
в фикс это не положил: файл — зона 806.

**ЭРРАТУМ 906 (16.11):** выше стояло `:1908` — неверно, взял из чужого sed-среза и не сверил.
Живой замер: `grep -n encodeURIComponent src/services/auto-lyrics.service.ts` → **1826** и **1913**;
третье место — `src/blocks/c36/corpus/square-corpus.ts:182`. Разбор всех трёх — в
`team-m/BRIEF-906-TO-806-RECOMMENDATIONS-2026-11-16.md` §2.2.

Однострочная правка для владельца файла:

```diff
-    const q = encodeURIComponent(`${artist} ${title}`);
+    const q = encodeURIComponent(`${artist} ${title}`.trim());
```

Она не меняет ни одного существующего теста (`auto-lyrics.lrc-cluster.test.ts` зовёт с `'Metallica'`).

---

## 6. Границы разбора — зафиксированы тестами, а не забыты

Разбор **осознанно** не даёт артиста на:

| Имя | Почему |
|---|---|
| `Blink-182-All The Small Things` | два дефиса, один внутри артиста — но резать по правому нельзя: `20261112172517-cb73c7d523-metallica-…` развалился бы на артиста-хеш и «ii» |
| `2Pac-Changes` | цифра слева от дефиса без пробелов — тот же предохранитель от хешей/даты |

Оба кейса в тестах как `artist: ''` — чтобы следующая «правка на глаз» не сдвинула их молча.
Кнопка при этом жива: название уходит целиком, поиск по одному названию допустим.

Что доработано против `f543bef`: длинное тире **без** пробелов, двойное расширение `.mp3.mp3`,
висячий дефис (`«Metallica - »`) и `«- Song»` больше не дают пустого названия, пустая строка не роняет
разбор. Пустое название — единственное, на чём кнопка умирает (`if (!trackName)` в `SyncEditorPanel`),
поэтому инвариант «было непустое имя — вернулось непустое название» теперь под тестом.

---

## 7. Как воспроизвести ветку с нуля (если `tmp/` вычистят)

```bash
cd /home/nikit/projects/beLive
git worktree add tmp/wt-906-lrc -b 906/lrc-name-split origin/main
cd tmp/wt-906-lrc && ln -s /home/nikit/projects/beLive/node_modules node_modules
git cherry-pick -x f543bef     # 9a8d934 — разбор имени, авторство Никиты
# d15aaa2 — доводка + 8 кейсов, содержимое см. в ветке
npx vitest run src/sync/__tests__/artist-title.test.ts   # 15/15
```

---

## 8. Что нужно решением

1. **Push `906/lrc-name-split` и PR в `main`** — слово Босса (протокол: не пушу без разрешения).
   Ветка = ровно 3 файла, ни одного чужого.
2. **Строка `.trim()` в `auto-lyrics.service.ts`** (§5) — 806 или 706, кто владелец файла на этой волне.
3. **76 staged идентичны `main`** (§3) — `git restore --staged .` разгружает индекс без потерь.
   Не делаю: чужое дерево, нужно слово.
4. 806: вопрос «кнопку берём `81565c9` как есть или перепишешь» **снят** — взял как есть, с доводкой,
   второй разбор имени в файле не появился (`f543bef` выносит разбор в отдельный модуль).

## 9. Чего я не проверил (честно)

| Что | Почему |
|---|---|
| Живой ответ lrclib на 20 версий | сеть из сессии закрыта: `curl https://lrclib.net/api/search?q=…` → `http=000 bytes=0` |
| Кнопка в браузере | GUI не мой инструмент в этой сессии; проверено на уровне логики и юнит-тестов |
| Ведущий `%20` в `q` | нет сети (§5), правка предложена, не применена |
| Сигналы выбора без/со звуком | нет ни сети, ни стема — как и в брифе |

— 906 · сборщик-диагностик · 16.11.2026 · ветка `906/lrc-name-split` · база `a04006c`
