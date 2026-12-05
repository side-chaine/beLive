# 702 · MP-002 · GO-01 OBSERVED ANALYSIS

**Режим:** READ-ONLY · код не менял · репозиторий не менял · оператор не запускал · GO на реализацию нет
**Источник данных:** реальная авторизованная сессия Никиты, Chrome, `http://localhost:3000/beLive/?s702=1`, 05.12.2026 ~14:27–14:29 UTC
**Протокол:** `702-MP002-GO01-BROWSER-BASELINE.md`, `correction-pass-1` (SHA `72f5aa19…`)
**Review snapshot:** `49b51464626dfc076ee69f3bd5ae0e969c1460b8`, tip `78fefd099e22a75e804b994e4489f2eb7dae3e69`

---

## 0 · Executive summary

Первая реальная браузерная сессия **состоялась**. Preflight пройден, дамп снят, пары собраны.

Главные результаты:

| Результат | Статус |
|---|---|
| mic-цепочка от `currentFrame` до `contentCenterSec` — корректна | **CONFIRMED** (OBSERVED + код) |
| `transport` при `rate = 1.0` идёт 1:1 с `performance` | **CONFIRMED** (slope 0.999999853) |
| `ctx/performance` ≈ 1 в пределах 2 мс | **CONFIRMED** (OBSERVED, не закон) |
| P = 1.7206 с, разброс ~9.3 мс за 32 с | **OBSERVED** (session-specific) |
| Буферы `voice`/`ref` содержат кадры нескольких generations | **CONFIRMED** (OBSERVED) |
| `refAgeMs` отрицательный на части кадров | **OBSERVED / OPEN** |
| clock slope при `rate ≠ 1`, loop, seek, background | **NOT AVAILABLE** (GO-02) |
| событийный логгер | **NOT AVAILABLE** (не был armed — моя недоработка в сценарии) |

Разрушена одна гипотеза, которую я сам же выдвигал: «slope заметно отличается от 1». На реальных данных при rate 1.0 он равен единице с точностью 1.5e-7. Зато подтвердилась главная архитектурная проблема — **смешение поколений в буферах**.

---

## 1 · Preflight

```
[true, true, true, 'bridge', 'running', 48000, false, 0→растёт, 1, false]
```

`transport`, `bridgeDump`, `s2Log` — true; `pitchOwner = 'bridge'`; AudioContext running, 48 кГц; страница видна; `playbackRate = 1`; `loopEnabled = false`; `currentTime` после загрузки трека пошёл 9.239 → 40.414. **Условие продолжения выполнено.**

Вторая попытка (после перезагрузки) дала тот же результат. `window.__s702R1Dump.clear()` вернул `undefined` — это нормально, метод `void`.

---

## 2 · Mic raw timestamp — CONFIRMED

### 2.1 · Инварианты по всем 2000 строкам дампа

| Метрика | min | max | spread | Интерпретация |
|---|---:|---:|---:|---|
| `srActual` | 48000 | 48000 | 0 | один контекст |
| `captureHopActual` | 2048 | 2048 | 0 | каденс блока |
| `C = blockStartFrame − n·2048` | **77312** | **77312** | **0** | `C₀` — абсолютный кадр старта процессора |
| `diff = currentFrameAtPost − blockStartFrame` | **2048** | **2048** | **0** | `φ = 0`, блоки выровнены по кванту |
| `D₀ = mainCtxNow − bsf/sr` | 0.0426663 | 0.1546667 | 0.1120 | `42.667 мс + d` |
| `mainCtxNow − contentCenterSec` | 0.1493330 | 0.2613330 | 0.1120 | `149.333 мс + d` |

`77312 / 48000 = 1.61067 с` — ровно `micCtx = 1.611` в строке `event=mic-init`. То есть `blockStartFrame` — **глобальный счётчик AudioContext**, а `blockStamp.ok:false / firstBadIndex:0` — ожидаемый результат, не дефект.

`149.333 мс = 7168/48000 = (F/2 + lag·H)/sr` — точно смещение content-center относительно конца блока. `d` (доставка) меняется от 0 до 112 мс, квантуется: `receiveJitterMs` наблюдался как **2.666667** и **5.333333 мс** (1 и 2 render quantum).

`blockStamp` вернул `{ok:false, firstBadIndex:0, monotonic:true}` — `monotonic` снова тавтология, как и предсказывалось.

### 2.2 · Вывод

Цепочка `currentFrame → blockStartFrame → contentCenterSec → m.timestamp → ctxTimeToTransportSec` **подтверждена реальными данными**. Никакого преобразования шкалы до моста нет. mic-метка живёт в AudioContext-секундах, затем мост переводит её в транспортные мс. `CONFIRMED`.

---

## 3 · Clock slope и калибровка — CONFIRMED

### 3.1 · Чистый фит (32 движущиеся точки, пауза исключена)

| Величина | slope | mean residual | max residual |
|---|---:|---:|---:|
| `ctx/performance` | **0.999877252** | 1.927 мс | 4.726 мс |
| `transport/performance` | **0.999999853** | **0.022 мс** | **0.088 мс** |
| `transport/ctx` | **1.000122549** | 1.933 мс | 4.738 мс |
| `outputCtx/outputPerf` (по 44 точкам) | 0.999975963 | **0.034 мс** | 0.091 мс |

То есть при `rate = 1.0`:

- транспорт идёт 1:1 с `performance` с точностью **0.022 мс**;
- AudioContext идёт с `performance` в пределах ~2 мс на 32-секундном окне;
-(parity) `transport/ctx = transport/perf × perf/ctx` выполняется.

Полный фит до исключения хвоста дал `transportPerPerf = 0.92095` с residual 1004 мс — это не расхождение часов, а **артефакт паузы**: последние 10 точек имеют `tr = 71.6068` при `perf` 289.657 → 298.302 с. Транспорт стоял ~8.6 с, а `ctx.state` оставался `'running'`.

**Урок дляprobe:** фильтр должен использовать `transport.state`/`isPlaying`, а не только `AudioContext.state`. В GO-01expression этого не было — моя недоработка.

### 3.2 · P

`P = perf/1000 − ctx`: 1.720567 → 1.720667 за 32 с, spread **9.267 мс** (по всем 44 точкам было 10.57 мс).

Сравнение сессий: 1.1676 / 1.7206 / 2.28 / 2.02 / 2.87 с. **P — свойство загрузки, а не машины.** Хардкод в коде недопустим; `ctxAnchor` надо писать живым значением.

---

## 4 · Store: смешение поколений — CONFIRMED

| Наблюдение | Значение |
|---|---|
| `voiceN` | 2435 |
| `voiceFirst.generation` | **1** |
| `voiceLast.generation` | **4** |
| `refN` | 820 |
| `refFirst.generation` | **3** |
| `refLast.generation` | **4** |
| `meta.generation` / `sessionId` | 4 / `live:track:4` |
| `meta.clockMap` | `tContent0=0, offsetSec=0, sr=1000, fwd/inv` — **`transportSlope` отсутствует** |
| `meta.sr / hopSamples / frameSamples` | 1000 / 1000 / 1000 при `deviceSr=48000` |

`generation` **присутствует в рантайм-объектах**, хотя `VoiceFrame` его не объявляет. Ровно то, что я установил в MP-002 generation semantics: тип скрывает поле, но данные его несут.

Буферы **не очищаются** при `reanchor` (S4), поэтому в одном массиве лежат кадры gen 1 и gen 4. Текущая `meta.generation` **не описывает каждый кадр**. Это прямое доказательство того, что `generation` нельзя использовать как основу epoch mapping — только как диагностическую метку.

### 4.1 · Дополнительная аномалия: отрицательный `refAgeMs`

Вearly-кадрах: `refState:'live'`, `refAgeMs = −1421.3 / −1696.3 / −1702.2` мс. Отрицательный возраст эталона означает, что reference-метка **опережает** mic-контент на ~1.4–1.7 с. Это либо page-шкала против ctx-шкалы, либо забытая переякорная метка. `OBSERVED / OPEN` — требует отдельного разбора, не закрывается текущим контрактом.

---

## 5 · Events и S2LOG

- `events.count = 0` — логгер **не был armed** (`__go01EventsOn` не вызывался). Это не дефект продукта, а пропуск в моём сценарии; фиксирую как `NOT AVAILABLE`.
- S2LOG реальной сессии: `mic-init gen=1` → `pause gen=1` → `resume gen=2` → `seek gen=3` → `first-publish gen=4`; затем стабильно `gen=4` на всех `t+60s`; финальный `pause gen=4`.
- `deltaMs = 0.0` во всех строках S2LOG: `micCtx === mainCtx` после R1b, один контекст.
- `inputLatencySec = 0.010158`, `outputLatencySec = 0.04`, `deltaMs` в mic-логах **199.5 мс** (в предыдущей сессии было 201.5 мс) — latency model перекалибровалась между загрузками. Ещё одна причина не хардкодить задержки.

---

## 6 · Что подтверждено измерением, а что выведено

**OBSERVED (измерение):**
- C, diff, D₀, `measureToReceive`, `receiveJitterMs`, `sr`;
- четыре наклона и residuals;
- P и его разброс;
- generations в `voice`/`ref`;
- отрицательный `refAgeMs`;
- последовательность S2LOG.

**DERIVED (строго из кода + измерения):**
- `C₀ = micCtx at init` ⇒ `blockStartFrame` в ctx-шкале;
- `149.333 мс = (F/2 + lag·H)/sr`;
- `transport/ctx = transport/perf × perf/ctx`;
- `generation` не может быть основой эпохи (буферы смешаны).

**CONFIRMED по коду, но не измерено в этой сессии:**
- slope при `rate ≠ 1`, loop wrap, короткий seek, suspend/background, замена AudioContext.

**NOT AVAILABLE:**
- событийный логгер;
- `tsc`/Vitest/build в клоне;
- live parity Ф1 vs старая цепочка.

---

## 7 · Что это меняет в контракте

1. `clockDomain`/`clockSourceId`/`sourceTimeSec` остаются обязательными — данные подтвердили, что `generation` insufficient.
2. `transportSlope` теперь имеет измеренное значение **~1.0 при rate 1.0**, но остаётся калибруемым полем: при `rate ≠ 1` — **NOT AVAILABLE**.
3. Freshness gate CEO обязателен: voice-буфер содержит 4 поколения, и «недавний» кадр может быть из gen 1.
4. Probe GO-02 должен логировать `transport.isPlaying`, иначе пауза снова испортит регрессию.

---

## 8 · Дальше по sequence CEO

1. ✅ GO-01 выполнен владельцем.
2. **Сейчас** — этот READ-ONLY разбор.
3. Live parity Ф1 против старой цепочки на одной и той же последовательности живых кадров.
4. Gwen5 — независимый verdict; затем Никита решает о GO на реализацию.

Код не писал. R2, AudioWorklet, MP-001, Main, production не тронуты.

---

## 9 · Готовый текст для CEO

> GO-01 выполнен и разобран: `702-MP002-GO01-OBSERVED-ANALYSIS.md`. Preflight зелёный, 2000 строк дампа, 44 пары. Mic-цепочка подтверждена: `C=77312` (=micCtx at init 1.611 с), `diff=2048`, `measureToReceive=149.333+d мс`, джиттер доставки квантуется 2.667 мс. Чистый фит по 32 движущимся точкам: `transport/perf slope 0.999999853`, residual 0.022 мс; `ctx/perf 0.999877`, residual 1.927 мс; `outputTimestamp` residual 0.034 мс. P=1.7206 с, разброс 9.3 мс — снова session-specific. Артефакт полного фита 0.92095 объяснён: хвост после pause при `ctx.state='running'`; probe надо было фильтровать по `isPlaying`. Ключевое: `voice` содержит gen 1 и gen 4 одновременно, `ref` — gen 3 и 4 при `meta.generation=4`; `generation` не годится как эпоха. Ещё найден отрицательный `refAgeMs` до −1.7 с. Events-логгер не был armed — NOT AVAILABLE,моя недоработка сценария. GO на реализацию не прошу; дальше live parity и Gwen5.

---

**Репозиторий:** HEAD `f8f33c35`, 431, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` — не менялся.
