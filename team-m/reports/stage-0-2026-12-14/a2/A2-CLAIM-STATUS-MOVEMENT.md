# A2 · CLAIM STATUS MOVEMENT · 2026-12-14

**Проход:** 001, новая сессия `ses_d8c388ea3ffetd10diVZ3dy74w` (`opencode-go/qwen4-max`).
**Вход:** whitelist U1–U6 из A2-диспатча. A1-карта не передавалась. 002 не запускался.

## 1. Движение статусов (из ответа 001)

| ID | СТАТУС ДО | СТАТУС ПОСЛЕ | Что изменило статус |
|---|---|---|---|
| U1 | PARTIAL | **CONFIRMED** | Полная формула fallback + принудительность analyser-пути для vocal (`PitchEngineV2Adapter.ts:247-279,502-518`) |
| U2 | FACT | **CONFIRMED** (формула NOT-DETERMINABLE) | Приоритет `timestamp ?? tAudible ?? ac.currentTime`, различия DEV/PROD доказаны; тело маппинга вне whitelist |
| U3 | NOT-AUDITED | **CONFIRMED** (сторона процессора NOT-DETERMINABLE) | Обе init-цепочки прослежены до границы адаптера |
| U4 | FACT | **CONFIRMED** (PROD-mic поле NOT-DETERMINABLE) | DEV-гейт фабрики + затенение `tAudible` приоритетом `timestamp` |
| U5 | FACT | **CONFIRMED** | Оба пути обоих движков → один глобальный аксессор `window.audioEngine.audioContext`; `crossContextOffset=0` — тождество по построению, не измерение |
| U6 | INFERENCE | **CONFIRMED** (точка применения NOT-DETERMINABLE) | Источник `latencySec`, ролевая симметрия, `measured`/fallback доказаны кодом |

**Сдвиг:** 6 из 6 (U3 NOT-AUDITED → CONFIRMED; U6 INFERENCE → CONFIRMED; U1 PARTIAL → CONFIRMED; U2/U4/U5 FACT → CONFIRMED с оговорками). Ноль оставшихся NOT-DETERMINABLE у самих ID: оговорки вынесены в подпункты.

## 2. Оставшиеся NOT-DETERMINABLE подпункты (4)

1. **U2:** точная формула `ctxTimeToTransportSec`/`buildLiveClockMap` (входит ли `latencySec`, знак, арифметика якорей).
2. **U3:** подтверждение по коду, что `blockStartFrame = currentFrame` первого кванта (`pcm-capture.processor.js`).
3. **U4:** несёт ли worklet-сообщение PROD-mic поле `timestamp` и в каком домене (`yin-processor.js`), плюс вызывающий `setOutputLatency`.
4. **U6:** точка применения latency (та же `pitchviz.ts`), численная сверка `149.333 мс` с fallback-членом (`config.ts`, lag/F).

## 3. Решение 007 о точечном 002

**002 НЕ запускался.** Причина: все четыре NOT-DETERMINABLE упираются не в adversarial reasoning, а в отсутствующие файлы вне whitelist. 002 с тем же whitelist не смог бы их разрешить и лишь повторил бы проход, потратив общую недельную квоту Qwen4 Max.

Если CEO/OWNER расширит область (REQUEST'ы ниже), точечный 002 имеет смысл запускать только по этим четырём пунктам.

## 4. REQUESTED SCOPE EXPANSIONS (от 001, не удовлетворены)

```text
REQUEST: src/sandbox702/pitch/pitchviz.ts        · U2/U6/MAIN
REQUEST: src/sandbox702/pitch/pcm-capture.processor.js · U3/MAIN(DEV-голос)
REQUEST: src/audio/pitch/yin-processor.js         · U4/MAIN(PROD-голос)
REQUEST: src/sandbox702/pitch/config.ts           · U1×U6
```

Ни один файл вне whitelist не открывался: это проверено и по ответу 001 («вне whitelist не открыто ничего»), и по составу наших чтений 007.

## 5. Главный системный вердикт (без изменений)

```text
DEV:  DIFFERENT EPOCH
PROD: NOT-DETERMINABLE
VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN
```

Статически доказано несовпадение эпох в DEV (perf-fallback эталона против ctx-домена голоса). Причинная связь с визуальными скачками не доказана: рендерер и runtime не проверялись.
