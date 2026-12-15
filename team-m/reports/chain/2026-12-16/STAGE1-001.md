# TASK-01 · WHOLE-VOICE-RENDER-TRACE

**Вывод:** отдельного «whole-поломанного» рендера нет. Whole-режим честно показывает весь live-буфер Voice (583 voiced / 1313 кадров за 56 с); дефект — в правилах склейки/стилей `paint` + второй слой нот-кирпичей, которые в компакте почти не видны (окно 8 с), а в «всей партии» сжимаются в 57 с и рассыпаются.

| Симптом | Файл:строка | Условие | Доказательство | Уверенность |
|---|---|---|---|---|
| Окно whole = весь трек | `session-viewport.ts:72-76`; `RehearsalRail.tsx:385`; `PitchFullscreen.tsx:31,77-89` | surface='wholeSong' → requestMode('whole') | `mode==='whole' ? [-0.3, tMax+0.3]` | Высокая |
| Voice и Ref в одном абсолютном X | `PitchCanvas.tsx:742-747,745-747` | shared (не split) | `vModel = view`, `Xv=X` | Высокая |
| `fromNow` режет только будущее, историю не режет | `PitchCanvas.tsx:831-834,1456-1457` | now≈ct=56.46 | `f.tContent/sr <= now+0.05` → все кадры 0.37–56.25 проходят | Высокая |
| Любой unvoiced кадр рвёт сегмент | `core.ts:56-58`; вызов `PitchCanvas.tsx:1358` | `f0Cents===null` в окне | 730 null из 1313 → сотни коротких сегментов | Высокая (код) / Средняя (визуал) |
| Смена стиля solid↔uncertain дробит линию; одиночные run (len=1) не рисуются; uncertain — пунктир | `PitchCanvas.tsx:1377-1412` (1381,1387,1406-1410); `core.ts:185-187` | conf пересекает confFloor=0.12 (`config.ts:19`, `PitchVizBridge.tsx:310`) или vetoReason='scream' | flush до проверки run; `run.length>1` | Средняя (нужно распределение conf — NOT-VERIFIABLE) |
| Второй слой «ступеней»: нотные кирпичи Voice | `PitchCanvas.tsx:1458-1464`; `notes.ts:20-23,62-65`; `notes-render.ts:19,35-49` | `buildNotes(toSeg(wide))`, gap=0.15 с, alpha 0.16/0.8, body 5 px при span>12 | квантованные плашки по midi → горизонтальные ступени | Высокая (слой есть) / Средняя (что видел OWNER) |
| `stepSec` бриджа = 1 с при реальном шаге ~43 мс | `PitchVizBridge.tsx:309` (sr=hop=1000); `core.ts:21,70`; каденция `windowedVoice` 1313/56 с ≈42.7 мс | `gap > step*1.5 = 1.5 с` в `splitSegments` | порог разрыва в 23× грубее каденции; в `frameAt` lim=0.6 с | Высокая |
| `fpp` envelope не включается | `PitchCanvas.tsx:1165,1359` | fpp≈span/1/≈W → 0.02–0.05 < 1 (whole и compact) | рисуется покадровая линия, не колонки | Высокая |
| Почему compact «норм» | `session-viewport.ts:71-76` (span 8 с); `PitchCanvas.tsx:1453-1457` (split не режет fromNow и своя шкала) | только 8 с вокруг курсора | длинные voiced-сегменты выглядят целой линией | Высокая |

**Минимальное измерение (разделить гипотезы):** на `__pvizStore.getState().voice` в whole-момент посчитать: число сегментов по правилу `core.ts:56-58`, гистограмму длин, число смен solid↔uncertain (conf<0.12), `fpp` и `W`; повторить для compact. Без этого нельзя отделить «обрывы от null-кадров» от «пунктира стилей» и «кирпичей».
**NOT-VERIFIABLE:** фактическая картинка/пиксели; распределение `conf`/`vetoReason` в кадре; был ли presentationMode=shared; какие слои доминировали визуально; не открыт `paintNotes`-рендер в реальном браузере.

---

# TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

**Решение:** единый контракт «данные → сегменты → экран»: обе дорожки (F1 Reference и Voice) проходят одну чистую функцию сегментации и один painter; решение «линия/конверт» — только по `fpp`, а не по поверхности. Рекомендован вариант (3) segment-first + экранная агрегация.

**Варианты:**
1. **frame-based line** (как сейчас `paint`, `PitchCanvas.tsx:1349-1426`): точно при fpp≤1, просто; но при сжатии теряет min/max, рвётся на unvoiced, дропает одиночные run, нет политики разрывов. Не годится.
2. **pixel-bucket min/max envelope**: дёшево и честно по min/max/границам при fpp>1; но без идентичности сегмента склеивает через разрыв; нужен как агрегатор **внутри** сегмента, не как первичная модель.
3. **segment-first + экранная агрегация** — **выбрано**: сначала сегменты (континуити-предикат), потом LOD-отрисовка. Даёт одинаковую временную геометрию Reference/Voice во всех режимах и не подменяет отсутствие данными.

**Контракт (структура, не код):**
- Время: абсолютное `tSec = tContent/meta.sr`; вьюпорт задаёт `[w0,w1]` один раз; оба слоя используют одну `X(t)=(t-w0)/(w1-w0)*W`. Voice не растягивается на ширину и не начинается с 0 искусственно. `split` может иметь свой вьюпорт, но тоже абсолютный.
- Сегмент = максимальный run: `f0Cents≠null && conf≥confFloor && source≠'none'`, шаг ≤ `gapLimit` (из реальной медианы Δt кадров, а не из `hopSamples/sr` бриджа=1 с), нет смены generation/sourceInstance, нет подтверждённого скачка > jumpCents. Разрыв/тишина/no_pitch/generation/source discontinuity → новый сегмент; downsampling никогда не соединяет сегменты.
- Отсутствие: до первого кадра — «ещё не записано», после последнего — «дальше нет данных» (маркер/пусто), не интерполяция и не линия к нулю. Live-буфер после seek честно начинается со своего первого кадра.
- LOD: `fpp≤1` — ломаная по кадрам; `fpp>1` — по колонкам внутри сегмента: min/max cents + count + границы; колонка с несколькими сегментами — без соединения; сегмент короче 1 px — тик/точка с alpha по conf.
- Уверенность: `solid | uncertain` — только прозрачность/пунктир; одиночный кадр рисуется точкой, а не выбрасывается.
- Reference(F1) уже имеет `Contour.points/segments/notes` (`pitchline/contract.ts:70-74`) — брать его модель за образец.

**Migration scope:** новый чистый модуль `pitchviz/render/model` (сегментация+агрегация+геометрия) + один painter `paintTrack`; `PitchCanvas.paint/paintVoiceLayer` переводится на него; `core.splitSegments` и `buildNotes` остаются/адаптируются; нотные кирпичи — отдельный переключаемый слой (для Voice в whole — выключен). FROZEN/Phase 3a-модули не затрагиваются.

**Acceptance tests:** (1) одинаковая X-геометрия Ref/Voice в compact/whole/practice; (2) 0 соединений через gap/no_pitch/generation; (3) fpp<1/=1/>1 дают min/max+count+границы; (4) короткая нота <1 px видима; (5) частичный Voice не начинается с 0; (6) нет дропа одиночных кадров при смене стиля; (7) синтетика: silence→атака, ступенька, октавный прыжок.

**NOT-VERIFIABLE:** реальная производительность агрегации на 100k кадров в браузере (не запускалось).

---

# TASK-03 · QG-F1-V0.2-REVIEW

**Вывод:** v0.1 — хороший каркас, но как «тестовый контракт» не готов: pYIN де-факто единственная истина, слои/знаменатели местами противоречивы, C описан неверно, риск переобучения на 6 OWNER-ошибок не закрыт, статистического критерия «улучшения» нет.

**Возражения по существу:**
- **pYIN не истина.** Нужны 3 раздельных уровня и раздельные отчёты, не одна цифра: (A) synthetic known-truth (SYN-01..12) — истина из генератора; (B) real adjudicated truth (спектр/аудио-разметка, напр. 3 подтверждённых кейса и CTRL) — малый, только как adjudication; (C) independent comparator pYIN — только как comparator (recall/precision октавных событий), не как истина. Смешивать A+B+C в один «octave-error rate» нельзя (`QG DRAFT:34,40,112`).
- **Временное сопоставление.** Lag-поиск по минимуму MAE в ±100 мс (`DRAFT:34`) цикличен: MAE зависит от lag и от того же сигнала; результат зависит от реализации. В v0.2: pre-register сетку/метод (кросс-корреляция по voiced-маске, не по cents), фиксировать lag в JSON, запрещать пересчёт lag под метрику, отдельно M10, кап ±100 мс; для событий — окно толерантности ±1 hop.
- **Определение octave event.** M4: «≥2 кадров» = 42.7 мс при hop 1024/48000 — корректно, но знаменатель не задан (кадры/кГц voiced? все voiced 04?). Задать: events на 1000 voiced-кадров R и на 60 с voiced; sustained ≥64 мс = 3 кадра; отдельно R (raw) и L (med7nc).
- **Роль med7nc.** R — основная метрика фикса детектора; L — «что видит пользователь»; C — **не контроль «не должен меняться»**: C = квантованный вход `applyReferenceLine`, он производен от R и обязан меняться при фиксе детектора (`DRAFT:23`). C — контроль parity golden/Phase 3a, а не quality.
- **Ложные срабатывания.** CTRL-04/05 опираются на «04 прав / pYIN глитчит» — это adjudication, нужен SHA-зафиксированный разбор (спектр/аудио) и запрет на их FAIL от comparator без adjudication (`DRAFT:98-99`).
- **Переобучение на 6 ошибок.** 6 OWNER-ошибок (212.20, 223.66, 230.30, 117.08…) — только regression controls (CTRL), не критерий PASS и не тюнинг-цель. Held-out: HELD-01 открыт окном из golden (`DRAFT:88`) — правильнее закрыть его до фиксации параметров и прогнать один раз (`DRAFT:88-89`); HELD-02 commitment — ок.
- **Frame-level vs event-level.** Не смешивать в одном критерии: M1–M3/M5/M9 — frame; M4/M8 — event; M6/M7 — boundary. У каждой метрики явный знаменатель (04 voiced? paired voiced? reference voiced? total frames?) и missing-политика (ref-only / 04-only).
- **Критерий улучшения.** Нет статистики: v0.2 — paired McNemar/бутстрап CI на parных кадрах, предзарегистрированный «PASS = снижение M3 и sustained M4 без роста M5 и падения M6, CI не пересекает 0»; multiple-testing по 12 SYN — Bonferroni или rank.
- **M7 boundary** ссылается на правило `reference-line-feed.ts` (gap >0.2 c → первая точка null) — сверить с фактическим кодом перед pre-registration (в этом сеансе не открыт: NOT-VERIFIABLE).

**Ожидаемый результат (schema JSON, минимум полей):** `{id, task, corpus, inputSha, layer(R/C/L), detector/commitSha, paramsSha, lagMs, denominators, metrics{M1..M10}, events[], adjudication, verdict∈{PASS,PARTIAL,FAIL,INCONCLUSIVE,NOT-REACHABLE}, limitations[], artifactsSha[]}`.
**Pre-registration proposal:** отдельный файл с SHA до прогона: §2-метрики+знаменатели, §3-корпус, §4-критерии PASS/FAIL, CTRL-набор, запрет правок после старта; затем фиксация SHA документа; прогон; отчёт — только по нему.
**NOT-VERIFIABLE:** фактические числа baseline (взяты из DRAFT, сам пересчёт не запускался), `reference-line-feed.ts` правило gap не прочитано.

---

# TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

**Вывод:** N-01/N-02 статически подтверждаются **в legacy `yin-processor.js`** (mic-worklet путь `PitchEngine`), но этот код **не участвует в offline F1 (04)** — путь F1 идёт через `yin-core.computeCmnd` + parabolicTau + `stabilizeFrames` (upcoming-notes.ts:22,364,405-485; f1-source.ts:169) и `med7nc` (reference-line.ts:68,134-143). N-03 статически подтверждается в `pcm-capture.processor.js` (V2 live bridge, mic-путь) и касается общего клока/таймстемпов.

**Causal graph / file:line:**
- **N-01** (timestamp ≠ момент высоты): `yin-processor.js:40-43` (median ring `_medW=5`), `:156` (`freq=_median(freq)`), `:170` (`timestamp: currentTime` — конец текущего блока). Медиана 5 значений может отдать значение давностью до 4 hop'ов: 4×1024/48000=85.0 мс, 4×1024/44100=92.9 мс (типично 2 hop'а ≈43–46 мс). `PitchEngine` mic-worklet грузит именно этот процессор (`pitch-engine.ts:139-144`); passive-путь `YinDetector` — та же медиана (`yin-detect.ts:180-191`). Уверенность: высокая (static). В **F1 offline** медианы по времени кадров нет (grep `median` в upcoming-notes.ts — только `segmentByHysteresis`), поэтому N-01 **не объясняет** 8.69% raw octave в F1-профиле.
- **N-02** (медиана переживает тишину/no_pitch): `yin-processor.js:102-106` (silence: postMessage + `_prevFreq=0`, `_medBuf/_medIdx/_medN` НЕ трогает), `:132-135` (no_pitch: return без сброса `_prevFreq` и медианы), сброс только по сообщению `reset` `:64-71`, а `PitchEngine` шлёт reset только в `destroy()` (`pitch-engine.ts:257`), не на pause/retarget/тишину. Значит первые 1–3 кадра новой фразы после тишины получают медиану из прошлой фразы (median остаётся старым, пока не наберётся ≥3 новых значений).
- **N-03** (PCM-блок через разрыв): `pcm-capture.processor.js:18-22` — `if (!input || !input[0]) return true` без обнуления `_filled/_blockStartFrame`; при возврате входа новые сэмплы доклеиваются к старому `_buf`, а `blockStartFrame` (`:26-29`) мисштампует начало блока (timestamp блока уедет в прошлое на длину разрыва). Потребляется в `PitchEngineV2Adapter._tick` (`PitchEngineV2Adapter.ts:248-274`, `contentCenterOfBlock`) и штампует `tContentSec`/`tAudible`. Условие: реальное исчезновение `inputs[0]` (обрыв/остановка/конец трека/дисконнект), не тишина (нули — это канал с нулями).

**Unit-test proposal (сначала оспаривающие):**
- N-01: подсунуть 5 разных высот в `_median`/процессор, проверить, что заявленный `timestamp` относится к значению медианы (или тест фиксирует, что нет); expected before: value=медиана прошлых, ts=now; after (если фиксим): ts сдвинут к центру окна или value=текущая. Если тест не отличает «сглаживание» от «дефекта» — не принимать.
- N-02: фикстура silence(≥5 кадров)→тон 220 Гц (SYN-08): before — первые кадры после тишины наследуют старую частоту (медиана); after — сброс медианы на silence/no_pitch (или на первом не-null) → с первого voiced-кадра 220 Гц ±25 ¢.
- N-03: фикстура «1000 сэмплов → вход пропал N квантов → 2048 сэмплов»: before — `blockStartFrame` второго блока указывает на старую позицию; after — блок начинается с реального первого сэмпла (сброс `_filled`/`_blockStartFrame` в early-return). Проверка через `currentFrame`-шим.

**Приоритет (согласен с CEO, с уточнением):** N-03 → N-02 → N-01, потому что N-03 искажает timestamp общего клока (влияет на монотонность/привязку Voice/Ref в live V2), N-02 даёт ложный скачок на атаке, N-01 — задержка/сглаживание. Но: **все три не закрывают P4/offline F1**; их фиксы требуют отдельного GO (правки детектора запрещены брифингом) и не должны выдаваться за причину 8.69%.
**NOT-VERIFIABLE:** фактический runtime-эффект N-01/N-02/N-03 (величины, частота), поведение `inputs[0]` в Chrome на пропаже трека; не открыт `pitch-core-v2.ts` целиком (grep `median` — совпадений нет, но полный файл не прочитан).

---

# TASK-05 · PHASE3A-REMAINDER-CLOSURE

**Вывод:** Phase 3a P0–P3 ACCEPT относится только к исходному сертифицированному снимку 11 модулей и offline-пути; ниже — что не закрыто, без превращения NOT-VERIFIABLE в PASS.

| Пункт | Статус | Мин. evidence package | Зависимость | Владелец | GO-gate | Критерий закрытия |
|---|---|---|---|---|---|---|
| P4 (качество высоты) | OPEN / NOT-TESTED (`SWODNY:13,73`; `OPTIMUS-REVIEW:20`) | quality-гейт v0.2 + прогон SYN/HELD/CTRL + JSON по schema | утверждение §3–4 QG v0.2 (OWNER/CEO) | 702_1/006 | OWNER GO на окно/раннер | PASS/FAIL по предзарегистрированным критериям, не «0 ошибок» |
| `stats.det` полного стема | NOT-VERIFIABLE из excerpt (`SWODNY:14,73`) | либо полный stem-прогон детектора с SHA, либо остаётся NOT-VERIFIABLE | нет входа полного стема/GO на прогон | 006/007 | OWNER GO | либо артефакт+SHA, либо зафиксированный отказ |
| `reactCommit` | NOT-VERIFIED (B3 = preCallSourceObserved, `SWODNY:14`) | B3-артефакт с наблюдаемым reactCommit в том же рантайме | раннер + окно | 006 | OWNER GO | артефакт с реальным commit-значением |
| `displayDelivery` | NOT-VERIFIED (`SWODNY:14`) | артефакт доставки до экрана (кадр/тайминг) | браузер/окно | 006 | OWNER GO | наблюдаемая доставка + SHA |
| M4 caveat (16 kHz) | Принят с границей: децимация 1/3 ≠ реальный OfflineAudioContext 16k (`SWODNY:15,74`) | реальный 16k decode-прогон в браузере | окно/раннер | 006 | OWNER GO | отдельный прогон по rev-процедуре |
| 2-е окно 5568512..5663744 | geometry only, не упаковано (`SWODNY:75`) | PCM excerpt + reference (HELD-01) | сборка контейнера | 006 | GO на прогон | упаковано + SHA, один прогон после фиксации |
| Границы Phase 3b | не начата (`SWODNY:13,73`; брифинг:18) | contract rev Phase 3b + pre-registration | QG F1 v0.2 принят | CEO/OWNER | отдельное решение | запрет старта до QG |
| Неизменность certified snapshot | 10/11 = golden; `PitchEngineV2Adapter.ts` `7957719a…`→`c997d79d…` OWNER CONFIRMED | diff 4 строки/3 хунка + SHA + запись в реестр (есть: `006-ORANGE-LINE:59`) | 0 | 007/006 | уже CONFIRMED | новый SHA не получает сертификат 3a; 11-й модуль считать post-3a |
| Историческая строка «GO не выдан; запусков нет» в rev 3.4 | Исправить отдельной errata, не редактируя контракт (`007-TO-CEO:12`) | errata-документ со ссылкой на rev3.4 SHA `d4876082…` | решение формы errata | 007/CEO | doc-only | errata+SHA, rev3.4 не изменён |
| Golden #1 / rev 3.4 | не менять (`SWODNY:22-31`) | SHA-сверка `74dbf938…/7558eb6f…/dd5e37e9…`, `d4876082…` | — | все | запрет | SHA совпадают на каждом отчёте |

**NOT-VERIFIABLE:** реальные прогоны/окна; сверить SHA всех 11 модулей по списку (в этом сеансе читал только отчёты и adapter); `SWODNY:36` упоминает served `useLivePitchFeed.ts b367e54f…` — фактический SHA текущего файла не пересчитывал (нет bash).

---

# TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

**Вывод:** «широкий фронт» CEO реален, но в предложенной нарезке есть 4 скрытые зависимости и 1 конфликт владельцев; я бы поменял порядок: сначала зафиксировать временной контракт TASK-02 (малый фикс в pitchviz UI) и pre-registration QG v0.2, затем исследования, и только потом любые правки детектора.

**Скрытые зависимости / возражения:**
1. **A (Voice whole) ≠ независим от B (QG F1).** Оба используют один путь `useLivePitchFeed.applyReferenceLine`/`med7nc` (`reference-line.ts:68`, `f1-source.ts:169`) и `pitchline/*`; правка сегментации/сглаживания в «A» заденет offline-путь и golden/rev3.4 и сломает кэш F1 (`f1-source.ts:120`). Вывод: A чинить **только в слое рендера/модели** (`components/pitchviz/*`), не в `sandbox702/pitchline/*` и не в `PitchEngineV2Adapter.ts` (иначе снова поедет SHA 11-го модуля и статус 3a).
2. **B: N-01/N-02 лежат в `yin-processor.js` (legacy PitchEngine/V1), а P4/8.69% — в offline `yin-core`/F1.** Поток «QG + N-01..03 + P4 prep» смешивает два разных детектора; если не разделить, можно «починить» N-01/N-02 и не сдвинуть P4. N-03 (`pcm-capture.processor.js`) — V2 live bridge, влияет на Voice/Ref timestamp (пересечение с A и Phase 3a golden-путь V2).
3. **Поток 3 (Phase 3a остатки) и поток 2 (правки детектора):** `PitchEngineV2Adapter.ts` уже вне сертификата (SHA `c997d79d…`); любая правка `pcm-capture.processor.js`/`pitch-core-v2.ts`/адаптера меняет 11-модульный снимок → нужен OWNER CONFIRMED и отражение в реестре; правки `sandbox702/pitchline/*` запрещены до QG (иначе golden/F1-кэш/`F1_ALGORITHM_VERSION`).
4. **Поток 1 (Optimus baseline) конфликтует по данным с A:** OPTIMUS H-05/H-06 (`useLivePitchFeed` med7nc по всему стему каждые 60 мс, два потребителя `analyzeVocalsFrames` без in-flight дедупликации, `OPTIMUS-REVIEW:37`) — это тот же код, который A будет менять; базовый замер надо снять до фикса A, иначе baseline несравним. `?s702=1` включает clean-рендер (`PitchCanvas.tsx:748-756`), визуальные выводы из него не делать (уже отмечено `OPTIMUS-REVIEW:27,36`).
5. **Конфликт владельцев данных:** `pitchViz.store` пишет только bridge (`pitchViz.store.ts:125-188`), `useLivePitchFeed` — только читатель/override `_offlineFrames`; рендер-фикс не должен писать в стор; 007Git — единственный на git-операции; звук — только наблюдение без `monitorGain`; FROZEN (`AudioEngineV2`, `patchV1`, `bridges/*`, `track.orchestrator`) не трогать.
6. **007Git N-9 / sound telemetry** — независимы, read-only, можно параллельно, но не через `team-m/reports/phase3a-*`/golden.

**Risk register (кратко):** R1 правка `pitchline/*` до QG → ломает golden/parity (вероятность средняя, урон высокий) → запрет, только UI-слой. R2 новый SHA 11-го модуля без записи → ложная сертификация 3a (низк./высок.) → реестр OWNER CONFIRMED на каждую правку. R3 фикс A на данных live без контракта TASK-02 → регресс compact/split (сред./сред.) → тесты TASK-02 до кода. R4 ранние runtime-прогоны без GO (сред./высок.) → стоп-лист. R5 смешение V-эпизодов детектора и P-эпизодов рендера в выводах OWNER (высок./сред.) → разделять в отчётах (`OPTIMUS-REVIEW:39`).

**Потоки, выполнимые независимо сейчас (read-only/docs):** TASK-02 контракт/тесты-дизайн; QG v0.2 schema+pre-registration (doc); OPTIMUS протокол видео/сценарии; 007Git N-9 разбор бэкапа; звук-телеметрия наблюдение. **Требуют OWNER GO:** любой runtime/браузер; unit-прогоны QG; правки `pcm-capture`/`yin-processor`/адаптера; прод-деплой.

**Рекомендуемый execution order:** (0) принять решение по TASK-02 и сделать малый фикс A только в `components/pitchviz` + тесты; (1) утвердить QG v0.2 pre-registration и разрешить unit-тесты MED-01..03 на фикстурах (без правок детектора); (2) снять OPTIMUS read-only baseline до/после A раздельно compact/whole/practice; (3) закрыть/явно заморозить Phase 3a остатки (errata S1, реестр SHA); (4) только после QG — Phase 3b contract prep и, отдельным GO, правки детектора (N-03→N-02→N-01, с проверкой, что они не про F1 offline).

**NOT-VERIFIABLE:** состав 11 модулей Phase 3a (не открывал манифест); фактические OPTIMUS-цифры; состояние 007Git/N-9 (читал только сводку брифинга/007-брифинга).
