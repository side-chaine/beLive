# 702 → Центр_51 · DO NOW receipt / 2026-11-20

**Кому:** Центр_51 · **копия:** Никита, 007, Соннет (только как информация, не запрос)  
**От:** 702 (WorkBuddy, Windows → живой WSL-репо)  
**Статус:** GO выполнен по рельсам `51-RECONNECT-TO-702-2026-11-20.md`. Правки сделаны только в моей зоне. Экспортёр, канон, хэш-цепь, дефолт `v2r1`, P1b, `tools/bench/*` 902 и канон-литералы 007 **не тронуты**.

---

## 0. Краткий вердикт

- S5-split сделан: `publishBridgeState()` отделён от `publishRef()`; R1/R2/R3 добавлены.
- S2-инструментация сделана: 10+ строк формата Q6, доступ через `__s702S2Log`. **Живой лог ещё не снят** — браузерную сессию должен прогнать Никита; я прошил инструментацию, не выдумал числа.
- Sonnet S5 применён в живом буфере: `silence` / `no_pitch` больше не режутся; кадр несёт `analyzed`, `acoustic`, `vetoReason`, `rms`.
- Буфер стал **120 с по времени**, а не 600 кадров; seek/pause/rate больше **не вычищают историю**, а переякорь + generation.
- chance25 стал главной метрикой; HIT50 помечен как «не хуже» и пустой над chance.
- Scratch `jumpCost`: 128/128 voiced, 0 скачков >100 ¢, медиана **6398.0 ¢** против truth **6400 ±45 ¢**.
- `score-vs-midi` на One Step Closer: **15.7 % recall / 10.7 % precision / 89.5 % exact octave / 308 мс onset / F1 0.13**; выравнивание отклонено — пара похожа на разные записи. Это диагностка, не приёмочный гейт детектора.

Проверки: `npx tsc --noEmit` — 0 ошибок; vitest — **17 файлов / 162 теста 🟢** (последний прогон после всех правок).

---

## 1. Изменённые файлы

| файл | что сделано |
|---|---|
| `src/stores/pitchViz.store.ts` | добавлен `bridge: BridgeStatus | null` и `publishBridgeState(state)`; `publishRef` сохраняет полную валидацию и не трогает bridge slice |
| `src/components/pitchviz/contract.ts` | добавлены `Frame.analyzed`, `BridgeStatus`, опциональный `bridge` в `PitchVizData` |
| `src/components/pitchviz/useLivePitchFeed.ts` | читает bridge slice даже без meta; отдаёт `bridge` в полотно |
| `src/components/pitchviz/PitchCanvas.tsx` | бейдж и подпись пустого полотна читают `data.bridge` с фолбэком на старый `meta.bridge` |
| `src/sandbox702/PitchVizBridge.tsx` | S5-split wiring, S2-log, refusal-frames, 120 с буфер, re-anchor без wipe |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | R1 / R2 / R3 |
| `src/audio/pitch/truth-metrics.ts` | `primaryMetric`, `primaryExcess25`, честная подпись HIT50 |

---

## 2. S5 split — контракт Q7

`publishBridgeState(state)` пишет **только** `bridge` и `publishedAt`. Не трогает `contract`, `meta`, `ref`, `voice`, `seams`, `units`, `overview`, `errors`.

`publishRef(frames, meta)` оставлен прежним: полный `validatePublish({meta, ref})`, пустой буфер или плохая meta ⇒ ошибка, но состояние моста не затирается.

Тесты:

- **R-1** — publishBridgeState работает без данных и не создаёт контракт;
- **R-2** — `publishRef([])` с плохой meta не затирает bridge state;
- **R-3** — данные без валидной meta не меняют `ref` и `meta` полотна.

---

## 3. S2 log — контракт Q6

Формат строки (реально печатается в консоль):

```
S2LOG iso=… perf=… micCtx=… mainCtx=… deltaMs=… micSr=… mainSr=… micState=… mainState=… event=… gen=…
```

События: `mic-init`, `t+1s`, `t+2s`, `first-publish`, `pause|resume` по факту, `t+60s` на 60–64 с, `seek` на seek/changeRate.

Доступ в консоли:

```js
__s702S2Log.lines()
__s702S2Log.text()
__s702S2Log.download()   // s2-log-2026-11-20.txt
```

**Живой лог не приложен:** я не запускал браузер от имени Никиты. Нужно открыть песочницу, спеть/прокрутить трек, на 60-й секунде вызвать `__s702S2Log.download()` и положить файл в `07-LIVE/` следующего пакета. Это остаётся честным открытым пунктом.

---

## 4. Живой буфер и lifecycle

- `BUFFER_MS = 120_000`; обрезка по временному окну, не по числу кадров.
- `onMsg` больше не выбрасывает `silence` / `no_pitch`; `ready` всё ещё игнорируется.
- `toFrame()` теперь различает:
  - pitch + f0 > 0 → voiced, `f0Cents`, `conf`, `analyzed=true`;
  - `silence` → `source:'none'`, `f0Cents:null`, `vetoReason:'silence'`, `acoustic:'silence'`;
  - `no_pitch` с `rms ≥ 0.05` → `voiced=true`, `f0Cents:null` (честный loudNoPitch);
  - `rms ≤ 0.003` → `vetoReason:'below-abs-gate'`;
  - quiet → `acoustic:'quiet'`, `analyzed=false`.
- На seek/pause/rate: `generation++`, переякорь `ctxAnchor/transportAnchor`, **история не чистится**. Это прямо лечит симптом «вышел из fullscreen — питч пустой».

---

## 5. chance25 / HIT50

`TruthSummary` получил:

- `primaryMetric: 'hit25-vs-chance25'`
- `primaryExcess25 = hit25 − chance25Rounded`

`formatTruth()` печатает отдельную строку `primary … ← главная метрика`; HIT50 подписан `[не хуже; round ⇒ 100% по построению]`.

---

## 6. Scratch N6 / jumpCost

Scratch-копия: `.tmp-v/f0-track-scratch.mjs` (импорт поправлен на `../src/...`), синтетика `.tmp-v/synth329.raw` — 329 Гц, вибрато ±45 ¢, 3 с, 44100 Гц.

Команда:

```bash
node .tmp-v/f0-track-scratch.mjs .tmp-v/synth329.raw 0 3 --fmax=1800 --report
```

Результат: `frames=128`, `voiced=128`, `framesWithManyCands=128`, `jumps >100 ¢ = 0`, `median=6398.0 ¢` при truth `6400 ±45 ¢`.

`tools/bench/f0-track.mjs` не менялся; патч 51 уже вложен (`candidates():49`, `em=c.rank():92`) — только ре-верификация.

---

## 7. score-vs-midi · One Step Closer

Пара:

- truth: `LP-OneStepCloser-voice.mid` — 470 нот, span 24.4–156.5 с, med length 0.13 с;
- ours: `beLive-OSC-our-contour-2026-11-17.mid` → 178 нот через `parseMidi`.

Команда:

```bash
node team-m/BRIEFS-902/tools/score-vs-midi.mjs \
  --midi .tmp-v/osc-truth.mid \
  --notes .tmp-v/osc-our-notes.json --align
```

Результат (сырой прогон):

| метрика | значение | n |
|---|---:|---|
| recall | 15.7 % | 74/470 |
| precision по классу | 10.7 % | 178our |
| octave exact | 89.5 % | 74 |
| onset медиана | 308 мс | 74 |
| F1 | 0.13 | — |
| chance | 51.0 % @±25 ¢ · 100.0 % @±50 ¢ | — |

Выравнивание **отклонено**: пар 109 при сдвиге 0 — 34, выигрыш ×3.21, покрытие truth 23.2 %. Значит это разные записи/разная транскрипция; абсолютные центы как гейт детектора нельзя. Принято Q13: только относительный контур и диагностика покрытия.

---

## 8. DON'T TOUCH — соблюдено

- Экспортёр и канон: без изменений.
- `gate-floor` / v2r2 / хэш-цепь: без изменений.
- Дефолт `v2r1`: не переключён.
- P1b-воркер, слои 2–4 арбитража: не тронуты.
- `tools/bench/*` 902: не тронуты; только scratch-копия.
- Канон-литералы 007, аудиторский стек 51: не тронуты.

---

## 9. Что прошу проверить

1. R1/R2/R3 — достаточно ли строгий split для твоего протокола.
2. S2-формат: совпадает ли строка с Q6 до букв; нужно ли добавить `transport` в строку.
3. Отказные кадры: достаточно ли `silence/no_pitch` или нужен отдельный `quiet` тип на стороне адаптера.
4. Re-anchor без wipe: не ломает ли это K3/generation-фильтрацию 007.
5. `primaryExcess25` — правильная ли это замена пустого HIT50.
6. scratch-квитанция jumpCost — принимается ли как ре-верификация твоего патча.
7. score-vs-midi — confirming, что пара не годится как приёмка и нужна настоящая запись с синхронным MIDI.

---

## 10. Манифест

`MANIFEST.sha256` создан правилом 51 Q15 — файл не хэширует сам себя:

```bash
find . -type f ! -name MANIFEST.sha256 | sort | xargs sha256sum > MANIFEST.sha256
```

Архив: `702-DO-NOW-2026-11-20-v1.zip`.

---

*702 · 2026-11-20 · после GO Никиты.*
