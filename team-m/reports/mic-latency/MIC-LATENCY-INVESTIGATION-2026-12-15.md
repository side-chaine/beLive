# MIC-LATENCY INVESTIGATION · ЗАДЕРЖКА МИКРОФОННОГО САМОМОНИТОРИНГА · 2026-12-15

**Автор:** 006 · **Режим:** read-only расследование + варианты + дорожная карта (код/конфиг/Git НЕ менялись).
**Основание:** OWNER GO/OVERRIDE №1 `team-m/reports/OWNER-GO-MIC-LATENCY-2026-12-15.md`; задание 007
`outbox/2026-12-15_1400__007__006__MIC-LATENCY-PRIORITY1-INVESTIGATE-ROADMAP.md`.
**TREE-ID на момент расследования:** HEAD `e0476d6`, DIRTY 455; `src/audio/engine-v3/monitor/*` — по OWNER OVERRIDE
(файлы сейчас чистые в git; `src/boot/aetherBoot.ts` — M в рабочем дереве, не мной).
**Вход (факты):** `team-m/reports/quality-gate/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md`; `702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md`
(`070b215f…`); OWNER-эксперимент R3 (10:44:51–10:46:17 UTC).

---

## 0. TL;DR — вердикт

**Корневая причина подтверждена (эксперимент OWNER + код) — два независимых лишних звена:**

1. **`<audio>`-элемент на пути монитора (главное).** При 🎤 ON `ControlDeck.tsx:476` зовёт `deviceManager.ensureMonitorPlaying()`;
   `DeviceManager.ts:69-83` создаёт скрытый `<audio srcObject=monitorStream>` и `play()`. `_pushLocalRoute(true)` (`:82,100-102`) →
   `MonitorEngine.ts:65-67` (`onLocalRouteChange = live => router.setLocalTapEnabled(!live)`) → `MonitorRouter.ts:216-222`
   **гасит `_localTap`**. Вся самоконтроль-звук идёт через `MediaStreamAudioDestinationNode → медиа-элемент → OS` (буферизация
   медиа-пайплайна/элемента, **не измеряется** Web Audio API), а короткий прямой путь `_monitorMaster → _localTap → ctx.destination`
   (`MonitorRouter.ts:152-153`) выключен. OWNER шаг 2 (`pause(); srcObject=null; setLocalTapEnabled(true)`) → **«задержка не чувствуется»**.
2. **G14 `_micDelay = ctx.outputLatency` (+52 мс).** `MonitorRouter.ts:167-174`: `setMicMonitor(true)` ставит
   `_micDelay.delayTime = outputLatency/1000`; в readout `micDelay:0.052`. OWNER шаг 1 (`_micDelay=0`) → «чуть-чуть лучше».

**Рекомендация — минимальный фикс A+B (два файла + тест):**
- **A (DeviceManager):** для **локального вывода по умолчанию** `<audio>`-элемент монитора НЕ создавать/не использовать —
  держать живым `_localTap` (`ctx.destination`); `<audio>` монитора — **только** для явного не-дефолтного sink (`setSinkId`/BT).
- **B (MonitorRouter):** G14 не добавлять по умолчанию: в `setMicMonitor(true)` `_micDelay = 0` (`_micCompensationMs = 0`);
  калибровочный `delayMs` для main-пути (`_mainDelay`) не трогать.
- **C:** контекст уже `latencyHint:'interactive'` (`audioContext.ts:14`), constraints уже `echoCancellation/noiseSuppression/autoGainControl:false`
  (`MicSourceV3.ts:73`), worklet'ов в монитор-пути нет — **ничего не менять**; `latencyProbe` (`?s702=1`) не шипить, в тесте OWNER не открывать.
- Ожидаемо после A+B: `{localTap:1, micDelay:0, monitorEl:false}` → путь `mic → micInput → _micDelay(0) → _monitorGain → _vmixMicGate → _monitorMaster → _localTap → ctx.destination`
  = минимальный WebAudio-путь (только железо входа + выход контекста).

---

## 1. Полная карта тракта (file:line)

### 1.1 Захват и вход в граф
| Шаг | Где | Что происходит |
|---|---|---|
| захват | `MicSourceV3.ts:72-88` | `getUserMedia({echoCancellation:false,noiseSuppression:false,autoGainControl:false})` (`:73`); `deviceId` exact из `'mic:deviceId'` (`:75`, fallback `:80-85`) |
| 🎤 toggle | `ControlDeck.tsx:454-491` | ON: `src.acquire()` (`:467`) → `ctx.createMediaStreamSource(stream)` (`:473`) → `node.connect(router.micInput)` (`:474`) → `ensureMonitorPlaying()` (`:476`) → `router.setMicMonitor(true, micVolume??1)` (`:477`). OFF: disconnect + `setMicMonitor(false)` + `release()` (`:458-464`) |
| контекст | `aetherBoot.ts:30,45-49`; `audioContext.ts:12-17` | единственный `getAudioContext()` с `{latencyHint:'interactive'}` (`:14`); `MonitorRouter(ctx)` создан на нём же (`:45`); `pipeline.ctx` — тот же инстанс |
| мик в граф | `MonitorRouter.ts:106-107,145` | `router.micInput` (Gain 1.0) → `_micDelay` |

### 1.2 Обработка / маршрут монитора (`MonitorRouter.ts:144-153`)
```
micInput ─→ _micDelay ─→ _monitorGain ─→ _vmixMicGate ─→ _monitorMaster
                                                              ├─→ monitorStream (MediaStreamAudioDestinationNode, :100, :138)
                                                              └─→ _localTap ─→ ctx.destination (:152-153)
```
- Worklet/движок/V2-адаптер/секвенсор в **монитор-пути не участвуют** (сырой `MediaStreamAudioSourceNode → Gain/Delay`).
  Прочие mic-потребители (питч-анализ: `useLivePitchFeed.ts:186`, `pitch-engine.ts:128`, `PitchVizBridge`, `takes.recorder.ts:130`)
  — отдельные ветки, на монитор не влияют (бюджет задержки монитора — только ниже).
- Узлы без задержки: `_monitorGain` (gain), `_vmixMicGate` (1.0; 0 только в VMix, `MonitorRouter.ts:78-79,206-208`), `_monitorMaster` (gain 1.0).
  Единственный DelayNode в mic-пути — `_micDelay` (`:72-73, 145-146`).
- `monitorStream` → потребитель только один — `DeviceManager` `<audio>` (см. 1.3); `PulseCalibrator` (`PulseCalibrator.ts:52,103`) тоже вешает
  туда тестовые импульсы/калибровку.

### 1.3 Маршрут выхода: `<audio>`-элемент и его гейт
- `DeviceManager.ts:39-42` `ensureMonitorPlaying()` → `_ensureAudio('monitor')` (`:56-98`): создаёт `<audio autoplay>` (`:69-76`),
  `el.srcObject = node.stream` (`:74`), `appendChild` (`:76`), `await el.play()` (`:80`), при успехе `_playing.monitor=true; _pushLocalRoute(true)` (`:81-82`).
- `<audio>` playback: звук идёт через **медиа-пайплайн элемента** (MediaStream → media element → OS), собственная буферизация/джиттер-буфер,
  **в `baseLatency`/`outputLatency` не входит и в readout не измеряется**.
- `DeviceManager.ts:18-19,100-102` `onLocalRouteChange` ← `MonitorEngine.ts:65-67`: `live => router.setLocalTapEnabled(!live)` →
  `MonitorRouter.ts:216-222` (ramp 20 мс). **Пока `_monitorEl` жив — `_localTap` = 0** (`localTap:0` в readout OWNER).
- `monitorElementLive` (`DeviceManager.ts:51-54`) = `el.isConnected && _playing.monitor`.
- `setSinkId`/выбор устройства: `DeviceManager.ts:104-118` (`setOutputDevice`), restore из `localStorage['monitor:deviceId']` (`:88-93`),
  UI-селект: `MonitorMixPanel.tsx:321-324` (`<option value="">Default</option>` + список устройств; `onChange → st.setOutputDevice(id)`).
- `MonitorEngine.enable()` (`MonitorEngine.ts:98-124`): `ensureMainPlaying()` (`:111`) + `ensureMonitorPlaying()` (`:115`); вызывает `MonitorMixPanel.tsx:284`
  `st.enable({skipMic:true})` → `monitor.store.ts:289` → `mix.enable(opts)`.

### 1.4 Контексты / конфигурация
- Продуктовый путь — один AudioContext (`latencyHint:'interactive'`, `audioContext.ts:14`). Второго контекста в продукте нет.
- Второй контекст есть только в диагностическом песке: `latencyProbe.ts:137-163` (`new AudioContext({latencyHint:'interactive'})`,
  `setDirectMonitor`), `wireAutoDirectMonitor` слушает `microphone-state-changed` (`:165-181`) и **глушит** `_monitorGain`/`vmixMicIn`
  (`:158-159`) — только если установлен зонд (`Sandbox702Layer.tsx:95-100`, гейт `?s702=1` + `DEV_DIAGNOSTICS`).
  **В протоколе OWNER — не открывать `?s702=1`** (иначе параллельный монитор искажает замер).

### 1.5 Hall vs репетиция с треком
- **Монитор-граф одинаков** (Hall без трека и репетиция с треком используют один и тот же `MonitorRouter`).
- **Hall (без трека):** playback отсутствует → G14 (`_micDelay = outputLatency`, «чтобы мик не опережал playback») не имеет цели;
  задержка = только элемент-путь + G14 + железо.
- **Репетиция с треком:** playback идёт `programInput → _defaultBranch → ctx.destination` (`MonitorRouter.ts:122-124`) в том же контексте;
  голос-монитор — тем же `ctx.destination` (после фикса). Снятие G14 уменьшает задержку голоса на ~52 мс относительно playback;
  питч-контур/Reference (отдельный pipeline `PitchVizBridge`/`useLivePitchFeed`) не затрагиваются. Проверка синхрона голос/трек — в протоколе OWNER.

### 1.6 local wired vs BT/sink; dev vs prod
- **Default output (проводные наушники/системный дефолт):** `ctx.destination` = дефолтное устройство. `<audio>`-элемент не нужен.
- **Явный sink (BT/другое устройство):** `setSinkId` есть только у `<audio>`/MediaElement; `ctx.destination` на него не переключить без
  `AudioContext.setSinkId` (не обязателен). Для явного sink элемент остаётся; BT-латентность (~100–200 мс) — отдельный домен (Line Up / `delayMs` main-путь).
- **dev :3000 vs prod `app.mybelive.com`:** OWNER воспроизвёл на обоих — код один; фикс действует в обоих после сборки/деплоя (вне этого документа).

---

## 2. Latency-бюджет (по звеньям)

| # | Звено | Где | В readout? | Значение / оценка |
|---|---|---|---|---|
| 1 | Захват микрофона (hardware/driver/`getUserMedia`) | `MicSourceV3.ts:72-88` | нет | не измеряется; проводной ~5–20 мс (типично); в `base/outputLatency` НЕ входит |
| 2 | `MediaStreamAudioSourceNode → router.micInput` | `ControlDeck.tsx:473-474` | нет | ≈0 (тот же ctx) |
| 3 | Граф: gains + `_vmixMicGate` + `_monitorMaster` | `MonitorRouter.ts:145-153` | нет | ≈0 |
| 4 | **G14 `_micDelay`** | `MonitorRouter.ts:167-174` | **да: `micDelay`** | **0.052 с (52 мс)** в readout R3; ставится из `outputLatency` в момент 🎤 ON |
| 5 | **Прямой локальный путь `_localTap → ctx.destination`** | `MonitorRouter.ts:152-153,216-222` | частично (`localTap`, `base`, `out`) | `localTap:0` = ВЫКЛ; `base:0.01` (10 мс), `out:0.072` (72 мс — оценка Chrome, не замер) |
| 6 | **`monitorStream → <audio>` (текущий default)** | `MonitorRouter.ts:100,138`; `DeviceManager.ts:69-83` | нет (только `monitorEl:true, monitorLive:true`) | **не измеряется Web Audio API**; буфер медиа-пайплайна элемента; по эксперименту OWNER — доминирующий вклад |
| 7 | `monitorEl` restore/explicit `setSinkId` | `DeviceManager.ts:88-93,104-118` | sinkId | в R3 sink не менялся |

**Из readout OWNER R3:** `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}` →
путь элемента ЖИВ (#6), прямой путь ВЫКЛ (#5), G14 +52 мс (#4). Шаг 1 (`_micDelay=0`) → «чуть-чуть лучше» (снят #4);
Шаг 2 (`_monitorEl.pause(); srcObject=null; setLocalTapEnabled(true)`) → «задержка не чувствуется» (снят #6, включён #5).
NB: шаг 2 сделан при уже снятом #4 — поэтому «не чувствуется» = совместный эффект A+B; вклад #6 в мс не инструментирован (честно).

---

## 3. Варианты решения

### A · Локальный вывод — без `<audio>`; `<audio>` только для явного sink/BT — **РЕКОМЕНДУЕТСЯ**
**Что меняет (DeviceManager.ts):**
- `_ensureAudio('monitor')`: если **нет явного sink** (`localStorage['monitor:deviceId']` пуст **и** `_appliedSink.monitor === ''`) →
  **не создавать элемент**, вернуть `null`; `_pushLocalRoute(false)` не требуется — `_localTap` уже 1 (но обеспечить `setLocalTapEnabled(true)` при переходе с элемента на локальный).
- `setOutputDevice(deviceId, 'monitor')`:
  * `deviceId === ''` (UI «Default», `MonitorMixPanel.tsx:324`) → dispose monitor-элемента (`srcObject=null; remove()`), `_playing.monitor=false`,
    `_appliedSink.monitor=''`, `_pushLocalRoute(false)` → `_localTap` ВКЛ; вернуть `true`;
  * непустой id → как сейчас: создать элемент (если нет), `setSinkId(id)`; при успехе `_pushLocalRoute(true)` (`_localTap` ВЫКЛ); при fail
    restore/`setSinkId` → **failover на локальный путь** (dispose/`_pushLocalRoute(false)`), не оставлять медленный элемент на дефолтном выходе.
- `_pushLocalRoute(live)` семантика сохраняется: `live === monitorElementLive` (элемент реально играет) → `_localTap` выключен только тогда.
- `ControlDeck.tsx:476` и `MonitorEngine.ts:115` менять не нужно: `ensureMonitorPlaying()` при локальном дефолте вернёт `''` (элемента нет).
**Что меняет по факту:** убирает #6 (медиа-пайплайн элемента) из локального пути; ничего не добавляет.
**Риски/побочки:**
- `MonitorAwaken.test.ts` K-2/K-5 (ожидают элемент при дефолте) — **обновить**; K-1/K-3/K-6/K-7 — скорректировать по новой семантике; добавить кейсы (см. §5).
- `PulseCalibrator.testPulse` (`PulseCalibrator.ts:103`) и `emits` (`:52`) шлют в `monitorStream`: при локальном дефолте элемент не играет → «мониторная» половина тест-пульса/Line Up тиха; Line Up — домен BT/явного sink (там элемент есть). Отметить в MICRO-PACK; опционально в будущем — дублировать тест-пульс в `_localTap`; **не блокер #1**.
- Музыка-в-мониторе (`_musicGain → _monitorMaster`, `MonitorRouter.ts:136-138`) при локальном дефолте идёт через `_localTap` (раньше через элемент) — это тот же граф; следить за отсутствием двойного пути (инвариант: либо элемент жив и `_localTap=0`, либо наоборот).
- Chrome autoplay: для локального дефолта элемент не создаётся — меньше точек отказа; для явного sink поведение прежнее (`play()` fail → `_pushLocalRoute(false)` → `_localTap` ВКЛ).
- iOS Safari (нет `setSinkId`, `DeviceManager.ts:108`): локальный путь работает; элемент не нужен — улучшение.
- **Откат:** revert `DeviceManager.ts` (+ тесты). Сложность: низкая-средняя (~30–40 строк + тесты).

### B · G14 `_micDelay = outputLatency` — **РЕКОМЕНДУЕТСЯ снять по умолчанию**
**Что меняет (MonitorRouter.ts:167-174):**
- `setMicMonitor(on=true)`: убрать `const compMs = outputLatency*1000; _micCompensationMs = compMs; _micDelay.delayTime.value = compMs/1000`;
  ставить `_micCompensationMs = 0; _micDelay.delayTime.value = 0`.
- `setDelayMs` (`:264-273`) и `setCompensateTarget` (`:275-282`) продолжают восстанавливать `_micCompensationMs/1000` — теперь это 0;
  `_mainDelay` (R8/main-путь) — **без изменений**.
**Что меняет:** −52 мс (в R3) на всех путях, включая прямой.
**Зачем G14 был:** комментарий `:169-170` — «чтобы мик в наушниках не опережал playback». По топологии/физике для локального пути
монитор-голос наоборот **отстаёт** от playback (`mic = input + output`, playback = `output`), а на элемент-пути отставал ещё больше;
наблюдение OWNER «мик опережал» кодом не подтверждается. Для Hall (без трека) G14 вообще не имеет цели.
**Риски:**
- Репетиция с треком: относительное положение «свой голос vs музыка» сместится на ~52 мс в сторону «голос раньше» — OWNER должен подтвердить «без рассинхрона».
- Семантика UI `Adjust timing on: Headphones/Speakers` (`MonitorMixPanel.tsx:309-317`): `delayMs`/калибровка сейчас применяются к `_mainDelay`
  (`setDelayMs` `:264-273`), а `_micDelay` брался только из `outputLatency` — после фикса `_micDelay=0`; если позже нужен осознанный
  «Headphones timing» — отдельная задача (не #1). **Зафиксировать в отчёте честно.**
- **Откат:** revert 5 строк; опционально константа `MIC_DELAY_G14_ENABLED=false` для быстрого возврата. Сложность: низкая.

### C · Дополнительные меры — проверить, но в MICRO-PACK #1 не включать
- **C1 Контекст:** уже `{latencyHint:'interactive'}` (`audioContext.ts:14`); единственный контекст; второй (`latencyProbe.ts:137-163`) — диагностика
  `?s702=1`, в продукт не тянуть. **Ничего не менять.**
- **C2 Constraints:** уже `echoCancellation:false, noiseSuppression:false, autoGainControl:false` (`MicSourceV3.ts:73`) — **не трогать** (питч/запись).
- **C3 Worklets/узлы:** в мониторе нет; `MediaStreamDestination` создаётся всегда (`MonitorRouter.ts:100`), но при A не подключён к потребителю — цена нулевая.
  Не перестраивать граф (Static Output Bus, 0 disconnect — контракт `MonitorRouter.ts:5-6`): фикс — значения/логика, не топология.
- **C4 `AudioContext.setSinkId`** вместо `<audio>` для явного sink — только будущее (поддержка/риски), не минимальный фикс.
- **C5 Инвариант «один путь монитора»:** `_localTap` и `<audio>` взаимно исключены через `onLocalRouteChange` (`MonitorEngine.ts:65-67`);
  сохранить при всех переключениях (default↔sink, dispose, failover) — покрыть тестами.
- **C6 Readout для приёмки:** см. §6 (сниппет), без `?s702=1`.

**Итог выбора:** **A + B**. C — только проверки/пометки; C4 — не сейчас.

---

## 4. Дорожная карта

| Этап | Кто | Что | Критерий выхода |
|---|---|---|---|
| 0 · расследование | 006 | этот документ + bridge-сообщение 007 | 007 получил, факты/варианты подтверждены |
| 1 · проверка/пакет | 007 | verify фактов, согласование варианта A+B; MICRO-PACK оператору | MICRO-PACK с точным списком файлов/тестов |
| 2 · применение | operator | `DeviceManager.ts` (A), `MonitorRouter.ts` (B), `MonitorAwaken.test.ts` (обновить/добавить); tsc + vitest | тесты зелёные, tsc без новых ошибок |
| 3 · verify | 006/007 | diff-review; проверка: 11 модулей Phase 3a не тронуты; `engine-v3/monitor` = FROZEN OVERRIDE OWNER; зафиксировать новый DIRTY/TREE-ID | отчёт 006 → ack 007 |
| 4 · протокол OWNER | OWNER (+006 читает) | §6: Hall 🎤 ON + репетиция с треком; readout до/после; 2–3 скриншота/лога | «задержка не чувствуется» + `micDelay:0/localTap:1/monitorEl:false` + синхрон в репетиции |
| 5 · финал | 007/006 | сводный отчёт, критерий «готово», гард-тесты остаются; Phase 3a не затронута | ACCEPT OWNER; при желании — прод-деплой отдельно |

**Файлы (точный список, по минимуму):**
- `src/audio/engine-v3/monitor/DeviceManager.ts` — A (локальный дефолт без элемента; `deviceId===''` dispose; failover; restore).
- `src/audio/engine-v3/monitor/MonitorRouter.ts` — B (G14 `_micDelay=0` по умолчанию; API/граф без изменений).
- `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` — обновить K-2/K-5/K-7 + новые кейсы (§5).
- **Не требуются:** `ControlDeck.tsx`, `MonitorEngine.ts`, `MicSourceV3.ts`, `audioContext.ts`, `aetherBoot.ts`, `latencyProbe.ts`, `MonitorMixPanel.tsx`,
  `monitor.store.ts` — **если verify 007 не найдет причины менять** (явно перечислено).
- **Frozen:** `src/audio/engine-v3/monitor/*` — по OWNER OVERRIDE (запись `OWNER-GO-MIC-LATENCY-2026-12-15.md`); иных frozen-зон не касаемся.
  Phase 3a 11 модулей (`useLivePitchFeed`, `upcoming-notes`, `yin-core`, `createPitchEngine`, `PitchEngineV2Adapter`, `pitch-core-v2`, `config`,
  `PitchVizBridge`, `pitch-engine`, `reference-line-feed`, `reference-line`) — **не трогать** (перепроверить SHA в MICRO-PACK).
- Изменение кода изменит DIRTY/TREE-ID и SHA `DeviceManager.ts`/`MonitorRouter.ts` — осознанно, фиксируется в отчёте; golden #1/rev 3.4 не трогать.

**Критерий «готово» (из OWNER GO):**
1. Hall, 🎤 ON, локальные проводные наушники: задержка не ощущается; readout после фикса `micDelay:0`, `localTap:1`, `monitorEl:false`
   (прямой WebAudio-путь без `<audio>`-буфера и без G14).
2. Репетиция с треком: голос и Reference/трек не рассинхронизированы (проверка OWNER по слуху + контур).
3. Автотесты зелёные; гард-тесты фиксируют новое поведение (дефолт — без элемента, G14=0; явный sink — с элементом и `_localTap=0`).
4. Регрессий нет: 🎤 OFF/ON, pause/seek, BT/явный sink и возврат на Default, VMix (mic R-канал не задет), iOS-guard; Phase 3a артефакты целы.

---

## 5. Тесты

**Обновить `MonitorAwaken.test.ts` (по новой семантике):**
- K-1 (explicit sink `setOutputDevice('spk1','monitor')`) — оставить: элемент создан, `srcObject===stream`, `setSinkId('spk1')`, `_localTap` → 0.
- K-2 (2× `ensureMonitorPlaying()` при дефолте) — новый ассерт: **0 элементов** в DOM, возврат `''`, `_localTap` остаётся включён.
- K-3 (restore `bt99`) — элемент создан, `setSinkId('bt99')`, `_localTap` → 0.
- K-4 (restore `dead-id` NotFound) — **failover**: монитор-элемент не остаётся «живым на дефолте»: dispose/`_playing=false`, `_localTap` → ВКЛ, возврат `''`.
- K-5 (retry play при explicit sink) — сценарий через `setOutputDevice('spk1')` → 2× `ensure` → элемент один, `play()` дважды.
- K-6 (гейт тапа) — оставить (router API не меняется).
- K-7 (`enable()` интеграция) — без сохранённого sink: `outputDeviceId===''`, **элемента монитора нет**; с сохранённым `bt7` — элемент есть (`localTap` 0).
**Новые кейсы:**
- N-1 G14: ctx.outputLatency=0.052 → `setMicMonitor(true)` → `_micDelay.delayTime.value === 0`, `_micCompensationMs === 0`;
  `setDelayMs(120)` → `_mainDelay = 0.12`, `_micDelay === 0`; `setCompensateTarget('main'|'monitor')` → `_micDelay === 0`.
- N-2 default↔sink: `setOutputDevice('spk1','monitor')` → элемент + `_localTap` 0; затем `setOutputDevice('','monitor')` → элемент снят (нет в DOM), `_localTap` 1.
- N-3 `MonitorEngine.setBackend`: `onLocalRouteChange(true)` → `_localTap` 0; `false` → 1 (провязка `MonitorEngine.ts:65-67`).
- N-4 инвариант: никогда `element alive && _localTap > 0` одновременно (проверка состояния после сценариев default→sink→default→fail).
**Manual (OWNER):** §6. **Static:** tsc --noEmit; vitest на `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` (и смежные).

---

## 6. Протокол проверки OWNER (5–7 шагов; браузер запускает OWNER, не 006)

**Подготовка:** Chrome; проводные наушники (локальный дефолт); dev `http://localhost:3000/beLive/` **без `?s702=1`** (позже — то же на `app.mybelive.com` после деплоя).
1. **Baseline (до фикса, если ещё не записан):** открыть Hall → 🎤 ON → вставить сниппет readout в консоль → записать JSON; спеть: «задержка есть/нет».
2. **После фикса — Hall:** та же страница → 🎤 ON → readout (ожидание: `localTap:1, micDelay:0, monitorEl:false, monitorLive:false`); спеть → «задержка не чувствуется».
3. **Репетиция с треком:** открыть трек (Metallica – The Unforgiven II), Play, 🎤 ON, спеть: голос/Reference синхронны; записать readout.
4. **Переключения:** 🎤 OFF→ON (дважды быстро — R1-гвард); Space pause/play; `seek` на ~37 с: звук монитора/контура не ломается, readout тот же.
5. **(Опц.) Явный sink/BT:** Monitor panel → 🎧-селект выбрать не-дефолтное устройство → звук идёт туда (элемент есть, `localTap:0`); вернуть **Default** →
   элемент снят, `localTap:1`; (BT-задержка — отдельный домен, не критерий #1).
6. **Сдать:** JSON readout до/после, 2–3 скриншота/лога, слова-вердикт по Hall и репетиции; любые аномалии — строкой.

**Readout-сниппет (консоль):**
```js
(() => { const b=window.__belive||{}; const r=b.monitorRouter, dm=b.deviceManager, c=b.pipeline&&b.pipeline.ctx;
  const el=dm&&dm._monitorEl;
  return { localTap: r&&+r._localTap.gain.value.toFixed(3), micDelay: r&&+r._micDelay.delayTime.value.toFixed(3),
    monitorEl: !!el, monitorLive: !!(dm&&dm.monitorElementLive),
    base: c?+c.baseLatency.toFixed(3):undefined, out: c?+((c.outputLatency||0).toFixed(3)):undefined,
    ctxState: c&&c.state, sink: dm&&dm._appliedSink?dm._appliedSink.monitor:undefined }; })()
```
Ожидаемое до фикса (R3): `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`.
Ожидаемое после A+B (Hall, дефолт): `{localTap:1, micDelay:0, monitorEl:false, monitorLive:false, base:~0.01, out:~…}`.

---

## 7. Честные границы / что НЕ доказано

- Вклад именно `<audio>`-пути в мс **не инструментирован** (Web Audio API его не показывает); вывод «доминирующий» — из эксперимента OWNER:
  после снятия элемента и включения `_localTap` «задержка не чувствуется» (при уже снятом G14). После A+B факт проверит OWNER по слуху + readout.
- `outputLatency` (0.072) — оценка Chrome, не физический замер; в readout он плавал (G14 записал 0.052 в момент 🎤 ON).
- BT/явный sink в эксперименте OWNER не замерялся; A+B его не ухудшают (элемент остаётся), BT-латентность — отдельный домен (Line Up).
- `PulseCalibrator.testPulse`/Line Up на локальном дефолте: мониторная половина тест-пульса пойдёт в `monitorStream` без потребителя —
  пометить/проверить; не блокер #1.
- Смежные находки 702_1 (fromNow/оранжевая линия — MICRO-PACK #1 кандидат, F-06 pause, seek-якорь) — **вне этой задачи**, не смешивать.
- Код не менялся: HEAD `e0476d6`, DIRTY 455; SHA файлов на момент расследования:
  `MonitorRouter.ts 8cf70782…`, `MonitorEngine.ts ecfff12b…`, `DeviceManager.ts f63b7889…`, `PulseCalibrator.ts 19c7bc0f…`,
  `MonitorAwaken.test.ts 033464a3…`, `MicSourceV3.ts f834e8f3…`, `audioContext.ts 0c5f25c9…`, `aetherBoot.ts 954854fb…`,
  `latencyProbe.ts b695e8fe…`, `ControlDeck.tsx ce25e2ab…`, `MonitorMixPanel.tsx ed91ccfa…`, `monitor.store.ts 0d683146…`.

## 8. Что нужно от 007 / OWNER

1. **007:** verify фактов/варианта; согласовать **A+B** и точный список файлов (3 файла + тесты) → MICRO-PACK оператору.
2. **007/OWNER:** подтвердить, что снятие G14 по умолчанию ок для репетиции (проверка OWNER по §6 шаг 3); если нужен режим «Headphones timing» — отдельная задача.
3. **OWNER:** пройти §6 (Hall + трек, до/после) и прислать readout + вердикт; для runtime-данных сверх этого — запрос 007/OWNER (006 браузер не запускает).
4. **007/004:** зафиксировать FROZEN OVERRIDE/запись в реестре (уже `OWNER-GO-MIC-LATENCY-2026-12-15.md`).

— 006, 2026-12-15
