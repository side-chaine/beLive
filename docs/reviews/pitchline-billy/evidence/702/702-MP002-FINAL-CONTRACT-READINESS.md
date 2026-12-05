# 702 · MP-002 · FINAL CONTRACT READINESS

**Режим:** READ-ONLY · независимая проверка · код не писан · репозиторий не изменён
**Репозиторий:** `side-chaine/beLive` · ветка `pitch-a8-sandbox`
**HEAD на входе:** `f8f33c357d8055f52797c6b3b4123863d9594c33`
**HEAD на выходе:** `f8f33c357d8055f52797c6b3b4123863d9594c33`
**`git status` на входе:** 431 строка, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`
**`git status` на выходе:** 431 строка, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`
**Изменений нет.** Оператор не запускался. GO не выдавался. R2, AudioWorklet, MP-001, прод не тронуты.

> **Важно про состояние репо:** `PitchVizBridge.tsx` в основном репо имеет SHA `4aa633e8…`, `pitchviz.ts` — `c3ef2bca…`, то есть **до-MP-001** версии. Это правильно: MP-001 применён только в изолированной копии `/home/nikit/mp-001/beLive`. Все выводы ниже относятся к основному репо и к MP-001 не относятся.

---

## 0 · ИСПОЛЬЗОВАННЫЕ ИСТОЧНИКИ (полный SHA-256)

| Файл | SHA-256 | Строк |
|---|---|---|
| `src/audio/engine-v3/integration/V3StatePublisher.ts` | `a3307b66ddf6ee00be73e3797f43629a64727f6e00d3f8d339c7e8b453c2e35c` | 229 |
| `src/audio/engine-v3/core/HybridClock.ts` | `25033c3a3aa7831578f4b5efcb504fd6583148da651fd6edd538ad6c6b51abba` | 176 |
| `src/audio/engine-v3/core/TransportV3.ts` | `079e9f59f37abe8c8dde9501a0d7365ec6a7ca26f14c1f479d06638de5a32fd6` | 323 |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | 460 |
| `src/sandbox702/pitch/pcm-capture.processor.js` | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` | 47 |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` | 673 |
| `src/sandbox702/pitch/clock-domain.ts` | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` | 201 |
| `src/sandbox702/pitch/config.ts` | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` | 39 |
| `src/sandbox702/pitch/dip-select.ts` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` | 146 |
| `src/sandbox702/pitch/pitchviz.ts` | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` | 371 |
| `src/Rehearsal/bridge/rehearsal-trigger.bridge.ts` | `4eeb75fb54c7d39eb3aecf8e1da717b92d03a363b1c4029b8117485ffa76c876` | 425 |
| `src/stores/audio.store.ts` | `903fda7e24b248e74207e8b0f3f8fd9ca8f3c6e93ef57580a8a93142bf5daba0` | 62 |
| `js/audio-facade-v3.js` | `3a2a64e4c31d14af1244d86446399af0f5fe50b81278cbc86b192be5814d9e67` | 294 |

> Все SHA в таблице пересчитаны `sha256sum` в основном репо на HEAD `f8f33c35`. Ни одно значение не восстановлено по памяти.

---

## 1 · EXECUTIVE SUMMARY

**Три позиции CEO подтверждены, одна уточнена, одна опровергнута — и опровергнута моя собственная прошлая «поправка», которую CEO принял.**

1. **`dt_eff ≥ 0.05/rate` — снято (CEO прав).** Но причина не та, что названа: `0.05` — это гейт на **значение транспорта**, а 50 мс — отдельный гейт на **стенное время**. Оба — только нижние границы, и они комбинируются, а не заменяют друг друга. Точная модель — §2.2. **CONFIRMED-коррекция.**

2. **Пороги `D₀ < 200 мс` / `> 1 с` — сняты (CEO прав).** Происхождение `currentFrame` закрывается спецификацией Web Audio, а не эмпирикой. Runtime остаётся проверкой реализации цепочки. **CONFIRMED-коррекция.**

3. **`outputLatency` как универсальная поправка — снято (CEO прав).** Но разбор Rehearsal идёт дальше: там **неверный знак И неверный домен**. `ae.getCurrentTime()` возвращает транспорт, а не `AudioContext`. То есть выражение не является проекцией вообще, а не «проекцией с ошибкой знака». **CONFIRMED + новая находка.**

4. **`currentFrameAtPost − blockStartFrame ≈ F` — уточнено.** Это не «≈ F» с произвольным допуском, а **ровно `F + φ`, где `φ ∈ [0, 128)` — фаза блока относительно render quantum**, и она **константа на всю жизнь процессора**, потому что `2048 ≡ 0 (mod 128)`. Следствие: `residual` не «тождественно ноль» (как я утверждал и как принял CEO), а **константа в `[0, 2.667) мс`**. **CONTRADICTED (моё).**

5. **Формула support `[ts + lag·H ± F/2)` — неверна, и это была моя ошибка, которую CEO принял.** Правильно `[ts − F/2, ts + F/2)`. Причина: `ts` уже лаг-компенсирован (`clock-domain.ts:50` вычитает `lag·H`), поэтому добавление `lag·H` назад считает лаг дважды. **CONTRADICTED (моё).**

6. **`blockStampOk` — наполовину слепой гейт.** Флаг `monotonic` **структурно не может быть `false`**: `samplesFed` в дампе вычисляется как `(n+1)·hop` (`PitchEngineV2Adapter.ts:191`), а не измеряется. Значит весь чек сводится к одному биту: `C₀ === 0`. **Новая находка, CONFIRMED.**

7. **Главное для контракта:** у моста **нет доступа к loop-состоянию** — `useAudioStore` не содержит ни `loopEnabled`, ни `loopStart/loopEnd` (`audio.store.ts`, 62 строки, grep пуст). Поэтому правило «эпохи только при `loopEnabled === false`» **сегодня нереализуемо без нового поля или нового источника**. Это не оговорка, а требование к контракту.

8. **Короткий seek перестаёт быть риском, если брать семантическое событие.** `TransportV3.seek()` диспатчит `seek` **безусловно** (`TransportV3.ts:215`), и `V3StatePublisher` публикует его в стор **без порога** (`:85-97`). То есть информация о любом seek уже есть — её теряет только пороговый детектор моста. **PROPOSED:** заменить порог на событие, порог оставить fallback'ом для необнаруженных wrap'ов.

**Вердикт:** контракт Epoch Ledger **можно утвердить без runtime-замеров** — как набор инвариантов и как форму с полем `transportSlope`, оставленным калибруемым. **Нельзя** утверждать численные значения наклона и нельзя разрешать v1 вне `loop === false`. Подробно — §10.

---

## 2 · PUBLISHER CADENCE / LOOP / SEEK

### 2.1 · Фактическая цепочка

`V3StatePublisher` → `useAudioStore.setCurrentTime()` → `useAudioStore.subscribe()` в мосте → `reanchor`.

Три звена, и каждое имеет свой гейт.

**Звено 1 — rAF-цикл с гейтом на стенное время.** `CONFIRMED`

```
V3StatePublisher.ts:58   this._rafHandle = requestAnimationFrame(this._tickLoop);
V3StatePublisher.ts:156  private _tickLoop = (): void => {
V3StatePublisher.ts:157    this._rafHandle = requestAnimationFrame(this._tickLoop)
V3StatePublisher.ts:158    if (this.transport.state !== 'playing') return
V3StatePublisher.ts:159    const now = performance.now()
V3StatePublisher.ts:160    if (now - this._lastTickAt < 50) return
V3StatePublisher.ts:161    this._lastTickAt = now
```

Это **50 мс по `performance.now()`**, то есть по стенным часам. Не по транспорту. Цикл не запускается, если транспорт не `playing` (`:158`) — на паузе тиков нет вообще.

**Звено 2 — гейт на значение транспорта.** `CONFIRMED`

```
V3StatePublisher.ts:200  private _publishTickIfChanged(currentTime: number): void {
V3StatePublisher.ts:201    if (Math.abs(currentTime - this._lastPublishedTime) < TICK_EPSILON_SEC) return;
V3StatePublisher.ts:202    this._lastPublishedTime = currentTime;
V3StatePublisher.ts:203    useAudioStore.getState().setCurrentTime(currentTime);
```

`TICK_EPSILON_SEC = 0.05` (`:10`) — это **50 мс транспорта**, а не интервал вызова. Гейт сравнивает значение с **последним опубликованным**, а не с предыдущим тиком.

**Звено 3 — подписка.** `CONFIRMED`

```
PitchVizBridge.tsx:424  const unsubStore = useAudioStore.subscribe((s, prev) => {
```

Подписка zustand-стора синхронна: обработчик вызывается внутри `setState`. Значит `s.currentTime` и `getAudioCtx()?.currentTime` читаются в один и тот же момент — **рассинхрона якорей нет**. Это снимает подозрение, которое я сам же не проверил в прошлом проходе.

### 2.2 · Модель `dt_eff` — точная, вместо `0.05/rate`

`CONFIRMED` (геометрия) + `DERIVED` (числа).

Два гейта работают последовательно и имеют **разную размерность**:

- гейт A (`:160`) — 50 мс **стенных**;
- гейт B (`:201`) — 50 мс **транспортных**, то есть `0.05/rate` стенных.

Публикация происходит, когда выполнены оба:

```
dt_eff ≥ max(50 мс, 50 мс / rate)          [нижняя граница, стенных]
dt_eff = ближайшая точка сетки rAF ≥ этой границы
```

Сетка rAF при 60 Гц — 16.667 мс, и гейт A отсекает всё, что ближе 50 мс, поэтому фактический шаг тика — **66.667 мс** (четыре кадра), а не 50.

| rate | нужно транспорта | нужно стенных | шаг тика | `dt_eff` |
|---|---|---|---|---|
| 1.0 | 50 мс | 50 мс | 66.667 мс | **66.7 мс** |
| 0.8 | 62.5 мс | 62.5 мс | 66.667 мс (0.8·66.7 = 53.3 ≥ 50) | **66.7 мс** |
| 0.7 | 71.4 мс | 71.4 мс | 133.33 мс (0.7·66.7 = 46.7 < 50) | **133.3 мс** |
| 0.5 | 100 мс | 100 мс | 200 мс (три кадра) | **200 мс** |
| 1.0, дисплей 120 Гц | 50 мс | 50 мс | 50 мс | **50 мс** |
| любой, вкладка скрыта | — | 250 мс | 250 мс (`setInterval`) | **250 мс** |
| любой, вкладка заморожена | — | ∞ | — | **не публикуется** |

**Верхней границы у `dt_eff` нет.** Нагрузка главного потока, троттлинг rAF, фоновая вкладка — всё увеличивает его без предела. Поэтому любое правило, выведенное из «`dt_eff` примерно 50 мс», неверно как инвариант.

**Фоновый режим:** `_onVisibilityChange` (`:214-228`) поднимает `setInterval(250)` (`BACKGROUND_FALLBACK_MS = 250`, `:11`), потому что rAF в скрытой вкладке останавливается. Гейт A при этом продолжает работать — 250 > 50, поэтому не мешает.

### 2.3 · Точное условие моста

`CONFIRMED`

```
PitchVizBridge.tsx:425  if (s.currentTime !== prev.currentTime && Math.abs(s.currentTime - prev.currentTime) > 0.35) {
PitchVizBridge.tsx:426    logS2('seek');
PitchVizBridge.tsx:427    reanchor(s.currentTime);
```

Условие — **разница двух опубликованных значений**, не величина действия пользователя. Между публикациями транспорт продолжает двигаться, поэтому наблюдаемая разница зависит от направления и от `dt_eff`.

Пусть действие сместило транспорт на `Δ` (вперёд — плюс, назад — минус), а между публикациями прошло `dt_eff` при rate `r`.

```
наблюдаемое = r·dt_eff + Δ
обнаружено  ⇔ |r·dt_eff + Δ| > 0.35
```

Отсюда четыре разных порога, а не один:

| действие | условие обнаружения | при r = 1, `dt_eff` = 66.7 мс |
|---|---|---|
| seek вперёд | `Δ > 0.35 − r·dt_eff` | **Δ > 0.283 с** |
| seek назад | `Δ > 0.35 + r·dt_eff` | **Δ > 0.417 с** |
| один оборот loop | `span > 0.35 + r·dt_eff` | **span > 0.417 с** |
| `k` оборотов | `span > (0.35 + r·dt_eff)/k` | `k=2` → **0.208 с**; `k=3` → **0.139 с** |

Три следствия, которых не было ни в моих прошлых документах, ни в постановке CEO:

**(а) Асимметрия.** Вперёд детектируется легче, чем назад, ровно на `r·dt_eff`. При rate 1 это ≈ 67 мс разницы в пороге.

**(б) Порог не является константой в терминах пользователя.** При rate 0.5 и `dt_eff` = 200 мс seek вперёд на **150 мс** уже обнаружен, а назад на 550 мс — ещё нет. Утверждение «до 0.35 с не обнаруживается» ложно в обе стороны.

**(в) Детектор немонотонен по `span`.** Один оборот петли 0.30 с не обнаруживается (0.30 < 0.417), а **два** оборота той же петли между публикациями — обнаруживаются (0.60 > 0.417). То есть маленькая петля может дать эпоху, а чуть большая — нет, в зависимости от числа оборотов, попавших в окно между публикациями.

**Чего `TICK_EPSILON_SEC` НЕ делает.** `CONTRADICTED` (моё прошлое утверждение «меньше 50 мс вообще не публикуется»).

Гейт `:201` применяется только к значениям из тик-цикла. Дискретный seek идёт другим путём:

```
V3StatePublisher.ts:85   publishSeek(currentTime, duration) {
V3StatePublisher.ts:87     useAudioStore.getState().setCurrentTime(currentTime);
V3StatePublisher.ts:88     this._lastPublishedTime = currentTime;
```

Порога нет. Любой seek — включая 10 мс — доходит до стора. Теряется он **не в publisher'е, а в мосте**, на `:425`. Это существенно: информация о seek не уничтожается, она просто не используется.

То же с `_onStateChange` (`:106-139`): смена состояния публикуется немедленно, без троттлинга (`:116-121`).

### 2.4 · Loop: чего мост не видит вообще

`CONFIRMED` — и это важнее порогов.

**Loop-состояния в сторе нет.**

```
grep "loopEnabled|loopStart|loopEnd" src/stores/audio.store.ts   →  пусто (файл 62 строки)
grep "loopEnabled" src/sandbox702/PitchVizBridge.tsx             →  пусто
```

Loop живёт в `HybridClock` (`:41-44`, `:121-131`) и доступен через `TransportV3.loopEnabled` (`:49`). Но мост не имеет ссылки на `TransportV3` и не подписан ни на одно loop-событие.

Значит правило «разрешать live-эпохи только при `loopEnabled === false`» **сегодня невыполнимо**: мост не может узнать значение этого флага. Нужно либо поле в сторе, либо ссылка на транспорт, либо подписка на `loop-set`/`loop-cleared` (`document`, `TransportV3.ts:263-266`, `:281-284`).

**Петля ломает карту сильнее, чем кажется.** `HybridClock.getCurrentTime()` (`:112-117`) заворачивает позицию:

```
HybridClock.ts:112  if (this._loopEnabled && this._loopEnd > this._loopStart) {
HybridClock.ts:114    if (raw >= this._loopEnd) {
HybridClock.ts:115      return this._loopStart + ((raw - this._loopStart) % span);
```

Транспорт становится **немонотонным**, а карта моста (`pitchviz.ts:116-118`) линейна по ctx и монотонна по построению. После каждого пропущенного оборота `tContent` уезжает вперёд на `span`, и ошибка **накапливается**: петля 0.3 с, пропущенная 10 раз, даёт 3 с.

**Дополнительно:** включение loop вызывает `seek(clock.getCurrentTime())` (`TransportV3.ts:261`), выключение — `seek(resyncTime)` (`:278`). Оба диспатчат `seek` и публикуются без порога. То есть включение/выключение loop **само по себе** может не дать эпоху, если смещение мало.

### 2.5 · Band, где событие есть, а эпохи нет

`CONFIRMED` + `DERIVED`.

Publisher **сам** детектирует оборот и диспатчит `loopcompleted` (`:164-177`):

```
V3StatePublisher.ts:164  if (this.transport.loopEnabled && this._lastTickTimeForLoop >= 0) {
V3StatePublisher.ts:165    if (t < this._lastTickTimeForLoop - 0.25) {
V3StatePublisher.ts:167      document.dispatchEvent(new CustomEvent('loopcompleted', { ... }))
```

Порог здесь **0.25**, а не 0.35, и база сравнения — предыдущий **тик**, а не предыдущая публикация. При rate 1 и `dt_eff` 66.7 мс событие срабатывает при `span > 0.317 с`, а мост переякоривается при `span > 0.417 с`.

**Полоса `span ∈ (0.317, 0.417]`:** событие `loopcompleted` уже отправлено, а мост его не слышит и эпоху не создаёт. Мост не подписан на `document` вообще — все его слушатели на `window` (`:403`, `:409`).

Это не гипотетическая дыра: она воспроизводима при любой петле в этом диапазоне.

### 2.6 · Что гарантированно обнаруживается

| Случай | Статус | Условие |
|---|---|---|
| pause / resume | **гарантированно** | `s.isPlaying !== prev.isPlaying` (`:435`), без порога |
| rate change | **гарантированно** | `s.playbackRate !== prev.playbackRate` (`:429`), без порога |
| seek вперёд | зависит от `Δ` | `Δ > 0.35 − r·dt_eff` |
| seek назад | зависит от `Δ` | `Δ > 0.35 + r·dt_eff` |
| один оборот loop | зависит от `span` | `span > 0.35 + r·dt_eff` |
| `k` оборотов | зависит от `k` | `span > (0.35 + r·dt_eff)/k` |
| оборот в полосе (0.317, 0.417] | **не обнаруживается**, хотя событие есть | `loopcompleted` не слушается |
| фоновая вкладка, возврат | **ложная эпоха** | накопленное время > 0.35 даёт reanchor без разрыва |
| замороженная вкладка | **не обнаруживается** | публикаций нет |

Про ложную эпоху при возврате из фона: разрыв — не разрыв, но `|Δt| > 0.35` выполняётся, поэтому `generation` инкрементируется. Карта при этом остаётся **правильной** (якоря читаются в один момент), но эпоха дробится без причины. Для агрегатов это безвредно; для подсчёта «сколько эпох» — нет.

---

## 3 · CURRENTFRAME И SOURCE TIMESTAMP

### 3.1 · Происхождение — закрыто спецификацией, не эмпирикой

`CONFIRMED` (спецификация + код).

Спецификация Web Audio определяет `AudioWorkletGlobalScope.currentFrame` как значение внутреннего счётчика соответствующего `BaseAudioContext`. Это **глобальная шкала контекста**, не локальный счётчик узла. Вопрос закрыт; `D₀` больше не используется как арбитр.

Код это подтверждает независимо:

```
pcm-capture.processor.js:1   /* global currentFrame, sampleRate */
pcm-capture.processor.js:27  // First sample of a new accumulator block. currentFrame is the frame
pcm-capture.processor.js:28  // index of the first sample of THIS 128-sample render quantum.
pcm-capture.processor.js:29  this._blockStartFrame = currentFrame + i;
```

`blockStartFrame` — абсолютный номер кадра контекста для первого сэмпла блока. `CONFIRMED`.

### 3.2 · Цепочка `currentFrame → m.timestamp` — пять звеньев

| # | Звено | Источник | Статус |
|---|---|---|---|
| 1 | `currentFrame` = счётчик `BaseAudioContext` | спецификация W3C + `processor:27-29` | **CONFIRMED** |
| 2 | `blockStartFrame = currentFrame + i`, абсолютный | `processor:29` | **CONFIRMED** |
| 3 | `s = blockStartFrame + F/2 − lag·H` | `clock-domain.ts:50` | **CONFIRMED** |
| 4 | `ts = s / sampleRate` | `clock-domain.ts:53` | **CONFIRMED** |
| 5 | `_emit({ timestamp: tContentSec })` без преобразования шкалы | `PitchEngineV2Adapter.ts:481` | **CONFIRMED** |
| 6 | мост трактует `m.timestamp` как ctx-секунды | `PitchVizBridge.tsx:309-310` | **CONFIRMED** |

Параметры: `F = 2048` (`config.ts:21`), `H = buf.length = 2048` (`PitchEngineV2Adapter.ts:257` — «реальный каденс = 2048; `config.hop` не участвует»), `lag = 3` (`config.ts:27`). Значит `lag·H = 6144` сэмплов = 128 мс при 48 кГц.

**Звено 5 — ключевое для отсутствия двойного преобразования.** `tContentSec` — уже секунды контекста, и мост передаёт их в `ctxTimeToTransportSec(m.tMs / 1000, cm)` (`:310`). Никакого второго пересчёта шкалы по дороге нет. `CONFIRMED`.

### 3.3 · Что именно проверяет `blockStampOk` — и почему это один бит

`CONFIRMED` + новая находка.

```
dip-select.ts:130  export function blockStampOk(
dip-select.ts:131    rows: readonly { n: number; blockStartFrame: number; samplesFed: number }[],
dip-select.ts:132    captureHopSamples: number,
dip-select.ts:133  ): { ok: boolean; firstBadIndex: number | null; monotonic: boolean } {
dip-select.ts:137    if (r.blockStartFrame !== r.n * captureHopSamples && firstBad === null) {
dip-select.ts:140    if (i > 0 && rows[i].samplesFed - rows[i - 1].samplesFed !== captureHopSamples) {
dip-select.ts:141      monotonic = false;
```

Сравниваются два **разных начала отсчёта**: `blockStartFrame` (от контекста) и `n·H` (от нуля процессора). Разница:

```
C = blockStartFrame − n·H = C₀ = кадр контекста, на котором процессор начал первый блок
```

`C₀` — **константа на всю жизнь процессора**, потому что `blockStart_{n+1} = blockStart_n + 2048`. Значит чек возвращает `ok = (C₀ === 0)`. Микрофон стартует при уже работающем контексте, поэтому `C₀` порядка сотен тысяч кадров и `ok` **обязан** быть `false`. `CONFIRMED` — и это нормальный результат, а не приговор штампу.

**Флаг `monotonic` не может быть `false`.** `samplesFed` в дампе не измеряется, а вычисляется:

```
PitchEngineV2Adapter.ts:191  samplesFed: (n + 1) * args.hop,
```

Значит `rows[i].samplesFed − rows[i−1].samplesFed = hop` **тождественно**, при любых данных. Условие `:140` никогда не выполнится. Вторая половина гейта — тавтология. `CONFIRMED`, новая находка.

Итог: `blockStampOk` содержит **один** содержательный бит (`C₀ === 0`) и один фиктивный. Как проверка шкалы он не работает — что и было установлено в прошлом проходе; теперь известно, что он не работает и как проверка монотонности.

### 3.4 · `currentFrameAtPost − blockStartFrame`: константа, а не `F`

`CONFIRMED` + `DERIVED`. Это **исправление моего прошлого утверждения**, которое CEO принял как «residual ≡ 0».

```
pcm-capture.processor.js:33  this.port.postMessage({
pcm-capture.processor.js:35    blockStartFrame: this._blockStartFrame,
pcm-capture.processor.js:36    currentFrameAtPost: currentFrame + ch.length,
```

`currentFrameAtPost` — конец того render quantum, в котором блок **завершился**. Если блок начался со смещением `o` внутри кванта (`o = blockStartFrame mod 128`), то квант завершения кончается на `blockStartFrame + 2048 + (128 − o)`. Отсюда:

```
currentFrameAtPost − blockStartFrame = F + φ,   φ = (128 − o) mod 128 ∈ [0, 128)
```

Поскольку `2048 ≡ 0 (mod 128)`, фаза `o` **не меняется** от блока к блоку. Значит `φ` — константа, и вся разница — константа `F + φ`.

Следствие для `residual`:

```
residual = delta_ms − receiveJitterMs = (cfp − bsf − F)/sr · 1000 = φ/sr · 1000 ∈ [0, 2.667) мс
```

Не ноль, а **константа в пределах 2.667 мс** (один render quantum при 48 кГц). `CONTRADICTED` — моё прошлое «тождественно сокращается» верно только при `o = 0`.

Практическая ценность: это **проверяемый инвариант из одного дампа**. Если `cfp − bsf` одинаков во всех строках — реализация цепочки корректна. Если различается — дефект. Допуск не нужен, нужно точное равенство.

**Проверка «`cfp − bsf ≈ F`» в постановке CEO требует поправки:** допуск должен быть `[F, F + 128)`, а не «около F». Иначе корректная реализация с `o ≠ 0` даст ложное расхождение до 2.667 мс.

---

## 4 · `getOutputTimestamp()`: МАТЕМАТИКА И СУЩЕСТВУЮЩИЙ КОД

### 4.1 · Спецификация

`CONFIRMED`.

`getOutputTimestamp()` возвращает связанную пару: `contextTime` — время аудиосэмпла, который сейчас уходит на выход, в шкале контекста; `performanceTime` — оценка того же момента в шкале `performance.now()`.

Прямое преобразование (ctx → page):

```
P(C) = P_out + (C − C_out)·1000
```

Обратное (page → ctx):

```
C(P) = C_out + (P − P_out)/1000
```

Обе формулы — аффинные с наклоном 1. Ни `outputLatency`, ни `baseLatency` в них не входят: это преобразование **координат**, а не акустики. `CONFIRMED`.

### 4.2 · Что делает Rehearsal — две ошибки, не одна

`CONFIRMED`.

```
rehearsal-trigger.bridge.ts:289  const ts = ae.audioContext.getOutputTimestamp();
rehearsal-trigger.bridge.ts:290  const anchorWall = ts.performanceTime + (ts.contextTime - ae.getCurrentTime()) * 1000;
rehearsal-trigger.bridge.ts:291  if (Math.abs(anchorWall - performance.now()) > 200) {
```

**Ошибка 1 — знак.** По спецификации проекция точки `C` есть `P_out + (C − C_out)·1000`. Код считает `P_out + (C_out − C)·1000`, то есть `P_out − (C − C_out)·1000`. Знак перевёрнут: выражение даёт **зеркальную** оценку, а не проекцию. Ответ на вопрос CEO «какой знак правильный»: **плюс**, `(C − C_out)`, и в коде стоит минус.

**Ошибка 2 — домен, и она серьёзнее.** `ae.getCurrentTime()` возвращает **транспорт**, а не время контекста:

```
js/audio-facade-v3.js:15  getCurrentTime() {
js/audio-facade-v3.js:17    const t = window.__belive && window.__belive.transport;
js/audio-facade-v3.js:18    const tc = t && typeof t.currentTime === 'number' ... ? t.currentTime : null;
js/audio-facade-v3.js:19    if (tc !== null) {return tc;}
```

Это `transport.currentTime` (секунды от начала трека), а `ts.contextTime` — секунды от создания `AudioContext`. Вычитание величин с разными началами отсчёта не даёт ничего осмысленного. Даже с исправленным знаком выражение не станет проекцией: нужен `ae.audioContext.currentTime`, а не `ae.getCurrentTime()`.

**Вывод:** фрагмент нельзя объявлять правильной реализацией — ни по знаку, ни по домену. Его назначение (диагностический cross-check дрейфа) разумно, реализация — нет. Код не меняю: это вне текущего задания и вне моего мандата.

### 4.3 · Где `outputLatency` нужен, а где это ошибка

| Задача | `outputLatency` | Почему |
|---|---|---|
| перевод ctx-координаты в page-координату | **не нужен** | чистое преобразование координат, смещение сокращается |
| оценка наклона `ctx/performance` по серии пар | **не нужен** | константа сокращается в производной |
| привязка к **слышимому** моменту (акустика) | **нужен** | `ts.contextTime` относится к выходному сэмплу, физическая задержка до динамика — отдельная величина |
| калибровка ref `AnalyserNode` по чтению | **не нужен** | анализатор читает граф в точке рендера, не на выходе |
| вычисление `P = perf − ctx` из пары | **нельзя** | `perf − ts.contextTime·1000 = P + outputLatency`; это не `P` |

Последняя строка — причина, по которой `getOutputTimestamp()` **не заменяет** измерение `P` из `performance.now()` и `ctx.currentTime` в одном тике. Пара атомарна и потому хороша для **наклона** (константа сокращается), но её абсолютное начало смещено на `outputLatency`.

`CONFIRMED` + `DERIVED`.

### 4.4 · Применимость к ref `AnalyserNode`

`DERIVED`.

Измерение в ref-пути происходит **на чтении**, а не на акустическом выходе: `_analyser.getFloatTimeDomainData(buf)` (`PitchEngineV2Adapter.ts:252`) в тике `setInterval(46)`. Значит:

- `outputLatency` в эту калибровку входит **как ошибка**, потому что читается граф, а не динамик;
- пара `getOutputTimestamp()` для этой задачи **избыточна**: достаточно `{performance.now(), ctx.currentTime}` в одном тике, что уже есть как прецедент в `logS2` (`PitchVizBridge.tsx:186-204`);
- `getOutputTimestamp()` остаётся полезен как **независимая вторая пара** для оценки наклона: у неё атомарность гарантирована, у наших двух чтений — только порядком строк.

Рекомендация: для ref-калибровки брать обе пары и сравнивать наклоны. Расхождение наклонов укажет на джиттер `setInterval`, а не на дрейф часов. `PROPOSED`.

---

## 5 · BACKGROUND / SUSPEND

### 5.1 · Как устроен обработчик

`CONFIRMED`.

```
HybridClock.ts:61  private _onStateChange = (): void => {
HybridClock.ts:63    const s = this.ctx.state as AudioContextState | 'interrupted';
HybridClock.ts:64    if ((s === 'suspended' || s === 'interrupted') && this._state === 'playing' && this._suspendedAtPerf === 0) {
HybridClock.ts:65      this._suspendedAtPerf = performance.now();
HybridClock.ts:66      this.events.onInterrupted?.();
HybridClock.ts:67    } else if (s === 'running' && this._suspendedAtPerf > 0) {
HybridClock.ts:68      const sleepSec = (performance.now() - this._suspendedAtPerf) / 1000;
HybridClock.ts:69      this._totalSuspendDuration += sleepSec;
HybridClock.ts:70      this._suspendedAtPerf = 0;
HybridClock.ts:71      this.events.onResumed?.(sleepSec);
```

Начало паузы фиксируется в момент **прихода события**, а не в момент фактической остановки. Возобновление — тоже. `_totalSuspendDuration` только **накапливается** (`+=`), не пересчитывается.

Повторные переходы: гард `_suspendedAtPerf === 0` (`:64`) не даёт перезаписать начало, если события `suspended` идут подряд (например `interrupted` → `suspended` на iOS). `CONFIRMED`.

### 5.2 · Две дыры, обе подтверждены кодом

**Дыра 1 — смена rate или seek во время паузы стирает компенсацию.** `CONFIRMED`.

```
HybridClock.ts:133  setPlaybackRate(rate: number): void {
HybridClock.ts:135    if (this._state === 'playing') {
HybridClock.ts:136      this._startOffset = this.getCurrentTime();
HybridClock.ts:137      this._startPerfTime = performance.now();
HybridClock.ts:138      this._totalSuspendDuration = 0;
HybridClock.ts:139      this._suspendedAtPerf = 0;
```

То же в `seek()` (`:91-95`). `_state` — это состояние **часов**, оно остаётся `'playing'` при приостановленном контексте. Значит если пользователь меняет rate (или делает seek) в момент, когда контекст приостановлен, `_suspendedAtPerf` обнуляется. Следующее событие `running` увидит `_suspendedAtPerf === 0` и **не начислит** паузу. `_totalSuspendDuration` тоже обнулён. Итог: вся пауза не скомпенсирована, транспорт уходит **вперёд** на её длительность.

**Дыра 2 — позднее событие.** `DERIVED`.

Если вкладка заморожена, `statechange` может быть доставлен позже фактической остановки. Тогда `_suspendedAtPerf` ставится позже, `sleepSec` выходит меньше реального, компенсация неполная, транспорт уходит вперёд на недоучтённый остаток. Симметрично: если событие `running` потеряно (WebKit, о чём предупреждает собственный комментарий `:24-28`), `_suspendedAtPerf` остаётся ненулевым, и до следующего `statechange` компенсация не происходит вообще.

**Обратное направление тоже возможно:** если событие `suspended` доставлено с задержкой, но `running` — вовремя, `sleepSec` окажется **больше** реального, и транспорт уйдёт назад. Знак ошибки зависит от того, какое из двух событий опоздало.

### 5.3 · Последствия для ClockMap

`DERIVED`.

Карта моста — `ctx`-базовая: `tContent = transportAnchor + (ctx − ctxAnchor) − latency`. Транспорт — `perf`-базовый: `transport = offset + (perf − S)·rate`.

Если контекст был приостановлен и компенсация неполная, то за время паузы `ctx` не рос, а `perf` рос. Карта за паузу **не продвинулась** (правильно), транспорт **продвинулся** (неправильно). После возобновления расхождение равно недокомпенсированной паузе и **сохраняется**, пока не случится reanchor. При `rate = 1` это ошибка `tContent` в секундах, равная длительности паузы.

**Вывод для контракта:** `AudioContext.statechange` — это **граница эпохи**, а не косметика. Любой переход `running ↔ suspended/interrupted` меняет отношение `ctx → transport`, то есть меняет наклон карты. Значит новая эпоха обязательна, и `epochCause` должен включать `ctx-suspend` / `ctx-resume`. `PROPOSED`, следует из `DERIVED`.

### 5.4 · Исправленный READ-ONLY probe

`PROPOSED` (выражение), `NOT AVAILABLE` (данные).

Запускать в авторизованной сессии, вручную, только чтение. Массив создаётся **сразу** — исправление бага, который CEO нашёл в прошлой версии (`const a` внутри IIFE).

```js
// 1) Инициализация — ОДИН раз, до эксперимента
window.__bg = [];
window.__bgStop = false;
window.__bgOn = function () {
  const ac = window.audioEngine && window.audioEngine.audioContext;
  const tr = window.__belive && window.__belive.transport;
  if (!ac) { console.warn('no AudioContext'); return; }

  // запись по таймеру
  const id = setInterval(function () {
    if (window.__bgStop) return;
    window.__bg.push({
      k: 'tick',
      perf: performance.now(),
      ctx: ac.currentTime,
      state: ac.state,
      hidden: document.hidden,
      tr: tr ? tr.currentTime : null,
      rate: tr ? tr.playbackRate : null,
      tsCtx: (function(){ try { return ac.getOutputTimestamp().contextTime } catch(e){ return null } })(),
      tsPerf: (function(){ try { return ac.getOutputTimestamp().performanceTime } catch(e){ return null } })()
    });
  }, 250);

  // события
  const onState = function () { window.__bg.push({ k: 'statechange', perf: performance.now(), ctx: ac.currentTime, state: ac.state }); };
  const onVis   = function () { window.__bg.push({ k: 'visibilitychange', perf: performance.now(), ctx: ac.currentTime, hidden: document.hidden, state: ac.state }); };
  ac.addEventListener('statechange', onState);
  document.addEventListener('visibilitychange', onVis);

  window.__bgOff = function () {
    window.__bgStop = true;
    clearInterval(id);
    ac.removeEventListener('statechange', onState);
    document.removeEventListener('visibilitychange', onVis);
    console.log('stopped, rows =', window.__bg.length);
  };
  console.log('armed, rows =', window.__bg.length);
};
```

**Порядок эксперимента:** `__bgOn()` → перевести вкладку в фон на ~30 с → вернуться → `__bgOff()` → `copy(JSON.stringify(window.__bg))`.

**Критерии чтения:**

| Наблюдение | Что означает |
|---|---|
| есть `statechange` с `state:'suspended'`, затем `'running'`, и `Δperf` между ними ≈ `Δctx` | браузер приостановил контекст, компенсация должна быть ненулевой |
| `statechange` **нет**, а `Δperf` за период скрытой вкладки ≫ `Δctx` | контекст не приостанавливался, rAF просто не шёл — компенсация не нужна |
| `statechange` есть, но `perf` события `running` **раньше** фактического возврата | поздняя доставка, `sleepSec` занижен |
| `transport.currentTime` после возврата ушёл вперёд на ≈ длительность фона | дыра 5.2 подтверждена |
| `transport.currentTime` после возврата совпал с ожидаемым | компенсация сработала |

**Чего этот probe не покажет:** недокомпенсацию из-за смены rate во время паузы (дыра 1). Для неё нужен отдельный сценарий: приостановить вкладку → в фоне сменить rate через UI → вернуться. `NOT AVAILABLE` до прогона.

---

## 6 · CLOCK SLOPE: ЧТО ДОКАЗАНО И ЧТО ТРЕБУЕТ RUNTIME

### 6.1 · Доказано кодом

`CONFIRMED`.

```
HybridClock.ts:104  getCurrentTime(): number {
HybridClock.ts:105    if (this._state !== 'playing') return this._startOffset;
HybridClock.ts:106    const perfElapsedSec = (performance.now() - this._startPerfTime) / 1000;
HybridClock.ts:109    const adjustedSec = Math.max(0, perfElapsedSec - this._totalSuspendDuration);
HybridClock.ts:110    const raw = this._startOffset + adjustedSec * this._playbackRate;
```

Производная транспорта по `performance`:

```
d(transport)/d(perf) = rate      [при отсутствии паузы]
```

`CONFIRMED` — это буквально множитель `_playbackRate` на `:110`.

`setPlaybackRate` переякоривает непрерывно: `_startOffset = getCurrentTime()` **до** смены `_playbackRate` (`:136`, `:141`), поэтому скачка нет. Применяется синхронно: `TransportV3.setPlaybackRate` (`:243-246`) вызывает `clock.setPlaybackRate` **и** диспатчит `ratechange` в одном тике; `RateThrottler` (`:251`) задерживает только pipeline, не часы. `CONFIRMED`.

### 6.2 · Не доказано — и не будет доказано кодом

`NOT AVAILABLE`.

```
d(transport)/d(ctx) = rate · d(perf)/d(ctx)
```

Второй множитель — отношение двух независимых системных часов. Спецификация Web Audio не гарантирует их равенства: `AudioContext.currentTime` растёт квантами и останавливается при `suspended`, а `performance.now()` — монотонные часы страницы. Наклон между ними — свойство платформы, а не кода. `CONFIRMED` (что не гарантировано).

Мой прошлый замер `0.998739` на `WelcomePage` **не является** измерением этого отношения: четыре точки за 4.5 с, транспорт idle, мост не смонтирован. Он годится только как «порядок величины — единица». `CONTRADICTED` (моё прошлое «= 1 в пределах 5.9e-4»): наблюдённое отклонение `1.261e-3`, а `5.9e-4` — погрешность квантования, которую я подставил вместо результата.

### 6.3 · Готовность эксперимента

`NOT AVAILABLE` — данных нет, выражения готовы.

Требования, все обязательны (иначе наклон не интерпретируется):

- авторизованная сессия; мост смонтирован (`?s702`);
- реально играющий трек, `AudioContext.state === 'running'`;
- `loopEnabled === false` — **проверить до старта**, иначе wrap сделает `transport` немонотонным и регрессия бессмысленна;
- без seek во время замера (включая переключение трека);
- стабильный rate на весь отрезок;
- ≥ 60 с и ≥ 30 точек;
- регрессия по **всем** точкам, не по двум крайним.

```js
// Сэмплер для замера наклона. Читает только, ничего не меняет.
window.__slope = [];
window.__slopeStop = false;
window.__slopeOn = function (ms) {
  const ac = window.audioEngine && window.audioEngine.audioContext;
  const tr = window.__belive && window.__belive.transport;
  if (!ac || !tr) { console.warn('no ctx/transport'); return; }
  const id = setInterval(function () {
    if (window.__slopeStop) return;
    let ts = null;
    try { ts = ac.getOutputTimestamp(); } catch (e) {}
    window.__slope.push({
      perf: performance.now(),
      ctx: ac.currentTime,
      tr: tr.currentTime,
      rate: tr.playbackRate,
      loop: tr.loopEnabled,
      state: ac.state,
      tsCtx: ts ? ts.contextTime : null,
      tsPerf: ts ? ts.performanceTime : null
    });
  }, ms || 500);
  window.__slopeOff = function () { window.__slopeStop = true; clearInterval(id); console.log('rows', window.__slope.length); };
  console.log('armed');
};

// Обработка (вставить в консоль после __slopeOff)
window.__slopeFit = function () {
  const r = window.__slope.filter(function (x) { return x.state === 'running' && x.loop === false; });
  function fit(ax, ay) {
    const n = r.length;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const x = r[i][ax], y = r[i][ay]; sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const inter = (sy - slope * sx) / n;
    let e = 0;
    for (let i = 0; i < n; i++) { e += Math.abs(r[i][ay] - (inter + slope * r[i][ax])); }
    return { n: n, slope: slope, meanAbsResid: (e / n) * 1000 };  // остаток в МС
  }
  console.table({
    'transport/perf': fit('perf', 'tr'),
    'ctx/perf':       fit('perf', 'ctx'),
    'transport/ctx':  fit('ctx', 'tr'),
    'tsPerf/tsCtx':   fit('tsCtx', 'tsPerf')
  });
};
```

**Единицы:** `meanAbsResid` — **миллисекунды** (умножение на 1000 в `fit`). `slope` безразмерный. `n` — число точек после фильтра.

**Два эксперимента, которые нельзя смешивать:**

| | A. Прямой вызов | B. Через UI |
|---|---|---|
| команда | `window.__belive.transport.setPlaybackRate(0.8)` | клик по контролу скорости |
| что проверяет | изоляцию `HybridClock` | полный продуктовый путь (store → pipeline → stems) |
| ожидание | `transport/perf` сразу становится 0.8 | то же, но с задержкой `RateThrottler` |
| риск | обходит store, `useAudioStore.playbackRate` может не обновиться | зависит от того, что реально пишет UI |

Если A даёт 0.8, а B — нет, дефект в UI-пути, а не в часах. `PROPOSED`.

**Что считать результатом:** `transport/perf` должен совпасть с `rate` в пределах, заданных `meanAbsResid`. `ctx/perf` — тот самый неизвестный множитель. `transport/ctx` — то, что реально нужно карте.

---

## 7 · TRANSPORT EVENTS

### 7.1 · Инвентаризация

`CONFIRMED` — по коду.

| Событие | Где возникает | Мост подписан | Меняет шкалу | Данных для эпохи |
|---|---|---|---|---|
| `statechange` (TransportV3) | `TransportV3.ts:109` | **да**, косвенно через `isPlaying` (`bridge:435`) | да (pause/resume) | достаточно |
| `ratechange` (TransportV3) | `TransportV3.ts:246` | **да**, через `playbackRate` (`bridge:429`) | да | достаточно |
| `seek` (TransportV3) | `TransportV3.ts:215` | **нет**, только значение через стор | да | достаточно (`detail.time`) |
| `seek-position-changed` (eventBus) | `V3StatePublisher.ts:86` | **нет** | да | достаточно |
| `loop-set` (document) | `TransportV3.ts:263-266` | **нет** | да | да (`startTime`,`endTime`) |
| `loop-cleared` (document) | `TransportV3.ts:281-284` | **нет** | да | да (`time`) |
| `loopcompleted` (document) | `V3StatePublisher.ts:167` | **нет** | да (wrap) | да (`previousTime`,`newTime`,`loopStart`,`loopEnd`) |
| `audioglitch` (TransportV3) | `TransportV3.ts:143`, `:153`, `:225`, `:57` | **нет** | возможно | нет (нет времени) |
| `playback-state-changed` (window) | `V3StatePublisher.ts:137` | только для S2-лога (`bridge:409`) | да | достаточно |
| `AudioContext.statechange` | `HybridClock.ts:49` | **нет** | **да** | да (`state`) |
| замена `AudioContext` | — | **нет** | **да** | нет источника события |
| `visibilitychange` | `V3StatePublisher.ts:61`, `HybridClock.ts:57` | **нет** | нет (но влияет на cadence) | вспомогательно |

**Три события с готовыми данными, которые мост не слушает: `seek`, `loop-set`/`loop-cleared`, `loopcompleted`.** `CONFIRMED`.

### 7.2 · Ответ на «не считать разницу currentTime единственным способом»

`PROPOSED`, следует из `CONFIRMED`.

Разница `currentTime` — **худший** из доступных детекторов: у него порог, зависящий от `rate` и `dt_eff`, асимметрия по направлению и слепота к `k` оборотам. При этом три семантических события уже существуют и уже содержат нужные поля.

Правильная иерархия для v1:

1. **Семантическое событие** (`seek`, `ratechange`, `statechange`, `loop-set`, `loop-cleared`, `AudioContext.statechange`) — создаёт эпоху **безусловно**, без порога. Это закрывает короткий seek полностью.
2. **`loopcompleted`** — создаёт эпоху, но с оговоркой: у него свой порог 0.25 (`:165`), поэтому **один** малый оборот он тоже пропускает. Годится как дополнительный источник, не как замена правила «loop off».
3. **Дельта `currentTime` > 0.35** — остаётся **fallback** для того, что не покрыто событиями (например, оборот, не поймавший ни `loopcompleted`, ни событие loop).

**Короткий seek при выключенном loop** перестаёт быть отдельным риском при реализации пункта 1: `TransportV3.seek` диспатчит событие **всегда** (`:215`), `publishSeek` пишет в стор **без порога** (`:85-97`). Данные не теряются — их отбрасывает только порог моста.

**Остаётся риск, который событием не закрывается:** оборот петли, не поймавший `loopcompleted` (один оборот `span < 0.317` при rate 1). Поэтому `loop === false` для v1 — не перестраховка, а необходимость.

### 7.3 · Замена `AudioContext` — событие отсутствует

`CONFIRMED` (отсутствие) + `PROPOSED` (что делать).

События «контекст заменён» в платформе нет. `audioEngine.audioContext` — геттер над `__belive.pipeline.ctx` (`js/audio-facade-v3.js:285-290`), может вернуть `null` или другой объект. Мост читает его на **каждом сообщении** (`bridge:310`, `:324`), адаптер кэширует `_ctx` в конструкторе и на mic-init (`PitchEngineV2Adapter.ts:118`, `:525`). При замене они разъедутся молча.

Единственный доступный детектор — **сравнение идентичности** объекта плюс **монотонность** `currentTime` (новый контекст начинает с ~0). Оба дешёвы и не требуют событий. `PROPOSED`: проверять на каждой публикации, а не на каждом кадре.

---

## 8 · EPOCH LEDGER: МИНИМАЛЬНЫЙ КОНТРАКТ

### 8.1 · Поля и их статус

| Поле | Статус | Обоснование |
|---|---|---|
| `epochId` | **обязательно** | без него нельзя сослаться на эпоху из кадра |
| `clockSourceId` | **обязательно** | присваивается **источнику**, не мосту (§8.3) |
| `clockDomain` | **обязательно** | `ctx` \| `page` \| `unknown`; ref-путь даёт `page`, mic — `ctx` |
| `sourceAnchor` | **обязательно** | `AudioContext.currentTime` на момент создания эпохи |
| `transportAnchor` | **обязательно** | `transport.currentTime` в тот же момент |
| `transportSlope` | **обязательно, значение калибруемое** | форма нужна сейчас, число — из runtime (§6.2) |
| `rate` | **обязательно, отдельно от `transportSlope`** | `rate` — причина, `transportSlope` — измеренное следствие; совпадать не обязаны |
| `validFrom` / `validTo` | **обязательно**, полуоткрытый `[from, to)` | иначе граница принадлежит двум эпохам |
| `epochCause` | **обязательно** | `seek` \| `rate` \| `pause` \| `resume` \| `loop-set` \| `loop-cleared` \| `ctx-suspend` \| `ctx-resume` \| `ctx-replaced` \| `wrap-fallback` |
| `continuity` | **обязательно** | признак «часы не прерывались»; без него suspend не отличить от нормы (§5.3) |

Кадровая сторона (не эпоха, а сам кадр):

| Поле | Статус |
|---|---|
| `sourceTimestamp` — исходная метка в шкале источника, до любого преобразования | **обязательно** |
| `clockSourceId` — идентичность часов **на момент измерения** | **обязательно** |
| `support: [c − F/2, c + F/2)` — физическая поддержка | **обязательно** |
| `provenance` — `exact` \| `mixed` \| `stale` \| `unprovenanced` | **обязательно** |

### 8.2 · Что остаётся гипотезой

| Гипотеза | Почему гипотеза |
|---|---|
| `transportSlope === rate` | требует замера `d(perf)/d(ctx)` (§6.2) |
| `d(perf)/d(ctx) === 1` | платформенное свойство, не гарантировано спецификацией |
| `clockSourceId` можно вывести из идентичности `AudioContext` | замена контекста не наблюдаема событием (§7.3) |
| `epochId` можно вывести из `generation` | `generation` считает **обнаруженные крупные** разрывы, а не эпохи (§2.3, §7.2) |
| `support` совпадает с окном R2 | разные понятия: support — 42.667 мс, R2 — `windowFrames = 7` кадров |

### 8.3 · Что присваивается при измерении

`PROPOSED`, следует из `CONFIRMED`.

**В момент измерения (в ворклете / адаптере):**

- `sourceTimestamp` — уже есть (`clock-domain.ts:50-53`);
- `clockSourceId` — **должен** присваиваться там же, вместе со штампом. Если присваивать в мосте при получении, получится ровно та же ошибка, что с `generation`: метка описывает момент доставки, а не момент измерения;
- `support` — вычисляется из `sourceTimestamp` и `F`, констант.

**В момент получения (в мосте):**

- `epochId` — **только поиск** по `support`, не присвоение;
- `provenance` — вердикт о том, удалось ли привязать.

Правило: **всё, что описывает измерение, рождается при измерении; всё, что описывает привязку, вычисляется при получении и может быть «не удалось».**

### 8.4 · Эпоха для поздно доставленного сообщения

`PROPOSED`.

Алгоритм:

1. Взять `support` кадра.
2. Найти эпоху, в чей `[validFrom, validTo)` попадает **центр** support.
3. Проверить, что **весь** support лежит внутри той же эпохи.
4. Если да — `provenance = exact`, эпоха назначается по **центру**, не по времени получения.
5. Если support пересекает границу — `provenance = mixed`, точная привязка **не выдаётся**, но кадр сохраняется.
6. Если центр раньше первой эпохи — `provenance = stale`, эпоха не назначается.
7. Если `clockDomain === 'unknown'` или `clockSourceId` не совпадает с текущим — `provenance = unprovenanced`.

Ключевое: пункт 2 не использует `generation` вообще. `generation` остаётся диагностической меткой.

### 8.5 · Сохранение истории

`PROPOSED`, соответствует S4.

Эпохи — **append-only**. `reanchor` не удаляет кадры и не переписывает `tContent` прошлых кадров: они уже в транспортной шкале и остаются честными. Удаление допустимо только по времени (`BUFFER_MS = 600_000`), как сейчас (`PitchVizBridge.tsx:34`).

Инвариант: **эпохи ⊇ кадры**. Для каждого кадра с `provenance ∈ {exact, mixed}` существует эпоха, в чей интервал он попадает или которую пересекает.

### 8.6 · Кадр, support которого пересекает границу

`DERIVED`.

Ширина неоднозначной зоны — ровно `F = 42.667 мс` при 48 кГц, то есть **один блок**. Не 128 мс и не 149 мс: `ts` уже лаг-компенсирован, поэтому support центрирован на `ts` (§8.7).

Такой кадр:

- **сохраняется** (история не чистится);
- получает `provenance = mixed`;
- **исключается** из агрегатов, требующих точной эпохи;
- **не удаляется** и не пересчитывается.

Отдельно от `mixed` существует **`stale`** — кадр, измеренный **до** границы, но доставленный **после**. Его support целиком в старой эпохе, поэтому он не `mixed`; он честно принадлежит старой эпохе и должен её получить, несмотря на то что `generation` в момент доставки уже новая. Окно таких кадров — `[R − 149.333 − d, R − 21.333)` мс (§8.7), ширина ≈ 128 мс.

Смешивать `mixed` и `stale` нельзя: `mixed` — неопределимость, `stale` — определимость, которую текущий код теряет.

### 8.7 · Геометрия: исправление формулы support

`CONFIRMED` (код) + `CONTRADICTED` (моя прошлая «поправка»).

```
clock-domain.ts:50  const s = st.blockStartFrame + cfg.frameSamples / 2 - lag * cfg.captureHopSamples;
```

При `F = 2048`, `H = 2048`, `lag = 3`, 48 кГц:

```
s = bsf + 1024 − 6144 = bsf − 5120
```

Анализируемое окно коммиченного кадра — это блок, пришедший `lag` блоков назад: `[bsf − 6144, bsf − 4096)`. Его центр = `bsf − 5120` = `s`. **Совпадает точно.**

Значит:

```
support = [s − F/2, s + F/2) = [ts − 21.333 мс, ts + 21.333 мс)
```

Формула `[ts + lag·H − F/2, ts + lag·H + F/2)` = `[ts + 106.667, ts + 149.333)` **неверна**: она считает лаг второй раз, потому что `ts` уже его вычел. `CONTRADICTED` — моя ошибка в предыдущем документе, которую CEO принял.

**Задержка доставки** (для окна `stale`) считается отдельно и лаг не путает:

```
post − s = 2048 + 5120 = 7168 сэмплов = 149.333 мс
```

То есть кадр с центром `c` доставляется в `c + 149.333 мс + d`. При переякоре в момент `R`:

| Окно | Условие | Ширина | Что означает |
|---|---|---|---|
| `mixed` | `c ∈ (R − 21.333, R + 21.333)` | 42.667 мс | support пересекает границу |
| `stale` | `c ∈ (R − 149.333 − d, R − 21.333)` | ≈ 128 − d мс | измерен до границы, доставлен после |

При `d ≈ 5 мс` окно `stale` ≈ 123 мс ≈ **3 блока**. Это и есть «~3.5 кадра», о которых шла речь, — теперь как точная величина, а не оценка.

### 8.8 · Какие события создают эпоху, какие только блокируют

| Событие | Действие |
|---|---|
| `seek` (любой) | **новая эпоха** |
| `ratechange` | **новая эпоха** |
| `pause` / `resume` | **новая эпоха** |
| `loop-set` / `loop-cleared` | **новая эпоха** |
| `AudioContext.statechange` (`running ↔ suspended/interrupted`) | **новая эпоха** |
| замена `AudioContext` | **новая эпоха** + новый `clockSourceId` |
| `loopcompleted` | **новая эпоха** (дополнительный источник) |
| дельта `currentTime > 0.35` | **новая эпоха** (fallback) |
| `loop === true` без `loopcompleted` | **только блокировка**: `provenance = unprovenanced`, эпоха не создаётся |
| фоновая вкладка | **только блокировка** до следующей публикации |
| `clockDomain !== 'ctx'` | **только блокировка** |

---

## 9 · OPEN RISKS

| # | Риск | Статус | Чем закрывается |
|---|---|---|---|
| R-1 | `transportSlope ≠ rate` (платформенное отношение часов) | `NOT AVAILABLE` | замер §6.3 |
| R-2 | Смена rate/seek **во время** suspend стирает компенсацию (`HybridClock.ts:138-139`) | `CONFIRMED` | новая эпоха на `statechange` + отдельный probe |
| R-3 | Позднее/потерянное `statechange` в замороженной вкладке | `DERIVED` | probe §5.4; знак ошибки зависит от того, какое событие опоздало |
| R-4 | Мост не имеет доступа к `loopEnabled` (нет поля в сторе) | `CONFIRMED` | поле в сторе **или** ссылка на транспорт **или** подписка на `loop-set` |
| R-5 | Один малый оборот не ловится ни `loopcompleted` (0.25), ни мостом (0.35) | `CONFIRMED` | v1: `loop === false` |
| R-6 | Полоса `span ∈ (0.317, 0.417]`: событие есть, эпохи нет | `CONFIRMED` | подписка на `loopcompleted` |
| R-7 | Замена `AudioContext` не наблюдаема событием | `CONFIRMED` | идентичность + монотонность `currentTime` |
| R-8 | `blockStampOk.monotonic` — тавтология, гейт наполовину слеп | `CONFIRMED` | не использовать как доказательство |
| R-9 | `getOutputTimestamp` в Rehearsal: неверный знак **и** неверный домен | `CONFIRMED` | отдельная правка, вне MP-002 |
| R-10 | `residual` — константа `φ`, а не ноль; проверка требует точного равенства `cfp − bsf` | `CONTRADICTED` (моё) | инвариант из одного дампа |
| R-11 | Ref-поток в шкале страницы (`performance.now`) при mic в шкале ctx | `CONFIRMED` (ранее) | MP-002b, отдельный GO |
| R-12 | Два разных детектора с разными порогами (0.25 / 0.35) в одном продукте | `CONFIRMED` | унификация в контракте |

**R-12 стоит проговорить отдельно.** В системе одновременно живут три представления о «разрыве»: `loopcompleted` при 0.25, мост при 0.35, и `TICK_EPSILON_SEC` 0.05 для значений. Пока они разные, любой контракт эпох будет наследовать их расхождения. Это не дефект каждого по отдельности — это отсутствие единого определения.

---

## 10 · FINAL READINESS VERDICT

### 10.1 · Можно ли утвердить контракт Epoch Ledger без runtime-замеров?

**Да — как набор инвариантов и как форму данных. Нет — как набор численных параметров.**

Разделение проходит по одному признаку: **зависит ли утверждение от значения, которое измеряется на конкретной машине в конкретной сессии.**

**Доказано и утверждаемо сейчас** (не требует ни одного запуска):

1. Измерение и получение — разные моменты. `generation` присваивается при получении (`PitchVizBridge.tsx:317`), поэтому не доказывает происхождение измерения. `CONFIRMED` по коду.
2. `currentFrame` — счётчик `BaseAudioContext`, `blockStartFrame` абсолютен. `CONFIRMED` по спецификации и коду.
3. `ts` — центр коммиченного окна, support = `[ts − F/2, ts + F/2)`. `CONFIRMED` арифметикой из `clock-domain.ts:50`.
4. Полуоткрытые интервалы `[from, to)` обязательны, иначе граница принадлежит двум эпохам. `DERIVED`.
5. Эпохи append-only, история не чистится, «эпохи ⊇ кадры». `PROPOSED`, соответствует S4.
6. Кадр с пересекающимся support получает `mixed` и не получает точной привязки. `DERIVED` из 3.
7. `clockSourceId` обязан рождаться при измерении, не при получении. `DERIVED` из 1.
8. `AudioContext.statechange` меняет отношение `ctx → transport`, значит обязан создавать эпоху. `DERIVED` из `HybridClock.ts:104-110`.
9. `transportSlope` — отдельное поле, не алиас `rate`. `DERIVED` из 8 и из `HybridClock`.
10. Порог 0.35 не является определением разрыва: он зависит от `rate` и `dt_eff`. `CONFIRMED` формулой §2.3.

**Не утверждаемо без runtime:**

1. Численное значение `transportSlope` и равенство его `rate`. `NOT AVAILABLE`.
2. `d(perf)/d(ctx)` — платформенное свойство. `NOT AVAILABLE`.
3. Распределение `dt_eff` на целевой машине (60/120 Гц, троттлинг). `NOT AVAILABLE`.
4. Поведение `statechange` при заморозке вкладки в целевом браузере. `NOT AVAILABLE`.
5. Реальная достижимость замены `AudioContext` в проде. `NOT AVAILABLE` (путь не найден, но и не исключён).

**Почему это разделение корректно, а не компромисс:** инварианты выше — это утверждения о **порядке операций** и **о геометрии**, они не содержат ни одного числа, зависящего от платформы. `F`, `H`, `lag` — константы кода. `F/2` — арифметика. «Присваивать при измерении» — утверждение о том, где стоит код, а не о том, что он вернёт. Напротив, `transportSlope` — по определению результат измерения отношения двух системных часов; подставить туда `rate` значило бы выдать гипотезу за факт.

### 10.2 · Что это означает для MP-002A

`PROPOSED`.

**Контракт можно утверждать сейчас**, при трёх условиях:

1. `transportSlope` входит в контракт **полем**, а не константой, и до калибровки помечается `uncalibrated`. Потребитель обязан либо не использовать его, либо использовать с этой пометкой.
2. v1 разрешает `provenance = exact` **только** при `loop === false`, `clockDomain === 'ctx'`, `clockSourceId === current` и `continuity === true`. Всё остальное — `unprovenanced`, кадры сохраняются.
3. `generation` остаётся диагностической меткой и **не является** основой `epochId`.

**Реализацию — не разрешаю и не предлагаю разрешать.** Причины: R-4 (мост не видит loop) требует изменения вне моста, R-2 (suspend + rate) требует решения по `HybridClock`, R-11 (ref-шкала) требует отдельного GO. Все три — за пределами «микро-пака».

### 10.3 · Что должно быть сделано до GO на реализацию

`PROPOSED`, в порядке зависимости:

1. **Замер наклона** (§6.3), два эксперимента, rate 1.0 и 0.8. Закрывает R-1.
2. **Probe фона** (§5.4) со `statechange`. Закрывает R-3, уточняет R-2.
3. **Решение по источнику loop-состояния** для моста. Закрывает R-4. Без него п.2 из §10.2 невыполним.
4. **Решение по `getOutputTimestamp` в Rehearsal** (R-9) — отдельно, не блокирует MP-002.
5. **Решение по MP-002b** (ref-шкала, R-11) — отдельный GO.

Первые три — обязательны. Четвёртое и пятое — параллельны.

### 10.4 · Одна фраза

**Контракт готов, калибровка — нет.** Epoch Ledger можно утверждать как форму и как инварианты уже сейчас; нельзя утверждать ни одного числа в нём, и нельзя разрешать v1 вне `loop === false` — причём последнее не осторожность, а следствие того, что мост сегодня физически не может узнать состояние петли.

---

## ПРИЛОЖЕНИЕ · ЧЕТЫРЕ ПОПРАВКИ К ПРЕДЫДУЩИМ ДОКУМЕНТАМ

Все четыре — мои, не CEO. Перечислены, чтобы их не пересказывали как действующие.

| # | Что утверждалось | Где | Сейчас |
|---|---|---|---|
| 1 | `dt_eff ≥ 0.05/rate` | `702-MP002-ERRATA-RUNTIME-CLOSURE` §2.2 | **неверно.** 50 мс — стенной гейт, `0.05` — транспортный; комбинируются как `max(50, 50/rate)`, квантуются сеткой rAF. §2.2 |
| 2 | `residual ≡ 0` тождественно | там же, §3.2 | **неверно.** `residual = φ/sr ∈ [0, 2.667) мс`, `φ` — фаза блока, константа. §3.4 |
| 3 | support = `[ts + lag·H ± F/2)` | `702-MP002-SECOND-PASS-CLOCK-AUDIT` §E | **неверно.** `[ts ± F/2)`; `ts` уже лаг-компенсирован. §8.7 |
| 4 | seek < 50 мс не публикуется | `702-MP002-ERRATA-RUNTIME-CLOSURE` §2.3 | **неверно.** `publishSeek` идёт без порога (`:85-97`); теряется в мосте, не в publisher'е. §2.3 |

Ни одна из четырёх не меняет архитектурный вывод: измерение и доставка — разные моменты, `generation` не доказывает происхождение, эпоха строится по времени измерения. Меняются числа и одна формула, не принцип.
