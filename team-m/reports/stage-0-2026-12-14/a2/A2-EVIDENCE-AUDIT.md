# A2 · EVIDENCE AUDIT · TIME-DOMAIN · 2026-12-14

**Автор прохода:** 001 · **Session:** `ses_d8c388ea3ffetd10diVZ3dy74w` (новая чистая сессия, A1 не видела) · **Model:** `opencode-go/qwen4-max`
**Режим:** DOCUMENT ONLY · READ-ONLY · whitelist U1–U6 · Astra/009 STRICT NO-CALL · 002 не запускался
**Дата:** 2026-12-14 · **Код/конфиг/frozen не менялись**

---

TRUNCATED: no

# PHASE A2 · TIME-DOMAIN EVIDENCE AUDIT (read-only, whitelist соблюдён; вне whitelist не открыто ничего)

## 1) Таблица вердиктов

| ID | VERDICT | FILE:LINE | Что подтверждено | Чего не хватает |
|----|---------|-----------|------------------|-----------------|
| U1 | **CONFIRMED** | PitchEngineV2Adapter.ts:247,253-257,269-274,277-279,299; :502-518; PitchVizBridge.tsx:389-392 | `center=null` всегда без worklet-штампа; vocal-роль идёт только через `initFromNode→_attachAnalyser→setInterval→_tick()` без аргумента ⇒ stamp=null ⇒ fallback `performance.now()/1000 − (lag+0.5)·hop/sr`, hop=buf.length=F (:261). Fallback применяется и при голом Float32Array вместо штампа (:251-252). Timestamp эталона DEV = perf-эпоха, публикуется как есть (:299) | config.ts (точные lag/F) для численной сверки вычитаемого члена |
| U2 | **CONFIRMED** (формула маппинга — NOT-DETERMINABLE) | PitchVizBridge.tsx:338,123-125,134; pitch-engine.ts:347; Adapter:299,485 | Приоритет `timestamp ?? tAudible ?? ac.currentTime ?? 0`. Путь tAudible реален: V1 штампует tAudible на каждый msg (:347), V2 не штампует никогда. Интерпретация — «ctx-время» по месту вызова `ctxTimeToTransportSec` (:124) и контракту (:52,121,272-273). DEV/PROD: у V2 pitch-кадров timestamp есть всегда ⇒ tAudible не потребляется; у V1 passive timestamp=:235 есть ⇒ tAudible затенён; no_pitch/silence без timestamp: DEV→ac.currentTime (момент приёма), PROD→tAudible | pitchviz.ts: тело ctxTimeToTransportSec/buildLiveClockMap (вычитается ли latencySec, арифметика якорей) — REQUEST |
| U3 | **CONFIRMED** (сторона процессора — NOT-DETERMINABLE) | Adapter:502-518 vs 520-603 (:526-529,560-570,588-593); clock-domain.ts:48-56; Bridge:392,418 | initFromNode: analyser+таймер, штампа нет ⇒ center=null ⇒ perf-fallback. initFromMic: worklet `pcm-capture`, onmessage→_tick(stamp)⇒`contentCenterOfBlock`⇒center.sec=(blockStartFrame+F/2−lag·H)/sr. Обе цепочки подтверждены до границы адаптера | pcm-capture.processor.js: что blockStartFrame реально = currentFrame первого кванта (заявлено только комментарием clock-domain.ts:28) — REQUEST |
| U4 | **CONFIRMED** (PROD-mic потребление — NOT-DETERMINABLE) | createPitchEngine.ts:18-19; pitch-engine.ts:235,347,62-69,246-248; Bridge:338 | PROD всегда `new PitchEngine()` (DEV-гейт фабрики, флаг не работает). Passive timestamp=`ctx.currentTime` на момент тика (не content-center). tAudible=`getOutputTimestamp().contextTime − _outLatencySec`, фолбэк currentTime (:62-69), штампуется на ВСЕ кадры (:347), но в passive-пути НЕ потребляется бриджем — затенён приоритетом timestamp. Источник ≠ конечное значение: Bridge фактически берёт ctx.currentTime | yin-processor.js: несёт ли worklet-msg поле timestamp и в каком домене (от этого зависит, берёт ли Bridge timestamp или tAudible для PROD-голоса) — REQUEST; вызывающий setOutputLatency вне whitelist |
| U5 | **CONFIRMED** | Adapter:118-124,506,526-529; pitch-engine.ts:77-83,93,167; Bridge:109-112; clock-domain.ts:134-135; Adapter:211,565-569 | ОБА пути ОБА движков резолвятся через один аксессор к одному глобалу `window.audioEngine.audioContext`; `new AudioContext` отсутствует в обоих движках; `_micCtx=_ctx` (:528-529). Вывод не из одного поля mainCtx — из трассировки обоих init. crossContextOffset=0 — тождество по построению (sameContext=true asserted :567, хардкод в дампе :211), НЕ измерение. Косвенно: analyser создаётся в этом ctx и tap к нему подключается (:130-133) — успешный init несовместим с чужим контекстом tap'а | runtime-подтверждение, что глобал не переприсваивается между вызовами; происхождение vocalReferenceTap (pipeline вне whitelist) |
| U6 | **CONFIRMED** (точка применения — NOT-DETERMINABLE) | Bridge:257-263,426-427; Adapter:490-492,546-564,570; clock-domain.ts:105-107,95,194-195 | latencySec=`machineAlignmentSec`=output+input (только mic-адаптер пишет `_split`; vocal `_split=null` ⇒ его геттер=0, но мост его не читает). Применяется через ОДИН общий liveMap и один toFrame к обеим ролям (:316-346) — разделения по роли НЕТ. measured=inputLatencyKnown из track.getSettings().latency (:550-553); fallback: outLat→0, input→0+20мс неопределённости, rank 1; PROD: у V1 геттеров нет ⇒ latencySec=0, measured=false (:426-427 `?? 0/false`) | pitchviz.ts: входит ли latencySec в формулу и с каким знаком — REQUEST |

## 2) MAIN SYSTEM VERDICT

**DEV: DIFFERENT EPOCH · PROD: NOT-DETERMINABLE.**

- **Evidence for reference (эталон):** DEV — perf-эпоха: Adapter:277-279+299, путь принудительно analyser (:502-518, Bridge:389-392). PROD — ctx-эпоха: pitch-engine.ts:235 (`ctx.currentTime`), потребляется бриджем по приоритету (Bridge:338).
- **Evidence for vocal (голос):** DEV — ctx-сэмпл-клок: Adapter:269-274+485, clock-domain.ts:50-53; штамп обязан быть ctx-доменным: спека W3C (проверено через context7) — в AudioWorkletGlobalScope единственные часы currentFrame/currentTime (= внутренние часы контекста), performance недоступен; адаптер не посылает ворклету сообщений (port.postMessage отсутствует) ⇒ perf-эпоха туда не попадает. PROD — NOT-DETERMINABLE: поле timestamp worklet-msg не проверено (yin-processor.js); ветка tAudible — ctx-эпоха (spec: contextTime «same units and origin as currentTime», pitch-engine.ts:62-69,347).
- **Transformation/alignment:** оба потока проходят ОДНУ функцию `ctxTimeToTransportSec(t, liveMap)` с ОДНИМ liveMap (Bridge:124,338-342,257-263,406-407,426-427); переякорь на seek/pause общий (:452-477). Ни одного perf→ctx преобразования в whitelist нет. Одинаковая функция одного аргумента не может слить два разных начала отсчёта ⇒ в DEV опубликованные tContent эталона и голоса остаются в разных эпохах (сдвиг = момент создания контекста в perf-шкале, runtime-зависим). Одинаковые единицы (сек→мс) ≠ общая эпоха; один AudioContext ≠ общая эпоха (perf-штамп эталона живёт вне его часов).
- **Latency compensation:** output+input mic-происхождения применяется к обеим ролям симметрично (Bridge:426, clock-domain:105-107) — выравниванию эпох не помогает; точная точка вычитания не прочитана (REQUEST pitchviz.ts), но на вывод об эпохах не влияет (симметрия доказана структурно).
- **Runtime causality status:** статическая трассировка кода; runtime-замеров нет, величина epoch-сдвига не установлена.

**VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN** (несовпадение эпох в DEV доказано статически, но причинная связь с видимыми скачками не установлена: рендерер/стор-потребитель вне whitelist, runtime запрещён).

## 3) U1 × U6 CROSS-CHECK

- При `center=null` worklet-штампа нет ⇒ commit в штампе НЕ содержится. Однако fallback сам вычитает `(lag+0.5)·hop/sr` (Adapter:279); в analyser-пути hop=F ⇒ член тождественно равен `commitLatencySec` при captureHop=F (clock-domain:23-24) — commit-эквивалент встроен в fallback, но в **perf-эпохе**.
- `contentCenterPlaybackOffset` остаётся output+input (clock-domain:105-107) и берётся из **mic**-split (Bridge:426, Adapter:490-492); двойного вычитания commit мостом нет — запрет 149.333 мс соблюдён конструктивно.
- Итог связки: инвариант комментария clock-domain:100-103 («штамп уже content-center в часах контекста») для DEV-эталона **нарушен не двойной компенсацией, а эпохой**: предпосылка верна только для worklet-пути. Численная сверка 149.333 с fallback-членом не выполнена — config.ts не читался (REQUEST).

## 4) CLAIM STATUS MOVEMENT

| ID | ДО | ПОСЛЕ | Что изменило статус |
|----|----|----|----|
| U1 | PARTIAL | CONFIRMED | Полная формула fallback + принудительность analyser-пути для vocal (:247-279,502-518) |
| U2 | FACT | CONFIRMED (формула NOT-DET) | Приоритет/tAudible/DEV-PROD различия доказаны; тело маппинга вне whitelist |
| U3 | NOT-AUDITED | CONFIRMED (процессор NOT-DET) | Обе init-цепочки прослежены до границы адаптера |
| U4 | FACT | CONFIRMED (mic-поле NOT-DET) | DEV-гейт фабрики + затенение tAudible приоритетом timestamp |
| U5 | FACT | CONFIRMED | Оба пути обоих движков → один глобальный аксессор; offset=0 по построению, не измерением |
| U6 | INFERENCE | CONFIRMED (точка применения NOT-DET) | Источник latencySec, ролевая симметрия, measured/fallback доказаны кодом |

## 5) LIMITATIONS (без runtime)

Величина perf↔ctx сдвига неизвестна и session-зависима; тела worklet-процессоров и pitchviz.ts не прочитаны; вызывающий `setOutputLatency` не установлен; происхождение `vocalReferenceTap` (pipeline) вне whitelist; рендерер и монтирование бриджа в PROD (`__pitchOwner='tab'` альтернатива) не проверены; спека W3C Web Audio проверена через context7 (единственный внешний источник).

## 6) REQUESTED SCOPE EXPANSIONS

REQUEST: src/sandbox702/pitch/pitchviz.ts · U2/U6/MAIN — без тела ctxTimeToTransportSec/buildLiveClockMap не доказать точку и знак применения latencySec и арифметику якорей.
REQUEST: src/sandbox702/pitch/pcm-capture.processor.js · U3/MAIN(DEV-голос) — без него происхождение blockStartFrame=currentFrame подтверждено только контрактом, не кодом.
REQUEST: src/audio/pitch/yin-processor.js · U4/MAIN(PROD-голос) — без него не определить, потребляет ли Bridge timestamp или tAudible для PROD-mic и в какой эпохе PROD-голос.
REQUEST: src/sandbox702/pitch/config.ts · U1×U6 — численная сверка fallback-члена с 149.333 мс (lag, frameSize).
