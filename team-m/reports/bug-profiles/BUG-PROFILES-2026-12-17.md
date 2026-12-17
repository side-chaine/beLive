# BUG-PROFILES · 2026-12-17

**006 (Диагност) · read-only.** Профили собраны из существующих отчётов/реестров (E1–E9, ADJ-REGISTRY). Новых догадок нет: всё непроверенное помечено «не проверено». Файл append-only: изменения — в журнале внизу (и в JSON `changelog`).

| id | направление | профиль | статус |
|---|---|---|---|
| BP-01 | up | octave-up (ошибка вверх на октаву) | open |
| BP-02 | down | octave-down (ошибка вниз на октаву / субгармоника) | known-finding |
| BP-03 | na | polyphony / hesitation (мешкование, полифония) | open |
| BP-04 | na | rasp / bridge (рык, бридж) | open |
| BP-05 | na | onset/tail / no-signal / start-of-chorus (начало сигнала, пропуск старта) | open |
| BP-06 | down | missed lower notes / short fragments (пропуск нижних нот, короткие фрагменты) | open |
| BP-07 | na | contour display / axis / corridor («скученность» контура) | open |
| BP-08 | na | product TrackMap / timecode | open |

## BP-01 · octave-up (ошибка вверх на октаву)

**Статус:** `open` · **направление:** up · **кто:** 006 (диагностика), 007 (оркестрация) · **next:** после OWNER-решения: продолжить по BP-списку или закрыть FINDING

**Симптомы (plain):** Выход звучит на октаву ВЫШЕ реальной ноты (контур уезжает вверх на ~+1200 ¢).

**Evidence:**
- A: ADJ-26..29 (FTI-C8 «You ×3», up ×4; notes: мешкование детектора, записано на октаву выше); ADJ-01..06 (legacy REG-01..06: up ×5, down ×1); BTH-K4..K6/K8 (up 7); ITE-K11 ADJ-71 (up)
- SYN: E1 F1RT: 0 in-range octave-up на 12 SYN; E3/E5: ADJ-71 octave_up_tolerance_first_min
- reports: E1-OUTPUT-CLASSIFICATION-2026-12-17.md cf734f3e…; E3-E5-REPORT-2026-12-17.md 5003f4c1… (correction 1); E8-E9-REPORT-2026-12-17.md 4f6a8cbb…
- clusters: FTI-C8; BTH-K4; BTH-K5; BTH-K6; BTH-K8; ITE-K11; LEGACY-REG-01..04,06

**Частота/тяжесть:** A: 26 новых up-окна (+5 legacy) из 90; на SYN не воспроизводится (0 in-range oct-up в F1RT). Severity: высокая по слышимости, причинность не установлена.

**Проверенные гипотезы и исход:**
- `E2 A1 preferHarmonicOctave:false` → 0 изменений на 12 SYN (контуры = baseline)
- `E2 A2 tolerance:0.05 / A3 tolerance:0.07` → SYN-09 регрессия (new oct-down), цель не сдвинута
- `E7 B1–B6 стабилизация` → SYN-06 new 2 oct-up у B1/B3/B4/B5/B6; цель не сдвинута
- `E3/E5 A-окна` → ADJ-26 AMBIGUOUS (HCF 2/5; probe tol0 фиксит 4 кадра); ADJ-27/29 unambiguous H_fired (E8); ADJ-28 residual onset_tail
- `E8 зеркало` → ADJ-27/29: H_fired; ADJ-26 residual (H_cond_fa_false 2/5); ADJ-71 residual (ничья H_fired/HCF)
- `E9 harm0` → FINDING: worsened_same 31>0, signal=NO

**Кандидаты следующих тестов/рычагов (помечено):**
- preferHarmonicOctave-ветка (:244-247) на up-окнах FTI-C8: вызывает ли H_fired уезд вверх? — *частично проверено (E8: H_fired доминирует на ADJ-27/29, но критерий E8 FINDING 7/15)*
- если H_fired подтверждён на up: проверить, не является ли 2τ-условие ложным для высоких ж., напр. 1080 Гц SYN-01 s14 range-octdown — *не проверено*
- сравнить FTI-C8 с MIDI-эталоном на slice-wide ±5 с (You×3 событие на ~166.31 с) — *не проверено*

**Ссылки:** E1-OUTPUT-CLASSIFICATION-2026-12-17.md cf734f3e…, E3-E5-REPORT-2026-12-17.md 5003f4c1… (correction 1), E8-E9-REPORT-2026-12-17.md 4f6a8cbb…

## BP-02 · octave-down (ошибка вниз на октаву / субгармоника)

**Статус:** `known-finding` · **направление:** down · **кто:** 006 · **next:** FINDING до нового рычага; ждёт решения OWNER

**Симптомы (plain):** Выход звучит на октаву НИЖЕ реальной ноты (−1200 ¢), часто на субгармонике/полифонии.

**Evidence:**
- A: ADJ-11 (FTI C2 down); ADJ-59 (ITE-K7); ADJ-80 (BTH-K2); ADJ-57,66,68,72 (ITE down); ADJ-85,94,95,96 (BTH down); ADJ-05 (legacy); ADJ-17 (FTI C5 down)
- SYN: SYN-07 sub−6: 178 oct-down E-кадров, 2 sustained (baseline, KNOWN-S-FINDING); SYN-01 s14 1080 Гц range-octdown 89/89; SYN-12 octave_jump контекст
- reports: E2-SYN-E7-REPORT-2026-12-17.md; E8-E9-REPORT-2026-12-17.md 4f6a8cbb…
- clusters: FTI-C2; ITE-K7; ITE-K12; BTH-K2; BTH-K10

**Частота/тяжесть:** A: 13 новых down-окна (+1 legacy) из 90; SYN-07 sub−6 — 178/375 кадров (2 sustained). Severity: высокая (sustained).

**Проверенные гипотезы и исход:**
- `E2 A1/A2/A3` → SYN-07 sub−6 не сдвинут (178/2); A2 ухудшил sub−12 (178 oct-like, 2 new sustained)
- `E7 B1–B6` → SYN-07 sub−6 не сдвинут; стабилизация гасит одиночные кадры в ADJ-11/33/71/92/27/28/29
- `E3/E5` → ADJ-11/59/71/80 AMBIGUOUS в E3; E8: ADJ-11/59/80 unambiguous H_fired (9/16 на ADJ-59)
- `E8 parity` → 7005/7005, probe 24+5/0
- `E9 harm0` → FINDING: fixed_down 24, worsened_same 31 → signal NO

**Кандидаты следующих тестов/рычагов (помечено):**
- H_fired доминирует на down-окнах A (ADJ-11/59/80) — проверить, не в H-ветке ли уезд вниз — *частично проверено (E8)*
- tolerance/первый минимум (octave_down_tolerance_first_min) на SYN-07 sub−6: срезать SYN-07 и прогнать зеркало (не входит в 15 A-окон) — *не проверено*
- subharmonic-lift/odd-comb пороги (не дефолт бим) — *не проверено*

**Ссылки:** E2-SYN-E7-REPORT-2026-12-17.md, E8-E9-REPORT-2026-12-17.md 4f6a8cbb…

## BP-03 · polyphony / hesitation (мешкование, полифония)

**Статус:** `open` · **направление:** na · **кто:** 006 · **next:** расширить выборку A на two_voice/split при следующем GO

**Симптомы (plain):** На многоголосии/переходах детектор «мечется» между октавами, тормозит, выход фрагментирован.

**Evidence:**
- A: ADJ-10,14 (FTI two_voice); ADJ-16 (FTI split); ITE полифония/мешкование 15 окон (seq 03,04,05,06,07,09,12,17,18,20,21,23,24,25,26); BTH na/наблюдения 10 (seq 01–06,17–20); ADJ-45 (ITE-16 NEEDS_REVIEW)
- SYN: SYN-09 (полифония/рык, 193 other в F1RT); SYN-11 (28 inherited)
- reports: E1 cf734f3e…; E3-E5-REPORT 5003f4c1…
- clusters: FTI-C1; FTI-C5; ITE-K1..K6; BTH-K1; BTH-K8

**Частота/тяжесть:** A: 51 новых не-октавных окон (двуголосье 2, расщепление 1, наблюдения 48); SYN-09 — largest other bucket. Severity: средняя/высокая (на экране «мешкование»).

**Проверенные гипотезы и исход:**
- `E3/E5 на A (ADJ-55 «не может отойти от полифонии»)` → E3: fundamental_ok (0 event в ±0.5с, refAct 7/47=14.9% — ниже floor); E5 partial (предикат в срезе Δ−1.61 с)
- `E8/E9` → E8 ADJ-55 fundamental_ok (не в числителе); E9 unchanged 7/7 кадров, no effect

**Кандидаты следующих тестов/рычагов (помечено):**
- MIDI-эталон на полифонических местах разрежен → нужна multi-note reference политика (сейчас приоритет длиннейшая/tie выше) — *не проверено*
- двуголосые FTI ADJ-10/14 (two_voice, не вошли в 15) прогнать срезами — *не проверено*
- сравнить raw vs contour/stabilize на полифонии (в E3 stab-колонка) — *частично (stab-колонка есть в JSON)*

**Ссылки:** E1 cf734f3e…, E3-E5-REPORT 5003f4c1…

## BP-04 · rasp / bridge (рык, бридж)

**Статус:** `open` · **направление:** na · **кто:** 006 · **next:** нужен срез FTI 2:03/2:11 (не в 15 выборке)

**Симптомы (plain):** На рычащих/хриплых участках (бридж FTI 2:03/2:11) детектор даёт скачки октав/пустоту.

**Evidence:**
- A: FTI ADJ-10 (2:03? по реестру seq 4 0:47 two_voice), ADJ-14 (1:31 two_voice); _WINDOWS.md FTI 2:03/2:11 отметки OWNER (см. notes)
- SYN: SYN-09 (рык/полифония); SYN-11
- reports: E1 cf734f3e…; upcoming-notes.ts комментарий :211-213 (рычащие участки, depth 0.44–0.53)
- clusters: FTI-C1; FTI-C4

**Частота/тяжесть:** точно не установлено (2 FTI окна + SYN-09); severity средняя.

**Проверенные гипотезы и исход:**
- `E2/E7 на SYN-09` → A2/A3: SYN-09 регрессия; B1–B6: SYN-09 пограничные изменения
- `E3/E5 ADJ-33 (FTI 0:29?)` → n/a

**Кандидаты следующих тестов/рычагов (помечено):**
- отдельный срез FTI 2:03/2:11 + raw/st树的 depth/amb/rms профиль (не проверено) — *не проверено*
- maxDepth 0.8 и depth>0.5 conf-обрезка на рыке (в E3 depth_conf_fail счётчик есть) — *не проверено*

**Ссылки:** E1 cf734f3e…, upcoming-notes.ts комментарий :211-213 (рычащие участки, depth 0.44–0.53)

## BP-05 · onset/tail / no-signal / start-of-chorus (начало сигнала, пропуск старта)

**Статус:** `open` · **направление:** na · **кто:** 006 · **next:** нужны решения OWNER: full-track прогон A или новая SYN-спека onset

**Симптомы (plain):** На старте фразы/припева сигнал отсутствует или хвост окна даёт ложный voiced; first-voiced после тишины с ошибкой.

**Evidence:**
- A: ITE ADJ-38 (0:54 «начинает петь, сигнала нет»); ITE ADJ-33 (0:29 «не может быстро вернуться назад»); ITE ADJ-55 (1:49); BTH ADJ-75/76 (0:22→0:25 нижняя нота)
- SYN: SYN-08 (5 повторов; first-voiced [7.36,13.74,6.26,11.91,26.26]¢, 5-й >25; inherited 2/117); SYN-11 inherited 28
- reports: E8-E9-REPORT 4f6a8cbb… (§ SYN-08 отдельно); 702_1-E3-E5-VERIFY 05d7c0da…
- clusters: ITE-K1; ITE-K3; ITE-K6; BTH-K1

**Частота/тяжесть:** SYN-08: baseline FAIL (1 из 5 повторов >25¢); A: 7 na-окна в выборке; severity средняя/высокая.

**Проверенные гипотезы и исход:**
- `E3/E5 A` → ADJ-38 E3 fundamental_ok при refAct 1/47 (MIDI-разрыв), E5 partial; ADJ-33 E5 reproduced (D2, n=2, Δ−0.20); ADJ-75/76 E3 fundamental_ok, E5 ADJ-76 reproduced OK2
- `E8/E9` → E8 ADJ-93 onset_tail 11/12 (residual); E9 нет octave-переходов
- `E2/E7` → SYN-08 не изменился ни одним плечом A1–A3/B1–B6

**Кандидаты следующих тестов/рычагов (помечено):**
- first-voiced порог/стартовая задержка (start-of-chorus) — проверить lineConfFloor на первых кадрах — *не проверено*
- inherited frames (2/117) — хвост окна 2048 на границе ноты; проверить отсечку хвоста — *не проверено*
- ADJ-38/55 низкое MIDI-покрытие → нужен FULL-прогон трека (не заявлен в E5) — *не проверено*

**Ссылки:** E8-E9-REPORT 4f6a8cbb… (§ SYN-08 отдельно), 702_1-E3-E5-VERIFY 05d7c0da…

## BP-06 · missed lower notes / short fragments (пропуск нижних нот, короткие фрагменты)

**Статус:** `open` · **направление:** down · **кто:** 006 · **next:** при следующем GO: срезы BTH 0:22–0:25, 2:25–2:28 с ref MIDI

**Симптомы (plain):** Нижняя нота не зафиксирована (missed) или короткий фрагмент пропадает; на следующей фразе нота есть.

**Evidence:**
- A: BTH ADJ-75 (0:22 «нижнюю ноту пропустил»); ADJ-76 (0:25 «вот она»); ADJ-92 (2:25); ADJ-93 (2:28)
- SYN: SYN-08 missed-кадры; SYN-09 missed 128 (F1RT)
- reports: E3-E5-REPORT 5003f4c1…; E8-E9-REPORT 4f6a8cbb…
- clusters: BTH-K1; BTH-K8

**Частота/тяжесть:** A: 4 окна в 15; severity средняя.

**Проверенные гипотезы и исход:**
- `E3/E5` → ADJ-75/76 E3 fundamental_ok (0 event); E5 ADJ-76 reproduced OK2, ADJ-75 partial
- `E8` → ADJ-76 fundamental_ok; ADJ-93 onset_tail residual; E9 missed 0 во всех 15

**Кандидаты следующих тестов/рычагов (помечено):**
- minRms 0.012 / depth>0.5 на коротких нижних нотах (missed при rms низком?) — *не проверено*
- BTH 0:22→0:25: увеличить выборку/сравнить raw vs stab (stab-колонка) — *частично*

**Ссылки:** E3-E5-REPORT 5003f4c1…, E8-E9-REPORT 4f6a8cbb…

## BP-07 · contour display / axis / corridor («скученность» контура)

**Статус:** `open` · **направление:** na · **кто:** 006 + OWNER (скрин) · **next:** отдельный продуктовый трек; нужен скрин BTH 0:28

**Симптомы (plain):** Видимый контур «скучен»/прижат по вертикали (BTH 0:28), ось/коридор отображения не отражает реальный разброс.

**Evidence:**
- A: BTH ADJ-77 (0:28 na); _WINDOWS.md BTH примечания
- SYN: SYN-10/11 контекст (контурные параметры variant Y)
- reports: E1 cf734f3e… (контур variant Y); buildContour.ts/f1-source.ts
- clusters: BTH-K1

**Частота/тяжесть:** 1 наблюдение OWNER; severity низкая/средняя (продуктовое отображение, не детектор).

**Проверенные гипотезы и исход:**
- `E3 stab/contour колонки (вторично)` → stab гасит одиночные октавы; contour в основном повторяет raw

**Кандидаты следующих тестов/рычагов (помечено):**
- проверить сжатие/ось LineV2 на BTH 0:28 (продуктовый трек, не детектор) — *не проверено*
- сравнить point.cents vs midiF по кадрам на этом участке — *не проверено*

**Ссылки:** E1 cf734f3e… (контур variant Y), buildContour.ts/f1-source.ts

## BP-08 · product TrackMap / timecode

**Статус:** `open` · **направление:** na · **кто:** 006 + OWNER · **next:** отдельный продуктовый трек; нужен скрин

**Симптомы (plain):** TrackMap показывает не ту секцию, тайм-код расходится (FTI 0:41 / 2:55; серия 1 аннулирована).

**Evidence:**
- A: FTI серия 1 АННУЛИРОВАНА (тайм-код замер 0:41/2:55, TrackMap только Pre-Chorus); ADJ-REGISTRY §6 intake
- SYN: 
- reports: ADJ-REGISTRY d5e6dab1…; E3-E5-REPORT (time_start_s = экранный тайм-код, не граница аудио)
- clusters: 

**Частота/тяжесть:** 1 задокументированный случай (FTI серия 1); severity средняя (доверие к отображению).

**Проверенные гипотезы и исход:**
- `E3/E5: time_start_s трактован как координата шкалы с допуском ±0.5 с` → You×3 Δ−0.69…−3.70 с вне ±0.5 (partial) — тайм-код/округление возможная причина, не доказано

**Кандидаты следующих тестов/рычагов (помечено):**
- сверить экранный тайм-код с позицией mp3 (ffprobe/section) на FTI 0:41 — *не проверено*
- TrackMap секции (Pre-Chorus) vs реальная секция — *не проверено*

**Ссылки:** ADJ-REGISTRY d5e6dab1…, E3-E5-REPORT (time_start_s = экранный тайм-код, не граница аудио)

## Журнал изменений (append-only)

- 2026-12-17T19:10:46+03:00 · 006 · создан файл; 8 профилей (BP-01..BP-08) из E1–E9/ADJ-REGISTRY

**JSON:** `team-m/reports/bug-profiles/BUG-PROFILES-2026-12-17.json`

— 006 · 2026-12-17 · read-only; статусы/гипотезы помечены; ничего не внедрялось.


## RETEST-01 · обновление профилей (append-only) · 2026-12-17T20:32:11+03:00

- **BP-06 (short fragments / missed lower notes):** Pilot P1 применён оператором → **RETEST-01 pending/частично**. Ожидания: ADJ-92 BTH 2:25 — offline probe 4 unnoted-сегмента в ±0.5с → штрих ожидается (fixed-кандидат); ADJ-93 BTH 2:28 — 0 в ±0.5с → unchanged-кандидат; ADJ-75 0:22 — 0; ADJ-76 0:25 — 1 (штрих). UI-проход не выполнен (fresh context = welcome/auth) — нужен OWNER. Evidence: `PILOT-01-APPLIED-2026-12-17.md` SHA `4dd93179f9d8f0bd17e8e50b7b449ce429314b9c9a735edbe035f9cd6ba36262`; `RETEST-01-2026-12-17.md` SHA `ef7717580bf349fb8c0061c0c314295f84400915602ab8a282cafca3153cadb0`; `render-probe/unnoted-segments-probe.json`.
- **BP-07 (contour display / axis / «скученность»):** Pilot P1 применён оператором → **RETEST-01 pending/частично; пилот НЕ трогает axis/скорость/коридор/«скученность»**. BTH 0:28 (ADJ-77) — ожидается unchanged; если изменилось → worsened/new (не ожидается). ADJ-77 не в 15-выборке E3/E5 → offline probe не строился; нужен скрин OWNER (продуктовый трек). Evidence: те же ссылки.
- **Статусы:** BP-06 → `active (RETEST-01 pending)`; BP-07 → `open (RETEST-01 pending; pilot НЕ трогает axis/скорость)`. Прежние записи не удалены.
- **Ledger RETEST-01:** `team-m/reports/pilot-contour-2026-12-17/RETEST-01-2026-12-17.md` SHA `ef7717580bf349fb8c0061c0c314295f84400915602ab8a282cafca3153cadb0` / `.json` SHA `30ad5edd4e201f471b3d39014b85b7c673c0cd7f8dc54995e1a4a29b02fec3ec`.


## OWNER RETEST-01 · обновление (append-only) · 2026-12-17T20:47:17+03:00

- **Пилот P1 — вердикт OWNER: `worsened` (лишние линии).** Скрины 0:45 и 1:21: «появились какие-то линии», «лишне линии нужно убрать» → тонкие штрихи `unnotedSegments` (render-only) дают лишние линии/пыль; P1 НЕ принят, требуется откат/переработка render-штрихов (решение 007/OWNER; 006 код не правит). См. BP-06/BP-07.
- **BP-01 (octave-up):** новые OWNER_CONFIRMED наблюдения на полном BTH (FULL, Y): 1:20 Verse2 «верхний отскок»; 1:27 Verse2; 1:33 Verse2; 2:01 «верхний»; 2:14 «верхний»; 2:16 Bridge «верхний».
- **BP-02 (octave-down):** 1:04 Chorus1 — «нижние отскоки — 3 подряд!» (подтверждено по скрину); 2:01 «нижний отскок»; 2:25 Bridge «на октаву ниже».
- **BP-04/BP-07 (шум в конце):** 3:00 Chorus3 (конец трека) — «вот тут в конце шум!»; атрибуция не установлена; вне A-выборки (A до 2:55).
- **BP-07 (axis/скученность):** пилот P1 axis/скорость/коридор НЕ менял; 0:28 (ADJ-77) в скринах OWNER не фигурирует; из наблюдений OWNER по P1 — только лишние линии (BP-06/BP-07 worsened).
- **Скрины:** 12 изображений OWNER в чате (17.12 ~20:xx MSK); файлы в репо не сохранялись (если нужны — `_inbox`/006 заведёт SHA); старые 90 png/`_WINDOWS.md`/cases/registry не тронуты.
- **Ledger:** `team-m/reports/pilot-contour-2026-12-17/RETEST-01-2026-12-17.md` §6 / `.json` `owner_retest_01`.


## RETEST-01b / rollback + OWNER BTH full · append-only · 2026-12-17T20:52:32+03:00

- **BP-06 / BP-07 — Pilot P1 (тонкие штрихи `unnotedSegments`):** OWNER tested → **worsened** (лишние линии 0:45, 1:21) → **REVERTED (MICRO-PACK 02)**; **rejected; не закреплять**. Откат: `unnotedSegments` удалён из `core.ts` (`9606ec37…`), импорт+цикл штрихов удалён из `PitchCanvas.tsx` (`6f8ef4a5…`), `f1-fragments.test.ts` удалён; tsc 0; vitest 7 файлов/81 тест passed; `src/` porcelain 82; grep `unnotedSegments`/`f1-fragments` = 0; dev подхватил. Ждём `OWNER_CONFIRMED` после refresh (линии ушли; полотно как до пилота — unchanged vs baseline).
- **BP-01 octave-up (OWNER RETEST-01 BTH full; 12 скринов в чате, файлы не сохранены; OWNER_CONFIRMED):** 1:20, 1:27, 1:33, 2:01, 2:14, 2:16 — верхние отскоки.
- **BP-02 octave-down (OWNER_CONFIRMED):** 1:04 Chorus 1 — нижние отскоки 3 подряд; 2:01 — нижний; 2:25 — на октаву ниже.
- **BP-04 / BP-07 — новый кандидат/шум 3:00:** «в конце трека шум» (вне A-корпуса: A до 2:55) → отдельное наблюдение (`OBSERVATION`), атрибуция не установлена, кандидат на триаж.
- **Evidence:** `team-m/reports/pilot-contour-2026-12-17/RETEST-01-2026-12-17.md` SHA `14fa48453da1f404537ca42f19acb24b514436d8cebc8b0fc8272e7f8d4f9eb2` (§6 OWNER RETEST-01, §7 RETEST-01b/rollback).
- **Next tests:** срезы ±5 с BTH full + JSON-манифест окон подготовлены отдельно в `team-m/reports/bug-profiles/bth-full-2026-12-17/` (3:00 — отдельный срез конца трека 2:50–3:16); **никаких новых прогонов/классификаций/выводов** на этом шаге; в E-логику не вмешивается.


## BTH-FULL TRIAGE 9 окон + OWNER RETEST-01b (refresh) · append-only · 2026-12-17T21:14:27+03:00

- **Триаж 9 окон BTH-full (OWNER GO 21:00):** `team-m/reports/bug-profiles/bth-full-2026-12-17/TRIAGE-2026-12-17.md` SHA `73b8f5a54afd737d579ffbefc30941c09726f5c4f17bf5876c92e54d6f29f9c5` / `.json` SHA `91c6fa6336bcfdb4d96a8283b2601bd562635abbb07860cb6c26127c2eed1b10` (read-only; fresh browser+context/окно; analyzeVocalsFrames raw opts `chunkSec:0.25/octMode:off/octaveDipLift:false`; direct detectFrameMidi octDebug + пробы harm/tol0; MIDI BTH SMF 388 нот; parity 0/9; URL пуст; ALGORITHM_VERSION `f1-v2-2026-12-11-ab`; tree before==after; `src` porcelain 82).
- **Результаты по окнам (±0.5 c, raw):** **6/8 octave-окон совпали с OWNER:** 1:20 (1 up), 1:33 (5 up; ветка `octave_up_tolerance_first_min` 57.1%), 2:01 (6 down + 6 up в одном окне; `octave_2tau_other` 58.3%), 2:14 (9 up; `octave_up_tolerance_first_min` 60%, refAct 100%), 2:16 (3 up; `onset_tail` 100%, refAct 42.6%), 2:25 (1 down; `octave_down_prefer_harmonic` 100%). **Partial:** 1:04 — в ±0.5 c 0 down (там 6 up+7 far), серия down в срезе 62.84–63.37 (4 серии n=3/4/2/3, 12 кадров, medE −1199…−1204¢) + 66.13–66.17; 1:27 — в ±0.5 c 0 (refAct 13/47=27.7%), ближайшая up 85.776–85.819 (Δ−1.22 c), 29 up-кадров в срезе. **3:00:** тональный голос/звук (RMS 0.043–0.084; FFT-пики ~1.55–1.63 кГц; flatness 0.086–0.24), MIDI-эталон в паузе (refAct 0/47 → 47/47 `out_while_ref_gap`, anomaly 0), детектор voiced 47/47 с нестабильной высотой (midi 40–81, 34 смены/47), хвост: последний voiced 183.632, RMS<0.012 после 183.5, <0.002 к 184.9, ≈0 с 190; voiced/аномалий в хвосте 0; весь срез 32 anomaly-кадра (14 oct↓, 3 oct↑, 8 gross, 5 far) на 170.62–182.33. **Аудио-шум/глитч на 3:00 не подтверждён.**
- **Контур Y / stabilize:** contour Y совпадает с raw по oct-счёту в 8/9 окон (1:04 raw up6 → contour up5); `stabilizeFrames` подавляет oct-события (1:20 1→0; 1:33 5→1, down 2→0; 2:01 down 6→2; 2:14 9→0; 2:16 3→2; 2:25 1→0); 1:04/1:27 — без изменений.
- **Fresh observation-кандидаты (в профили/лист — по слову OWNER; A-корпус/registry не тронуты):** BTH-FULL-02 (1:20), 04 (1:33), 05 (2:01), 06 (2:14), 07 (2:16), 08 (2:25). Предложение след. кандидата (только предложение): для BP-01 — 06 (2:14) и 04 (1:33); для BP-02 — 05 (2:01) / 08 (2:25); 1:04/1:27 — сначала уточнить тайм-код (событие в срезе вне ±0.5 c). Правок продукта/порогов не предлагалось.
- **OWNER RETEST-01b (refresh, 17.12 ~21:0x):** «уже лучше», **«шума нет! линии убрали! красавчик!»** → **P1 откат OWNER_CONFIRMED** (линии ушли; полотно как до пилота; P1 rejected/не закреплять). Новые скрины в чате (файлы не сохранены): **0:53 «нижний»** (BP-02; = ADJ-80 BTH 0:53 — E5 reproduced: octdir n=3, 53.44–53.4827 c, Δ+0.44 c, medianE −1203.87¢; raw primary octave_down 3; ветки ambiguous 3/onset 1/other 1; refAct 25/47); **1:04 «серия нижних»** (BP-02; соответствует серии down 62.84–63.37 BTH-FULL-01; в ±0.5 c 0 down).
- **Вопрос OWNER «собирать ли отскоки?»:** откат P1 был render-only, детектор не менялся → raw-октавы остаются те же; 9 окон уже разобраны; новые скрины не обязательны; решение — OWNER/007.
- **Статусы (по факту):** BP-01 `open` (up подтверждён 5 окнами ±0.5 c; 1:27 partial); BP-02 `known-finding` (down 2:01/2:25; 1:04 partial; 0:53 OWNER_CONFIRMED=ADJ-80); BP-04 `open` (3:00-шум не подтверждён: аудио не шум; OWNER «шума нет»); BP-06 `open` (P1 rejected→REVERTED, OWNER_CONFIRMED; missed notes/short fragments открыт); BP-07 `open` (P1 rejected→REVERTED, OWNER_CONFIRMED; axis/скорость не менялись; contour display открыт). Прежние записи не удалялись.
- **Evidence:** TRIAGE MD `73b8f5a54afd737d579ffbefc30941c09726f5c4f17bf5876c92e54d6f29f9c5` / JSON `91c6fa6336bcfdb4d96a8283b2601bd562635abbb07860cb6c26127c2eed1b10`; RETEST-01 MD `822359292a9bb6696591c8de7a72d205c863a8183c58b15a8273570eceedbd29` (§8) / JSON `69fc359cfcb62de278ed2dbe4eb5186ab9c31cd9a48b34e8cc56501b8308976a`; manifest `932c9acc…`; slices 18/18 ok; run-meta `1771ce79…`; end-spectrum `f0c5a07a…`.


## PILOT 2 · subharmonicLift:true в F1 precompute · append-only · 2026-12-17T22:00:24+03:00

- **PILOT 2 применён оператором:** `src/sandbox702/pitchline/f1-precompute.service.ts:50` — `BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false, subharmonicLift: true } as const`; проверено 007: tsc exit 0; vitest 10/10 файлов, **108 тестов passed**, 0 failed; `src/` porcelain 82; новых файлов нет; `F1_ALGORITHM_VERSION`/дефолты-кроме-этого/тесты/конфиги/golden не тронуты; не закоммичено; dev :3000 Vite подхватил.
- **Кандидат BP-01 / BP-02 по LEVERS-SWEEP** (`c8442624…` / `d9f3635a…`; exploratory): ожидания (raw ±0.5 c, arm sublift vs baseline harm1): 1:20 1→0 fixed; 1:33 7→0 fixed; 2:01 12→5 fixed (**но 4 новых down из ok на 120.52–120.91 — смотреть!**); 2:14 10→0 fixed; 2:16 3→0 fixed; 2:25 1→0 fixed; 1:04 6→6 unchanged (far +2 P / +1 S); 1:27 0→0 unchanged; 0:53 (ADJ-80, A-15) 4→0 P / 11→0 S fixed; 3:00 0→0 unchanged (slice 17→11 fact). Slice overall 7/8 fixed, 389→291; stab slice worsened 1:33 15→20, 2:14 67→68; contour primary 39→10.
- **Caveats:** 2:01 — 4 новых `octave_down` из `ok` (120.523–120.907 c; e +7.1…+14.7¢→−1195.9…−1197.4¢); 1:04 far +2; slice clean→oct 86; новые sustained up-раны slice 1:33; **A-15 exploratory:** primary worsened 1 (ADJ-93 11→12; new_up3), slice worsened 1 (ADJ-55 31→40; new_up17), clean→oct 5/58 — не gate.
- **Offline-проверка цепочки (read-only):** `BASE_PRECOMPUTE_OPTIONS` :50 → `opts` :125 → `analyzeOptionsKey` :169 → `optionsKey` станет `…|oct0|sub1:|…` → `buildF1CacheKey` включает optionsKey (`f1-persistent-cache.ts:111`) → старый persistent-record (sub0) не подхватится, **ручная очистка не нужна**; `ensureF1Source` opts spread (`f1-source.ts:142-147`) сохраняет `subharmonicLift:true` → `analyzeVocalsFrames` `:165` → `evidencePass` (`upcoming-notes.ts:690-694`) → `applySubharmonicLift`; `f1SourceKey` включает optionsKey; **`lastKey` precompute (`f1-precompute.service.ts:147-149`) НЕ включает optionsKey → refresh страницы dev обязателен** (OWNER обновит). `F1_ALGORITHM_VERSION f1-v2-2026-12-11-ab` без изменений.
- **Статусы:** **BP-01 = `active/testing` (PILOT 2 applied; RETEST-01c pending)**; **BP-02 = `active/testing` (PILOT 2 applied; RETEST-01c pending)**. Прежние записи не удалялись.
- **Ledger RETEST-01c:** `team-m/reports/pilot-sublift-2026-12-17/RETEST-01c-2026-12-17.md` SHA `7481c0b2f5b098838ec0d6e138728ad09ac7645567743a36ffe3d0f9ecbcd0aa` / `.json` `f041e0ce7e67e08fe5594d1eb1b3b5f1e263f812f00b92a6280b6ff7a51cb5dd`; manifest — `team-m/reports/pilot-sublift-2026-12-17/MANIFEST-2026-12-17.json`. Чек-лист OWNER — в ledger §3; ждём ручной проход OWNER (1:04, 1:20, 1:27, 1:33, 2:01 [down+up!], 2:14, 2:16, 2:25, 0:53, 3:00; скрины `RETEST-01c-*`/`_inbox` или слово).


## OWNER RETEST-01c feedback · PILOT 2 no visible gain · append-only · 2026-12-17T22:15:56+03:00

- **OWNER RETEST-01c (~22:05, 5 скринов BTH FULL Y, dev; после PILOT 2 `subharmonicLift:true`):** 1:04 «серия нижних отскоков»; 1:20 «верх!»; 1:27 «верх!»; 1:33 «два верхних рядом»; 2:01 «нижний на месте!»; **2:10 «два верхних рядом на месте!» (новое окно, не в списке 10)**; «до этого момента всё отлично!» (ранее); итог OWNER: «работаем пока по этим!» (рабочий набор 1:04,1:20,1:27,1:33,2:01,2:10). Классификация: 1:04/1:20/1:27/1:33/2:01 → `unchanged`/not fixed (`OWNER_CONFIRMED`); 2:10 → `OBSERVATION / NEEDS_REVIEW`.
- **BP-01 (octave-up):** 1:20 «верх!» — OWNER_CONFIRMED; sweep P up 1→0, но arm slice up4 (79.35 Δ−0.65, 80.95 Δ+0.95, 83.94–83.96), baseline slice up15; 1:27 — P 0→0, arm slice up20 (runs 83.41,84.60,85.78,90.75,91.22–91.34); 1:33 — arm P up0/down0, но arm slice up24 (91.20–91.35 n8, 93.76–93.78 n2, 95.42–95.47 n3, 95.51–95.64 n7); **2:10 (новое окно, OBSERVATION, вне A-корпуса)** — ±0.5 c 0 oct у baseline/arm (out_while_ref_gap 31/47; refActive 10/47), slice 16↓/41↑=57 → 11↓/18↑=29, arm up runs 125.85–125.90 n3, 127.71–127.90 n10, 133.41–133.47 n4, down run 133.19–133.38 n10; ветки baseline onset_tail33/octave_2tau_other25, arm onset_tail21/octave_2tau_other7. **Факт: верхние остаются в срезе (в ±0.5 c у arm 0); визуально OWNER видит участок шире ±0.5 c.**
- **BP-02 (octave-down):** 1:04 «серия нижних отскоков» — OWNER_CONFIRMED; arm P down0/up6 = baseline; slice down16→8/up30→25; lower series persists (down-runs 62.93–62.97 n3, 63.05–63.10 n3, 63.44–63.46 n2); far +2 P/+1 S. 2:01 «нижний на месте!» — arm P down5/up0 (base down6/up6; 4 new down from ok 120.523–120.907), slice down6/up11; OWNER прав — нижний остался.
- **Статусы:** BP-01 и BP-02 → `active/testing — PILOT 2 applied, no visible gain on these OWNER windows; decision pending OWNER`. Прежние записи не удалялись.
- **Артефакты:** ledger `team-m/reports/pilot-sublift-2026-12-17/RETEST-01c-2026-12-17.md` SHA `3a9b13554fef4a943709039b3d8b4636d134dd9eb476452d1bafe81899939c6d` / `.json` SHA `f2090d5260184406369d6a78ff7311b98ca039c539ab18bbf479c651fcf6ffb6` (§7 OWNER feedback); 2:10 `BTH-2M10-2026-12-17.md` SHA `f233c8ed1ecb9dc7d65aead38b9652d3414910facc7459b8c12737a224d44404` / `.json` SHA `1138de883db6fcb2185447faf09e5a112c1805b236b0c9f5c48846937a961b7f`; копии — outbox `2026-12-17_2215__006__007__…`, `beLive-bridge/board/006/`; DIAGNOSTICS-LOG.


## OWNER RETEST-01c (22:05; 5 скринов BTH FULL Y, после PILOT 2) · append-only · 2026-12-17T22:16:27+03:00

- **OWNER:** 1:04 — «серия нижних отскоков»; 1:20 — «верх!»; 1:27 — «верх!»; 1:33 — «два верхних рядом»; 2:01 — «нижний на месте!»; **2:10 — «два верхних рядом на месте!» (новое окно)**; «до 1:04 всё отлично!» (ранее); «работаем пока по этим!» (рабочий набор: 1:04,1:20,1:27,1:33,2:01,2:10). Скрины — в чате (файлы в репо не сохранялись).
- **Классификация:** 1:04, 1:20, 1:27, 1:33, 2:01 — **unchanged / not fixed** (`OWNER_CONFIRMED`): 1:04 — серия нижних остаётся (arm P up6/down0 = baseline; slice down8, runs 62.93–62.97/63.05–63.10/63.44–63.46; far +2 P); 1:20 — sweep давал 1→0, но arm slice up4 (79.35/80.95/83.94–83.96) при baseline up15 → OWNER видит верх; 1:27 — primary 0→0, arm slice up20 (83.41/84.60/85.78/90.75/91.22–91.34); 1:33 — arm P up0/down0 (sweep 7→0), но slice up24 (91.20–91.35 n8, 93.76–93.78 n2, 95.42–95.64) → OWNER видит два верхних рядом; 2:01 — arm down5/up0 (4 новых down из ok 120.523–120.907) → OWNER прав «нижний на месте». **2:10 — новая запись `OBSERVATION / NEEDS_REVIEW`** (OWNER_CONFIRMED визуально; вне A-корпуса): ±0.5 c 0 oct у baseline и arm (refActive 10/47); slice baseline 16↓/41↑ → arm 11↓/18↑; arm up runs 125.85–125.90 n3, 127.71–127.90 n10, 133.41–133.47 n4; down run 133.19–133.38 n10; ветки baseline onset_tail33/octave_2tau_other25, arm onset_tail21/octave_2tau_other7. Отчёт: `BTH-2M10-2026-12-17.md` SHA `f233c8ed1ecb9dc7d65aead38b9652d3414910facc7459b8c12737a224d44404` / `.json` SHA `1138de883db6fcb2185447faf09e5a112c1805b236b0c9f5c48846937a961b7f`.
- **Статус PILOT 2 (BP-01/BP-02):** `active/testing — PILOT 2 applied, no visible gain on these OWNER windows; decision pending OWNER (rollback/keep; 006 не откатывает)`. BP-01 — 1:20/1:27/1:33/2:10 up persist; BP-02 — 1:04/2:01 lower persist. Прежние записи не удалялись.
- **Ledger:** `team-m/reports/pilot-sublift-2026-12-17/RETEST-01c-2026-12-17.md` SHA `3a9b13554fef4a943709039b3d8b4636d134dd9eb476452d1bafe81899939c6d` / `.json` SHA `f2090d5260184406369d6a78ff7311b98ca039c539ab18bbf479c651fcf6ffb6` (§7 OWNER feedback + факт-проверка).
- **Предложение следующего кандидата (только предложение, не делать):** верхние ошибки — разобрать ветки `onset_tail`/`octave_2tau_other` в срезе 2:10 (127.71–127.90 n10; 133.41–133.47 n4) и 1:33 (91.20–91.35 n8; 95.51–95.64 n7); сравнить с baseline; без правок/порогов до слова OWNER.


## PILOT 2 REVERTED (OWNER 17.12 ~22:35; MICRO-PACK 04) — baseline restored · append-only · 2026-12-17T22:50:49+03:00

- **OWNER «откат» → PILOT 2 (`subharmonicLift:true` в F1 precompute) откачен оператором (MICRO-PACK 04, `OPERATOR-MICRO-PACK-04-REVERT-PILOT2.md` SHA `64ea7e710e9101e6013d90ebbc3ebe70b50c65758733cb31ad33721cb4207fbb`):** `src/sandbox702/pitchline/f1-precompute.service.ts:50` = `const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false } as const` (1 строка обратно; прочие dirty-правки файла не тронуты; файл SHA `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446`). **Verify 007:** tsc exit 0; vitest 10/10 файлов, 108/108 passed; `src/` porcelain 82; `subharmonicLift` в git diff НЕТ; не закоммичено (HEAD `b44d2b1`). Проверка 006 (read-only): строка 50 ok; `subharmonicLift` в файле нет; HEAD `b44d2b1`; dirty 465; src porcelain 82.
- **Итог PILOT 2:** `rejected/reverted` — на окнах OWNER (1:04/1:20/1:27/1:33/2:01/2:10) видимого выигрыша не было; **baseline restored 22:35**. Прежние записи не удалялись.
- **Статусы:** **BP-01 → `open`** (верхние остаются: 1:20/1:27/1:33/2:10; нужен новый кандидат); **BP-02 → `known-finding/open`** (1:04 — серия нижних остаётся; 2:01 lower остаётся); пометка «PILOT 2 rejected/reverted; baseline restored 22:35». **2:10 — `OBSERVATION/NEEDS_REVIEW`** как было (вне A-корпуса).
- **UPPER-BRANCHES (read-only разбор под верхние, 5 окон OWNER):** `team-m/reports/bug-profiles/bth-full-2026-12-17/upper-branches/UPPER-BRANCHES-2026-12-17.md` SHA `4a035081470cda9afa02c76a51b35b8db8865c72485732369a6caf5b60fb9643` / `.json` SHA `e0095d721a2ece85eb948c4addedee69c37346b6db668182da29d8eed567288b` — срез up 122 кадра: onset_tail 60 (49.2%), `octave_up_tolerance_first_min` 36 (29.5%), depth_conf_fail 14 (11.5%), `octave_2tau_other` 12 (9.8%); primary ±0.5 c 12 (onset 4, tol 4, 2tau 4). Кандидаты (только предложения): (1) «глубокий 2τ» в `upcoming-notes.ts:236-238`/`:244-248` (tol:0 проба чинит 36/36); (2) гейт `depth>0.5` (`:214`, константа `subharmonic-lift.ts:94`); FINDING — onset (59/60 на границах нот) и 2tau_other без чистого рычага.
- **Ledger RETEST-01c:** `.md` SHA `c2d5087c87166871baada73cb4af5c9ef64f9c107402c3b4854eda9cb660a4d3` / `.json` SHA `ef1259a6017b8f64fdb26fae4cb6b485d94717e45ced23169737d25c5264e245` (§9 — OWNER decision / revert; прежние §7–8 не удалялись).


## UPPER-FIX offline-проработка (007 ~22:58/23:07) — FINDING: winner нет · append-only · 2026-12-17T23:33:25+03:00

- **Что:** 18 вариантов (+base) offline в scratch `team-m/reports/upper-fix-2026-12-17/` (копии `upcoming-notes.ts` + `pitch/*` в `scratch/srcbase`, патчи в `scratch/variants/<id>`, esbuild-бандлы, Node-раннер на 25 срезах: BTH-9 + BTH-2M10 + A-15). `src/` не тронут (porcelain 82).
- **Parity-check:** PASS 25/25 — base-вариант воспроизводит существующий baseline 1:1 (raw diff 0, stab diff 0; 467 кадров/окно).
- **Варианты (fixed/worsened, 25 срезов, raw primary | raw slice):** `tol0` 13/7 | 13/10; `tol002/003/005/007` 12/4, 11/3, 10/2, 6/3 | 17/7, 19/5, 19/5, 17/5; `tol0pick` 8/9 | 10/12; `deep2tau` 7/9 | 10/15; `maxdepth05` 2/0 | 10/2; `oddlen` 0/3 | 5/7; `oddlen_nocond` 0/3 | 6/9; `guardup` 9/2 | 20/0; `guardup_k2` 0/2 | 4/5; `guardup_d05` 10/2 | 22/0; `guardup_tol005` 13/3 | 21/3; `lowprom` 9/9 | 7/17; `lowprom_shallow` 9/6 | 14/8; `guardup_deep2tau` 8/5 | 13/11; `deep2tau_tol005` 9/8 | 12/13.
- **Лучший частичный:** `guardup` (existing odd-comb `guardUp`, score ≥ PI_ODD под g/k → спуск к гипотезе): rawS 20 fixed / 0 worsened, stabS 25/0, stabP 14/1, но rawP 9/2 worsened (`BTH-FULL-08`, `ADJ-92`) и OWNER up остаётся (1:04/1:20/1:27/1:33/2:01/2:10 raw slice up 19/10/21/14/10/18 vs base 30/15/29/22/15/41). Критерий победы не выполнен.
- **Почему:** up = `onset_tail` 49% (границы нот ±0.05 c, окно 2048 нахлёстывает соседнюю ноту) + `octave_up_tolerance_first_min` 29% (локальный минимум на τ/2) + `depth_conf_fail` 11% + `octave_2tau_other` 10%. `tolerance<0.10`/`deep2tau`/`oddlen` режут up, но множат `octave_down` (субгармоника: 1:04 down 16→65, 2:01 down 16→55); `maxDepth 0.5` лечит только depth_conf_fail.
- **Статусы:** BP-01 `open`, BP-02 `known-finding/open` — без изменений; PILOT 2 reverted; baseline restored 22:35. FINDING: одной правкой не решается; нужен отдельный слой/дизайн под `onset_tail` (границы нот) — решение OWNER/007. OWNER кандидатов не показываем.
- **Отчёт:** `team-m/reports/upper-fix-2026-12-17/UPPER-FIX-2026-12-17.md` SHA `c48c392e4da551749cb52093287e332fc7990f4b9dc0b1760bac925c87248379` / `.json` SHA `db418a2de24bcd5d5bb54e5e97383f48f3e96c557ece81a5599a725f976b5dae`; `out/analysis.json` SHA `0f53a3c1b510277018b32b0609735c53068675e255f521009015e991fabea8ce`.


## UPPER-FIX-2 · post-processing (octave-continuity fold) — FINDING: winner нет · append-only · 2026-12-17T23:39:29+03:00

- **Что пробовал (007 23:35):** слой починки октавных скачков в обе стороны поверх base rows (25 срезов, parity PASS 25/25). Правило: серия одной высоты (midi ±1) длиной ≤ Lmax; соседние серии до/после (длина ≥ ctx_min, зазор ≤ gap_max) согласны в октаве; высота серии отличается на 11..14 полутонов → сдвиг серии на ±12 (midi и midiF). Сканы: Lmax∈{3..12} × adjacency × ctx_min∈{2..5} × exact/±3 × gap; raw/stab; 1–3 итерации; связка с guardup.
- **Лучший — fold_raw (mr=8, exact, ctx_min=3):** raw P 14 fixed / 0 worsened; raw S 22 fixed / 1 worsened (`BTH-FULL-07` 2:16); изменено 399 кадров из ~11.7k (3.4%). OWNER raw slice up/dn: 1:04 30/16→28/3; 1:20 15/1→13/1; 1:27 29/4→17/7; 1:33 22/2→15/0; 2:01 15/16→10/10; 2:10 41/16→20/16. **Не обнуляет OWNER.**
- **guardup+fold:** P 6/0, S 16/0 worsened — без worsened, но OWNER up остаётся 13/10/15/14/9/15.
- **fold_stab:** worsened (ADJ-26, BTH-FULL-06, ADJ-11, ADJ-38, ADJ-71).
- **Вывод:** FINDING — fold-слой частично снимает скачки (особенно lower-серию 1:04: down 16→3), но критерий (0 отскоков на 6 окнах OWNER raw/stab/primary/slice + worsened 0 на BTH-9/A-15) не выполнен ни одной конфигурацией. Diff-план не выдаётся (winner нет). Нужно решение 007/OWNER: частичное или продолжать.
- **Отчёт:** `team-m/reports/upper-fix-2026-12-17/UPPER-FIX-2-2026-12-17.md` SHA `287e7da959ff36de282ed326b44e33ccb4a14a392931ec0e5cb32467fbbfc206` / `.json` SHA `2a2f5783c46c828f9db147ed7c6b73c5b0975bdfd1829010a73c260f85d329ac`. `src/` не тронут (porcelain 82).


## UPPER-FIX-3 · note/segment-level reassignment + harmonic evidence — FINDING · append-only · 2026-12-17T23:48:45+03:00

- **Что делал (007 23:47, направление 3):** посчитал аудио-признаки по всем 25 срезам (`out/feat-all.json`: oddCombScore при midiF / при f/2 / при 2f — oF/oH/oU; peakProminence при f и f/2 — pF/pH), разобрал проблемные кадры 2:10 127.795–127.901, 1:27 91.237–91.344, 1:33 91.243–91.349, 1:33 93.099–93.461, 2:01 121.397–121.461; прототипы `seg_odd` / `seg_ratio` (сегменты по pitch class, гэп ≤2, агрегат odd-evidence → −12/+12).
- **Результат:** `seg_odd` fixed 0 / worsened **21 из 25** (changed 943; OWNER up рос: 1:04 30→69, 1:33 22→66, 2:01 15→45, 2:10 41→74); `seg_ratio` fixed 0 / worsened 23 из 25 (changed 2572).
- **Почему:** на 2:10 127.795–127.901 (raw 67 / ref 55) `oF` 32–134, `oH` 0.2–2.7, `oU` 50–156 → гармонический ряд сильнее у ВЕРХНЕЙ октавы; соседние «правильные» 55 (127.752/127.773) — тихие (oF 0.9–4.0). Признак не поддерживает сдвиг к эталону 55 — похоже на сдвиг границы/октавы в MIDI-эталоне. 1:33/1:27 — смесь сильных и затухающих кадров; 2:01 — энергии нижней октавы почти нет (E(f/2) 0.005–0.011).
- **FINDING:** направление 3 winner не даёт; diff-план не выдаётся. Рекомендация 007/OWNER: проверить MIDI-эталон на 2:10 127.7–127.9 (55 vs 67) и границы нот; если эталон верен — нужен новый признак (среди odd-comb/peakProminence/CMND/amb его нет). BP-01 `open`, BP-02 `known-finding/open` — без изменений.
- **Артефакты:** `team-m/reports/upper-fix-2026-12-17/UPPER-FIX-3-2026-12-17.md` SHA `bb5dc19f81c7325d784b6d09862c76d7d27adccf57f2fcabe7d4a07b6bd9d40d` / `.json` SHA `a38b932dbf567f74998a5ad996346942391306ad5ded36959e9b6745e9aeb8fe`; `out/feat-all.json`; `seg_proto.py`; `feat2.mjs`/`spec2.mjs`. `src/` не тронут (82).


## UPPER-FIX-4 · VJ-метрика на stab-контуре — FINDING · append-only · 2026-12-17T23:55:14+03:00

- **Что делал (007 23:55):** проверил, что OWNER видит stab-контур (`ensureF1Source`: raw→stabilizeFrames→buildF1Source→buildContour); ввёл VJ-метрику (серия ≤16 кадров, соседи согласны |prev−next|≤2, отклонение ≥9 полутонов; VJ = ref подтверждает контекст и не серию); разобрал 6 окон OWNER, ref-артефакты, пересчитал кандидатов по VJ.
- **VJ baseline (stab, 6 окон OWNER):** 1:04 **7**, 1:20 **1**, 1:27 **3**, 1:33 **5**, 2:01 **4**, 2:10 **3** = **23**.
- **ref-артефакты (не визуальные отскоки):** 2:10 127.795–127.901 (raw 67 / ref 55) — в stab непрерывный 67 (2-кадровые 55 съедены stabilize), гармоники сильнее у 67 (E(392)≈0.004–0.010, E(784)/E(1176) сильны) → **не VJ**; 1:33 93.099–93.461 в stab почти исчез.
- **Кандидаты по VJ:** `fold_raw (mr=8)` — OWNER VJ **23→13** (4/1/2/3/2/1), **новых VJ 0**; BTH-9 прочие: 06 5→5, 07 **11→8**, 08 1→1, 09 1→1; A-15 без ухудшения (ADJ-59 6→2, ADJ-71 2→1, ADJ-80 1→0). `guardup→stab` — **47 VJ** (хуже). **VJ-нуля на OWNER нет → FINDING.** Остаются 13 VJ (1:04: 4; 1:20: 1; 1:27: 2; 1:33: 3; 2:01: 2; 2:10: 1).
- **BTH-FULL-07 (2:16):** VJ 11→8 (улучшение); ref-«worsened» (oct 124→125) — артефакт ref-метрики, не визуальный.
- **Diff-план (частичный, НЕ winner):** `fold_notes` (max_run=8, ctx_min=3) перед `stabilizeFrames` в `f1-source.ts` (~строка 166–169) или в `stabilizeFrames`; опцию не добавлять (optionsKey не меняется); не применять до решения OWNER/007.
- **Отчёт:** `UPPER-FIX-4-2026-12-17.md` SHA `87e6aaf8eda68c8cdfda2778dd9d93fc32c146ff794638e982e0acc77412e917` / `.json` `f98a0316ae2212f0c435e69a7053050940c681e2edacc7db9e1adcb75bae4c57`; `out/vj-eval.json`, `out/vj-per-case.json`, `vj_metric.py`, `vj_eval.py`, `stabilize_json.mjs`. `src/` не тронут (82).


## UPPER-FIX-5 · VJ-ориентированный fold — FINDING (VJ_oct→0, но collateral) · append-only · 2026-12-18T00:03:22+03:00

- **Задача 007 23:58:** дожать VJ до 0 на 6 окнах OWNER (pitch-class/context-octave fold).
- **Метрика:** VJ_oct = VJ (ref подтверждает контекст, не серию) с pitch class run ≈ ctx (mod 12, ≤2). Baseline **19**: 1:04 7, 1:20 1, 1:27 3, 1:33 2, 2:01 3, 2:10 3.
- **Прототипы:** `fold_pc(Lmax=7, pctol=2, one_side=False, gap_max=4)` на stab — OWNER VJ_oct **19→0**, новых VJ 0, изменено **438** кадров (VJ 154, ref_gap 176, **ref_run 73**, other 7, none 28), **ref worsened 3** (`BTH-FULL-06`, `ADJ-38`, `ADJ-55`). `fold_major(W16, Lmax=8)` — 19→1 (остаётся `BTH-FULL-03` 83.408 n1 midi 64), changed 687, worsened 3 (`ADJ-11`, `ADJ-38`, `ADJ-55`). combo major→pc — 19→1, changed 786.
- **Вывод:** FINDING — `fold_pc` формально даёт VJ_oct 0 на OWNER без новых VJ, но 73 кадра попадают в `ref_run` (эталон подтверждает скачок → сворачиваем реальные мелодические октавные скачки; пример 1:04 62.84–63.47 — чередование 67/79 при ref=79) и ref worsened 3 окна → не winner. Diff-план кандидата (`fold_pc` после stabilizeFrames в `f1-source.ts`, без новой опции) — НЕ применять.
- **Артефакты:** `UPPER-FIX-5-2026-12-17.md` SHA `bd5b83d7c1ed9d526697197dca6d3a17a65d877a20d98720078d8c5d7c0b1f75` / `.json` `d38e68ec462ce21917331abef6c189ec1e5f0bc57955896899b9392e2b385b52`; `vj_fold.py`, `vj_major.py`, `out/vj-oct-eval.json`, `out/vj-winner-stats.json`. `src/` не тронут (82).


## UPPER-FIX-6 · note-segment majority unify — FINDING · append-only · 2026-12-18T00:09:11+03:00

- **Задача 007 00:06:** дожать коллатераль fold_pc; кандидат C — сегменты по pitch class, голосование октáв.
- **Коллатераль:** fold_pc ref_run 73 — правило без ref не отличает отскок от реального скачка (1:04 62.84–63.47: 67/79 при ref=79 — fold_pc соврал 79→67); fold_major worsened: ADJ-11 (52,10→61,10), ADJ-38 (56.1 53→65, ref 53), ADJ-55 (106.69–107.35 46→58, ref 46), BTH-FULL-06 (133.39 81→69 ref 81; 135.14+ 69→81 ref 69).
- **Кандидат C:** `seg_major(pct1, th0.66, L7)` — OWNER VJ_oct 19→7 (1:04 6, 2:01 1), changed 538, ref fixed 13 / worsened 6; **`seg_major(pct1) → fold_pc`** — OWNER VJ_oct **19→0**, новых VJ 0, changed 705 (VJ 158, ref_gap 204, none 270, **ref_run 70**, other 3), ref fixed 16 / **worsened 3** (`BTH-FULL-06`, `ADJ-38`, `ADJ-55`); `seg → fold_major` 19→0, changed 836, worsened 4 (ADJ-28, ADJ-11, ADJ-38, ADJ-55); `seg → seg(pct2)` 19→7; `seg → fold_pc(L4)` 19→2.
- **Чувствительность (OWNER VJ_oct после):** pct0 11/11/14, pct1 7/7/11, pct2 10/10/11 (th .55/.66/.75).
- **Вывод:** FINDING — VJ_oct-нуль достижим, но коллатераль не ушла (ref worsened 3 + 70 ref_run): в чередующихся октавах (69/81, 53/65, 46/58) большинство сегмента != эталон. Чистого winner нет; diff-план не выдаётся.
- **Отчёт:** `UPPER-FIX-6-2026-12-18.md` SHA `e2afcb76b0239ee40292354ebf7cecfdb410a359a1f96b54913f6ae7334ccb8c` / `.json` `6e0a6eb579a9fd4020eed664dade3ef592085acc47e6c5ec9168525c4419b1da`; `vj_seg.py`. `src/` не тронут (82).


## UPPER-FIX-7 · гармоническая улика (odd-comb f/2,f,2f) — FINDING · append-only · 2026-12-18T00:15:08+03:00

- **Задача 007 00:12:** harmonic salience для выбора октавы (не из структуры midi). Данные: `out/feat-stab-harm.json` (25 срезов stab: oddCombScore f/2,f,2f + peakProminence).
- **Улика на проблемных сегментах:** 1:04 62.84–62.883 (67): sOwn 23.3 vs sCtx(oU) 170.8 → **за 79 ✓** (совпадает с ref); 62.989–63.053 → 45.5–97.2 vs 205–283 → 79; 63.331–63.373 → 14.4–26.4 vs 136–219 → 79; 1:04 63.779 (78, ctx 66) → sOwn 295 vs 29 → за 78 (не трогать); 2:10 127.795–127.901 → oF 32–134 / oH 0.2–2.7 / oU 50–156 → 55 не поддержан (ref-артефакт); **2:10 125.789–125.896 (79, ctx 66/67) → sOwn 117 vs sCtx 36 → за 79 (run)**; 126.195 → 42.9 vs 9.0 → за 79; 133.384 (81) → 493 vs 37 → за 81.
- **Прототипы:** `harmfold(ratio1.0)` — OWNER VJ_oct **19→10**, новых VJ 0, changed **426** (VJ 126, **ref_run 119**, ref_gap 177, other 4), ref fixed 10 / **worsened 9** (BTH-FULL-01, 05, 07, ADJ-27, 28, 29, 38, 55, 71). ratio 0.8 → 11; 1.5 → 13; 2.0 → 13. `seg_octave_harm` (segment-level harmonic unify) — 19→22–27 хуже (newVJ: BTH-FULL-06 5→16, BTH-FULL-07 11→19, BTH-2M10 3→7…).
- **Остаток 10 после harmfold:** 1:04 — 63.779 n6 78, 66.125 n3 54, 68.6 n6 78; 1:33 — 90.709 n5 68; 2:01 — 118.453 n4 54, 121.397 n4 78, 125.792 n6 79; 2:10 — 125.789 n6 79, 126.195 n4 79, 133.384 n5 81. Во всех гармоника за RUN (sOwn>sCtx), а не за контекст.
- **Вывод:** FINDING — гармоническая улика работает на 1:04 (67→79), но не даёт VJ 0 (10 остаются, гармоника за run) и добавляет ref worsened 9 / ref_run 119 → чистого winner нет; diff-план не выдаётся. Нужно решение 007/OWNER.
- **Отчёт:** `UPPER-FIX-7-2026-12-18.md` SHA `cac22d3b26116f0f308e4b2d3004f28d92bf531b8ed7bad2182c794819b03a9c` / `.json` `9382d8a696aa4aadeab79e35a9e4a623df737f7e905e4f52083a9fc61eb7ff9a`; `feat_harm.mjs`, `vj_harm.py`, `vj_harm2.py`. `src/` не тронут (82).


## UPPER-FIX-8 · peak-lattice fit — FINDING · append-only · 2026-12-18T00:19:10+03:00

- **Задача 007 00:18:** последний сигнал — «решётка гармоник» (peak-lattice): score(f0)=Σ(mag/k для пиков в ±45 центов от k·f0) − 0.5·Σ(unexplained); FFT 2048 Hann, пики 80–4000 (top-14, >6×мед. пола).
- **Улика:** 1:04 62.84–62.88 (67) → sc+12(79) 0.25–0.47 vs sc0 0.11–0.35 → **79 ✓** (совпадает с ref); 62.99–63.05 → 0.54–0.62 vs 0.41–0.43 → 79; 63.33–63.37 → 0.44–0.59 vs 0.34–0.38 → 79; 79-кадры sc0 0.47–0.75 (keep). **2:10 125.789–125.896 (79, ref 66): sc0 0.61–0.73 vs sc−12 0.38–0.42 → 79 (run)**; 126.195–126.259 → sc0 0.32–1.0 → 79; 133.384–133.469 → sc0 0.55–0.65 → 81; 127.795–127.901 → sc0 0.10–0.19 → 67 (ref 55 — артефакт).
- **Причина:** пик 797 Гц (125.875) ≈ 784(+28 c) — одновременно k=1 для 79 и k=2 для 67; вес 1/k ⇒ 79. Пик 891 ≈ 880(+21 c) ⇒ 81. Решётка не различает.
- **Прототип segment-level lattice_fold:** OWNER VJ_oct 19→29/28/27/26 (pc1 margin 0–0.4) и 22–23 (pc2) — хуже; newVJ много (BTH-FULL-06 5→17, BTH-FULL-07 11→19–20, BTH-2M10 3→6, ADJ-93 1→7, BTH-FULL-02/03/04…).
- **Вывод: FINDING** — peak-lattice не даёт чистого winner; 1:04 подтверждён, но 2:10 не различает (как oddComb). Diff-план не выдаётся.
- **Отчёт:** `UPPER-FIX-8-2026-12-18.md` SHA `12fe42b81695fbbcc3011540f9d14ab22eb4ed19d56aa3d25c01da687fc36ebf` / `.json` `caf838e7c575a7bedb3c6eced57698b74280f63f1220ed38554d9e44fbd3a814`; `lattice.mjs`, `vj_lattice.py`, `peaks_dump.mjs`, `out/feat-lattice.json`. `src/` не тронут (82).
