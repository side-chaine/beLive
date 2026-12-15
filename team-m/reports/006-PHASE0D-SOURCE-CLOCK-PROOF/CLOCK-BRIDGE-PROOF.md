# CLOCK-BRIDGE-PROOF

Правило: все величины «в секундах» ≠ один домен. Ниже каждый клок отдельно: семантика, код, якоря, точность, интервал действия.

## 1. Домены

| Домен | Семантика | Код | Якорь | Точность | Validity interval |
|---|---|---|---|---|---|
| D1 · AudioContext time | время контекста (секунды от открытия страницы) | `pitch-engine.ts:62-69`; `TransportV3.ts:116-119` | origin контекста | определяется планировщиком | не определён → NOT-VERIFIABLE |
| D2 · Worklet sample clock | `currentFrame` (сэмплы) / `currentTime` (сек) в audio thread | `yin-processor.js:170`; `pcm-capture.processor.js:29,36` | тот же AudioContext | 1 сэмпл | не определён → NOT-VERIFIABLE |
| D3 · Content sample position | центр закоммиченного кадра: `blockStartFrame + F/2 − lag·H` | `clock-domain.ts:48-57` | от D2 | ±F/(2·sr) по построению | не определён → NOT-VERIFIABLE |
| D4 · Audible time | `getOutputTimestamp().contextTime − outputLatency`, фолбэк `currentTime` | `pitch-engine.ts:62-69` | D1 минус задержка | outputLatency — оценка; при неизвестности 0 | не определён → NOT-VERIFIABLE |
| D5 · Transport / HybridClock time | позиция транспорта трека; **performance.now()-anchored** | `HybridClock.ts:13-15,65-77,106,111`; `TransportV3.ts:82-84` | `_startPerfTime` | main-thread clock | не определён → NOT-VERIFIABLE |

**Важно:** D5 и D1/D2/D4 имеют разные origin. Прямое сравнение запрещено; `pitchviz.ts:76-87` прямо описывает это: живой кадр в D1, транспорт в D5, нужен якорь.

## 2. Якоря

| Якорь | Код | Статус |
|---|---|---|
| Worklet ↔ main AudioContext | один и тот же `audioEngine.audioContext` создаёт и ворклет, и main-узлы (`pitch-engine.ts:77-83,128-148`; `PitchEngineV2Adapter.ts:526-530,588`) | CONFIRMED: same context ⇒ offset тождественно 0 |
| `anchorFromSamples` (NTP-подобный) | `clock-domain.ts:131-158` | функция есть; пол неопределённости `128/sr` (2.90 мс @44.1k, 2.67 мс @48k) |
| Adapter anchor call | `anchorFromSamples([], micCtx.sampleRate, true)` → `sameContext=true`, offset 0, uncertainty 0 | `PitchEngineV2Adapter.ts:565-569` — валидно только если контекст действительно один |
| Transport ↔ AudioContext | `LiveClockMap {ctxAnchor, transportAnchor, latencySec, measured, generation}` | `pitchviz.ts:88-100`; якорь публикуется при play/seek/load, но `measured` по умолчанию `false`, `latencySec` = 0 → **не измерен** |
| Content ↔ Transport | `ClockMap {tContent0, offsetSec, sr}` + `tContentToTransportSec` | `pitchviz.ts:131-164`; `offsetSec` конфигурационный, не измеренный якорь |

## 3. Точность

- `splitLatency.uncertaintySec = (inputKnown ? 0 : 0.020) + F/(2·sr)` → при `F=2048, sr=44100`: 20 мс + 23.22 мс = 43.22 мс при неизвестном input; 23.22 мс при известном (`clock-domain.ts:95-97`).
- `clockRank`: rank 2/3 не показывают миллисекунды; неизвестный input → rank 1; иначе rank 0 при якоре (`clock-domain.ts:187-201`; `live-clock.ts:125-147`).
- В текущем adapter при `sameContext=true`, пустых парах и неизвестном input ожидается **rank 1** (`input-latency-unknown`).

## 4. Validity interval

Не определён ни в одном из доменов: нет поля «до какого момента этот якорь/оценка валиден», нет учёта дрейфа между D5 (performance.now) и D1 (AudioContext). Пока этого нет, ClockMap **NOT-VERIFIABLE** по определению роадмапа.

## 5. Вывод

```text
D2↔D1: same-context, offset ≡ 0 (доказано структурой кода)
D3:    корректен при условии, что Viterbi lag и hop переданы верно
D4:    зависит от outputLatency; inputLatency не калиброван → 20 мс неопределённости
D5↔D1: мост НЕ измерен (latencySec=0, measured=false)
ClockMap: NOT-VERIFIABLE (нет измеренного якоря и validity interval)
```
