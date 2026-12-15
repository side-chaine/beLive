# PRODUCER-MAP

Все статусы по §5.3. `file:line` из текущего дерева `/home/nikit/projects/beLive`.

## Сводка

| # | Producer | Тип | Статус |
|---|---|---|---|
| P1 | `src/audio/pitch/yin-processor.js` | AudioWorklet (audio thread) | `SOURCE_PRESENT · REFERENCED · RUNTIME_WIRING_CONFIRMED` · `ACTIVE_RUNTIME_CONFIRMED = NOT-VERIFIABLE` |
| P2 | `src/sandbox702/pitch/pcm-capture.processor.js` | AudioWorklet (audio thread) | `SOURCE_PRESENT · REFERENCED · RUNTIME_WIRING_CONFIRMED` · `ACTIVE_RUNTIME_CONFIRMED = NO (init attempted, failed: mic permission-denied)` |
| P3 | main-thread analyser producer (`PitchEngine.initFromNode` + `_passiveTick`) | main thread | `SOURCE_PRESENT · REFERENCED · RUNTIME_WIRING_CONFIRMED` · `ACTIVE_RUNTIME_CONFIRMED = NOT-VERIFIABLE` |
| P4 | sandbox V2 adapter (`PitchEngineV2Adapter`) | main thread consumer/producer кадров | `SOURCE_PRESENT · REFERENCED · RUNTIME_WIRING_CONFIRMED` · `ACTIVE_RUNTIME_CONFIRMED = NOT-VERIFIABLE` |

## P1 · yin-processor

| Поле | Значение | Доказательство |
|---|---|---|
| status | `RUNTIME_WIRING_CONFIRMED` | `pitch-engine.ts:139-150` — addModule, `new AudioWorkletNode(ctx,'yin-processor')`, connect chain, `port.onmessage` |
| owner | audio thread (`YinProcessor`) | `yin-processor.js:14` |
| emitted outcomes | `ready`, `silence`, `no_pitch`, `pitch` | `yin-processor.js:47,103,133,164` |
| sample/time stamps | только `timestamp: currentTime` в pitch; у silence/no_pitch/ready штампа нет | `yin-processor.js:170` |
| reset/restart events | внутренний reset по сообщению `{type:'reset'}`, наружу ничего не эмитит | `yin-processor.js:64-71`; `pitch-engine.ts:257` |
| source sequence | НЕТ | сообщение не содержит id/index |
| source generation | НЕТ | нет поля |
| delivery path | `MessagePort` → `PitchEngine._onMsg` | `pitch-engine.ts:150,345` |
| ownership of message object | создан в ворклете, структурированно склонирован; main thread мутирует клон | `pitch-engine.ts:347` |

## P2 · pcm-capture processor

| Поле | Значение | Доказательство |
|---|---|---|
| status | `RUNTIME_WIRING_CONFIRMED`; runtime init attempted and failed | `PitchEngineV2Adapter.ts:585-593`; console сессии: `[s702:v2] initFromMic failed: MicAcquireError … permission-denied` |
| owner | audio thread (`PcmCaptureProcessor`) | `pcm-capture.processor.js:8` |
| emitted outcomes | `{pcm, blockStartFrame, currentFrameAtPost, blockIndex, sr}` | `pcm-capture.processor.js:33-39` |
| sample/time stamps | `blockStartFrame` (currentFrame первого сэмпла), `currentFrameAtPost`, `sr` | `:29,36,38` |
| reset/restart events | НЕТ обработки; `blockIndex` непрерывен | — |
| source sequence | ДА · `blockIndex` | `:37` |
| source generation | НЕТ | — |
| delivery path | `MessagePort` → `PitchEngineV2Adapter._tick` | `PitchEngineV2Adapter.ts:593` |
| ownership | клон сообщения у main thread; `pcm` — отдельный `slice(0)` | `pcm-capture.processor.js:34` |

## P3 · main-thread analyser

| Поле | Значение | Доказательство |
|---|---|---|
| status | `RUNTIME_WIRING_CONFIRMED` (метод + call sites), active use NOT-VERIFIABLE | `pitch-engine.ts:162-194,220-251`; call sites `PitchTab.tsx:317`, `PitchVizBridge.tsx:360`, `useLivePitchFeed.ts:190,219` |
| owner | main thread (`setInterval` 46 мс) | `pitch-engine.ts:183-185` |
| emitted outcomes | те же `WorkletMessage` | `pitch-engine.ts:229-249` |
| sample/time stamps | `timestamp: ctx.currentTime` | `:235` |
| source sequence | НЕТ | — |
| source generation | НЕТ | — |
| delivery path | прямой вызов `_onMsg` из таймера | `:226-249` |
| ownership | объект создаётся на main thread | — |

## P4 · sandbox V2 adapter

| Поле | Значение | Доказательство |
|---|---|---|
| status | `RUNTIME_WIRING_CONFIRMED` | `createPitchEngine.ts:19`; `PitchVizBridge.tsx:360,381` |
| owner | main thread |
| emitted outcomes | `WorkletMessage` (`pitch`/`no_pitch`/`silence`) | `PitchEngineV2Adapter.ts:293-305,479-486` |
| sample/time stamps | `timestamp: tContentSec` — контент-центр, не время приёма | `:299,485` |
| reset/restart events | `pause/resume`, `destroy` (reset ядра) | `:615-628,635-676` |
| source sequence | НЕ восстанавливает; использует `blockIndex` только для `contentIndex` | `:269-274` |
| source generation | НЕТ | — |
| delivery path | listeners → PitchLine/context | `:143-145` |
| ownership | **создаёт новый объект кадра** при эмите; исходный `timestamp` заменяется | `:293-300,479-486` |

## Замечания

- `SOURCE_PRESENT` подтверждён для всех четырёх, но это НЕ runtime proof.
- Для P1/P2 wiring доказан чтением кода; активное использование P1/P3/P4 на runtime-уровне не доказано.
- P2 — единственный producer с source sequence (`blockIndex`).
