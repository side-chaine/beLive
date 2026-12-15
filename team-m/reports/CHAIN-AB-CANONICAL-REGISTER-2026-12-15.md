# 702_1 · CHAIN A/B · RESULTS REGISTER & RETRO · 2026-12-15

**Кому:** OWNER (Никита) · **Копия:** CEO (GPT_11) через OWNER, 007
**От:** 702_1 · **По заданию:** `team-m/reports/702_1-CHAIN-AB-RETRO-PROMPT-2026-12-15.md` (`4add255c…`)
**Режим:** READ-ONLY. Код/конфиг/Git не менялись, агенты не запускались, runtime не запускался.
**Объект:** Chain A/B = 001/002 на `opencode-go/qwen4-max`, 009 на `openai/gpt-6.3-astra`, 14.12.2026:
Stage 0 (+A2), Run A static supplement, Run B protocol, Astra dossier (Phase B).
**Не объект:** поздняя цепочка 001→002→001→009 на `deepseek-v4.1-flash` (Path A / `pitch-core-v2`) — не смешивается.
**Правило:** факт = прочитанный файл/SHA; память доказательством не считается; не установлено → так и пишу.

---

## 0. Вердикт одной строкой

**Пригодились — ЧАСТИЧНО.** Chain A/B дала то, чего не дал бы один проход 007/006/702_1: **систематический статический аудит временного контракта с ID, file:line и состязательной проверкой**, включая 3 находки, которые до неё в команде не звучали (R2-03/RC-02, N-01, N-02/N-03). Но: **ни одна находка не была исправлена в коде**, большинство не дошло до runtime-проверки, часть была переоткрыта позже под новыми именами, а одна (INV-05) была отменена продуктовым решением OWNER. Цепочка дала **карту рисков и словарь ID**, но не дала ни одного измеренного факта о качестве PitchLine.

---

## Q1. Реестр Chain A/B (канонический свод)

Статусы: **STATIC-CONFIRMED** (код/файл прочитан), **MECHANISM** (механизм подтверждён, эффект нет), **RUNTIME-REQUIRED**, **HYPOTHESIS**, **REJECTED**, **CLOSED-RUNTIME** (закрыт наблюдением), **SUPERSEDED** (отменён более поздним решением).
Источники: S0 = `stage-0-2026-12-14/` (`STAGE-0-CLAIM-REGISTER.md` `cdb5b6c1…`, `STAGE-0-FINDINGS-REGISTRY.md` `e5bd0c89…`, `STAGE-0-FINAL-VERDICT.md` `5c6b5da3…`); A2 = `stage-0-2026-12-14/a2/A2-EVIDENCE-AUDIT.md` `41f13f7b…`; RA = `run-a-static-supplement-2026-12-14/RUN-A-CLAIM-REGISTER.md` `804d33e6…`; RB = `run-b-browser-qa-2026-12-14/RUN-B-MANIFEST.md` `ede0fdcf…`; AB = `astra-dossier-2026-12-14/ASTRA-009-RESPONSE-RAW-2026-12-14.md` `7291cf7a…`.

### A. Время: эпохи, латентность, семантика момента

| ID | Суть | Источник | Статус | Значение для продукта |
|---|---|---|---|---|
| F-01 / CLM-01..04 / R2-02 / U1-U2 | DEV V2 эталон штампует `performance.now`, голос — ctx-сэмплы; Bridge трактует всё как ctx-время, perf→ctx конверсии нет | S0 F-01; A2 U1-U2 (`PitchEngineV2Adapter.ts:277-279,299`; `PitchVizBridge.tsx:338`; `pitchviz.ts:116-118`); AB SF-01/02 | STATIC-CONFIRMED (механизм) · величина RUNTIME-REQUIRED | КРИТИЧНО: эталон может быть сдвинут на epochDelta; видимые скачки этим **не доказаны** (A2: `VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN`) |
| A2 main | `DEV: DIFFERENT EPOCH · PROD: NOT-DETERMINABLE` | A2 §2; `A2-002-CHALLENGE.md` `578b241a…` (NOT-OPPOSED) | STATIC-CONFIRMED (DEV) | Развилка: в DEV perf-эпоха эталона не сливается с ctx-эпохой голоса одной функцией `ctxTimeToTransportSec` |
| U3 / U4 / U5 / U6 | Mic-V2: ctx-центр из worklet; PROD V1: `timestamp=ctx.currentTime`, latency=0; один mainCtx; latencySec=output+input симметрично для ref и voice | A2 U3-U6; RA R2-05, R2-08, R2-11 | STATIC-CONFIRMED (точка применения latency — NOT-DETERMINABLE на тот момент) | PROD-ветка не проверена статикой до конца (worklet-поле timestamp) |
| R2-03 / RC-02 | `no_pitch`/`silence` у V2 **без timestamp** → Bridge берёт `ac.currentTime`; в одном буфере чередуются два клока; при `commit>hop` (⇔ `lag≥1` при `hop=F`) возможна инверсия `tContent` → `isMonotonic` ложен → **отказ всей публикации** → контур голоса замирает до 600 с | RA R2-03 (`PitchEngineV2Adapter.ts:302-304,413`; `PitchVizBridge.tsx:338`; `pitchviz.ts:63-66,127-135`; `BUFFER_MS` 600 с); `RUN-A-WAVE1-001-PASS1.md` (config: F=2048, lag=3 → условие `F/2+(lag−1)H>0` истинно при любом H) | MECHANISM · триггер подтверждён config · эффект RUNTIME-REQUIRED | **Сильнейшая находка цепочки.** В текущем дереве механизм на месте (`Adapter:302,304,413` — emit без timestamp) |
| A9 / R2-23 / RC-17 | `162.540 мс` арифметически воспроизводится как `7168/44100` (`=F/2+lag·H`) | RA A9.1; `RUN-A-001-RECONCILIATION.md` RC-17; `WAVE1-ERRATA.md` | CONFIRMED (арифметика) · атрибуция NOT-DETERMINABLE | AB: **ОТКЛОНЕНО** как доказательство отсутствия двойной компенсации |
| N-01 / F1-DET-01 | Медиана YIN (окно 5) публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению (≈85–93 мс при 48/44.1k) | AB N-01 (`yin-processor.js:39-43,155-171,197-209`) | STATIC-CONFIRMED · величина RUNTIME-REQUIRED | Прямо бьёт по цели «меньше октавных ошибок»: формально корректный timestamp с чужой высотой |
| N-02 | Медианный буфер YIN переживает тишину/`no_pitch` → новая фраза оценивается вместе с прошлой | AB N-02 (`yin-processor.js:64-70,102-105,132-134`) | STATIC-CONFIRMED | Альтернативный механизм ложного скачка на атаке |
| N-03 | PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа → блок из двух разорванных участков | AB N-03 (`pcm-capture.processor.js:18-40`) | STATIC-CONFIRMED | Проверять разрывы `blockStartFrame`, не только `blockIndex` |
| N-04 | `validatePublish` не проверяет `meta.sr == meta.clockMap.sr` | AB N-04 (`pitchviz.ts:143-163,345-357`) | STATIC-CONFIRMED | В связке с F-02 усиливает ложное происхождение |
| N-07 | `tContent/sr` ≠ контрактной формуле при ненулевых `tContent0/offsetSec` | AB N-07 (`pitchviz.ts:143-163`) | STATIC-CONFIRMED (матем.) · INSUFFICIENT как активный дефект | Независимый от perf/ctx кандидат на ошибку позиционирования |

### B. Reference, provenance, писатели

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-02 / CLM-07 / R2-12 / RC-04 | `useLivePitchFeed` подменяет ref offline-кадрами, наследуя `meta` бриджа (`stemSha`, `analyzerSha`) при `sr=1000`, `jumpCents=600` | S0 F-02; RA R2-12/RC-04; **уточнено 14.12**: `VISUAL-REGRESSION-ROOTCAUSE-2026-12-14.md:54-56` | STATIC-CONFIRMED (подмена + ложный provenance) · **эффект «на экране не тот контур» сужен**: F1 приходит отдельным пропом и не перебивается feed'ом | Provenance лжёт всегда, когда offline-контур есть; в текущем дереве `useLivePitchFeed.ts:334-348` не менялся |
| F-03 / CLM-09 / R2-19 / RC-06 | Внутри feed два писателя `setData`; `tick()` без `bridgeOwns()`; stem-ветвь тоже уязвима | S0 F-03; RA R2-19/RC-06 | STATIC-CONFIRMED (гард отсутствует) · частота RUNTIME-REQUIRED | Last-write-wins, возможная осцилляция контура |
| F-04 / CLM-10 / R2-17 / RC-05 | Cleanup бриджа не публикует финальный статус; `meta.writer='bridge'` переживает размонтирование; `'off'` не эмитится | S0 F-04; RA RC-05 (`PitchVizBridge.tsx:479-494`) | STATIC-CONFIRMED | Stale payload живёт как live; при `pub=null` — неограниченно |
| F-14 / CLM-11 | Три источника «now»: транспорт-глобал, стор, `__belive.currentTime` | S0 F-14; S0 CLM-11 | STATIC-CONFIRMED · расхождение NOT-TESTED · **НЕ РЕШЕНО** в Stage 0 | Курсор и якорь кадров могут считаться от разных часов |
| F-08 / CLM-18 / R2-18 | `publishRef`/`publishVoice` пишут мимо `validatePublish` и монотонности | S0 F-08; S0 CLM-18 | STATIC-CONFIRMED (латентно, сейчас зовут только тесты) | Дыра API |
| F-09 / CLM-19 | `filterByGeneration` пропускает кадры без `generation` | S0 F-09; S0 CLM-19 | STATIC-CONFIRMED | Немаркированный кадр проходит |
| F-12 / D3a-c | F1 IDB проверяет самосогласованность, не истинность; provenance опциональна; `F1_ALGORITHM_VERSION` — ручной литерал без гейта | S0 F-12, D3a-c (`f1-persistent-cache.ts:53-90`; `f1-source.ts:13-14,36-37`) | STATIC-CONFIRMED · инцидент LOW | Необратимая контаминация кэша |
| F-17..F-24 | Методология/конфиг: устаревшие модели в `.opencode/agent/*.md`; permissions в V1-синтаксисе; лимит 40 строк у 001; 009 не может проверить SHA/HEAD (bash deny); blind держался конструкцией промпта; устаревшая строка о frozen в `007.md:47`; frozen-guard CI не проверяем локально; тарифы Astra не сверены | S0 F-17..F-24 | STATIC-CONFIRMED (факты) · поведение NOT-VERIFIED | Прямо ограничило качество Phase B (document-level, не code-verification) |

### C. Seek / pause / rate / generation / store

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-05 / CLM-12..13 | Seek угадывается порогом 0.35 с вместо события `seek-position-changed`; курсор снапается по 0.25 с | S0 F-05 (`V3StatePublisher.ts:85-97`; `PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347`) | STATIC-CONFIRMED · runtime NOT-TESTED (CR-01: seek NOT-REACHABLE) | Малые seek теряются; курсор и контур расходятся |
| F-06 / CLM-15 / R2-15 / RC-08 | Пауза не замораживает штамп голоса; на resume generation стирает спетое; 002 усилил: постоянный сдвиг `D·H/sr` | S0 F-06; RA RC-08 | STATIC-CONFIRMED · runtime RUNTIME-REQUIRED | Дрейф на паузе |
| F-07 / D2a / Z1 | Rate-асимметрия: курсор компенсирует `playbackRate`, маппер кадров — нет | S0 F-07 (`PitchCanvas.tsx:355-356` vs `pitchviz.ts:116-118`) | STATIC-CONFIRMED · NOT-TESTED | Дрейф при rate≠1; AB: ошибка `(1−r)·Δc` |
| F-13 / CLM-16 | Трим буфера не работает после backward-seek (режет по `t1−head>600 с`) | S0 F-13 (`PitchVizBridge.tsx:45-49`) | Логика VERIFIED · runtime NOT-TESTED | Рост памяти при повторных seek |
| F-15 | Тик стора ≤20 Гц, не 60 Гц, как заявлено комментарием | S0 F-15 (`V3StatePublisher.ts:10-11,160,220-222`) | STATIC-CONFIRMED | Точность `now`/порогов; AB: 20 Гц стора ≠ 20 Гц визуала |
| F-16 / D1a | `requireMeta` молча ставит `sr=44100` | S0 F-16, D1a (`contract.ts:112`) | STATIC-CONFIRMED | Класс инцидента B1; в текущем дереве **на месте** (`contract.ts:112`) |
| CLM-14 / U1 | Ложный seek при rate≥1.5 в скрытой вкладке; 001 уточнил: поток усекается, не пустеет; порог `rate>1.4` | S0 CLM-14/U1 | ОСПОРЕНО частично | Осталось нерешённым |
| F-10 / CLM-20 / U3 | Фокус-пин при уже играющем Play не снимается (deps `[isPlaying]`) | S0 F-10; `PITCH-BROWSER-QA-2026-12-14.md` сц.7 | HYPOTHESIS → **CLOSED-RUNTIME**: Browser QA 14.12 показал pin → Play → `false`, кнопка исчезает | Единственная находка, закрытая наблюдением; дефектом не подтвердилась |

### D. Контур, швы, отрисовка

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-11 / CLM-21 | F1 в split рисуется на полную высоту поверх голосовой полосы | S0 F-11 (`PitchCanvas.tsx:1165-1167,1466-1468`; сейчас `paintF1Reference` :731,:1169,:1474) | STATIC-CONFIRMED | Актуально только для явного `?pvizSplit`; default-режим изменён 14.12 |
| N-05 | Текст M2 фиксирует `conf<0.45`, а `maskStats()` принимает произвольный `confCut` | AB N-05 (`pitchviz.ts:70-73,182-195`) | STATIC-CONFIRMED | Доказанный дефект согласованности при нестандартном аргументе |
| N-06 | Заключительный одиночный шов теряется (`last−openAt=0`) | AB N-06 (`pitchviz.ts:260-275`) | STATIC-CONFIRMED | Потеря шва на правой границе |
| CLM-25 | Мёртвая ветка `anchorWindow` 0.18 | S0 CLM-25 (`notes.ts:110-122`; `PitchCanvas.tsx:445`) | STATIC-CONFIRMED (заметка) | Мёртвый код |
| CLM-24 / INV-05 | `shared` достижим только при `temporalCompatibility==='VERIFIED'`; `RehearsalRail.tsx:417` держит `PROVISIONAL` | S0 CLM-24; A2/M3 | **SUPERSEDED** 14.12: OWNER-решение «одна область по умолчанию»; visual fix → `splitExplicit===true ? 'split' : 'shared'` (`RehearsalRail.tsx:45`), `presentationMode ?? 'shared'` (`PitchCanvas.tsx:739`) | Прежний инвариант MTA §5 отменён продуктовым решением, а не багом |

### E. Чего в Chain A/B НЕ было (важно для честности)

- **clean-режим песочницы** (`refInvisible = clean && !r3Ref`, `PitchCanvas.tsx:755`) и его роль в исчезновении синей Reference — найден 14.12 Browser QA / root-cause, не цепочкой.
- **Инверсия палитры** `ref:#FFB020 / voice:#60A5FA` и оранжевый F1 (`PitchCanvas.tsx:79,1242-1259`) — найдена root-cause 14.12, не цепочкой.
- **mini-PitchLine** в чате Билли — цепочка его не искала; 14.12: `NOT-VERIFIABLE` (отдельного компонента нет).
- **Октавные ошибки как метрика** — не измерялись ни разу (`RE-CENTER` B1: 005-A/B STALE).

### F. Сводные числа цепочки

- Stage 0: 53 записи (15+25+13); ПРИНЯТО/ПОДТВЕРЖДЕНО 34 · ОСПОРЕНО 3 · НЕ РЕШЕНО 8 · ЗАЩИЩЕНО 8. F-01…F-24 (16 архитектурных: 2 CRITICAL, 5 HIGH, 8 MEDIUM, 1 LOW; 8 конфиг/метод).
- A2: 6/6 U1–U6 → CONFIRMED (с оговорками); 4 подпункта NOT-DETERMINABLE; 4 REQUEST-файла не открыты.
- Run A: 63 записи (22+23+18): CONFIRMED 34 · NOT-DETERMINABLE 9 · RUNTIME-REQUIRED/HYPOTHESIS 7 · принято/защищено/усилено 13 · REJECTED 0.
- Run B: `RUN B PROTOCOL READY · RUNTIME NOT RUN`; `PITCH-BROWSER-QA-2026-12-14.md` `dda63e88…`: PASS 3 / FAIL 0 / NOT-REACHABLE 9.
- Astra Phase B: SF-01..SF-05, N-01..N-07, вердикт РЕШЕНО / ОТЛОЖЕНО / ОТКЛОНЕНО.

### G. Расхождения статусов между документами и итоговый статус 702_1

| Расхождение | Что говорят документы | Итог 702_1 |
|---|---|---|
| DEV different epoch | A2: CONFIRMED; Astra SF-02: **INSUFFICIENT** «из первичных файлов не следует» | Не противоречие: у Astra в пакете не было адаптера/бриджа (SF-02 MISSING: adapter, factory, Bridge). Механизм подтверждён 001/002 по whitelist (U1/U2, `A2-002-CHALLENGE` NOT-OPPOSED). **Итог: STATIC-CONFIRMED, величина RUNTIME-REQUIRED** |
| F-02 «подменяет ref» | S0/RA: «пользователь видит не тот контур»; root-cause 14.12: F1 приходит отдельным пропом и feed'ом не перебивается | **Итог: подмена и ложный provenance — CONFIRMED; «на экране не тот контур» — сужено (только ветка без F1)** |
| F-10 pin | S0: HYPOTHESIS-дефект; Browser QA: PASS | **Итог: CLOSED-RUNTIME, не дефект** |
| CLM-24 / INV-05 | S0: «держится»; 14.12: resolver отдаёт `shared` и при PROVISIONAL | **Итог: SUPERSEDED решением OWNER** |
| 162.540 | RA: арифметика CONFIRMED; AB: ОТКЛОНЕНО как доказательство | **Итог: арифметика верна, доказательной силы о кратности нет** |
| R2-03 | RA: MECHANISM · RUNTIME-REQUIRED; config на момент Run A не читался | **Итог: механизм CONFIRMED; триггер `lag≥1` подтверждён config (F=2048, lag=3 — WAVE1); эффект RUNTIME-REQUIRED** |

---

## Q2. Adoption trace (что реально вошло в работу 14–15.12)

| Находка / класс | Куда вошла | Статус | Доказательство |
|---|---|---|---|
| F-01/F-02/F-05/F-06/F-07/F-11/F-14 | `PITCHLINE-SOURCE-INVENTORY-REV01-2026-12-14.md` (строки 133–153) | **adopted** (как вход) | `21f562d4…`: `F1-DET-01`, `CON-01`, `REF-01..03`, `F-06`, `F-07` |
| Классы A–E → 7 бакетов (B1–B7) + тесты PT-01…PT-08 | `RE-CENTER-CONFIRMATION-PACKAGE-2026-12-14.md` §4–§6 | **adopted** (переименовано в `F1-DET-*`, `REF-*`, `CON-*`, `PERF-*`, `NOW-*`, `VPM-*`) | `43299de0…`; 20 упоминаний новых ID |
| F-02 (наследование `meta`/`stemSha`, `sr=1000`, `jumpCents=600`) | `VISUAL-REGRESSION-ROOTCAUSE-2026-12-14.md:54-56` | **adopted / misattributed** — механизм воспроизведён как новый вывод 007, без ссылки на F-02/CLM-07 | `d20e9384…` |
| F-01 (perf-эпоха DEV V2) | Тот же root-cause, §«NOT-VERIFIABLE»; `OPTIMUS-01` §2.1 | **partial**: упомянут как ограничение, не как причина визуала | `OPTIMUS-01` не ссылается на F-01 по ID |
| N-01 / F1-DET-01 (медиана YIN) | `INVENTORY-REV01:133`, `RE-CENTER` B1 | **partial → lost для реализации**: в Phase 3a contract (`d4876082…`) и golden нет; median там — про `refFramesToPoints` (окно 7 voiced), не про YIN | grep по rev 3.4: медиана только display-уровня |
| R2-03 / RC-02 (инверсия `tContent` → отказ публикации) | Ни в одном документе 14.12–15.12 после Run A не всплывает | **lost** (не в Inventory, не в RE-CENTER, не в contract) | grep по `team-m/reports` вне run-a/stage-0/astra — 0 вхождений `R2-03` |
| N-02 / N-03 / N-04 / N-05 / N-06 / N-07 | Только `INVENTORY`/`RE-CENTER` частично (`CON-03`, `CON-04` = N-06/N-07) | **partial** (зафиксированы, не назначены к проверке) | `INVENTORY-REV01:137-153` |
| F-05/F-06/F-07 (seek/pause/rate) | `CR-01` (`CONTROLLED-RUN-01-REPORT`, `744f3ad4…`): seek NOT-REACHABLE, rate PARTIAL, play/pause PASS | **partial**: runtime-прогон сделан, но эти три не закрыты | CR-01 таблица T03 |
| F-10 (pin) | `PITCH-BROWSER-QA-2026-12-14.md` сц.7 | **adopted → closed** | `dda63e88…` |
| F-11 (F1 full height в split) | default-режим изменён на `shared`; в explicit `?pvizSplit` остаётся | **partial / superseded-by-default** | `RehearsalRail.tsx:45`, `PitchCanvas.tsx:739` |
| CLM-24 / INV-05 | Отменён visual fix 14.12 | **superseded** | `RehearsalRail.tsx:45`; operator-007 отчёт |
| F-12/F-16 (кэш, `sr=44100`) | `OPTIMUS-01` фиксирует F1-путь, но не F-12/F-16 | **lost** | `contract.ts:112` без изменений |
| F-17 (дрейф моделей) | Проявился снова: handoff 15.12 фиксирует 001/002/009 = `deepseek-v4.1-flash`, 007 = `subq-savant` | **recurred** | `HANDOFF-CURRENT.md` §8 |
| F-20 (009 не может проверить SHA) | Привело к D-1; Astra-ответ: `ISOLATION NOT GUARANTEED · NOT BLIND · DOCUMENT-LEVEL` | **adopted (как ограничение)** | `ASTRA-009-RESPONSE-RAW` шапка |
| Run B (protocol) | Не запускался; вместо него CR-01 (другой протокол, 007) | **lost / superseded** | `RUN-B-MANIFEST`: `RUNTIME NOT RUN` |
| Код/тесты/инфраструктура | Из Chain A/B **ни один** фикс не применён | **none** | `git status`: изменения 453→455 = только visual fix + operator-007 playhead (PitchCanvas, RehearsalRail, module.css, 3 теста). Коммиты 334538d/d954067/91c52c2/e0476d6 трогают только `HANDOFF-CURRENT.md` |

---

## Q3. Ценность / цена / ограничения — честно

**Что дала цепочка, чего не дал бы один проход 007/006/702_1:**
1. **Состязательный проход по одному и тому же whitelist** (001→002→001) — 002 нашёл то, что 001 пропустил (R2-03, F-02, F-05, F-06), и 001 это признал (P1–P5). Одиночный проход такого не даёт.
2. **Три находки, которых не было ни у кого до этого**: R2-03 (отказ публикации из-за немонотонности), N-01 (медиана YIN vs timestamp), N-02/N-03 (DSP-история и PCM-блоки).
3. **Явная карта владения и инвариантов** с ID и file:line — она стала словарём для `RE-CENTER`, `INVENTORY`, `OPTIMUS`.
4. **Независимая проверка со стороны Astra**: не перечитала код (в пакете не было адаптера), но дала архитектурный вердикт и 12 N-находок по 4 первичным файлам; её `SF-02 INSUFFICIENT` честно указал на неполноту пакета.

**Где цепочка тормозила / давала ложный комфорт:**
- **Одна модель на 001 и 002** (Qwen4 Max) — «blind» процедурный, не модельный; коррелированные слепые зоны (сама цепочка это признаёт).
- **Astra — document-level, не blind**: `ISOLATION NOT GUARANTEED · NOT BLIND`; `ACCESS LOG VERIFIED: NOT-VERIFIABLE`; 009 не может проверить SHA/HEAD/diff (F-20). Её «CONFIRMED по D/V» — не независимое перечитывание.
- **Whitelist-границы съели половину вопросов**: 4 REQUEST-файла (A2) и 10 (Run A) не открыты → 9 NOT-DETERMINABLE, кратность latency не закрыта. Часть этого (config: F/lag) закрылась позже отдельным WAVE1-расширением, часть — только после чтения `pitchviz.ts`.
- **Ноль runtime**: 3 PASS / 9 NOT-REACHABLE; все «эффекты» остались RUNTIME-REQUIRED. Через день CR-01 (007) дал больше проверяемых фактов о runtime, чем вся цепочка.
- **Плоды не собраны**: R2-03 не попал ни в один документ после Run A; 9 NOT-DETERMINABLE не назначены к runtime-проверке; N-01..N-07 не вошли в Phase 3a contract.

**Цена:**
- Astra: **$0.8231532**, 1 вызов, output 10 785 токенов, cache write 37 258 / read 44 893 (`ASTRA-009-USAGE.json`).
- Qwen (подписка, cost 0): Stage 0 output 10 955 (P1) + 32 258 (P2) + PASS3 ≈ 14 068 (кумулятив P1+P3 = 25 023) ≈ 57k output; Run A: 13 915 + 24 029 + ≈11 179 ≈ 49k output; cache read 1.375M + 296k. Per-pass split — NOT-VERIFIABLE.
- Время: Stage 0 + A2 + Run A + Astra + подготовка пакета — один полный день 007.

**Строка:** **пригодились частично** — как статический аудит и словарь рисков (да), как доказательство качества PitchLine или источник исправлений (нет).

---

## Q4. Что делать дальше

**В текущие приоритеты P1 (F1/Reference quality):**
1. **N-01 + N-02 (YIN: медиана и история через тишину)** — прямой кандидат в объяснение октавных скачков/дрожания на атаке; ставится в очередь quality-гейта F1 (unit на реальных функциях + фикстура «тишина → атака»).
2. **R2-03 / RC-02** — проверить в runtime-трассе, есть ли отказ публикации после `no_pitch` (T3.3 или точечный пассивный замер `__pvizBridgeRaw` + стор). Пока не проверено — считать открытым HIGH-риском.
3. **F-01 / A2 (DEV different epoch)** — величина сдвига измеряется в том же runtime-заходе; до замера не патчить (AB Шаг 6: не менять 149.333 мс, R2, пороги DSP, `F1_ALGORITHM_VERSION`).
4. **F-02 provenance** — после того как F1 стал основным источником, остаётся ложный `stemSha`/`analyzerSha` в offline-ветке; это дешёвый фикс, но только по отдельному GO.

**В P2 (Performance):**
- F-15 (20 Гц стора vs 60 Гц RAF) и F-03 (два писателя) — гипотезы для OPTIMUS-замеров (S2/S3), не для патча.
- F-05/F-06/F-07 — нужны runtime-сценарии (seek назад, pause/resume, rate) в quality-гейте.

**В P4 / Phase 3b / quality-гейт:**
- F-12 (IDB truth), F-16 (`sr=44100`), N-04 (`sr` vs `clockMap.sr`), N-05, N-06, N-07 — в quality-гейт и/или Phase 3b (`pitch-core-v2`).
- F-11 — только если `?pvizSplit` возвращается в продукт.

**Закрыть как устаревшее:**
- CLM-24 / INV-05 (отменён OWNER-решением).
- Run B protocol (заменён CR-01; хранить как историю).
- `162.540` как аргумент о кратности (оставить как арифметику).
- F-10 (закрыт Browser QA).
- F-17..F-19, F-22, F-24 — разовые; заменить на «дрейф-чек конфигурации перед прогоном» (F-17 уже повторился 15.12).

**Что закрепить как канон:**
- Предлагаю **`team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`** — свести в один файл Q1 + Q2 + G (расхождения) + SHA источников; он должен стать единственной точкой входа вместо 4 каталогов. Содержимое = таблицы этого отчёта без Q3–Q5. SHA считать после записи.
- Статус-правило: `CONFIRMED (static) ≠ measured`; любой `RUNTIME-REQUIRED` имеет владельца и тест-ID, иначе через день теряется (как R2-03).

**Нужна ли повторная цепочка:**
- **Не сейчас.** Повторять Qwen+Astra на том же whitelist — значит получить те же 9 NOT-DETERMINABLE. Цепочка имеет смысл только по **новому** входу: (а) runtime-трасса (T3.3 / CR-02) или (б) golden-слои Phase 3a (R/C/L) как первичный артефакт.
- Если повторять — с исправлениями методологии: разные модели для 001 и 002; 009 с read-only shell или явным `DOCUMENT-LEVEL`; token-бюджеты вместо лимита строк; обязательный spot-check claim'ов 702_1/007; изолированный каталог пакета.

**Вопросы к CEO/OWNER:**
1. Брать ли N-01/N-02 в текущий quality-гейт F1 или ждать Phase 3b?
2. Разрешить ли точечный runtime-замер R2-03 (без T3.3) — через существующие `__pvizBridgeRaw`/стор?
3. Фиксируем ли `CHAIN-AB-CANONICAL-REGISTER` как канон и архивируем ли 4 исходных каталога в read-only?
4. Нужна ли повторная цепочка на новом входе (golden/runtime) — и с каким бюджетом?

---

## Q5. Актуальность на 15.12 (HEAD `e0476d6`, DIRTY 455, dev `:3000`)

Проверено чтением текущего дерева; код с момента Chain A/B (b2c77fc + 453) изменился только visual fix + playhead cutoff.

| Находка | На 15.12 | Основание |
|---|---|---|
| F-01 (perf-эпоха DEV V2) | **актуально (static)** | `PitchEngineV2Adapter.ts:279` — `performance.now()/1000 - (lag+0.5)*hop/sr` на месте; `pitchviz.ts:116-118` без изменений |
| R2-03 / RC-02 | **актуально (static)** | `PitchEngineV2Adapter.ts:302,304,413` — `no_pitch`/`silence` по-прежнему без `timestamp`; `validatePublish` в `pitchviz.ts:345` не менялся |
| F-02 (feed подмена + provenance) | **актуально (static)** | `useLivePitchFeed.ts:334-348` без изменений |
| F-16 (`sr=44100`) | **актуально (static)** | `contract.ts:112` |
| F-11 (F1 в split) | **частично актуально** | `paintF1Reference` :731/:1169/:1474; split только явный (`?pvizSplit`, `RehearsalRail.tsx:425`) |
| CLM-24 / INV-05 | **неактуально (superseded)** | `RehearsalRail.tsx:45` `splitExplicit===true ? 'split' : 'shared'`; `PitchCanvas.tsx:739` `?? 'shared'` |
| clean-режим / цвет | **не из Chain A/B**; исправлено 14.12 | `PitchCanvas.tsx:79` `ref:'#60A5FA', voice:'#FFB020'`; `refInvisible` :755 остаётся |
| F-05/F-06/F-07 | **актуально · runtime-required** | CR-01: seek NOT-REACHABLE, rate PARTIAL, play/pause PASS |
| N-01..N-07 | **актуально (static)**; в Phase 3a contract не входят | contract rev 3.4 `d4876082…`: медиана только display-уровня (`refFramesToPoints`, окно 7 voiced) |
| Phase 3a (golden/runner) | **не покрывает Chain A/B**: это офлайн-путь F1 (`analyzeVocalsFrames→detectFrameMidi→…`), а не live YIN-процессор и не временные домены бриджа | `phase3a-golden-2026-12-15/`: R `74dbf938…`, C `7558eb6f…`, L `dd5e37e9…`, stats `9a575965…`; CEO verdict `ddcd8d02…`; 007 final report `c65d4dc6…` |
| Поздняя DeepSeek-цепочка (Path A / `pitch-core-v2`) | **отдельный объект**, в этот регистр не входит | — |

---

## Q6. Источники и SHA-256 (проверено чтением)

```text
Stage 0 (cdb5b6c1…, e5bd0c89…, 5c6b5da3…)   stage-0-2026-12-14/
A2 (41f13f7b…, 578b241a…)                    stage-0-2026-12-14/a2/
Run A (804d33e6…, 822440f9…)                 run-a-static-supplement-2026-12-14/
Run B (67843175… protocol, ede0fdcf… manifest) run-b-browser-qa-2026-12-14/
Astra (7291cf7a…, c23128ab…, 0bc9b780…)      astra-dossier-2026-12-14/
RE-CENTER (43299de0…)                        team-m/reports/RE-CENTER-CONFIRMATION-PACKAGE-2026-12-14.md
VISUAL-REGRESSION-ROOTCAUSE (d20e9384…)      team-m/reports/
SOURCE-INVENTORY-REV01 (21f562d4…)           team-m/reports/
PITCH-BROWSER-QA (dda63e88…)                 team-m/reports/
PHASE3A-CEO-VERDICT (ddcd8d02…)               team-m/reports/
007-TO-CEO-PHASE3A-FINAL (c65d4dc6…)          team-m/reports/
Phase 3a contract rev 3.4 (d4876082…)        Downloads/006-TO-CEO-PHASE-3A-CONTRACT-v2-2026-12-14.md (804 строки)
golden #1: R 74dbf938… · C 7558eb6f… · L dd5e37e9… · stats 9a575965… · envelope 0417a74f…
task prompt (4add255c…)                      team-m/reports/702_1-CHAIN-AB-RETRO-PROMPT-2026-12-15.md
```

**Границы этого отчёта:** статика и сверка артефактов; runtime/тесты/браузер не запускались; `tsc`/`vitest` не перепроверялись (приняты числа 007: 69 файлов / 504 теста, `HANDOFF-CURRENT.md` §3); per-pass токены Qwen — NOT-VERIFIABLE; атрибуция `162.540` — NOT-DETERMINABLE; `ACCESS LOG` Astra — NOT-VERIFIABLE.
