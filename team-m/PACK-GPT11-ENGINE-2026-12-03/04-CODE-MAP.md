# Карта кода: что где лежит и зачем

Пакет содержит **полный код движка высоты** и **Билли**, как он есть в репозитории на 03.12.2026.
Файлы не переименованы и не сжаты: пути соответствуют репозиторию (`src/...`), чтобы любую
цитату можно было сверить.

---

## 1. Слои данных: сверху вниз

```
PCM (Float32, 48 кГц)
  │
  ├─ detectFrameMidi(frame, sr, opts)          sandbox702/upcoming-notes.ts:200
  │    ├─ YIN по кадру 2048, хоп 1024          sandbox702/pitch/yin-core.ts, window-v2.ts
  │    ├─ октавные ветви (octMode)             upcoming-notes.ts:267-366
  │    └─ решение residue / root               pitch/decision-gate.ts
  │
  ├─ пост-слои (по флагу, в этом порядке)      upcoming-notes.ts:663-681
  │    ├─ applyOctaveEvidence                  pitch/octave-evidence.ts:171
  │    └─ applySubharmonicLift (θ = 0.02)      pitch/subharmonic-lift.ts:155
  │
  ├─ кадровый вердикт «в зоне / выше / ниже»   pitch/hit-signal.ts
  │    ├─ statAt (медиана-7, та же цель)        :118
  │    ├─ hitTrack (гистерезис 35.8 → 50)       :136
  │    ├─ lastReset / hitAt (поток ≡ кадр)      :246 / :275
  │    ├─ zoneShares (знаменатель reason=ok)    :300
  │    └─ denominators (три линейки)            :336
  │
  ├─ контракт отрисовки                        components/pitchviz/contract.ts
  │    Frame / Contour / NoteSpan / Units / Meta / ClockMap
  │
  ├─ линия, ноты, метрики                      components/pitchviz/*, sandbox702/pitchline/*
  │
  └─ визуал и карточки                          sandbox702/*.tsx, pitchviz/PitchCanvas.tsx
```

---

## 2. Каталоги пакета

| каталог | файлов | строк | роль |
|---|---:|---:|---|
| `code/sandbox702/pitch/` | 51 | 8 123 | **ядро анализа**: YIN, октавы, слои, `hit-signal`, метрики, тесты |
| `code/sandbox702/pitchline/` | 22 | 4 093 | **PitchLine**: контракт, контур, матчинг нот, метрики, спеки `*-v1.md` |
| `code/sandbox702-root/` | 14 | 3 965 | детектор (`upcoming-notes.ts`), мост `PitchVizBridge`, RollCanvas, PianoRoll, превью |
| `code/pitchviz/` | 29 | 6 300 | контракт отрисовки, `PitchCanvas`, сглаживание A8, эталонная линия, октавные события |
| `code/billy/` | 11 | 1 331 | Билли: runtime, контроллер, сервис, скиллы, сообщения |
| `code/billydock/` | 1 | 406 | `BillyDock.tsx` — SVG-персонаж и состояния |
| `code/hooks/` | 6 | 936 | `useBillyAudioReactive`, `useBillyState`, `useBillyControl`, `useBillyZoneCache`, `useBillyKeyboard` |
| `code/foundation/` | 2 | 370 | `audio-reactive.ts` (пишет CSS-переменные из FFT), `stem-reactive.ts` |
| `code/audio-pitch/` | 14 | 2 088 | V2-движок высоты: `pitch-engine.ts`, `yin-detect.ts`, `note-tracker.ts`, `truth-*` |
| `code/audio-engine-v3/` | 43 | 7 523 | V3: пайплайн, транспорт, монитор, стемы (без `vendor/` — сторонняя библиотека, 136 КБ) |
| `code/audio-core/` | 1 | 35 | `audioContext.ts` — единый AudioContext |

---

## 3. Файлы, с которых начинать чтение

Порядок выбран так, чтобы стало понятно, **что считается** прежде, чем **как рисуется**.

| # | файл | зачем |
|---|---|---|
| 1 | `code/sandbox702/pitch/hit-signal.ts` | канон R2: зона, гистерезис, знаменатели, три линейки. Читается за 10 минут, весь продукт держится на нём |
| 2 | `code/components/pitchviz/contract.ts` | контракт: `Frame`, `Contour`, `NoteSpan`, `Units`, `Meta`, `ClockMap`. Единицы в именах полей |
| 3 | `code/sandbox702/upcoming-notes.ts` | детектор и пост-слои: порядок, флаги, ветви октав |
| 4 | `code/sandbox702/pitch/octave-evidence.ts` | слой доказательства октавы (спектральный, окно ±8) |
| 5 | `code/sandbox702/pitch/subharmonic-lift.ts` | слой против призрака f/2 (rC по шести энергиям) |
| 6 | `code/sandbox702/pitchline/contract-v1.md` + `contract.ts` | контракт PitchLine глазами спеки, не кода |
| 7 | `code/sandbox702/pitchline/buildContour.ts` | точки → сегменты → ноты |
| 8 | `code/billy/billy-runtime.ts` + `billydock/BillyDock.tsx` | как Билли получает состояние и как рисуется |
| 9 | `code/hooks/useBillyAudioReactive.ts` | как Билли читает аудио (CSS-переменные, не прямой FFT) |
| 10 | `code/foundation/audio-reactive.ts` | кто пишет эти CSS-переменные и откуда берёт FFT |

---

## 4. Где искать конкретное

| вопрос | файл:строка |
|---|---|
| почему порог 35.8, а не 50 | `pitch/hit-signal.ts:64-70` + `docs/R2-VERDICT…` |
| почему знаменатель `reason === 'ok'` | `pitch/hit-signal.ts:300` (комментарий и код) |
| почему `hitAt` равен `hitTrack` только на последнем кадре | `pitch/hit-signal.ts:246-275` |
| как считается медиана окна (и почему октава не выбрасывается) | `pitch/hit-signal.ts:118-133` |
| где гейт `depth >= 0.5` | `pitch/hit-signal.ts:104`, а также `pitchviz/a8-smoothing.ts:184` |
| как устроен гистерезис зоны | `pitch/hit-signal.ts:136-224` |
| три линейки знаменателей | `pitch/hit-signal.ts:336-380` |
| где детектор теряет кадр и почему это `gap` | `pitch/hit-signal.ts:137-158` |
| как включаются слои | `upcoming-notes.ts:663-681` |
| какие 6 энергий считает субгармоника | `pitch/subharmonic-lift.ts:120-150` |
| что такое `octProven` | `pitch/octave-evidence.ts` + `upcoming-notes.ts:363-366` |
| как строятся CSS-переменные для Билли | `foundation/audio-reactive.ts:80-140` |
| почему Билли может стоять | `foundation/audio-reactive.ts:48-70` + `audio-engine-v3/pipeline/HybridPipelineService.ts:668` |

---

## 5. Что в пакет не вошло и почему

| не вошло | причина |
|---|---|
| `src/audio/engine-v3/vendor/` | сторонняя библиотека (SignalsmithStretch), 136 КБ; не наш код |
| `src/assets/`, `public/` | медиа и статика, к архитектуре отношения не имеют |
| `node_modules/`, lock-файлы | не нужны для чтения кода |
| `src/bridges/`, `src/services/track.orchestrator.ts` | в проекте объявлены защищёнными: читать можно, менять нельзя. Не включены, чтобы не провоцировать правки |
| тесты `*.test.ts` | **включены** внутри каталогов, кроме `audio-engine-v3/__tests__` (64 КБ) — по желанию добавим |

---

## 6. Пометки в коде, которые важно не принять за баг

1. **`no-pitch` и `no-target` из `hitTrack` недостижимы** — их перехватывает `absent()` и отдаёт
   `reason: 'gap'`. На этой семантике посчитаны 4 081 кадр разрыва BTH. Это канон, а не дефект.
2. **Октавный гейт стоит дважды** — на кадре и на медиане окна. Разные проверки, не дубль.
3. **`lastReset` возвращает индекс сброса, не `r + 1`** — смещение на единицу даёт 90 расхождений
   из 9 191 на октавных сериях.
4. **`hitAt` годен только для последнего элемента среза** — префикс это разогрев с неполными окнами.
5. **`depth` в дампах округлён до 3 знаков** — на полной точности `judged` BTH равен 3 678, а не
   3 674: кадры `0.4995…` перестают быть апериодичными. Округление сохранено ради сравнимости.
