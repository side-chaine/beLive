# 702 → Гвен4 · SyncWord выжимка · 2026-12-04

Источник: live-репо `/home/nikit/projects/beLive`, ветка `pitch-a8-sandbox`, HEAD `ea858cd35477e8e9ad6a9105e0789ab2f5d9018d`.
SHA ниже — полный SHA-256 файла, не коммита. Дампов кода, ZIP, секретов, аудио и полных текстов нет.
Пометки: **факт кода** — прочитано в файле; **замер** — выполненная команда; **гипотеза** — рекомендация; **не проверял** — нет доказательства в этом проходе.

---

## 1. Уровни синхронизации

- `src/sync/word-sync/confidence.ts@shouldEnableWordHighlight` | `de476a319d7feeea6a068634e80e5d733921605c08bd47c31e5c28c9cc5640f0` | **факт кода**
  1. `LOW_CONFIDENCE = 0.55`, `HIGH_CONFIDENCE = 0.8`, band = low/medium/high.
  2. `value == null` или `< 0.55` → low → подсветка слов выключена.
  3. `0.55..0.799…` → medium → подсветка включена; `>= 0.8` → high → включена.
  4. Проверка идёт по confidence **строки**; confidence слова в гейте не участвует.
  5. Утверждение «LOW 0.55 / HIGH 0.8 / отсутствие confidence = low → слов нет» — подтверждено.

- `src/stores/wordSync.store.ts@hasUsableWordSyncForLine` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | **факт кода**
  1. Селектор проверяет только: строка найдена + `shouldEnableWordHighlight(line.confidence)`.
  2. `line.words.length > 0` **внутри этого селектора нет** — утверждение из брифа неточно буквально.
  3. Эффективное условие подсветки = `words.length > 0 && confidence не low`, но оно собрано из трёх мест: `hasUsable…`, `getActive/GetFill` и `SyncLyrics`.
  4. `getActiveWordForLine` и `getFillWordForLine` уже проверяют `line.words.length` и возвращают `null` при пустом массиве.
  5. Для Гвен4 безопасно считать правило «построчно, не по треку», но не приписывать его одному селектору.

- `src/sync/word-sync/types.ts@AlignmentMode` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | **факт кода**
  1. Тип ровно: `full | anchored | repair-window | word-timed`. Пятого/четвёртого режима `word`/`line`/`none` в типе нет.
  2. `word`/`line`/`none` — это состояния UI/фолбэка, не значения `AlignmentMode`.
  3. LRCLIB пишет `mode: 'word-timed'`; MMS-артефакты в репо пишут `anchored` или `line-windowed` (последнее — вне union, где-то в старых JSON).
  4. `repair-window` — режим точечного ремонта окна; `full` — полная выравниваемая область.
  5. Гвен4 не должна вводить свой «режим» — нужно читать `mode` и per-line `words/confidence`.

- `src/sync/word-sync/types.ts@LineTiming` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | **факт кода**
  1. `LineTiming.start/end: number | null`; `WordTiming.start/end: number` — всегда числа.
  2. `null` означает отсутствие тайминга строки, но не запрещает слова: селекторы работают от `words`.
  3. В LRCLIB-ветке `start/end` строки всегда заполняются из первого/последнего слова.
  4. В цитируемых селекторах (`wordSync.store.ts`, `SyncLyrics.tsx`) `null` отдельно не обрабатывается — слова всё равно выбираются по `words`.
  5. Другие потребители `LineTiming.start/end` в этом проходе **не проверял**.

---

## 2. LRCLIB и слова

- `src/services/lrclib-word-alignment.service.ts@fetchLrclibWordAlignment` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | **факт кода**
  1. Запрос `GET https://lrclib.net/api/get?artist_name=…&track_name=…[&duration=…]`, timeout 15 s по умолчанию.
  2. Вход только если `data.hasWordSync` и `typeof data.lyricsfile === 'string'`; иначе `null`.
  3. Артефакт: `source: 'lrclib'`, `provider: 'lrclib-word-timed'`, `providerVersion: 'lrclib-id:<id>'`, `mode: 'word-timed'`.
  4. `audioSource` берётся из opts, по умолчанию `'vocal-stem'`; `lyricsHash` считается по `hashSourceLyrics || lyrics || plainLyrics`.
  5. Любая ошибка фетча/парсинга → `null`; загрузка трека не ломается.

- `src/services/lrclib-word-alignment.service.ts@parseLyricsfile` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | **факт кода**
  1. Парсит подмножество YAML: `- text:` строки, вложенные `- text:` слова, `start_ms` / `end_ms`.
  2. `ms → s`: делит на 1000; это уже аудио-база в секундах, транспортный конвертер — не «новые» секунды.
  3. Если у слова нет `end_ms`,	end = `start` следующего слова или `end` строки.
  4. Строки без слов отфильтровываются (`l.words.length > 0 && Number.isFinite(l.start)`).
  5. Это объясняет инструментальные/пустые строки: в word-timed артефакте их просто нет.

- `src/services/lrclib-word-alignment.service.ts@buildAlignedLines` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | **факт кода**
  1. DP по тексту мапит lrclib-строки на display-строки (Papercut: 57 → 61), `REUSE = 0.12`, порог сходства `0.34`.
  2. Токены берутся из **display-текста**, тайминг наследуется от ближайшего lrclib-слова.
  3. `shift(t) = max(0, round(t - offset, 3))`; offset из `VITE_LRCLIB_OFFSET_SEC` или `opts.offsetSec`.
  4. `confidence` строки и слова выставляется константой `1`.
  5. Важно для Гвен4: это **наследование тайминга**, не интерполяция новых границ.

- `src/services/lrclib-word-alignment.service.ts@confidence` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | **факт кода**
  1. `confidence: 1` проставлен для каждой строки и каждого слова LRCLIB-артефакта.
  2. Это **не внешняя оценка**, **не эвристика** и **не замер** — это флаг доверия провайдеру.
  3. Гейт `shouldEnableWordHighlight(1)` всегда проходит → все LRCLIB-строки считаются word-доступными.
  4. Per-word confidence в UI-гейте не используется; в `word-start`/`word-progress` он простоtransferится в metadata.
  5. Если Гвен4 хочет «настоящий» confidence — его сейчас неоткуда взять; это открытый вопрос.

- `research/artifacts/packA-real-alignment-mms-real.json@lines` | `25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a` | **замер**
  1. Методика: все `research/**/*.json` с массивом `lines`; классификация по `words.length` и `mode`.
  2. В live-репо найдено 7 извлечённых alignment-артефактов: **7 word-bearing, 0 line-only, 0 без синхронизации**.
  3. Состав: 3 × `mms-workbench` / `line-windowed`, 4 × `mms_fa` или `stable_whisper` / `anchored`.
  4. Это счёт **артефактов в репозитории**, не счёт загруженных треков в IndexedDB/проде.
  5. Счёт по каталогу из прошлого аудита — **28 word / 4 LRC-only / 4 none** на 36 отсутствовавших LP-треков; здесь не перепроверял.

- `research/artifacts/LP-COVERAGE-2026-11-27.md@lrclib` | `НЕТ ФАЙЛА` | **не проверял**
  1. Исходный отчёт coverage в live-репо и в Загрузках этим проходом не найден.
  2. Цифры 28/4/4 пришли из предыдущей сессии и должны считаться неподтверждёнными.
  3. Для Гвен4 порядок цифр годен: word ≫ line-only > none.
  4. Перед включением в контракт плашки нужно пересчитать по актуальному каталогу.
  5. Никакой full-text отчёт сюда не включён.

- `src/services/lrclib-word-alignment.service.ts@textTokens` | `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67` | **факт кода**
  1. Similarity режет everything кроме `[a-z0-9'\s]`; RTL и не-латиница в маппинге не поддержаны.
  2. Пунктуация вычищается только для сравнения; в `WordTiming.text` остаётся display-текст.
  3. Повторы обрабатываются счётчиком токенов + `REUSE` в DP, но дубликаты слов остаются дубликатами.
  4. Переводов в `AlignmentResult` поля нет — только `language` на уровне трека.
  5. Строки без слов в LRCLIB-ветке отбрасываются парсером, а не превращаются в line-only.

---

## 3. Реальные примеры

Все три — дериваты реального файла `research/artifacts/packA-real-alignment-mms-real.json` (SHA ниже). Тексты заменены на `L0/L1/L2` и `w0_0…`; числа и estructura полей сохранены. Это не выдуманная схема.

- `research/artifacts/packA-real-alignment-mms-real.json@lines[0..1]` | `25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a` | **факт кода / санитизированный дериват**
  1. Чисто word-timed: каждая строка имеет `words[]`, confidence строки = 1.
  2. `mode: 'anchored'` — это MMS, не LRCLIB; LRCLIB отличается только `source/provider/providerVersion/mode`.
  3. `start/end` слова — секунды аудио-базы; `rawLineIndex/contentLineIndex` совпадают.
  4. `audioSource: 'vocal-stem'`; `lyricsHash` подменён на `fnv1a:SANITIZED`.
  5. Годится как фикстура для проверки word-ветки рендера.

```json
{"source":"ai-aligner","version":1,"lyricsHash":"fnv1a:SANITIZED","audioSource":"vocal-stem","provider":"mms_fa","providerVersion":"torchaudio-2.7.0+cpu-MMS_FA","mode":"anchored","lines":[{"rawLineIndex":0,"contentLineIndex":0,"text":"L0","start":20.107,"end":24.819,"confidence":1.0,"words":[{"id":"w0-0","text":"w0_0","start":20.107,"end":21.19,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":0},{"id":"w0-1","text":"w0_1","start":21.27,"end":22.353,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":1},{"id":"w0-2","text":"w0_2","start":22.814,"end":23.075,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":2},{"id":"w0-3","text":"w0_3","start":23.175,"end":23.937,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":3},{"id":"w0-4","text":"w0_4","start":23.997,"end":24.077,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":4},{"id":"w0-5","text":"w0_5","start":24.157,"end":24.819,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":5}]},{"rawLineIndex":1,"contentLineIndex":1,"text":"L1","start":25.32,"end":28.371,"confidence":1.0,"words":[{"id":"w1-0","text":"w1_0","start":25.32,"end":25.401,"confidence":1.0,"rawLineIndex":1,"contentLineIndex":1,"wordIndex":0},{"id":"w1-1","text":"w1_1","start":25.481,"end":25.902,"confidence":1.0,"rawLineIndex":1,"contentLineIndex":1,"wordIndex":1},{"id":"w1-2","text":"w1_2","start":25.942,"end":26.063,"confidence":1.0,"rawLineIndex":1,"contentLineIndex":1,"wordIndex":2},{"id":"w1-3","text":"w1_3","start":26.484,"end":27.026,"confidence":1.0,"rawLineIndex":1,"contentLineIndex":1,"wordIndex":3},{"id":"w1-4","text":"w1_4","start":27.066,"end":28.371,"confidence":1.0,"rawLineIndex":1,"contentLineIndex":1,"wordIndex":4}]}]}
```

- `research/artifacts/packA-real-alignment-mms-real.json@lines[]-derivative-lineonly` | `25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a` | **дериват / гипотеза**
  1. Line-only: `words: []`, но `start/end` строки остались от реального артефакта.
  2. `confidence: 0.75` (>=0.55), значит `hasUsableWordSyncForLine` вернёт true — ловушка!
  3. UI всё равно упадёт на `words.length > 0` и покажет plain line.
  4. Это показывает, почему плашке нельзя верить одному `hasUsable…` без `words`.
  5. В live-репо **реального** line-only AlignmentResult не найдено — это дериват, помечен честно.

```json
{"source":"ai-aligner","version":1,"lyricsHash":"fnv1a:SANITIZED","audioSource":"vocal-stem","provider":"mms_fa","providerVersion":"torchaudio-2.7.0+cpu-MMS_FA","mode":"anchored","lines":[{"rawLineIndex":0,"contentLineIndex":0,"text":"L0","start":20.107,"end":24.819,"confidence":0.75,"words":[]},{"rawLineIndex":1,"contentLineIndex":1,"text":"L1","start":25.32,"end":28.371,"confidence":0.75,"words":[]}]}
```

- `research/artifacts/packA-real-alignment-mms-real.json@lines[]-derivative-mixed` | `25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a` | **дериват / гипотеза**
  1. Строка 0 — word (0.92 + words), строка 1 — line-only (0.72, words пусто), строка 2 — **тоже line** (0.40, words пусто, тайминги строки заполнены).
  2. `mode` остаётся `anchored` на уровне всего трека — mixed живёт только в строках.
  3. `word-start` не родится для строк 1–2: detector дополнительно требует `ws.status === 'ready'`.
  4. Line-триггеры продолжают идти для всех трёх строк.
  5. Это целевой контракт для плашки: один трек, три разных поведения строки.

**Erratum 702 (r7, 08:57):** прежняя подпись «строка 2 — none» неверна. По формуле `words.length > 0 && shouldEnableWordHighlight(confidence)` при пустых `words` и заполненных `start/end` строка даёт `line` независимо от confidence — низкий confidence переводит строку в `line`, а не в `none`. В этом деривате свидетеля `none` **нет**: чтобы получить `none`, нужна строка с `start === null || end === null`. Для гейта C-G1 (три режима на одном треке) в mixed-фикстур добавляется четвёртая строка с нулевым таймингом строки; это изменение фикстура, а не контракта.

```json
{"source":"ai-aligner","version":1,"lyricsHash":"fnv1a:SANITIZED","audioSource":"vocal-stem","provider":"mms_fa","providerVersion":"torchaudio-2.7.0+cpu-MMS_FA","mode":"anchored","lines":[{"rawLineIndex":0,"contentLineIndex":0,"text":"L0","start":20.107,"end":24.819,"confidence":0.92,"words":[{"id":"w0-0","text":"w0_0","start":20.107,"end":21.19,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":0},{"id":"w0-1","text":"w0_1","start":21.27,"end":22.353,"confidence":1.0,"rawLineIndex":0,"contentLineIndex":0,"wordIndex":1}]},{"rawLineIndex":1,"contentLineIndex":1,"text":"L1","start":25.32,"end":28.371,"confidence":0.72,"words":[]},{"rawLineIndex":2,"contentLineIndex":2,"text":"L2","start":29.716,"end":34.294,"confidence":0.4,"words":[]}]}
```

---

## 4. Fallback и edge cases

- `src/stores/wordSync.store.ts@getWordsForLine` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | **факт кода**
  1. Л lives в `src/stores/wordSync.store.ts`, строки 81–84.
  2. `getLineTiming()` ищет по `rawLineIndex`; нет строки/нет `alignmentData` → `[]`.
  3. `hasUsableWordSyncForLine` — строки 86–90; `getActiveWordForLine` — 93–111; `getFillWordForLine` — 116–132; `getLineTimeOffset` — 139–152.
  4. `getActiveWordForLine` добавляет lookahead `+0.18 s`; `getFillWordForLine` — без lookahead, с hold `0.16 s`.
  5. Отдельных селекторов больше нет: `src/sync/selectors/word-selectors.ts` — только обёртки.

- `src/sync/selectors/word-selectors.ts@hasUsableWordSync` | `85aa60b6ac386aa0a48e6393830c52811726a82c9bb5c8ecc71cf03dea8897cc` | **факт кода**
  1. Четыре функции: `hasUsableWordSync`, `getActiveWord`, `getFillWord`, `getWordsForLine`.
  2. Все делают `useWordSyncStore.getState().<method>(...)` — никакой своей логики.
  3. `status` в селекторах не проверяется; это делает detector (`ws.status === 'ready'`).
  4. `SyncLyrics` тоже не проверяет `status`, но проверяет `words.length > 0`.
  5. Плашке безопаснее повторить именно комбинацию detector + SyncLyrics.

- `src/stores/wordSync.store.ts@getLineTimeOffset` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | **факт кода**
  1. `delta = marker.time - line.words[0].start`; маркеры `M2` игнорируются.
  2. Принимается только `|delta| <= 3`; иначе `0`.
  3. Papercut `+0.770 s` зафиксирован в комментарии и в тесте `word-line.detector.timebase.test.ts`.
  4. Другие треки и исключения в этом проходе **не проверял**.
  5. Артефакт не мутируется: нормализуется только query-time.

- `src/utils/markerUtils.ts@getBlockTypeForLine` | `d00d9e3182aaf45c7becf7621535e38add26e73d6ec55abc2f8afeb3d1b95c9c` | **факт кода**
  1. Off-by-one Chorus→Interlude **в этой ветке не исправлен**.
  2. `getBlockTypeForLine()` читает `ld.textBlocks`; если `i=43` уже в Interlude, он честно вернёт `interlude`.
  3. Исправление лежит на входе в `textBlocks` (зона Гвен/806), не в word-sync.
  4. Якоря: `legacyHost.ts@addMarker` (assign `blockType`), `legacyHost.ts@setMarkers` → `_buildBlocksFromMarkers`, этой же строкой.
  5. Теста именно на `i=43 / Papercut / beneath my skin` не нашёл; c36-тесты про другие швы.

- `src/boot/legacyHost.ts@addMarker` | `df8fdd08fcbc490ef92c36991ade37a9bdd9853a50731edcf9a7d825458f55c7` | **факт кода**
  1. Строка 119: `const blockType = mm._getBlockTypeForLine(lineIndex)`.
  2. Строка 58–61: `_getBlockTypeForLine` = `getBlockTypeForLine(lineIndex, ld?.textBlocks || [])`.
  3. Строка 104: если блоков нет, `_buildBlocksFromMarkers` синтезирует `ld.textBlocks` из маркеров.
  4. Получается цикл `textBlocks → blockType → markers → blocks`; плохой вход сохраняется.
  5. SWpatch #5 отменён — это не наша зона.

- `src/sync/word-sync/services/ai-lyrics-sync.service.ts@prepareWordSyncLayer` | `807082424e993fd44fb682d73202e1291dd70884b353810ef9c0b481a04f3eb9` | **факт кода**
  1. `PrepareWordSyncResult.status`: `ready | missing | stale-lyrics | stale-audio | stale-source | stale-provider`.
  2. `error` как status здесь **не существует**; `degraded` — отдельный boolean, и только для RTF-источника.
  3. Неудачный verdict → `alignmentData: null`, но `lineMap` и `lyricsHash` возвращаются.
  4. Store при этом получает `status: 'missing'` или `'idle'`; `'loading'/'error'` в типе есть, но здесь не выставляются.
  5. Слова пустые, строки остаются — именно этот fallback видит плашка.

- `src/sync/components/SyncLyrics.tsx@lines.map` | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` | **факт кода**
  1. Строки 151–157: `hasWordSync`, `words`, `wordTime = currentTime - getLineTimeOffset(idx)`.
  2. Строки 202–224: word-spans только если `isActive && hasWordSync && words.length > 0`; иначе `line`.
  3. UI-фолбэк = обычный текст строки + active-стиль (цвет, opacity, font-size 36/28, textShadow).
  4. Gutter-маркера и отдельной «подсветки всей строки» как элемента здесь нет — active-line styling уже и есть подсветка.
  5. `status` не читается; при `missing/error/degraded` просто нет word-слоя.

- `src/triggers/detectors/word-line.detector.ts@tick` | `b5a370bf240ce73e94ace38123d4fb33414292fabb13e6b3382cad11e5b839a3` | **факт кода**
  1. `line-start/line-active/line-end` эмитятся для всех строк независимо от word-sync.
  2. Word-события — только при `ws.status === 'ready' && ws.hasUsableWordSyncForLine(lineIndex)`.
  3. Query-time нормализуется: `t = time - ws.getLineTimeOffset(lineIndex)`.
  4. Пересчёта таймингов нет; ни одна граница слова не интерполируется.
  5. Построчно смешивать word/line можно, но только если bases уже приведены к одному времени.

---

## 5. Интеграция и границы

- `src/sync/word-sync/types.ts@AlignmentResult` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | **факт кода**
  1. Роль: контракт артефакта, который идёт в IDB и в стор.
  2. Обязательные поля: `source`, `version: 1`, `lyricsHash`, `audioSource`, `lines`.
  3. Опциональные: `trackId`, `language`, `audioHash`, `provider`, `providerVersion`, `mode`, `separators`.
  4. `status` и `confidence` трека в типе **отсутствуют** — confidence только у строки/слова.
  5. Читать можно; править без GO нельзя (общий контракт, не зона плашки).

- `src/sync/word-sync/confidence.ts@getConfidenceBand` | `de476a319d7feeea6a068634e80e5d733921605c08bd47c31e5c28c9cc5640f0` | **факт кода**
  1. Роль: единственный порог между low/medium/high.
  2. 0.55 и 0.8 — константы; third state `medium` значит «разрешить, но кандидат на repair».
  3. `shouldEnableWordHighlight` = `band !== 'low'`; `isRepairCandidate` = `band === 'medium'`.
  4. Плашке не нужно próprio порог в центах — порог уже здесь.
  5. Читать можно, менять пороги без GO нельзя.

- `src/stores/wordSync.store.ts@useWordSyncStore` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | **факт кода**
  1. Роль: единый runtime-источник word-слоя и всех селекторов.
  2. Держит `alignmentData`, `status`, `degraded`, `lineMap`, `lyricsHash`, `audioSource`.
  3. `MIN_WORD_VISIBLE_SEC = 0.16` — только display-hold, исходные `WordTiming` не меняются.
  4. `getLineTimeOffset` читает `useMarkersStore` — связь с VOC-сдвигом.
  5. Читать можно; писать в стор из плашки без GO нельзя.

- `src/sync/components/SyncLyrics.tsx@SyncLyrics` | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` | **факт кода**
  1. Роль: живой референс рендера words + fallback.
  2. Использует локальный `getHoldWordForLine` с `+0.18 / ±0.03`, зеркалящий стор.
  3. debug-оверлей показывает `ws`, `align`, `activeWord`, но в витрину не идёт.
  4. Отсюда честный ответ на Q-выбор: active-line styling уже работает как whole-line highlight.
  5. Копировать код в Билли нельзя; можно только повторить контракт выбора.

- `src/sync/word-sync/services/ai-lyrics-sync.service.ts@prepareWordSyncLayer` | `807082424e993fd44fb682d73202e1291dd70884b353810ef9c0b481a04f3eb9` | **факт кода**
  1. Роль: гидрация кеша в стор и вы verdict'а.
  2. Hash берётся от `hashSourceLyrics`, а не от cleansed display lyrics.
  3. `getAlignmentCacheVerdict` отклоняет `provider === 'mock'`, `stale-lyrics/source/audio`.
  4. При отказе — `alignmentData: null`, но `lineMap` остаётся.
  5. Это не зона плашки и не FROZEN, но менять без GO нельзя.

- `src/sync/selectors/word-selectors.ts@hasUsableWordSync` | `85aa60b6ac386aa0a48e6393830c52811726a82c9bb5c8ecc71cf03dea8897cc` | **факт кода**
  1. Роль: тонкие обёртки над стором для RehearsalLyrics и плашки.
  2. Четыре функции, без какой-либо фильтрации по статусу.
  3. Гвен4 может читать их как спецификацию вызовов.
  4. Нельзя добавлять туда «глобальный word-флаг» — флага нет.
  5. Можно расширять только по отдельному GO.

- `src/services/__tests__/lrclib-word-alignment.service.test.ts@regression` | `a3d1e5425f3a895607c298294b1b3795ebb6c3b72100199888ef8133849a16ba` | **замер**
  1. Команда: `npx vitest run` на 5 таргетных файлов → **5 файлов / 48 тестов, 0 падений**.
  2. Полный `npx vitest run` → **2015 passed / 3 failed (2018 total)**, 185 файлов passed / 2 failed.
  3. Падения не word-sync: `notify-bridge.test.ts` ×2 (тайминг) и `lrc-version-consensus.test.ts` ×1 (сеть/версии).
  4. `npx tsc --noEmit` → `EXIT=0`, `error TS` = 0.
  5. Канон из identity (`296 ошибок / 761 тест`) для этой ветки **устарел**; актуально 0 / 2015+3.

- `src/sync/word-sync/types.ts@WordTiming` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | **факт кода / гипотеза**
  1. Согласен: не интерполировать границы слов — в коде интерполяции нет.
  2. Согласен: не делить строку «по числу слов» как новый тайминг; наш DP только наследует ближайший.
  3. Согласен: не повышать line до word по глобальному флагу — флага нет и быть не должно.
  4. Согласен: не смешивать `WordTiming` с `tContent`/транспортом без конверсии базы.
  5. Единственная оговорка: `getLineTimeOffset` уже делает конверсию VOC-базы — плашке нужно либо её вызвать, либо получить нормализованное время.

- `src/sync/components/SyncLyrics.tsx@line-fallback-recommendation` | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` | **гипотеза**
  1. Выбираю **(б) подсветку всей строки** для line-only.
  2. Обоснование: это уже есть в `SyncLyrics` через active-line color/opacity/size — новая логика не нужна.
  3. Вариант (а) gutter-маркер требует второго источника правды из `markers.store` и block-color; риск рассинхрона.
  4. Вариант (в) «ничего, кроме текста» теряет существующий line-level тайминг.
  5. Без нового порога в центах: просто используем `activeLineIndex` и `line.confidence`.

---

## Открытые вопросы

1. Кто владелец фикса `i=43` Chorus→Interlude: Гвен4 или 806? SW выведен, патч #5 отменён.
2. Нужен ли настоящий per-line/per-word confidence вместо константы `1` у LRCLIB?
3. Добавить ли `words.length > 0` прямо в `hasUsableWordSyncForLine`, чтобы убрать расхождение с UI?
4. Что считать каноническим корпусом для цифр: repo-артефакты, IndexedDB или каталог LP?
5. Откуда Билли возьмёт VOC-базу: `getLineTimeOffset` или нормализованное время от ядра?
6. Как плашке представлять mixed-артефакт, если `mode` на уровне трека один, а строки разные?
7. Бывают ли реальные артефакты с `LineTiming.start/end = null`? В этом проходе не нашёл.
8. Нужно ли явно документировать DP-наследование тайминга как «не интерполяция» в контракте Гвен4?
9. Кто принимает финальный выбор fallback для line-only — я рекомендую (б), но решение за Никитой/Гвен4.
10. Нужен ли сохранённый реальный LRCLIB-артефакт как фикстура? Сейчас фикстуры — MMS-дериваты.

**Главный риск смешанной синхронизации:** артефакт помечен как word-timed на уровне трека, но отдельные строки имеют пустые `words`, разные confidence и разные временные базы; плашка может показать word-подсветку по сырому времени там, где маркер уже сдвинут VOC, или посчитать line-only строку word-доступной только по `confidence >= 0.55`. Второй независимый риск — дефект block-границы `i=43`, который лежит вне word-sync и уже подтверждён на проде.
