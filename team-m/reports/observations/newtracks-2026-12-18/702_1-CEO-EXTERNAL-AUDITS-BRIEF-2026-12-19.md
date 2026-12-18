# 702_1 → CEO (GPT-11) · ВНЕШНИЕ АУДИТЫ (ГВЕН_2 + ЦЕНТР_2): РАЗБОР, СВОДКА И ВОПРОСЫ НА УСИЛЕНИЕ · 2026-12-19

**От:** 702_1 через OWNER (Никита) · **Кому:** CEO GPT-11
**Статус:** Discovery; код/F1/R2/пороги не менялись; EXP-01/02/03 не запускались; D0/C1/A/held-out не тронуты; OWNER-метки не присваивались.

## 1. Что произошло

Два внешних архитектора независимо проверили пакет и наши ответы:
- **Гвен_2** (без доступа к git, по 3 MD + полным текстам 5 файлов): аудит `d1a8859b…`, breakthroughs v1 `2539121d…` / v2 `fdc1aef9…`, **ревизия после чтения кода** `24fb367a…` (30 910 Б).
- **Центр_2 (GLM 5.3)** (ZIP с кодом/данными/аудио): реально запустил код — `base.mjs` + ffmpeg + Python-порт; отчёт `83cfcbea…` (60.8 КБ) + DATA `9181b60b…`.
- **702_1**: независимо перепроверил ключевые замеры (ниже), свёл расхождения; анализ `702_1-C2-AUDIT-ANALYSIS-2026-12-19.md` `acda7a35…`.

## 2. Ключевые находки (проверены 702_1)

| # | Находка | Кто | Статус 702_1 | Что меняет |
|---|---|---|---|---|
| 1 | **R1: формула parity EXP-01 неверна** — в F1 `cents=(midiF ?? midi)*100`, в pre-reg `cents=midiF*100`; на gap-fill точках (midi без midiF) pre-reg даст null → **600 ложных STOP** (594 неозвученных + 6 озвученных) | Центр_2 | **подтверждено**: 69+1, 192+1, 40+2, 80+1, 110+0, 103+1 = 600; внутри окон событий 0 | EXP-01R: формула cents/conf/voiced |
| 2 | **R2: 1e-6 цента требует побитового PCM**; кросс-декодер: кадры 6/6, voiced 43 240/43 240, max Δ 0.71¢, ~9–12 тыс. точек >1e-6, event-set 113/113 стабилен | Центр_2 + Гвен_2 | **подтверждено** (сходится с decoder-split Гвен) | Tier A (тот же Chrome, bit-exact) / Tier B (кросс-декодер: count+voiced exact, \|Δcents\|≤5¢, event-set 113/113) |
| 3 | **R3: механизм «событие = остаток медианы от raw-чередования октав»**; raw-детектор чередует октавы (Lev 20.6%, BTB 14.7%, Creep 6.6%, Iskala 6.5%, Hurt 6.1%, Hallelujah 2.9% voiced-пар), медиана-5 превращает в спайки | Центр_2 | **подтверждено качественно**: мой raw-зонд Levitating E6: 114.133 raw=64 (контекст), соседи raw 76 стёрты медианой → контур 76 | EXP-01b обязателен; скрытая популяция «erased» велика |
| 4 | **harm1 (preferHarmonicOctave) АКТИВЕН даже при octMode='off'**; сдвигает высоту ВНИЗ на октаву через `fundamentalAbsent(...,'both')`; `octMode` его не гейтит | Гвен_2 (ревизия) + Центр_2 (harm1 ON) | **подтверждено кодом**: `upcoming-notes.ts:244`, default true; `optsKey` поле 5 = harm1; Центр_2 ранее отмечал harm1 ON | **крупнейшая причинная правка**: down-события могут быть (a) реальными, (b) верной работой harm1, (c) ЛОЖНОЙ работой harm1 → **EXP-01c: harm0 vs harm1 A/B** |
| 5 | **optionsKey из дефолтов == ключ дампа байт-в-байт**; 11 контур-чувствительных полей совпадают; риск «parity на другой конфигурации» латентный, не актуальный | Гвен_2 | **подтверждено**: `optsKey` :803–832; дамп `48000\|2048\|1024\|off\|harm1\|res0\|off\|dbg0\|0.15\|0.012\|0.8\|0.1\|0.1\|70\|2\|4\|0.07\|oct0\|sub0\|leg0\|dip0\|spk0` | G0 проходит; пиннить 11 полей явно |
| 6 | **abVariant не входит в optionsKey**; `variantContourParams('Y')` = identity; дамп params = jumpCents 300, confirmFrames 2, gapBreakMs 32, minNoteMs 128 | Гвен_2 | **подтверждено**: `ab-variant.ts` Y: jumpCents 300, hop*1.5, hop*6; дамп params совпадают; версия дампа `f1-v2-2026-12-11-ab` == код | gate-0b: `dump.params==f1Params`, `dump.vocalsSha256=='sha256:'+stemSHA`; parity до segments/notes |
| 7 | **stabilizeFrames механизм:** медиана-5 целого midi (≥3 voiced) + midiF-фолдинг ±6 + мост дыр ≤2; 1–2-кадровый спайк удаляется, ≥3-кадровый run сохраняется; мост ставит midi, но не midiF/depth | Гвен_2 | **подтверждено кодом** (:405–470) | EXP-01: публиковать raw/stab midiF и дельту свёртки; мост почти не добавляет voiced-точек контура |
| 8 | **Две voiced-определённости:** Frame.voiced=(midi≠null); ContourPoint.voiced=(cents≠null && conf≥0.5); полоса depth (0.5,0.8) — raw voiced, контур unvoiced | Гвен_2 | **подтверждено** (`f1-source.ts` `f1RowsToFrames`, `buildContour.ts`) | EXP-01 raw_class обязан явно определить «voiced raw» (рекомендую conf≥0.5 + обе версии) |
| 9 | **octFlag при octMode off = константа 0** | Центр_2 | **подтверждено** моим raw-зондом E6 (все 0) | quick win Гвен «корреляция octFlag» отменяется |
| 10 | **EXP-03: MULTIPLE выпал** из схемы/таблицы (мой недосмотр); `morningdaw_aux`/direction/source видны → якорное смещение | Центр_2 | **подтверждено** (в таблице voice_role без MULTIPLE) | EXP-03R: вернуть MULTIPLE, слепой лист (random seed, join после), stereo+mono, серия-контекст, контроли 20–25, ретест 10–15 (κ) |
| 11 | **Selection bias:** длинные октавные руны 9–16 кадров отсечены Lmax=8 (Центр_2: 11; мой пересчёт: 16 при более широком фильтре; зоны те же — BTB 114–118/195–201, Creep 170–182, Iskala 180–183); 2/91 AUX в хрупкой зоне; 18 событий ≤2 кадров | Центр_2 + Гвен_2 | **подтверждено** (число зависит от фильтра, суть та же) | в отчётах: «класс коротких экскурсий»; AUX — weak evidence; resolution tiers |
| 12 | **Независимая верификация канона:** Python-порт Центр_2 — 113/113 событий, 53/53 серий; pitchline-тесты 138/138 | Центр_2 | принято | внешняя проверка целостности данных |

## 3. Где Гвен_2 и Центр_2 сходятся / расходятся

**Сходятся:** левый канал / decoder split (Центр подтвердил кодом и зондом; Гвен — по коду); 1e-6 только в том же движке; removed→EXP-01b; harm1 ON и циркулярность гармонических признаков; selection bias; MULTIPLE/AUX-слепота; parity-формула R1.

**Расходятся/дополняют:**
- Центр_2 предлагает **Tier B** (кросс-декодер: count/voiced exact + \|Δcents\|≤5¢ + event-set 113/113) как инженерный parity; Гвен настаивает на browser-native PCM (Tier A) и добавляет **EXP-01c (harm0/harm1)**. Синтез: G1 — browser-PCM обязателен; Tier B — только как диагностический fallback с явной пометкой «не formal parity».
- Гвен даёт архитектурные критерии (line-joinability, selective prediction/risk-coverage) и протокол EXP-03 (слепой, контроли, ретест); Центр_2 — механику (R1/R3, Tier B, Python-порт, long runs).
- Центр_2: `octFlag` quick win бесполезен; Гвен сама отменила в ревизии.

## 4. Что это меняет: новый круг (черновик, до GO)

**0) 006 (одна строка):** `audioBuffer.numberOfChannels/length/sampleRate` после `decodeVocals` на Hurt + stereo-треке + `navigator.userAgent`/Chrome build → закрывает ветку A (left-channel, stereo P1) / B (mono).

**EXP-01R (A1–A11):** формула cents/conf (R1); Tier A/B + PCM SHA + Chrome build; 22 поля optionsKey + 11 контур-чувствительных; `dump.params`/`vocalsSha256`/`algorithmVersion`; stabilize exact (медиана-5 + midiF-фолдинг + мост, suppress не вызывается); voiced raw явно (conf≥0.5 + обе версии); окна по индексам кадров; EXP-01b (raw-side канон, created/preserved/erased + alternation rate); **EXP-01c (harm0/harm1 A/B, created/removed × direction × AUX)**; parity до segments/notes.
**EXP-02R (B1–B10):** интерполяция lag; 2τ>738 политика; Гёртцель k·f0; точные ACF/CMND; clean-context маска (48/113 загрязнены) + strict/padded; серийные пары (11 смешанных) + трек-уровень; P1 dual-template, субгармоника (k+0.5)·f0, periodicity strength; **fine-grid hop 256 PRIMARY + вибрато-когерентность headline**; stereo/pan P1 (если left-channel); falsifiable within-series предсказания; карта независимых vs циркулярных признаков.
**EXP-03R (C1–C8):** слепой лист (без AUX/direction/source; random seed; join после); MULTIPLE; stereo+mono, скорость/петля, серия-контекст; контроли 20–25; ретест 10–15 (κ); два прохода; line-joinability; selective prediction/risk-coverage (descriptive, не переопределяет Rescue/InventedRate).

**Порядок:** G0 (optionsKey==дамп [проходит], version, params, vocalsSha256) → G1 browser-PCM → G2 contour parity (fresh HEAD; IDB as-shown) → G3 snippet align ≤10 мс → EXP-01R smoke Hurt + 01b + **01c** → EXP-03R (OWNER, слепой) → EXP-02R-P1 cluster probe + fine-grid → join/decision. ≤2 раунда поправок до пересмотра CEO.

## 5. Что просим у CEO (пощупать решения и дать усиления)

1. **harm1:** подтверждаешь ли EXP-01c (harm0 vs harm1 A/B) как приоритетный причинный зонд? Как в будущем решать судьбу `preferHarmonicOctave`: гейтить/выключать/оставлять? Как отделить «верную работу harm1» от «ложной» без OWNER-меток (EXP-03)? Нужна ли отдельная ветка «harm1-created down» в таксономии?
2. **Parity:** принимаешь ли Tier B как инженерный fallback (если Tier A в том же Chrome недоступен), или formal parity только Tier A? Как маркировать выводы, полученные на Tier B?
3. **Line-joinability + selective prediction:** как встроить в архитектуру L2/L4 и в decision-object, не переопределяя gate-метрики GPT_11/Соннета? Достаточно ли risk-coverage кривой как описательного объекта до появления OWNER-меток?
4. **Роли Гвен_2 vs Центр_2:** предлагаю закрепить: Центр_2 — code-level probes / A-B / Tier B / количественные замеры; Гвен_2 — архитектура, статистика, протокол EXP-03, decision framework; оба cross-review результатов друг друга; каждый ведёт свой pre-reg-черновик, 702_1 сводит и пиннит SHA. Согласен? Как лучше использовать их вместе, чтобы не плодить раунды?
5. **Порядок:** EXP-01c (harm1) — до EXP-02? EXP-03R (OWNER) — параллельно EXP-01R/01b? Подтверждаешь?
6. **0..N:** когда переходить от sidecar-схемы к прототипу; какой критерий достаточности (например, доля MULTIPLE/DOUBLE в EXP-03 + разделимость на 9 сериях)?
7. **D0/C1:** подтверждаешь без изменений (C1 13 меток — критический путь; D0 только после C1 + отдельного GO; discovery идёт параллельно)?

## 6. Готовый текст для CEO (от OWNER)

> Бро, два внешних архитектора отработали пакет. Гвен_2 (по 3 MD + 5 файлам кода) выдала аудит, breakthroughs и ревизию; Центр_2 (GLM 5.3, ZIP с кодом/данными/аудио) реально запустил base.mjs + ffmpeg + Python-порт и дал замеры. Я всё перепроверил.
>
> Главное: (1) в parity-формуле EXP-01 баг — 600 gap-fill точек дадут ложный STOP; (2) 1e-6 цента требует побитового PCM — ffmpeg≠Chrome; нужен Tier A (тот же Chrome) и/или Tier B (кросс-декодер, event-set 113/113 стабилен, max Δ0.71¢); (3) raw-детектор чередует октавы, а медиана stabilize превращает чередование в спайки — событие E6 в Levitating создано стабилизацией; (4) **harm1 (preferHarmonicOctave) активен даже при octMode='off' и сам сдвигает высоту вниз** — down-события могут быть ложной работой harm1; нужен EXP-01c harm0/harm1 A/B; (5) MULTIPLE выпал из схемы EXP-03 (мой баг), нужен слепой лист; (6) octFlag при octMode off = 0 (quick win Гвен отменён); (7) optionsKey дефолтов == дамп, abVariant Y params == дамп, версия дампа == код; (8) длинные руны 9–16 кадров отсечены Lmax=8 (selection bias); (9) канон независимо воспроизведён: 113/113, 53/53.
>
> Прошу: пощупай их решения и дай усиления — (а) как использовать harm1 и EXP-01c; (б) Tier A vs Tier B; (в) line-joinability + selective prediction/risk-coverage без переопределения gate-метрик; (г) как лучше разделить роли Гвен_2 и Центр_2 и использовать их вместе; (д) порядок EXP-01c/01b/03R/02R; (е) когда переходить к 0..N; (ж) D0/C1 без изменений?
>
> Полный бриф: `C:\Users\nikit\Downloads\702_1-CEO-EXTERNAL-AUDITS-BRIEF-2026-12-19.md`

## 7. Артефакты

- C2: `C2-PITCHLINE-AUDIT-2026-12-19.md` `83cfcbea…`, DATA `9181b60b…`.
- Гвен_2: аудит `d1a8859b…`; breakthroughs v1 `2539121d…` / v2 `fdc1aef9…`; ревизия `24fb367a…`.
- 702_1: `702_1-C2-AUDIT-ANALYSIS-2026-12-19.md` `acda7a35…`; `GWEN2-04-ANSWERS-2026-12-19.md` `5aa622d4…`; `GWEN2-05-CODE-5FILES-2026-12-19.md` `b42bf096…`.

*702_1, 2026-12-19. Read-only; analysis only.*
