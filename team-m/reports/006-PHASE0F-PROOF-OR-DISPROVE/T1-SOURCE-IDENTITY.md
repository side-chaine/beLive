# T1 · SOURCE IDENTITY

```text
Вывод: DISPROVEN. На активном пути получить source identity кадра нельзя:
       sourceGeneration отсутствует у всех производителей, sourceSequence есть только
       у pcm-capture (blockIndex) и не переносится в диагностический снапшот,
       а main-thread мутирует сообщение и адаптер пересоздаёт кадр.
Проверено: runtime-консоль, глобалы, исходники (file:line), повторная попытка входа в трек.
Риск: adapter-derived contentIndex можно ошибочно принять за source identity.
Следующий шаг: если нужен конкретный frame trace — отдельный GO на инструментацию producer'а.
```

## Runtime evidence

```text
[TRACE] ✅ play() success {offset: 0, rate: 1, state: playing} @ TransportV3.ts:130
[ERROR] [s702:v2] initFromMic failed: MicAcquireError: [MicSourceV3] acquire failed: permission-denied
        at PitchEngineV2Adapter.initFromMic (PitchEngineV2Adapter.ts:457:24)
        at PitchVizBridge.tsx:376:9 @ PitchEngineV2Adapter.ts:510
```

- Единственный pitch-производитель, активность которого видна на runtime, — mic-путь адаптера; он **упал**, кадров не произвёл.
- `[PitchEngine]`-логи и `vocal first voiced f0=` отсутствуют → P1/P3/P4 не подтверждены активными.
- Транспорт V3 активен.

## Producer / fields

| Producer | sourceSequence | sourceGeneration | timestamp |
|---|---|---|---|
| P1 yin-processor | **нет** (`yin-processor.js:164-171`) | **нет** | `currentTime` (worklet) |
| P2 pcm-capture | **есть**: `blockIndex` (`pcm-capture.processor.js:37`) | **нет** | `blockStartFrame`, `currentFrameAtPost` (`:29,36`) |
| P3 analyser | нет | нет | `ctx.currentTime` (`pitch-engine.ts:235`) |
| P4 adapter | нет (derived `contentIndex = blockIndex − lag`, `PitchEngineV2Adapter.ts:269-274`) | нет | `tContentSec` (`:299,485`) |

## Mutation points

| # | Где | Что |
|---|---|---|
| 1 | `pitch-engine.ts:347` | `msg.tAudible = this._audibleNow()` — мутация принятого сообщения после доставки |
| 2 | `pitch-engine.ts:349-354` | ring-копия теряет `rms`, source-поля |
| 3 | `PitchEngineV2Adapter.ts:293-300,479-486` | новый объект кадра; исходный `timestamp` заменён на `tContentSec` |

## Concrete frame trace

Невозможен: ни один кадр не был произведён наблюдаемым producer'ом, а после адаптера исходная идентичность уже не сохраняется. Отсутствие поля не равно нулю: `sourceSequence` у yin — отсутствует, не 0; `sourceGeneration` — отсутствует, не 1.

## Limitation

Активный producer не идентифицирован до конца (микрофон недоступен в headless). DISPROVEN относится к доказуемости source identity на инспектированных путях, а не к утверждению, что других путей нет.
