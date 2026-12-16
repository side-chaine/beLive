# 702_1 · НЕЗАВИСИМЫЙ VERIFY · PROBE-006 POSTFIX (Voice) · 2026-12-16

**От:** 702_1 · **Кому:** 007 (далее OWNER/CEO), копия 006
**Режим:** READ-ONLY. Код/конфиги/Git/runtime не запускались и не менялись; сверка по файлам, JSON, коду и скриншотам (не по выводам 006).
**Объект verify:** `team-m/reports/voice-fix/PROBE-006-POSTFIX-2026-12-16.md` (88 строк, SHA `84db2093e6c08214e61126ec5a75a3789d240b303b8ee3794e38483df1c96d5d`) + `.json` (SHA `94e30d8ab98bdb23…`); скриншоты `team-m/reports/voice-fix/probe-postfix-2026-12-16/` (8 шт.).
**База сравнения (PRE):** `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` (`1533e7ff…`) + `.json` (`9f4e03d9…`).
**Дерево на момент сверки:** HEAD `37f324059dd51200e5c0fd7bff9b0ad76692be74`, DIRTY 464, `src/` porcelain 81; golden #1 / rev 3.4 не тронуты.

---

## 1. TREE-ID, целостность, входы

| Проверка | Результат 702_1 |
|---|---|
| HEAD / DIRTY / `src` porcelain | `37f3240` / 464 / **81** — совпало с JSON; JSON: before 81 = after 81 |
| `PitchCanvas.tsx` | `de88c6ddd3ebc6cd…` — совпало с JSON и заявленным |
| `core.ts` | `9606ec37b34b42c2…` — совпало |
| `notes-render.ts` | `0509f2441803e84c…` — совпало |
| `notes.ts` | `63c1b62ac3176054…` — совпало |
| `voice-render-contract.test.ts` | `60b4556d32428faf…` — совпало |
| `accept11-axis-independence.test.ts` | `56892d34f9819896…` — совпало |
| **Golden 11 модулей** | Пересчитал sha256 11 файлов vs `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource` → **11/11 OK** (в т.ч. `config.ts` = `src/sandbox702/pitch/config.ts` `2723a912…`) |
| Скриншоты 8/8 | Все 8 sha256 совпали с `json.screenshots.sha256` |
| Отчёт / JSON SHA | `84db2093…` / `94e30d8a…` — совпали с входом 007 |
| PRE ↔ POST буфер | voice **1313 / 583 / 730**, ref **834 / 773**, span 0.37–56.25 / 0.27–56.26, medDt **0.043**, firstVoiced 0.37 / 0.808 — совпало с PRE-отчётом. **Оговорка:** `seed 20261216` указан только в POST JSON; в PRE JSON поля `seed`/`buffer` нет → тождество буфера подтверждаю счётчиками/span/каденцией, seed PRE независимо не подтверждён |
| Тесты | 006 прогнал 2 файла / 37 тестов (JSON `treeId.tests006`); 007 сообщал targeted 51/51 и `tsc 0`; **702_1 не перезапускал** (read-only) → `NOT independently verified` |

---

## 2. Expected → observed → вердикт (ядро фикса)

Все числа ниже взяты из `PROBE-006-POSTFIX-2026-12-16.json` и перепроверены по коду/скриншотам.

| # | Пункт | Ожидание | Наблюдение (JSON/код) | Вердикт 702_1 |
|---|---|---|---|---|
| 1 | **compact @56.46** | notesDrawn 10 (ref 5 + voice 5); orangePx ≥1424; selfTest pass; alpha 0.8; coverage | notesDrawn **10** (ref 5/d0, voice 5/d0); orangePx **2069** [0,237], frac 0–0.37; selfTest **27/27**; coverage `1.000 из 31`; `voice-run-style ok`; `NOTE_ALPHA.voiceBody=0.8` (`notes-render.ts:7-8,77`, save/restore `:49,95`) | **PASS** (pixel-alpha — см. Z3) |
| 2 | **whole @56.46 · coverage/колонки/связки** | drawn 583/583; fpp≈1.05; cols+links; orange по ширине; isEnd false; без ложных связей | drawn **583/583** (`1.000 из 583`); fpp **1.0935**; cols **544**, links **333**, falseLinks **0**, maxLinkDt **0.043** ≤ gapLimit **0.0645**; orangePx **13424** [14,1184], frac 0.011–0.943 (19/20 бинов); endBranch **false**; selfTest **27/27**; segs 187 (len1 56, len2 41) | **PASS** |
| 3 | **whole @56.46 · voice-кирпичи off** | voice-кирпичи в whole не рисуются; контур доминирует (контракт v3 P1 / CEO g) | **НЕ ПОДТВЕРЖДЕНО / FAIL**: ветка `if (wholeMode===true)` мертва, `paintNotes` voice рисует кирпичи с alpha 0.8 при контуре alpha 0.12; на скриншотах яркие оранжевые кирпичи по ширине. См. **Z5** | **FAIL** (Z5, major) |
| 4 | **whole @0 (idle)** | now=0; vis 1313 / 583 voiced; coverage 1.0; horizon=tMaxDrag; isEnd false; orangePx>0; len1/len2 видны | now **0**; framesInWindow **1313**, voiced **583**; coverage `1.000 из 583`; horizon `tMaxDrag`; endBranch **false**; orangePx **13453** [14,1188], frac 0.011–0.946; segs 187, **len1 56 / len2 41**, cols 542, links 333, falseLinks 0; selfTest **25/26** (`accept11-scales` — Z1) | **PASS core** (Z1 minor; кирпичи — как в Z5) |
| 5 | **split (`?pvizSplit=1`) @56.46** | весь `layerVoice`, не 8-с окно ref | byTrack **voice 98/23** (= whole), ref 5/d0; orangePx **2274** [0,629], frac 0–0.983; selfTest **27/27**; coverage `1.000 из 31 (scope=ref window)` — Z2; код: `voiceSourceForPaint` split → `layerVoice` (`core.ts:68-70`), `fromNow` в split → `fr` без фильтра (`PitchCanvas.tsx:880-881`) | **PASS с оговоркой Z2** (прямой счёт `drawn.voiceC` в split в JSON отсутствует → полный слой подтверждён косвенно) |
| 6 | **Нет ложной склейки** | без перехода через gap/границу сегмента; per-track med | main: links 333, falseLinks 0, maxLinkDt 0.043; `voice-no-edge-over-segment ok` (333/187); `accept7 ok` (1075); **dense-gap** (1670 кадров, дыра 1.3 с, fpp 1.4183): segs **2** [826, 844], crossGapLinks **0**, falseLinks **0**, maxLinkDt 0.043, coverage `1.000 из 1670`, selfTest 22/22 | **PASS** |
| 7 | **CEO (a)–(f)** | фикстуры a–f | JSON `ceoFixtures`: a emptyRef — coverage 1.000 из 583, orangePx 13424 [14,1184], selfTest 22/22; b shortRef 71/58 — coverage 1.000 из 583, 24/24; c longRef/shortVoice 109/43 — coverage 1.000 из 43, orange 837 [14,111] = expected [14,111], 27/27; d singletons segs [1,2,6,2,4], len1 1/len2 2, coverage 1.000 из 15, cols 15, observed [295,1182] vs expected [297,1182], 22/22; e сетка: compact 0.374 vs 0.37, whole [14,1185] vs [14,1184], idle [14,1188]; f links 333/false 0/max 0.043, denseGap crossGap 0 | **PASS (a–f)** |
| 8 | **CEO (g) кирпичи не доминируют** | voice bricks off, контур доминирует | **FAIL**: кирпичи рисуются с alpha 0.8 (`notes-render.ts:8,77`), контурные колонки/связки — alpha 0.12 (`PitchCanvas.tsx:1420,1427-1434`); скриншоты `whole-56.46.png`, `whole-0-idle.png`, `whole-fixture-a-emptyRef.png` — яркие оранжевые прямоугольные кирпичи по всей ширине, тонкие штрихи тусклые. См. Z5 | **FAIL** |

---

## 3. Z1 · selfTest 25/26 при `now=0` (`accept11-scales`) — разбор

**Наблюдение (JSON):** `whole_0_idle.selfTest = {pass:25, total:26, fails:["accept11-scales"]}`; при `now=56.46`, compact, split, fixtures c — 27/27; fixtures a/b/d — 22/22/24/22/22 (ref-зависимые `na`).

**Код (сверено с HEAD):**
- Текущий блок: `PitchCanvas.tsx:1790-1804` (`ws` + `accept11-scales`).
- HEAD: `git show HEAD:src/components/pitchviz/PitchCanvas.tsx` — тот же блок дословно (в HEAD `ws`/`accept11-scales` — строки 1588–1602; в рабочем дереве — 1790–1804). `git diff HEAD -- core.ts` не показывает изменений `windowFor` (только новые функции добавлены); `windowFor` в `core.ts:170-177` для `word` без units возвращает `[now-0.75, now+0.75]`.
- Логика: `haveSpan` = последний ref / sr (56.26 с ≥ 12 → не `na`); `ws` = окна word/line/block, `r = honestRange(ref в окне)`. При `now=0`: word-окно `[-0.75, 0.75]` не содержит voiced ref (первый voiced ref = **0.808 с**, `json.buffer.ref.firstVoicedSec=0.808`), а line/block-окна содержат → `ws.filter(x=>x.r).length >= 2` → входит в `ok('accept11-scales', ws[0].r!==null && ws[1].r!==null && ws[2].r!==null && ...)` → `ws[0].r===null` → **false → FAIL**. При `now=0.81`: word-окно `[0.06,1.56]` включает 0.808 → все три `r` не null → PASS (в PRE при now=0.81 было PASS).

**Выводы:**
- **Pre-existing подтверждено:** проверка и `windowFor` идентичны HEAD; патч v3 эту логику не менял; это не регрессия Voice-фикса.
- **Не маскирует ли что-то:** нет. FAIL только по одному ref-зависимому check `accept11-scales`; остальные 25 проходят; voice-проверки зелёные (`voice-drawn-coverage 1.000 из 583`, `voice-run-style ok`, `voice-no-edge-over-segment ok`); на рендер не влияет. Риск — ложный «красный» шум при точном `now=0` и возможная путаница при чтении 25/26 как дефекта продукта.
- **Классификация: MINOR** (артефакт самопроверки, не blocker/major).
- **Рекомендация:** **не чинить в этом Voice-фиксе** (не смешивать зоны); завести отдельный selfTest-debt: в `accept11-scales` возвращать `na`, если word-окно не содержит voiced ref (или строить окна от доступного диапазона). В протоколах PROBE-006 фиксировать: при точном `now=0` ожидается 25/26 с известной причиной `accept11-scales`. **Не** обходить через `now=0.81` — это скроет реальный фикс `now=0`.

---

## 4. Z2 / Z3 / Z4 — оценки

- **Z2 (split coverage считает по ref-окну) — подтверждено кодом.** `PitchCanvas.tsx:1848-1854`: coverage берёт `e.view` (`vv.w0..vv.w1`); в split `e.view` = ref-окно 53.26–61.26 → 31 voiced, поэтому `1.000 из 31 (scope=ref window)`. Полный слой в split подтверждён **косвенно**: `voiceSourceForPaint` split → `layerVoice` (`core.ts:68-70`), `fromNow` в split не фильтрует (`PitchCanvas.tsx:880-881`), `byTrack voice 98/23` = whole, оранжевый на 98.3% ширины. Прямого счёта `drawn.voiceC` в split в JSON нет → **direct count NOT-VERIFIABLE**. Оценка: приемлемо как **minor** ограничение selfTest (не дефект продукта); рекомендую отдельно расширить coverage-check в split на voice-axis/весь `layerVoice`.
- **Z3 (alpha 0.8) — приемлемо с оговоркой.** Код: `NOTE_ALPHA.voiceBody=0.8` (`notes-render.ts:7-8`), локальный `save/restore` (`:49,95`), присвоение `:77`; selfTest `voice-run-style ok`. Прямого попиксельного замера alpha тела кирпича нет → **pixel-alpha NOT-VERIFIABLE**. Оценка: приемлемо (код + selfTest), но именно эта 0.8 в whole делает кирпичи ярче контура 0.12 — см. Z5.
- **Z4 (тесты) — NOT independently verified.** 006 прогнал только 2 файла (37 тестов passed, JSON `tests006`); заявленные 007 «51/51» и `tsc 0` 702_1 не перезапускал (read-only). Принимаю как reported by 007/006, не как независимую проверку.

---

## 5. Z5 (НОВОЕ, MAJOR) · voice-кирпичи в whole НЕ отключены — ветка `wholeMode` мертва

**Факт по коду:**
1. В вызове `draw(...)` 14-й аргумент (`wholeMode`, сигнатура `PitchCanvas.tsx:737-749`, параметр `:742`) — это `!!propsRef.current.forceWindow` (`PitchCanvas.tsx:545-548`, аргумент `:547`).
2. `forceWindow` **никем не передаётся**: grep по всему `src/` — только объявление/использование в `PitchCanvas.tsx` (`:66, :138, :147-148, :463, :547`); `PitchFullscreen.tsx:77-89` и `RehearsalRail.tsx:456-471` его не передают; других вызовов `<PitchCanvas>` с `forceWindow` нет.
3. Следовательно, в текущих путях приложения `wholeMode === false` → `if (wholeMode === true)` (`PitchCanvas.tsx:1536-1540`) **недостижим** → исполняется `else` → `paintNotes(... 'voice' ...)` (`:1542-1544`) рисует voice-кирпичи с alpha **0.8** (`notes-render.ts:7-8,77`).
4. Контурный слой voice в whole — колонки/связки — рисуется с `globalAlpha = 0.12` (`PitchCanvas.tsx:1420`; links `:1427-1434`). Итог: кирпичи (0.8) ярче контура (0.12) в ~6.7 раза по alpha.

**Факт по скриншотам (702_1 смотрел):** `whole-56.46.png`, `whole-0-idle.png`, `whole-fixture-a-emptyRef.png` — по всей ширине видны **яркие оранжевые прямоугольные кирпичи** (нот-плашки) и отдельные яркие точки; тонкие штрихи контура тусклые. Это визуально подтверждает, что кирпичи рисуются и доминируют по яркости.

**Почему JSON/отчёт 006 это не поймали:** `whole_56.46.voiceBricksPaintedInWhole=false` и `voiceBricksEvidence: "PitchCanvas.tsx:1536-1542 measureNotes only..."` — это вывод из чтения кода (ветка есть), а не измерение; `notesDrawn=196` и `byTrack voice n=98` одинаково выглядят и при `measureNotes`, и при `paintNotes` (оба пишут в `notesOut`), поэтому счётчики не различают. Фактически ветка не исполняется.

**Влияние:** критерий CEO (g) «отсутствие доминирования note bricks над вокальным контуром» — **не выполнен**; контракт v3 P1 «Voice-кирпичи в whole не рисовать» — фактически не выполнен. Ядро Voice-фикса (coverage/now/columns/links/split/no-glue) при этом работает.

**Классификация: MAJOR** (не blocker для coverage/now, но блокирует закрытие Voice-контракта P1/(g) и делает соответствующее утверждение отчёта 006 неверным).

**Рекомендация (отдельный MICRO-PACK/GO; 702_1 код не трогает):**
- подключить `wholeMode` к реальному whole-режиму: либо передавать `forceWindow` из `PitchFullscreen` (и/или определять `wholeMode` из `presentationMode`/`viewport`/`level` в `PitchCanvas`), не трогая golden-модули; решение по конкретной реализации — 007/оператор;
- после фикса — минимальный re-probe: измерять `voiceBricksPaintedInWhole` не чтением кода, а счётчиком фактически нарисованных voice-кирпичей (или `paintNotes`-счётчиком) + скриншот whole@56.46 и whole@0; ожидание: voice-кирпичи 0 (или measure-only), `notesDrawn` voice не растёт как painted, контур (columns/links) визуально доминирует; критерий (g) перепроверить.

---

## 6. Итоговый вердикт

**PARTIAL — ядро Voice-фикса CONFIRMED; критерий (g) / voice-bricks-off FAIL (Z5, major).**

- **Подтверждено (по файлам/JSON/коду/скриншотам):** compact (10 нот, orangePx 2069 ≥1424, 27/27, alpha 0.8 код); whole@56.46 — drawn **583/583** (было 44.4%), fpp 1.0935, cols 544, links 333, falseLinks 0, maxLinkDt 0.043 ≤ gapLimit 0.0645, orange по ширине (13424 px, frac 0.011–0.943), endBranch false, 27/27; whole@0 — **now=0**, 1313/583 в окне (было 12/1), coverage 1.000 из 583, horizon=tMaxDrag, endBranch false, orangePx 13453, len1×56/len2×41 сохранены; split — весь `layerVoice` (косвенно: byTrack 98/23 = whole, 98.3% ширины, код `voiceSourceForPaint`/`fromNow`); dense-gap — 2 сегмента, crossGap 0, falseLinks 0; фикстуры (a)–(f).
- **Не подтверждено / FAIL:** voice-кирпичи в whole не отключены (Z5); CEO (g) не выполнен.
- **Оговорки:** Z1 — minor, pre-existing, не чинить в этом фиксе; Z2 — minor selfTest scope, приемлемо; Z3 — pixel-alpha NOT-VERIFIABLE, приемлемо; Z4 — тесты 51/51/tsc 0 702_1 не перезапускал.
- Если 007/CEO сочтут кирпичи в whole вне scope этого фикса — формулировка «CONFIRMED WITH MAJOR ERRATUM» допустима, но по контракту v3 P1 и критерию (g) до фикса Z5 — **PARTIAL**.

---

## 7. Evidence + SHA

- Отчёт 006: `team-m/reports/voice-fix/PROBE-006-POSTFIX-2026-12-16.md` — `84db2093e6c08214e61126ec5a75a3789d240b303b8ee3794e38483df1c96d5d` (88 строк).
- JSON: `PROBE-006-POSTFIX-2026-12-16.json` — `94e30d8ab98bdb23…`.
- Скриншоты (все 8 сверены): `compact-56.46.png c3dece3f…`, `split-compact-56.46.png 51defb4a…`, `whole-0-idle.png ac46b622…`, `whole-56.46.png e0e4da69…`, `whole-fixture-a-emptyRef.png 0c71ae51…`, `whole-fixture-b-shortRef.png 2c607690…`, `whole-fixture-c-shortVoice.png 793e1178…`, `whole-fixture-d-singletons.png a54c99e0…`.
- PRE: `PROBE-006-VOICE-2026-12-16.md` `1533e7ff…`, `.json` `9f4e03d9…`.
- Код: `PitchCanvas.tsx de88c6dd…`, `core.ts 9606ec37…`, `notes-render.ts 0509f244…`, `notes.ts 63c1b62a…`, `voice-render-contract.test.ts 60b4556d…`, `accept11-axis-independence.test.ts 56892d34…`.
- Golden 11/11 vs `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource` — OK.
- Контракт v3: `VOICE-FIX-CONTRACT-v2-2026-12-16.md` (`19c6e102…`) + `VOICE-FIX-CONTRACT-v3-ERRATA-2026-12-16.md` (`131e9cd4…`).

## 8. Ограничения / что этот verify НЕ доказывает

- Замер 006 — на реконструированном probe-буфере (`?s702=1`, headless Chrome 160, seed 20261216), не на live-микрофоне/реальной сессии; `MicAcquireError: permission-denied` ожидаем.
- Не проверялись: реальный seek/перемотка, resize, FPS/производительность, live-mic контур, другие треки.
- Fullscreen открыт DOM-кликом; без pointer-событий и без ручной визуальной оценки OWNER (скриншоты — UI-state evidence, не «красиво/ступени»).
- `orangePx` — счётчик цвета, не различает контур и кирпичи; поэтому Z5 подтверждён кодом + скриншотами, а не отдельным счётчиком.
- **F1 accuracy / октавные ошибки — отдельный контур QG F1**; Voice-патч их не лечит и не должен.
- Served-код Vite не сверял по SHA (эталон — source tree SHA; JSON `servedMarkers` показывает v3-маркеры).
- Тесты/`tsc` 702_1 не запускал (read-only роль) — принимаю по отчётам 006/007.

**Статус:** VERIFY COMPLETE · READ-ONLY · код/Git/runtime не тронуты.
