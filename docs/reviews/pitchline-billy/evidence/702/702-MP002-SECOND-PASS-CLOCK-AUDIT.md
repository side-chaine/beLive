# 702-MP002-SECOND-PASS-CLOCK-AUDIT

**Режим:** READ-ONLY + runtime observation · код не написан · репозиторий не изменён · оператор не запущен · интеграция не предложена · GO на runtime patch не выдан · R2 и AudioWorklet не тронуты
**Дата:** 2026-12-05 · **Основание:** `GPT_11 / CEO → 702 · MP-002 · SECOND PASS CLOCK AUDIT` (A–H)
**Репозиторий:** HEAD `f8f33c357d8055f52797c6b3b4123863d9594c33`, ветка `pitch-a8-sandbox`, 431 строка `git status`, SHA статуса `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`. Не тронут.

---

## 0. Что изменилось с прошлого прохода

Три вещи, и две из них — исправление меня, а не уточнение.

| # | Что | Было | Стало |
|---|---|---|---|
| 1 | Диагностика `blockStampOk` | «несовместимо со спецификацией, происхождение не установлено» | проверяет **не то**, что я приписал: она сверяет два разных начала отсчёта. `false` — **ожидаемый** результат при глобальном счётчике и **не признак ошибки** штампа. См. A |
| 2 | Формула mixed-epoch | `support = [ts − F/2, ts + F/2]` | **неверна**: правильная `[ts + lag·H − F/2, ts + lag·H + F/2)`. Прошлый интервал **не пересекается** с настоящим. См. E |
| 3 | Live-meta hop | «×23.4, `maxGapFrames` 0 против 3» | **CONTRADICTED**: в продукт-пути это уже нормализовано (`R3LivePanel.tsx:60-72`) и **покрыто тестом**. См. F |

Пункт 3 — моя ошибка предыдущего документа: я прочитал `hitParamsFrom` и `PitchVizBridge.tsx:256`, но не прочитал вызывающего. Вызывающий подаёт физическую мету.

---

## A · CURRENTFRAME — исправленная интерпретация

**Статус: CONFIRMED** (реализация, арифметика, логика сверки). Runtime-числа — **NOT AVAILABLE** (G).

### A.1 · Что именно проверяет `blockStampOk()`

```ts
// src/sandbox702/pitch/dip-select.ts:136-145
if (r.blockStartFrame !== r.n * captureHopSamples && firstBad === null) { firstBad = i; }
if (i > 0 && rows[i].samplesFed - rows[i - 1].samplesFed !== captureHopSamples) { monotonic = false; }
```

Два независимых условия:

1. **`blockStartFrame === n·H`** — сверка **двух разных начал отсчёта**: `blockStartFrame` идёт от начала **контекста** (`currentFrame`), `n` — от нуля **процессора** (`blockIndex`). Равенство выполняется только если контекст к моменту старта узла не отрендерил ни одного кадра.
2. **`samplesFed` растёт ровно на `H`** — проверка монотонности и отсутствия пропусков блоков. К шкале времени отношения не имеет.

Чего она **не** проверяет: правильность `contentCenterSec`, величину Viterbi-лага, соответствие `m.timestamp` контекстному времени. Это чек **нумерации блоков**, а не чек **шкалы**.

### A.2 · Как корректно вычислить `C = blockStartFrame − blockIndex·H`

Поблочно, по каждому ряду дампа:

```
C_i = blockStartFrame_i − blockIndex_i · H        // H = 2048
```

Свойства, которые надо проверить, а не предполагать:

| Проверка | Ожидание при глобальном счётчике | Ожидание при узловом |
|---|---|---|
| `C_i` постоянно по всем рядам | да, `C = T0·sr` | да, `C = 0` |
| `C_i` не зависит от `n` | да | да |
| `C_i` не дрейфует | да (нет скачков, кроме как при замене контекста) | да |
| `C_i` целое, кратно ли `H` | не обязательно | всегда 0 |

Форма отчёта: `C_min`, `C_max`, `C_median`, `C_max − C_min` в сэмплах и в мс.

### A.3 · Как сверить `C` с контекстным временем

Ключевое тождество. При `blockIndex = 0` величина `C` равна `blockStartFrame` **первого** блока, то есть кадру контекста, на котором узел начал рендерить. Тогда:

```
C/sr  ≈  mainCtxNowAtReceive(row0) − F/sr − d
```

где `d` — задержка доставки сообщения (единицы мс), `F/sr = 42.667 мс`. Вывод: `currentFrameAtPost` первого блока = `C + 2048`, а `ctx.currentTime` в момент приёма ≈ `(C + 2048)/sr + d`.

Отсюда **дискриминатор одной строкой**:

```
Δ = mainCtxNowAtReceive(row0) − 42.667 мс − C/sr
```

| `Δ` | Что это значит |
|---|---|
| единицы мс (≈ `d`) | счётчик **глобальный**; `C/sr` — реальное ctx-время старта узла; `m.timestamp` в ctx-шкале |
| секунды (≈ `T0`) | счётчик **узловой**; `C = 0`; `m.timestamp` сдвинут на `T0` |

Это сильнее, чем `blockStampOk`: нужны **два числа из одной строки** (`mainCtxNowAtReceive`, `blockStartFrame`), а не весь дамп, и результат не зависит от того, что автор чека думал о спецификации.

### A.4 · Почему `false` не означает автоматически ошибку voice timestamp

Потому что `false` говорит только «`T0·sr ≠ 0`». Если счётчик глобальный (по спецификации — да), то `T0·sr ≠ 0` **обязано** давать `false`, и при этом `m.timestamp` **корректен**: он равен `currentFrame/sr`, то есть ctx-времени.

То есть при глобальном счётчике:

- `blockStampOk() = false` → штамп **верен**, чек написан под неверным допущением;
- `blockStampOk() = true` → `T0 = 0` (узел стартовал на кадре 0), штамп тоже верен, но это редкий случай, а не норма.

При узловом счётчике — наоборот. Поэтому чек сам по себе **не является вердиктом о шкале**; вердикт даёт `Δ` из A.3.

### A.5 · Какие доказательства нужны для полного пути `currentFrame` → `m.timestamp`

Пять звеньев, каждое проверяемо отдельно. Полный путь подтверждён только когда зелёные все пять.

| # | Звено | Как проверяется | Статус сегодня |
|---|---|---|---|
| 1 | `currentFrame` — счётчик **контекста** | `C` постоянна **и** `Δ ≈ d` (A.3) | **NOT AVAILABLE** (нужен дамп) |
| 2 | `blockStartFrame` — первый сэмпл анализируемого блока | код ворклета `:26-31`; плюс `blockStampOk`-монотонность | **CONFIRMED** по коду |
| 3 | `center.sec` = `(blockStartFrame + F/2 − lag·H)/sr` | `clock-domain.ts:48-57`, покрыто юнит-тестами | **CONFIRMED** |
| 4 | `_emit({ timestamp: center.sec })` без преобразования | `PitchEngineV2Adapter.ts:273-275, 295, 481` | **CONFIRMED** |
| 5 | мост берёт `m.timestamp` как ctx-секунды и применяет только аффинную карту | `PitchVizBridge.tsx:311, 119`, `pitchviz.ts:116-118` | **CONFIRMED** |

Не хватает **только звена 1**. Это одно чтение, а не исследование.

---

## B · RECEIVE JITTER

**Статус: CONFIRMED** (формула, семантика, разложение). Raw values — **NOT AVAILABLE**.

### B.1 · Формула, которую надо сохранять дословно

```ts
// src/sandbox702/pitch/PitchEngineV2Adapter.ts:186-188
const receiveJitterMs = args.stamp
  ? (args.ctx.currentTime - args.stamp.currentFrameAtPost / args.sr) * 1000
  : 0;
```

Это **не** output latency и **не** сетевая задержка. Это разность двух показаний **разных часов в разные моменты**:

```
receiveJitterMs = currentTime(read) − currentFrameAtPost/sr
```

### B.2 · Четыре момента, которые нельзя склеивать

| # | Момент | Что фиксируется | Где |
|---|---|---|---|
| 1 | **конец render quantum** | `currentFrame + ch.length` — счётчик на конце кванта, в котором вызван `process()` | `pcm-capture.processor.js:36` |
| 2 | **время `postMessage`** | тот же миг аудиопотока; сообщение ставится в очередь | `:33-39` |
| 3 | **получение main thread** | `port.onmessage`; задержка `d` не измеряется | `PitchEngineV2Adapter.ts:589` |
| 4 | **чтение `currentTime`** | `ctx.currentTime` в обработчике | `:187` |

Разложение (DERIVED):

```
currentTime(read) ≈ (currentFrame + d·sr)/sr
currentFrameAtPost/sr = (currentFrame + 128)/sr
⇒ receiveJitterMs ≈ d·1000 − 128/sr·1000 = d·1000 − 2.667 мс   (sr = 48000)
```

Три компоненты, и только две из них видны:

| Компонента | Входит | Измерима |
|---|---|---|
| задержка доставки `d` | да | нет отдельно |
| остаток кванта (128 сэмплов) | да, вычитается | да, вычисляется |
| постоянный сдвиг `T0` при узловом счётчике | да | только вместе с `Δ` из A.3 |

### B.3 · Знак

Не назначается заранее: `sign(d − 2.667 мс)`. При быстрой доставке — отрицательный, при медленной — положительный. **Знак не различает гипотезы**, различает величина (единицы мс против `T0·1000`).

### B.4 · Raw values

**NOT AVAILABLE** (G). Поля, которые нужны: `currentFrameAtPost`, `blockStartFrame`, `contentCenterSec`, `mainCtxNowAtReceive`, `srActual`, `receiveJitterMs`, `n` — для первого, среднего и последнего объекта.

---

## C · CLOCK SLOPE / RATE TRANSITIONS

**Статус: CONFIRMED** по формулам и порядку применения. Наблюдаемый slope при `rate ≠ 1` — **NOT AVAILABLE**.

### C.1 · Точное преобразование performance → HybridClock

```ts
// src/audio/engine-v3/core/HybridClock.ts:104-119
const perfElapsedSec = (performance.now() - this._startPerfTime) / 1000;
const adjustedSec = Math.max(0, perfElapsedSec - this._totalSuspendDuration);
const raw = this._startOffset + adjustedSec * this._playbackRate;
if (this._loopEnabled && this._loopEnd > this._loopStart) {
  const span = this._loopEnd - this._loopStart;
  if (raw >= this._loopEnd) { return this._loopStart + ((raw - this._loopStart) % span); }
}
return raw;
```

### C.2 · Производные

| Производная | Значение | Оговорка |
|---|---|---|
| `d transport / d perf` | `_playbackRate` | кроме интервалов suspend (вычитаются) и момента wrap |
| `d perf / d ctx` | `1` | `ctx.currentTime` квантован шагом 128/sr; средняя производная 1 |
| `d transport / d ctx` | `_playbackRate` | произведение двух предыдущих |

Измерение `d perf / d ctx` на текущей сборке: 0.998739 при кванте 2.667 мс ⇒ **1 в пределах 5.9e-4** (это замер на `WelcomePage`, он годится только для этого отношения, не для `P` — см. G).

### C.3 · Формула transport относительно ctx

```
HybridClock:  transport(ctx) = offset + (ctx − C0 − S_ctx) · rate
```

где `C0` — ctx-время в момент фиксации `_startPerfTime`, `S_ctx` — длительность suspend в ctx-секундах (численно равна perf-секундам, потому что оба часа в этот интервал стоят).

```
ClockMap:     transport_bridge(ctx) = T_a + (ctx − C_a) − lat        // наклон 1
```

Расхождение через `t` секунд после переякоря: `(rate − 1)·t + S_ctx`. Первое слагаемое — наклон, второе — незамеченная пауза.

### C.4 · RateThrottler и порядок применения rate

```ts
// src/audio/engine-v3/core/TransportV3.ts:243-251
setPlaybackRate(rate: number): void {
  this.clock.setPlaybackRate(rate);   // НЕМЕДЛЕННО
  this._dispatchRateChange(rate)      // НЕМЕДЛЕННО, синхронно
  this._rateThrottler.set(rate)       // троттлинг 50 мс → pipeline (WASM)
}
```

| Слой | Задержка применения |
|---|---|
| `HybridClock._playbackRate` | **0** — синхронно |
| событие `ratechange` | **0** — синхронно сразу после |
| `_pipelineController.setPlaybackRate` | до 50 мс (`RateThrottler`, `:66-77`) |
| рестарт стемов | удалён (`:75`), REGIME 3 читает rate на лету |

То есть **позиционные часы не отстают**; отстаёт только аудио-рендер (WASM). Для карты это значит: `clock.playbackRate` — авторитет, троттлинг к нему отношения не имеет.

### C.5 · Момент фиксации `startOffset` и `startPerfTime`

| Метод | Строки | Что фиксирует |
|---|---|---|
| `start(offset)` | `:75-81` | `_startOffset = offset`, `_startPerfTime = now`, suspend = 0 |
| `pause()` | `:83-86` | `_startOffset = getCurrentTime()`, состояние `paused` |
| `seek(time)` | `:89-96` | `_startOffset = time`; если играет — `_startPerfTime = now`, suspend = 0 |
| `setPlaybackRate(rate)` | `:133-142` | `_startOffset = getCurrentTime()`, `_startPerfTime = now`, suspend = 0 — **непрерывно, без прыжка** |

### C.6 · Может ли `reanchor` получить старый rate

**Да — при чтении rate из стора.** Разбор:

| Факт | Где |
|---|---|
| `reanchor` вызывается из подписки на `useAudioStore` | `PitchVizBridge.tsx:424-432` |
| `stem-engine-sync` подписан на тот же стор и вызывает `t3.setPlaybackRate` | `stem-engine-sync.ts:83` |
| оба — обычные слушатели zustand, порядок = порядок подписки | `useAudioStore.subscribe` |
| `reanchor` **сегодня rate не читает** | `:415-422` |

⇒ Пока rate не читается, дефекта нет. Как только он понадобится в snapshot: если слушатель бриджа сработает **раньше** `stem-engine-sync`, `transport.playbackRate` в этот момент ещё старый.

Безопасное решение (не код, а требование к будущему пакету): брать rate из события `ratechange` (`TransportV3.ts:112-114` — `CustomEvent('ratechange', { detail: { rate } })`, диспатчится **синхронно сразу после** `clock.setPlaybackRate`), а не из стора и не из `reanchor`.

---

## D · LOOP

**Статус: CONFIRMED** (механика и последствия). Runtime-проверка — **NOT AVAILABLE**.

### D.1 · Где включается и выключается

| Действие | Путь | Строка |
|---|---|---|
| включение | `loop-events.ts:56` → `t3.setLoop(start, end)` → `TransportV3.setLoop` → `clock.setLoop` | `TransportV3.ts:256-261` |
| | плюс `await this.seek(this.clock.getCurrentTime())`, если играет | `:262` |
| выключение | `loop-events.ts:70, 93` → `t3.clearLoop()` → `clock.clearLoop()` | `TransportV3.ts:270`, `HybridClock.ts:126` |
| состояние | `TransportV3.loopEnabled` → `clock.loopEnabled` | `TransportV3.ts:49`, `HybridClock.ts:129` |

### D.2 · Вызывает ли loop wrap `reanchor`

**Зависит от длины петли.** Детектор переякоря в бридже:

```ts
// PitchVizBridge.tsx:425
if (s.currentTime !== prev.currentTime && Math.abs(s.currentTime - prev.currentTime) > 0.35) { reanchor(...) }
```

Wrap даёт скачок `−span`:

| Длина петли `span` | `|Δ| > 0.35` | Следствие |
|---|---|---|
| `> 0.35 с` | да | `reanchor` + `generation++` на **каждом** обороте |
| `≤ 0.35 с` | **нет** | переякоря **не происходит**; карта остаётся старой |

Второй случай — тихая авария: транспорт ушёл назад на `span`, а карта продолжает считать его вперёд. Ошибка накапливается как `span × число оборотов`: петля 0.3 с за 3 минуты даёт 600 оборотов и **180 с** расхождения.

### D.3 · Монотонен ли `currentTime` на границе loop

**Нет.** `getCurrentTime` возвращает пилу: рост до `loopEnd`, затем скачок на `loopStart`. Монотонности нет ни при какой длине петли.

### D.4 · Как определить номер оборота

```
iteration = floor((raw − loopStart) / span)
```

но `raw` **наружу не отдаётся** — `getCurrentTime()` возвращает уже свёрнутое значение (`:112-117`). Значит номер оборота снаружи невосстановим. Единственный доступный прокси — счётчик `generation`, который растёт на каждом wrap **только при `span > 0.35 с`**.

### D.5 · Можно ли однозначно восстановить transport position по ctxTime в одном generation

| Случай | Ответ |
|---|---|
| `loopEnabled === false` | **да** — карта аффинна и монотонна |
| `loopEnabled === true`, `span > 0.35 с` | **да, внутри одного generation** — каждый оборот даёт новую эпоху, внутри неё отображение однозначно |
| `loopEnabled === true`, `span ≤ 0.35 с` | **нет** — generation не меняется, отображение многозначно |

### D.6 · Безопасное ограничение первого пакета

Пока loop не разобран, единственная безопасная форма:

> **Присвоение эпохи разрешено только при `transport.loopEnabled === false`.** При включённом loop кадры помечаются `unprovenanced` и в live-слой не идут; история не чистится.

Это ограничение дешевле, чем разбор loop, и не создаёт ложных чисел. Оно также автоматически закрывает случай `span ≤ 0.35 с`, который иначе неотличим от обычного seek.

---

## E · FRAME SUPPORT

**Статус: CONFIRMED** (пять понятий) · **CONTRADICTED** (моя прошлая формула mixed-epoch).

### E.1 · Пять понятий

| # | Понятие | Значение при `sr=48000`, `H=F=2048`, `lag=3` |
|---|---|---|
| 1 | физический sample support | `[blockStartFrame, blockStartFrame + F)` — **42.667 мс** |
| 2 | content timestamp с учётом лага | `blockStartFrame + F/2 − lag·H` |
| 3 | Viterbi lag | `3·H/sr` = **128.000 мс** |
| 4 | R2 `windowFrames = 7` | семь **кадров** = **298.667 мс** (см. F) |
| 5 | граница reanchor | момент смены `ctxAnchor`/`transportAnchor` |

### E.2 · Исправленная формула mixed-epoch

Прошлая формула была `[ts − F/2, ts + F/2]`. Она **неверна**: `ts` — не центр support, а центр, сдвинутый на `lag·H`.

Вывод правильной:

```
support.start = blockStartFrame
ts            = blockStartFrame + F/2 − lag·H
⇒ blockStartFrame = ts + lag·H − F/2
⇒ support = [ ts + lag·H − F/2 , ts + lag·H + F/2 )
```

В числах:

```
lag·H = 3·2048 = 6144 сэмплов = 128.000 мс
F/2   = 1024 сэмпла          =  21.333 мс
support = [ ts + 106.667 мс , ts + 149.333 мс )
```

Сравнение с прошлой формулой:

| | Интервал |
|---|---|
| прошлая (неверная) | `[ts − 21.333, ts + 21.333)` мс |
| правильная | `[ts + 106.667, ts + 149.333)` мс |
| пересечение | **пусто** |

То есть ошибка была не сдвигом «почти туда», а промахом **мимо интервала целиком**: смещение 128 мс при ширине интервала 42.667 мс. Детектор на старой формуле помечал бы mixed-epoch кадры по чужому окну и не поймал бы ни одного настоящего.

Корректное условие:

```
mixed = ∃ b : ts + lag·H − F/(2·sr) < b < ts + lag·H + F/(2·sr)
```

### E.3 · Что нужно для применения

`lag` (`config.ts:27`), `H` (`buf.length`, `:257`), `sr` (`ctx.sampleRate`), список границ в **той же шкале**, что `ts`. Для ref шкала не та; для voice — зависит от A.

R2 не затрагивается: `hit-signal.ts` и `card-params.ts` работают с индексами кадров, а не с support.

---

## F · LIVE META

**Статус: CONTRADICTED** — моё прошлое утверждение о ×23.4 в продукт-пути неверно. Нормализация существует и покрыта тестом.

### F.1 · Что публикует мост

```ts
// src/sandbox702/PitchVizBridge.tsx:256
sr: 1000, hopSamples: 1000, frameSamples: 1000,
```

плюс `deviceSr: getAudioCtx()?.sampleRate ?? null` (`:269`). Это транспортная сетка: `sr = 1000` нужен, чтобы `tContent/1000` читался как секунды. **Шаг кадров это не описывает.**

### F.2 · Что делает потребитель R3

```ts
// src/sandbox702/R3LivePanel.tsx:60-72
sr: liveMeta?.deviceSr && liveMeta.deviceSr > 0 ? liveMeta.deviceSr : R3_LIVE_CADENCE.sampleRateHz,
hopSamples: R3_LIVE_CADENCE.hopSamples,     // 2048
frameSamples: R3_LIVE_CADENCE.frameSamples, // 2048
lagFrames: R3_LIVE_CADENCE.lagFrames,       // 3
```

`R3_LIVE_CADENCE` — константа (`r3-live-cadence.ts:6-11`): `48000 / 2048 / 2048 / 3`. То есть `hitParamsFrom` получает **физическую** мету, а не мостовую.

### F.3 · Формула `hopMs` и фактический `maxGapFrames`

```ts
// hit-signal.ts:222, 231
const hopMs = (meta.hopSamples / meta.sr) * 1000;
maxGapFrames: Math.max(0, Math.floor(gapBreakMs / hopMs)),
```

| Вход | `hopMs` | `maxGapFrames` при `gapBreakMs = 50` |
|---|---|---|
| физическая мета (`2048/48000`) | 42.667 мс | `floor(50/42.667) = 1` |
| сырая мостовая мета (`1000/1000`) | 1000 мс | `floor(50/1000) = 0` |

Мой прошлый вывод («в live 0 против 3 в offline») опирался на сырую мостовую мету. Продукт её **не подаёт**. Для `gapBreakMs = 50` правильные числа: **1 в live, 1 в offline** (`floor(50/42.667) = 1`). Расхождение возникает только при `gapBreakMs ≥ 85.3 мс` (offline даст 2, live даст 0) — и только на сырой мете.

### F.4 · Какие тесты обнаруживают различие

Оно уже обнаружено:

```ts
// src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts:32-58
it('bridge transport sr=1000 + deviceSr=48000 keeps physical hop 42.667 ms', () => {
  ...
  expect(physical.sr).not.toBe(bridgeMeta.sr);
  expect(p.hopSamples).toBe(2048);
  expect((p.hopSamples / p.sampleRateHz) * 1000).toBeCloseTo(42.6667, 3);
  expect(p.maxGapFrames).toBe(1);
});
```

Плюс `:22-27` фиксирует `maxGapFrames = 1` и `42.6667 мс` на физической мете, и `:28-31` — «семь живых кадров = 298.667 мс».

**Чего тест не покрывает:** что `R3LivePanel` действительно подаёт физическую мету, а не мостовую. Это проверяется чтением `:60-72`, а не тестом. Если кто-то заменит `liveMeta.deviceSr` на `liveMeta.sr`, тесты останутся зелёными, а R2 сломается. Это **единственный реальный риск** в F, и он архитектурный, а не арифметический.

### F.5 · Что не менялось

R2 не тронут. `hit-signal.ts`, `card-params.ts`, `card-source.ts` — без изменений.

---

## G · RUNTIME DATA

**Статус: NOT AVAILABLE.** Авторизованного профиля нет; мост не монтируется (`App.tsx:259` — `surface === 'welcome'` → `WelcomePage`). Замеры `WelcomePage` из прошлого прохода **не подставляются** как `P` сессии с мостом и здесь не используются ни в одной таблице.

Ниже — точные выражения. Все read-only; единственное, что меняет состояние, — `setPlaybackRate`, и это обратимо.

**P-1 · block stamp + C**

```js
(() => {
  const H = 2048, o = __s702R1Dump.objects();
  const C = o.map(r => +r.blockStartFrame - (+r.n) * H);
  return {
    total: o.length,
    blockStamp: __s702R1Dump.blockStamp(),
    first: o.slice(0, 5).map(r => ({ n: +r.n, bsf: +r.blockStartFrame, mod: +r.blockStartFrame % H, C: +r.blockStartFrame - (+r.n) * H })),
    C: { min: Math.min(...C), max: Math.max(...C), spread: Math.max(...C) - Math.min(...C) },
    sr: +o[0].srActual,
  };
})()
```

**P-2 · receive jitter + дискриминатор `Δ`**

```js
(() => {
  const o = __s702R1Dump.objects(), H = 2048;
  const pick = r => ({ n: +r.n, bsf: +r.blockStartFrame, cfp: +r.currentFrameAtPost, ccs: +r.contentCenterSec, ctx: +r.mainCtxNowAtReceive, sr: +r.srActual, jit: +r.receiveJitterMs });
  const r0 = o[0], C = +r0.blockStartFrame - (+r0.n) * H, sr = +r0.srActual;
  return {
    first: pick(r0), last: pick(o[o.length - 1]),
    C, C_sec: C / sr,
    delta_ms: (+r0.mainCtxNowAtReceive - 2048 / sr - C / sr) * 1000,
    hint: 'delta_ms порядка единиц => счётчик глобальный; порядка тысяч => узловой',
  };
})()
```

**P-3 · P текущей сессии**

```js
__s702S2Log.text()
```

**slope при rate 1 и 0.8**

```js
(async () => {
  const s = [], ac = () => audioEngine.audioContext, tr = () => __belive.transport;
  for (let i = 0; i < 6; i++) {
    s.push({ perf: performance.now()/1000, ctx: ac().currentTime, tr: tr().currentTime, rate: tr().playbackRate, loop: tr().loopEnabled });
    await new Promise(r => setTimeout(r, 1000));
  }
  const f = s[0], d = s[s.length-1];
  return { pairs: s, slope_tr_perf: (d.tr-f.tr)/(d.perf-f.perf), slope_ctx_perf: (d.ctx-f.ctx)/(d.perf-f.perf), rate: d.rate };
})()
```

Для `rate = 0.8`: `__belive.transport.setPlaybackRate(0.8)`, подождать 3 с, повторить, затем `setPlaybackRate(1)`.

**background / resume**

```js
(() => { const a = []; const h = () => a.push({ t: performance.now()/1000, ctx: audioEngine.audioContext.currentTime, state: audioEngine.audioContext.state, hidden: document.hidden }); document.addEventListener('visibilitychange', h); return 'switch tab, wait 10s, come back, then read window.__bg = a'; })()
```

---

## H · РЕЗУЛЬТАТ

### H.1 · Сводка статусов

| Раздел | Статус | Подтверждено | Не подтверждено |
|---|---|---|---|
| **A** currentFrame | **CONFIRMED** (интерпретация) / **NOT AVAILABLE** (звено 1) | что именно проверяет `blockStampOk`; формула `C`; дискриминатор `Δ`; почему `false` не приговор | фактическое `C` и `Δ` |
| **B** receive jitter | **CONFIRMED** / **NOT AVAILABLE** (raw) | формула, четыре момента, разложение, знак | значения |
| **C** slope / rate | **CONFIRMED** | преобразование perf→clock; производные; `transport(ctx)`; порядок применения rate; моменты фиксации; **ответ про старый rate — да** | наблюдаемый slope при `rate ≠ 1` |
| **D** loop | **CONFIRMED** | где включается; wrap вызывает reanchor только при `span > 0.35`; немонотонность; номер оборота невосстановим; безопасное ограничение | runtime-подтверждение |
| **E** frame support | **CONFIRMED** / **CONTRADICTED** (прошлая формула) | пять понятий; правильный интервал `[ts+lag·H−F/2, ts+lag·H+F/2)`; непересечение со старой формулой | — |
| **F** live meta | **CONTRADICTED** (моё прошлое утверждение) | нормализация в `R3LivePanel:60-72`; тест `r3-live-cadence.test.ts:32-58`; `maxGapFrames = 1` в обоих путях при 50 мс | тест не покрывает сам факт подачи физической меты |
| **G** runtime | **NOT AVAILABLE** | выражения готовы | все значения |

### H.2 · Что закрыто, что нет

| Вопрос CEO | Ответ |
|---|---|
| Что проверяет `blockStampOk` | сверку двух начал отсчёта (`currentFrame` контекста против `blockIndex·H` процессора) и монотонность `samplesFed`. Не проверяет шкалу |
| `false` = ошибка штампа? | **Нет.** При глобальном счётчике `false` ожидаем, а штамп корректен |
| Можно ли отличить гипотезы без полного дампа | **Да** — одним числом `Δ = mainCtxNowAtReceive₀ − 42.667 мс − C/sr` |
| Slope = rate? | **Да.** `d transport/d perf = rate`, `d perf/d ctx = 1` |
| Может ли `reanchor` получить старый rate | **Да**, если читать из стора. Брать из `ratechange` |
| Loop ломает mapping? | **Да**, и по-разному: `span > 0.35` даёт эпоху на каждый оборот, `span ≤ 0.35` не даёт переякоря вовсе |
| Моя прошлая формула mixed-epoch верна? | **Нет.** Правильная `[ts + lag·H − F/2, ts + lag·H + F/2)` |
| Live-meta hop врёт? | **В продукт-пути нет** — нормализовано и покрыто тестом. Моё прошлое утверждение снимаю |

### H.3 · MP-002A не готов — прямо

Три вопроса остаются открытыми, и каждый способен изменить форму пакета:

1. **source time** (звено 1 из A.5) — не снято ни одного числа. Без него неизвестно, нужна ли нормализация voice до присвоения эпохи.
2. **slope** — формула есть, наблюдения нет. Пока `rate ≠ 1` не измерен живьём, нельзя утверждать, что `transport.playbackRate` совпадает с наблюдаемым наклоном (формула и реальность могут расходиться, если стемы идут не с тем rate, что в часах).
3. **loop** — механика ясна, ограничение сформулировано, но решение «запрещать эпохи при loop» — это выбор владельца, а не мой.

До закрытия этих трёх **объявлять MP-002A готовым к реализации нельзя**. Формулирую это как запрет, а не как оговорку.

### H.4 · Что предлагаю как следующий шаг

Не пакет, а одна сессия в браузере: P-1, P-2, P-3 и два slope-замера (rate 1 и 0.8). Этого достаточно, чтобы закрыть пункты 1 и 2. Пункт 3 — решение CEO.

### H.5 · Границы

Код не написан. Репозиторий не изменён (HEAD/ветка/431/status-SHA — как в шапке). Оператор не запущен. R2 и AudioWorklet не тронуты. MP-001 не изменён. GO не выдан. Runtime в этом проходе не запускался вовсе — выражения подготовлены, данные не снимались, `WelcomePage`-замеры прошлого прохода здесь не используются.

**SHA-256 файлов, по которым даны новые якоря:**

| Файл | SHA-256 | Строк |
|---|---|---|
| `src/sandbox702/pitch/r3-live-cadence.ts` | `a2344eb88ebf63c38da9201e7cec6a757086957d4c5d6271cc52045d33cd3b47` | 11 |
| `src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts` | `5f128da15d4f29f863f3234e931b16db33d41c78d0fb8ccae88180753e592694` | 59 |
| `src/sandbox702/pitch/card-source.ts` | `aa5fa40beb7c92756d12fe5dc5fac5c2068e51489d2115206fedcd716c1b755c` | 61 |
| `src/sandbox702/R3LivePanel.tsx` | `0319dd7b60cda691e00ceeb78fe6a48ff05953d44e6ef8fd72799a24069a2803` | 177 |
| `src/audio/engine-v3/core/HybridClock.ts` | `25033c3a3aa7831578f4b5efcb504fd6583148da651fd6edd538ad6c6b51abba` | 176 |
| `src/audio/engine-v3/core/TransportV3.ts` | `079e9f59f37abe8c8dde9501a0d7365ec6a7ca26f14c1f479d06638de5a32fd6` | 323 |
| `src/sandbox702/pitch/hit-signal.ts` | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` | 306 |
| `src/sandbox702/pitch/dip-select.ts` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` | 146 |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | 460 |
| `src/sandbox702/pitch/clock-domain.ts` | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` | 201 |
| `src/sandbox702/pitch/config.ts` | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` | 39 |
| `src/sandbox702/pitch/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | 47 |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` | 673 |

Три SHA, которые в прошлом проходе были заглушками, проставлены выше реальными значениями: `r3-live-cadence.ts`, его тест и `card-source.ts`.

SHA этого тела изнутри него не вычисляется; проставляет приёмщик после записи.
