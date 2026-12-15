# CONFIG-CALCULATION · U1 × U6 arithmetic

**Назначение:** зафиксировать числа, источники и арифметику проверки `commit` vs `fallback`. Только арифметика; интерпретация эпох — в `ASTRA-DOSSIER.md §2`.

## 1. Исходные значения

| величина | значение | источник | provenance |
|---|---:|---|---|
| `frameSize` (F) | 2048 | `src/sandbox702/pitch/config.ts:21` | [STATIC-CODE-EVIDENCE] |
| `hop` (config) | 512 | `src/sandbox702/pitch/config.ts:22` | [STATIC-CODE-EVIDENCE] · в mic-пути не используется |
| `lag` | 3 | `src/sandbox702/pitch/config.ts:27` | [STATIC-CODE-EVIDENCE] |
| `tickMs` | 46 | `src/sandbox702/pitch/config.ts:26` | [STATIC-CODE-EVIDENCE] |
| `captureHopSamples` (H) | 2048 (измерен) | `src/sandbox702/pitch/clock-domain.ts:12` — «Измерен = 2048; config.hop 512 в mic-пути не используется» | [STATIC-CODE-EVIDENCE] |
| `sampleRate` (sr) | 48000 | `decodeVocals` → `OfflineAudioContext(…, opts.sampleRate ?? 48000)` (`src/sandbox702/upcoming-notes.ts:855`) · AudioContext устройства | [STATIC-CODE-EVIDENCE] · фактический rate устройства [RUNTIME-NOT-VERIFIED] |
| `hop` в fallback | `buf.length` = F = 2048 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts:261,266,279` | [STATIC-CODE-EVIDENCE] |

## 2. Формулы

```text
commit   = frameSamples / (2 · sr) + lag · captureHopSamples / sr      // src/sandbox702/pitch/clock-domain.ts:18-25
fallback = (lag + 0.5) · hop / sr                                       // src/sandbox702/pitch/PitchEngineV2Adapter.ts:279
```

Единицы: samples / (samples·s⁻¹) = секунды; результат переводится в мс умножением на 1000.

## 3. Расчёт при F=2048 · sr=48000 · lag=3 · H=2048

```text
commit   = 2048 / 96000 + 3 · 2048 / 48000
         = 0.0213333… + 0.128
         = 0.1493333… s
         = 149.333 ms

fallback = (3 + 0.5) · 2048 / 48000
         = 7168 / 48000
         = 0.1493333… s
         = 149.333 ms

commit == fallback
```

Тождество: при `captureHopSamples == hop == frameSize`
`F/(2sr) + lag·F/sr = (lag + 0.5)·F/sr`.

## 4. Альтернатива captureHop = 512 (config.hop)

```text
commit(H=512)   = 0.0213333… + 3 · 512 / 48000 = 0.0213333… + 0.032 = 0.0533333… s = 53.333 ms
fallback(hop=512) = 3.5 · 512 / 48000 = 0.0373333… s = 37.333 ms
commit != fallback
```

Эта ветка не соответствует проверенному mic-пути: `clock-domain.ts:12` фиксирует фактический cadence 2048, а `PitchEngineV2Adapter.ts:261,266` задаёт `hop = buf.length` (F). Вариант 512 оставлен как историческая возможность.

## 5. Значения из комментария-дампа

`src/sandbox702/pitch/clock-domain.ts:18`: «Подтверждено дампом: 149.333 / 162.540 / 53.333 мс».

| значение дампа | воспроизводится? | комментарий |
|---|---|---|
| 149.333 ms | ДА — `commit(2048, 48000, 3, 2048)` | совпадает с fallback |
| 53.333 ms | ДА — `commit(2048, 48000, 3, 512)` | исторический путь с H=512; текущий mic-путь H=2048 |
| 162.540 ms | НЕТ из этих параметров | **NOT-DETERMINABLE**: в доступном коде нет набора (F, sr, lag, H), дающего ровно 162.540 ms; не додумывать |

## 6. Границы

- Числа взяты из кода; фактический `sampleRate` устройства и фактический `buf.length` в рантайме не измерялись → [RUNTIME-NOT-VERIFIED].
- Равенство поправок не означает равенства начал отсчёта: `performance.now()` и часы AudioContext имеют разные нули. Арифметика этого не решает; см. `ASTRA-DOSSIER.md §2`.
