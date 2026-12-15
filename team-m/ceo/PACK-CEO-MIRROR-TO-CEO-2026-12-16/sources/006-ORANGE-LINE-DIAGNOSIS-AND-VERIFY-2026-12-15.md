# 006 · ОРАНЖЕВАЯ ЛИНИЯ (user contour) · ДИАГНОЗ + ВЕРИФИКАЦИЯ ФИКСА · 2026-12-15

**От:** 006 · **Кому:** 007 · **Режим:** read-only (код не менял; только чтение + прогон гейтов).
**Основание:** `BRIEF-006-ORANGE-LINE-2026-12-15.md`; `MICRO-PACK-ORANGE-LINE-TIMESTAMPS-2026-12-15.md` (применён оператором — 4 хунка в адаптере).

## 0. TL;DR

**Первопричина — смешение доменов времени в кадрах голоса/эталона → вечный reject публикации по монотонности:**

1. `PitchEngineV2Adapter` (vocal/analyser-путь) штамповал voiced-кадры `performance.now()/1000 − (lag+0.5)*hop/sr` (домен **performance.now**, не AudioContext), а `liveMap` бриджа считает оба потока в **AudioContext**-домене (`ctxAnchor = ac.currentTime`, `ctxTimeToTransportSec`).
2. `unvoiced`-кадры (`no_pitch`/`silence`) адаптер эмитил **без `timestamp`/`tAudible`** → бридж (`PitchVizBridge.tsx:366`) брал fallback `ac.currentTime` — «сейчас» (на ~149 мс позже content-center voiced-кадра).
3. В `voiceBuf`/`refBuf` последовательность voiced→unvoiced→voiced даёт скачок `tContent` назад (≈ −149 мс у mic, у vocal ещё и сдвиг эпох perf↔ctx) → `isMonotonic` (строгое `>`, `pitchViz.store.ts:63-66`) **false** → `pitchVizPublish.publish` отклоняет публикацию (`validatePublish`/`isMonotonic`), стор обновляет только `errors/publishedAt` и **хранит старые ref/voice** (`:126-136`).
4. Буферы держат кадры до 10 мин (`BUFFER_MS=600000`) и не очищаются при pause/resume (generation не растёт — растёт только на seek/смене tap/reanchor); поэтому отклонение **постоянно до seek** → `voice` в сторе = ранний/пустой снимок (тишина/1–2 кадра) → `voiceReady=false` или кадры вне окна вьюпорта → `presentationMode='reference-only'` → **оранжевый слой не рисуется**; синяя F1 — отдельно. После seek (`generation++`) старые кадры отфильтровываются → публикация проходит → оранжевый на время появляется (как на скрине 2 OWNER).

## 1. Доказательство по коду (исходное состояние до MICRO-PACK-TIMESTAMPS)

- `PitchVizBridge.tsx:366`: `const tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime ?? 0) * 1000;` — fallback берёт ctx-«сейчас».
- `PitchEngineV2Adapter.ts` (до фикса):
  - `:279`: `const tContentSec = center ? center.sec : performance.now() / 1000 - (lag + 0.5) * hop / sr;` — analyser-путь (vocal `initFromNode`, `_tick` по `setInterval`) в **perf**-домене.
  - vocal `:301-305`: `_emit({ type:'no_pitch', rms })` / `_emit({ type:'silence', rms })` — **без timestamp/tAudible**.
  - mic `:413`: `_emit({ type:'no_pitch', rms: frameRms })` (ветка `f0<=0`) — **без timestamp/tAudible**.
  - voiced (vocal `:293-300`, mic `:479-486`): `timestamp: tContentSec` (`center.sec` для mic = `blockStart + F/2 − lag·H`, т.е. ~149.3 мс «назад» от приёма; `commitLatencySec = F/(2sr)+lag·H/sr = 21.33+128 = 149.33 мс`).
- `pitchViz.store.ts:63-66` `isMonotonic` strict `>`; `:126-136` reject → `setState({errors, publishedAt})` без ref/voice; `:119` старое состояние сохраняется.
- `pitchviz.ts:345+` `validatePublish`: `ref` монотонность (первая проверка) + `isMonotonic(voice)` в сторе (вторая).
- `PitchVizBridge.tsx:36,45-49` `BUFFER_MS=600000`, `pushWindowed` держит старые кадры; `:483-490` `reanchor` только seek/track change/rate; `:563-575` pause/resume generation НЕ меняет.
- UI-цепочка: `useLivePitchFeed` кладёт `voice: st.voice`; `RehearsalRail.presentationFromData` `voiceReady = pVoice.length > 0` → `resolvePresentation` → `shared` только при ready оба; `PitchCanvas` `vf = inWin(layerVoice)`, `fromNow = <= now+0.05` (`:828-835`), `paintVoiceLayer` рисует `voiced`/`notes`; при пустом `wide` не рисует (`:1451-1463`).

**Почему это не лечилось прошлыми правками бриджа:** `anchorClock`/`reanchor`/transport-state лечат якоря (и были нужны — F-06/pause/seek), но rejection происходит **внутри** буферов из-за разных штампов voiced↔unvoiced/analyser, а не из-за якоря. Ровно поэтому: кадры идут, `gen=1`, `clock()` выглядит согласованным, а оранжевой нет — публикация отклонена; `clock()` этого не показывает (он про якоря, не про `store.errors`).

## 2. Альтернативы и как их отличить (одна команда)

| Гипотеза | Маркеры | Вердикт |
|---|---|---|
| **H1 (подтверждена)** reject по монотонности | `__pvizStore.getState().errors` содержит `'ref не монотонен по tContent'` и/или `'voice не монотонен по tContent'`; `windowedVoice().frames` растёт, а `store.voice.length` мал/заморожен (или `voice` последний tContent/1000 далеко позади `clock().ct`) | ✔ |
| H2 voice пуст | `errors=[]`, `voice.length===0`, `windowedVoice().frames>0` | нет |
| H3 canvas/окно | `errors=[]`, `voice.length>0`, последний `voice.tContent/1000 ≈ clock().ct ±0.3`, но оранжевой нет | нет |
| H4 якорь | `clock()` (playing) `transportAnchor` расходится с `ct`, `windowedVoice().maxSec` далеко от `ct` | нет |

**Одна команда в консоль (owner/007; после hard reload, во время пения; console.log, не copy):**
```js
(()=>{const s=__pvizStore.getState(),w=__pvizBridgeRaw,c=w.clock(),v=s.voice||[];
console.log('[ORANGE-CHECK]',JSON.stringify({errors:s.errors,ref:s.ref.length,voice:v.length,
vVoiced:v.filter(f=>f.f0Cents!==null).length,vLast:v.length?+(v[v.length-1].tContent/1000).toFixed(2):null,
ct:+c.ct.toFixed(2),gen:c.generation,bufV:w.windowedVoice(),bufR:w.windowedRef()}));})()
```
**Ожидание после фикса:** `errors: []`; `voice.length` растёт вместе с `bufV.frames` (близко); `vLast ≈ ct` (±0.3 с) — не «заморожен»; `vVoiced > 0` при пении. До фикса — `errors` с монотонностью и `voice.length` стопор/Lag.

## 3. Минимальный патч-кандидат (= применённый MICRO-PACK-TIMESTAMPS)

Ровно 4 хунка в `src/sandbox702/pitch/PitchEngineV2Adapter.ts`:
1. `:279` fallback analyser-пути `performance.now()/1000` → `ctx.currentTime` (один домен с mic/worklet).
2. `:301-305` vocal unvoiced: добавить `tAudible: tContentSec` в `no_pitch` и `silence`.
3. `:413` mic unvoiced (`f0<=0`): `no_pitch` добавить `tAudible: tContentSec`.
(voiced уже имеют `timestamp: tContentSec` у обоих; бридж берёт `m.timestamp ?? m.tAudible`.)
Иных правок не требуется; `pitchViz.store`/`PitchCanvas`/`useLivePitchFeed` — не трогать.

## 4. Верификация применённого фикса (006, read-only)

- `git diff -- src/sandbox702/pitch/PitchEngineV2Adapter.ts` = **ровно 4 строки/3 хунка** (как в MICRO-PACK); SHA `PitchEngineV2Adapter.ts` до `7957719a…` → после `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`.
- **DIRTY 459** (+1: адаптер; до этого 458 — 3 файла monitor); HEAD `e0476d6`. Golden #1/rev 3.4 не трогались.
  Внимание: `PitchEngineV2Adapter.ts` входит в 11 модулей Phase 3a — его SHA теперь отличается от golden (`7957719a…`). Это осознанное изменение после Phase 3a (golden #1 не меняется; для новых отчётов TREE-ID изменился).
- **Гейты (006 прогнал сам):**
  - `npx tsc --noEmit` → **exit 0**.
  - `npx vitest run src/sandbox702/pitch/__tests__` → **19 files / 182 passed**.
  - `npx vitest run src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__ src/stores/__tests__` → **41 files / 246 passed**.
- Проверка всех `_emit` в адаптере: других путей без штампа нет (voiced — `timestamp`, unvoiced — `tAudible`).

## 5. Границы / что осталось

- Фикс действует в **DEV/V2-пути** (`createPitchEngine`: в prod возвращается V1 `PitchEngine`, там voiced уже `ctx.currentTime` (pitch-engine.ts:235), unvoiced — бридж fallback ctx-«сейчас»; для V1 voiced/unvoiced в одном ctx-домене, но остаётся возможный мелкий обратный сдвиг ~мс — если оранжевая пропадает и в prod, смотреть отдельно). Верификация OWNER — на dev; прод — после сборки/деплоя.
- Если после фикса `errors` всё ещё про монотонность (редкий случай) — STOP: пришли `[ORANGE-CHECK]` (там видно, ref или voice).
- Не доказано: фактический показ оранжевой после фикса — только OWNER-прогон (§2 команда + скрин). Мы (006/007) браузер не запускаем.
- Смежные находки (F-06 pause, seek-якорь) — не смешивать; фикс их не закрывает.

— 006, 2026-12-15
