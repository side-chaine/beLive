# GWEN4-ARCH-02 · DATA CONTRACT · кадр, вердикт, время, Units

**Основание:** файл 01. Всё, что помечено «факт кода», проверено по SHA. Всё, что помечено «проекция», ещё должно быть внесено патчем.

## 0. Ответы квитанции, вшитые сюда

| вопрос | ответ |
|---|---|
| U03 | `HitVerdict = {zone, reason, devCents, statCents, n}`; `HitSample = {frame, targetCents}`; для 200 кадров — `hitTrack(samples, params)`, `hitAt` только для последнего элемента среза |
| U04 | `HitReason` — 13 значений: `ok, pending, gap, no-pitch, no-target, not-ref, unconfirmed, veto, low-conf, creak, aperiodic, octave, no-window` |
| U06 | `statCents` живёт в `HitVerdict` (медиана по причинному окну, `n` кадров), не в `Frame`; `devCents` — мгновенное `f0 − target`, центы, со знаком |
| U07 | `addressed = frame.f0Cents !== null && targetCents !== null`; для layerOn addressed = **5110** (4080 / 0.798434) |
| U08 | `tContent` — сэмплы контент-клока; units и окна зума — транспортный клок, `Meta.unitsClock = 'transport'`, конверсия `unitsToTransport` |
| U19 | разрыв комбо = любой кадр с `reason !== 'ok'` **или** вердикт ≠ `in`; новых порогов нет |
| U22 | комбо считает **ноты**, не кадры; источника границ нот в коде нет — блокер Ф3 |

## 1. Два такта времени — не смешивать

| контур | кадр | где живёт | назначение |
|---|---|---|---|
| offline / R3 | `hop = 1024`, `sr = 48000` → **21.3333 мс/кадр**, `fps = 46.875` | `R3LivePanel` metadata, offline-дампы, все 9191 кадров BTH | метрики, карты, стенд, фикстур |
| живой mic / R1b | `frameSamples = 2048`, `lag = 3`, `n−3` → **commit 149.333 мс** @48k | `clock-domain.ts` | опережение по референсу, не реакция на звук |

`captureHopSamples` в живом контуре = 2048. Если взять 1024 из офлайн-мета и подставить в живой расчёт — получится неверный commit. Исполнительский сдвиг никогда не вычитается: вычитаются только `output + input` (`contentCenterPlaybackOffset`).

**U08 — время строки плашки.** `Frame.tContent` — это сэмплы контент-клока. `ClockMap {tContent0, offsetSec, sr, fwd, inv}` переводит контент-клок в транспортный; `Meta.unitsClock = 'transport'` означает, что `Units` уже в секундах транспорта. `unitsToTransport` (`src/sandbox702/pitch/pitchviz.ts`, SHA `c3ef2bca…`) делает это явно. Активная строка плашки фильтруется по **транспортному** клоку, не по сырому `tContent`.

## 2. Кадр: что реально приходит

`src/components/pitchviz/contract.ts@Frame` (SHA `d09b4841…`):

`tContent, f0Cents, source, unconfirmed, conf, depth, rms, octUp, kStar, vetoReason, creak, residue, voiced?, acoustic?, analyzed?, needsVerdict?, octFolded?`

**В `Frame` нет** `reason`, `zone`, `statCents`, `keyMember`, `hz`, `cents`, `timestamps`. Поэтому любая подпись `verdictOf(f)` в твоём стенде пока работает с синтетической структурой.

Реальные типы `src/sandbox702/pitch/hit-signal.ts` (SHA `c7617ad7…`):

```ts
type Zone = 'in' | 'above' | 'below' | 'unclear'
type HitReason =
  | 'ok' | 'pending' | 'gap' | 'no-pitch' | 'no-target' | 'not-ref'
  | 'unconfirmed' | 'veto' | 'low-conf' | 'creak' | 'aperiodic' | 'octave' | 'no-window'

interface HitSample { frame: Frame; targetCents: number | null }
interface HitVerdict {
  zone: Zone
  reason: HitReason
  devCents: number | null   // мгновенное f0 − target, центы, со знаком
  statCents: number | null  // медиана по причинному окну, n кадров
  n: number
}
```

`targetCents = refMidi * 100`; `null` означает, что эталона нет. `statCents` — не `Frame` и не `devCents`: P2 в `card-params.ts` читает именно медиану `statCents`, поэтому подменять её мгновенным `devCents` нельзя.

## 3. Единый вердикт — проекция, которую нужно реализовать

Формула **обновлена решением 702** после квитанции:

```ts
function verdictOf(v) {
  if (v.reason !== 'ok') return 'unjudged'
  if (v.zone === 'unclear') return 'unjudged'   // нет зоны — нет вердикта
  if (v.zone === 'in') return 'in'
  return v.keyMember === true ? 'near' : 'off'
}
```

Почему `unclear` теперь `unjudged`: `ok` говорит, что кадр судится, но `unclear` говорит, что зона не определена. Красить слово в `near/off` по одному `keyMember`, когда неизвестно, где высота, — ложь. Это осознанное ужесточение, а не «новая трактовка движка»: `hit-signal.ts` не меняется, меняется только адаптер.

**`keyMember` в репо отсутствует.** Решение на Ф3: **`near` выключен**, все внезональные кадры при `ok` отдают `off`; `keyMember = null`. Включать `near` можно только после отдельного решения об источнике членства (кандидат — Кэмелот трека + 12-ячеечная хроматика, но это новая задача, не подарок в адаптере). Так Ф3 не врёт и не блокируется.

Правила адаптера:

- Не переписывай `hit-signal.ts` (`c7617ad7…`) и не меняй `Zone`.
- Новый модуль `src/sandbox702/pitch/verdict-adapter.ts@verdictOf, keyMemberOf, VerdictFrame`. `keyMemberOf` на Ф3 возвращает `null`.
- `near` никогда не красный; `off` никогда не зелёный и не синий; красный только `off` и `P0`.
- `unjudged` — отсутствие: ни подложки, ни подчёркивания, ни линии.
- Второй канал: `in → solid`, `near → dash`, `off → hatch`, `unjudged → absence`.

## 4. Замороженные числа и знаменатели

- `ZONE_ANCHOR_CENTS = 50`, `ZONE_IN_CENTS = 35.8`, `THETA_GAP_CORPUS_V2 = 14.17`.
- `THETA_GAP` объявлен, но в maths порога не участвует: авторитетна литеральная 35.8. Не «включай» 14.17 в условие.
- `depthMax = 0.5`, `octaveCents = 600`, causal window 7 кадров; гистерезис вход 35.8 / выход 50.
- `confirmFrames` берётся из `meta.draw.confirm` (в R3LivePanel = 2); `maxGapFrames` выводится из `gapBreakMs` (`GAP_MS=50`), а не зафиксирован как 1.
- 9191 кадров BTH; `octFixes=152`; `dtSec = 0.021`; 48 kHz ACCEPT через erratum `be8c923f…`.
- R2-линейки: `layerOff` judged 3674 / in 2727 / inShare 0.742243 / coverage 0.718982; `layerOn` judged 4080 / in 3020 / inShare 0.740196 / coverage 0.798434.
- **U07:** `addressed` — это `frame.f0Cents !== null && targetCents !== null` (`card-params.ts:39`); `rulers()` возвращает `addressed`, `judged`, `voiced`, `voicedNotJudged`, `heldNotJudged`. Для layerOn `addressed = 5110`; coverage = `judged / addressed = 4080 / 5110 = 0.798434`. Новый знаменатель не вводится.
- `holdover = 164` кадра (~3498.67 мс) существует только как комментарий. На реализованный счётчик опираться нельзя.
- `combo = 1500 мс бюджет / 5 точек / inShare 0.5 / reward 1200 мс` — в `src` не реализовано. **U22:** единица — нота, не кадр. Пять кадров = 106.7 мс, поэтому счёт по кадрам фармится мгновенно; источник границ нот в коде отсутствует.

## 5. Реальный фикстур вместо демо

Демо `T.measurements.demo` из твоего Ф2b — синтетика. Для Ф3 нужен **реальный фикстур**: 200 последовательных кадров из `window.__s702R1Dump.text()` (или офлайн R3-дампа BTH).

Сборка:

1. Взять срез `HitSample[]` на 200 кадров.
2. Прогнать `hitTrack(samples, params)` — не `hitAt` по одному кадру; `hitAt` валиден только для последнего элемента среза.
3. Сохранить `HitVerdict[]` рядом с кадрами; `keyMember` не выдумывать — `null`.

Формат:

```json
{
  "source": "r1b-live-dump | bth-offline",
  "sha256": "<SHA исходного дампа>",
  "cadence": { "hopSamples": 1024, "rate": 48000, "hopMs": 21.3333 },
  "frames": [
    {
      "tContent": 0,
      "f0Cents": 0,
      "depth": 0,
      "source": "ref | mic",
      "unconfirmed": false,
      "conf": 0,
      "reason": "ok",
      "zone": "in",
      "devCents": 0,
      "statCents": 0,
      "n": 7,
      "keyMember": null
    }
  ]
}
```

Правила:

- Не менее 200 кадров, минимум один переход `in → above → in` и один `reason !== 'ok'`.
- SHA дампа литеральный; паспорт фикстура снимается с того файла, который уходит в чат.
- Пока фикстур не принят 702, все гейты Ф3 считаются на демо и помечаются «стенд, не продукт».

## 6. Units и строчки — поправка к пакету

**Наша прежняя формулировка «Units отсутствуют» была неточной.** Факт кода:

- `src/components/pitchviz/contract.ts@Units` — `{ words: Span[]; phrases: Span[]; lines: Span[]; blocks: Span[] }`.
- `PitchVizData.units: Units | null`; `unitsToTransport` переводит спаны в секунды транспорта.
- `card-params.ts@phraseAccuracy` потребляет `units.phrases`; `PitchCanvas.tsx` проверяет `units.words.length`.
- Тип и потребители существуют. Открыт вопрос **наполнения** `words` реальными данными для наших текстов.

Поэтому вариант **А** — не «внешний JSON с нуля», а подключение существующего `Units.words`: спаны в секундах транспорта, проверка `end > start` и попадания в разметку. Пустой или бракованный `words` → деградация к варианту **Б**.

- lrclib даёт тайминг строк; VOC-сдвиг `offset = 0.770 s` (Papercut id `14431`) лечится `getLineTimeOffset`; известен off-by-one Chorus→Interlude на `i = 43`.
- Вариант **Б** — текущее слово по вердикту текущего кадра. Шаг авто-курсора `motion.xl × 2` — курсор стенда, не замер границ.
- Агрегации и процента попадания слова нет. «Проблемное слово» = `near` или `off`, без нового порога.

## 7. Что запрещено

Новые пороги в центах · новые знаменатели · подсветка по `zone !== 'unclear'` · цвет букв по вердикту · выдуманные границы слов · процент слова · смешивание hop 1024 и commit 2048 · опора на нереализованный holdover · счёт комбо по кадрам.

## 8. Смешанная синхронизация: слово / строка / нет

**Факт кода.** Синхронизация уже не бинарная «есть слова / нет слов». Она живёт **построчно**:

| якорь | SHA | что даёт |
|---|---|---|
| `src/sync/word-sync/types.ts@WordTiming, LineTiming, AlignmentResult, AlignmentMode` | `c7c1dfacbdcf0bd20dacc308c2654b40c588a2566d0357772002fe43ace10c8e` | `WordTiming {id, text, start, end, confidence?, rawLineIndex, contentLineIndex, wordIndex, charStart?, charEnd?}`; `LineTiming {rawLineIndex, contentLineIndex, text, start, end, confidence?, words, anchorTime?}`; `AlignmentMode = full | anchored | repair-window | word-timed`; `source = ai-aligner | lrclib` |
| `src/sync/word-sync/confidence.ts@shouldEnableWordHighlight, getConfidenceBand` | `de476a319d7feeea6a068634e80e5d733921605c08bd47c31e5c28c9cc5640f0` | `LOW_CONFIDENCE = 0.55`, `HIGH_CONFIDENCE = 0.8`; `shouldEnableWordHighlight(lineConfidence) = band !== 'low'`; отсутствие `confidence` = low → слова не подсвечиваются |
| `src/stores/wordSync.store.ts@hasUsableWordSyncForLine, getWordsForLine, getActiveWordForLine, getFillWordForLine, getLineTimeOffset` | `ceaf219ef3b33eb84c95a3f686aa8ffaf20bdad3ea3c4ccee83be7e222215ada` | `status: idle | ready | missing | loading | error`; `degraded`; `hasUsableWordSyncForLine` — **построчный** предикат; `getLineTimeOffset` — VOC-сдвиг |
| `src/sync/components/SyncLyrics.tsx@hasWordSync, getLineTimeOffset` | `0be3ec6cfeb577d4786750caee8c320e61f77a99ad5d133c06a42d27bfa716d6` | реальный потребитель: `hasWordSync = hasUsableWordSyncForLine(idx)`, при false `words = []`; `wordTime = currentTime - getLineTimeOffset(idx)` |

**Правило: способность — построчная, но не по одному селектору.**

`hasUsableWordSyncForLine` проверяет **только** `shouldEnableWordHighlight(line.confidence)` и **не** проверяет `words.length`. Эффективное условие `word` собирается из трёх мест:

```ts
const wordSyncForLine =
  line.words.length > 0 && shouldEnableWordHighlight(line.confidence)
```

`getActiveWordForLine` и `getFillWordForLine` дополнительно проверяют `line.words.length`; `SyncLyrics` берёт `hasWordSync` и только потом `words`. **Нельзя** вызывать один `hasUsableWordSyncForLine` как готовый word-флаг: line-only строка с `confidence = 0.75` пройдёт его и получит word-режим.

Три режима строки:

| режим | условие | что можно показывать |
|---|---|---|
| `word` | `words.length > 0` и `shouldEnableWordHighlight(confidence)` | пословную подложку и подчёркивание; текущее слово живое, прошедшие заморожены на кадре-якоре |
| `line` | есть `start/end` строки, но слов нет или confidence low | **подсветка всей строки** (active-line styling), не отдельных слов; `data-sync="line"`; без `data-w` с вердиктом |
| `none` | нет ни слов, ни тайминга строки | статический текст; никакой подсветки |

**Запрещено:**

- Выводить `line`-режим как `word`: нельзя красить отдельные слова, если их границ нет.
- Интерполировать границы слов из длительности строки, делить строку по числу слов или по символам.
- Повышать `line` до `word` по глобальному флагу трека: low-confidence строка остаётся `line`, даже если остальной трек `word`.
- Считать «процент слова» или новый знаменатель для строчного режима.
- Смешивать `WordTiming.start/end` (секунды сырой аудио-базы) с `tContent` или транспортным клоком без `getLineTimeOffset` и `unitsToTransport`.

**Смешанный трек** — норма, а не деградация: в одном треке часть строк `word`, часть `line`, часть `none`. Интерфейс обязан показывать режим каждой строки, а не среднее по треку.

## 9. Уточнения SyncWord · LRCLIB и реальный корпус

**LRCLIB-адаптер** — `src/services/lrclib-word-alignment.service.ts` SHA `47fc5eeddc2c301ca7a577f7736e199ba3e1adb4170e61dfe9ecdd0b540e0a67`:

- `fetchLrclibWordAlignment`: `GET https://lrclib.net/api/get?...`, timeout 15 s; вход только при `hasWordSync` и строковом `lyricsfile`; иначе `null`.
- Артефакт: `source: 'lrclib'`, `provider: 'lrclib-word-timed'`, `providerVersion: 'lrclib-id:<id>'`, `mode: 'word-timed'`, `audioSource` по умолчанию `'vocal-stem'`.
- `parseLyricsfile`: YAML-подмножество `text / start_ms / end_ms`; `ms → s`; если у слова нет `end_ms`, берётся старт следующего слова или конец строки; строки без слов **отфильтровываются**.
- `buildAlignedLines`: DP мапит lrclib-строки на display-строки (Papercut 57 → 61), токены берутся из display-текста, тайминг **наследуется** от ближайшего lrclib-слова; `shift(t) = max(0, round(t − offset, 3))`; `offset` из `VITE_LRCLIB_OFFSET_SEC` или `opts.offsetSec`.
- **`confidence: 1` у LRCLIB — это trust flag, не оценка и не замер.** Все LRCLIB-строки проходят `shouldEnableWordHighlight(1)`, поэтому проверка `words.length > 0` обязательна. Если нужен настоящий confidence — его сейчас неоткуда взять.
- Это **наследование тайминга**, не интерполяция новых границ: плашка не должна добавлять свои границы слов.

**Корпус.** `research/artifacts/packA-real-alignment-mms-real.json` SHA `25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a`:

- В live-репо 7 alignment-артефактов: **7 word-bearing, 0 line-only, 0 без синхронизации**. Это счёт артефактов, не загруженных треков.
- Старые 28 word / 4 line-only / 4 none — **не перепроверены**; исходный coverage-файл не найден.
- Продукт при этом обязан жить в мире, где большинство треков line-only; repo-артефакты этого не отражают. Не выводить распределение продукта из 7 файлов.

**Типы и режимы:**

- `AlignmentMode` ровно `full | anchored | repair-window | word-timed`; `word/line/none` — это UI-состояния строки, не значения `AlignmentMode`.
- `LineTiming.start/end: number | null`; `WordTiming.start/end: number` — всегда числа. `null` у строки не запрещает слова: селекторы работают от `words`.
- `LineTiming.confidence` — confidence строки; confidence слова в гейте не участвует.

**Line-only рекомендация SyncWord:** **(б) подсветка всей строки**, потому что active-line styling уже есть в `SyncLyrics`; gutter-маркер потребовал бы второго источника правды, «ничего кроме текста» теряет line-тайминг. Плашка принимает (б): `data-sync="line"`, подсветка контейнера строки, ни одного `data-w` с вердиктом.

**Тесты и ветка:** word-sync 48/48; полный `vitest` 2015 passed / 3 failed (notify-bridge ×2, lrc-version-consensus ×1); `tsc --noEmit` 0. Канон identity 296/761 для этой ветки устарел.

**Off-by-one `i=43`:** не исправлен; зона Гвен/806, не word-sync. `getBlockTypeForLine` читает `ld.textBlocks`, цикл `textBlocks → blockType → markers → blocks` сохраняет плохой вход.

**Новые открытые:** U28 — настоящий per-line/per-word confidence вместо константы 1; U29 — реальный LRCLIB-артефакт как фикстура (сейчас только MMS-дериваты); U30 — канонический корпус для цифр (repo / IndexedDB / LP-каталог).
