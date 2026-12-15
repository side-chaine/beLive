# T2 · CLOCKMAP

```text
Вывод: DISPROVEN как «usable anchor with uncertainty and validity». Смещение D5−D1
       кусочно-постоянно при игре, но меняется на паузе (≈ −1 s за каждую секунду паузы)
       и скачком на seek; validity interval в коде отсутствует. 5 ms как критерий НЕ использовался.
Проверено: сырые пер-сэмпловые пары 100 Гц в одном JS-тике; 4 окна; линейная регрессия.
Риск: джиттер main thread и квант AudioContext.currentTime не разделены.
Следующий шаг: если нужен доказанный якорь — определить и реализовать validity interval (GO).
```

## Сырые данные (RAW-EVIDENCE/)

```text
T2-playing-10s.json    n=100   T2-paused-3s.json   n=30
T2-resumed-5s.json     n=50    T2-after-seek-5s.json n=50
```

Каждая запись: `{perfMs, ctxSec (D1), transportSec (D5), state, rate}`.

## Оценка (D5 − D1)

| Окно | n | offset first → last | p2p | slope (регрессия) | residual SD | state |
|---|---:|---|---:|---:|---:|---|
| playing 10 s | 100 | −4.6948 → −4.7041 s | 21.1 ms | **−0.279 ms/s** | 5.70 ms | playing (rate 1) |
| paused 3 s | 30 | −6.8887 → −9.7912 s | 2902 ms | — | — | paused |
| resumed 5 s | 50 | −10.9147 → −10.9171 s | 20.4 ms | **−0.447 ms/s** | 6.22 ms | playing (rate 1) |
| after seek 5 s | 50 | +38.3719 → +38.3707 s | 20.6 ms | **+0.020 ms/s** | 6.27 ms | playing (rate 1) |

Метод: линейная регрессия `offset(perfMs)`; uncertainty = σ остатков; drift = slope.

## Event-state mapping

| Событие | Наблюдение |
|---|---|
| play | offset ≈ const, slope ≈ −0.3…−0.4 ms/s |
| pause | offset убывает ≈ на 1000 ms за 1000 ms (D1 идёт, D5 стоит) → **недействителен** |
| resume | offset сохраняет накопленный сдвиг (~ −6 s после паузы) |
| seek (Verse 2) | offset скачком +49 s |
| rate change | **NOT-VERIFIABLE**: доступного UI-контрола нет (`#bpm-*` 0×0) |

## Uncertainty / validity

- Per-sample uncertainty (1σ): 5.7–6.3 ms; p2p ≈ 20–21 ms.
- Дрейф: −0.28 … +0.02 ms/s — знак непостоянен, поэтому «константный дрейф» не доказан.
- Validity interval: в коде **не определён**; из данных необходим как минимум «пока playing, rate не менялся, без seek/pause». Это предложение, не реализованное поле.

## Limitation

Разделение вкладов (квант `currentTime` 2.9 ms, планировщик main thread, разные origin'ы D1/D5) этим методом не выполнено. Поэтому нельзя заявить ни точный якорь, ни точную причину разброса.
