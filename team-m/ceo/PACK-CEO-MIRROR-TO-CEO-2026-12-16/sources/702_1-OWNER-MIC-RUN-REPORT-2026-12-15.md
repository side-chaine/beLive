# 702_1 · OWNER MIC RUN · FULL REPORT FOR 007 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006, OWNER (Никита)
**Режим:** READ-ONLY. Код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455). Всё — разбор логов/скриншотов OWNER + чтение кода.
**Объект:** живой прогон OWNER в браузере, 3 сессии 2026-12-15 (10:19, 10:34, 10:44 UTC) на `http://localhost:3000/beLive/` + проверка на `https://app.mybelive.com/`; Hall-страница и трек `Metallica - The Unforgiven II` (396.5 s).

---

## 0. Итог одной таблицей

| # | Наблюдение OWNER | Вердикт | Причина (установлено / гипотеза) |
|---|---|---|---|
| 1 | **Оранжевой линии user-контура нет** при пении (скриншот 1:18 — только синяя Reference) | **CONFIRMED** (код + скриншот) | **УСТАНОВЛЕНО:** `fromNow` (`PitchCanvas.tsx:831-832`, `tContent/sr >= now`) применён к voice (`:1454`); mic-кадры всегда позади playhead на `deltaMs` (191.5–231.5 мс) + анализ + publish 60 мс → фильтр отрезает все voice-кадры. Регрессия MICRO-PACK «от плейхэда вперёд» |
| 2 | **Задержка по звуку ~100 мс** (свой голос в наушниках; Hall-страница; localhost И `app.mybelive.com`; проводные наушники) | **CONFIRMED + причина доказана экспериментом OWNER** | **УСТАНОВЛЕНО:** `DeviceManager` создаёт `<audio>` (`monitorStream→_monitorEl`, `monitor audio PLAYING`) → `MonitorEngine.ts:66` гасит `_localTap` → звук идёт через медиа-элемент; + G14 `_micDelay = outputLatency` (+52 мс, `MonitorRouter.ts:167-174`). После отключения элемента и `setLocalTapEnabled(true)` OWNER: «задержка не чувствуется» |
| 3 | Штамп голоса растёт на паузе | **CONFIRMED** (F-06) | `S2LOG t+60s` продолжает идти каждую секунду, `micCtx` растёт при остановленном транспорте |
| 4 | После `seek(37.68)` контур/эталон не там | **CONFIRMED** (F-05-класс) | `tContentMs` первого кадра после seek = 46.56 с (run 2) и 370.6 с (run 3) при транспорте 37.68 → якорь не пересчитался; `refAgeMs` до −4.5 с |
| 5 | `deltaMs` в логах | факт | 191.5 → 209.5 → 231.5 = commit 149.33 + outputLatency + inputLatency (output менялся 21→52→72 мс) |
| 6 | `[s702:v2]` 5 Гц в консоли | факт, не баг | штатный диагностический лог `PitchEngineV2Adapter.ts:454` (каждый 4-й кадр) |
| 7 | Микрофонный тракт жив | факт | кадры идут, f0/midi/conf, `source` blind/ref/none, `S2LOG micCtx=mainCtx deltaMs=0` |

---

## 1. Сессии и артефакты

| Сессия | Время (UTC) | Что делал OWNER | Ключевое из лога |
|---|---|---|---|
| R1 | 10:19:13–10:20:16 | трек, 🎤 ON, поёт, пауза (Space) | `deltaMs=191.5`; `S2LOG mic-init → first-publish → t+1s → t+2s → pause`; после паузы `t+60s` каждую сек, `micCtx` 200.95→211.94; `refAgeMs ≈ −4.5 с`; `[pviz] bridge both · эталон подключён` |
| R2 | 10:34:30–10:35:34 | Hall + трек, seek 37.68, пауза | `deltaMs=209.5`; `[MON-PROBE] monitorGain=1`; `seek(time=37.68)` при perf 49970 → кадры `tContentMs=46562` (+8.9 с); `pause` → `t+60s` растёт |
| R3 | 10:44:51–10:46:17 | Hall 🎤 + трек, seek 37.68, пауза; затем консольные шаги 1–2 | `deltaMs=231.5`; readout `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`; после шага 2 — «задержка не чувствуется» |

**Скриншоты:**
- нет оранжевой линии (1:18/6:36, только синяя): `clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg` — `7f7f382720a0ceb6…` (1920×869).
- Hall-страница (микрофон на старте): `clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg` — `d28fa396d74c44b8…`.

---

## 2. Issue 1 — оранжевая линия не рисуется (главный вопрос OWNER)

### Факт
В R1 OWNER поёт, в консоли идут mic-кадры (`source: blind/ref/none`, `tContentMs` растёт, ~23.4 кадра/с, `frame` 1→397), `[pviz] bridge both · эталон подключён`, но на полотне видна только синяя Reference (скриншот 1:18).

### Код (точная цепочка)
- `PitchCanvas.tsx:828`: `const vf = inWin(layerVoice)` — voice-кадры в окне вьюпорта.
- `PitchCanvas.tsx:831-832`:
  ```ts
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now)
  ```
- `PitchCanvas.tsx:1454-1455`: `const voiced = fromNow(vf); const wide = fromNow(wideVoice)` — применяется к voice в `paintVoiceLayer` (вызов `:1561`).
- `PitchCanvas.tsx:1471`: `showVoice = mode === 'shared' || ...` — режим не блокирует (см. ниже).

### Почему кадры всегда `< now`
Mic-кадр штампуется `tContent = transport(now) − latency`:
- `PitchEngineV2Adapter.ts:311` `delta = this._ref.deltaSec` (= `machineTotal = commit + output + input`), `tContentMs` в логе = 191.5 / 209.5 / 231.5 мс;
- `PitchVizBridge.tsx:338-342` `tMs = (m.timestamp ?? ...) * 1000` → `toFrame(..., liveMap, 'blind')` → `ctxTimeToTransportSec = transportAnchor + (ctx − ctxAnchor) − latencySec` (`pitchviz.ts:116-118`);
- плюс `publish()` каждые 60 мс (`PitchVizBridge.tsx:35,449`).

То есть в момент отрисовки любой voice-кадр имеет `tContent/sr ≤ now − 0.19…0.23 с` → условие `>= now` ложно → **фильтр отрезает 100% voice-кадров** в `shared`. Синяя (F1) `fromNow` не проходит (рисуется отдельным пропом) → видна только она.

### Откуда регрессия
Требование «user-контур начинается у плейхэда и идёт вперёд» (OWNER, 14.12) реализовано в MICRO-PACK operator-007 (`56ca0415…`) как строгое `>= now`. Юнит проверял кадры **после** `now`; в реальности кадров после `now` не бывает — они всегда сзади на задержку.

### Что проверить (вторичная гипотеза, не снята)
Если `store.voice.length === 0` (публикация отклонена, напр. `isMonotonic` — R2-03), режим стал бы `reference-only` и оранжевой не было бы даже без `fromNow`. В логах ошибок стора не видно (не печатаются), поэтому нужен readout `?s702=1`:
```js
const s=__pvizStore.getState(); ({errors:s.errors, voice:s.voice.length, ref:s.ref.length, sr:s.meta&&s.meta.sr, probe:__pvizFeed&&__pvizFeed.probe()})
```
В R1–R3 OWNER его не снимал. **До этого readout нельзя исключать и вторую причину.**

### Предлагаемый фикс (MICRO-PACK #1, не FROZEN)
Заменить строгое `>= now` на окно с хвостом: `f.tContent / sr >= now − VOICE_TAIL_SEC`, `VOICE_TAIL_SEC = 0.35…0.5` (покрывает `deltaMs` до 0.23 + publish 0.06 + запас). Тест: кадр `now − 0.2` рисуется; кадр `now − 2.0` — нет; в `split` поведение не меняется.

---

## 3. Issue 2 — задержка по звуку (монитор, Hall-страница)

### Симптом
Hall-страница (без трека), 🎤 ON → свой голос в проводных наушниках с задержкой ~100 мс. Воспроизводится и на `app.mybelive.com`, и на `localhost:3000`. Не PitchLine, не трек, не сеть.

### Readout OWNER (Hall, 🎤 ON)
```js
{ localTap: 0, micDelay: 0.052, monitorEl: true, monitorLive: true, base: 0.01, out: 0.072 }
```

### Код
1. `ControlDeck.tsx:467-477`: `acquire()` → `ctx.createMediaStreamSource(stream)` → `node.connect(router.micInput)`; `router.setMicMonitor(true, vol)`; `deviceManager.ensureMonitorPlaying()`.
2. `MonitorRouter.ts:145-153`: `micInput → _micDelay → _monitorGain → _vmixMicGate → _monitorMaster → monitorStream` (MediaStreamDestination); и `_monitorMaster → _localTap → ctx.destination`.
3. `MonitorRouter.ts:167-174`: `setMicMonitor(true)` → `_micDelay.delayTime = outputLatency` (G14) → +52 мс.
4. `DeviceManager.ts:69-83`: `ensureMonitorPlaying()` создаёт `<audio>` с `srcObject = monitorStream` → `[DeviceManager] monitor audio PLAYING`.
5. `MonitorEngine.ts:66`: `deviceManager.onLocalRouteChange = (live) => router.setLocalTapEnabled(!live)` → при живом `_monitorEl` `_localTap` = 0 → звук идёт через `<audio>`-элемент (буферизация медиа-элемента).

### Эксперимент OWNER (доказательство)
| Шаг | Команда | Результат |
|---|---|---|
| 1 | `__belive.monitorRouter._micDelay.delayTime.value = 0` | «чуть-чуть лучше» (−52 мс G14) |
| 2 | `dm._monitorEl.pause(); dm._monitorEl.srcObject = null; __belive.monitorRouter.setLocalTapEnabled(true)` | **«сейчас даже хорошо! и как было настроенно! задержка не чувствуется!»** |

### Предлагаемый фикс (MICRO-PACK #2, **engine-v3 = FROZEN → OVERRIDE OWNER**)
- **A:** для локального вывода не создавать/не использовать `_monitorEl` (держать `_localTap` в `ctx.destination`); `_monitorEl` — только для sink/BT (`setSinkId`).
- **B:** `_micDelay` (G14) = 0 вне playback-выравнивания (Hall); либо не добавлять `outputLatency`, а вычитать.
- **C:** проверка — Hall 🎤 ON без задержки; в репетиции с треком выравнивание голоса с музыкой не сломано.
Файлы: `src/audio/engine-v3/monitor/{MonitorRouter.ts,MonitorEngine.ts,DeviceManager.ts}`.

---

## 4. Issue 3 — F-06: штамп голоса растёт на паузе (CONFIRMED)

R1: `pause` в 10:20:05.465 (`micCtx=200.952`), затем `S2LOG event=t+60s` в 10:20:13.436 (`micCtx=208.920`), 10:20:14.433 (`209.920`), 10:20:15.349 (`210.840`), 10:20:16.440 (`211.941`) — при остановленном транспорте `micCtx` растёт ~1 с/с. R2: `pause` 10:34:55.527 (`52.771`) → `t+60s` 10:35:30–10:35:34 `87.661→91.632`. Подтверждает F-06 (CLM-15/R2-15/RC-08) в живом runtime.

---

## 5. Issue 4 — после seek контур/эталон не на месте (CONFIRMED)

- R2: `seek(time=37.68)` (perf 49970) → первый mic-кадр `tContentMs=46562.7` (46.56 с) → **+8.9 с** к транспорту.
- R3: `seek(time=37.68)` (perf 371631) → `tContentMs=370613.3` (370.6 с) → контур на старой шкале (~370 с, позиция до seek).
- `refAgeMs` в R1: −4493…−4458 мс (эталон на ~4.5 с «впереди» mic-кадров); в R3 после паузы `refState=silent`, `refAgeMs` до +47 000 мс.
- Код: `PitchVizBridge.tsx:452-459` `reanchor(t)` и подписка `:461-477` (seek по порогу `|ΔcurrentTime| > 0.35`, reanchor на `s.currentTime`); в логе `event=seek` → `event=resume gen=3` (generation меняется), но штампы кадров остаются в старой шкале.
- **Гипотеза (не установлено):** `reanchor` срабатывает до того, как `useAudioStore.currentTime` обновился на новое значение (или `transportAnchor` берётся из устаревшего `s.currentTime`), поэтому `liveMap.transportAnchor` = старое время; после этого новых `>0.35` изменений в сторе нет → второго reanchor нет. Проверять: `liveMap` якоря в момент seek (нужен `?s702=1`/логи) + порядок `RECON-SEEK`/`event=seek`/`resume`.

---

## 6. Issue 5–6 — факты

- `deltaMs`: 191.5 (R1) → 209.5 (R2) → 231.5 (R3) = `commit 149.33 + outputLatency + inputLatency`; readout R3: `out=0.072, base=0.01` → `149.33+72+~10 ≈ 231.5` ✓. Рост между сессиями — из-за outputLatency (21→52→72 мс; устройство/режим вывода).
- `[s702:v2]` 5 Гц — `PitchEngineV2Adapter.ts:454` (`if (this._ref.frame++ % 4 === 0) console.log(...)`); штатный, шумный.
- `[s702:v2] vocal first voiced f0=...` — `:290`.
- `[f1corridor] {"clampedFrames":339,"clampedNotes":46,...}` — один раз после seek.

---

## 7. Что НЕ проверено / следующие шаги

1. **`?s702=1` readout** (errors / voice.length / ref.length / `__pvizFeed.probe()`) — снять в следующем прогоне; закрыть вопрос, не режет ли `isMonotonic` (R2-03) публикацию voice.
2. После MICRO-PACK #1 — проверить, что оранжевая линия появилась, и только потом оценивать её октавные ошибки (user-контур).
3. После MICRO-PACK #2 (OVERRIDE) — проверить Hall 🎤 ON и репетицию с треком.
4. Issue 4 (seek-якорь) — отдельный разбор с логом `liveMap` до/после seek.
5. `QG-F1-STAB-01`/quality-гейт — без изменений, ждёт ACCEPT Phase 3a.

---

## 8. Предложения 007

| # | Объект | Что | Граница |
|---|---|---|---|
| 1 | `PitchCanvas.tsx:831-832` (`fromNow`) | хвост `now − VOICE_TAIL_SEC` (0.35–0.5 с) | не FROZEN; MICRO-PACK #1; тест на `now−0.2` / `now−2.0` |
| 2 | `engine-v3/monitor/*` | localTap вместо `_monitorEl` для локального вывода; G14 `_micDelay` только под playback | **FROZEN → OVERRIDE OWNER**; MICRO-PACK #2 |
| 3 | `PitchVizBridge.tsx:452-477` | разобрать порядок reanchor/seek; возможно, переякорь по факту смены транспорта (событие) | не FROZEN; отдельный разбор, не смешивать с #1 |
| 4 | `PitchEngineV2Adapter.ts:454` | `[s702:v2]` лог 5 Гц — можно оставить; в отчётах не путать с ошибками | косметика |

---

## 9. SHA артефактов

```text
этот файл: Downloads/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md (gitignored)
смежное:   Downloads/702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md (070b215f…, 55 строк)
           Downloads/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md (98d0967c…)
скриншоты: clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg (7f7f382720a0ceb6…)
           clipboard-images/clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg (d28fa396d74c44b8…)
код:       PitchCanvas.tsx:828,831-832,1454-1455,1471,1561; PitchVizBridge.tsx:35,338-342,449,452-477;
           PitchEngineV2Adapter.ts:311,454; MonitorRouter.ts:145-153,167-174; MonitorEngine.ts:66;
           DeviceManager.ts:69-83; ControlDeck.tsx:467-477; pitchviz.ts:116-118
```

**Статус:** отчёт для 007; ничего не запускалось; DIRTY 455 не тронут.
