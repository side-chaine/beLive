# 1) Как оценивается период/высота

- Кадры: `frameStream` — `frameSize=2048`, `hop=1024` по умолчанию, время кадра = центр окна `(off+frameSize/2)/sr` (`src/sandbox702/upcoming-notes.ts:650-670`).
- Гейт тишины: `rms < minRms(0.012)` → `midi:null` (`upcoming-notes.ts:209,217-218`).
- Диапазон лага: `tauMax = min(floor(sr/65), frame.length-2)`, `tauMin = max(2, floor(sr/1050))` (`upcoming-notes.ts:221-222`). При 48 кГц это τ≈45..738, т.е. 65..1050 Гц. Отдельная валидация f0 позже: `f0<60 || f0>1200` → кадр без высоты (`:365`).
- Ядро: `computeCmnd` — YIN-подобный CMND (`src/sandbox702/pitch/yin-core.ts:16-40`): `d(τ)` считается от τ=1, `W=N-T`, `tauMin` только граница поиска; `cmnd` кумулятивный.
- Выбор: сначала глобальный минимум `depthMin` по `[tauMin..tauMax]` (`upcoming-notes.ts:230-233`), допуск `tolerance=0.10` (`:234`), затем ПЕРВЫЙ локальный минимум, который не хуже `depthMin+tolerance` и `< maxDepth(0.8)` (`:236-240`). Комментарий прямо признаёт оба вида срыва: без допуска уход на субгармонику вниз, при высоком пороге — мелкие дипы вверх (`:225-229`).
- Доп. ветка: `preferHarmonicOctave` (default true) — если `cmnd[2τ] ≤ depthMin+tolerance` и `fundamentalAbsent(frame,sr,sr/τ,'both')`, берётся `2τ` (`upcoming-notes.ts:244-247`). Работает и при `octMode:'off'`.
- `secondDepth` для `amb` (`:249-254`), затем октавный блок (`:283-358`), `bestDepth/amb` (`:360-361`), `parabolicTau` (`:364`), `midiF` (`:370`), возврат `midi/midiF/depth/amb/octFlag` (`:380-384`).
- Цепочка F1: `ensureF1Source` (`src/sandbox702/pitchline/f1-source.ts:134-185`) → `decodeVocals` (`:163`) → `analyzeVocalsFrames` (`:165`; `upcoming-notes.ts:882-913`) → `stabilizeFrames` (`f1-source.ts:169`; `upcoming-notes.ts:405-485`) → `buildF1Source` (`f1-source.ts:99-110`) → `f1RowsToFrames` (`:58-78`) → `buildContour` (`src/sandbox702/pitchline/buildContour.ts:82-168`).
- Поля кадра F1: `voiced = midi!==null` (`f1-source.ts:60`), `cents = (midiF ?? midi)*100` (`:61`), `conf = clamp(1-depth, .05, 1)` (`:67`), `depth` (`:68`). `octFlag/octProven` в `F1Row` не объявлены и `f1RowsToFrames` их не переносит (`f1-source.ts:17-25,58-78`).
- В контуре: точка `cents=f0Cents`, `voiced = cents!==null && conf>=lineConfFloor(0.5)` (`buildContour.ts:83-88`; `lineConfFloor` — `f1-source.ts:88`). То есть кадры с `depth>0.5` есть в `frames`, но не voiced в контуре.
- `stabilizeFrames`: медиана midi по ±2 (`upcoming-notes.ts:410-422`), сворачивание `midiF` в ±6 полутонов от midi (`:426-433`), закрытие дыр ≤2 кадров (`:435-446`), `octaveDipLift` (`:450-483`).

# 2) Где разрешается октавная неоднозначность

- `octMode` — тип `'off'|'shorten'|'lengthen'|'both'|'fundamental'` (`upcoming-notes.ts:68`), по умолчанию `'off'` (`:278`).
- Что делает `off`: не входит в блок `:283-358`, т.е. отключает `shorten` (τ/2, вверх, `:328-331`), `lengthen`/`both` (2τ, вниз, `:332-357`), `fundamental` (спуск `descentByPeriodGain` по [2,3], `:307-327`) и не ставит `octProven` (`:375-379`). НЕ отключает `preferHarmonicOctave` (`:244-247`), медиану-5/сворачивание `midiF`, `octaveDipLift` (отдельная опция стабилизации) и проверку диапазона f0.
- Кто ставит `off`: `f1-source.ts:143` (дефолт), `f1-precompute.service.ts:57-62` (`devOctMode`), `detectFrameMidi` (`upcoming-notes.ts:278`), ключ кэша (`:808`). В F1 URL принимает ТОЛЬКО `fundamental|off` (`f1-source.ts:149-152`), т.е. `?octmode=both/shorten/lengthen` в F1 игнорируются.
- `preferHarmonicOctave` — отдельная опция (`upcoming-notes.ts:70`), default true (`:244`), в F1 не задаётся (`f1-source.ts:142-146`), входит в optsKey (`upcoming-notes.ts:809`).
- `octaveDipLift` — пост-пасс в `stabilizeFrames` (`upcoming-notes.ts:450-483`): короткий провал на 2 октавы между устойчивыми соседями поднимается в среднюю/целевую октаву, только вверх (`target > base`, `:471`). В F1 жёстко выключен дважды: `f1-source.ts:145` и `:169`; в прекомпе `f1-precompute.service.ts:50`.
- Evidence-слои: `evidencePass` (`upcoming-notes.ts:676-695`) применяет `octaveEvidence` (`:684-689`; `src/sandbox702/pitch/octave-evidence.ts:171-202`) и `subharmonicLift` (`:690-693`; `src/sandbox702/pitch/subharmonic-lift.ts:155-264`). Оба только ВВЕРХ (octave-evidence: `:150`; subharmonic: `:221`), максимум 1-2 октавы (`octave-evidence.ts:118,150`). F1 их не включает; флаги ставятся в оконном пути (`src/sandbox702/useUpcomingNotes.ts:38-45,103`) и A8 (`src/components/pitchviz/a8-raw-source.ts:142-181`).
- `octProvenMode` (`upcoming-notes.ts:87,375-379`) — только маркировка, высоту не меняет.
- Живое окно v2 (не F1): `octUp` по полулагу (`src/sandbox702/pitch/window-v2.ts:87-101`).

# 3) Связанные модули/тесты/голдены

- `src/sandbox702/pitch/octave-evidence.ts` + `__tests__/octave-evidence.test.ts` — слой D: keep/lift/abstain, причины, `no-octave-support`, `probes-out-of-band`.
- `src/sandbox702/pitch/subharmonic-lift.ts` — слой подъёма f/2; отдельного теста нет, используется в `__tests__/pitch-p1-bench.test.ts:6,87-90,221-230`.
- `src/sandbox702/pitch/odd-comb.ts` + `__tests__/odd-comb.test.ts` — residue-предикат и нечётный ряд (`lengthenAllowed/liftAllowed/guardUp`).
- `src/sandbox702/pitch/period-gain.ts` — гейт спуска по выигрышу CMND; используется только в `octMode:'fundamental'` (`upcoming-notes.ts:319`).
- `src/sandbox702/pitch/window-v2.ts` + `__tests__/window-v2-octave.test.ts` — `octUp` живого окна.
- `src/sandbox702/pitchline/f1-diag.ts` + `__tests__/f1-diag.test.ts` — счёт октавных выбросов `↑/↓`, `octBoth`, «микро-нот» (`f1-diag.ts:54-160`).
- `src/sandbox702/pitchline/metrics.ts:99-129` (`octaveOutlierShare`) + `metrics.test.ts:133-139`.
- `src/sandbox702/pitchline/r2.ts` (классы `match|octave|other|absent`, `:110`) + голдены `r2-baseline-751f1d8.json`, `r2-cand-bth-1796912569053-2026-12-10.json`; страж `__tests__/oct2-guard.test.ts`.
- `src/sandbox702/__tests__/pitch-p1-bench.test.ts` — синтетические кейсы (включая missing fundamental `C5-MF`, `:63`), 2³ комбинации `octMode/octaveEvidence/subharmonicLift` (`:111-127`), A/B `preferHarmonicOctave` (`:382-410,443-456`).
- `src/sandbox702/__tests__/upcoming-notes.test.ts:180-198` — `octMode:'fundamental'` направление/остановка.
- `src/sandbox702/pitch/note-score.ts` (`octaveMismatchPct`) + тест; `hit-signal.ts` (reason `'octave'`) + тест; `src/sandbox702/pitch/reference-line.ts` (unwrap/smart, KNOWN-FAIL тесты) — живые/дисплейные пути, не F1-детектор.
- `f1-precompute.service.test.ts:203-215`, `options-key.test.ts:7-16`, `dev-diagnostics.test.ts:11-63` — ключи/флаги, не качество октавы.

# 4) `chunkSec`

- Опция объявлена в `AnalyzeOptions` (`upcoming-notes.ts:104`), но в `f1-source.ts:142-146` её НЕТ: в F1 работает дефолт `analyzeVocalsFrames` `opts.chunkSec ?? 0.25` (`:895`).
- `chunkFrames = max(8, round(chunkSec*sr/hop))` (`:895`); счётчик только для `setTimeout(0)` и прогресса (`:900-905`). Кадры накапливаются в полный массив, и `evidencePass` (`:910`), кэш и возврат идут ПОСЛЕ цикла.
- В `analyzePcmChunked` то же: `:735-751`, затем `stabilizeFrames` (`:755`). В `analyzeAudioRange` `chunkSec` .25 только прокидывается (`:790`).
- Сбросов состояния/границ по чанкам нет: детектор покадровый, слои пост-обработки видят весь массив. `chunkSec` не входит в `optsKey` (`:804-831`) и `analyzeOptionsKey`, т.е. и на идентичность кэша не влияет.
- Октаву могут менять не `chunkSec`, а ГРАНИЦЫ ОКОН в оконном пути: `analyzeAudioRange` режет по `[from-pad, to+pad]`, `padSec=0.35` (`:784-794`), каждый кусок анализируется отдельно, поддержка evidence-слоёв ограничена окрестностью `±8` (`octave-evidence.ts:142-146`) или `±2` (`subharmonic-lift.ts:204-208`) и обрезается на краях окна; затем `mergeNotes`. Это гипотеза о стыках оконного пути, не F1.

# 5) Гипотезы причин и рычаги (ничего не менял)

**Вниз (линия ниже реальной мелодии)**
- Г1 (гипотеза): `preferHarmonicOctave` (`upcoming-notes.ts:244-247`) срабатывает ложно на придыхательном голосе со слабой H1: `fundamentalAbsent(...,'both')` говорит «основной нет», и выбор уходит на `2τ`. Код-основание: описание той же болезни для residue-теста (`src/sandbox702/pitch/subharmonic-lift.ts:4-12`, `src/sandbox702/pitch/odd-comb.ts:82-96`). Ветка активна даже при `octMode:'off'`.
- Г2 (гипотеза): базовое правило первого минимума с допуском (`upcoming-notes.ts:236-240`) может взять 2τ: у периодического сигнала любое кратное периода тоже провал, и `cmnd[2τ] ≤ depthMin+0.10`.
- Г3 (гипотеза): `stabilizeFrames` закрепляет ошибку: медиана ±2 (`:410-422`), сворачивание `midiF` (`:426-433`), закрытие дыр (`:435-446`).
- Г4: длины `lengthen/both` в F1 выключены (`octMode:'off'`, `:278`), т.е. как причина F1-ошибок сейчас не работают.

**Вверх (линия выше реальной мелодии)**
- Г5 (документировано кодом): первый мелкий локальный минимум (τ/2) при сильных гармониках выбирается раньше истинного глубокого (`upcoming-notes.md:225-229` — комментарий `:228-229`), особенно при `maxDepth=0.8`.
- Г6 (гипотеза): высокие ноты выше ~1050 Гц выходят за `tauMin` (`:222`); истинного лага в диапазоне нет, минимум ищется на краю/кратных — возможен сдвиг вниз, не вверх; для «вверх» скорее Г5.
- Г7: `octaveEvidence` и `subharmonicLift` лечат только ВНИЗ (поднимают), поэтому против ошибок вверх не предназначены (`octave-evidence.ts:150`, `subharmonic-lift.ts:221`).

**Рычаги**
- `preferHarmonicOctave` (`upcoming-notes.ts:70,244`; ключ `:809`; bench `pitch-p1-bench.test.ts:382-410,443-456`): выключение убирает активный 2τ-ход. Риск: потеряются верные починки «пик взят октавой выше»; ветка вообще не работает при f0≤~130 Гц (комментарий/проверка `pitch-p1-bench.test.ts:409-410`).
- `tolerance` (`:234`; ключ `:816`): ниже — строже к гармоническим дипам (меньше вверх), но можно потерять настоящую слабую основную. `maxDepth` (`:214`), `minRms` (`:209`) — гейты voiced.
- `octMode` (`:278`): `fundamental` добавляет строгий спуск `descentByPeriodGain` (`:319`; `src/sandbox702/pitch/period-gain.ts:92-106`, δ=0.01 `:23`), `shorten` двигает вверх, `lengthen` вниз. По комментарию `:264-277` защита целиком убыточна на каноне C1 (off: 1053 точно/18 ниже/130 выше; both: 1030/67/137) — цифры из прошлых замеров, в дереве не перепроверяемы.
- `residueMode:'both'` (`:76,351-354`; `src/sandbox702/pitch/odd-comb.ts:36-80`) — только внутри `lengthen/both`.
- Готовые, но НЕ подключённые механизмы: `lengthenAllowed` (`odd-comb.ts:184-198`), `liftAllowed` (`:211-224`), `guardUp` (`:237-253`) импортируются только тестом (`odd-comb.test.ts:4`), в детекторе не вызываются.
- `octaveEvidence` (`upcoming-notes.ts:684-689`; `octave-evidence.ts`): только вверх, `PI_DEFAULT=6.6` выведен на двух канарейках (`:54-60`), окно ±8 (`:61`), `maxSteps=1` (`:118`), поддержка из соседних сырых кадров (`:139-146`). Риск: не исправляет вверх-ошибки, порог не калиброван на корпусе.
- `subharmonicLift` (`upcoming-notes.ts:690-693`; `subharmonic-lift.ts`): только вверх на 12, θ=0.02 выведен на одном стеме (`:81-85`), гейт `depth≤0.5` (`:94,175`), цель обязана быть в 60..1200 Гц (`:88-89,215`). Риск: узкая калибровка.
- `octaveDipLift` (`stabilizeFrames:450-483`): вверх-пост-пасс по midi/midiF, в F1 принудительно false (`f1-source.ts:145,169`). Риск: может «съесть» настоящий скачок на октаву; работает только при согласных соседях.
- `buildContour`/варианты (`buildContour.ts:124-135,148-164`; `ab-variant.ts:12-22`): Y — `jumpCents=300`, confirm=2; X — 70. Неподтверждённый спайк остаётся в сегменте и участвует в медиане `pitchCents` (`buildContour.ts:148-155`). `?variant=` меняет только контур, не детектор (`ab-variant.ts:7-21`).
- `F1_ALGORITHM_VERSION` (`f1-source.ts:14`) управляет инвалидацией персистентного кэша (`f1-precompute.service.ts:171-180,218-224`; `f1-persistent-cache.ts:22-33`) — рычаг для принудительного пересчёта при A/B.
- `octDebug`/`tauPick` (`upcoming-notes.ts:92,383`) и `octFlag/octProven` — диагностика, но F1 их теряет на `f1RowsToFrames` (`f1-source.ts:58-78`), а `octDebug` не выставляется.

# 6) NOT-VERIFIABLE по чтению

- Какая именно ветка дала каждое окно ↑/↓ на конкретном треке: нужен рантайм-дамп `octFlag/tauPick/picked.tau` на реальном аудио (и F1 их сейчас отбрасывает).
- Спец-кейс «You ×3» (FTI 2:46–2:50, расщеп, нота на октаву выше): в репо нет ни фикстуры, ни аудио; нужен стем FTI и покадровый дамп.
- SYN-07 (−6 дБ субгармоника → октава вниз): синтетической фикстуры SYN-07 в дереве нет; причина может быть 2τ-веткой или базовым правилом — без сигнала не различить.
- Доли ↑/↓ на A-корпусе и улучшит ли какой-либо рычаг: корпус/результаты внешние; комментарии (`upcoming-notes.ts:264-277`) ссылаются на C1/BTH, но в рабочем дереве их не прогнать.
- Реальный A/B `preferHarmonicOctave=false` на живом стеме: тест `pitch-p1-bench.test.ts:315-410` условный (`existsSync`, внешний `P1_STEM`, `:316-318`).
- Пороги `PI_DEFAULT`, `PI_ODD`, `THETA_DEFAULT`, `DELTA_GAIN` оптимальны ли: калибровки односторонние/на малых выборках (сами комментарии это признают); нужен прогон на корпусе.
- Влияет ли `octaveEvidence/subharmonicLift` на стыки окон в `analyzeAudioRange`: нужен прогон с реальными окнами и `mergeNotes`.
- Точные причины «много ↑/↓ октавных окон» в A-корпусе: нужен доступ к данным и эталону.

**Дайджест для 007**
- F1-путь: `ensureF1Source` → `analyzeVocamsFrames` → `stabilizeFrames` → `buildF1Source`/`buildContour`; октавных классификаторов на границе F1 нет (`f1-source.ts:57`).
- Детектор — CMND/YIN, кадр 2048, шаг 1024, лаг 45..738 при 48к (65..1050 Гц), затем валидация f0 60..1200 (`upcoming-notes.ts:221-223,365`).
- Выбор периода: глобальный минимум + первый локальный в пределах допуска 0.10 (`:230-240`); это само по себе даёт риск вверх (мелкие дипы) и вниз (кратные).
- `preferHarmonicOctave` (default true) ходит на 2τ и работает ДАЖЕ при `octMode:'off'` (`:244-247`) — главный «скрытый» октавный ход в F1.
- `octMode:'off'` отключает только блок `:283-358` и `octProven`, не трогая `preferHarmonic`, медиану-5, `midiF`-сворачивание и `octaveDipLift`.
- В F1 `octaveDipLift` жёстко false (`f1-source.ts:145,169`); evidence-слои `octaveEvidence/subharmonicLift` не включаются.
- Оба evidence-слоя лечат только ВНИЗ (поднимают); против ошибок вверх готового подключённого слоя нет.
- Готовые, но не подключённые: `lengthenAllowed/liftAllowed/guardUp` (`odd-comb.ts`, только тесты), `descentByPeriodGain` только в `octMode:'fundamental'`.
- `chunkSec` (дефолт .25 в `analyzeVocalsFrames:895`) влияет только на yield/прогресс; границ и сбросов нет, октаву через чанки не меняет.
- `?octmode` в F1 принимает только `fundamental|off` (`f1-source.ts:150`); `?variant=X|Y` меняет только контур (`ab-variant.ts`).
- Для разбора конкретных окон нужны `octFlag/tauPick` на реальном аудио, но F1 сейчас их теряет; «You ×3», SYN-07 и A-корпус в рабочем дереве не воспроизводимы.