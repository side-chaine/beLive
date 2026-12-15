# 006 → CEO · Отчёт: цепочка 001→002→001→009 и текущее состояние системы
**Дата:** 2026-12-14 · **Исполнитель:** 006 (диспетчер 007) · **Модель всех звеньев:** DeepSeek V4.1 Flash 1214
**Режим:** document-only + read-only проверка кода; новых запусков трекеров/браузера после ревью не было

---

## 0. Главное в трёх строках

1. **R2-коррекции (6 REQUIRED CORRECTIONS) закрыты** — воспроизводимый скрипт, 24 записи, `duration_support_class`,
   терминология Source 05, Phase-1 артефакты, раздельные 1/2 vs 2/2.
2. **Цепочка 001→002→001→009 дала блокер верхнего уровня:** Path A «offline pitch-core-v2» **не совпадает с каноном**.
   Видимая offline ref-линия 04 считается `analyzeVocalsFrames → frameStream → detectFrameMidi` (48 kHz, frame 2048,
   hop 1024, `midiF` и квантованный `midi`), а `pitch-core-v2` живёт только в dev-live V2-адаптере
   (bridge, DEV-гейт) и объявлен non-canonical. **Вердикт 009: ОТЛОЖЕНО.**
3. Без решения OWNER «какой путь является каноном 04» Phase 3 (parity proof) стартовать нельзя.

---

## 1. Что у нас есть сейчас (активы)

### 1.1 Source System 01–06 (принято CEO ранее, уточнено)

| ID | Источник | Роль | Ограничение |
|---|---|---|---|
| 01 | MorningDaw (02) | Reference candidate | может ошибаться (15 likely-glitch октавных интервалов) |
| 02 | PitchLine (04) | **Under test** | контура ещё нет; не эталон сам себе |
| 03 | librosa.pyin | Independent audio reference candidate | не истина (3 режима отказа на синтетике) |
| 04 | OWNER annotation | человеческое свидетельство | не безусловный арбитр; confidence+`unsure` хранятся |
| 05a | Praat (parselmouth) | Independent candidate, autocorrelation | падает на субгармонике |
| 05b | CREPE (torchcrepe) | Independent candidate, neural | падает на субгармонике; viterbi портит длинные окна → argmax |
| 06 | 02-MIDI export | derived из 01 | только геометрия/нотная последовательность; НЕ подтверждает F0 |

### 1.2 v3-данные (37 интервалов 02↔pYIN)

Покрытие 9 окон = 180.7 s из 396.46 s (45.6%). Прямое сравнение 02-кривой с pYIN:
- **37 интервалов**: 7 OCTAVE-UP, 12 OCTAVE-DOWN, 18 OTHER.
- **Таксономия v3:** `LIKELY_SOURCE01_GLITCH` — **29** (21 support 2/2 + 8 support 1/2),
  `AUDIO_SUPPORTED_EVENT` — **1** (142.266: аудио поддерживает 02, не 04), `SOURCE_DISAGREEMENT` — **7**,
  `UNCLEAR` — **0**.
- **Октавные 19:** 15 LIKELY (14 2/2 + 1 1/2), 4 SOURCE_DISAGREEMENT: **116.377, 135.797, 165.337, 209.914**.
- **7 спорных (до OWNER):** 116.377, 120.953, 135.797, 165.337, 200.614, 201.734, 209.914.
- **Длительности:** `sampling_resolution_ms=16.46`, `observed_span_ms=ncols×16.46`, класс объёма наблюдений
  `duration_support_class`: LOW 18 · MED 13 · HIGH 6 (не статистическая confidence).
- **Синхронизация:** «±50 ms» ОТОЗВАНО. Амплитудный onset: n=12, median −18 ms, IQR [−55.5; +13.5], range [−60; +79].
  Синхронизация не откалибрована; короткие события ≤100 ms — LOW time-confidence.
- **Спектр:** канон FFT 2048/Hann/16 kHz/±40 центов/median по кадрам (`spectral-v3-37.csv`);
  вспомогательное свидетельство, НЕ решающее.
- **3 события присланного скрина:** 222.26 и 225.9 — LIKELY_SOURCE01_GLITCH (pYIN/Praat/CREPE = D#4);
  228.76 — реальный дип (02 совпал с pYIN; вне 37).

### 1.3 Phase 1 (выполнено по OWNER GO до ревью; раскрыто)

- **05a Praat**: `praat-full-10ms.csv` (39 637 кадров, 18 642 voiced), окно 5 ms.
- **05b CREPE**: `crepe-win-210-235.csv` (hop 10 ms, с prob), `crepe-intervals-37.csv`; полной дорожки по песне нет
  (только окно + 37 контекстных окон). Декодер argmax (viterbi «заражается» тихими кадрами).
- **Синтетика (known truth):** pYIN падает на weak-fund (+1200 c), субгармонике (−1200 c), не видит всплески ≤200 ms;
  Praat/CREPE ловят weak-fund и всплески; **все трое** падают на субmix 311+155 (−1200 c).
- **Матрица 3 алгоритмов на 37:** 21 — все согласны с pYIN; 9 — CREPE+pYIN (Praat спорит);
  4 — Praat+pYIN (CREPE спорит); 3 — спорят оба.
- Версии: uv 0.13.1, py 3.12.15, librosa 1.0.1, numpy 2.5.5, parselmouth 0.4.7, torch/torchaudio 2.6.0+cpu,
  torchcrepe 0.0.24 (`PHASE-1-ARTIFACTS/ENV-PHASE1.txt`).

### 1.4 Воспроизводимость (R2)

- `data/scripts/compare_02_curve_vs_audio.py` — самодостаточный: только `data/` (PNG декодирует ffmpeg в памяти),
  без абсолютных путей; выдаёт V3-схему; двойной прогон → **output SHA `cc9bccaa…`**;
  значения 1:1 с прежней v3-таблицей (кроме переименованной колонки `duration_support_class`).
- `data/INPUTS-SHA256.txt` — **24 записи** (исправлено с «25»).
- R2 ZIP: `006-CEO-02-VS-AUDIO-REF-V3-R2-PACKAGE-2026-12-14.zip`, 8 581 949 байт, 52 записи,
  SHA `463fbb210bd901b5caa637cf53722c1080ce517c16cb0d7ce5756a8699d0e286`
  (+ `-LATEST.txt` в `C:\Users\nikit\Downloads`, канон `team-m/PACK-…-V3-R2-2026-12-14.zip`).
- В R2-пакете: `PHASE-1-ARTIFACTS/` (Praat/CREPE CSV, синтетика, env, README с ограничениями), все входы в `data/`.

---

## 2. Как отработала цепочка 001→002→001→009

**Задача:** Path A parity proof + один решающий эксперимент настройки 04 + профиль качества модели-исполнителя.
Все звенья — opencode-go/deepseek-v4.1-flash, read-only для агентов.

### 2.1 Итог по раундам

| Раунд | Кто | Короткий вывод |
|---|---|---|
| 1 | **001** | Parity = побайтный дифференциал P0–P4 (паспорт пути → детерминизм → покадровый diff → 4 мутанта → краевые состояния). Решающий эксперимент: config-sweep 04 на 37 интервалах + синтетика + 9 контрольных окон (H1/H2). Профиль модели. **Ошибка:** утверждал, что видимая ref-линия 04 = V1 PitchEngine. |
| 2 | **002** | 6 ударов. **ВЕРДИКТ: ТРЕБУЕТ ПАТЧА.** Нет эталонной трассы как артефакта; окно зависит от `__pitchOwner` и DEV-гейта; нужен ε и held-out мутант; P4 без ожидаемых инвариантов; выборка 37 — только ошибки 04 (нет контроля «04 прав», 18 LOW, 7 DISAGREEMENT); H1/H2 без H0, порог 50% не обоснован, winner's curse; профиль модели выведен из 37 ошибок. |
| 3 | **001 (ревизия v2)** | Канон = offline-путь (`analyzeVocalsFrames`); live/bridge — non-canonical; parity = golden JSON в репо + один runtime + ε + 4 мутанта + ≥1 held-out; P4 = таблица инвариантов + реальная тишина; H0/H1/H2; n=30 (7 DISAGREEMENT вне знаменателя); baseline «выход=pYIN»; гейт «04 прав» вне 37 (якорь 228.76); предзаданная сетка; CI/LOO; профиль с LOW-долей и якорями. |
| 4 | **009** | **ВЕРДИКТ: ОТЛОЖЕНО.** Главный улов: Path A «offline pitch-core-v2» внутренне противоречив — видимая offline ref-линия 04 считается НЕ `pitch-core-v2`, а `detectFrameMidi`; `pitch-core-v2` — dev-live V2-адаптер (non-canonical). Parity доказывал бы путь, которого нет в каноне. |

### 2.2 Главный улов 009 (проверено 007 по коду)

- **Приоритет offline:** `useLivePitchFeed.ts:334,536` — `base = _offlineFrames.length>0 ? _offlineFrames : live`.
- **Offline путь:** `useLivePitchFeed.ts:379` → `analyzeVocalsFrames(url,{chunkSec:0.25})` → `upcoming-notes.ts:882`
  → `frameStream:650` (`frameSize=2048`, `hopSize=1024`) → `detectFrameMidi:204` (computeCmnd из `yin-core`).
- **Формат кадра:** `toOfflineFrames` (`useLivePitchFeed.ts:55-74`) использует **квантованный** `midi`
  (`f0Cents = midi*100`), `conf=1−depth`; `detectFrameMidi` отдаёт `midiF` (float) и `midi = Math.round(midiF)`
  (`upcoming-notes.ts:364-370`); `useLivePitchFeed` opts `{chunkSec:0.25}` → `evidencePass` no-op.
- **Sample rate:** `decodeVocals` (`upcoming-notes.ts:855-857`) → `OfflineAudioContext(..., opts.sampleRate ?? 48000)`;
  упакованный FLAC — 16 kHz → runner на 16k даст другое окно/тайминг. Для parity нужен вход 48k.
- **pitch-core-v2:** `pitch-core-v2.ts:122 processFrame`; `config.ts:10-31` (frameSize 2048, hop 512, lag 3,
  thetaWin 0.8, tolerance 0.10…); подключается только через `PitchEngineV2Adapter` (bridge dev-путь, `PitchVizBridge.tsx:389`);
  DEV-гейт: `createPitchEngine.ts:16` `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()`.
  В dev-сервере (:3000) DEV=true; в production build V2 выключен.
- **142.266** — есть в 37 (`AUDIO_SUPPORTED_EVENT`: Praat 82.13 / CREPE 82.11 vs pYIN 63.2, 02 82.17):
  аудио поддерживает 02, не 04. Как «якорь 04» не годится; валидный внешний якорь — **228.76** (вне 37).
- **Golden JSON** сейчас отсутствует (producer не задан).

### 2.3 Что предложил 009 (вариант, не предложенный сторонами)

Не доказывать parity для `pitch-core-v2` в Phase 3 вовсе: **заморозить сырой выход браузерного
`analyzeVocalsFrames` (48k, hop 1024) как эталон** и вести Phase 3 портом `detectFrameMidi/frameStream`;
`pitch-core-v2` тестировать отдельно как кандидата на замену (**Phase 3b**).

**Условия возврата (009):**
1. Переопределить объект Phase 3 (варианты A/B/C ниже).
2. Golden JSON снять НЕ runner'ом (приложить SHA + шапку: путь/owner/DEV/sr/frame/hop/opts).
3. Вычистить 142.266 из «внешнего гейта»; пересчитать знаменатель с учётом 8×1/2.
4. Сплит n=30 и якорей объявить до прогона.

---

## 3. Требуется решение: канон 04 (A / B / C)

| Вариант | Что канонизируем | Плюсы | Цена |
|---|---|---|---|
| **A** | Видимый offline ref: `analyzeVocalsFrames/detectFrameMidi` (48k, frame 2048, hop 1024, `midiF` до квантования; `toOfflineFrames` сейчас квантует `midi`) | то, что реально рисуется в продукте | нет V2/HMM; нужно решение по `midiF`/квантизации |
| **B** | V2 adapter `pitch-core-v2` (frame 2048, `hop=buf.length`; config hop 512 не участвует) | то, что рекомендовал CEO как Path A | live/dev/DEV-зависимость; в prod выключен; нужен producer golden браузером |
| **C** (рекомендация 009/006) | Эталон = A; `pitch-core-v2` — отдельный кандидат **Phase 3b** | не смешивает «доказать паритет» и «улучшить продукт»; сразу тюним видимую линию | два трека работ |

**Что нужно от OWNER:** назвать канон (A/B/C) и дать отдельный GO на Phase 3a.
**Что нужно от CEO:** подтвердить переопределение объекта Phase 3 (Path A в текущей формулировке
«offline pitch-core-v2» неисполним корректно), и решение по 48 kHz/golden producer'у.

---

## 4. Что НЕ делалось / границы

- Новых запусков трекеров, браузера, микрофона, синтетики после ревью CEO не было.
- Пересчёт R2-таблиц — document correction из уже имеющихся данных.
- Phase 1.4 sync-probe — НЕ запускался (не авторизован).
- Phase 4–5 — не трогали (DEFERRED).
- Код/конфиги/Git — не менялись.

---

## 5. Файлы и SHA

**Канон в репо:**
- `team-m/reports/006/02-VS-04-COMPARE/CEO-REVIEW-PACK-v3-2026-12-14/` — v3+R2 документы и `data/` (24 входа,
  v3 CSV, скрипт); `PHASE-1-ARTIFACTS/`.
- `team-m/reports/006/02-VS-04-COMPARE/PHASE-1-SOURCE05/` — исходные Phase 1 артефакты (репо).
- `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/` — `CHAIN-TRANSCRIPT.md`,
  `FACTS-007-VERIFIED.md`, `MODEL-SELF-PROFILE-006.md`, `SHA256SUMS.txt` + этот отчёт.
- `team-m/PACK-CEO-02-VS-AUDIO-REF-V3-R2-2026-12-14.zip` — R2-пакет (52 записи, 8 581 949 байт,
  SHA `463fbb210bd901b5caa637cf53722c1080ce517c16cb0d7ce5756a8699d0e286`).
- `C:\Users\nikit\Downloads\006-CEO-02-VS-AUDIO-REF-V3-R2-PACKAGE-2026-12-14.zip` (+ `-LATEST.txt`).

**Ключевые SHA:** выход v3-таблицы `cc9bccaac7dd9c13ecb68a887b2ae93c69d67100631b04c1bc885303e0074ac5`;
`vocals.mp3` `875b9275…`; 02-MIDI `87899302…`; 16k FLAC decode SHA `30e85f26…`.

---

## 6. Самооценка модели (006, DeepSeek V4.1 Flash 1214) — коротко

**Сильно:** инструментальная изобретательность (ffmpeg+stdlib → пиксельный разбор, калибровка 0.91 px;
pYIN/Praat/CREPE в изолированном uv), самопроверка и отзыв v1, SHA/детерминизм, честное раскрытие Phase 1.
**Слабо:** ориентационные допущения (connector top/bottom), семантическая инфляция («эталон», «±50 ms»),
дрейф доки↔код↔данные (25/24, `/home` в скрипте, устаревшие комментарии/шапки), малые выборки,
смешение расхождения и диагноза, недооценка канона продукта.
**Защита:** число = путь+правило+support; публиковать только воспроизводимое из ZIP; ≥2 независимых источника/OWNER;
враждебный проход до сдачи; раскрытие; сверка канона по коду до планирования.
Полный текст: `CHAIN-001-002-001-009-2026-12-14/MODEL-SELF-PROFILE-006.md`.

---

Вывод:
Цепочка 001→002→001→009 закрыла проектирование Phase 3 и вскрыла блокер: Path A «offline pitch-core-v2»
не совпадает с реальным каноном offline ref 04 (`analyzeVocalsFrames/detectFrameMidi`, 48k, hop 1024).
Вердикт 009 — ОТЛОЖЕНО; R2-коррекции (6) закрыты и упакованы.

Проверено:
канон-факты по коду (`useLivePitchFeed.ts:334,536,379`; `upcoming-notes.ts:655,364,855`, `toOfflineFrames:55-74`;
`createPitchEngine.ts:16`); R2 output SHA `cc9bccaa…`; INPUTS 24; zip SHA `463fbb21…`, 52 записи, testzip OK;
37 интервалов 29/1/7/0 (21 2/2 + 8 1/2); 19 октавных: 15 likely / 4 disagreement.

Риск:
все звенья цепочки — одна модель (коррелированные слепые зоны; нужен внешний контроль);
golden JSON для parity ещё не снят; 04-контур отсутствует; статусы PRELIMINARY; синхронизация не откалибрована.

Следующий шаг:
OWNER выбирает канон 04 (A/B/C; рекомендуется C) → отдельный GO на Phase 3a (parity для `detectFrameMidi/frameStream`,
48 kHz, golden JSON не runner'ом) → `pitch-core-v2` отдельно как кандидат Phase 3b.
