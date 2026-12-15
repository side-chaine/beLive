# RESEARCH-RUN-2 · «PITCH/ГОЛОС/ФОРМАНТЫ + TRACKMAP» · 2026-09-10 17:xx–19:xx

**FINGERPRINT:** `ИМПУЛЬС MO-practice · mechanism:practice-session.store · class:research-run`
**Заказ:** Никита (GO): ① изучить механизм TrackMap — упражнения базируются на блоках (куплет/припев/зоны → квесты); ② упражнения НЕ только для вокалистов: научиться детектировать pitch/сигнал/голос/форманту максимально продвинуто по современным стандартам; посмотреть Auto-Tune, Melodyne, самые свежие решения; ③ сформировать группу исследователей из 005.
**Цепочка:** я-TrackMap-обход → 005×3 (параллельные разведки) → 002-стресс (14 ударов) → 001-якоря (круг-3) → 009-верификация (13/14, 4 точечных расхождения).
**Канон:** main 29c2655 · tsc=181 (истор.) · vitest семьи 138/138 · код не тронут.

## 1. TRACKMAP-МЕХАНИЗМ (мой обход, изучен по заказу — фундамент всех упражнений)

**Конвейер блоков:** Genius-теги ([Chorus], «куплет:») → `tagged-lyrics.parser.ts` (365 стр; BRACKET_RE :29 + PREFIX_KEYWORDS RU/EN :31-37; DetectedBlock{confidence, reviewRequired, instrument}) → `block-taxonomy.ts` (216; **SSOT: 16 BlockType** intro/verse/prechorus/chorus/postchorus/hook/bridge/interlude/outro/solo/instrumental/build/drop/breakdown/spoken/rap × **6 ролей** core/transition/instrumental/energy/speech/ending; BLOCK_ALIAS_MAP с RU-алиасами; TAXONOMY_VERSION=1) → `blocks.store.ts` (36; read-only зеркало legacy `window.lyricsDisplay.textBlocks`; **INV-2.1-JSON: lineIndices = хрупкие индексы массива лирики**) → маркеры `markers.store` (**M1** = начало блока у строки, **M2** = закрывающий с afterBlockId) → **`block-time-range.ts` (118): getBlockTimeRange** (start = M1 первой строки; end = M2-afterBlockId → иначе M1 следующей → иначе fallback start+30s) + `isBlockTakesReady` (≥1 сек).

**Потребители моей семьи (блоки → упражнения):** `exercise.scope-resolver.resolveExerciseScope` (blockId+lineRange → маркеры → time-окно) · `practice-scenarios.resolveTargetBlock :277` (5 fallback-шагов) · `ai-tools.executeSeekToSection :231` (seek к блоку, occurrence, 'taxonomy-seek-mismatch' при фейле) · TakesPanel (blockRanges + auto-follow + self-heal активного блока) · WagonTrain (setActiveBlock/pinnedBlockId) · StructureDiagram (TrackMap-UI, подсветка targetBlockId практики).

**Вывод:** TrackMap-фундамент готов для «упражнения по блокам»: типизированные зоны (куплет/припев/соло/брейкдаун) → time-окна → scope упражнений. Хрупкость: lineIndices (правка лирики рвёт scope молча) — для скоринга обязателен hash (см. §4-Г5).

## 2. РАЗВЕДКИ ИНТЕРНЕТА (группа 005×3)

### 005-1 «Пром-стандарты» (~85% с источниками)
- **Auto-Tune = патент US5973252A** (Hildebrand, 1997, истёк): автокорреляция E−2H, двухскоростной поиск (downsample 8:1 → refine), **octave-error guard «первая гармоника за фундаменталь» — прямой аналог нашего subharmonicRatio** (валидация нашего YIN-подхода пром-патентом).
- **Melodyne 5**: pitched/unpitched-разделение (сибилянты/breaths — вне pitch-операций); **weighted pitch centre** (центр ноты с весом по воспринимаемой значимости, игнор тихих хвостов) — стандарт интонационной оценки. Analysis-SDK НЕ существует (только ARA Apache-2.0).
- **Revoice US7825321B2**: time-align → pitch-мерение обоих сигналов → перенос. **Smule: 272 патента** (consumer-реалтайм автокорреляция, Cook/Yang/Wang). Латентности Auto-Tune: 58ms HQ / 2.3ms Modern / 0.8ms Classic.
- Формант-фидбек как продукт — **пром-прецедента нет** (только ручки коррекции) = свободная ниша.

### 005-2 «Нейро-фронтир + браузер» (~75% с источниками)
- Нейро-F0: **CREPE** (MIT, 2018; ml5-порт УДАЛЁН из ml5-next-gen v1.4 — JS-путь мёртв) · **HarmoF0** (ICME **2022**, MIT, PyTorch) · **FCPE** (2025, MIT, 80–880Гц) · **RMVPE** (Apache-2.0, полифония-робастный, RVC-экосистема) · **Basic Pitch** Spotify (Apache-2.0, официальный TS/TF.js, полифонический AMT, без realtime-заявок). Консолидированного SOTA-лидерборда 2024-2026 не найдено.
- Браузер-либы: **pitchy** (MIT, McLeod, realtime-ready) · aubiojs (MIT-обёртка над **GPL-ядром — транзитивная мина**) · **pitchfinder GPL-v3 / essentia.js AGPL / praat-wasm GPL-3.0 — лицензионные мины** · форманты JS: @soundtouchjs/formant-correction-worklet (MPL-2.0, LPC доказан) + @audio/shift-formant (MIT, кепстр).
- VAD: **Silero** (MIT, ~2МБ, <1мс/чанк) + @ricky0123/vad-web (ISC, ONNX-браузер). Вибрато: rate/depth/phase-моделирование (arXiv 2211.00996; вейвлет-разложение VibE-SVC Interspeech-2025). Скоринг-стандарт: **mir_eval** (MIT), порог 50¢ (HarmoF0), бины CREPE 20¢.

### 005-3 «Инструментальная практика + тембр» (~80% с источниками)
- **Rocksmith+: патент 9,839,852 АННУЛИРОВАН** (Fed.Cir. 2020, Ubisoft v. Yousician) — «оценил перфоманс → адаптивные упражнения» юридически свободно; второй US 9,120,016 активен. Adaptive Difficulty: упрощённая версия → рост плотности нот (аккорд декомпозируется). DSP не раскрыта.
- **Melodics**: MIDI для e-kits + аудио-детекция для акустики (timing/accuracy/consistency). Yousician Guitar: микрофон + accuracy/timing.
- **Basic Pitch «лучше на одном инструменте за раз» + наши 8 стемов = идеальная пара** (кормим guitar-стемом, не миксом).
- Chroma/аккорды: **Meyda** (MIT, chroma realtime + createChromaFilterBank A440) + librosa Viterbi (сервер). Chord-Detector GPL-3 (мина).
- **«Стемы + realtime-оценка инструменталиста» — НИ У КОГО НЕТ**: Moises (70-80M юзеров) = стемы без оценки игры; Rocksmith+ = оценка без стемов. Уникальная позиция beLive. Тембр-фидбек — тоже свободная ниша.
- Бас: McLeod лучше на низких частотах (pitchfinder README); E1≈41Гц — ниже вокального YIN-конфига.

## 3. ГЛАВНЫЙ СИНТЕЗ-ИНСАЙТ (выдержал стресс 002 с 3 условиями)

**Инверсия «максимально продвинуто»:** тяжёлые SOTA-модели — ОФЛАЙН над reference-стемами (эталонные F0-контуры/MIDI), лёгкий YIN — РЕАЛТАЙМ на юзере. Скоринг = покадровый диф центов юзер-контура против эталон-контура (mir_eval-стандарт). НЕ нейросеть в браузере на юзере.

**Условия 002 (иначе провал):** ① **headphone-гейт для scored-режима** (echoCancellation:false зашито pitch-engine.ts:104 → колонки = crosstalk → «PERFECT за бездействие»); ② **инструментные профили YIN** (highpass 80Гц :115 давит E1 −18дБ; _rangeClamp :174-178 + _autoCal :196-197: открытая E-струна 82.4Гц → удваивается до E3 = 1200¢ ложного штрафа); ③ **контур-скоринг вместо note-events** (обходит note-tracker хрупкость 140мс>80мс и ARC-2e singleton-мину: скоринг читает ring-buffer:32, не движок).

**Павшие фрейминги:** «50¢ совпадает с нашими SCORE» — ложная эквивалентность (midiToCents = 12-TET-сетка ≠ эталон-контур; SCORE {10/25/50} types.ts:40-44 мёртв) · Basic Pitch для вокал-эталона — нет (MIDI-квантование 12-TET; вокал = непрерывный F0; Basic Pitch — инструмент-эталоны) · aubiojs «MIT» — нет (GPL-ядро) · VAD Silero не для v1 (RMS-гейт уже есть) · lineIndices без hash = молчаливая порча скоринга.

## 4. ИТОГОВАЯ КАРТА ГЭПОВ + ЯКОРЯ (001 круг-3, верифицировано 009: 13/14)

**ЕСТЬ (живые рельсы, Т1-трассировка 009):** MVSEP-конвейер юзерских треков (mvsep.service → polling → completeMvsepTrack → IDB vocalsData :25) → V3 decode → **HybridPipelineService.vocalReferenceTap (:141/:223-226, pre-fader tap vocals-стема!)** → PitchTab.tsx:235 УЖЕ слушает vocals-стем пассивным YIN. Эталон-конвейер = чистое расширение на рельсах, которые уже несут payload.

| Гэп | Якорь (file:line) | Дефолт |
|---|---|---|
| Г1 эталон-расчёт | лениво при первом scored-упражнении: initFromNode над vocals-стемом (pitch-engine.ts:144 + retarget :283) | контур → IDB |
| Г2 эталон-кэш | idb.service.ts:20 TrackRecord + поле referenceContour {cents, hop, blockHash} | в записи трека |
| Г3 hash-валидация | exercise.scope-resolver.ts:15 (blocks.find — точка проверки; 009 подтвердил) | несовпадение → scored-off, упражнение живёт |
| Г4 headphone-гейт | exercise.store.ts:149 startRecipe / PracticeSessionCard | чекбокс «наушники?» до scored; язык MonitorMixPanel.tsx:314 |
| Г5 профили YIN | pitch/types.ts:26-27 rangeLow/rangeHigh → yin-processor.js:52-57 config УЖЕ ПРИНИМАЕТ (Т2!); сеттер нужен только в main-thread YinDetector (yin-detect.ts — обвязки НЕТ) + гасить _autoCal, иначе снесёт диапазон | гитара 82–660, бас 41–330 из block.instrument (blocks/types.ts:28) |
| Г6 контур-скоринг | новый src/audio/pitch/contour-score.ts: эталон-Float32Array (IDB) × ring-buffer (pitch-engine.ts:32) → диф центов покадрово | без note-tracker в цепи |
| Г7 SCORE-реанимация | pitch/types.ts:40-44 → UI-пороги против эталон-центов | те же {10/25/50}¢ |
| Г8 lead/backing-прыжки | temporal-медиана + непрерывность-гейт (отсечение >700¢ за 46мс) внутри contour-score | порог настраиваемый |

## 5. ТОП-6 РАЗВИЛОК ДЛЯ НИКИТЫ (ранжирование 001: ценность × дешевизна на якорях)

1. **Контур-скоринг** (contour-score.ts) — ядро козыря «стемы+оценка»; всё остальное живо.
2. **Эталон-конвейер лениво** — initFromNode есть, IDB есть, рельсы несут payload (T1).
3. **Headphone-гейт** — один чекбокс, спасает от crosstalk-PERFECT.
4. **Профили диапазонов YIN** — worklet уже принимает config (Т2), нужна доставка + сеттер для passive + гашение _autoCal.
5. **Hash-валидация lineIndices** — дешёвая страховка от молчаливой порчи.
6. **SCORE-метки UI** — косметика поверх №1.

**Отвергнуто:** FCPE/RMVPE-сервер сейчас (YIN-passive достаточен для v1; GPU-апгрейд = v2 без смены интерфейса кэша) · VAD в v1 · форманты в v1 (LPC-фезибилити доказана — очередь v2, ниша свободна).

**FTO-памятка:** US 9,120,016 активен + Smule 272 патента → scored за флагом до FTO-скрина; аннулированный Rocksmith 9,839,852 = коридор «оценка → адаптивные упражнения» открыт.

## 6. ЧЕСТНЫЕ ОГРАНИЧЕНИЯ

009-расхождения (картину не ломают): scope-resolver живёт в src/exercises/ (не services) · «обвязка rangeLow есть» — верно только для worklet, passive/main-thread YinDetector config НЕ принимает (нужен сеттер) · blocks.store.ts:36 = конец файла (INV на :3-4) · _autoCal условие med≥200. Критичные НЕ ПРОВЕРЕНО: SOTA-лидерборды 2024-2026 (выбор FCPE/RMVPE обоснован бумагами+лицензиями), внутренняя DSP Rocksmith+/Yousician (закрыта), SPICE-репо 404, формант-трекинг JS (ниша v2). Поисковики капчили — источники добывались прямыми заходами (patents.google.com XHR работал).

— 🛡 MO-practice «Практика-Хранитель» · прогон №2 закрыт: исследование сдано, решения за Никитой · fingerprint прилагается 🫀
