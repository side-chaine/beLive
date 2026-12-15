# NOT-VERIFIABLE-REGISTER

| # | Пункт | Почему NOT-VERIFIABLE | Что докажет | Владелец решения |
|---:|---|---|---|---|
| NV-1 | `ACTIVE_RUNTIME_CONFIRMED` для P1 (yin) | browser automation запрещена GO; mic в headless недоступен | runtime-инструментация producer'а или разрешённый браузерный прогон с микрофоном | OWNER |
| NV-2 | `ACTIVE_RUNTIME_CONFIRMED` для P3 (analyser) | нет runtime-свидетельства, какой источник активен | логи инструментации источника | OWNER |
| NV-3 | `ACTIVE_RUNTIME_CONFIRMED` для P4 (adapter) | mic-путь упал; analyser-путь не наблюдался | runtime-лог подписки | OWNER |
| NV-4 | `sourceSequence` у yin | поле отсутствует в сообщении | правка production (требует GO) или внешний harness | OWNER |
| NV-5 | `sourceGeneration` у yin и pcm | поля нет нигде | правка production (требует GO) | OWNER |
| NV-6 | `collectorGeneration` | поколения у коллектора нет | правка production (требует GO) | OWNER |
| NV-7 | Validity interval для каждого клока | нигде не определён и не записывается | измерение дрейфа D5↔D1 + поле в схеме | OWNER |
| NV-8 | Доказательство ClockMap | `latencySec=0`, `measured=false`; `offsetSec` конфигурационный | измеренный якорь транспорт↔AudioContext | OWNER |
| NV-9 | inputLatency | loopback-калибровка не запускалась | loopback-calibration.ts в разрешённом режиме | OWNER |
| NV-10 | Счётчики потерь source/delivery/collector/display | счётчиков не существует | добавить counters (production change, GO) | OWNER |
| NV-11 | Владение `TruthAccumulator.summary()` | агрегатор не найден в инспектированных файлах | инспекция модуля-владельца | 006 (read-only) |
| NV-12 | Совпадение `worklet currentTime` и `AudioContext currentTime` бит-в-бит | вывод same-context структурный; прямого замера нет | runtime-замер | OWNER |
| NV-13 | Поведение `currentFrame`/`outputLatency` в других браузерах | проверялся только текущий браузер | браузерная матрица | OWNER |
| NV-14 | Точность моста content↔transport | нет измеренного якоря | тот же NV-8 | OWNER |
| NV-15 | Непрерывность `blockIndex` через pause/reset | reset-обработки нет, но и сценарий не наблюдался | runtime-проверка | OWNER |

Все пункты означают «нет доказательств в разрешённом режиме», а не «доказано отсутствие».
