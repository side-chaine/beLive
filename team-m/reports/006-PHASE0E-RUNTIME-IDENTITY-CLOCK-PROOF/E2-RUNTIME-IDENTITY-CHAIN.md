# E2 · RUNTIME IDENTITY CHAIN

```text
Вывод: на runtime уровне проследить конкретный кадр НЕВОЗМОЖНО без инструментации:
       ни один кадр не был отдан наблюдаемым producer'ом в этой сессии (mic упал),
       а объект кадра пересоздаётся адаптером. Цепочка ниже — из исходников (Phase 0D),
       runtime-часть помечена NOT-VERIFIABLE.
Проверено: probe существующих глобалов и консоли; исходники 0D.
Риск: adapter-derived индекс можно спутать с source identity.
Следующий шаг: если нужен runtime trace, он требует отдельного GO на инструментацию.
```

## Трасса одного кадра (по коду)

| Шаг | Объект | Поля | Мутации | Sequence / generation | Timestamp и смысл |
|---|---|---|---|---|---|
| producer (yin) | `YinProcessor` | freq, conf, rms, midi | — | нет | `timestamp = currentTime` (worklet, сек AudioContext) |
| worklet message | новый объект | `{type:'pitch',…}` | — | нет | `yin-processor.js:164-171` |
| main-thread handler | тот же клон | + `tAudible` | **ДА**: `msg.tAudible = _audibleNow()` | нет | `pitch-engine.ts:347`; `tAudible` = audible time |
| ring | `PitchSample` | freq, midi, conf, timestamp | lossy: теряет rms/флаги | нет счётчика | `pitch-engine.ts:349-354` |
| adapter | **новый** `WorkletMessage` / `PitchFrameV3` | + `tContentMs`, source, unconfirmed, refState… | timestamp заменён | `contentIndex = blockIndex − lag` (derived) | `PitchEngineV2Adapter.ts:299,430,485` |
| diagnostic snapshot | `Frame` контракта | tContent, f0Cents, source, conf, depth… | — | `generation?` (transport) | `pitchviz.ts:38-52` |

## Правила

```text
absence of measurement ≠ zero
absence of sequence ≠ sequence 0
absence of generation ≠ generation 1
```

- `sourceSequence` у yin отсутствует, и 0 подставлять нельзя.
- `sourceGeneration` отсутствует у обоих путей.
- `collectorGeneration` отсутствует.
- `transportGeneration` существует (`pitchviz.ts:88-100`), но относится к транспорту, не к производителю.

## Runtime-часть

- Кадр от P2 не появился (mic permission-denied).
- Лог `[s702:v2]` JSON-кадра (5 Гц) не появился → runtime trace кадра NOT-VERIFIABLE.
- Что можно утверждать на runtime: транспорт играет (TransportV3 play success), адаптер пытался стартовать mic и упал.
