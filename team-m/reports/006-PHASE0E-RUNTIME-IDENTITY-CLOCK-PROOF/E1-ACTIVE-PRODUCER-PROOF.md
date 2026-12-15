# E1 · ACTIVE PRODUCER PROOF

```text
Вывод: в активном runtime-пути ни один pitch-производитель не доказан как ACTIVE_RUNTIME_CONFIRMED
       для ФАКТИЧЕСКОЙ генерации кадров. Наблюдён runtime-факт: mic-путь адаптера был запущен и упал
       (permission-denied). Анализ-путь и yin-путь на runtime не подтверждены.
Проверено: консоль сессии, глобалы, call sites исходников.
Риск: без runtime-инструментации нельзя отличить «путь не используется» от «путь используется, но молчит».
Следующий шаг: для ACTIVE_RUNTIME_CONFIRMED нужна инструментация producer'а в разрешённом GO.
```

## Статусы производителей

| Producer | SOURCE_PRESENT | REFERENCED | RUNTIME_WIRING_CONFIRMED | ACTIVE_RUNTIME_CONFIRMED |
|---|---|---|---|---|
| P1 `yin-processor.js` | YES | YES (`pitch-engine.ts:140-144`) | YES (`:146-150`) | **NOT-VERIFIABLE** (кадров от него в консоли нет) |
| P2 `pcm-capture.processor.js` (adapter mic) | YES | YES (`PitchEngineV2Adapter.ts:585-593`, `PitchVizBridge.tsx:376`) | YES | **NO**: init ВЫПОЛНЯЛСЯ в runtime и упал: `[s702:v2] initFromMic failed: MicAcquireError … permission-denied` (`PitchEngineV2Adapter.ts:457,510`) |
| P3 main-thread analyser (`initFromNode`) | YES | YES (`PitchTab.tsx:317`, `PitchVizBridge.tsx:360`, `useLivePitchFeed.ts:190,219`) | YES | **NOT-VERIFIABLE** |
| P4 sandbox V2 adapter (vocal role) | YES | YES (`createPitchEngine.ts:19`) | YES | **NOT-VERIFIABLE** (нет лога `vocal first voiced f0=`) |

`SOURCE_PRESENT` ≠ runtime proof. `RUNTIME_WIRING_CONFIRMED` ≠ активное использование.

## Runtime-свидетельства (консоль `diagnostics/E1E2-runtime-console.log`)

```text
[TRACE] ✅ play() success {offset: 0, rate: 1, state: playing} @ TransportV3.ts:130
[ERROR] [s702:v2] initFromMic failed: MicAcquireError: [MicSourceV3] acquire failed: permission-denied
        at async PitchEngineV2Adapter.initFromMic (PitchEngineV2Adapter.ts:457:24)
        at async PitchVizBridge.tsx:376:9 @ PitchEngineV2Adapter.ts:510
```

- Транспорт V3 активен (play успешен).
- Mic-производитель адаптера был активен как попытка, но кадров не произвёл.
- Логи `[PitchEngine]` (старый движок) и `vocal first voiced` отсутствуют.

## Мутация и штампы

| Событие | Место |
|---|---|
| мутация принятого сообщения `msg.tAudible = …` | `pitch-engine.ts:347` |
| появление `tAudible` в типе | `types.ts:14-17` |
| timestamp источника (worklet) | `yin-processor.js:170` (`currentTime`) |
| timestamp адаптера (замена на tContent) | `PitchEngineV2Adapter.ts:299,485` |

## Reset/restart

- yin: сообщение `{type:'reset'}` (`pitch-engine.ts:257`), внутренний сброс (`yin-processor.js:64-71`), наружу ничего.
- adapter: `pause()/resume()` (`:615-628`), `destroy()` → `_core.reset()` (`:658`).
- transport: `generation` в `LiveClockMap` (`pitchviz.ts:88-100`).
