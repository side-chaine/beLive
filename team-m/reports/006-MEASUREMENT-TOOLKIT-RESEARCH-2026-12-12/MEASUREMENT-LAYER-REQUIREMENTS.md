# MEASUREMENT-LAYER-REQUIREMENTS

**По архитектурной директиве CEO:** не строить `YIN + RMVPE + SwiftF0 → voting → correct note`. Строить **Diagnostic Measurement Layer**: текущий pitch pipeline beLive — объект исследования, а не компонент для замены.

## 1. Архитектурная схема (требуемая)

```text
Current beLive pitch pipeline        объект под наблюдением, НЕ меняется
  ↓
YIN evidence                         текущие оценки, dip'ы, кандидаты, пороги
  ↓
Independent trackers                 SwiftF0 / RMVPE / FCPE / CREPE / PESTO (offline)
  ↓
Signal analysis                      гармоники, периодичность, voiced/unvoiced
  ↓
Temporal evidence                    выравнивание, стабильность, провенанс
  ↓
Evidence comparison                  согласие, расхождение, октавные кандидаты, confidence, неизвестное
```

## 2. Что система ОБЯЗАНА уметь отвечать (R1–R6)

| # | Вопрос | Источник данных | Критерий приёмки |
|---|---|---|---|
| R1 | Какие альтернативные pitch-кандидаты существовали? | beLive: top-k минимумов CMND (`selectDips`), depth полного/половинного лага; оракулы: 360-бинные активации | для кадра есть ≥1 кандидат + их относительные веса |
| R2 | Вероятна ли октавная ошибка? | `k = round((micMidi − refMidi)/12)`, residual cents; `octaveMismatch` из truth-frame; `raw_pitch − raw_chroma` | октава помечена `k`, residual, confidence, НЕ исправлена |
| R3 | Где по времени начинается расхождение? | `tContentSamples` + `generation`; первый кадр, где |Δ| > порога | есть метка времени начала расхождения ±1 кадр |
| R4 | Согласны ли независимые методы? | F0 оракулов на одной кадровой сетке | медиана + MAD в центах, число методов с confidence > порога |
| R5 | Что именно измерил каждый метод? | метрики каждого оракула с их собственными единицами и порогами | каждая цифра в отчёте имеет имя метода и источник |
| R6 | Где данных недостаточно для вывода? | покрытие кадра (gated/voiced/unconfirmed), refCoverage | явный `NOT-VERIFIED` вместо догадки |

## 3. Уровни доказательств

| Уровень | Что пишется | Нагрузка на audio thread | Плоскость |
|---|---|---|---|
| L0 | числовые счётчики (кадры, voiced/unvoiced, дропы, разрыв) | несколько чисел, без строк/аллокаций | A |
| L1 | кадры движка как есть + `tAudible` + source | 0 сверх существующего `postMessage` | A |
| L2 | сырой PCM: SAB ring, `blockStartFrame`, drop-count | фиксированная запись в предвыделенный буфер | B (только sandbox) |
| L3 | сессия `capture.wav + frames.jsonl + manifest.json` | вне audio thread | C |

## 4. Инварианты

1. **Read-only:** Toolkit читает публичные поверхности, не меняет `engine-v3`, `yin-processor.js`, `PitchEngineV2Adapter`, PitchLine-контракты, R2, FROZEN.
2. **Два времени всегда:** `tContentSamples` и `tAudibleSec`, плюс `generation`.
3. **Версионированные схемы:** `measurement.snapshot/v1`, `measurement.manifest/v1`; ломающее изменение → `/v2`.
4. **Провенанс:** SHA-256 входа, эталона (`{stemSha, analyzerSha, decoderId}`), конфига, выхода, схемы; канонический JSON перед хэшем.
5. **Детерминизм:** фикстуры-WAV коммитятся; 3 прогона → 3 одинаковых SHA.
6. **Лицензии:** AGPL/GPL инструменты только в офлайн-лаборатории, не в продукте.
7. **Диагностика не влияет на продакшн-вердикт** (CEO anti-pattern).

## 5. Anti-patterns (запрещено)

| Anti-pattern | Почему запрещено |
|---|---|
| model voting as truth | три модели могут согласованно ошибаться; консенсус ≠ истина |
| single tracker as ground truth | у всех трекеров есть октавные ошибки; ни один не эталон |
| F1@50c as octave metric | F1@50c штрафует октаву как промах, но не классифицирует её |
| confidence as correctness | confidence ≠ правильность; калибровка не доказана |
| visual screenshot as raw F0 | пиксель ≠ измерение; vision модели NOT-VERIFIED |
| MIDI as contour | MIDI не содержит визуальной коррекции, confidence, сырого F0 |
| diagnostic layer influencing production verdict | Toolkit наблюдает, но не решает |
| R2 / FROZEN / engine-v3 changes | граница задачи |
| octave silently corrected | доказательство должно сохраняться, не подменяться |

## 6. Non-goals

- Замена Pitch Engine.
- Выбор «лучшего» трекера.
- Новые production-пороги.
- Изменение R2/FROZEN/engine-v3.
