**STAGE3-001-SYNTHESIS · EXP03R-V4-PROTOCOL · 2026-12-19**
Задача одной строкой: свести поднятые 002 10 ударов в патченный протокол v4 для EXP-03R (C) и EXP-01c (A); CEO ACCEPT ≠ OWNER GO, запусков/кода/разметки нет.

## 1. МАТРИЦА 10 УДАРОВ
1. **False-real считает обычную ноту — ПРИНЯТ.** Контроли не тишина (voiced 0.49–1.0, RMS 0.08–0.19). Патч: false-real только `pitch_status=REAL_PITCH` ∧ `focal_event_at_center=yes` (pseudo-center ±0.25 с) ∧ (`musical_event∈{NOTE,REGISTER_SHIFT}` ∨ `line_join=LINE_JOINED`); `LINE_JOINED` не при `ARTIFACT`; прочие — `background_event`, отдельная строка, не false-real.
2. **Eligibility контролей циркулярен — ПРИНЯТ ЧАСТИЧНО.** Приняты поля `no_event_at_center`/`detector_missed`, независимый аудит контролей вне F1-контура (до reveal), 24 оставляем как sanity, не prevalence. Отклоняю расширение исключения вокруг 113 до «фразы/серии»: панель 113 заморожена в v3 (±0.25 с); пересечение — FINDING, не post-hoc пересборка.
3. **Утечки blinding — ПРИНЯТ.** CSPRNG-сид + commitment-hash, единый ряд `R001..R137`, одна папка, metadata/mtime стёрты, sealed/annotation вне дерева OWNER, до reveal публично только counts/SHA (без `source_sha256`, t0, rms), сид 20261219 не переиспользовать; приор 4/трек = 8–31 % фиксируем и учитываем через `recognition_note`/track-stratum.
4. **EXP-01c parity/без Tier A PCM — ПРИНЯТ.** Per-track parity gate как G1 (Hurt+Levitating); Creep/BTB без Tier A PCM → 7 real down `NOT_VERIFIABLE`/Tier B отдельно, не пулить с Tier A; machine-check optionsKey diff только поле 5; raw/stabilized/contour раздельно.
5. **Единица анализа/курация — ПРИНЯТ.** Primary estimand = курированная панель 113 событий + 24 matched controls (не prevalence); кластеры track (6) + series (53), bootstrap; 20 mixed vs 53 series свести одним определением в v4 (предлагаю: series=53 первичный кластер, 20 mixed — descriptive subset); подгруппы только описательно; запрет «precision/universal».
6. **UNCERTAIN/время/retest — ПРИНЯТ.** Worst-case sensitivity (UNCERTAIN как возможный false-real, знаменатель 137) рядом с coverage; сессии с логом времени/перерывами; порядок stratified-by-position по committed seed; retest — случайная выборка по committed seed, ≥24 ч, не для подстройки; `phrase_repeat`/узнавание — ковариат; рубрика с операциональными определениями + калибровка на 5–10 внешних клипах вне 137 (только определения/краевые случаи, без «правильных ответов»).
7. **Stereo-primary vs detL LEFT@48k — ПРИНЯТ ЧАСТИЧНО.** Принято: primary = detL (тот же сигнал, что у детектора), truth-channel фиксирован, выравнивание 48k↔44.1k (G3 ≤10 ms), канал в каждой строке, расхождение каналов — FINDING. Отклоняю обязательный stereo-второй проход/контрбаланс на всех 137: это 274→548 суждений и разрушает бюджет усталости; stereo — отдельная pre-registered страта по committed seed, вне primary.
8. **Re-render/упаковка — ПРИНЯТ (с заменой 3.000→3.200 с).** Единое окно 3.200 с (max 3.149) с фиксированным anchor и проверкой включения события, один скрипт/порядок/папка, strip metadata, uniform mtime/SR/bit/channels, pre-run отчёт уникальности SHA/волн; 009 сверяет SHA/пути/mtime; B/C-имён в OWNER-пакете нет.
9. **Два источника истины/custody — ПРИНЯТ ЧАСТИЧНО.** Принято: один v4 prereg с явным `supersedes v3` и единым SHA у 702_1/CEO до prep; 702_1 держит sealed mapping/hash; reveal только после locked OWNER-form + timestamp; 009 сверяет committed SHA/counts; расхождение — STOP. Уточнение: 006 при рендере неизбежно видит источники — custody = committed hash до prep + 009 opacity-аудит OWNER-facing/outbox до запуска, а не недостижимое «006 не знает».
10. **EXP-01c «7 real down»/все исходы — ПРИНЯТ.** Primary = точный set-diff слоёв (created/removed/shifted, half-open окна, tolerance, gap-fill, ties), все исходы/направления/AUX/серии; 7 real down — только prior-expectation stratum, реальность — после EXP-03R; без good/bad/winner; без OWNER-меток — только механизм/вовлечённость; STOP на любое различие кроме поля 5.

## 2. ПРОТОКОЛ v4 (EXP-03R, C)
- **Слепота:** `R001..R137`, CSPRNG-назначение, commitment-hash у 702_1/CEO до любой подготовки; sealed/annotation вне дерева OWNER; публично до reveal — counts/SHA; после locked OWNER-form — reveal с timestamp; 009 сверяет биекцию/счётчики без открытия sealed.
- **Re-render:** 137 клипов, 3.200 с, фиксированный anchor, один пайплайн/папка/порядок, metadata/mtime стёрты, уникальность SHA, 009: rerender SHA≠оригиналов, дублей нет, утечки трека нет.
- **Состав/eligibility:** 113 событий + 24 контроля (4/трек, matched RMS/voiced/трек, ±0.25 с, contour stable); добавлено `no_event_at_center`/`detector_missed` и независимый аудит контролей вне F1-контура; контроли — sanity, не prevalence; 7 unstable вне N=5, 0 gap-fill сохраняются как факты.
- **Форма:** pass1 — свободное описание без подсказок; pass2 — таксономия + confidence + `focal_event_at_center` (да/нет + время) + `abstain_reason`; `UNCERTAIN` всегда допустим, не штрафуется; `MULTIPLE` — набор ролей; `recognition_note`, `evidence_note`; аннотатор судит аудио клипа, не экран (UI-привязки в форме нет).
- **Порядок/сессии/retest:** единый перемешанный порядок по committed seed, без блоков по трекам, позиция/время — ковариаты; сессии ≤45–60 мин с перерывами и логом; retest ≥24 ч, случайная выборка по committed seed (не по типу), не для подстройки; рубрика + калибровка на 5–10 внешних клипах.
- **Метрики/CI:** события — распространённость классов, согласие с OWNER-меткой (не истина), coverage/abstain, risk-on-covered; контроли — false-real по патчу удара 1, worst-case (UNCERTAIN как возможный false-real, знаменатель 137), Wilson CI; кластерный bootstrap по track+series; retest — raw agreement + kappa/AC1 + CI; без post-hoc порогов.
- **Стратификация по frames и граница измерение↔UI:** 1–2 кадра = 18/113, 3–5 = 73/113 (итого ≤5 = 91/113 = 80.5 %), ≥6 = 22/113 (19.5 %); порог `minNoteMs` = 6×hop = 128 мс ≈ 6 кадров (f1Params, 48 kHz/1024). Слои отчитываются раздельно; выводы для ≥6 — описательны (n=22); ≤5 не экстраполируются на notes.
- **Анализ/STOP:** план анализа заморожен до разметки (кластеры 6/53, bootstrap, страты, worst-case, 5¢ gate, exposure E1/E2/E3); любое расхождение 009/702_1 (137, SHA, optionsKey, parity, утечка) → STOP/FINDING, не чинить на ходу; 0/24 не доказывает низкий false-alarm.
- **Что v4 докажет:** реальность/класс 137 событий по аудио, согласие с рейтером, abstain/coverage, различие strata, качественный статус детектора на курированной панели.
- **Что НЕ докажет:** универсальное качество PitchLine/других треков/голосов; «истинность» меток; производственную причинность (RAW-2); качество пользовательской линии/нот, note-level rendering, эффект `minNoteMs` (128 мс) и сглаживания (`smoothCents` медиана-7/±150¢, коридор ±300¢); структурную пустоту `microNotes` (120 мс после фильтра notes); что `Frame.voiced`=4986 vs `ContourPoint.voiced`=4415 (571 на Hurt) — дефект (это FINDING, не править); `minNoteMs`/`lineConfFloor`/сглаживание/F1/R2 — FROZEN, не трогать.

## 3. EXP-01c-ПРОТОКОЛ (A, harm0 vs harm1)
- **Parity gate per track:** Hurt — обязателен G1 PASS; Levitating — обязателен parity PASS до включения; Creep/BTB без Tier A PCM — `NOT_VERIFIABLE`/Tier B с явной меткой, не пулить с Tier A; если 006 подготовит Tier A PCM + parity PASS — отдельная страта, иначе остаётся `NOT_VERIFIABLE`.
- **Single variable machine-check:** diff optionsKey — только поле 5 `preferHarmonicOctave`; `octaveDipLift:false`; residue/build/PCM идентичны; любое другое различие → STOP.
- **Слои:** raw → stabilized → contour.points/segments → contour.notes раздельно; для 91/113 (≤5 кадров) изменения могут не дойти до notes — notes-метрики отдельно и не выдаются за эффект harm1.
- **Set-diff всех исходов:** created/removed/shifted, half-open окна, tolerance, gap-fill, ties; все направления (down/up), AUX, трек/серия; 7 real down (Creep E27; BTB E8/E13/E17/E30/E35/E38) — только prior stratum, не истина.
- **Можно без OWNER-меток:** механизм/ направление/размер/вовлечённость типов событий, что переключатель создаёт/удаляет/сдвигает. **Нельзя:** good/bad/winner, «улучшение качества», «правильность» события, причинный verdict о продукте, универсальность, выводы о видимых нотах при коротких событиях.
- **Сохраняем отдельно:** EXP-01b D1–D4, RAW-2 (не запускать).

## 4. РАЗНОГЛАСИЯ С 002 (сохранены)
1. **Stereo-дизайн (удар 7):** 002 требует stereo-второй проход/контрбаланс обоих каналов на всех 137; 001 — detL primary + pre-registered stereo-страта (бюджет усталости важнее полноты). Решает OWNER (бюджет/рейтеры) + Центр_2 (смещение канала).
2. **Eligibility контролей (удар 2):** 002 — расширить исключение до фразы/серии; 001 — панель 113 заморожена (±0.25 с), расширение = post-hoc изменение выборки; аудит контролей отдельно. Решает Гвен_2/Центр_2 в v4 prereg.
3. **Custody (удар 9):** 002 — «006/007 не имеют доступа к mapping»; 001 — 006 неизбежно видит источники при рендере; custody = committed hash у 702_1 до prep + 009 opacity-аудит. Решает CEO/702_1.
4. **Retest/калибровка (удар 6):** 002 — sample по committed seed; 001 принимает random, но фиксирует размер и страту только по позиции/сессии (не по типу); калибровка — по определениям/краям, не «правильным ответам». Решает Центр_2.
5. **Creep/BTB (удар 4):** 002 — сразу `NOT_VERIFIABLE`/Tier B; 001 — сначала проверить готовность 006 сделать Tier A PCM + parity, иначе `NOT_VERIFIABLE`. Решает OWNER/006.
6. **Порог окна (удар 8):** 001 принял 3.200 с от 002 (3.000 с отклонён как crop-риск) — разногласие снято, фиксирую как принятую поправку.

## 5. ЧТО НУЖНО / РИСКИ / STOP
- **702_1:** единый v4 prereg (`supersedes v3`, SHA до prep); sealed mapping/hash у себя; quality gate; сверка counts/страт с 009; reveal после locked form.
- **Гвен_2:** v4-архитектура слепоты/eligibility (удары 2–3, 8), форма (focal_event_at_center/time, UI-независимость), стратификация frames, план анализа; ответ на FINDING (137-ряд, 3.200 с, seed).
- **Центр_2:** стат-red-team — парность, кластеры 6/53, мощность (n=22/24), 5¢ gate, exposure E1/E2/E3, смещение контролей, запреты EXP-01c; атаковать Гвен_2 взаимно.
- **006:** re-render 137 (3.200 с, anchor, одна папка, metadata/mtime strip, uniqueness-отчёт, opacity-аудит), Tier A PCM + parity Levitating, проверка Tier A для Creep/BTB, без запусков.
- **CEO:** Evidence→Verdict→Evaluation, арбитраж разногласий 1–6, GO нет.
- **OWNER:** явный GO на prep/запуск, рейтер, бюджет сессий/stereo-страты, commitment/reveal, выбор Tier.
- **009:** независимо пересчитать 137/биекцию/0 gap-fill/7 unstable; проверить **91/113 ≤5 кадров, 18/113 ≤2, 22/113 ≥6** против `minNoteMs=128 мс` (6×hop, 48k/1024); rerender SHA≠оригиналов, уникальность/square, утечку кода→трек, optionsKey diff только поле 5, parity Levitating; вердикт `CONFIRMED/DISCREPANCY/NOT_VERIFIABLE`, победителя не выбирает.
- **Риски/нельзя доказать:** остаточный накл. выборки 24 контролей; знание OWNER песен/алгоритма; узнавание повторов (BTB 44 события); узнавание по голосу/треку; 22 ≥6 кадров — мало для выводов о нотах; 137/6 треков не универсальны; без OWNER-меток EXP-01c только механизм; harmful нельзя переделать в «качество»; FROZEN-зоны не трогать.
- **STOP-гейты:** расхождение 009/702_1 по любому артефакту; утечка кода/трека/метаданных в OWNER-facing; optionsKey diff ≠ поле 5; parity fail; любое изменение кода/minNoteMs/сглаживания/F1/R2; reveal до locked form; запуск без OWNER GO.

## 6. ВЕРДИКТ ДЛЯ 009
**PASS WITH CONDITIONS** — к запуску только после:
- **C1** 702_1/CEO: единый v4 prereg с SHA и `supersedes v3`; sealed mapping вне дерева OWNER; CSPRNG + commitment.
- **C2** 006/702_1: re-render 137 → 3.200 с, anchor, одна папка/порядок, metadata/mtime strip, uniqueness-отчёт; 009: SHA≠оригиналов, дублей нет, утечки нет.
- **C3** Гвен_2/Центр_2: патч формы и метрик удар 1 — `focal_event_at_center`+время, false-real только REAL_PITCH@pseudo-center, LINE_JOINED только REAL_PITCH, background отдельно, worst-case UNCERTAIN, coverage, сессии/retest по committed seed, рубрика/калибровка.
- **C4** 006/702_1: per-track parity — Hurt PASS, Levitating parity PASS, machine-check optionsKey только поле 5; Creep/BTB — `NOT_VERIFIABLE`/Tier B (или отдельная страта с parity PASS); слои raw/stab/points/segments/notes; полный set-diff исходов.
- **C5** Центр_2: заморозка плана анализа до разметки (кластеры 6/53, bootstrap, страты frames 18/73/22, 5¢ gate, exposure, запрет universal/precision-claims).
- **C6** 009: предзапусковая независимая сверка (137/биекция, 91/18/22 vs 128 мс, SHA, опции, утечки) без открытия sealed; CONFIRMED/DISCREPANCY/NOT_VERIFIABLE.
- **C7** OWNER: явный GO на prep/разметку/запуск + рейтер, бюджет сессий/stereo-страты, процедура reveal; без этого — NO-GO.
**CEO ACCEPT ≠ OWNER GO.**
