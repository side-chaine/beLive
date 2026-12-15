# SEQUENCE-GENERATION-PROOF

Шесть полей не смешиваются. Для каждого: владелец, где живёт, доказательство.

| Поле | Определение | Владелец / где | Доказательство | Статус |
|---|---|---|---|---|
| `observedSequence` | порядок, в котором наблюдатель видит кадры | listener-порядок `Set` в `PitchEngine` | `pitch-engine.ts:338-341,356`; счётчика нет | NOT-VERIFIABLE (нет счётчика) |
| `collectorSequence` | порядок, принятый коллектором | `PitchRingBuffer.push` | `ring-buffer.ts:18-23`; счётчика нет | NOT-VERIFIABLE |
| `sourceSequence` | исходный порядок производителя | yin: нет · pcm: `blockIndex` | `yin-processor.js:164-171`; `pcm-capture.processor.js:37` | yin NOT-VERIFIABLE · pcm CONFIRMED |
| `collectorGeneration` | жизненный цикл коллектора | нет поля; `destroy()` очищает ring | `pitch-engine.ts:255-298` | NOT-VERIFIABLE (нет generation) |
| `sourceGeneration` | эпоха измерения производителя | нет ни у yin, ни у pcm | нет поля | NOT-VERIFIABLE |
| `transportGeneration` | эпоха seek/play/rate | `LiveClockMap.generation` | `pitchviz.ts:88-100,125-128`; растёт на play/seek/load (комментарий `:84-86`) | CONFIRMED (поле есть) |

## Правила (из роадмапа §2) и их проверка

1. **never collapse these fields** — в коде нет ни одного общего поля, которое их смешивало бы: `blockIndex` (source) и `generation` (transport) живут в разных модулях. CONFIRMED.
2. **adapter cannot recover sourceSequence or sourceGeneration** — адаптер вычисляет `contentIndex = blockIndex − lag` и не восстанавливает исходный порядок после Viterbi; generation не переносит. CONFIRMED (`PitchEngineV2Adapter.ts:269-274`).
3. **freezing copied mutated data does not create source integrity** — сообщение мутируется в `_onMsg` после доставки. CONFIRMED (`pitch-engine.ts:347`).
4. **four loss sources stay separate** — source / delivery / collector / display-ring разведены в `LOSS-BOUNDARIES.md`. CONFIRMED.
5. **TruthPipeline.push is mutation** — публикация кадров пишет в общий буфер (`frames.push`). CONFIRMED (`metrics.ts:31`).
6. **TruthAccumulator.summary() not runtime-safe until ownership proven** — владение агрегатора не установлено в инспектированных файлах. NOT-VERIFIED.
7. **ClockMap NOT-VERIFIABLE until bridge and anchors proven** — см. `CLOCK-BRIDGE-PROOF.md`. CONFIRMED.
8. **absence of evidence is not evidence of absence** — все `NOT-VERIFIABLE` означают только «в разрешённом режиме доказательств нет».

## Итог

- Единственное существующее source-поле порядка: `blockIndex` у pcm-capture.
- Единственное существующее generation-поле: `transportGeneration` (pitchviz LiveClockMap).
- Source generation и collector generation отсутствуют полностью.
