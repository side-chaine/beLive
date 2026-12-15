# E3 · CLOCK ANCHOR MEASUREMENT

```text
Вывод: D5↔D1 смещение измерено, но НЕ стабильно в пределах researchTolerance 5 ms
       (p2p ≈ 21 ms при игре; net drift ≈ 3.3 ms за 10 s). На паузе и после seek
       смещение меняется на секунды → ClockMap без validity interval не доказан.
       SUFFICIENCY: INSUFFICIENT_EVIDENCE.
Проверено: in-page 100 Гц сэмплирование в одном тике (D1 AudioContext, D5 transport),
           3 окна (playing 10 s, paused 3 s, afterSeek 5 s) + ранее round-trip выборка.
Риск: main-thread granularity currentTime (~2.9 ms квант) и планировщик входят в разброс;
      точная доля каждого компонента не разделена.
Следующий шаг: loopback-калибровка и/или rAF-сэмплирование без таймера — отдельный GO.
```

## Метод

- D1 = `window.audioEngine.audioContext.currentTime` (AudioContext time).
- D5 = `window.__belive.transport.currentTime` (Transport/HybridClock, performance.now-anchored).
- Чтение обоих значений **в одном JS-тике**, 100 Гц, внутри страницы (без round-trip задержки).
- `offset = D5 − D1`; origin'ы разные, поэтому измеряется **стабильность** смещения, не его абсолютная величина.
- Сырые выборки: `diagnostics/E3-samples-playing-10s.json`, `E3-samples-paused-3s.json`, `E3-samples-after-seek-5s.json`.

## Результаты

| Окно | n | offset first | offset last | net drift | p2p разброс | state |
|---|---:|---|---|---:|---:|---|
| playing 10 s | 100 | −102.5727 s | −102.5694 s | **+3.3 ms** | **21.0 ms** | playing |
| paused 3 s | 30 | −104.2693 s | −107.1718 s | −2902.5 ms | 2902.5 ms | paused |
| after seek 5 s | 50 | −168.8999 s | −168.8991 s | +0.8 ms | 20.5 ms | playing |
| playing 15 s (round-trip, ранее) | 6 | −120.6427 s | −120.6437 s | −1.0 ms | 13.2 ms | playing |

## Интерпретация

1. **Offset не константа:** после seek он сместился с ≈ −102.57 s к ≈ −168.90 s (−66.3 s) — значит якорь обязан пересоздаваться (generation), как и заложено в `LiveClockMap` (`pitchviz.ts:88-100`).
2. **На паузе offset недействителен:** D1 идёт, D5 стоит → смещение уходит на −2.9 s за 3 s. ClockMap валиден только при `playing` и rate=1.
3. **Дрейф/джиттер:** p2p ≈ 20–21 ms во всех игровых окнах; net drift мал (+0.8…+3.3 ms). Это согласуется с шумом чтения/планировщика, а не с доказанным монотонным дрейфом.
4. **5 ms допуск не подтверждён** ни по p2p, ни по uncertainty. Формулировка «якорь точен до 5 ms» была бы ложной.
5. **playbackRate:** изменить темп в текущем UI нельзя (`#bpm-*` 0×0, Phase 0D), поэтому поведение при смене rate = NOT-VERIFIED.
6. **resume после паузы:** чистого окна нет → NOT-VERIFIED.

## Validity interval (вывод)

В коде validity interval не определён. Из измерений минимально необходимый: «действует, пока transport.state=playing и rate не менялся и не было seek; при seek/rate/pause аннулируется». Это **предложение**, не реализованное поле.
