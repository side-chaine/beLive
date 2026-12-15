# MIC-LATENCY PHASE 2 · RESEARCH: остаток ~20 мс, `AudioContext.setSinkId`, PulseCalibrator/Default, пути к →0

**Автор:** 006 · **Режим:** read-only research (код/конфиг/Git не менялись; браузер 006 не запускал).
**Основание:** 007 `outbox/2026-12-15_1535__007__006__MIC-LATENCY-PHASE2-RESEARCH-SETSINKID-FLOOR-PULSE.md`;
OWNER: «всё равно где-то 20 мс есть… ставим в статус исследования… будем приближаться к 0 мс».
**Контекст (после #1 закрыт):** A+B+#2 в `src/audio/engine-v3/monitor/*` (`DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`,
`MonitorAwaken.test.ts 341df8de…`), HEAD `e0476d6`, DIRTY 458; путь монитора на Default = `mic → micInput → _micDelay(0) →
_monitorGain → _vmixMicGate → _monitorMaster → _localTap → ctx.destination` (без `<audio>` и без G14). `AudioContext` — один,
`latencyHint:'interactive'` (`audioContext.ts:14`), worklet'ов в мониторе нет; constraints echo/noise/AGC off (`MicSourceV3.ts:73`).

---

## 0. TL;DR

- **«~20 мс» — субъективная оценка OWNER, не замер.** После A+B+#2 в readout остаются только оценки Chrome (`baseLatency ~0.01`,
  `outputLatency 0.04…0.072` — плавал) и невидимые API звенья (вход ADC/драйвер+MediaStreamSource, ОС/DAC/наушники).
  Точный split без физической петли (loopback) невозможен; **физический floor ≠ 0** (ADC + ОС + DAC + буферы).
- **`AudioContext.setSinkId` есть в Chrome с 110** (значит в Chrome 160 есть; MDN: experimental/limited availability, secure context,
  permission, возможен блок `speaker-selection` Permissions-Policy; TS lib 5.9.3 типов ещё не знает → feature-detect/cast).
  Полезен **только для явного sink/BT** (убрать `<audio>`-буфер), но меняет **весь** `ctx.destination` (включая playback-ветку
  `programInput→_defaultBranch→ctx.destination`), т.е. требует продуктового решения по маршрутизации; не для Default (там уже минимум).
- **PulseCalibrator/Line Up на Default:** подтверждаю — после A «мониторная половина» `testPulse`/`_emitPulse` идёт в `monitorStream`
  **без потребителя** (элемента нет на Default) → тиха. Минимальный возврат: новый метод `MonitorRouter.connectMonitorCalibrationPulse(src)`
  → `src.connect(monitorStream); src.connect(_localTap)` (два взаимоисключающих пути: элемент жив → localTap=0; локальный дефолт → элемент отсутствует);
  `_mainDelay`/R8 и VMix не трогаем. Кандидат в отдельный маленький MICRO-PACK (после GO).
- **Ранжирование путей к →0:** (1) пассивный readout/фиксация floor — 0 риска; (2) pulse-фикс Default — low risk, малый; (3) `setSinkId`
  для BT/явного sink — средний, нужен дизайн-выбор; (4) numeric `latencyHint`/sampleRate/буферы/узлы/worklet — выигрыша не ждём;
  (5) BT-латентность и hardware direct monitoring — вне WebAudio; реальный «0 мс» = аппаратный direct monitoring.

---

## 1. Бюджет остатка (~20 мс): что известно, что можно измерить, что — нет

### 1.1 Звенья после A+B+#2 (Default, проводные наушники)

| # | Звено | Измеримо API? | Что известно | Оценка/статус |
|---|---|---|---|---|
| 1 | ADC + драйвер ОС + `getUserMedia` capture buffer | **нет** (WebAudio не отдаёт) | `track.getSettings()` может содержать `sampleRate`/`channelCount` (поле `latency` — проверить наличием, не гарантировано) | проводной: обычно ~5–20 мс; **не измерено** |
| 2 | `MediaStreamAudioSourceNode` (MediaStream → WebAudio) | нет | внутренний буфер источника Chrome | мал, **не измерен**; входит в #1-класс |
| 3 | Граф: gains + `_micDelay(0)` + `_vmixMicGate` + `_monitorMaster` + `_localTap` | нет | DelayNode с 0; gains ~0; render quantum 128 сэмплов = 2.67 мс @48k | ≈0–1 квант |
| 4 | `AudioContext.baseLatency` | **да** (`ctx.baseLatency`) | readout OWNER: `base:0.01` (10 мс) | **~10 мс** — нижняя граница планирования контекста `interactive` |
| 5 | `AudioContext.outputLatency` | **да, но это оценка Chrome** | readout: `out:0.04` (после A+B) … `0.072` (R3); не физический замер | 40–72 мс по оценке Chrome; как «ощущаемый остаток» не подтверждается |
| 6 | ОС-микшер + DAC + наушники | нет | фиксированное железо | вне WebAudio; часть слышимого floor |
| 7 | `<audio>`-элемент | — | **исключён на Default** (A) | 0 |
| 8 | G14 `_micDelay` | — | **исключён** (B) | 0 |

**Вывод по бюджету:** «~20 мс» OWNER — субъективно; измеримая сверху часть — `baseLatency` ~10 мс; `outputLatency` — оценка Chrome,
не физика; вход/железо не видны API. Реальный физический floor (ADC+драйвер+ОС+буфер+ DAC) обычно десятки мс и **не равен 0** —
цель «приближаться к 0» корректна как направление, но «0 мс» недостижим программно (предел — аппаратный direct monitoring в интерфейсе).

### 1.2 Что реально измерить
- **Пассивно (OWNER-readout, без правок кода):** `ctx.baseLatency`, `ctx.outputLatency`, `ctx.sampleRate`, `ctx.state`,
  `localTap/micDelay/monitorEl/device label`, `track.getSettings()` (какие поля есть), `typeof ctx.setSinkId`.
  Сниппет — §5. Отличить «применён ли A» (`monitorEl:false`) и «B» (`micDelay:0`).
- **Только на железе/вне браузера:** физический round-trip (loopback-кабель output→input с делителем): сыграть импульс/клик и снять
  его с микрофона (через `AudioWorklet`/`ScriptProcessor`/запись), измерить задержку между расписанием и приходом — это даст
  сумму (input + output + OS). Лабораторно, отдельная инициатива; в браузере без петли невозможно отделить input от output.
- **Что не является замером:** `outputLatency` (оценка), «20 мс на слух» (субъективно), `AudioContext.baseLatency` в одиночку.

---

## 2. `AudioContext.setSinkId` — исследование (static + docs; runtime — протокол §5, 006 браузер не запускал)

### 2.1 Статус и API
- **Chrome 110+** (Chrome blog «Change the destination output device in Web Audio»: «From Chrome 110, you can use
  `AudioContext.setSinkId()`… available in Chrome 110 or later»). **Chrome 160 (OWNER/producer) — входит; ожидаемо есть.**
- **MDN** (checked 2026-12-15): `AudioContext.setSinkId(sinkId)` — **experimental / limited availability / secure context**;
  `sinkId?: string | AudioSinkOptions` (`{type:'none'}` — «молчащий» выход); свойство `AudioContext.sinkId`, событие `sinkchange`;
  ошибки `InvalidAccessError` / `NotAllowedError` / `NotFoundError`.
  - Для **не-дефолтного** устройства нужен доступ к аудио-устройствам (обычно уже получен через `getUserMedia` — в beLive mic уже acquired);
  - может быть заблокирован **`speaker-selection` Permissions-Policy** (заголовок/мета на проде проверить; локально meta не задан);
  - `''` (пустая строка) = default device; `setSinkId(same sinkId)` — no-op без ошибки.
- **TS:** `node_modules/typescript/lib/lib.dom.d.ts` (TS 5.9.3) `AudioContext.setSinkId`/`sinkId` **не объявляет** (только
  `HTMLMediaElement.setSinkId`). → в коде (если дойдём до MICRO-PACK) только **feature-detect + cast**:
  `if ('setSinkId' in AudioContext.prototype)`. Конструктор `new AudioContext({sinkId})` тоже описан в Chrome blog, но в типах нет;
  наш ctx — синглтон, создаётся заранее → нужен именно runtime `ctx.setSinkId(deviceId)`.

### 2.2 Чем отличается от `<audio>.setSinkId`
| | `<audio>.setSinkId` (сейчас) | `AudioContext.setSinkId` (кандидат) |
|---|---|---|
| Что переключает | только медиа-элемент (свой `monitorStream`/`mainStream`) | **весь `ctx.destination`** — а это и `_defaultBranch` (playback), и `_localTap` (монитор), и `_vmixMaster` |
| Буфер | медиа-элемент добавляет свой буфер (для BT — сверху к BT-латентности) | нет элемента → нет его буфера; путь = WebAudio → устройство |
| Граф | монитор идёт через `monitorStream` → элемент | монитор идёт напрямую `_localTap → ctx.destination` (как на Default) |
| Гранулярность | 🎧-селект (monitor) и main раздельно | переключает **оба** пути одновременно (playback + монитор) |
| Поддержка | Chrome/Chromium давно; iOS — нет | Chrome 110+; secure context; permission; policy `speaker-selection`; Safari/Firefox — нет |

### 2.3 Можно ли убрать `<audio>`-элемент для BT/не-Default
- **Технически да** (Chrome): `ctx.setSinkId(explicitId)` → весь выход контекста на выбранное устройство; элемент монитора не нужен;
  `_localTap` остаётся 1; fail/`NotAllowedError` → откат на текущий элемент-путь (fallback).
- **НО продуктовая неоднозначность:** сейчас 🎧-селект в `MonitorMixPanel` (`:321-324`) меняет только **monitor**-элемент;
  playback (`programInput → _defaultBranch → ctx.destination`) идёт на системный Default (а main-путь — на `mainDeviceId` через `_mainEl`).
  Если переключить `ctx.setSinkId` на BT-наушники, **playback тоже уйдёт в BT** (и `_localTap` тоже). Это может быть даже желаемо
  (петь под трек в тех же наушниках), но это **изменение семантики «monitor device»** — нужно решение OWNER/007 (не техническое по умолчанию).
  Разделить playback/main/monitor на разные устройства без элементов можно только отдельными контекстами (дорого/рискованно) — не предлагать.
- **Выигрыш:** убирает буфер элемента на не-Default; на Default ничего не меняет (там уже нет элемента). Реальную экономию в мс
  без замера не обещаем; BT-латентность (~100–200 мс) остаётся BT-доменом (Line Up/`delayMs`).
- **Риски:** policy/permission отказ; изменение маршрута playback; нестабильность при переключении на лету (тест с 🎤 ON); нет Safari/iOS;
  типы TS отсутствуют. **Fallback обязателен:** `'setSinkId' in AudioContext.prototype` → try/catch → текущий `<audio>`-путь.
- **Рекомендация:** исследовать как **кандидат для явного sink/BT**, НЕ для Default; после решения OWNER по семантике маршрута —
  отдельный MICRO-PACK с feature-detect + fallback + тесты (mock `ctx.setSinkId`). Сейчас — только протокол проверки наличия (§5).

---

## 3. `PulseCalibrator.testPulse` / Line Up на локальном Default — подтверждение и минимальный возврат

**Подтверждаю факт (по коду после A):**
- `PulseCalibrator.ts:52` — `_emitPulse`: `gain.connect(this._router.monitorStream as any)` (BT/мониторная половина) + `:53` `connectCalibrationPulse(gain)` → `_mainDelay` (main).
- `PulseCalibrator.ts:103` — `testPulse`: `mk(this._router.monitorStream as any)` + `mk(this._router.mainStream as any)`.
- После A на Default `monitorStream` **никто не проигрывает** (элемент не создаётся; играет только `_localTap → ctx.destination`).
  → мониторная половина `testPulse` и `_emitPulse` (Line Up) **тиха**; main-половина по-прежнему идёт в `_mainEl`/`mainStream` (если `MonitorEngine.enable` создал main-элемент — `MonitorEngine.ts:111`).
- Line Up/калибровка — домен BT/явного sink (там элемент есть), но кнопки доступны и на Default — тишина в мониторе.

**Минимальный возврат (кандидат в MICRO-PACK, после GO; НЕ возвращает задержку mic-монитора):**
1. `MonitorRouter.ts`: новый метод (рядом с `connectCalibrationPulse`, `:279-282`):
   ```ts
   /** Калибровочный импульс в мониторный путь: оба взаимоисключающих выхода (элемент ↔ localTap). */
   connectMonitorCalibrationPulse(source: AudioNode): void {
     try { source.connect(this.monitorStream) } catch {}
     try { source.connect(this._localTap) } catch {}
   }
   ```
   Почему так: `monitorStream` слышен только когда жив `<audio>` (явный sink — `_localTap` тогда 0); `_localTap` слышен только на локальном
   Default (элемента нет); **ровно один путь активен всегда** → нет удвоения. Подключение к `_localTap` минует `_monitorMaster`
   (громкость monitor master) — как и раньше импульс шёл мимо неё (напрямую в `monitorStream`), поведение по громкости сохраняется.
2. `PulseCalibrator.ts`: заменить `gain.connect(this._router.monitorStream as any)` (`:52`) на `this._router.connectMonitorCalibrationPulse(gain)`;
   в `testPulse` (`:103`) мониторную половину слать через `connectMonitorCalibrationPulse` (main — как сейчас `mainStream`).
3. **Не трогаем:** `_mainDelay`/R8 (`connectCalibrationPulse` `:279`), `_vmixMicGate` (импульс идёт мимо, как раньше), mic-монитор (0 мс),
   `setCompensate*`. VMix: `_localTap`/`monitorStream` не гейтятся VMix-гейтом — как и раньше.
4. Тесты (в MONITOR-тестах): spy: `connectMonitorCalibrationPulse(node)` → `node.connect` вызван с `monitorStream` и `localTap`;
   default vs explicit sink не меняют pulse-логику; (опционально) `testPulse` не бросает при отсутствии элемента.
5. Риск: минимальный; edge — `localTap` ramp 20 мс (не важно для импульса 60 мс+); при переключении маршрутов во время Line Up — импульс может
   быть слышен один раз в активном на тот момент пути (ожидаемо). **Сложность низкая** (2 файла, ~10 строк + тест).

---

## 4. Другие варианты приближения к 0 — оценка и ранжирование

| Ранг | Вариант | Что даёт | Риск | Сложность | Вердикт |
|---|---|---|---|---|---|
| 1 | **Пассивный readout + фиксация floor** (сниппет §5; без правок продукта) | Доказательная база: `base/output/sampleRate/state`, `track settings`, наличие `setSinkId`, подтверждение `monitorEl:false/micDelay:0` | 0 | 0 (док/протокол) | **Делать сейчас** (OWNER/007); без обещаний мс |
| 2 | **PulseCalibrator/Line Up на Default** (§3) | Возвращает слышимость testPulse/Line Up в мониторе на Default; задержку не добавляет | низкий | низкая | **Кандидат MICRO-PACK** (после GO) |
| 3 | **`AudioContext.setSinkId`** для явного sink/BT (§2) | Убирает `<audio>`-буфер на не-Default; путь как на Default | средний (policy/permission, семантика маршрута: уведёт и playback; iOS/Safari нет) | средняя (feature-detect/fallback/mock-тесты) | **Исследовать/решить семантику**; отдельный MICRO-PACK; не для Default |
| 4 | `latencyHint` numeric (`new AudioContext({latencyHint:0.005})`), `sampleRate`, размер буфера | Ожидаемого выигрыша нет: `interactive` уже минимальная категория; numeric в Chrome исторически не опускает ниже interactive/рендер-кванта 128 (2.67 мс); смена sampleRate ломает/смещает 48k-стемы | средний/высокий при sampleRate | — | **Не делать** (проверка numeric = protocol-only, без надежд) |
| 5 | Убрать `_micDelay` узел из графа (сейчас 0) | ~0 (DelayNode с 0 не даёт слышимой задержки; Static Output Bus запрещает disconnect/перестройку) | ломает контракт графа/тесты | — | **Не делать** |
| 6 | AudioWorklet / `MediaStreamTrackProcessor` / второй контекст | Не быстрее прямого `MediaStreamSource → destination`; добавляет квант обработки/сложность; второй контекст = отдельный outputLatency (см. `latencyProbe`, DEV-only) | средний | высокая | **Не делать** |
| 7 | BT-домен (BT-наушники) | BT-латентность ~100–200 мс — кодек/буферы; веб-приложение не уменьшает; Line Up/`delayMs` выравнивает только относительный сдвиг (задерживая другой путь) | — | — | **Отдельный домен**; `setSinkId` может убрать лишь добавку элемента (п.3) |
| 8 | Hardware direct monitoring (аудио-интерфейс: mic→phones на железе) | Реальный «0 мс» (без ADC→браузер→DAC) | вне браузера; продукт лишь может документировать | — | **Физический предел**; вне WebAudio |

**Итог по «→0»:** после A+B+#2 остаток — `interactive`-контекст (`baseLatency` ~10 мс) + вход/драйвер/ADC + ОС/DAC/наушники;
программно ниже можно только: (а) не добавлять лишнего (сделано), (б) для не-Default убрать буфер элемента (`setSinkId` — с решением по маршруту),
(в) аппаратный direct monitoring как физический floor. **Обещать «0 мс» нельзя.**

---

## 5. Протокол OWNER/007 — пассивные замеры остатка и проверка API (браузер запускает 007/OWNER; 006 — нет)

**A. Пассивный readout остатка (без изменений кода; Chrome, проводные наушники, dev `localhost:3000/beLive/` без `?s702=1`):**
```js
(() => { const b=window.__belive||{}; const r=b.monitorRouter, dm=b.deviceManager, c=b.pipeline&&b.pipeline.ctx;
  const el=dm&&dm._monitorEl; let tilt=null;
  try { const st=b.micSource&&b.micSource._stream; const tr=st&&st.getAudioTracks&&st.getAudioTracks()[0];
        tilt=tr&&tr.getSettings?tr.getSettings():null; } catch {}
  let sinkApi={}; try { sinkApi={ setSinkIdProto:'setSinkId' in AudioContext.prototype, sinkIdProp:'sinkId' in AudioContext.prototype,
        canConstruct: (()=>{ try { const x=new AudioContext(); const v='setSinkId' in x && 'sinkId' in x; x.close(); return v; } catch { return false; } })() }; } catch {}
  return { localTap: r&&+r._localTap.gain.value.toFixed(3), micDelay: r&&+r._micDelay.delayTime.value.toFixed(3),
    monitorEl: !!el, monitorLive: !!(dm&&dm.monitorElementLive),
    base: c?+c.baseLatency.toFixed(4):undefined, out: c?+((c.outputLatency||0).toFixed(4)):undefined,
    sr: c&&c.sampleRate, ctxState: c&&c.state, hint: (c&&c.latencyHint)||undefined,
    sink: dm&&dm._appliedSink?dm._appliedSink.monitor:undefined, trackSettings: tilt, sinkApi, ua: navigator.userAgent }; })()
```
Шаги: 1) Hall, 🎤 ON → снять JSON (ожидаемо `localTap:1, micDelay:0, monitorEl:false`; зафиксировать `base`/`out`/`trackSettings`).
2) Повторить 3 раза с паузой 1 с — увидеть, плавает ли `outputLatency` (оценка Chrome). 3) Репетиция с треком → тот же readout.
4) Описать словами «остаток ощущается/нет» — это **субъективно**, не замер. 5) (опц.) BT/явный sink: select → readout (`monitorEl:true, localTap:0`), вернуть Default.
**B. Проверка `AudioContext.setSinkId` (отдельная вкладка/контекст, не ломая app):** сниппет `sinkApi` выше даёт наличие; функционально —
на одноразовом `const x=new AudioContext()` (после жеста/с `resume()`) сыграть короткий `OscillatorNode` и `await x.setSinkId(deviceId)`
(взять `deviceId` из `await navigator.mediaDevices.enumerateDevices()`), зафиксировать `x.sinkId`/ошибку (`NotAllowedError`/`NotFoundError`/`InvalidAccessError`),
затем `x.close()`. Отдельно проверить на проде: не блокирует ли `speaker-selection` policy (ошибка/консоль).
**C. (Лабораторно, вне WebAudio-API):** loopback кабель output→input (с делителем) + импульс — единственный способ получить физический
round-trip; опционально, отдельной задачей.

---

## 6. Что НЕ доказано / границы

- «~20 мс» — субъективно; численного замера остатка нет. `outputLatency` — оценка Chrome (плавал 0.04–0.072), не физика.
- Вклад входа (`getUserMedia`/MediaStreamSource) и железа — не измерен; без loopback не отделим от `baseLatency`.
- `AudioContext.setSinkId` в Chrome 160 **не проверен runtime** (static: Chrome 110+ / MDN experimental); наличие/поведение — по протоколу §5B.
- Выигрыш `setSinkId` для BT в мс не измерен; BT-латентность остаётся BT-доменом.
- PulseCalibrator-фикс — предложение (2 файла), не применялся; требует GO/MICRO-PACK.
- Код не менялся: HEAD `e0476d6`, DIRTY 458 (3 monitor-файла после #1/#2); golden #1/rev 3.4 не тронуты.
  SHA на момент исследования: `DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`, `PulseCalibrator.ts 19c7bc0f…`,
  `audioContext.ts 0c5f25c9…`, `MicSourceV3.ts f834e8f3…`, `MonitorAwaken.test.ts 341df8de…`.

## 7. Что нужно от 007/OWNER
1. **Протокол §5A** — OWNER/007 снимают readout остатка (base/output/track settings/sinkApi) — это даст фактическую базу «→0».
2. **PulseCalibrator-fix** (§3) — согласовать как кандидат в MICRO-PACK (2 файла + тест), после GO.
3. **`setSinkId`** — решение OWNER/007 по семантике маршрута (переключать ли playback вместе с monitor), затем кандидат в MICRO-PACK (feature-detect + fallback);
   до этого — только проверка наличия (§5B).
4. Всё остальное (numeric latencyHint, узлы, worklet, BT, hardware) — не делать/документировать как границы.

— 006, 2026-12-15
