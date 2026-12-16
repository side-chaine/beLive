# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · 03-SOURCES · часть 3/5
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T11:00+03:00
# Первоисточники (как есть), разделители ===== FILE: <path> | sha256=… | chars=… =====.
# Продолжение: 03-SOURCES-04.md


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md  | sha256=d2017de3f34269304526c2f355c33ea4555daf5347b5c4b039e7c24d94a602ec | chars=25979 =====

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


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CHAIN-BRIEF-NEXT-STEPS.md  | sha256=9dc8f2c37ee11df71de5add29da9992fd40ffd94e1673344ffa2409813c067b5 | chars=12097 =====

# CHAIN BRIEF · NEXT STEPS · 2026-12-16 · 001 → 002 → 001 → 009

**Основание:** OWNER (Никита) 2026-12-16: «идём широким фронтом! Брифинг → потом цепочка! Вся цепочка будет состоять из DeepSeek V4.1 Flash 1214!» + ответ CEO GPT-11 от 2026-12-16 (план и 6 TASK).
**Состав цепочки:** 001 (первичный аналитик) → 002 (adversarial reviewer) → 001 (reconciler) → 009 (независимый финальный reviewer). Все на `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214).
**Режим:** **READ-ONLY**. Код, конфиги, Git, FROZEN-зоны, golden/Phase 3a-артефакты НЕ менять. Браузер/runtime/mic-эксперименты не запускать. Ничего не редактировать/не писать файлы. У 001/002/009 нет bash — только чтение (`read`) файлов в `/home/nikit/projects/beLive`. Все ссылки — точные `file:line` из реально прочитанного файла; **если файл не открыт/недоступен — писать `NOT-VERIFIABLE`, не реконструировать по памяти.** Не выдавать чужие утверждения за проверенные.

---

## 1. Снимок состояния (2026-12-16 утро; проверить файлы чтением)

- Репо: `/home/nikit/projects/beLive`; ветка `pitch-solutions-2026-12-10`; HEAD `e0476d6`; **DIRTY 459** (рабочее дерево dirty, не чистый checkout); локальный `main`=`origin/main`=`2206273caf3aea8e10beb864e008b6c29aecf48f`; dev `http://localhost:3000/beLive/`.
- Ключевые SHA текущих файлов (это dirty-версии, а не HEAD):
  - `src/components/pitchviz/PitchCanvas.tsx` = `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`
  - `src/sandbox702/PitchVizBridge.tsx` = `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`
  - `src/sandbox702/pitch/PitchEngineV2Adapter.ts` = `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` (Phase 3a-модуль; изменён post-3a по OWNER CONFIRMED; golden #1/rev3.4 не тронуты)
  - `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` = `19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322`
  - `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` = `d17df106831ddc7eea0fb33a45109a3e719066d5ad321019ee4d348acffb2834`
- **Решения CEO/OWNER на 16.12:** Phase 3a P0–P3 — ACCEPT (только исходный сертифицированный снимок модулей и проверенный offline-путь); Contract rev 3.4 §4 S1 — ACCEPT; OWNER CONFIRMED post-3a изменение `PitchEngineV2Adapter.ts`; golden #1 и rev 3.4 не менять; новый SHA адаптера не получает сертификат Phase 3a; историческая строка «GO не выдан; запусков нет» в rev 3.4 — исправлять отдельной errata, не редактируя контракт; Quality Gate F1 v0.1 — DRAFT ACCEPTED AS DESIGN INPUT (не утверждённый gate); N-01/N-02/N-03 — OPEN, NOT-VERIFIED; правки детектора/кода **не разрешены** этим брифингом; Phase 3a заново не открывать; P4 OPEN/NOT-TESTED; Phase 3b не начинать; mic Phase 2 — research only; Optimus — read-only perf baseline; 007Git — без массовых операций, разобрать хвосты/N-9; звук — наблюдение/телеметрия без изменения monitorGain.
- **Главный открытый продуктовый баг:** Voice / user contour (оранжевая линия, `C.voice='#FFB020'`) в **fullscreen / «вся партия»** глючит (обрывы/фрагменты/ступени), в компакте/мини — корректно (OWNER 20:14–20:16: «есть! в самом начале! … в мини еще норм»). Последние данные: `windowedVoice` 1313 кадров / 583 voiced, `0.37…56.25 s` при `ct=56.46`; `windowedRef` 834 кадра, `0.27…56.26 s`; store `errors:[]`, `gen=1`. F1-эталон на весь трек (offline) рисуется ровно.
- **Quality Gate F1 / октавы:** OWNER подтвердил 6 живых октавных ошибок (5↑/1↓); профиль 04-vs-pYIN: медиана |Δ| 0.060 st, raw octave 8.69%, final 4.90% (после med7nc). Draft 702_1: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `...-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`, `...-REVIEW-OPTIMUS-O01-O03-SWODNY-2026-12-15.md`; канон Chain A/B: `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`.
- **FROZEN/не трогать:** `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`, приватные продуктовые поля `_`; golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`), contract rev 3.4, Phase 3a-артефакты/11 модулей (кроме уже зафиксированного post-3a adapter). Любое упоминание защищённого файла — только зафиксировать факт, не предлагать менять.

---

## 2. ШЕСТЬ TASK ДЛЯ ЦЕПОЧКИ (от CEO GPT-11, 2026-12-16; READ-ONLY)

Каждый TASK — проверяемый артефакт-вывод (в отчёте цепочки отдельной секцией). Никаких изменений кода.

### TASK-01 · WHOLE-VOICE-RENDER-TRACE
**Цель:** найти точную причину фрагментов Voice в whole/fullscreen.
Исследовать: `src/components/pitchviz/PitchCanvas.tsx` (в т.ч. `whole`, `wholeMode`, `fpp`, `inWin`, `fromNow`, `paint`, `paintVoiceLayer`, `buildNotes`, `toSeg`, `view`/`windowFor`/`anchorWindow`, `layerVoice`/`layerRef`), `src/components/pitchviz/PitchFullscreen.tsx` (`mode='whole'`, `level='block'`, `forceWindow`), `src/components/RehearsalRail.tsx` (`presentationFromData`, `sessionPitchModel`, `voiceReady`, `presentationMode`, `getNow`, surface), `src/components/pitchviz/useLivePitchFeed.ts` (`pull`, `_offlineFrames` vs `st.voice`, `toPresentation`, `withPresentation`), `src/sandbox702/PitchVizBridge.tsx` (временная целостность, generation, seek, `onMsg`, буферы).
Проверить: абсолютную временную шкалу; формирование `view`; `forceWindow`; `wholeMode`; `fpp > 1`; `paint`/`paintVoiceLayer`; `inWin`/`fromNow`; `buildNotes`/`toSeg`; generation/seek; поведение при `no_pitch`, silence, gap; разную полноту Reference (полный offline F1) и Voice (частичный live с 0/после seek).
**Выход:** `TASK-01-WHOLE-VOICE-RENDER-TRACE.md` (в ответе секция TASK-01) — обязательная таблица:
`| Симптом | Файл:строка | Условие | Доказательство | Уверенность |`
Отдельно: что не удалось подтвердить.
**PASS:** найдено конкретное условие, воспроизводящее дефект, либо доказано, что текущих данных недостаточно и указано минимальное измерение для разделения гипотез.

### TASK-02 · VOICE-RENDER-REFERENCE-DESIGN
**Цель:** предложить единый контракт «данные → изображение» для Reference(F1) и Voice.
Сравнить минимум 3 варианта: (1) frame-based line; (2) pixel-bucket min/max envelope с сохранением gap; (3) segment-first rendering с последующей экранной агрегацией. Оценить: точность; поведение при `fpp < 1`, `= 1`, `> 1`; короткие ноты; silence/no_pitch; частичный live-буфер; длинные треки; производительность; единая абсолютная шкала времени (Voice не растягивать на всю ширину, не начинать с 0 искусственно; до первого/после последнего кадра — «ещё не записано»; сегмент завершается на no_pitch/silence/разрыве/generation/source discontinuity; downsampling не соединяет через gap; envelope сохраняет min/max + границы + количество; честная визуальная семантика уверенности).
**Выход:** архитектурное решение, рекомендуемый вариант, альтернативы, migration scope, acceptance tests (секция TASK-02).
**PASS:** решение не подменяет отсутствующие данные интерполяцией и сохраняет одинаковую временную геометрию между режимами.

### TASK-03 · QG-F1-V0.2-REVIEW
**Цель:** превратить draft Quality Gate в полноценный тестовый контракт.
Исследовать: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `...-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`, baseline 04 vs pYIN, SYN-01…12, CTRL-01…05, HELD-01/02, M1…M10.
Обязательно оспорить: pYIN как reference (не единственная истина; нужны 3 уровня: synthetic known-truth / real adjudicated truth / independent comparator; не смешивать в одну цифру); временное сопоставление и поиск lag; определения octave event; влияние `med7nc` (R — основная метрика, C — контроль, L — вторично); контроль ложных срабатываний; риск переобучения на 6 OWNER-ошибок (сохранить как regression controls); held-out действительно закрытый (train/dev/held-out; один раз после фиксации конфигурации); frame-level vs event-level.
**Выход:** `QG-F1-v0.2-REVIEW.md`, schema JSON, pre-registration proposal (секция TASK-03).
**PASS:** у каждой метрики однозначный знаменатель, у каждого теста — вход, ожидаемый результат и трактовка недостаточных данных.

### TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW
**Цель:** определить, какие гипотезы N-01/N-02/N-03 действительно подтверждаются кодом и как разделить их тестами. Не считать их установленными дефектами только потому, что они есть в отчёте.
Исследовать: `src/audio/pitch/yin-processor.js` / `yin-core.ts` / `pitch-core-v2.ts` / `PitchEngineV2Adapter.ts` / `src/sandbox702/pitchline/f1-source.ts` / `f1-persistent-cache.ts` / `buildContour.ts` / `smoothing.ts` (точные пути проверить по репо).
Гипотезы: **N-01** (медиана YIN окно 5 публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению ≈85–93 мс); **N-02** (медианный буфер YIN переживает тишину/no_pitch); **N-03** (PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа).
**Выход:** causal graph + точные `file:line` + unit-test proposal + expected before/after traces (секция TASK-04); приоритет (CEO предлагает N-03 и N-02 раньше N-01, но проверить).
**PASS:** для каждой гипотезы есть тест, который может её опровергнуть; если тест не может отличить дефект от нормы — не принимается.

### TASK-05 · PHASE3A-REMAINDER-CLOSURE
**Цель:** отдельная карта незакрытых доказательств Phase 3a.
Проверить: P4; full-stem `stats.det`; `reactCommit`; `displayDelivery`; границы Phase 3b; неизменность исходного certified snapshot; последствия post-3a adapter SHA (`7957719a…`→`c997d79d…`, OWNER CONFIRMED, golden #1/rev 3.4 не тронуты).
**Выход:** `PHASE3A-REMAINDER-REGISTER.md` (секция TASK-05): для каждого пункта статус, минимальный evidence package, зависимость, владелец, GO-gate, критерий закрытия.
**PASS:** никакие NOT-VERIFIABLE/NOT-TESTED не превращены в PASS из-за косвенных данных.

### TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW
**Цель:** состязательно проверить широкий roadmap CEO.
Проверить зависимости между A (Voice whole), B (Quality Gate/YIN), Phase 3a остатки, Mic Phase 2, Optimus baseline, 007Git, Sound telemetry. Найти: скрытые общие зависимости; опасные параллельные изменения; конфликтующих владельцев данных; риск нарушения FROZEN; задачи, выполнимые независимо; задачи, требующие OWNER GO. Ориентир CEO: потоки 1 продуктовый (Voice whole + Optimus baseline), 2 качество Pitch (QG + N-01..03 + P4 prep), 3 доказательная база (Phase3a остатки, Phase3b contract prep, reactCommit/displayDelivery), 4 инфраструктура (Mic Phase2, 007Git, Sound telemetry). Правило CEO: исследования можно параллельно; изменения кода — только после независимой проверки/зоны риска/GO.
**Выход:** `CEO-ROADMAP-CHALLENGE.md`, risk register и рекомендуемый execution order (секция TASK-06).
**PASS:** цепочка должна не просто согласиться с планом, а попытаться его опровергнуть; каждое возражение — с конкретным основанием.

---

## 3. Формат и роли этапов цепочки
- **001 (этап 1):** первичный аналитик — прочитать исходники и выполнить TASK-01…06; вернуть отчёт с отдельными секциями TASK-01…TASK-06; каждый TASK ≤ 40 строк (плотно, факты, `file:line`, уверенность, что не проверено). Ничего не менять.
- **002:** adversarial reviewer — прочитать брифинг и отчёт 001, атаковать выводы 001 по каждому TASK (минимум 3 удара по убыванию тяжести; проверить удары по коду/файлам; минимум 1 усиление; вердикт по каждому TASK: ДЕРЖИТ / ТРЕБУЕТ ПАТЧА / ПАДАЕТ + почему). Оспаривать реализацию, не цель OWNER/CEO.
- **001 (reconciler):** прочитать брифинг, свой отчёт 1 и атаку 002; принять/отклонить каждое замечание (с причиной/файлом), дать обновлённые выводы по каждому TASK; отметить, что осталось NOT-VERIFIABLE и какое минимальное измерение нужно.
- **009 (независимый суд):** прочитать брифинг и все три отчёта; по каждому TASK дать ВОПРОС / ЗА / ПРОТИВ / ДОКАЗАТЕЛЬСТВА (пути/строки/файлы, не пересказ) / ВЕРДИКТ (PASS / PARTIAL / FAIL / NOT-VERIFIABLE) + 1 строка почему; обязательно рассмотреть вариант, который НЕ предложила ни одна сторона; для TASK-06 — вердикт по roadmap/рискам.

**Жёсткие запреты:** не менять код/конфиги/Git; не запускать bash/runtime/браузер/mic; не трогать FROZEN/golden/Phase3a-артефакты; не выдумывать SHA/строки; если не прочитал файл — `NOT-VERIFIABLE`; не трактовать брифинг как разрешение на правки кода.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/HELDOUT-COMMITMENT.txt  | sha256=4877b12592ffcab4e9687fab6d10098a8622d24444845c3f7969c7b813933992 | chars=385 =====

HELD-OUT MUTANT POOL COMMITMENT (006, 2026-12-15)
N=8
rule: CEO names position k in [1..8]; 006 runs mutant H_k on runner excerpt path; reveals description+result after execution.
sha256(canonical JSON pool) = ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334
canonical bytes = JSON.stringify(array) UTF-8 compact (separators ',' ':')
pool contents CLOSED until reveal.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/MIC-LATENCY-FINAL-REPORT-2026-12-15.md  | sha256=9980cf9e224783d4c0fc1bda961a97aa975a320b6518d53e796c9d64c28baeb5 | chars=4383 =====

# MIC-LATENCY · FINAL REPORT · PIN #1 ЗАКРЫТ (OWNER ACCEPT) · 2026-12-15

**Кому:** OWNER (Никита), CEO (GPT_11) через OWNER · **От:** 007 / Пич_о
**Основание:** OWNER GO/OVERRIDE `team-m/reports/OWNER-GO-MIC-LATENCY-2026-12-15.md`;
OWNER-закрытие 2026-12-15 ~14:42 MSK: «1 и 2 все сделано! работает! закрывайте! красавчики!»
**Статус:** **ЗАКРЫТО (OWNER ACCEPT)** — задержка микрофонного самомониторинга в Hall/репетиции устранена;
цель «→0 мс» — отдельная будущая research-инициатива (вне scope закрытия).

## 1. Корень (006 investigation + 702_1/OWNER эксперимент)
- **A:** локальный вывод шёл через `<audio srcObject=monitorStream>` (`DeviceManager.ensureMonitorPlaying()`), который гасил `_localTap`;
  буфер медиа-элемента добавлял основную задержку (Web Audio API её не измеряет).
- **B:** G14 `_micDelay = outputLatency` (+52 мс в readout OWNER) добавлял лишний DelayNode в mic-мониторинг.
- **C:** `'default'`-алиас sink (MediaDeviceInfo «System default» = `deviceId:'default'`) в `localStorage`/`_appliedSink` считался
  явным sink → обходил A (readout после #1: `{localTap:0, micDelay:0, monitorEl:true, sink:"default"}`).
- Контекст уже `latencyHint:'interactive'`, constraints echo/noise/AGC off; worklet'ов/второго контекста в мониторе нет — не меняли.

## 2. Применено (только 3 файла; `src/audio/engine-v3/monitor/*` — FROZEN OVERRIDE OWNER)
| Файл | SHA-256 (итог) | Что |
|---|---|---|
| `src/audio/engine-v3/monitor/DeviceManager.ts` | `a13e097d50f9840e…` | A + default-alias: local default/`'default'` → без `<audio>`, `_localTap=1`; explicit sink/restore → элемент; Restore/`setSinkId` fail → failover на локальный путь (не оставлять элемент на дефолте); UI Default → dispose элемента. |
| `src/audio/engine-v3/monitor/MonitorRouter.ts` | `b7cb68db49fe2087…` | B: `setMicMonitor(true)` → `_micCompensationMs=0`, `_micDelay=0` (G14 снят); `_mainDelay`/`setDelayMs`/`setCompensateTarget` не тронуты. |
| `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` | `341df8de49645068…` | K-2/K-4/K-5/K-7 обновлены, K-7b + N-1..N-5 (G14=0, default↔sink, wiring, инвариант, `'default'` alias). |

**Не тронуты:** `ControlDeck`, `MonitorEngine`, `MicSourceV3`, `audioContext`, `aetherBoot`, `latencyProbe`, `MonitorMixPanel`,
`monitor.store`; Phase 3a 11 модулей; golden #1; rev 3.4. Git-коммитов/пушей не было.
**TREE-ID:** HEAD `e0476d6`; **DIRTY 455 → 458** (+3 monitor-файла, осознанно); 11 модулей Phase 3a — без изменений.

## 3. Верификация
- `npx tsc --noEmit` → exit 0 (оператор; 007 перепроверил).
- `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` → **13 passed (13)** (007 перепроверил).
- Полный `npx vitest run` (оператор): 225 файлов — 222 passed / 3 failed (4 теста) в *не связанных* файлах
  (`character/notify-bridge`, `sandbox702/upcoming-notes`, `services/lrc-version-consensus`; таймеры/сеть); monitor-файлы не затронуты —
  отдельный хвост, не блокер.
- **OWNER (живой браузер, Hall + репетиция с треком, проводные наушники):**
  1) readout после #1 показал `micDelay:0`, `sink:"default"`, `monitorEl:true` → выпущен #2 (`'default'` alias);
  2) после hard reload: «ооо вот сейчас лучше!» / «после перезагрузки как будто бы и 20 мс не ощущается!»;
  3) «1 и 2 все сделано! работает!» — подтверждены readout и репетиция с треком (голос/Reference синхронно).
- Ожидаемый финальный readout: `{localTap:1, micDelay:0, monitorEl:false, monitorLive:false}` (OWNER подтвердил «1 сделано»).
- **006:** расследование/дорожная карта `MIC-LATENCY-INVESTIGATION-2026-12-15.md` (`a97fb13a…`); diff-review финальных SHA запрошен
  (`outbox/2026-12-15_1436__007__006__…`); закрытие — по OWNER ACCEPT.

## 4. Итог / что дальше
- **P0-баг задержки закрыт:** локальный мониторинг идёт коротким WebAudio-путём `mic → micInput → _micDelay(0) → _monitorGain →
  _vmixMicGate → _monitorMaster → _localTap → ctx.destination`; `<audio>`-элемент остаётся только для явного не-дефолтного sink/BT.
- Остаточная задержка после reload OWNER не ощущается; «приближение к 0 мс» — отдельная research-фаза (бюджет input/base/output,
  latencyHint/буферы/sink) без правок кода до нового MICRO-PACK/GO.
- Следующие нити: **Phase 3a final ACCEPT CEO + rev 3.4** (в фоне); quality-гейт F1 (draft 702_1, ждёт GO); оранжевая линия
  `fromNow`/F-06/seek-якорь (кандидаты MICRO-PACK после GO); Оптимус (ждёт видео COMPACT+FULL).

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/MIC-LATENCY-PHASE2-RESEARCH-2026-12-15.md  | sha256=24018f1d8124f98861f36c5e0a97ae8d8083f1e03fd2d0857cf22b7976ab2150 | chars=18936 =====

# MIC-LATENCY PHASE 2 · RESEARCH: остаток ~20 мс, `AudioContext.setSinkId`, PulseCalibrator/Default, пути к →0

**Автор:** 006 · **Режим:** read-only research (код/конфиг/Git не менялись; браузер 006 не запускал).
**Основание:** 007 `outbox/2026-12-15_1535__007__006__MIC-LATENCY-PHASE2-RESEARCH-SETSINKID-FLOOR-PULSE.md`;
OWNER: «всё равно где-то 20 мс есть… ставим в статус исследования… будем приближаться к 0 мс».
**Контекст (после #1 закрыт):** A+B+#2 в `src/audio/engine-v3/monitor/*` (`DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`,
`MonitorAwaken.test.ts 341df8de…`), HEAD `e0476d6`, DIRTY 458; путь монитора на Default = `mic → micInput → _micDelay(0) →
_monitorGain → _vmixMicGate → _monitorMaster → _localTap → ctx.destination` (без `<audio>` и без G14). `AudioContext` — один,
`latencyHint:'interactive'` (`audioContext.ts:14`), worklet'ов в мониторе нет; constraints echo/noise/AGC off (`MicSourceV3.ts:73`).

---

## 0. TL;DR

- **«~20 мс» — субъективная оценка OWNER, не замер.** После A+B+#2 в readout остаются только оценки Chrome (`baseLatency ~0.01`,
  `outputLatency 0.04…0.072` — плавал) и невидимые API звенья (вход ADC/драйвер+MediaStreamSource, ОС/DAC/наушники).
  Точный split без физической петли (loopback) невозможен; **физический floor ≠ 0** (ADC + ОС + DAC + буферы).
- **`AudioContext.setSinkId` есть в Chrome с 110** (значит в Chrome 160 есть; MDN: experimental/limited availability, secure context,
  permission, возможен блок `speaker-selection` Permissions-Policy; TS lib 5.9.3 типов ещё не знает → feature-detect/cast).
  Полезен **только для явного sink/BT** (убрать `<audio>`-буфер), но меняет **весь** `ctx.destination` (включая playback-ветку
  `programInput→_defaultBranch→ctx.destination`), т.е. требует продуктового решения по маршрутизации; не для Default (там уже минимум).
- **PulseCalibrator/Line Up на Default:** подтверждаю — после A «мониторная половина» `testPulse`/`_emitPulse` идёт в `monitorStream`
  **без потребителя** (элемента нет на Default) → тиха. Минимальный возврат: новый метод `MonitorRouter.connectMonitorCalibrationPulse(src)`
  → `src.connect(monitorStream); src.connect(_localTap)` (два взаимоисключающих пути: элемент жив → localTap=0; локальный дефолт → элемент отсутствует);
  `_mainDelay`/R8 и VMix не трогаем. Кандидат в отдельный маленький MICRO-PACK (после GO).
- **Ранжирование путей к →0:** (1) пассивный readout/фиксация floor — 0 риска; (2) pulse-фикс Default — low risk, малый; (3) `setSinkId`
  для BT/явного sink — средний, нужен дизайн-выбор; (4) numeric `latencyHint`/sampleRate/буферы/узлы/worklet — выигрыша не ждём;
  (5) BT-латентность и hardware direct monitoring — вне WebAudio; реальный «0 мс» = аппаратный direct monitoring.

---

## 1. Бюджет остатка (~20 мс): что известно, что можно измерить, что — нет

### 1.1 Звенья после A+B+#2 (Default, проводные наушники)

| # | Звено | Измеримо API? | Что известно | Оценка/статус |
|---|---|---|---|---|
| 1 | ADC + драйвер ОС + `getUserMedia` capture buffer | **нет** (WebAudio не отдаёт) | `track.getSettings()` может содержать `sampleRate`/`channelCount` (поле `latency` — проверить наличием, не гарантировано) | проводной: обычно ~5–20 мс; **не измерено** |
| 2 | `MediaStreamAudioSourceNode` (MediaStream → WebAudio) | нет | внутренний буфер источника Chrome | мал, **не измерен**; входит в #1-класс |
| 3 | Граф: gains + `_micDelay(0)` + `_vmixMicGate` + `_monitorMaster` + `_localTap` | нет | DelayNode с 0; gains ~0; render quantum 128 сэмплов = 2.67 мс @48k | ≈0–1 квант |
| 4 | `AudioContext.baseLatency` | **да** (`ctx.baseLatency`) | readout OWNER: `base:0.01` (10 мс) | **~10 мс** — нижняя граница планирования контекста `interactive` |
| 5 | `AudioContext.outputLatency` | **да, но это оценка Chrome** | readout: `out:0.04` (после A+B) … `0.072` (R3); не физический замер | 40–72 мс по оценке Chrome; как «ощущаемый остаток» не подтверждается |
| 6 | ОС-микшер + DAC + наушники | нет | фиксированное железо | вне WebAudio; часть слышимого floor |
| 7 | `<audio>`-элемент | — | **исключён на Default** (A) | 0 |
| 8 | G14 `_micDelay` | — | **исключён** (B) | 0 |

**Вывод по бюджету:** «~20 мс» OWNER — субъективно; измеримая сверху часть — `baseLatency` ~10 мс; `outputLatency` — оценка Chrome,
не физика; вход/железо не видны API. Реальный физический floor (ADC+драйвер+ОС+буфер+ DAC) обычно десятки мс и **не равен 0** —
цель «приближаться к 0» корректна как направление, но «0 мс» недостижим программно (предел — аппаратный direct monitoring в интерфейсе).

### 1.2 Что реально измерить
- **Пассивно (OWNER-readout, без правок кода):** `ctx.baseLatency`, `ctx.outputLatency`, `ctx.sampleRate`, `ctx.state`,
  `localTap/micDelay/monitorEl/device label`, `track.getSettings()` (какие поля есть), `typeof ctx.setSinkId`.
  Сниппет — §5. Отличить «применён ли A» (`monitorEl:false`) и «B» (`micDelay:0`).
- **Только на железе/вне браузера:** физический round-trip (loopback-кабель output→input с делителем): сыграть импульс/клик и снять
  его с микрофона (через `AudioWorklet`/`ScriptProcessor`/запись), измерить задержку между расписанием и приходом — это даст
  сумму (input + output + OS). Лабораторно, отдельная инициатива; в браузере без петли невозможно отделить input от output.
- **Что не является замером:** `outputLatency` (оценка), «20 мс на слух» (субъективно), `AudioContext.baseLatency` в одиночку.

---

## 2. `AudioContext.setSinkId` — исследование (static + docs; runtime — протокол §5, 006 браузер не запускал)

### 2.1 Статус и API
- **Chrome 110+** (Chrome blog «Change the destination output device in Web Audio»: «From Chrome 110, you can use
  `AudioContext.setSinkId()`… available in Chrome 110 or later»). **Chrome 160 (OWNER/producer) — входит; ожидаемо есть.**
- **MDN** (checked 2026-12-15): `AudioContext.setSinkId(sinkId)` — **experimental / limited availability / secure context**;
  `sinkId?: string | AudioSinkOptions` (`{type:'none'}` — «молчащий» выход); свойство `AudioContext.sinkId`, событие `sinkchange`;
  ошибки `InvalidAccessError` / `NotAllowedError` / `NotFoundError`.
  - Для **не-дефолтного** устройства нужен доступ к аудио-устройствам (обычно уже получен через `getUserMedia` — в beLive mic уже acquired);
  - может быть заблокирован **`speaker-selection` Permissions-Policy** (заголовок/мета на проде проверить; локально meta не задан);
  - `''` (пустая строка) = default device; `setSinkId(same sinkId)` — no-op без ошибки.
- **TS:** `node_modules/typescript/lib/lib.dom.d.ts` (TS 5.9.3) `AudioContext.setSinkId`/`sinkId` **не объявляет** (только
  `HTMLMediaElement.setSinkId`). → в коде (если дойдём до MICRO-PACK) только **feature-detect + cast**:
  `if ('setSinkId' in AudioContext.prototype)`. Конструктор `new AudioContext({sinkId})` тоже описан в Chrome blog, но в типах нет;
  наш ctx — синглтон, создаётся заранее → нужен именно runtime `ctx.setSinkId(deviceId)`.

### 2.2 Чем отличается от `<audio>.setSinkId`
| | `<audio>.setSinkId` (сейчас) | `AudioContext.setSinkId` (кандидат) |
|---|---|---|
| Что переключает | только медиа-элемент (свой `monitorStream`/`mainStream`) | **весь `ctx.destination`** — а это и `_defaultBranch` (playback), и `_localTap` (монитор), и `_vmixMaster` |
| Буфер | медиа-элемент добавляет свой буфер (для BT — сверху к BT-латентности) | нет элемента → нет его буфера; путь = WebAudio → устройство |
| Граф | монитор идёт через `monitorStream` → элемент | монитор идёт напрямую `_localTap → ctx.destination` (как на Default) |
| Гранулярность | 🎧-селект (monitor) и main раздельно | переключает **оба** пути одновременно (playback + монитор) |
| Поддержка | Chrome/Chromium давно; iOS — нет | Chrome 110+; secure context; permission; policy `speaker-selection`; Safari/Firefox — нет |

### 2.3 Можно ли убрать `<audio>`-элемент для BT/не-Default
- **Технически да** (Chrome): `ctx.setSinkId(explicitId)` → весь выход контекста на выбранное устройство; элемент монитора не нужен;
  `_localTap` остаётся 1; fail/`NotAllowedError` → откат на текущий элемент-путь (fallback).
- **НО продуктовая неоднозначность:** сейчас 🎧-селект в `MonitorMixPanel` (`:321-324`) меняет только **monitor**-элемент;
  playback (`programInput → _defaultBranch → ctx.destination`) идёт на системный Default (а main-путь — на `mainDeviceId` через `_mainEl`).
  Если переключить `ctx.setSinkId` на BT-наушники, **playback тоже уйдёт в BT** (и `_localTap` тоже). Это может быть даже желаемо
  (петь под трек в тех же наушниках), но это **изменение семантики «monitor device»** — нужно решение OWNER/007 (не техническое по умолчанию).
  Разделить playback/main/monitor на разные устройства без элементов можно только отдельными контекстами (дорого/рискованно) — не предлагать.
- **Выигрыш:** убирает буфер элемента на не-Default; на Default ничего не меняет (там уже нет элемента). Реальную экономию в мс
  без замера не обещаем; BT-латентность (~100–200 мс) остаётся BT-доменом (Line Up/`delayMs`).
- **Риски:** policy/permission отказ; изменение маршрута playback; нестабильность при переключении на лету (тест с 🎤 ON); нет Safari/iOS;
  типы TS отсутствуют. **Fallback обязателен:** `'setSinkId' in AudioContext.prototype` → try/catch → текущий `<audio>`-путь.
- **Рекомендация:** исследовать как **кандидат для явного sink/BT**, НЕ для Default; после решения OWNER по семантике маршрута —
  отдельный MICRO-PACK с feature-detect + fallback + тесты (mock `ctx.setSinkId`). Сейчас — только протокол проверки наличия (§5).

---

## 3. `PulseCalibrator.testPulse` / Line Up на локальном Default — подтверждение и минимальный возврат

**Подтверждаю факт (по коду после A):**
- `PulseCalibrator.ts:52` — `_emitPulse`: `gain.connect(this._router.monitorStream as any)` (BT/мониторная половина) + `:53` `connectCalibrationPulse(gain)` → `_mainDelay` (main).
- `PulseCalibrator.ts:103` — `testPulse`: `mk(this._router.monitorStream as any)` + `mk(this._router.mainStream as any)`.
- После A на Default `monitorStream` **никто не проигрывает** (элемент не создаётся; играет только `_localTap → ctx.destination`).
  → мониторная половина `testPulse` и `_emitPulse` (Line Up) **тиха**; main-половина по-прежнему идёт в `_mainEl`/`mainStream` (если `MonitorEngine.enable` создал main-элемент — `MonitorEngine.ts:111`).
- Line Up/калибровка — домен BT/явного sink (там элемент есть), но кнопки доступны и на Default — тишина в мониторе.

**Минимальный возврат (кандидат в MICRO-PACK, после GO; НЕ возвращает задержку mic-монитора):**
1. `MonitorRouter.ts`: новый метод (рядом с `connectCalibrationPulse`, `:279-282`):
   ```ts
   /** Калибровочный импульс в мониторный путь: оба взаимоисключающих выхода (элемент ↔ localTap). */
   connectMonitorCalibrationPulse(source: AudioNode): void {
     try { source.connect(this.monitorStream) } catch {}
     try { source.connect(this._localTap) } catch {}
   }
   ```
   Почему так: `monitorStream` слышен только когда жив `<audio>` (явный sink — `_localTap` тогда 0); `_localTap` слышен только на локальном
   Default (элемента нет); **ровно один путь активен всегда** → нет удвоения. Подключение к `_localTap` минует `_monitorMaster`
   (громкость monitor master) — как и раньше импульс шёл мимо неё (напрямую в `monitorStream`), поведение по громкости сохраняется.
2. `PulseCalibrator.ts`: заменить `gain.connect(this._router.monitorStream as any)` (`:52`) на `this._router.connectMonitorCalibrationPulse(gain)`;
   в `testPulse` (`:103`) мониторную половину слать через `connectMonitorCalibrationPulse` (main — как сейчас `mainStream`).
3. **Не трогаем:** `_mainDelay`/R8 (`connectCalibrationPulse` `:279`), `_vmixMicGate` (импульс идёт мимо, как раньше), mic-монитор (0 мс),
   `setCompensate*`. VMix: `_localTap`/`monitorStream` не гейтятся VMix-гейтом — как и раньше.
4. Тесты (в MONITOR-тестах): spy: `connectMonitorCalibrationPulse(node)` → `node.connect` вызван с `monitorStream` и `localTap`;
   default vs explicit sink не меняют pulse-логику; (опционально) `testPulse` не бросает при отсутствии элемента.
5. Риск: минимальный; edge — `localTap` ramp 20 мс (не важно для импульса 60 мс+); при переключении маршрутов во время Line Up — импульс может
   быть слышен один раз в активном на тот момент пути (ожидаемо). **Сложность низкая** (2 файла, ~10 строк + тест).

---

## 4. Другие варианты приближения к 0 — оценка и ранжирование

| Ранг | Вариант | Что даёт | Риск | Сложность | Вердикт |
|---|---|---|---|---|---|
| 1 | **Пассивный readout + фиксация floor** (сниппет §5; без правок продукта) | Доказательная база: `base/output/sampleRate/state`, `track settings`, наличие `setSinkId`, подтверждение `monitorEl:false/micDelay:0` | 0 | 0 (док/протокол) | **Делать сейчас** (OWNER/007); без обещаний мс |
| 2 | **PulseCalibrator/Line Up на Default** (§3) | Возвращает слышимость testPulse/Line Up в мониторе на Default; задержку не добавляет | низкий | низкая | **Кандидат MICRO-PACK** (после GO) |
| 3 | **`AudioContext.setSinkId`** для явного sink/BT (§2) | Убирает `<audio>`-буфер на не-Default; путь как на Default | средний (policy/permission, семантика маршрута: уведёт и playback; iOS/Safari нет) | средняя (feature-detect/fallback/mock-тесты) | **Исследовать/решить семантику**; отдельный MICRO-PACK; не для Default |
| 4 | `latencyHint` numeric (`new AudioContext({latencyHint:0.005})`), `sampleRate`, размер буфера | Ожидаемого выигрыша нет: `interactive` уже минимальная категория; numeric в Chrome исторически не опускает ниже interactive/рендер-кванта 128 (2.67 мс); смена sampleRate ломает/смещает 48k-стемы | средний/высокий при sampleRate | — | **Не делать** (проверка numeric = protocol-only, без надежд) |
| 5 | Убрать `_micDelay` узел из графа (сейчас 0) | ~0 (DelayNode с 0 не даёт слышимой задержки; Static Output Bus запрещает disconnect/перестройку) | ломает контракт графа/тесты | — | **Не делать** |
| 6 | AudioWorklet / `MediaStreamTrackProcessor` / второй контекст | Не быстрее прямого `MediaStreamSource → destination`; добавляет квант обработки/сложность; второй контекст = отдельный outputLatency (см. `latencyProbe`, DEV-only) | средний | высокая | **Не делать** |
| 7 | BT-домен (BT-наушники) | BT-латентность ~100–200 мс — кодек/буферы; веб-приложение не уменьшает; Line Up/`delayMs` выравнивает только относительный сдвиг (задерживая другой путь) | — | — | **Отдельный домен**; `setSinkId` может убрать лишь добавку элемента (п.3) |
| 8 | Hardware direct monitoring (аудио-интерфейс: mic→phones на железе) | Реальный «0 мс» (без ADC→браузер→DAC) | вне браузера; продукт лишь может документировать | — | **Физический предел**; вне WebAudio |

**Итог по «→0»:** после A+B+#2 остаток — `interactive`-контекст (`baseLatency` ~10 мс) + вход/драйвер/ADC + ОС/DAC/наушники;
программно ниже можно только: (а) не добавлять лишнего (сделано), (б) для не-Default убрать буфер элемента (`setSinkId` — с решением по маршруту),
(в) аппаратный direct monitoring как физический floor. **Обещать «0 мс» нельзя.**

---

## 5. Протокол OWNER/007 — пассивные замеры остатка и проверка API (браузер запускает 007/OWNER; 006 — нет)

**A. Пассивный readout остатка (без изменений кода; Chrome, проводные наушники, dev `localhost:3000/beLive/` без `?s702=1`):**
```js
(() => { const b=window.__belive||{}; const r=b.monitorRouter, dm=b.deviceManager, c=b.pipeline&&b.pipeline.ctx;
  const el=dm&&dm._monitorEl; let tilt=null;
  try { const st=b.micSource&&b.micSource._stream; const tr=st&&st.getAudioTracks&&st.getAudioTracks()[0];
        tilt=tr&&tr.getSettings?tr.getSettings():null; } catch {}
  let sinkApi={}; try { sinkApi={ setSinkIdProto:'setSinkId' in AudioContext.prototype, sinkIdProp:'sinkId' in AudioContext.prototype,
        canConstruct: (()=>{ try { const x=new AudioContext(); const v='setSinkId' in x && 'sinkId' in x; x.close(); return v; } catch { return false; } })() }; } catch {}
  return { localTap: r&&+r._localTap.gain.value.toFixed(3), micDelay: r&&+r._micDelay.delayTime.value.toFixed(3),
    monitorEl: !!el, monitorLive: !!(dm&&dm.monitorElementLive),
    base: c?+c.baseLatency.toFixed(4):undefined, out: c?+((c.outputLatency||0).toFixed(4)):undefined,
    sr: c&&c.sampleRate, ctxState: c&&c.state, hint: (c&&c.latencyHint)||undefined,
    sink: dm&&dm._appliedSink?dm._appliedSink.monitor:undefined, trackSettings: tilt, sinkApi, ua: navigator.userAgent }; })()
```
Шаги: 1) Hall, 🎤 ON → снять JSON (ожидаемо `localTap:1, micDelay:0, monitorEl:false`; зафиксировать `base`/`out`/`trackSettings`).
2) Повторить 3 раза с паузой 1 с — увидеть, плавает ли `outputLatency` (оценка Chrome). 3) Репетиция с треком → тот же readout.
4) Описать словами «остаток ощущается/нет» — это **субъективно**, не замер. 5) (опц.) BT/явный sink: select → readout (`monitorEl:true, localTap:0`), вернуть Default.
**B. Проверка `AudioContext.setSinkId` (отдельная вкладка/контекст, не ломая app):** сниппет `sinkApi` выше даёт наличие; функционально —
на одноразовом `const x=new AudioContext()` (после жеста/с `resume()`) сыграть короткий `OscillatorNode` и `await x.setSinkId(deviceId)`
(взять `deviceId` из `await navigator.mediaDevices.enumerateDevices()`), зафиксировать `x.sinkId`/ошибку (`NotAllowedError`/`NotFoundError`/`InvalidAccessError`),
затем `x.close()`. Отдельно проверить на проде: не блокирует ли `speaker-selection` policy (ошибка/консоль).
**C. (Лабораторно, вне WebAudio-API):** loopback кабель output→input (с делителем) + импульс — единственный способ получить физический
round-trip; опционально, отдельной задачей.

---

## 6. Что НЕ доказано / границы

- «~20 мс» — субъективно; численного замера остатка нет. `outputLatency` — оценка Chrome (плавал 0.04–0.072), не физика.
- Вклад входа (`getUserMedia`/MediaStreamSource) и железа — не измерен; без loopback не отделим от `baseLatency`.
- `AudioContext.setSinkId` в Chrome 160 **не проверен runtime** (static: Chrome 110+ / MDN experimental); наличие/поведение — по протоколу §5B.
- Выигрыш `setSinkId` для BT в мс не измерен; BT-латентность остаётся BT-доменом.
- PulseCalibrator-фикс — предложение (2 файла), не применялся; требует GO/MICRO-PACK.
- Код не менялся: HEAD `e0476d6`, DIRTY 458 (3 monitor-файла после #1/#2); golden #1/rev 3.4 не тронуты.
  SHA на момент исследования: `DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`, `PulseCalibrator.ts 19c7bc0f…`,
  `audioContext.ts 0c5f25c9…`, `MicSourceV3.ts f834e8f3…`, `MonitorAwaken.test.ts 341df8de…`.

## 7. Что нужно от 007/OWNER
1. **Протокол §5A** — OWNER/007 снимают readout остатка (base/output/track settings/sinkApi) — это даст фактическую базу «→0».
2. **PulseCalibrator-fix** (§3) — согласовать как кандидат в MICRO-PACK (2 файла + тест), после GO.
3. **`setSinkId`** — решение OWNER/007 по семантике маршрута (переключать ли playback вместе с monitor), затем кандидат в MICRO-PACK (feature-detect + fallback);
   до этого — только проверка наличия (§5B).
4. Всё остальное (numeric latencyHint, узлы, worklet, BT, hardware) — не делать/документировать как границы.

— 006, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-01-FULL-MAP-2026-12-15.md  | sha256=5374e300b78216e38076ee03662bcab9e31044642572790d6750b4ed71019674 | chars=27620 =====

# OPTIMUS-01 · FULL — КАРТА И ФАКТЫ · 2026-12-15

**Задача:** O-01 (первый заход Оптимуса). **Режим:** READ-ONLY; код/конфиг/git/golden не менялись; браузер/Playwright/тяжёлые прогоны не запускались.
**Канон-снапшот (живое чтение 2026-12-15):** ветка `pitch-solutions-2026-12-10` · HEAD `e0476d6` · DIRTY 455 · dev `http://localhost:3000/beLive/`.
**SHA-256 живых файлов (16 hex):** `PitchCanvas.tsx e3e10f7cd9637ad0` · `useLivePitchFeed.ts c8777aeccab6109b` · `RehearsalRail.tsx 7ffb56690dd4a890` · `PitchFullscreen.tsx e9bf3e15902de250` · `session-viewport.ts a6013bc5ea710429` · `upcoming-notes.ts ec4e4f900e7fbe27` · `f1-precompute.service.ts b01a2a2c31bbe9c3` · `f1-source.ts 76a67a6bc29437d7` · `PitchVizBridge.tsx 5d242130668c8294` · `Sandbox702Layer.tsx 14f0befc8e6530c5` · `perf-probe.ts c5697321e4fd9f2e`.
**Правило доказательств:** код — источник факта; всё, что не подтверждено кодом/артефактом, помечено `ГИПОТЕЗА`. Числа из golden помечены источником.

Масштаб данных (golden Phase 3a, `team-m/reports/phase3a-golden-2026-12-15/`): полный стем `Metallica - The Unforgiven II_vocals.mp3` → **18 583 кадра** (hop 1024 @48 kHz, 396.4 с); `layer-R`: voiced `midi != null` = **11 355**; при `conf>=0.5` (lineConfFloor F1) ≈ **9 898** (расчёт по `layer-R.ndjson`); `layer-L-stats.det.json`: med7nc `voicedIn 11355 → voicedOut 11315`, `gaps 40`, `jumpsBefore 1943 → jumpsAfter 186`, `rejected 0`. Оценка структуры F1-контура по golden-R с параметрами `variantContourParams(Y)` (`f1Params(48000,1024)`): ~1062 сегмента / ~415 нот (оценка автора, не замер runtime; `f1-source.ts:81-97`, `upcoming-notes.ts:803-832`).

---

## 1. Что такое «Full» — три разные поверхности (не путать)

| # | Название | Вход | Что реально делает | file:line |
|---|---|---|---|---|
| F-01 | **«весь трек»** (`wholeSong`) | кнопка в шапке PITCH «весь трек» | `openSurface('wholeSong')` → `surface='wholeSong'`; `viewport.requestMode('whole', level)`; рендер `PitchFullscreen` без `mode` → `mode='whole'`; внутренний `level='block'`; окно вьюпорта `[-0.3, tMax+0.3]` — **вся партия в одну ширину**; compact-полотно под оверлеем `paused` | `RehearsalRail.tsx:446-447,382-386,493-513,467`; `PitchFullscreen.tsx:31,77-79,86`; `session-viewport.ts:74-75` |
| F-02 | **⛶ Fullscreen PitchLine** (`practiceFullscreen`) | кнопка ⛶ в плавающем зуме | `openSurface('practiceFullscreen')` → `viewport.requestMode('practice', level)`; `PitchFullscreen mode='practice'`, `level`=текущий (`word/line/block`); окно **следует за курсором** (span 1.5/8/40 с), НЕ вся партия; заголовок «Пич · вся партия» и футер «полный контур: вся партия в одной ширине» — **подпись не совпадает с поведением** | `RehearsalRail.tsx:489-490,514-537`; `PitchFullscreen.tsx:49,56-62,78,91-95`; `session-viewport.ts:71-76` |
| F-03 | Dev-песочница `LineV2Layer` | `?linev2=1` + `?s702=1` | только developer-диагностика, не продукт | `Sandbox702Layer.tsx:65,213-216`; `dev-diagnostics.ts:37-39` |

**Дополнительно (важно для «Full»):**
- F-04 · `PitchFullscreen` — портал в `document.body` (`createPortal`, `PitchFullscreen.tsx:98`) из-за `backdrop-filter` у рейла (комментарий :44-45).
- F-05 · Обе поверхности — **один и тот же `PitchCanvas`**; различие только в `mode`/`level` вьюпорта и `perfTag` (`'whole'`/`'practice'`), `PitchFullscreen.tsx:77-89`.
- F-06 · `RehearsalRail` — **продукт**, не песочница: `Sandbox702Layer` теперь `enabled = testMode || active` без гейта `?s702=1` (комментарий «MP-04», `Sandbox702Layer.tsx:74-77`); `PitchVizBridge` монтируется в репетиции без гейта `?s702` (`App.tsx:342`, комментарий строкой выше устарел).
- F-07 · Побочный эффект: `Sandbox702Layer` при `enabled` пишет `root.dataset.s702='on'` **безусловно** (`Sandbox702Layer.tsx:151`), а `PitchCanvas.draw()` считает `clean = dataset.s702==='on'` (`PitchCanvas.tsx:748`). Значит **в обычной репетиции (без `?s702=1`) `clean=true`**. Следствия в §4 (H-04).

---

## 2. Поток данных в Full: источник → store → payload → canvas → draw

### 2.1 Источники Reference (конкурирующие)

| Источник | Кто строит | Каденция | Формат f0 | Включается когда | file:line |
|---|---|---|---|---|---|
| **F1 contour** (authoritative для отрисовки) | `installF1Precompute()` на boot слушает `belive:track-urls-ready` → `processReady` | один раз на трек/generation (или из IDB-кэша) | `f0Cents = midiF*100` (сырой float, без квантования; snap ±6 полутонов в stabilize) | всегда, если совпали trackId/generation/url; `f1Reference!=null` | `main.tsx:30`; `f1-precompute.service.ts:112-251,257-263`; `f1-source.ts:58-78,134-185`; `upcoming-notes.ts:405-446` |
| **Offline-контур полного стема** (`useLivePitchFeed`) | фоновый эффект, `analyzeVocalsFrames(url,{chunkSec:0.25})` | один раз на `(trackId|url)`; опрос интервалом 500 мс | `f0Cents = midi*100` (**квантован по полутону!**), затем med7nc | после завершения анализа | `useLivePitchFeed.ts:55-74,366-393`; `upcoming-notes.ts:882-913` |
| **Bridge live** (`PitchVizBridge` → `pitchViz.store`) | движок на vocalReferenceTap, `publish()` | таймер **60 мс** (`PUBLISH_MS`) | `midi*100` (toFixed(1)) по ctx-времени; буфер `BUFFER_MS=600000` | всегда в репетиции, пока буфер не пуст | `PitchVizBridge.tsx:35-36,133-156,265-304,449` |
| **TON·LAB** (`useTonStore`) | `toneFrames` | по изменению fingerprint | `midi*100` | если выбран TON·LAB ref | `useLivePitchFeed.ts:226-274,480-486,520-528` |

**Кто побеждает в `useLivePitchFeed.pull()`** (подписка на стор, `useLivePitchFeed.ts:309-358`):
- `base = _offlineFrames.length > 0 ? _offlineFrames : st.ref` (`:334`), `baseSr = 1000` для offline, иначе `meta.sr` (`:335`);
- `line = applyReferenceLine(base, baseSr)` — **med7nc по всему base** (`:336`, `reference-line-feed.ts:71-148`, `reference-line.ts:110-191`);
- `setData(withPresentation({...}))` (`:337-353`), `meta.sr=baseSr`, `meta.live=true`, `draw.jumpCents=600` для offline (`:346`); `markReferenceLineFeed('bridge', t0)` (`:354`).
- `pull()` возвращается без работы, только если `st.meta?.writer !== 'bridge' && !st.bridge` (`:313`) — т.е. при живом бридже выполняется на **каждом** `setState` стора.
- Сигнатура: `sig = ${st.publishedAt}:${_offlineFrames.length}:${_offlineKey}` (`:315`); **любой** `publishBridgeState`/`publishVoice`/`publish` меняет `publishedAt=Date.now()` (`pitchViz.store.ts:129,134,145,164,172,183,187,192`) → сигнатура меняется → пересчёт.

**Кто реально рисуется в Canvas:**
- F1 приоритетен: `if (showRef && f1Reference) paintF1Reference(f1Reference)` (`PitchCanvas.tsx:1472-1474`);
- иначе — ветка `paint(rf)` + `paintNotes(buildNotes(toSeg(wideRef)))` (`:1478-1503`);
- `showRef` вычисляется из `presentationMode` (`:1470`), а тот — из `presentationFromData` (`RehearsalRail.tsx:76-94`) при `f1Reference != null` → `referenceReady=true` (`:87`).
- Рот-арбитраж explicit/F1: `referenceArbitration` (`RehearsalRail.tsx:98-110`), `sessionPitchModel` (`:265-288`).

**Voice** (для полноты): `st.voice` из бриджа в `pull` (`useLivePitchFeed.ts:349`); плюс `tick()` (интервал 100 мс, `:578`) пишет локальные mic-кадры и в ветке 3 может подменить payload mic-only (`:558-574`) — см. H-06.

### 2.2 Каденции в Full (сводка)

| Событие | Период/триггер | Работа за раз | file:line |
|---|---|---|---|
| Bridge `publish()` | 60 мс (таймер) | `filterByGeneration` по `refBuf`+`voiceBuf` (копии всех живых кадров, до 600 с), `setState` | `PitchVizBridge.tsx:35,158-170,265-304,449` |
| `pull()` | на каждом publish (~16.7 Гц) | при `_offlineFrames>0`: **`applyReferenceLine` по 18 583 кадрам** + `setData` | `useLivePitchFeed.ts:309-355`; `reference-line-feed.ts:71-148` |
| `tick()` | 100 мс | тёплый буфер mic, при voiceVoiced≥3 `setData` mic-only (в т.ч. в режиме бриджа) | `useLivePitchFeed.ts:473-580` |
| `PitchCanvas` RAF | ~60 Гц | расчёт окна/диапазона + `draw()` **каждый RAF** (пока `getNow` задан) | `PitchCanvas.tsx:318-526,340-369` |
| F1 precompute | 1 раз на трек (или IDB кэш) | sha256 → decode → `analyzeVocalsFrames` (chunk 0.25 с) → stabilize → buildContour | `f1-precompute.service.ts:112-251`; `f1-source.ts:163-183`; `upcoming-notes.ts:882-913` |
| Offline precompute | 1 раз на `(trackId|url)`, опрос 500 мс | `analyzeVocalsFrames(url,{chunkSec:0.25})` → `toOfflineFrames` | `useLivePitchFeed.ts:366-393` |

### 2.3 Ключевые пути кода (факты)

- `analyzeVocalsFrames` (`upcoming-notes.ts:882-913`): кэш `vocalsFrameCache` по `url` + `optsKey` (`:888-891`); `decodeVocals` кэш `pcmCache` (`:839,847-859`); поток `frameStream` (`:650-670`) → `detectFrameMidi` (`:204-385`); yield `setTimeout(0)` каждые `chunkFrames = max(8, round(chunkSec*sr/hop))` ≈ 12 кадров (`:895,900-905`); `evidencePass` (`:676-695`) при дефолтных флагах (`octaveEvidence`/`subharmonicLift` выключены) возвращает `frames` без обхода (`:682-694`); кэш пишется **только после** полного прохода (`:910-911`).
- Комментарий-замер: «окно 8 с = ~400 мс CPU; при куске 1 с блокировки 33–47 мс; кусок 0.25 с ≈ 20 мс» (`upcoming-notes.ts:788-789`). Для 396 с это порядка десятков секунд CPU и ~1550 yield-точек (оценка; runtime-замер — в плане).
- `decodeVocals` (`:847-859`) и `analyzeVocalsFrames` (`:888-891`) **не дедуплицируют in-flight вызовы**: проверка кэша и запись кэша разнесены, две одновременные заявки (F1 precompute и offline precompute) могут обе пройти miss → двойной fetch/decode/скан. `optsKey` при дефолте совпадает (`useLivePitchFeed.ts:379` `{chunkSec:0.25}` vs `f1-precompute.service.ts:50,125` `{octaveDipLift:false, octMode:'off'}`; `chunkSec` в `optsKey` не входит — `upcoming-notes.ts:803-832`). `f1-precompute` перед этим: `resolveVocalsSha256` = fetch всего файла + SHA-256 + IDB (`f1-precompute.service.ts:99-110,166`), затем load persistent cache (`:180`), иначе `ensureF1Source`.
- `ensureF1Source` (`f1-source.ts:134-185`): `decodeVocals` (`:163`) → `analyzeVocalsFrames` (`:165`) → `stabilizeFrames` (`:169`, `upcoming-notes.ts:405-485`) → `buildF1Source` (`:182`); модульный кэш на один ключ (`:128,161,183`).
- `applyReferenceLine` (`reference-line-feed.ts:71-148`): `voicedIndex` обход (`:93-96`), `refFramesToPoints` (`reference-line.ts:93-108`), `filterReferenceContour` (`reference-line.ts:110-191`: 3 копии массива точек `:118,122,143`, median по окну 7 с сортировкой **на каждую точку** `:137-143`, avg `:145-152`, line push `:167-176`, два `countJumps` `:186-187`), затем `out = frames.map(f=>({...f}))` — **копия всех 18 583 кадров** (`:111`) и `out.filter` (`:136`).
- `PitchCanvas` RAF (`PitchCanvas.tsx:318-526`): `dirtyRef.current=true` **безусловно каждый RAF**, как только есть `getNow` (`:340-369`, строка `:368`), в том числе на паузе. Ветка без вьюпорта (compact) дополнительно имеет свой `dirty=true` на retarget/follow (`:491,506`); с `viewport` (Full) — `vp.tick` (`:423-430`).
- Ветка расчёта диапазонов с `viewport` (`:398-438`): `f1Range` — **полный обход всех 18 583 точек контура** (`:409-414`) + `honestRangeCents` (сортировка ~9.9k чисел, `core.ts:88-93`); `refRange`/`voiceRange` — `filter` по всем кадрам + `honestRange` (сортировка, `core.ts:96-101`) (`:417-420`); `unionRanges` (`:422`).
- `draw()` (`:706-1656`): `clearRect`+градиент каждый вызов (`:721-726`); `inWin(layerRef)` — `filter` по 18 583 (`:811-812,819`); `inWin(layerVoice)` (`:828`); `wideRef = layerRef.filter(...)` (`:1444`) и `wideVoice` (`:1445-1447`); `frameIndex(d.ref)`/`frameIndex(d.voice)` (`:1597-1598`, кэш WeakMap по идентичности массива, `core.ts:4-13`); блок `__pvizDraw` при `dataset.s702==='on'` — `wideRef.filter(...).map(conf).sort()` (`:1575-1595`, сортировка `:1577`). **В продукт-режиме rehearsal `dataset.s702==='on'` → этот блок выполняется каждый draw** (см. F-07).
- `paintF1Reference` (`:1169-1344`): из-за `clean=true` в продукте:
  - сегментный диагностический проход `for (const segment of (clean ? input.contour.segments : []))` (`:1202-1239`) — `points.slice` + `filter` + `map` в `Frame[]` на **все ~9.9k voiced-точек** + `drawnRef.current.edges.push` на ~9.9k рёбер **каждый draw**;
  - цикл нот (`:1244-1301`): на каждую из ~415 нот собирает `cs`/`ts`, затем на каждую точку `smoothCents` в режиме `despike` (аллокация окна из 7 + сортировка, `smoothing.ts:26-46`) → path + stroke;
  - `corridorReported` — однократный DEV-обход всего контура (`:1304-1338`);
  - `refInvisible = clean && !r3Ref` (`:755`) → эталонная линия скрыта; `drawText` — no-op при clean (`:756`) → **в продукт-режиме репетиции на полотне нет ни подписей осей, ни текстов**; DOM-плашки скрыты при clean (`:644`).
- Если `f1Reference` ещё `null` (F1 грузится/ошибка) → ветка `else` (`:1478-1503`): `paint(rf, ..., refInvisible)` считает всё, но не рисует (`:1391`, `:1493`), `paintNotes(..., clean ? 'rgba(0,0,0,0)' : C.ref, ...)` — прозрачный цвет (`:1500-1501`), но `buildNotes(toSeg(wideRef))` по 18 583 кадрам всё равно выполняется (`:1436-1442,1500`). **Следствие (факт по коду): пока F1 не готов, Reference в продукт-режиме не виден вообще** (виден только голос/сетка/швы); после готовности F1 появляется линия.
- `PitchCanvas.resize` (`:212-237`): `getContext('2d', {willReadFrequently: true})` — **безусловно** (`:224`), плюс `getContext` в цикле каждый RAF (`:333`). Комментарий объясняет флаг зондом `p0-coverage-probe` под `?s702=1` (`:221-223`), но в продукте флаг ставится всегда → кандидат H-05.
- `PitchFullscreen` (`PitchFullscreen.tsx`): при каждом React-рендере считает `voiced = data.ref.filter(f => f.f0Cents !== null).length` по всем кадрам (`:41`); `liveOnly = data?.meta.live === true` (`:42`) — а `useLivePitchFeed` выставляет `live: true` и для offline-контура (`useLivePitchFeed.ts:343`), поэтому футер/метка всегда «живой поток» и подсказка «вперёд данных нет…» (`PitchFullscreen.tsx:51-55,91-95`) даже когда есть полный offline/F1-контур.
- `RehearsalRail` (`RehearsalRail.tsx`): `new URLSearchParams(window.location.search)` на каждый рендер (`:396`); `useColumnMetrics` — ResizeObserver + MutationObserver на `<html style>` с троттлом 120 мс (`:295-361`, `perfLayout()` на `apply` `:309`); `perfLayout` считает вызовы layout, не время.

---

## 3. Бюджет одного redraw в wholeSong (`mode='whole'`, окно = весь трек)

**Условия сценария:** F1 готов (`f1Reference!=null`), продукт-режим (`dataset.s702='on'` → `clean=true`), вьюпорт `whole`, 18 583 кадра / ~9 898 voiced с conf≥0.5, ~1062 сегмента / ~415 нот (оценка).

| Шаг | Работа | Сложность на кадр RAF | file:line |
|---|---|---|---|
| A1 | clock smoothing; `dirtyRef=true` | O(1), но **каждый RAF даже на паузе** | `PitchCanvas.tsx:340-369` |
| A2 | `f1Range`: обход всех точек контура + сортировка voiced | O(N_pts log N_pts), N_pts=18 583 | `:409-414`; `core.ts:88-93` |
| A3 | `refRange`/`voiceRange`: `filter` всех кадров + `honestRange` (сортировка) | O(N log N) ×2 | `:417-420`; `core.ts:96-101` |
| B1 | `clearRect` + `fillRect` + градиент на весь канвас (DPR²) | O(W·H) пикселей, **software canvas** (`willReadFrequently`) | `:721-726,224` |
| B2 | сетка/ось (цикл по полутонам) | O(диапазон/100) | `:766-788` |
| B3 | `inWin(layerRef)` filter 18 583; `inWin(layerVoice)` | O(N) + аллокация массива | `:811-812,819,828` |
| B4 | `paintF1Reference`: сегментный диаг-проход (clean) — ~9.9k `Frame`-объектов + ~9.9k edges **на каждый draw** | O(N_voiced) аллокаций | `:1202-1239` |
| B5 | `paintF1Reference`: ноты — сбор `cs/ts` и `smoothCents(despike)` (median7+sort) на каждую voiced-точку; path/stroke | O(N_voiced), ~9.9k сортировок по 7 | `:1244-1301`; `smoothing.ts:26-46` |
| B6 | `wideRef` filter 18 583; `wideVoice` filter | O(N) + аллокация | `:1444-1447` |
| B7 | voice: `fromNow(vf)`, `fromNow(wideVoice)`, `paint`, `buildNotes(toSeg(wideVoice))`, `paintNotes` (если голос есть) | O(N_voice) | `:831-832,1449-1463` |
| B8 | `__pvizDraw` (dataset.s702 on): `wideRef.filter.map.sort` | O(N log N) | `:1575-1595` |
| B9 | `frameIndex(d.ref/d.voice)`: WeakMap-кэш по идентичности массива; **новый payload каждые 60 мс** → перестройка Map 18 583 | O(N) на новый payload | `:1597-1598`; `core.ts:4-13` |
| C1 | **Параллельно с RAF**, `pull()` на каждый publish (60 мс): `applyReferenceLine(_offlineFrames)` — 3 копии точек, median7-сорт на точку ×~11 355, avg, line push, `frames.map`-копия 18 583, `filter` | O(N log 7) + O(N) аллокаций ×16.7/с | `useLivePitchFeed.ts:334-354`; `reference-line-feed.ts:71-148`; `reference-line.ts:110-191` |
| C2 | Bridge `publish()`: `filterByGeneration` копия буферов (до ~9k кадров) ×16.7/с | O(N_live) ×16.7/с | `PitchVizBridge.tsx:158-170,265-304,449` |
| C3 | React-рендер по `setData` ~16.7/с: `RehearsalRail` + `PitchFullscreen` (`voiced = data.ref.filter` по 18.5k `:41`) + `PitchCanvas` payload effect/status effect; при новом payload — `billyState` + `frameIndex` | O(N) ×16.7/с | `useLivePitchFeed.ts:337,539,562`; `PitchFullscreen.tsx:40-42`; `PitchCanvas.tsx:198-210,249-314` |

**Fallback без F1** (F1 ещё не готов / ошибка — при `clean=true` визуально пусто, но работа идёт): `paint(rf)` → `splitSegments` O(N) + `drawnRef` edges/runs (~N) + `buildNotes(toSeg(wideRef))` O(N) с медианами (`notes.ts:33-108`), плюс те же A2–A3/B1–B3/B6/B8–B9; A2 (`f1Range`) пропускается (f1=null).

**Дополнительно к Full-специфике:** в `practiceFullscreen` окно узкое (span 1.5/8/40 с), но A2/A3/B3/B6/B8/B9 **всё равно идут по всему стему** — код не отсекает по времени до обхода (F1-сегменты/ноты обходятся целиком без предварительного отсечения; в `paintF1Reference` проверка `Xv` стоит внутри цикла нот после сборки массивов `:1279`, а сегментный проход вообще без отсечения). Значит стоимость draw почти не зависит от зума — H-01/H-08.

---

## 4. Что уже инструментировано и как этим мерить (без правок кода)

### 4.1 `?perf=<tag>` (`src/sandbox702/pitchline/perf-probe.ts`)

- Включение: только `import.meta.env.DEV` и параметр `?perf` непустой (`perf-probe.ts:6-10`). `wanted` = значение параметра.
- `perfStart(tag)`: запускается из `PitchCanvas` эффекта на mount/смену `perfTag` (`PitchCanvas.tsx:316`); принимает `wanted==='1'|'any'|tag` (`perf-probe.ts:105-108`); guard — только один активный запуск (`startedAt>0`), **автостоп через 30 с** (`:124`); буферы CAP 5000 (`:10`).
- `perfTag` по поверхностям: compact = `'compact'` (`RehearsalRail.tsx:464`); wholeSong = `'whole'` (PitchFullscreen mode default `'whole'`, `PitchFullscreen.tsx:86`); practiceFullscreen = `'practice'` (`PitchFullscreen.tsx:86`; `RehearsalRail.tsx:531`).
- `PerfSnapshot` (`perf-probe.ts:36-60`): `tag, durationSec, rafFrames, fps, rafIntervalMs{p50,p95,max}, drewFrames, dirtyRatio, drawMs{p50,p95,max}, retargets, retargetsPerSec, animRestarts, ticks, tickIntervalMs, clockUpdates, clockIntervalMs, longTasks, longTaskMaxMs, layoutCalls, layoutPerSec, loopPointsAvg, loopPointsMax, dpr`.
- **Тонкости чтения:** (1) `dirtyRatio = drewFrames/rafFrames` (`:197`); (2) `perfRaf/perfDraw` идут для любого полотна, у которого `perfMatches(perfTag)` (при `?perf=1|any` это может быть несколько полотен — для чистых замеров использовать именованный тег `whole`/`practice`/`compact`); (3) `perfLoopPoints` считает **voiced-точки на сегмент** (вызывается внутри сегментного цикла, `PitchCanvas.tsx:1205`), а не сумму; (4) `longTasks` — `PerformanceObserver({entryTypes:['longtask']})` (`perf-probe.ts:116-123`), работает только там, где браузер поддерживает longtask (Chromium — да).
- Глобальные ручки (`:246-260`): `window.__perfStart(tag?)`, `__perfReport()`, `__perfStop()`, `__perfReset()`, `__perfState()`. После автостопа `startedAt=0`, можно перезапустить `__perfReset(); __perfStart('whole')`.
- `console.log('[perf]', JSON)` и `window.__perf` при стопе (`:226-231`).

### 4.2 Прочие зонды (что доступно без правок)

| Зонд | Условие появления | Что даёт | file:line |
|---|---|---|---|
| `window.__pvizDraw` | `document.documentElement.dataset.s702==='on'` (в репетиции всегда) | `w0/w1/now/lo/hi` (view и target), `refFrames`, `refVoiced`, `refConfMed`, `notesDrawn`, `dotsDrawn` — **снимок последнего draw** | `PitchCanvas.tsx:1575-1595` |
| `window.__pviz` | dataset.s702 on | `selfTest()` (инварианты приёмки), `geometry()`, `jitter()`, `a8()`, `oct()`, `r43()` | `:531-620` |
| `window.__pvizFeed.probe()` | только если в URL **есть параметр `s702`** (`diagnosticHas` проверяет наличие, `useLivePitchFeed.ts:399`; `dev-diagnostics.ts:8-14`) — например `?s702=0&perf=whole` (флаг `s702=1` не нужен, окантовка не включится) | `owner`, `storeRef`, `shownRef` (`_offlineFrames` или `st.ref`), `offline{frames,voiced,progress,key}`, `line` (последний `ReferenceLineFeedStats`), `time/shownTime` | `useLivePitchFeed.ts:420-451` |
| `window.__s702RefLine` | только при наличии параметра `s702` в URL (ставится при импорте `useLivePitchFeed`, `:37`; `reference-line-feed.ts:159-173`) | `stats()` (последний stats: `elapsedMs` = длительность последнего `applyReferenceLine`, `appliedAt`, `framesIn/out`, `voicedIn/Out`, `jumps*`, `gaps`), `feedMs()`, `uiMs()`, `path()` | `reference-line-feed.ts:167-172,128-147` |
| `window.__pvizA8`, `__pvizOct`, `__pvizR43`, `__pvizSolo` | только `?a8=1`, `?pvizoct=1`/`?s702=1&oct`, соло-режим | песочная диагностика A8/oct/r43 | `PitchCanvas.tsx:565-606,1054-1162,1627-1640` |
| `window.__f1diag` | `?f1diag=1` (DEV) | агрегат F1-контура (segments/notes/points/voiced/oct outliers/gaps) | `PitchCanvas.tsx:1184-1201`; `f1-diag.ts` |
| `window.__belive`, `__pitchOwner`, `__s702S2Log` | всегда/бридж | транспорт, владелец питча, S2-лог часов | `PitchVizBridge.tsx:230-241` |
| `PlaybackPerfOverlay` | компонент в App (`App.tsx:345`) | отдельный оверлей перф-плеера (не питча) | `PlaybackPerfOverlay.tsx:21` |

**Практический вывод про `loopPointsAvg`:** в `?perf=whole` он покажет среднее число voiced-точек в сегменте (единицы-десятки при ~1062 сегментах), а не суммарный обход 9.9k. Сумму не измеряет ни один готовый счётчик — это дыра в инструментовке (для H-04 нужен либо трассировщик DevTools, либо новый DEV-счётчик через отдельный контракт).

---

## 5. Симптомы-классы (для согласования с OWNER: что именно «глючит»)

| Класс | Что видит пользователь | Признаки в данных/коде | Где может жить |
|---|---|---|---|
| **P** · Производительность/рендер | фризы/дёрганье при открытии/прокрутке Full, «тяжело» после загрузки трека, низкий FPS, нагрев | `drawMs p95` высок, `fps<55`, `longTasks>0`, `longTaskMaxMs>50`, `dirtyRatio≈1` на паузе, высокий CPU без воспроизведения | H-01..H-05, H-08, H-09 |
| **V** · Визуал линии | «пусто» пока грузится, контур появился позже/другой формы; ступеньки/прыжки по полутонам; дёрганье вертикали; отсутствие подписей/плашек | F1-loading → пусто в clean (факт §2.3); F1 vs offline `midiF*100` vs `midi*100`; вертикаль p5–p95 с гистерезисом | H-04, H-07, H-08 |
| **D** · Поток данных/источники | мигание/подмена контура при пении с микрофоном; Reference пропадает на мгновение; разные линии в разных поверхностях | `tick()` ветка 3 (`useLivePitchFeed.ts:558-574`) без проверки `bridgeOwns()`; `pull()` каждые 60 мс; `meta.live=true` при offline; подписи Fullscreen не соответствуют practice-режиму | H-06, H-07, F-02 |
| **C** · Координация/нагрузка при загрузке | подвисания в первые N секунд после выбора трека; два прогресса/двойная работа | F1 precompute + offline precompute одновременно (`analyzeVocalsFrames` ×2 при гонке), `resolveVocalsSha256`, chunk-анализ на главном потоке | H-03, H-10 |

---

## 6. Вопросы OWNER/007 (до выводов и оптимизаций)

- **Q-01 (OWNER):** что вы называете **«Full»** — кнопка «весь трек» (F-01, вся партия в одну ширину), ⛶ Fullscreen PitchLine (F-02, окно следует за плейхедом), или оба? (F-02 дополнительно носит заголовок «Пич · вся партия» и футер про «всю партию», хотя показывает окно вокруг курсора.)
- **Q-02 (OWNER):** какой именно симптом: (а) тормоза/фризы/низкий fps; (б) дёргание/прыжки линии; (в) линия пропадает/мигает; (г) «пусто» после открытия трека; (д) долгая загрузка; (е) «ступеньки» по полутонам? Когда: на паузе / в воспроизведении / при пении в микрофон / после seek / сразу после загрузки трека?
- **Q-03 (OWNER):** «глючит» происходит на каком треке и с каким микрофоном (нужен ли в замере активный mic-стрим, как в golden)? Длительность трека?
- **Q-04 (007):** разрешаете ли `?perf=whole|practice|compact` замеры (и, при необходимости, `?s702=0&perf=...` для `__pvizFeed`/`__s702RefLine`) в окне после завершения Chrome-runner 006 / 2-го producer-захвата 007? Допустим ли HeadlessChrome/160 (как в golden) + один живой Chrome с DPR 2 для сверки?
- **Q-05 (007):** при замере допустимо ли использовать Playwright DevTools trace (запись 10 с) для разложения главного потока (draw / React commit / applyReferenceLine / publish)? Сохранять ли `__perf` JSON и trace-артефакт в `team-m/reports/optimus/`?

---

## 7. Реестр ключевых фактов (сводно, file:line)

1. Три «Полных» поверхности определены: `RehearsalRail.tsx:446-447,489-490,493-537`; `PitchFullscreen.tsx:31,77-95`; `session-viewport.ts:71-76`.
2. `RehearsalRail` — продукт, не песочница; `enabled = testMode || active` без `?s702`: `Sandbox702Layer.tsx:74-77`; `App.tsx:343`.
3. `dataset.s702='on'` ставится всегда при `enabled`: `Sandbox702Layer.tsx:151` → `clean=true` в продукте: `PitchCanvas.tsx:748`, `:534`.
4. `clean=true` прячет эталон/текст/плашки (`PitchCanvas.tsx:755-756,644,1501`) и включает сегментный диагностический проход на каждом draw (`:1202-1239`).
5. `dirtyRef.current=true` каждый RAF при наличии `getNow`, в т.ч. на паузе: `PitchCanvas.tsx:340-369` (строка `:368`).
6. Каждый RAF в whole-режиме: полный обход F1-точек + сортировки (A2/A3), filter по 18 583 (B3/B6), F1-проход по всем точкам/нотам (B4/B5), `__pvizDraw` sort (B8): `PitchCanvas.tsx:409-420,819,828,1202-1301,1444,1575-1595`.
7. `willReadFrequently:true` безусловно (не только диагностика): `PitchCanvas.tsx:221-225`; `getContext` также в цикле `:333`.
8. F1 precompute — на главном потоке, чанк 0.25 с ≈ 20 мс заявлено комментарием: `upcoming-notes.ts:788-789,895,900-905`; `f1-source.ts:163-183`.
9. Два вызова `analyzeVocalsFrames` (F1 и offline) с совпадающим `optsKey` и без in-flight дедупликации: `useLivePitchFeed.ts:379`; `f1-precompute.service.ts:50,125,196`; `upcoming-notes.ts:803-832,847-859,882-891`; кэш пишется после полного прохода `:910-911`.
10. `pull()` при живом бридже считает `applyReferenceLine` по всему offline-контуру на каждом publish (~16.7 Гц, т.к. `PUBLISH_MS=60`): `useLivePitchFeed.ts:309-354`; `PitchVizBridge.tsx:35,265-304,449`; `pitchViz.store.ts:145,172,183`.
11. `bridgePublication` копирует буферы `filterByGeneration` на каждом publish: `PitchVizBridge.tsx:158-170,265-304`.
12. `tick()` (100 мс) может писать mic-only payload в обход бриджа без проверки `bridgeOwns()`: `useLivePitchFeed.ts:473-580` (ветка 3 — `:558-574`).
13. В продукте при `clean=true` и неготовом F1 Reference невидим (но вычисляется): `PitchCanvas.tsx:1472-1503,755-756`.
14. `PitchFullscreen` считает `voiced` filter по всем кадрам каждый рендер: `PitchFullscreen.tsx:40-42`; `liveOnly` всегда true для feed: `useLivePitchFeed.ts:343`; `PitchFullscreen.tsx:42,91-95`.
15. Инструментовка есть (`?perf=<tag>`, 30 с автостоп, `__perf*`, `__pvizDraw`, `__pviz.selfTest`, `__pvizFeed`, `__s702RefLine`): `perf-probe.ts:105-125,184-215,246-260`; `PitchCanvas.tsx:316,1575-1595`; `useLivePitchFeed.ts:399-452`; `reference-line-feed.ts:159-173`.
16. Дыры инструментовки: нет счётчика суммарных обходов/аллокаций в draw; нет таймингов секций draw; `loopPointsAvg` — на сегмент; `__pvizFeed`/`__s702RefLine` требуют параметр `s702` в URL; `applyReferenceLine.stats.elapsedMs` есть, но только последний вызов.

**Границы:** ничего в `src/**`, конфигах, git, golden, отчётах 006/007 не изменялось. Запусков браузера/Playwright/тяжёлых нагрузок не было. Гипотезы вынесены в OPTIMUS-02.
