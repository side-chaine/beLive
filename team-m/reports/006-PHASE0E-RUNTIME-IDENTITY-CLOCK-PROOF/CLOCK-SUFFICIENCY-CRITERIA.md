# CLOCK-SUFFICIENCY-CRITERIA

```text
researchTolerance: 5 ms
rationale: PitchLine показывает миллисекунды (startDeltaMs/endDeltaMs). Один Viterbi-кадр =
           2048/44100 ≈ 46.4 ms; inputLatency-неопределённость = 20 ms; квант рендера =
           2.90 ms @44.1k. 5 ms ≈ 10 % кадра, меньше 20 ms input-неопределённости и
           ~1.7 кванта. Дрейф > 5 ms делает ms-показ фиктивным.
method: пары D5/D1 читаются в одном JS-тике; in-page сэмплирование 100 Гц; оценка
        смещения (transport − AudioContext), p2p-разброс, net drift first→last.
notAProductionThreshold: true
ownerApprovalStatus: NOT GRANTED
```

## Обоснование отдельно от production-порогов

Этот допуск **не** является порогом продукта, R2-константой или гейтом приёмки. Он нужен только чтобы сказать, достаточно ли точно измерение для будущих диагностических приборов. OWNER его не утверждал.

## Что считается достаточным

| Критерий | Требование |
|---|---|
| offset определён | есть пары D5/D1 в одном тике |
| uncertainty | p2p разброс заявлен явно |
| drift | net first→last за окно ≥10 s |
| validity | состояние (play/pause/seek) записано для каждого окна |
| несколько интервалов | ≥3 окон: игра, пауза, после seek |

## Фактический итог

```text
INSUFFICIENT_EVIDENCE
```

Причина: p2p разброс при игре ≈ 21 ms > 5 ms; net drift ≈ 3.3 ms/10 s. Пауза и seek показывают, что смещение не является константой (см. E3). Утверждение «якорь точен до 5 ms» не поддержано.

## Что могло бы изменить вывод

- Измерение с более высокой частотой и без 100 ms-таймера (rAF-цикл в самой странице).
- Разделение джиттера планировщика main thread и гранулярности `AudioContext.currentTime`.
- Учёт measured output/input latency (требует loopback-калибровки, отдельный GO).
