# 702 · MP-002 · CEO CLOCK MODEL — READ-ONLY VERIFICATION

**Режим:** READ-ONLY · код не писан · репозиторий не изменён · оператор не запущен
**Локальная ветка:** `pitch-a8-sandbox` · HEAD `f8f33c357d8055f52797c6b3b4123863d9594c33`
**Публичный `main` (как его читал CEO):** `a1072dc02cb6fe7c4099103a42981b974a8305aa`
**`git merge-base HEAD origin/main`:** `ec48ea1ac9281e2ee7042d4dfaf116cce99b3b2e`
**GO на реализацию:** НЕТ

---

## 0 · СНАЧАЛА ОТВЕТ НА ВОПРОС НИКИТЫ ПРО GITHUB

`CONFIRMED` (по локальным refs):

- Публичный `origin/main` locally = `a1072dc02cb6fe7c4099103a42981b974a8305aa` — **ровно та ревизия, которую проверял CEO**.
- Локальный `HEAD` `f8f33c35…` **в публичных refs отсутствует**. `git ls-remote` по SSH из этой среды вообще недоступен (`Permission denied (publickey)`), поэтому проверить удалённые ветки напрямую я не смог; локальный remote-tracking ref показывает только `a1072dc`.
- `merge-base` — `ec48ea1…`, то есть ветки разошлись задолго до текущего HEAD.

**Вывод:** да, CEO читал более старый код. Но — важная оговорка, которую он сам не смог проверить: **все пять blob SHA в его таблице побайтово совпадают с моими локальными файлами**. См. §2. Значит его три вывода про `HybridClock`, `TransportV3` и `RateThrottler` **справедливы и для `f8f33c35`**; не проверены только утверждения про `PitchVizBridge`/ClockMap, которые он взял из моих отчётов.

**Публикация:**
- Ветку `pitchline-billy/integration-review` **не создавал**, push и Draft PR **не делал** — нет GO от Никиты, нет SSH-credentials, и дерево к публикации не готово.
- Диагностика дерева: **178 удалений + 41 модификация + 212 untracked-записей** (развёрнуто **2041 файл**). `git add -A` удалит 178 файлов и добавит 2041 — в том числе `.tmp-mockup` (727), `.tmp-v` (543), `.tmp-m4` (376), `.codebuddy`, `.opencode`, `inbox`, `PACK-*`. Это невозможно публиковать без явного отбора.
- `docs/audit/04-SECRETS.md` и `docs/audit/07-SECRETS-FULL-SWEEP.md` фигурируют в diff — их статус и содержимое надо проверять отдельно до любого push. Содержимое в чат не вывожу.
- Схема CEO (ветка → Draft PR → ревью по SHA → `docs/reviews/pitchline-billy/` с градацией `CONFIRMED/OBSERVED/DERIVED/NOT AVAILABLE/PROPOSED) принимаю. Исполнение — только после прямого GO и предоставления доступа.

---

## 1 · ВЕРДИКТ ПО ТРЁМ ПРОБЛЕМАМ CEO

| # | Утверждение CEO | Статус на `f8f33c35` |
|---|---|---|
| 1 | Наклон ClockMap = 1 неверен при `rate ≠ 1`; ошибка 24 с при 0.8× и −30 с при 1.25× за 120 с | **CONFIRMED** (арифметика и код) |
| 2 | Loop-итерация теряется: `17.0 с` первого и второго прохода неразличимы | **CONFIRMED** |
| 3 | Гонка: часы меняют rate сразу, pipeline — через 50 мс троттлинг | **CONFIRMED** с уточнением: 50 мс — **минимум между применениями**, первое применение — на следующем rAF (~16.7 мс при 60 Гц) |

Все три — реальные дефекты, не гипотезы. Ни один из них не требует браузерного замера, чтобы быть установленным как свойство кода.

---

## 2 · СВЕРКА BLOB SHA — ГЛАВНОЕ УТОЧНЕНИЕ К ОГОВОРКЕ CEO

| Файл | SHA CEO (`main`) | `git hash-object` локально | Совпало |
|---|---|---|---|
| `src/audio/engine-v3/core/HybridClock.ts` | `e67b94e7adbfff84f5600206a8ff290e81c77314` | тот же | **да** |
| `src/audio/engine-v3/core/TransportV3.ts` | `1a366dc49ee3e481054ee8ad9829c78ca5e7d749` | тот же | **да** |
| `src/audio/engine-v3/services/RateThrottler.ts` | `62460533e0a8b17239f076462d43220c9daab1b2` | тот же | **да** |
| `src/audio/engine-v3/__tests__/HybridClock.test.ts` | `68dc84fa7541c9a5e5b92a370a4bafe7d0ac112e` | тот же | **да** |
| `src/audio/engine-v3/__tests__/TransportV3.test.ts` | `70b86b0d476c27da38963ea78043ae299641bd1d` | тот же | **да** |

`CONFIRMED` — все пять. Поэтому фраза CEO «мои замечания по конкретной реализации нельзя считать аудитом нового PitchLine» **слишком осторожна** в части этих пяти файлов: они остаются byte-identical. Оговорка остаётся справедливой только для `PitchVizBridge`, `pitchviz.ts` и MP-001-копии, которых он не читал.

---

## 3 · ПРОВЕРКА ПРОБЛЕМЫ 1 — SLOPE

### 3.1 · Что реально считает мост

```
pitchviz.ts:116  export function ctxTimeToTransportSec(ctxTime: number, m: LiveClockMap): number {
pitchviz.ts:117    return m.transportAnchor + (ctxTime - m.ctxAnchor) - m.latencySec;
pitchviz.ts:118  }
```

Наклон ровно `1`. `CONFIRMED`.

### 3.2 · Что реально делает транспорт

```
HybridClock.ts:106  const perfElapsedSec = (performance.now() - this._startPerfTime) / 1000;
HybridClock.ts:109  const adjustedSec = Math.max(0, perfElapsedSec - this._totalSuspendDuration);
HybridClock.ts:110  const raw = this._startOffset + adjustedSec * this._playbackRate;
```

`d(transport)/d(perf) = rate`. `CONFIRMED`.

### 3.3 · Итоговая формула и числа CEO

```
d(transport)/d(ctx) = rate · d(perf)/d(ctx)
```

CEO прав: множитель `d(perf)/d(ctx)` в коде не учтён, и он не обязан быть 1. Его таблица арифметически верна:

| rate | 120 с → правильный проход | slope-1 | ошибка |
|---:|---:|---:|---:|
| 0.50 | 60 | 120 | **+60 с** |
| 0.80 | 96 | 120 | **+24 с** |
| 1.00 | 120 | 120 | 0 |
| 1.25 | 150 | 120 | **−30 с** |

`CONFIRMED` (DERIVED от кода).

**Но:** на данный момент **`d(perf)/d(ctx)` не измерен** — GO-01 сэмплер пар готов, данных нет. Поэтому `transportSlope` в контракте должен быть **калибруемым полем**, а не `rate`. Это уже зафиксировано в `702-MP002-FINAL-CONTRACT-READINESS.md` §8 и §10.

---

## 4 · ПРОВЕРКА ПРОБЛЕМЫ 2 — LOOP

```
HybridClock.ts:112  if (this._loopEnabled && this._loopEnd > this._loopStart) {
HybridClock.ts:113    const span = this._loopEnd - this._loopStart;
HybridClock.ts:114    if (raw >= this._loopEnd) {
HybridClock.ts:115      return this._loopStart + ((raw - this._loopStart) % span);
```

`raw` (монотонная позиция) вычисляется на `:110`, затем **заворачивается и выбрасывается**. Наружу отдаётся только `currentTime`.

- `loopIteration` в `src` — **0 совпадений**.
- `unwrappedPosition` в транспорте — **0 совпадений** (совпадения в `a8-raw-source.ts` относятся к октавному unwrapping, не к транспорту).
- `TransportV3` отдаёт только `loopEnabled`/`loopStart`/`loopEnd` (`:49-51`).
- `useAudioStore` не содержит loop-полей вообще (62 строки).

Пример CEO verify: loop `[10,20)`, старт 15, raw 17 → позиция 17, итерация 0; raw 27 → позиция 17, итерация 1. `CONFIRMED`.

**Дополнение, которого нет у CEO:** детектор разрыва моста (`|ΔcurrentTime| > 0.35`, `PitchVizBridge.tsx:425`) **не различает** оборот и seek; при коротком loop итерации теряются даже как событие. `loopcompleted` существует (`V3StatePublisher.ts:167`), но уходит на `document`, а мост слушает только `window`.

---

## 5 · ПРОВЕРКА ПРОБЛЕМЫ 3 — RACE

### 5.1 · Порядок в `TransportV3`

```
TransportV3.ts:243  setPlaybackRate(rate: number): void {
TransportV3.ts:245    this.clock.setPlaybackRate(rate);      // часы — синхронно
TransportV3.ts:246    this._dispatchRateChange(rate)         // событие — синхронно
TransportV3.ts:251    this._rateThrottler.set(rate)          // pipeline — отложенно
```

`CONFIRMED`.

### 5.2 · Что делает `RateThrottler`

```
RateThrottler.ts:19   constructor(onApply, minIntervalMs = 50)
RateThrottler.ts:25   set(rate) { this._pendingRate = rate; if (this._rafId === null) requestAnimationFrame(...) }
RateThrottler.ts:50   const now = performance.now()
RateThrottler.ts:51   if (now - this._lastApplyTime >= this._minIntervalMs) { ... onApply(rate) }
RateThrottler.ts:58   else requestAnimationFrame(...)   // ждём следующий кадр
```

Уточнение к CEO: это **не фиксированная задержка 50 мс**, а **минимальный интервал между применениями**. При первом изменении `_lastApplyTime = 0`, поэтому коллбэк срабатывает уже на следующем rAF — ≈16.7 мс при 60 Гц. 50 мс —upper bound для серии быстрых изменений.

Формула CEO `(1.0 − 0.8) · 0.050 = 0.010 с = 10 мс` — корректна как **upper bound**; при первом изменении ≈3.3 мс. `CONFIRMED` с оговоркой.

### 5.3 · Effective rate в коде уже есть, но недоступен

```
TransportV3.ts:44    private _appliedRate = 1.0;
TransportV3.ts:70      if (this._appliedRate === rate) return
TransportV3.ts:71      this._appliedRate = rate
TransportV3.ts:164     this._appliedRate = rate     // sync перед play()
```

**Геттера нет.** `grep appliedRate` даёт только эти четыре строки; все обращения — внутри класса. То есть «effective rate, который реально применил движок» в коде **есть**, но потребителю недоступен. Это дешевле, чем казалось CEO: минимум — добавить read-only getter и/или событие на момент `:71`, а не переписывать throttler.

`CONFIRMED`.

---

## 6 · ЧЕГО НЕ ХВАТАЕТ В МОДЕЛИ CEO

### 6.1 · Внутреннее противоречие: модель не содержит собственного множителя

CEO в §3 пишет правильную формулу:

```
slope = effectiveRate · d(performance)/d(ctx)
```

Но в `clock_model.py`:

```python
raw = segment.transport_start_s + (source_ctx_s - segment.ctx_start_s) * segment.effective_rate
```

То есть модель **принимает `d(perf)/d(ctx) = 1` молча**, хотя в отчёте же говорит, что это не доказано. Поле калибровки отсутствует: `ClockSegment` имеет `context_id`, `ctx_start_s`, `transport_start_s`, `effective_rate`, `loop_*` — и больше ничего. В `ClockCalibrationSegment` (§8 отчёта) множитель `performancePerSourceSecond` есть, но **в исполняемую модель он не попал**.

`CONTRADICTED` — внутреннее противоречие отчёта, не ошибка арифметики. 10/10 тестов проходят именно потому, что модель тестирует себя в предположении unit ratio.

### 6.2 · Что ещё отсутствует в модели

| Элемент контракта CEO | Есть в `clock_model.py` |
|---|---|
| `performancePerSourceSecond` / калибровка | **нет** |
| `captureSeq` | **нет** (есть только в интерфейсе §6) |
| `maxResidualMs` / quality | **нет** |
| latency (`captureDelayContextSec` / `transportOffsetSec`) | **нет** (описано в §8, не реализовано) |
| suspend/interruption как граница сегмента | **нет** |
| unvoiced / no_pitch | **нет** |
| trim истории | **нет** (сегменты живут вечно) |
| привязка `rate-applied` к реальному моменту | **нет** — есть только `effective_rate` как данное |

### 6.3 · Тесты: 10 прогонов ≠ 12 acceptance-критериев

| # из §9 отчёта CEO | Покрытие в `test_clock_model.py` | Статус в репозитории |
|---|---|---|
| 1 rate 0.5/0.8/1.0/1.25 | `test_rate_segment_projects_using_effective_rate` | частично: `HybridClock.test.ts:22` (rate задан до play) |
| 2 переход rate, граница сегмента | `test_rate_change_closes_old_interval...` | **нет теста** |
| 3 гонка throttle | `test_rate_apply_delay_creates_persistent_phase_offset` — проверяет только helper `delayed_rate_change_error`, **не ledger** | **нет теста** |
| 4 loop identity | `test_loop_wrap_retains_cycle_identity`, `test_looped_position_alone_is_not_unique` | **нет**; состояние ненаблюдаемо (нет геттера) |
| 5 поздняя доставка | `test_delayed_pre_seek_message_resolves...` | **нет теста** |
| 6 точная граница `start === end` | нет выделенного; в тесте 2 проверены 9.999/10.001, не 10.000 | **нет теста** |
| 7 pause/resume | `test_paused_segment_has_zero_slope` — только пауза, без resume | частично: `HybridClock.test.ts:67` |
| 8 замена AudioContext | `test_audio_context_replacement_is_a_distinct_clock_domain` | **нет**; нет `clockSourceId` |
| 9 suspend/interruption | **нет** | частично: `HybridClock.test.ts:30,41,52` (компенсация, но не граница калибровки) |
| 10 unvoiced timestamp | **нет** | **невозможно наблюдать** — `timestamp` отсутствует в payload |
| 11 latency unit | **нет** | **нет теста** |
| 12 сохранение истории | **нет** | **нет теста** |

Итого: 10 тестов модели покрывают полностью ~6 из 12 заявленных критериев. CEO честно пишет, что модель не есть рантайм; здесь уточняется, что она не покрывает и часть собственного списка.

---

## 7 · ИНВЕНТАРИЗАЦИЯ ПО КОДУ `f8f33c35`

### 7.1 · Что уже есть

| Сущность | Файл, строки | Состояние |
|---|---|---|
| ClockMap | `pitchviz.ts:116-118` | есть, наклон 1 |
| `LiveClockMap` | `pitchviz.ts` (тип) | 6 полей, 3 в математике |
| Bridge message handling | `PitchVizBridge.tsx:288-317` | generation ставится при приёме (`:317`) |
| `reanchor` | `PitchVizBridge.tsx:415-421` | 3 числа, без rate и без `clockSourceId` |
| Store subscription | `PitchVizBridge.tsx:424-436` | триггеры: `Δt > 0.35`, rate, isPlaying |
| rate-подписка | `V3StatePublisher.ts:48`, `:141-144`; `PitchVizBridge.tsx:429-431` | есть, на **request**-событии |
| loop state | `HybridClock.ts:41-44`, `:112-131`; `TransportV3.ts:49-51`, `:256-278` | есть в часах, **нет в сторе и мосте** |
| source timestamp mic | `pcm-capture.processor.js:27-39` → `clock-domain.ts:48-56` → `PitchEngineV2Adapter.ts:273-275`, `:481` | есть, ctx-домен |
| source timestamp vocal | `PitchEngineV2Adapter.ts:273-275`, `:289-296` | есть, page-домен (`performance.now`) |
| `_appliedRate` | `TransportV3.ts:44`, `:70-71`, `:164` | есть, **private** |
| `loopCompleted` | `V3StatePublisher.ts:164-177` | есть, `document`, мост не слушает |

### 7.2 · Чего нет совсем

- `clockSourceId` / `contextInstanceId` в сообщении
- `captureSeq`
- `clockDomain` в payload
- timestamp у `no_pitch`/`silence`
- `loopIteration`, `unwrappedPositionSec`
- публичного `appliedRate` и события `rate-applied`
- `loopEnabled` в `useAudioStore`
- `transportSlope` / калибровки `perf↔ctx`
- сегментного реестра любой формы

---

## 8 · СОПОСТАВЛЕНИЕ КОНТРАКТОВ

| Поле CEO | Эквивалент в моём контракте | Вердикт |
|---|---|---|
| `contextInstanceId` | `clockSourceId` | совпадает по смыслу; я добавляю требование «присваивать при измерении» |
| `sourceDomain` | `clockDomain` (`ctx`/`page`/`unknown`) | совпадает |
| `sourceTimeSec` / `captureSeq` | `sourceTimestamp` (+_seq_) | CEO прав, `seq` нужен; в MP-001 его **нет** |
| `[start,end)` + `contains` | `validFrom/validTo`, полуоткрытый | совпадает |
| `effectiveRate` | `rate` + отдельный `transportSlope` | у CEO одно поле на две вещи — см. §6.1 |
| `loopIteration`, `unwrappedPositionSec` | отсутствовало | принимаю, дополняет мой контракт |
| `transportSegmentId` | `epochId` | совпадает по смыслу |
| `reason` | `epochCause` | совпадает, у CEO уже есть `rate-applied`, `context-replaced` |
| `maxResidualMs` | отсутствовало | принимаю — нужно для калибровки |
| latency-контракт CEO | у меня было `latencySec` без типизации | принимаю, это реальная дыра |
| Выбор по capture time | у меня «эпоха поsupport, не по времени доставки» | совпадает |
| `mixed` / `stale` provenance | у меня есть, у CEO нет | дополнение с моей стороны; оставляю |

**Итог:** контракты совместимы и дополняют друг друга. Разница — не в архитектуре, а в деталях: CEO добавил loop-identity, applied-rate и latency-типизацию; я добавил `clockSourceId` при измерении, `mixed`/`stale` и явное разделение `rate` от измеренного `transportSlope`.

---

## 9 · МИНИМАЛЬНАЯ ГРАНИЦА ПАТЧА (НЕ ПАТЧ — ОЦЕНКА)

`PROPOSED`. Порядок от наименее рискованного.

**S0 — контракт и тесты, ноль runtime-изменений.**
Отдельный модуль реестра сегментов в `src/sandbox702/pitch/`, детерминированные тесты. Включает все 12 критериев из §9 CEO + `mixed`/`stale`. Ни один prod-файл не трогается.

**S1 — аддитивные штампы источника.**
`src/audio/pitch/types.ts`: добавить опциональные `clockDomain`, `contextInstanceId`, `captureSeq`, `timestamp` к variants `pitch`/`no_pitch`/`silence`. `PitchEngineV2Adapter.ts`: заполнять их во всех ветках, включая vocal. Это закрывает проблему unvoiced и даёт capture-time instead of receive-time. Файл **не FROZEN**.

**S2 — аддитивные геттеры, без изменения поведения.**
- `TransportV3`: `get appliedRate()` — уже есть private `appliedRate` (`:44`), геттер + событие в момент `:71`.
- `HybridClock`: `get unwrappedPositionSec()` и `get loopIteration()` — `raw` уже считается на `:110` и выбрасывается после wrap.
- `useAudioStore`: поле `loopEnabled` (или подписка на `loop-set`/`loop-cleared`).

**S3 — мост переключается на реестр.**
`PitchVizBridge.tsx`: вместо `generation` — выбор сегмента по `(clockSourceId, sourceTimestamp)`; `generation` остаётся диагностической меткой, не основой эпохи.

**S4 — калибровка.**
Подключить measured `transportSlope` из GO-01/GO-02. До замеров поле `uncalibrated`; v1 — только `loop === false`, `clockDomain === 'ctx'`, `continuity === true`.

**Что НЕ трогать:** `HybridClock` time math, `TransportV3` order of operations, `RateThrottler`, R2, AudioWorklet, MP-001, прод. CEO предлагал именно так — согласен.

---

## 10 · ПРОТИВОРЕЧИЯ С ОТЧЁТОМ CEO

| # | Что у CEO | Что по исходнику | Статус |
|---|---|---|---|
| C-1 | «Мои замечания по HybridClock/TransportV3 нельзя считать аудитом нового Pitch» | все 5 blob SHA совпадают; выводы применимы и к `f8f33c35` | **CONTRADICTED** (излишняя осторожность) |
| C-2 | `RateThrottler` даёт задержку 50 мс | это минимум между применениями; первое — на следующем rAF ≈16.7 мс | **уточнено** |
| C-3 | Модель доказывает slope-ошибку | модель молча предполагает `d(perf)/d(ctx)=1`, противореча §3 своего же отчёта | **CONTRADICTED** |
| C-4 | «effective rate надо добавить» | `_appliedRate` уже есть, но private; нужен только геттер/событие | **уточнено** (дешевле) |
| C-5 | 10/10 тестов | 10 тестов покрывают ~6 из 12 собственных критериев; suspend/unvoiced/latency/history — без тестов | **уточнено** |
| C-6 | Нужно `captureSeq` | согласен; в MP-001 `seq` не было, несмотря на утверждение Гвен5 | **CONFIRMED** |

---

## 11 · ЧТО ОСТАЛОСЬ НЕИЗВЕСТНЫМ

- `d(perf)/d(ctx)` на целевой машине — `NOT AVAILABLE` (GO-01 сэмплер готов).
- Фактический applied-rate boundary в браузере — `NOT AVAILABLE`.
- Поведение при suspend/background — `NOT AVAILABLE` (GO-02C).
- Поведение при rate 0.8 в живом треке — `NOT AVAILABLE` (GO-02B).
- Доступность GitHub для push — **Permission denied (publickey)**; draft PR не создан.

---

## 12 · РЕШЕНИЕ

**Архитектурная модель CEO принимается как направление**: piecewise, domain-tagged, selected by capture time. Три проблемы подтверждены на локальном коде. Оговорка про `main` излишне широка — пять ключевых блобов идентичны.

**Калибровочные параметры не утверждаются**: модель не включает собственный множитель `d(perf)/d(ctx)`, поэтому её 10/10 не доказывают применимость к реальной системе.

**GO на реализацию не прошу.** Сначала GO-01 (браузер, данные владельца), затем S0/S1 контракт и тесты, затем решение Никиты.

---

## 13 · СОСТОЯНИЕ РЕПО

```
HEAD:      f8f33c357d8055f52797c6b3b4123863d9594c33
branch:    pitch-a8-sandbox
status:    431 строка, SHA 1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd
```

Не менялось ни на входе, ни на выходе. Ветка не создавалась, push/PR не выполнялись, оператор не запускался, R2/AudioWorklet/MP-001/прод не тронуты.

**Единственное действие вне директории репозитория:** чтение трёх файлов CEO из `C:\Users\nikit\Downloads`.
