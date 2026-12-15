# 806 → Гвен (Центр_43/43.1/43.2) · FACTS · Unforgiven / подблоки / LRC · 2026-11-21

**Статус:** ИССЛЕДОВАНИЕ (переподтверждено словом Бро 21.11). Приёмки нет, комбинации не закрываются — прорабатываем по мере использования механизма.
**Режим владельца:** реализация остаётся в статусе исследования; система реагирует и оптимизируется по получаемым данным — треков миллиарды, все сразу не учесть. Поэтому пакет даёт факты и замеры, а не «акт приёмки»; закрываем только то, что подтверждено живым треком, остальное открытым списком.
**Канон-снапшот (на момент пакета 11:40):** `origin/main = c0e1f88` (Merge PR #96), `worktree /home/nikit/wt-806-canon-c0e1f88`, `git status` чистый (кроме симлинка `node_modules`). 🔴 Актуализация 21.11: после PR #97 `origin/main = 4d02283` (мерж waves 0/1/2).
**Замер в этом прогоне:** `tsc = 0`; `vitest = 136 файлов / 1474 теста` — зелёное (замер этого же прогона; в этом ходе не перепрогонял).
**Дисциплина факта:** [ЗАМЕР] = прогнал живо; [КОД] = прочитал канон `file:line`; [ДАМП] = прислал владелец с `app.mybelive.com`; [ГИПОТЕЗА] = логическое следствие, кодом не подтверждено; [НЕ ПРОВЕРЯЛ] = честно открыто.

---

## 0. Что откуда

| Источник | Что дал |
|---|---|
| [КОД] `c0e1f88` | `square-full.ts`, `block-utils.ts`, `subblocks.ts`, `WagonTrain.tsx`, `SubSegmentRow.tsx`, `compute-slot-matrix.ts`, `slot-matrix.utils.ts`, `use-slot-matrix.ts` |
| [ЗАМЕР] vitest на каноне | точные `units` и веса по реальным маркерам (реконструкция строк сошлась с дампом `MATCH`) |
| [ДАМП] владелец | 6 блоков / 57 строк / 57 маркеров; полный массив `MT`; Genius-структура первого Unforgiven |
| [ДОК] ревью Гвен 18.11 v2 | 7 расхождений M1–M7, усиления S1–S12 — материал для скрытой сверки §6 |

Ни один файл канона не изменён. Временный research-тест удалён, worktree чистый.

---

## 1. Механизм A→G (контур, по которому идёт трек)

```text
имя файла
  [A] splitArtistTitle / parseTitleToArtistTrack   — ДВА парсера в проде (t80 не слит)
  [B] q = encodeURIComponent
  [C] LRCLib → 20 версий → кластер/consensus (F0)
  [D] c36-гейт → SquareFullResult {mode, units, roman, conf, tRatio, groupSize, copies, guard}
  [E] BL-049 router (effConf = result.conf) → auto | ai | human
  [F] subBlocksOf / createSubBlocksSmart(source, lines, maxLines=6) → SubBlock[]
  [G] getActiveSubBlockIndex → подсветка строки + ширина пилюли (WagonTrain → SubSegmentRow)
```

Ключевые файлы:
- `src/blocks/c36/square-full.ts:324` `splitSquareFull` — first-match: unison → exact → rondo → near → anaphora → fallback.
- `src/blocks/c36/square-full.ts:431` `createSubBlocksFull` — `units` из `splitSquareFull` уходят в `createSubBlocks(..., forcedSplit=result.units)`.
- `src/utils/block-utils.ts:371` `createSubBlocks` — при валидном `forcedSplit` он подавляет и balanced, и echo.
- `src/utils/subblocks.ts:82` `subBlockWeights` — вес = время до первой строки следующего подблока; у последнего — до `blockEndLine`; если хотя бы одно `null` → **весь массив null**.
- `src/components/WagonTrain.tsx:313` — один расчёт `createSubBlocksSmart(block, lines, MAX_SUB_BLOCK_LINES)` на вагон; `:322` при `widthMode==='square' && square.mode==='fallback'` веса принудительно `null`.
- `src/components/SubSegmentRow.tsx:55,68` — `byTime = все веса > 0`; `flex = byTime ? weights[si] : sub.lineIndices.length`.
- `src/utils/block-utils.ts:5-21` `getActiveBlock` — first-match по `lineIndices.includes`, затем fallback на блок с максимальным `maxLine < lineIndex`.

---

## 2. [ДАМП] Живой прод-срез (app.mybelive.com, первый Unforgiven)

blocks **6**, lines **57**, markers **57**.

| # | Блок | lineIndices | n | first | last | last+1 |
|---|---|---|---:|---:|---:|---:|
| 0 | Verse 1 | 0–10 | 11 | 55.45 | 91.00 | 97.34 |
| 1 | Chorus 1 | 11–18 | 8 | 97.34 | 121.78 | 130.78 |
| 2 | Verse 2 | 19–29 | 11 | 130.78 | 167.31 | 173.23 |
| 3 | **Chorus 2** | 30–37 | 8 | 173.23 | 197.54 | **272.80** |
| 4 | **Chorus 3** | **38–48, 50** | 12 | 272.80 | 331.75 | 341.89 |
| 5 | **Outro** | **49, 51–56** | 7 | 327.77 | 373.46 | **null** |

🔴 **Интерливинг (главная находка):** Chorus 3 держит индекс **50**, Outro держит **49**. Диапазоны `38..50` и `49..56` из дампа — это `min..max`, а не сплошные интервалы. Реконструкция строк с такими дырами сошлась с прод-текстом **байт-в-байт** (`RECON Chorus 3: MATCH`, `RECON Outro: MATCH`).

Полный массив маркеров (lineIndex → sec), [ДАМП]:

```text
[[0,55.45],[1,58.76],[2,61.94],[3,65.37],[4,68.79],[5,72.34],[6,75.77],[7,79.16],
 [8,84.19],[9,87.56],[10,91],[11,97.34],[12,101.13],[13,104.19],[14,108.32],[15,111.33],
 [16,115.09],[17,118.08],[18,121.78],[19,130.78],[20,134.08],[21,137.32],[22,140.98],
 [23,144.45],[24,147.81],[25,151.36],[26,154.56],[27,160.38],[28,163.8],[29,167.31],
 [30,173.23],[31,176.92],[32,180.26],[33,184.16],[34,187.32],[35,190.92],[36,193.84],
 [37,197.54],[38,272.8],[39,276.57],[40,279.9],[41,283.66],[42,286.69],[43,290.6],
 [44,293.53],[45,297.31],[46,301.7],[47,314.41],[48,318.2],[49,327.77],[50,331.75],
 [51,341.89],[52,345.88],[53,355.62],[54,359.49],[55,369.43],[56,373.46]]
```

Genius-структура (ожидание), [ДАМП]: Instrumental Intro · Verse 1 (**9**) · Chorus (8) · Verse 2 (**7**) · Chorus (8) · Guitar Solo · Chorus (8 + "Woah-oh, woah") · Outro (9). Прод дал 6 блоков, но уже по LRC-сегментам: Verse 1 = **11**, Chorus = 8, Verse 2 = **11**, Chorus = 8, Chorus 3 = **12**, Outro = **7**. Вступление/соло не получили отдельных блоков, последний Chorus и Outro переплелись. Счётчики Genius и LRC **не совпадают уже в Verse 1/2** — см. §2.1.

---

### 2.1 [ДАМП] Дословный Genius-текст и построчное сопоставление с нашим выводом

Владелец прислал полный текст Genius первого Unforgiven. Привожу **дословно** — это тот самый конкретный пример, на котором можно сверить грамматику S1 с нашим прод-выводом.

```text
[Instrumental Intro]

[Verse 1]
New blood joins this earth and quickly he's subdued
Through constant pained disgrace
The young boy learns their rules
With time, the child draws in
This whipping boy done wrong
Deprived of all his thoughts
The young man struggles on and on, he's known
Ooh, a vow onto his own, that never from this day
His will they'll take away, yeah

[Chorus]
What I've felt, what I've known
Never shined through in what I've shown
Never be, never see
Won't see what might have been
What I've felt, what I've known
Never shined through in what I've shown
Never free, never me
So I dub thee unforgiven

[Verse 2]
They dedicate their lives to running all of his
He tries to please them all, this bitter man he is
Throughout his life the same, he's battled constantly
This fight he cannot win
A tired man they see no longer cares
The old man then prepares to die regretfully
That old man here is me, yeah

[Chorus]
What I've felt, what I've known
Never shined through in what I've shown
Never be, never see
Won't see what might have been
What I've felt, what I've known
Never shined through in what I've shown
Never free, never me
So I dub thee unforgiven

[Guitar Solo]

[Chorus]
What I've felt, what I've known
Never shined through in what I've shown
Never be, never see
Won't see what might have been
What I've felt, what I've known
Never shined through in what I've shown
Never free, never me
So I dub thee unforgiven
Woah-oh, woah

[Outro]
Never free, never me
So I dub thee unforgiven
You labeled me, I'll label you
So I dub thee unforgiven
Never free, never me
So I dub thee unforgiven
You labeled me, I'll label you
So I dub thee unforgiven
Never free, never me
```

Сводная таблица «Genius → прод», [ДАМП] + [ЗАМЕР]:

| Genius-секция | строк в Genius | прод-блок | LRC-сегментов | Что произошло |
|---|---:|---|---:|---|
| Instrumental Intro | 0 | — | 0 | Блока нет; пустота 0→55.45 с не стала блоком |
| Verse 1 | 9 | 0:Verse 1 | 11 | LRC режет 2 длинные строки: `New blood…` → 0,1; `Ooh, a vow…` → 8,9 |
| Chorus 1 | 8 | 1:Chorus 1 | 8 | **1:1, единственная чистая секция** → эталон 42/58 % |
| Verse 2 | 7 | 2:Verse 2 | 11 | LRC режет почти каждую длинную строку → 7→11 |
| Guitar Solo | 0 | — | 0 | Блока нет; зазор 75.26 с уехал в вес Chorus 2 / II |
| Chorus 2 | 8 | 3:Chorus 2 | 8 | 1:1 по тексту, но последний вес раздут соло до 85.48 с |
| Chorus 3 | 9 | 4:Chorus 3 | 12 | 8 + междометие; Genius `Woah-oh, woah` vs LRC `Oh-ooh-oh`, плюс 3 хвостовых сегмента |
| Outro | 9 | 5:Outro | 7 | **И count, и порядок расходятся**: Genius начинается `Never free, never me`, прод — `You labeled me, I'll label you` |

Построчный микро-срез интерливинга (байт-в-байт реконструкция по дампу `MT` сошлась `MATCH`), [ЗАМЕР]:

| LRC idx | sec | текст | Genius-источник | прод-блок |
|---:|---:|---|---|---|
| 38 | 272.80 | What I've felt, what I've known | Chorus 3 · 1 | Chorus 3 / I |
| 39 | 276.57 | Never shined through in what I've shown | Chorus 3 · 2 | Chorus 3 / I |
| 40 | 279.90 | Never be, never see | Chorus 3 · 3 | Chorus 3 / I |
| 41 | 283.66 | Won't see what might have been | Chorus 3 · 4 | Chorus 3 / I |
| 42 | 286.69 | What I've felt, what I've known | Chorus 3 · 5 | Chorus 3 / II |
| 43 | 290.60 | Never shined through in what I've shown | Chorus 3 · 6 | Chorus 3 / II |
| 44 | 293.53 | Never free, never me | Chorus 3 · 7 | Chorus 3 / II |
| 45 | 297.31 | So I dub thee unforgiven | Chorus 3 · 8 | Chorus 3 / II |
| 46 | 301.70 | Oh-ooh-oh | Chorus 3 · междометие (в Genius иная лексика) | Chorus 3 / III |
| 47 | 314.41 | Never free, never me | Chorus 3 · хвост 1 | Chorus 3 / III |
| 48 | 318.20 | So I dub thee unforgiven | Chorus 3 · хвост 2 | Chorus 3 / III |
| **49** | 327.77 | You labeled me, I'll label you | Outro · 3 | **Outro / I** |
| **50** | 331.75 | So I dub thee unforgiven | Chorus 3 · хвост 3 | **Chorus 3 / III** |
| 51 | 341.89 | Never free, never me | Outro · 1 | Outro / I |
| 52 | 345.88 | So I dub thee unforgiven | Outro · 2 | Outro / I |
| 53 | 355.62 | You labeled me, I'll label you | Outro · 6 | Outro / II |
| 54 | 359.49 | So I dub thee unforgiven | Outro · 7 | Outro / II |
| 55 | 369.43 | Never free, never me | Outro · 8 | Outro / II |
| 56 | 373.46 | So I dub thee unforgiven | Outro · 9 | Outro / II |

Четыре следствия для research Гвен ([ДАМП] + [ЗАМЕР], не гипотеза):

1. **Genius ≠ LRC до всяких квадратов.** Verse 1 9→11, Verse 2 7→11, Chorus 3 9→12, Outro 9→7. Критерий «9 из 10» и corpus считались по LRC, не по Genius — подмена источника меняет базу.
2. **Единственная секция 1:1 — Chorus 1**, и именно она даёт эталонные 42/58 %. Все остальные «припевы» расходятся хвостом или разрывом.
3. **Междометие расходится лексически:** Genius `Woah-oh, woah` vs LRC `Oh-ooh-oh` (idx 46). exact/near-поезд рвётся не только на интерливинге, но и на транскрипции — это объясняет `conf=0` даже там, где текст «почти квадрат».
4. **Outro расходится и по числу, и по порядку** (Genius 1–2 = `Never free / So I dub`, прод 49 = `You labeled me`). Дополнительный аргумент к S12 (асимметричное дробление) и к T3 в TASK.

---

## 3. [ЗАМЕР] Точные подблоки и веса (реальные канон-функции, maxLines=6)

Прогнал `createSubBlocksSmart` + `subBlockWeights` на этих маркерах. Реконструкция строк сверена с дампом.

| Блок | mode / units / conf | Пилюля | lineIndices | first → вес → end | Доля |
|---|---|---|---|---|---|
| Verse 1 | fallback `[4,4,3]` conf=0 | I / II / III | 0-3 / 4-7 / 8-10 | 13.34 / 15.40 / 13.15 | 32/37/31 % — норма |
| Chorus 1 | fallback `[4,4]` conf=0 | I / II | 11-14 / 15-18 | 13.99 / 19.45 | 42/58 % — эталон |
| Verse 2 | fallback `[4,4,3]` conf=0 | I / II / III | 19-22 / 23-26 / 27-29 | 13.67 / 15.93 / 12.85 | 32/37/30 % — норма |
| **Chorus 2** | fallback `[4,4]` conf=0 | I / **II** | 30-33 / 34-37 | 14.09 / **85.48** | 14/**86** % 🔴 |
| **Chorus 3** | fallback `[4,4,4]` conf=0 | I / II / **III** | 38-41 / 42-45 / **46,47,48,50** | 13.89 / 15.01 / **40.19** | 20/22/**58** % 🔴 |
| **Outro** | fallback `[3,4]` conf=0 | I / II | **49,51,52** / 53-56 | **NULL → счёт строк** | 43/57 % (по времени 61/39) 🔴 |

**Все шесть блоков — `mode=fallback, conf=0`.** Ни один Chorus не распознан как квадрат. Причина [КОД + ЗАМЕР]: в LRC-домене первые 4 строки Chorus = `What I've felt / Never shined / Never be / Won't see`, вторые 4 = `What I've felt / Never shined / Never free / So I dub` — exact поезд рвётся на 3-й строке; near при θ=0.8 даёт sim=0.5; anaphora не проходит гвард; значит fallback.

---

## 4. Четыре корневые причины (под жалобы владельца)

1. **«Огромная последняя пилюля» Chorus 2.** `blockEndLine = lastLine` (`WagonTrain.tsx:317`), `lastLine+1 = 38` → маркер 272.8. Последняя строка блока (37) — 197.54. Гитарное соло **197.54→272.8 = 75.26 с** целиком уходит в вес пилюли II → 85.48 с против 14.09 с. `SubSegmentRow.tsx:68` рисует 86 %.

2. **«Прыжок с блока на блок в середине и обратно».** Интерливинг 49/50: хронология `48(318.2) Chorus 3 → 49(327.77) Outro → 50(331.75) Chorus 3 → 51(341.89) Outro`. `getActiveBlock()` first-match на 49 отдаёт Outro, на 50 — обратно Chorus 3. Это дефект **блок-аттрибуции**, не подблоков.

3. **«Почему скукожился первый подблок» Chorus 3.** Третий подблок тянется до 341.89 с — это маркер первой строки **Outro**, потому что endpoint `lastLine+1 = 51`. Плюс пауза 301.7→314.41 = **12.71 с** («Oh-ooh-oh»). Итого III = 40.19 с, а I+II вместе 28.9 с → первые две пилюли сжаты до 20/22 %. В Chorus 1 тот же текст, но два подблока и без провала → 42/58 %.

4. **Outro без весов.** `lastLine+1 = 57`, маркера нет → `subBlockWeights` возвращает все null → `byTime=false` → ширина по числу строк `[3,4]`. По времени же first(49)=327.77 → next(53)=355.62 = **27.85 с**, II = 355.62→373.46 = 17.84 с: первый подблок нарисован короче, хотя он длиннее. Дополнительно при `wmode=square` (`WagonTrain.tsx:322`) все fallback-блоки теряют временные веса — этим объясняется, почему square «выглядит лучше» дефолта.

---

## 5. [ЗАМЕР] подтверждения/опровержения гипотез Гвен M1–M7 живым кодом

| # | Гипотеза Гвен (18.11, она код не читала) | Мой живой замер |
|---|---|---|
| **M1** | эксклюзивный `mode`, нет аккумуляции юнитов | ✅ **ПОДТВЕРЖДЕНО.** `splitSquareFull:324` — один проход first-match, `SquareFullResult` один `mode`, `units` из одного `Train`. Композиций нет. |
| **M2** | кап на данных (4 юнита), не на показе | ✅ **ПОДТВЕРЖДЕНО.** `checkGuards:303` `units.length > MAX_UNITS(4)` → `roman-cap` → `build` возвращает `null` → fallback. Структура теряется. |
| **M3** | рендер-гвард вето structural | ✅ **ПОДТВЕРЖДЕНО.** `STRUCTURAL_FONT_JUMP_MAX = 1.25` (`square-full.ts:47`); `checkGuards:307-312`: `[6,2]`=1.2 проходит, `[2,8]`=1.6 отбивается. Приоритет инвертирован. |
| **M4** | GGG-collapse безусловный, хвост теряется | ✅ **ПОДТВЕРЖДЕНО.** `square-full.ts:359-365`: `if (train.copies >= GGG_K_COLLAPSE(3)) { collapsed=[n] ... }` — хвост не сохраняется. |
| **M5** | near-train g=2 математически мёртв | ✅ **ПОДТВЕРЖДЕНО.** `nearTrain:169-170`: `minExact(2)=floor(2/2)+1=2` → обе строки должны быть exact; при exact=2 это уже exact-train. Строгое большинство для g=2 = «все». |
| **M6** | детект по LRC, а не по логике | ⚠️ **ЧАСТИЧНО.** `createSubBlocksSmart:51-53` проверяет `logicalLines`+`logicalToLrc`; при их отсутствии идёт LRC-домен. В проде Unforgiven логических строк нет (дамп из legacy `lineIndices`), значит детект шёл по LRC. Поле существует, но в этом треке не заполнено. Асимметричное дробление копий остаётся открытым классом (S12 Гвен). |
| **M7** | мислейбл приёмки I Disappear Verse 3 vs Chorus 1 | ❔ **[НЕ ПРОВЕРЯЛ]** путь фикстуры/индекс блока не установлены. Нужен Concrete path от владельца или 906. |

**P4 (вопрос 4 Гвен):** [ЗАМЕР] `computeOffsetY(-1, 60, 52, 232) = 150`, `computeOffsetY(0, …) = 90` — ровно `slotStep` сдвига. [КОД] `slot-matrix.utils.ts:84` `const activeSlotY = activeSlotIndex * slotStep;` без guard. `compute-slot-matrix.ts:196` передаёт `activeSlotIndex` без `Math.max(0, …)`. Локальный коммит `c5a5315` с guard **не влит** в канон. Гвен права: это тот же дефект контракта `−1`, что и t78.

---

## 6. [ЗАМЕР] материалы под усиления Гвен S2/S5/S12

- **S2 (таймкод-валидатор периодичности):** Chorus 2 копии `I 173.23→187.32 = 14.09 с`, `II 187.32→197.54 = 10.22 с` по тексту, но вес II раздут до 85.48 с из-за соло. Текст и время —Independent свидетели; текст здесь «квадрат», время кричит об инструменте.
- **S5 (дыхательная пауза):** границы блоков совпадают с локальными максимумами LRC-зазора: `37→38 = 75.26 с` (Guitar Solo), `46→47 = 12.71 с` (Oh-ooh-oh), `10→11 = 6.34 с`, `18→19 = 9.00 с`. Это дешёвый текст-независимый валидатор границы.
- **S12 (асимметричное дробление):** интерливинг 49/50 — живой пример, где LRC-порядок и блок-аттрибуция расходятся. Копия кода `lineIndices` не сплошные.

---

## 7. Что НЕ установлено (честно)

- M7 — путь фикстуры I Disappear `[6,4]`, индекс блока. [НЕ ПРОВЕРЯЛ]
- Причина, по которой `getActiveBlock` получил именно такой интерливинг 49/50 (генератор блоков / линейная сегментация), — [НЕ ПРОВЕРЯЛ]. Нужен отдельный разбор блок-аттрибуции.
- Как поведёт себя движок на вариации Chorus 1↔2 с θ=0.8 и `strictAnchor=true` на OTHER-треках — [ГИПОТЕЗА]. Нужна матрица сценариев.
- `[C36DEBUG]` на проде нет; диагностика жива только локально под флагом.
- Прогон `tsc/vitest/build` после гипотетических правок — не делался (пакет исследовательский, код не тронут).

---

## 8. Воспроизведение [ЗАМЕР]

```bash
git -C /home/nikit/wt-806-canon-c0e1f88 rev-parse --short HEAD   # c0e1f88
# точный расчёт: временный vitest-тест в src/blocks/c36/__tests__/ (удалён после замера)
# импорт: createSubBlocksSmart, subBlockWeights из src/utils/subblocks.ts
# вход: MT выше + реконструкция 57 строк + lineIndices из §2
# maxLines = 6; blockEndLine = lastLine + 1
```

Команды чтения: `grep -n "function splitSquareFull\|function nearTrain\|function checkGuards" src/blocks/c36/square-full.ts`, `grep -n "subBlockWeights\|getActiveSubBlockIndex" src/utils/{subblocks,block-utils}.ts`.

---

Пакет готовит **806** (разведка/упаковка, код не пишет, пуш только по прямому GO Бро). Рядом — `GWEN43-806-UNFORGIVEN-TASK-2026-11-21.md` с задачей и формой ответа.
