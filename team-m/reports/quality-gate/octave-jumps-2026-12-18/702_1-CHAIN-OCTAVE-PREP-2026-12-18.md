# 702_1 · CHAIN OCTAVE PREP · 001→002→001→009 · hardest questions, input package, D0 protocol · 2026-12-18

**От:** 702_1 (read-only; chain prep) · **Кому:** 007 (ревью и запуск цепочки) · **Копия:** OWNER, 006
**Основание:** бриф 007 `007-702_1-CEO-D0-CHAIN-BRIEFING-2026-12-18.md` SHA `0a381a10495ce5bb28beb916f012353b03507155e8acc0829d21ccd96c82e206`; CEO REPLY-13 SHA `e5efd3498129e6c79d35dbf08b24fca6f754d9e8d3d8366e75ed4f42a4dd7304` (stateSha `1f59fc88…`, snapshot `7bf73ba`); OWNER GO 18.12 ~01:10.
**Режим:** read-only. `src/`, конфиги, Git, runtime не трогались; golden #1 / rev 3.4 / §4 / A-корпус / held-out не трогались. Цепочка НЕ запущена; D0 НЕ запущен; `src/` porcelain 82.
**Файлы:** этот MD + `702_1-CHAIN-OCTAVE-PREP-2026-12-18.json` (машиночитаемый пакет: артефакты/SHA, Q1–Q6, этапы, pre-reg, D0 manifest/schema, own answer); копии в `team-m/reports/quality-gate/octave-jumps-2026-12-18/` и outbox.

---

## 0. Кратко для 007
1. **Направление CEO принимаю с условиями:** F1-only event resolver + cycle-alternation evidence, D0 первым, `abstain` обязателен, без глобального DP/tolerance/fold/ML. Согласен: `VJ_core` — не доказательство ошибки; `onset_tail` — отдельный поток; 2:10 — mixed; RA-01/RA-03 не метки без OWNER.
2. **Главный риск, который должен быть в центре цепочки:** `rho2 > rho1` доказывает период `2T` (чётность/нечётность гармоник или период-даблинг), а не «истинную низкую ноту». Реальная высокая нота с субгармоникой (1:04 62.9: 797 Гц доминирует + 398 Гц субгармоника) может дать `alt > 0` и быть ошибочно прочитана как LOW. D0 обязан это проверить; при неоднозначности — `abstain`. (Q1)
3. **C1 конфликтует с abstain/REAL_SHIFT:** буквальный `VJ_core_minus_ref_run_overlap=0` требует «починить» и REAL_SHIFT/abstain. Предлагаю primary: `false corrections on REAL_SHIFT = 0`, `VJ_confirmed = 0/не растёт`, `VJ_core` — информативно/не ухудшать, `ref_run_overlap` не ухудшать, `VJ_contour` не ухудшать, `changed вне bounce ≤54`. Решение — за цепочкой/007 до freeze. (Q4)
4. **D0:** черновик готов (ниже + JSON); 13 сегментов S01–S13 (15 строк из-за S06/S10 в двух срезах), blind (006 не получает ref/OWNER-метки), `rho1/rho2/alt` через fractional-lag нормализованную корреляцию (плюс опционально cycle-vector), CMND(τ,2τ,τ/2), onset/flux, raw/stab поля; статистика описательная, без ML; критерий разделения пре-регистрируется до unblinding. Запуск — только после цепочки/CEO-брифа по слову OWNER/007.
5. **Что нужно от OWNER/007:** (а) OWNER подтверждает/правит 13 строк `OWNER-LABELS-PROPOSAL` (`77f8f844…`) один раз; (б) 007 запускает цепочку по этому пакету; (в) 007 фиксирует SHA пакета/этапов; (г) до freeze C1 решить (Q4). Ничего в `src/`/A/held-out не трогаем.

---

## 1. Четыре–шесть самых сложных вопросов для цепочки

Полные формулировки, «приемлемо/неприемлемо», «почему сложно» — в JSON (`hardest_questions`). Ниже сжато.

### Q1 · Физическая различимость cycle-alternation (2048/1024/48k)
**Вопрос:** могут ли `rho1/rho2/alt` + CMND(τ,2τ,τ/2) + onset реально разделять LOW / HIGH / REAL_SHIFT на 13 событиях при окне 2048 (42.7 мс), hop 1024, 48 кГц — с учётом вибрато, шума, слабой основной, атаки/перехода и возможного физического совпадения волновых форм? Где граница принципиальной неразличимости и когда resolver обязан уходить в `abstain`? Какие условия делают признак валидным, какие — нет (без подгонки под окна)?
**Почему сложно:** `rho2>rho1` — это фазово-чувствительная мера нечётных гармоник/период-даблинга, а не оракул высоты. Реальная высокая нота с период-даблингом даёт то же чередование, что низкая с нечётными гармониками. Если нечётных гармоник нет, LOW и HIGH физически тождественны (одинаковая форма волны) — восстановить нельзя. Вибрато/джиттер меняют `T` внутри 42.7 мс; при 392–784 Гц в окне 15–33 цикла; события 2–6 кадров; атака нестационарна.
**Приемлемый ответ:** явно сказать, что `rho/alt` — evidence нечётных гармоник/период-даблинга, не приговор; перечислить условия (стационарное окно, локальный `T`, достаточно циклов, порог периодичности, odd-harmonic/energy evidence, onset-гейт); явный `abstain` при both-low / both-high-close / период-даблинге / атаке; контрпримеры неразличимости; D0 обязан показать провалы (включая 1:04 62.9, где true 79 с субгармоникой 398 может дать `alt>0`); без универсального разделения.
**Неприемлемо:** «`alt>0` всегда LOW»; пороги под S01–S13; игнор период-даблинга; 42.7 мс как стационарное окно; обещание починить `onset_tail`.

### Q2 · Корректность D0-протокола, слепота, статистика, критерий разделения
**Вопрос:** корректен ли D0: выборка S01–S13, `fH/fL`, извлечение циклов/выравнивание/нормировка/фаза, fractional cycles, CMND, onset/спектральный flux, признаки; как исключить утечку ref; как считать статистику/слепоту/мощность на 13 событиях; формальный критерий «D0 показал разделение» (включая равные/шумные классы)? Можно ли запускать D0 blind до подтверждения OWNER-меток и как интерпретировать?
**Почему сложно:** 13 событий, 3 класса, метки не подтверждены; выравнивание циклов при дробном `T` неоднозначно; короткие события; нет мощности для ML; риск циркулярности (порог/метки после просмотра признаков); ref не должен утекать; перекрывающиеся срезы дублируют события; `onset_tail` — отдельная популяция.
**Приемлемый ответ:** D0 — blind descriptive: 006 получает manifest + PCM/rows и пары `fH/fL` (без ref/OWNER-меток); признаки заморожены SHA; 702_1 unblinding после подтверждения OWNER; заранее (до unblinding) зарегистрированы направленные предсказания и критерий (например: все подтверждённые LOW имеют `alt>0` и `rho2>rho1` с запасом; все HIGH/REAL_SHIFT имеют `alt≈0`; ни одного противоречия; both-low/конфликт → abstain; S12-контроль ведёт себя как no-bounce); отчёт: размеры классов, пропуски, abstain, таблица событий, явное «13 событий не обучают классификатор и не доказывают генерализацию»; предпочтительно lag-shift нормализованная корреляция `rho1=corr(x[t],x[t+T])`, `rho2=corr(x[t],x[t+2T])` с fractional-lag интерполяцией (плюс опционально cycle-vector), чувствительность к окну/оценке `T`.
**Неприемлемо:** обучение классификатора на 13 событиях; пороги после меток; ref в признаках/выборке; PASS по 2–3 событиям на класс без оговорок; midpoint-ref как истина.

### Q3 · Контракт resolver и скрытые зависимости
**Вопрос:** достаточен ли контракт: новый `octave-event-resolver.ts`; событие целиком, verdict `keep|repair-up|repair-down|abstain`; менять `midi` и `midiF` на одну октаву; не менять длительность/таймкоды/сегментацию; вызов после `stabilizeFrames` до `buildF1Source`; raw+stabilized+PCM; не менять `stabilizeFrames`/`detectFrameMidi`/`AnalyzeOptions`/`buildContour`; bump `F1_ALGORITHM_VERSION` + версия в `f1SourceKey`/`lastKey`; rollback? Какие инварианты/краевые случаи/тесты обязательны (onset, реальные короткие ноты, дрожание, seek/кэш/перф)? Скрытые зависимости от `midiF`-привязки/stabilize/контура?
**Почему сложно:** `stabilizeFrames` уже привязал `midiF` к стабилизированному `midi`, поэтому stabilized `midiF` — не независимое доказательство; индексы событий должны быть полного трека, не среза; перекрывающиеся срезы дублируют события; изменение части физического события создаёт новые фрагменты; идентичность кэша сейчас неполная (`f1SourceKey`/`lastKey` без версии); `ensureF1Source` используется и precompute; rollback должен вернуть идентичность кэша.
**Приемлемый ответ:** evidence только из `rawRows` (raw `midiF/depth/amb/rms`) + PCM; `stabilizedRows` — только для кандидатов событий (канонический `VJ_core`, без ref); один вердикт на физическое событие, сдвиг всех кадров события на один и тот же ±12; не менять время/длительность/сегментацию; не мутировать входы; `abstain` с evidence; `F1_ALGORITHM_VERSION` bump в `f1-source.ts:14`; версия в `f1SourceKey` и в `lastKey` precompute; persistent cache уже включает версию; тесты: onset, реальные короткие ноты, период-даблинг, overlap/duplicate, cache/rollback; перф O(N)+FFT только на событиях; resolver детерминированный, чистый, read-only; rollback = убрать вызов + вернуть версию (2 строки).
**Неприемлемо:** stabilized `midiF` как акустическое evidence; покадровые независимые решения; сдвиг только части события; новая общая опция `AnalyzeOptions`; правка `stabilizeFrames`/`detectFrameMidi`/`buildContour`; забыть `lastKey`/`f1SourceKey`.

### Q4 · Критерии приёмки и непротиворечивость метрик
**Вопрос:** согласовать `VJ_core_minus_ref_run_overlap=0` vs `VJ_confirmed=0`/не растёт vs `false corrections on REAL_SHIFT=0` vs `ref_run_overlap` не ухудшать vs `changed вне bounce ≤54` vs BTH-9/A-15/contour не ухудшать vs abstain-события остаются в `VJ_core`. Что primary/secondary, что при abstain, что считать успехом, не создаёт ли буквальный C1 ложную цель?
**Почему сложно:** `abstain` по дизайну оставляет событие в `VJ_core`; REAL_SHIFT-события тоже в `VJ_core` (`ref_run_overlap`) и их нельзя менять; буквальный `VJ_core_minus_ref_run_overlap=0` требует «починить» REAL_SHIFT/abstain, противоречит нулю ложных коррекций и abstain; `VJ_confirmed` опирается на ref и маскируется; `ref_run_overlap` нужно сохранять; `VJ_contour` — то, что видит OWNER.
**Приемлемый ответ:** primary — `false corrections on confirmed REAL_SHIFT = 0`; исправлять подтверждённые LOW/HIGH; `VJ_confirmed = 0` (или не растёт vs baseline) на не-артефактных; `VJ_core_minus_ref_run_overlap` — информативно/не ухудшать, не zero-target при abstain; `ref_run_overlap` не ухудшать; `VJ_contour` segments/notes не ухудшать; `changed вне bounce ≤54`; BTH-9/A-15 без worsened; `new VJ_core = 0`; число abstain отчитывается и допустимо; успех = исправлены подтверждённые ошибки без ложных коррекций и регрессий, а не `VJ_core=0`.
**Неприемлемо:** требовать `VJ_core=0` при обязательном abstain; считать abstain провалом; прятать `ref_run_overlap`; оптимизировать `VJ_confirmed` через ref; менять критерии после результатов.

### Q5 · `onset_tail` и 2:10 mixed
**Вопрос:** считать ли `onset_tail` (60/122 raw up = 49.2%) отдельным потоком/задачей (что именно: отдельный признак/пост-обработка/«не наша цель»?) и что делать с 2:10 mixed (RA-01/RA-03, boundary overlaps, спорные переходы)? Должен ли resolver `abstain` на атаках/переходах всегда? Какие события исключаются из D0/обучения/критериев?
**Почему сложно:** `onset_tail` — почти половина raw up-кадров и не устойчивый октавный отскок; resolver на стабильной середине его не починит; 2:10 смешивает ref-артефакты (RA-01 127.7, RA-03 133.17), boundary overlap (125.79 ref 79/66), чистый bounce (126.2) и спорные переходы; RA-01/RA-03 нельзя делать метками без OWNER.
**Приемлемый ответ:** `onset_tail` — отдельный поток: отдельно отчитывать в D0, resolver `abstain` на активной атаке/переходе, не обещать фикс; 2:10 стратифицировать: RA-01/RA-03 исключены из bounce-меток и из ref-метрик (HIGH mask), S12 — контроль не bounce; S10 125.79 boundary → `abstain`/NEEDS_REVIEW до OWNER; S11 126.2 — чистый bounce; S13 133.4 — bounce (ref 81 артефакт замаскирован); S07 93.1 transient (stabilize убивает почти всё); S06 91.24 low-confidence; D0 включает все 13, но с тегами страт; RA-01/RA-03 не обучающие метки; список исключений заморожен.
**Неприемлемо:** считать весь 2:10 одним типом дефекта; RA-01/RA-03 как bounce-метки; обещать фикс `onset_tail`; авто-ремонт на атаке/переходе.

### Q6 · Следующий шаг к operator и границы
**Вопрос:** при каком результате цепочки/CEO-брифа допустим переход к operator (минимальный пакет доказательств, pre-reg, тесты, перф ≤1–2%, rollback, что не трогаем: golden/rev3.4/§4/A/held-out; нужен ли расширенный A-корпус/GO; как проверять F1 runtime R0/R1 без переписывания QG)?
**Почему сложно:** D0 — только диагностика на 13 событиях; прохождение D0 не доказывает генерализацию; operator нужны замороженный pre-reg, diff кандидата, тесты, перф, rollback и независимая проверка; расширенный A-корпус отложен; held-out закрыт; runtime QG не переписывать.
**Приемлемый ответ:** operator только после: OWNER подтвердил метки; D0 показал разделение (или явно ограниченную область); цепочка 001/002/001/009 — PASS/PASS WITH CONDITIONS с закрытыми условиями; pre-reg SHA заморожен (v2 метрика, anomalies, D0 protocol, пороги, resolver spec, критерии); offline-симуляция на 25 срезах по канону v2 проходит критерии; diff кандидата SHA; unit/invariant-тесты; tsc/vitest; golden/rev3.4/§4; перф ≤1–2%; rollback 2 строки; A/held-out не тронуты; расширенный A-корпус — только отдельным OWNER GO после прохождения 25 срезов; runtime R0/R1 — отдельный OWNER GO, без переписывания QG.
**Неприемлемо:** operator сразу после D0 без pre-reg; трогать golden/rev3.4/§4/A/held-out; переписывать QG; заявлять генерализацию по 13 событиям.

---

## 2. Пакет входа для 001/002/009

Полный список с SHA — в JSON (`artifacts_for_chain`). Ключевое:
- **CEO:** `team-m/reports/ceo-outputs/2026-12-18_CEO-REPLY-13.md` `e5efd349…` (stateSha `1f59fc88…`, snapshot `7bf73ba`).
- **Аудит 702_1:** `702_1-OCTAVE-JUMPS-AUDIT-2026-12-18.md` `2ae55e98…`.
- **Канон:** `vj_metric_v2.py` `00416fd7…`; `OCTAVE-JUMPS-PREREG-2026-12-18.json` `cfea7d90…` (draft до freeze); `OCTAVE-REF-ANOMALIES-2026-12-18.json` `826c4307…`; `VJ-CANON-BASELINE-2026-12-18.json` `a8aec47c…`; `OWNER-LABELS-PROPOSAL-2026-12-18.md` `77f8f844…` (proposed, не подтверждено OWNER).
- **006/ветки:** `UPPER-BRANCHES-2026-12-17.md` `4a035081…` / `.json` `e0095d72…`; `UPPER-FIX-2026-12-17.md` `c48c392e…` / `.json` `db418a2d…` (repo-канон, 18 вариантов; outbox superseded; errata 007); `UPPER-FIX-2…8` (`287e7da9…`, `bb5dc19f…`, `87e6aaf8…`, `bd5b83d7…`, `e2afcb76…`, `cac22d3b…`, `12fe42b8…`); `BTH-2M10-2026-12-17.md` `f233c8ed…` / `.json` `1138de88…`; `BUG-PROFILES-2026-12-17.md` `672fa2f4…` / `.json` `a369ca99…`; `TRIAGE-2026-12-17.md` `73b8f5a5…` / `.json` `91c6fa63…`; `LEVERS-SWEEP-2026-12-17.md` `c8442624…` / `.json` `d9f3635a…`; `manifest.json` `932c9acc…`.
- **Кандидаты 702_1:** `702_1-OCTAVE-JUMPS-CANDIDATE-B-2026-12-18.md` `ae49e608…`; `...-C-...md` `8f958668…`; JSON `VJ-CANDIDATE-AB-2026-12-18.json` `b2a76e0e…`, `VJ-CANDIDATE-C-2026-12-18.json` `ded0a3f1…`; `702_1-OCTAVE-JUMPS-PREREG-2026-12-18.md` `a0fb87ed…`.
- **Код-референсы (только чтение):** `src/sandbox702/pitchline/f1-source.ts` (SHA `76a67a6b…`; :14,142-183, `stabilizeFrames` :169, `buildF1Source` :172, `f1SourceKey`); `f1-precompute.service.ts` `b01a2a2c…` (:50,125,147-175); `f1-persistent-cache.ts` `5eb42281…` (:92-113); `upcoming-notes.ts` `ec4e4f90…` (:200-469,600-642,803-836); `buildContour.ts` `6aad1aac…`.
**Не входит:** held-out (CRA/OSC/PAP/POA/WYU) и `HELD-POOL`; переписывание A-корпуса/кейсов/реестров/скриншотов; тяжёлое аудио/полные стемы (только 25 срезов); MIDI reference как вход признаков (только 702_1 для post-D0 сверки/ref-метрики); правки `src/`/конфигов/Git/runtime; буфер/CEO-пакет.

---

## 3. Ожидаемые результаты этапов (STAGE1–STAGE4)

- **STAGE1-001 (дизайн/ответы/протокол):** MD+JSON с ответами Q1–Q6, D0-протоколом (определения признаков, окно/T, lag-correlation vs cycles, blinding, schema, критерий разделения), контрактом resolver (инварианты/кэш/тесты/rollback), критериями ACCEPT, физикой/abstain, явными допущениями и фальсифицируемыми предсказаниями; без `src/`; SHA.
- **STAGE2-002 (жёсткая атака):** MD+JSON: ложные предпосылки, физика/статистика, контрпримеры неразличимости (период-даблинг vs низкая нота), утечки/переобучение, мощность/13 событий, скрытые зависимости, что нельзя доказать; severity-ranked findings и требуемые изменения; попытка фальсифицировать D0-критерий и контракт.
- **STAGE3-001 (reconcile):** MD+JSON: матрица ответов на findings 002, пересмотренные протокол/контракт/критерии, неразрешённые вопросы с владельцем; финальные ответы Q1–Q6; SHA.
- **STAGE4-009 (вердикт):** MD+JSON: PASS / PASS WITH CONDITIONS C1..Cn / FAIL по каждому Q1–Q6; условия закрытия до D0 / CEO-брифа / operator; независимая проверка консистентности/no-post-hoc; явный список того, что НЕ одобрено (operator GO нет); SHA.

**Проект pre-reg/условий цепочки:** read-only; `src/` не трогать; no post-hoc пороги; негатив = FINDING; no ref в D0-признаках; не подтверждать OWNER-метки за OWNER; не трогать A-корпус/held-out; каждый этап — MD+JSON+SHA до следующего; 007 запускает цепочку и фиксирует SHA; 702_1 цепочку не запускает.

---

## 4. Мой ответ по существу (CEO-план)

**Согласен с направлением CEO:** F1-only event resolver + cycle-alternation evidence, D0 первым, `abstain` обязателен, без глобального DP/tolerance/fold/ML. Согласен с тремя возражениями CEO: `VJ_core` — не доказательство ошибки; `onset_tail` — отдельный поток; 2:10 — mixed; RA-01/RA-03 не метки без OWNER. Кандидаты A/B/C — FINDING, подтверждают, что выбор октавы по соседям/длительности/depth/MIDI-структуре не работает.

**Где риски и что изменить до D0:**
1. **Симметрия cycle-alternation (главный риск).** `rho2>rho1` доказывает период `2T`, но не «низкую ноту»: реальная высокая нота с период-даблингом/субгармоникой даёт то же чередование. 1:04 62.9 — именно такой случай (797 Гц доминирует, 398 Гц субгармоника; true 79 по OWNER/ref). D0 обязан включать этот контекст как negative control; если `alt>0` на true-high, признак нельзя использовать без дополнительного anchor; при неоднозначности — `abstain`.
2. **Определение `rho1/rho2`.** «Извлекать последовательные циклы» при дробном `T` и вибрато неоднозначно. До D0 зафиксировать primary: fractional-lag нормализованная корреляция `rho1=corr(x[t],x[t+T])`, `rho2=corr(x[t],x[t+2T])` на стабильном окне, локальный `T` из raw `midiF`/ACF, плюс опционально cycle-vector; отчёт чувствительности к окну/`T`. Иначе D0 измерит артефакты выравнивания.
3. **Blinding/статистика.** 13 событий, 3 класса, метки не подтверждены. D0 — blind descriptive (006 без ref/меток), критерий разделения и направленные предсказания пре-регистрируются до unblinding; никакого ML/подгонки порогов; если класс <3 событий — явно «не валидируется» → FINDING.
4. **C1/abstain.** Буквальный `VJ_core_minus_ref_run_overlap=0` несовместим с обязательным `abstain`/REAL_SHIFT. До freeze переписать критерии (Q4): primary `false corrections on REAL_SHIFT=0`, `VJ_confirmed=0/не растёт`, `VJ_core` информативно/не ухудшать, `ref_run_overlap`/`VJ_contour` не ухудшать, `changed≤54`.
5. **onset_tail и 2:10.** `onset_tail` (49.2%) — отдельный поток; resolver `abstain` на атаке/переходе; не обещать фикс. 2:10 стратифицировать: RA-01/RA-03 — ref-артефакты (не bounce-метки), S12 контроль, S10 boundary → abstain/NEEDS_REVIEW, S11/S13 — bounce-кандидаты.
6. **Контракт resolver:** evidence только raw `midiF`/PCM (stabilized `midiF` уже привязан к `midi`); событие целиком; полные индексы трека; версия в `F1_ALGORITHM_VERSION` + `f1SourceKey` + `lastKey`; не менять `stabilizeFrames`/`detectFrameMidi`/`AnalyzeOptions`/`buildContour`; rollback 2 строки; тесты/перф.
7. **D0 сейчас не запускать** до цепочки/CEO-брифа (как и предписано); протокол готов, 006 может исполнять после слова OWNER/007.

---

## 5. Черновик D0-протокола для 006 (Task B)

**Статус:** DRAFT; запуск только после цепочки/CEO-брифа по слову OWNER/007. `src/` не трогать; read-only.

### 5.1. Входы
- PCM 48 кГц mono float32: BTH-9 `team-m/reports/bug-profiles/bth-full-2026-12-17/slices/*.f32`; BTH-2M10 `team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slices/BTH-2M10-slice.f32`; A-15 `team-m/reports/research-detector-2026-12-17/e3e5/out/slices/ADJ-*/slice.f32`.
- Rows: `team-m/reports/upper-fix-2026-12-17/out/base/<ds>/<case>/{raw-rows.json,stab-rows.json}`.
- Параметры: `sampleRate=48000`, `frameSize=2048`, `hopSamples=1024`; центр кадра `(off + frameSize/2)/sampleRate`, `row i` соответствует `off=i*hop`.
- **События S01–S13:** 15 строк (S06 и S10 встречаются в двух перекрывающихся срезах; для статистики дедуплицировать по физическому событию, обе строки оставить для parity/выравнивания). Манифест с точными `t_start/t_end`, `frame_start/frame_end`, `raw_frame_start/raw_frame_end`, `fH/fL` — в JSON (`d0_protocol.events_manifest`). Сводка:

| segment | case(s) | t_start–t_end | frames (stab) | pair midiH/midiL | stratum |
|---|---|---|---|---|---|
| S01 | BTH-FULL-01 | 62.84–63.46 | 179–208 (n30) | 79/67 (784/392 Гц) | bounce series lower (3 runs) |
| S02 | BTH-FULL-01 | 63.779–63.885 | 223–228 (n6) | 79/67 | proposed REAL_SHIFT high |
| S03 | BTH-FULL-01 | 66.125–66.168 | 333–335 (n3) | 66/54 (370/185 Гц) | proposed REAL_SHIFT low |
| S04 | BTH-FULL-01 | 68.600–68.707 | 449–454 (n6) | 79/67 | proposed REAL_SHIFT high |
| S05 | BTH-FULL-02 | 79.032–79.053 | 188–189 (n2) | 67/55 (392/196 Гц) | bounce upper |
| S06 | BTH-FULL-03 / 04 | 91.237–91.349 | 432–437 / 151–156 (n6) | 67/55 | bounce upper low-confidence; same physical event |
| S07 | BTH-FULL-04 | 93.099–93.461 | 238–255 (n18) | 67/55 | bounce upper transient |
| S08 | BTH-FULL-05 | 118.453–118.517 | 114–117 (n4) | 66/54 | bounce lower NEEDS_REVIEW |
| S09 | BTH-FULL-05 | 121.397–121.461 | 252–255 (n4) | 79/67 | bounce upper |
| S10 | BTH-2M10 / BTH-FULL-05 | 125.789–125.896 | 36–41 / 458–463 (n6) | 79/67 | bounce upper boundary; same physical event |
| S11 | BTH-2M10 | 126.195–126.259 | 55–58 (n4) | 79/67 | bounce upper clean |
| S12 | BTH-2M10 | 127.705–127.904 | 126–135 (n10) | 67/55 | ref artifact control, NOT bounce |
| S13 | BTH-2M10 | 133.384–133.469 | 392–396 (n5) | 81/69 (880/440 Гц) | bounce upper |

- **Никакого MIDI reference, OWNER-меток, `ref_kind`, `label`, `verdict` в D0-входе и признаках.** 006 — blind.

### 5.2. Признаки (обязательные)
1. **`rho1`, `rho2`, `alt`**:
   - `fH/fL` из пары `midiH/midiL` манифеста (не из ref): `fH=440·2^((midiH−69)/12)`, `fL=fH/2`; `T=sampleRate/fH` (дробный).
   - Primary: zero-mean нормированная корреляция на стабильном окне `W` (кадры события, исключая первый/последний переходный кадр при onset; `W≥max(3T,512)` сэмплов, в пределах события/2048): `rho1=corr(x[t],x[t+T])`, `rho2=corr(x[t],x[t+2T])`, fractional-lag линейная интерполяция; `alt=rho2−rho1`, `rho_ratio=rho2/(rho1+eps)`.
   - Secondary (опционально, если расходятся): cycle-vector — нарезать последовательные циклы длины `T`, ресемплировать каждый в 128 точек, `rho1=mean corr(cycle_k,cycle_{k+1})`, `rho2=mean corr(cycle_k,cycle_{k+2})`.
   - Локальный `T`: из raw `midiF`/ACF около события; отчёт чувствительности `local_T vs nominal`.
2. **CMND** (YIN D-17-B, `FLOOR_0=1e-4`, `tauMax=min(sr/65,N−2)`, `tauMin=max(2,sr/1050)`): значения в локальных минимумах около `τ=round(sr/fH)`, `2τ`, `τ/2`; `ratio_2tau=cmnd_2tau/cmnd_tau`, `ratio_half=cmnd_half/cmnd_tau`.
3. **Onset/spectral flux:** per-frame rms и spectral flux (log-magnitude разность соседних 2048-кадров) вокруг события; `rms_ratio_entry/exit`, `flux_max`, `onset_active` (диагностический флаг: `rms_after>1.5·rms_before` или `before<0.012≤after` или `flux_max>3·median flux`; пороги не финальные, непрерывные значения обязательны).
4. **Rows:** для кадров события ±2 контекстных: raw `midi/midiF/depth/amb/rms` и stab `midi/midiF/depth/amb/rms`; медианы; `raw−stab`; **не использовать stabilized `midiF` как акустическое evidence**.
5. **Sensitivity:** сдвиг окна ±1 кадр, `T` локальный vs номинальный, диапазон `alt`; всё в JSON.

### 5.3. JSON schema (событие)
`segment_id, case, t_start, t_end, frame_start, frame_end, fH_hz, fL_hz, T_samples, window{start_sample,end_sample,length}, rho1, rho2, alt, rho_ratio, rho1_cycle|null, rho2_cycle|null, cmnd{tau,cmnd_tau,cmnd_2tau,cmnd_half,ratio_2tau,ratio_half}, onset{rms_ratio_entry,rms_ratio_exit,flux_max,onset_active}, raw{midi_med,midiF_med,depth_med,amb_med,rms_med,frames?}, stab{...}, sensitivity{window_shift_frames,local_T_vs_nominal,rho_alt_range}, notes`.
Top: `schema: d0-octave-events-v1, created_at, author, run_id, params, events[], notes`. Запрещённые поля: `ref_midi, ref_note, OWNER_label, ref_kind, label, verdict`.

### 5.4. Слепота, статистика, критерий
- 006 выдаёт JSON + SHA до unblinding; 702_1 не показывает метки до этого.
- 702_1 unblinding после подтверждения OWNER (`OWNER-LABELS-2026-12-18.json`); 006 не меняет признаки после unblinding.
- 13 событий (15 строк, 2 дубля): только описательная таблица; **без обучения классификатора**; указать размеры классов, пропуски, abstain; если класс <3 — «не валидируется».
- **Критерий «D0 показал разделение» (проект, заморозить до unblinding):**
  * все подтверждённые LOW: `alt > 0` и `rho2 > rho1` с запасом ≥0.05 (порог — проект, цепочка уточняет до freeze);
  * все подтверждённые HIGH и REAL_SHIFT: `|alt| ≤ 0.05` (или `alt ≤ 0`) и высокая `rho1`;
  * ни одного подтверждённого события, противоречащего направлению;
  * `both rho < 0.6` или конфликт сигналов → `abstain` (не PASS/FAIL по событию);
  * S12-контроль (ref-артефакт, не bounce) и контекст 1:04 62.9 (true HIGH с субгармоникой) должны вести себя предсказуемо; если `alt>0` на true HIGH — зафиксировать как ограничение/провал разделения.
  * PASS = критерий выполнен на подтверждённых метках + контроль/негативы согласуются + независимый пересчёт 702_1 parity; PASS WITH CONDITIONS = разделение на подмножестве с явной областью abstain/ограничениями; FAIL/FINDING = разделения нет/противоречия.
- **Исключения/страты:** RA-01 (S12) и RA-03 (ref 81) — не bounce-метки; RA-02 boundary (S10) — abstain/NEEDS_REVIEW; `onset_tail`/transitions — отдельная страта, resolver abstains; S07 transient, S06 low-confidence — abstain-кандидаты; held-out/A-корпус не трогать.

### 5.5. Независимая проверка 702_1 после 006
1. Свой пересчёт `rho1/rho2/alt`, CMND, onset/flux из PCM (собственные FFT/корреляция/CMND); parity с JSON 006 (tolerance 1e-4 или отчёт diff).
2. Проверка выравнивания: формула центра кадра, `s0`, frame ranges vs PCM offsets; перекрывающиеся S06 (BTH-FULL-03/04) и S10 (BTH-2M10/BTH-FULL-05): сдвиг/дубли; SHA срезов.
3. Проверка отсутствия утечки ref/меток в D0-входе/признаках/скриптах.
4. Проверка blinding: SHA JSON 006 до unblinding; сравнение с пересчётом 702_1 до маппинга меток.
5. После OWNER-меток: маппинг LOW/HIGH/REAL_SHIFT, проверка критерия разделения, false-correction на REAL_SHIFT (S02/S03/S04/S12), страты 2:10, противоречия.
6. False-correction тест: смоделировать вердикты resolver на REAL_SHIFT и на 1:04 62.9 (true HIGH с субгармоникой) — 0 ложных repair или abstain.
7. Регресс-наборы OWNER-6 unique / BTH-9 / A-15 по `vj_metric_v2.py`; held-out не открывать.

---

## 6. Что нужно от OWNER/007
- **OWNER:** подтвердить/поправить 13 строк `OWNER-LABELS-PROPOSAL-2026-12-18.md` (`77f8f844…`) — один раз, не тест кандидата; особенно S02/S03/S04 (REAL_SHIFT?) и S08/S09/S10.
- **007:** (1) ревью этого пакета и SHA; (2) решение по Q4/C1 до freeze (буквальный `VJ_core_minus_ref_run_overlap=0` vs primary false-corrections/`VJ_confirmed`); (3) запуск цепочки 001→002→001→009 по пакету; (4) после цепочки — CEO-бриф; (5) D0 запускать только после слова OWNER/007; (6) фиксировать SHA этапов/артефактов.
- **006:** после GO — исполнить D0 по §5, blind, без ref/меток, JSON+SHA; `src/` не трогать.
- **Замечание по коду:** SHA код-референсов в JSON пересчитаны на HEAD `b44d2b1`; для цепочки достаточно путей/строк, при необходимости 007 перепроверит `sha256sum` перед запуском.

— 702_1 · 2026-12-18 · read-only chain prep; `src/` не тронут; цепочка/D0 не запускались.
