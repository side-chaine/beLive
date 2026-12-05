# 702-MP002-P0-RUNTIME-PROBE

**Режим:** READ-ONLY · zero code changes · оператор не запущен · AudioWorklet не изменён · MP-001 не изменён · GO на runtime patch не выдан
**Дата:** 2026-12-05 · **Основание:** `GPT_11 / CEO → 702 · MP-002 · P0 RUNTIME CLOCK PROBE` (A–G)
**Репозиторий:** HEAD `f8f33c357d8055f52797c6b3b4123863d9594c33`, ветка `pitch-a8-sandbox`, 431 строка `git status`, SHA статуса `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`. Не тронут.

**Что реально удалось снять в рантайме, а что нет — сразу, чтобы не было иллюзий.**

| | Статус |
|---|---|
| Dev-сервер найден и живой | **да** — `http://localhost:3000/beLive/`, Vite (`@vite/client`, `/src/main`), DEV |
| Приложение загружается, `AudioContext` работает | **да** — 48 000 Гц, `state=running`, `currentTime` идёт |
| Питич-путь (мост → микрофон → ворклет) | **нет** — мост не монтируется: свежий профиль не аутентифицирован, `surface === 'welcome'` → `WelcomePage` |
| Транспорт идёт (для slope) | **нет** — `transport.state = 'idle'`, трека нет, `currentTime = 0` |

Поэтому A и B — `PARTIALLY CONFIRMED` (формулы и реализация подтверждены по источнику, числа — `NOT AVAILABLE`), C — `PARTIALLY CONFIRMED` (четыре реальные пары часов текущей сборки сняты), D — `CONFIRMED` по формуле часов, E/F — `CONFIRMED` по источнику.

Точные выражения для консоли, чтобы Никита снял остаток, — в G.3.

---

## A · P-1 — BLOCK STAMP PROBE

**Статус: PARTIALLY CONFIRMED.** Реализация и определения — подтверждены. `{ok, firstBadIndex, monotonic}` и любые `blockStartFrame` — **NOT AVAILABLE** (мост не поднялся).

### A.1 · Полная реализация `blockStampOk()`

```ts
// src/sandbox702/pitch/dip-select.ts:130-146
export function blockStampOk(
  rows: readonly { n: number; blockStartFrame: number; samplesFed: number }[],
  captureHopSamples: number,
): { ok: boolean; firstBadIndex: number | null; monotonic: boolean } {
  let firstBad: number | null = null;
  let monotonic = true;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.blockStartFrame !== r.n * captureHopSamples && firstBad === null) {
      firstBad = i;
    }
    if (i > 0 && rows[i].samplesFed - rows[i - 1].samplesFed !== captureHopSamples) {
      monotonic = false;
    }
  }
  return { ok: firstBad === null && monotonic, firstBadIndex: firstBad, monotonic };
}
```

Вызывается из `r1-live-dump.ts:121-128` с `captureHopSamples = 2048` (жёстко зашито там же), строки берутся из накопленного CSV-дампа.

### A.2 · Точное определение `n`

```ts
// src/sandbox702/pitch/PitchEngineV2Adapter.ts:189
const n = args.stamp?.blockIndex ?? this._ref.frame;
```

`blockIndex` — **собственный счётчик ворклета**, начинается с 0 в каждом экземпляре процессора:

```js
// src/sandbox702/pitch/pcm-capture.processor.js:37
blockIndex: this._blockIndex++,
```

⇒ `n` **локально для узла по построению**. Это важно: `blockStampOk` сравнивает глобальный (по спецификации) `currentFrame` с локальным индексом и тем самым проверяет ровно гипотезу «рендеринг начался с нуля для этого узла».

### A.3 · Первые доступные `blockStartFrame` и `blockStartFrame % H`

**NOT AVAILABLE.** Ни одной строки дампа получить не удалось (`__s702R1Dump` отсутствует — мост не смонтирован, см. G.1). Выражения — G.3, P-1.

### A.4 · H, F, sampleRate

| Величина | Значение | Источник |
|---|---|---|
| `H` (фактический шаг захвата) | **2048** | `PitchEngineV2Adapter.ts:257` — `const hop = buf.length`; `buf` = `stamp.pcm`, а ворклет постит блок ровно `frameSize` сэмплов (`pcm-capture.processor.js:11,33`) |
| `F` (окно анализа) | **2048** | `config.ts:21` (`frameSize: 2048`) |
| `sampleRate` | **48000** | измерено в рантайме: `env.ctxSampleRate = 48000` |

Замечание: `config.hop = 512` (`config.ts:22`) в mic-пути **не участвует** — `hop` берётся из длины буфера. Это уже зафиксировано в комментарии `:12` (`CadenceConfig`).

### A.5 · `currentFrame` в момент создания `AudioWorkletNode`

**NOT AVAILABLE by design.** Ни адаптер, ни ворклет не читают `currentFrame` при создании узла; первое значение появляется только с первым блоком (`blockStartFrame` первого сообщения). То есть прокси для «фазы старта» — первый `blockStartFrame`, и его нужно взять из дампа.

### A.6 · Фаза старта относительно H

**NOT AVAILABLE** (следует из A.3).

### A.7 · Проверка случая «глобальный счётчик кратен H»

Замечание CEO верно, и его надо усилить. Пусть `T0·sr = k·H` — контекст отработал ровно `k` блоков до старта узла. Тогда

```
blockStartFrame = n·H + k·H = (n + k)·H
blockStampOk:  (n + k)·H !== n·H  при k ≠ 0  ⇒ ok: false
```

То есть **кратность H не даёт ложного `ok: true`** — она даёт постоянный сдвиг `k` и красный чек. Отсюда точная логика:

| Наблюдение | Что доказано |
|---|---|
| `ok: true`, `firstBadIndex: null` | `T0·sr ≡ 0`, то есть узел стартовал на кадре 0 контекста. Либо счётчик узловой, либо контекст до этого не отрендерил ни одного кадра. **Для этой сессии различие исчезает: штамп равен ctx-времени.** |
| `firstBadIndex: 0`, `blockStartFrame = n·H + C`, `C` постоянно | счётчик глобальный, `C = T0·sr`; штамп = ctx-время (верно), а чек написан под неверным допущением |
| `firstBadIndex: 0`, `C` растёт от блока к блоку | нарушена нумерация блоков, а не шкала — отдельная авария |

**Важное следствие про `% H`.** `blockStartFrame % H` будет равен 0 в **обеих** гипотезах, если `T0·sr` кратно `H`. Поэтому модуль сам по себе не различает гипотезы — различает только **величина** `blockStartFrame − n·H`: ноль (или отсутствие) против постоянной `C > 0`.

### A.8 · Сверка с Web Audio semantics

`AudioWorkletGlobalScope.currentFrame` по спецификации — счётчик кадров **BaseAudioContext**, то есть «сколько кадров контекст отрендерил к началу текущего кванта». Это **SPEC**, не факт репозитория.

Репозиторий ему противоречит: `blockStampOk` написан так, будто счётчик узловой. Оба утверждения несовместимы при `T0 > 0`, и именно это делает A блокирующим.

---

## B · P-2 — RECEIVE JITTER

**Статус: PARTIALLY CONFIRMED.** Формула и семантика — подтверждены. Raw values — **NOT AVAILABLE**.

### B.1 · Точная формула `currentFrameAtPost`

```js
// src/sandbox702/pitch/pcm-capture.processor.js:33-39
this.port.postMessage({
  pcm: this._buf.slice(0),
  blockStartFrame: this._blockStartFrame,     // currentFrame + i на ПЕРВОМ сэмпле блока
  currentFrameAtPost: currentFrame + ch.length, // кадр на КОНЦЕ текущего кванта
  blockIndex: this._blockIndex++,
  sr: sampleRate,
});
```

`currentFrame` — кадр первого сэмпла текущего 128-сэмплового кванта; `ch.length` = длина входа в этом вызове `process()` (обычно 128, но по спеке не гарантировано).

### B.2 · Что именно измеряет `receiveJitterMs`

```ts
// src/sandbox702/pitch/PitchEngineV2Adapter.ts:186-188
const receiveJitterMs = args.stamp
  ? (args.ctx.currentTime - args.stamp.currentFrameAtPost / args.sr) * 1000
  : 0;
```

Это **разность двух часов на один момент**: `currentTime` главного потока в момент приёма сообщения минус счётчик кадров аудиопотока на момент поста. Не «джиттер» в статистическом смысле — одноразовое чтение, в котором смешаны:

1. задержка доставки сообщения (post → onmessage);
2. остаток текущего кванта (`currentFrameAtPost` смотрит на **конец** кванта, то есть на 128 сэмплов вперёд от его начала);
3. **любой постоянный сдвиг**, если счётчик узловой (`T0·sr`).

### B.3 · Знак — не назначать заранее

Пусть `d` — задержка доставки. Тогда `ctx.currentTime` в момент приёма ≈ `(currentFrame + d·sr)/sr`, а `currentFrameAtPost/sr = (currentFrame + 128)/sr`. Отсюда

```
receiveJitterMs ≈ (d − 128/sr)·1000 = d·1000 − 2.667 мс   (при sr = 48000)
```

⇒ **знак определяется тем, больше ли задержка доставки 2.667 мс.** При быстрой доставке значение **отрицательное**, при медленной — положительное. Никакого априорного знака нет; и знак **ничего не говорит** о происхождении счётчика.

Различает гипотезы только **величина**:

| Гипотеза | Ожидаемое `receiveJitterMs` |
|---|---|
| счётчик глобальный | порядка `d·1000 − 2.667`, то есть единицы миллисекунд, знак любой |
| счётчик узловой | то же плюс `T0·1000` — при `T0 ≈ 2.9 с` это ≈ **+2900 мс** |

Порог различия — заведомо больше 50 мс и меньше 1000 мс.

### B.4 · Является ли штамп началом блока, центром или временем поста

| Величина | Что это |
|---|---|
| `blockStartFrame` | **начало** анализируемого блока (первый сэмпл аккумулятора) |
| `currentFrameAtPost` | **конец** текущего рендер-кванта в момент поста (не центр, не начало) |
| `contentCenterSec` | **центр** содержимого: `(blockStartFrame + F/2 − lag·H)/sr` (`clock-domain.ts:50-53`) |
| время поста как таковое | нигде не сохраняется; `currentFrameAtPost` — его ближайший прокси |

### B.5 · Не включается ли Viterbi lag повторно

**Нет.** Лаг вычитается ровно один раз, в `contentCenterOfBlock`. Мост вычитает только `outputSec + inputSec`:

```ts
// clock-domain.ts:100-107
export function contentCenterPlaybackOffset(split: LatencySplit): number {
  return split.outputSec + split.inputSec;
}
```

и комментарий прямо предупреждает, что `machineTotalSec` здесь дал бы двойное снятие 149.333 мс. Присваивается в `PitchVizBridge.tsx:389` → `liveMap.latencySec`. Подтверждено.

### B.6 · Сопоставление с P-1

Оба зонда меряют **одну и ту же** величину `T0` разными способами: P-1 — через сравнение `blockStartFrame` с `n·H` (даёт `T0·sr` в сэмплах), P-2 — через `receiveJitterMs` (даёт `T0` в мс). Если числа согласуются (`receiveJitterMs ≈ T0·1000`, а `blockStartFrame − n·H ≈ T0·sr`), гипотеза «узловой счётчик» подтверждена двумя независимыми путями. Если `blockStartFrame − n·H > 0`, а `receiveJitterMs` мал — счётчик глобальный, а чек написан неверно.

Raw values: **NOT AVAILABLE** (G.1).

---

## C · P-3 — CURRENT BUILD P

**Статус: PARTIALLY CONFIRMED.** Четыре реальные пары часов текущей сборки сняты. Строк `S2LOG` с `micCtx`/`generation`/`event` — **NOT AVAILABLE**.

### C.1 · Условия замера

| Параметр | Значение |
|---|---|
| Источник | `http://localhost:3000/beLive/?s702` (Vite dev, DEV = true) |
| Браузер | Chrome, headless, свежий профиль |
| Экран | `WelcomePage` (не аутентифицирован) — мост не смонтирован |
| `AudioContext` | создан, `state=running`, `sampleRate=48000` |
| `__belive.pipeline.ctx` | присутствует |
| Транспорт | `idle`, `currentTime=0`, `playbackRate=1` |

### C.2 · Сырые пары

| # | `perf`, с | `ctx.currentTime`, с | **P = perf − ctx**, с |
|---|---|---|---|
| 1 | 79.46480 | 76.59200 | **2.87280** |
| 2 | 80.97900 | 78.10133 | **2.87767** |
| 3 | 82.49420 | 79.62133 | **2.87287** |
| 4 | 84.00920 | 81.13067 | **2.87853** |

`P` ∈ [2.87280; 2.87853], **разброс 5.73 мс** на интервале 4.544 с. Дрейфа нет (значения колеблются вокруг среднего).

### C.3 · Отношение часов

```
Δperf = 4.54440 с ;  Δctx = 4.53867 с ;  Δctx/Δperf = 0.998739
```

Разрешение ограничено квантом `ctx.currentTime` = 128/48000 = **2.667 мс**, что на интервале 4.544 с даёт относительную погрешность **5.9e-4**. Значит измеренное отношение = **1 в пределах разрешения**; более тонкое утверждение из этих четырёх точек не следует.

### C.4 · Что это НЕ доказывает

- это **не** типичный `P` рабочей сессии: свежий профиль, headless, `WelcomePage` — порядок загрузки другой;
- здесь **нет** `micCtx`: после R1b он совпадает с `mainCtx` по построению, но подтвердить это в рантайме не удалось;
- `generation`/`event` не сняты — `__s702S2Log` не существует без моста.

### C.5 · Разделение со старыми логами

Логи 20.11 (`s2-log-2026-11-20.txt`, `04-console-s2log.jpg`) — **другая сборка, два контекста**. Здесь: одна сборка, один контекст, `P` = 2.873 с. Смешивать нельзя; в этом документе они не объединяются ни в одной таблице.

---

## D · PLAYBACK RATE — TRANSPORT SLOPE PROBE

**Статус: CONFIRMED** по формуле часов. Наблюдаемый slope при `rate ≠ 1` — **NOT AVAILABLE** (транспорт `idle`, трека нет).

### D.1 · Формула реального продвижения транспорта

```ts
// src/audio/engine-v3/core/HybridClock.ts:104-119
getCurrentTime(): number {
  if (this._state !== 'playing') return this._startOffset;
  const perfElapsedSec = (performance.now() - this._startPerfTime) / 1000;
  const adjustedSec = Math.max(0, perfElapsedSec - this._totalSuspendDuration);
  const raw = this._startOffset + adjustedSec * this._playbackRate;
  if (this._loopEnabled && this._loopEnd > this._loopStart) {
    const span = this._loopEnd - this._loopStart;
    if (raw >= this._loopEnd) {
      return this._loopStart + ((raw - this._loopStart) % span);
    }
  }
  return raw;
}
```

Ключевое: транспорт анкорится на **`performance.now()`**, а не на `ctx.currentTime`, и умножается на `_playbackRate`.

Цепочка до стора (проверена):

```
HybridClock.getCurrentTime()                    HybridClock.ts:104
  → TransportV3.currentTime                     TransportV3.ts:82-84  (return this.clock.getCurrentTime())
  → useAudioStore.currentTime                    V3StatePublisher.ts:113, 121, 162, 193
```

### D.2 · Ответы на вопросы CEO

| Вопрос | Ответ |
|---|---|
| Соответствует ли slope `playbackRate`? | **Да.** `Δtransport/Δperf = rate` — точно, по формуле |
| Соответствует ли slope единице? | **Нет** при `rate ≠ 1`. При `rate = 1` — да |
| Может ли текущая ClockMap ошибаться линейно после reanchor? | **Да.** `ClockMap` имеет наклон 1 (`pitchviz.ts:116-118`), а реальный наклон = `rate` ⇒ ошибка `(1−rate)·Δt` |
| Какой параметр должен войти в snapshot, если slope ≠ 1? | **`rate`**. Плюс `loopStart`/`loopEnd`/`loopEnabled`, если loop активен — `getCurrentTime` заворачивает позицию, и карта становится не монотонной |

Связка: `Δctx/Δperf = 1` измерено в C.3 (в пределах 5.9e-4), `Δtransport/Δperf = rate` — из формулы. Отсюда `Δtransport/Δctx = rate` с той же оговоркой о разрешении.

### D.3 · Почему `setPlaybackRate` не создаёт скачок

```ts
// HybridClock.ts:133-142
setPlaybackRate(rate: number): void {
  if (rate <= 0) throw new Error('playbackRate must be > 0');
  if (this._state === 'playing') {
    this._startOffset = this.getCurrentTime();   // позиция фиксируется
    this._startPerfTime = performance.now();     // якорь переставляется
    ...
  }
  this._playbackRate = rate;
}
```

То есть переякорь **непрерывный**: позиция не прыгает, меняется только наклон. Ошибка ClockMap от этого не исчезает — она начинается с нуля в момент смены и растёт с новым наклоном.

### D.4 · Численная цена (DERIVED)

`error(t) = (1 − rate)·t`, где `t` — секунды с момента переякоря:

| rate | через 10 с | через 60 с |
|---|---|---|
| 0.95 | 500 мс | 3.000 с |
| 0.90 | 1.000 с | 6.000 с |
| 0.75 | 2.500 с | 15.000 с |
| 1.05 | −500 мс | −3.000 с |

### D.5 · Чего не хватает для «наблюдаемых пар»

Транспорт в пробе `idle`: `transport.state = 'idle'`, `currentTime = 0`, `playbackRate = 1`. Без загруженного трека `getCurrentTime()` возвращает `_startOffset` и не движется. Поэтому наблюдать `Δtransport/Δctx` при `rate ≠ 1` в этой сессии невозможно — **NOT AVAILABLE**, выражение для живого замера в G.3, D.

Факт вызова `setPlaybackRate()` как доказательство наклона **не используется** — наклон берётся из формулы `getCurrentTime()`, что и требовалось.

---

## E · FRAME SUPPORT

**Статус: CONFIRMED.** Пять (фактически шесть) разных понятий разведены. Есть **поправка к моему предыдущему документу** — см. E.7.

### E.1 · Шесть понятий, которые нельзя смешивать

| # | Понятие | Значение | Где |
|---|---|---|---|
| 1 | Анализируемый sample support одного кадра | `F = 2048` сэмплов = **42.667 мс** при 48 кГц; интервал `[n·H, n·H + F)` | `config.ts:21`, `pcm-capture.processor.js:11` |
| 2 | Центр, используемый как timestamp | `blockStartFrame + F/2 − lag·H` | `clock-domain.ts:50-53` |
| 3 | Viterbi lag | `3` кадра = `3·H/sr` = **128 мс** при H=2048, 48 кГц | `config.ts:27` |
| 4 | `halfLagSpan` кандидатов τ | `3` → **7 кандидатов периода** внутри CMND **одного** кадра; временной протяжённости нет | `config.ts:14`, `window-v2.ts:76-83` |
| 5 | Временное окно R2 | **`windowFrames: 7`** — семь **кадров**, скользящее окно медианы; плюс `maxGapFrames` из `gapBreakMs` | `hit-signal.ts:229`, `:93`, `:231` |
| 6 | Пересечение support с границей reanchor | `∃ b: center−F/2 < b < center+F/2` | выводится |

### E.2 · Support, центр и лаг — в числах

При `sr = 48000`, `H = F = 2048`, `lag = 3`:

```
support кадра n   : [n·2048, n·2048 + 2048)  = 42.667 мс
центр (timestamp) : n·2048 + 1024 − 3·2048    = n·2048 − 5120
лаг в секундах    : 3·2048/48000              = 128.000 мс
полкадра          : 1024/48000                = 21.333 мс
```

То есть центр отстаёт от начала блока на `128 − 21.333 = 106.667 мс`, а от конца блока — на 149.333 мс (это и есть `commitLatencySec`).

### E.3 · Пересечение support с границей reanchor

`reanchor` срабатывает на seek (`PitchVizBridge.tsx:425`), смену rate (`:429`), смену `isPlaying` (`:435`) — без оглядки на положение кадра.

Оценка (DERIVED): доля кадров, чей support пересекает границу, ≈ `42.667 мс / T`, где `T` — интервал между переякорями. При переякоре раз в 30 с это ≈ 0.14 %; при частых seek — пропорционально чаще. Но **цена одного такого кадра выше доли**: после seek его support склеен из двух разных мест трека, и content-center не описывает ни одного реального звука.

### E.4 · Детекция без изменения R2

```
support = [center − F/(2·sr), center + F/(2·sr)]
mixed   = ∃ b ∈ boundaries : support.start < b < support.end
```

Нужны `F`, `sr` и список границ — всё есть. `hit-signal.ts` и `card-params.ts` не затрагиваются. **Но** сравнение требует одной шкалы: для ref это заблокировано (шкала страницы), для voice — вопросом A.

### E.5 · Что такое «окно из семи кадров» в R2

```ts
// src/sandbox702/pitch/hit-signal.ts:229-231
windowFrames: 7,
confirmFrames: meta.draw.confirm,
maxGapFrames: Math.max(0, Math.floor(gapBreakMs / hopMs)),
```

`windowFrames = 7` — **жёстко зашито**, не из meta. Используется как скользящее окно медианы (`:93`) и как глубина поиска при сбросе (`:208`, `:210`). Это **семь кадров времени**, а не семь кандидатов τ.

### E.6 · Ловушка единиц: объявленный hop в live-meta не равен шагу кадров

| Что | Live-meta | Offline-meta |
|---|---|---|
| `sr` | **1000** | `sampleRate` (напр. 48000) |
| `hopSamples` | **1000** | напр. 2048 |
| `hopSamples/sr` | **1.000 с** | 0.0427 с |
| Фактический шаг кадров | **≈ 42.7 мс** (ворклет 2048/48000) | совпадает с объявленным |

Источник live-meta: `PitchVizBridge.tsx:256` (`sr: 1000, hopSamples: 1000, frameSamples: 1000`) — это нужно, чтобы `tContent/1000` читался как секунды, но **это не шаг кадров**.

Следствия, если кто-то переводит кадры в секунды через meta:

```
7 кадров × 1.000 с = 7.000 с   (по meta)
7 кадров × 0.0427 с = 0.299 с  (по факту)
расхождение ×23.4
```

и `maxGapFrames = floor(gapBreakMs / 1000)` при типичном `gapBreakMs ≈ 150 мс` даёт **0**, то есть в live любой пропуск кадра рвёт зону. Для offline то же выражение даёт 3.

**Статус: CONTRADICTED** — объявленный hop не соответствует фактическому шагу в live-пути. **R2 в этом пакете не меняется**; фиксирую как отдельную находку с ценой, которую нельзя тащить в MP-002 молча.

### E.7 · Поправка к моему предыдущему документу

В `702-MP002-SOURCE-CLOSEOUT.md`, E.5 я написал, что «окно из семи» — это только семь кандидатов τ, и что семи кадров времени нигде нет. **Это неверно.** Семь кандидатов τ — в `window-v2.ts`; семь **кадров** — в `hit-signal.ts:229`. Оба «семёрки» существуют независимо и означают разное. Предупреждение CEO относилось ко второму, и оно было по адресу.

---

## F · UNVOICED

**Статус: CONFIRMED.** Изменений не вносилось.

### F.1 · Доступность `tContentSec` до веток

```ts
// PitchEngineV2Adapter.ts:273-275
const tContentSec = center
  ? center.sec
  : performance.now() / 1000 - (lag + 0.5) * hop / sr;
```

Вычисляется до всех ветвлений; используется в `:289-301` (vocal), `:405-410` (mic), `:426`, `:446`, `:481`. В точках эмиссии `no_pitch`/`silence` (`:298`, `:300`, `:409`) переменная **в области видимости**. Подтверждено.

### F.2 · Из какого clock domain он пришёл в каждом пути

| Путь | Источник `tContentSec` | Domain |
|---|---|---|
| mic (ворклет) | `center.sec` = `(blockStartFrame + F/2 − lag·H)/sr` | **ctx** — при условии A; при узловом счётчике сдвиг на `T0` |
| vocal (analyser) | `performance.now()/1000 − (lag+0.5)·hop/sr` | **page** (`performance.now`) |

⇒ Если штамповать unvoiced в vocal-пути «как есть», дефект page-шкалы **размножится** на неозвученные кадры. Поэтому нужен не только timestamp, но и метка domain.

### F.3 · Что реально присутствует в unvoiced payload

| Уровень | Поля |
|---|---|
| Тип (`types.ts:19-20`) | `type`, `rms`; опционально `noiseScore`, `tAudible`, `gatedFrames` |
| Что фактически эмитит адаптер | `{ type, rms }` — **только два поля** (`:298`, `:300`, `:409`) |
| Что эмитит legacy | `{ type:'no_pitch', rms, noiseScore }`, `{ type:'silence', rms }` (`pitch-engine.ts:246,248`), и **каждому** кадру дописывается `tAudible` (`:347`) |

### F.4 · Можно ли передать timestamp в главном потоке без изменений ворклета

**Да.** `tContentSec` уже посчитан в главном потоке. Правка ворклета не нужна ни в одном варианте:

| Вариант | Изменения | Тип-совместимость |
|---|---|---|
| добавить `timestamp?: number` в два варианта union | `types.ts:19-20` (2 строки) + `_emit` в трёх местах | обратная |
| заполнять существующий `tAudible` | только `_emit` | без изменений типа, но семантика `tAudible` другая (`types.ts:14`) |

### F.5 · Какая метка domain потребуется потребителю

Минимально — одна из трёх:

```
clockDomain: 'ctx' | 'page' | 'unknown'
```

Правило для потребителя: **назначать эпоху можно только при `clockDomain === 'ctx'`**; `'page'` — помечать и не назначать; `'unknown'` (нет timestamp) — не назначать. Без этой метки число `tContent` для unvoiced в vocal-пути неотличимо от корректного.

---

## G · РЕЗУЛЬТАТ

### G.1 · Почему рантайм-часть A/B недоступна

Мост монтируется только внутри аутентифицированной ветки:

```tsx
// src/App.tsx:259
{authChecked && (surface === 'welcome' ? <WelcomePage /> : (
  ...
  // src/App.tsx:300
  {typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('s702') && <PitchVizBridge />}
```

Свежий профиль headless-браузера не аутентифицирован ⇒ `surface === 'welcome'` ⇒ рендерится `WelcomePage`, `PitchVizBridge` не создаётся ⇒ `installR1Dump()` не вызывается ⇒ `__s702R1Dump` отсутствует, `__s702S2Log` отсутствует. Это подтверждено прямым замером: `hasDump: false`, `hasS2Log: false`, `pitchOwner: null`.

Данные не симулировались. Ни одно число в A/B не выдумано; там, где данных нет, стоит **NOT AVAILABLE**.

### G.2 · Сводка статусов

| Раздел | Статус | Что подтверждено | Чего нет |
|---|---|---|---|
| **A** P-1 block stamp | PARTIALLY CONFIRMED | реализация `blockStampOk`, `n` = локальный `blockIndex`, H/F/sr, логика кратности H | `blockStamp()`, первые `blockStartFrame`, `% H`, фаза старта |
| **B** P-2 receive jitter | PARTIALLY CONFIRMED | формула `currentFrameAtPost`, формула и семантика `receiveJitterMs`, разбор знака, отсутствие двойного снятия лага | raw values первого и последнего объекта |
| **C** P-3 current P | PARTIALLY CONFIRMED | `P = 2.8728…2.8785 с` (4 пары, разброс 5.73 мс), `Δctx/Δperf = 1 ± 5.9e-4`, sr = 48000 | строки `S2LOG` с `micCtx`/`generation`/`event` |
| **D** slope | CONFIRMED (формула) | `Δtransport/Δperf = rate`, цепочка до стора, непрерывный переякорь, необходимость `rate` и loop-границ в snapshot | наблюдаемый slope при `rate ≠ 1` |
| **E** support | CONFIRMED | шесть понятий разведены; окно R2 = 7 кадров; ловушка hop в live-meta | — |
| **F** unvoiced | CONFIRMED | доступность `tContentSec`, домены по путям, состав payload, способ передачи, нужная метка | — |

### G.3 · Что должен сделать Никита (точные read-only выражения)

Открыть приложение под своим профилем, загрузить трек, включить микрофон, убедиться, что в URL есть `s702`, дождаться, пока полотно питча начнёт двигаться. Дальше — по одному выражению, результат копировать целиком.

**P-1 · block stamp**

```js
__s702R1Dump.blockStamp()
```

```js
(() => {
  const H = 2048, o = __s702R1Dump.objects();
  const rows = o.slice(0, 8).map(r => ({ n: +r.n, bsf: +r.blockStartFrame, mod: +r.blockStartFrame % H, dev: +r.blockStartFrame - (+r.n) * H }));
  return { total: o.length, H, rows };
})()
```

**P-2 · receive jitter**

```js
(() => {
  const o = __s702R1Dump.objects();
  const pick = r => ({ n: r.n, bsf: r.blockStartFrame, cfp: r.currentFrameAtPost, ccs: r.contentCenterSec, ctx: r.mainCtxNowAtReceive, sr: r.srActual, jit: r.receiveJitterMs });
  return { first: pick(o[0]), mid: pick(o[Math.floor(o.length/2)]), last: pick(o[o.length-1]) };
})()
```

**P-3 · текущий P и события**

```js
__s702S2Log.text()
```

**D · slope транспорта** (при включённом воспроизведении; меняет только состояние приложения, не код)

```js
(async () => {
  const s = [], ac = () => audioEngine.audioContext, tr = () => __belive.transport;
  for (let i = 0; i < 6; i++) {
    s.push({ perf: performance.now()/1000, ctx: ac().currentTime, tr: tr().currentTime, rate: tr().playbackRate });
    await new Promise(r => setTimeout(r, 1000));
  }
  const d = s[s.length-1], f = s[0];
  return { pairs: s, slope_tr_perf: (d.tr-f.tr)/(d.perf-f.perf), slope_ctx_perf: (d.ctx-f.ctx)/(d.perf-f.perf), rate: d.rate };
})()
```

Для `rate ≠ 1`: `__belive.transport.setPlaybackRate(0.8)`, подождать 3 с, повторить выражение, затем вернуть `__belive.transport.setPlaybackRate(1)`.

### G.4 · Критерий завершения — прямой ответ

| Вопрос CEO | Ответ сегодня |
|---|---|
| Можно ли строить voice Epoch Mapping на `currentFrame`? | **Ещё нет.** Не хватает одного числа: `blockStartFrame − n·2048` из живого дампа. Ноль ⇒ штамп равен ctx-времени, строить можно. Постоянная `C > 0` ⇒ штамп сдвинут на `C/sr` секунд, сначала нормализация |
| Соответствует ли slope ClockMap фактическому playback rate? | **Нет.** Slope = `playbackRate`, у ClockMap — 1. Ошибка `(1−rate)·Δt` после переякоря. В snapshot обязателен `rate` (и границы loop, если loop активен) |

### G.5 · Границы

Код не написан. Репозиторий не изменён (HEAD/ветка/431/status-SHA — как в шапке). Оператор не запущен. AudioWorklet не изменён. MP-001 не изменён. GO на runtime patch не выдан. Пороги R2, FROZEN, прод — не тронуты. Единственное действие вне чтения: запуск headless-браузера против уже работающего dev-сервера; браузер закрыт, состояние приложения не менялось.

**SHA-256 файлов, по которым даны новые якоря:**

| Файл | SHA-256 | Строк |
|---|---|---|
| `src/audio/engine-v3/core/HybridClock.ts` | `25033c3a3aa7831578f4b5efcb504fd6583148da651fd6edd538ad6c6b51abba` | 176 |
| `src/audio/engine-v3/integration/V3StatePublisher.ts` | `a3307b66ddf6ee00be73e3797f43629a64727f6e00d3f8d339c7e8b453c2e35c` | 229 |
| `src/sandbox702/pitch/hit-signal.ts` | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` | 306 |
| `src/sandbox702/pitch/card-params.ts` | `1dad2f11f7722db6d1149fb1f63b7ee15df3c5ef162adfd1fbb03ab221d84f1b` | 264 |
| `src/App.tsx` | `6468bb295430d9b326288a5d7a139d52a7ebfa33dee03f341482d48b04bca699` | 322 |
| `src/sandbox702/pitch/dip-select.ts` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` | 146 |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` | 673 |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | 460 |
| `src/sandbox702/pitch/clock-domain.ts` | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` | 201 |
| `src/sandbox702/pitch/pitchviz.ts` | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` | 371 |
| `src/sandbox702/pitch/config.ts` | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` | 39 |
| `src/sandbox702/pitch/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | 47 |
| `src/sandbox702/pitch/window-v2.ts` | `2c8667d6c56fe1f6c1f79e77455c1a9ced9b8eef107f9fa3d10664ce845c3cf4` | 112 |
| `src/audio/engine-v3/core/TransportV3.ts` | `079e9f59f37abe8c8dde9501a0d7365ec6a7ca26f14c1f479d06638de5a32fd6` | 323 |
| `src/audio/pitch/types.ts` | `3ae35d8acc2ccf3151b27558557908621d46ba83a4679447ce48531148f533f2` | 93 |
| `src/audio/pitch/pitch-engine.ts` | `758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67` | 358 |

SHA этого тела изнутри него не вычисляется; проставляет приёмщик после записи.
