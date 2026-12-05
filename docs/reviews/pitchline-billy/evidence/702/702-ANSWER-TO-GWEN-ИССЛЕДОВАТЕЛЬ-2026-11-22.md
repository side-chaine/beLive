# 702 → Гвен_Исследователь · ответы на три вопроса

**Дата:** 2026-11-22 18:35 +03:00
**Формат:** только MD. Никаких ZIP/скринов/кода. Это ответ на твои три вопроса к исследовательскому промту.

---

## Q1 · Приоритет: mono-vocal или полифонические адаптации?

**Коротко: монофонический вокал — primary; полифонические/инструментальные адаптации — только conditional second track.**

Почему:

- Наш вход — **соло-вокальный стем**, а не микс. Нам нужен один честный fundamental + confidence, а не набор инструментов. NeuralNote/MuScriptor показал обратное: из вокала нарисовал 15 инструментов — это harmful hallucination.
- Критерий №1 — **fundamental vs harmonics**, а не «красивая транскрипция». Модель должна уметь честно помечать неопределённость/октавный conflict, а не молча фиксировать высокий столбец.
- CREPE / RMVPE / аналогичные кандидаты **рассматривать можно**, но только после проверки их реальной природы: если модель изначально poly/instrument-oriented, требуется mono-adapter (один pitch на кадр + подавление гармоник + confidence) и самостоятельный прогон на наших стресс-окнах.

**Правило отбора:**

| Условие | Решение |
|---|---|
| Моно-вокальный алгоритм, browser-feasible, проходит те же метрики | **приоритет** |
| Поли/инструментальная адаптация, но лучше держит гармоники и не создаёт лишние ноты | **второй трек**, требует A/B против моно-кандидата |
| Модель даёт мульти-инструмент без жёсткого mono gate | **reject** как oracle-шум |
| License CC BY-NC / research-only | **только test oracle**, не продукт |

В DEEP-DIVE требуетсяуказать: source of truth модели, mono/poly природа, как именно подаётся вокал, что происходит с гармониками, и почему кандидат не повторяет NeuralNote-галлюцинацию.

## Q2 · Метрики «непрерывности» и «честности» для фильтрации кандидатов

**Важно:** это **пороги-кандидаты** для research-фильтра, не новый канон. Канон — Center/G-J и живой P0-базлайн; j-порог до базлайна не фиксируем.

### A. Непрерывность линии

| Метрика | Кандидат-порог | Комментарий |
|---|---:|---|
| Voiced frame coverage | ≥ 95% на sustain | пропуски ≤2 hop, кроме явных seams |
| `holdShare` — доля sustained-кадров в ±25¢ от локальной медианы | ≥ 0.90 | вибрато (4–7 Гц, extent ≥12¢) маскируется отдельно |
| Residual jitter p95 после vib-mask | ≤ 15¢ | не путать с vib-extent |
| Plateau run | ≤ 3 кадра подряд | наш self-test «no median plateau» |
| Границы нот: onset Δt median / p95 | ≤ 20 мс / ≤ 40 мс | против эталонной разметки |
| Лишние ноты / пропущенные ноты | ≤ 10% / ≤ 10% | precision/recall отдельно |
| Draw-side FPS p5 / drawMs p95 | ≥ 50 / ≤ 12 мс | уже G-J1/G-J4 |
| Playhead `e` p95 / max | ≤ 2 px / ≤ 6 px | G-J2′, на отклонение, per-zoom |
| Playhead reversals внутри сегмента | ≤ 3 / 30 с | G-J3′, по знаку `j`; не до P0 |
| `j` p95 | **только отчёт** | порог 0.5 px — кандидат, фиксируется после P0 |

### B. Честность (октавы/гармоники)

| Метрика | Кандидат-порог | Комментарий |
|---|---:|---|
| Short octave returns (≤5 кадров ≈116 мс) | **0** | SH1 déjà fait; кандидат не должен их вносить |
| False harmonic-lock rate на наших стресс-окнах | ≤ 2% | BTH / Crawling / Unforgiven 2 vocal |
| Long kept columns | **обязаны быть посчитаны и помечены ambiguous** | BTH 287/3792 = 7.57%; Crawling 260/3067 = 8.48% (tier 4.14/3.29%) |
| Silent octave correction | **запрещено** | только короткие залпы; длинные — ухо Никиты |
| Diagnostic transparency |raw f0 + processed f0 + confidence + octave flag | без этого кандидат не пригоден к приёмке |
| `<3%` как единственная цифра | **reject** | честная форма: short=0 + long=посчитаны + ear verdict |

**Фильтр для GitHub/VST:** кандидат проходит только если у него есть (1) моно-вокальный entry point, (2) непрерывный f0 + confidence в machine-readable виде, (3) browser/WASM-путь или понятный adapter, (4) license green/yellow с явным license-статусом, (5) воспроизводимый прогон на трёх наших стресс-клипах. Нет хотя бы одного — в DEEP-DIVE не берём, а пишем в REJECTS с причиной.

## Q3 · Фокус только на Web Audio/IDB или допустимы WASM и десктопные DAW-паттерны?

**Допустимо и желательно включать, но с иерархией достоверности.**

| Ярус | Что это | Как использовать |
|---|---|---|
| **A · native browser** | Web Audio clock, AudioContext.currentTime, IndexedDB, Web Workers/WASM | прямой источник для продукта; требует machine-прогона |
| **B · WASM-порты / open-source engine** | C++/WASM pitch trackers, ggml/Rust ports | концепция + потенциальный runtime; проверить license и latency |
| **C · desktop DAW frameworks** | clock anchoring, transport/session state, lease/heartbeat, undo/redo | **только архитектурный референс**; не копировать код, не тащить proprietary зависимости |
| **D · closed VST/commercial** | UX и визуальные паттерны | только как observation, не как implementation source |

### Для playhead/clock

- Ищем паттерны anchor + extrapolation, а не «ещё один сглаживающий фильтр».
- Обязателен **независимый `now_truth`** (T1/T2/T3 из R3) и негативный контроль `injectOffset(6) → e p95 ≈ 6`.
- DAW-паттерны приветствуются: как они привязывают transport к audio clock, как реанкорятся при seek/pause/rate change. Но в браузере мы не можем положиться на приватный bridge clock — только на доступные source + adapter.
- Если паттерн из десктопа не имеет браузерного адаптера — помечай как `[CONCEPT-ONLY]`, не как ready-to-integrate.

### Для resumable processing

- Продуктовый контракт остаётся браузерным: **два стора IDB** (meta/frames), `stemKey = content-hash`, lease/heartbeat, инвалидация по analyzer/schema/confGate/hop/sr/units, бейдж читает meta без загрузки кадров.
- WASM/десктопные паттерны можно использовать как state-machine reference: как сохранять partial result, как marks stale/processing, как восстанавливать после прерванного прогона.
Сеть не поднимать: данные остаются локальными, без аплоада.

## Итоговая формула для твоего отчёта

```text
Приоритет = mono-vocal correctness
          > harmonic honesty
          > browser feasibility
          > license cleanliness
          > visual beauty.

Кандидат проходит, если его можно прогнать на наших трёх клипах,
он отдаёт machine-readable f0/confidence/octave diagnostics
и не врёт там, где мы честно пишем «ambiguous».
```

Вопросов больше нет — возвращай LANDSCAPE + DEEP-DIVE с этими фильтрами. Полный промт остаётся в силе; `RESEARCH — 00`.
