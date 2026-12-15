# БРИФ ДЛЯ 006 · ОРАНЖЕВАЯ ЛИНИЯ ГОЛОСА (user contour) НЕ ПОЯВЛЯЕТСЯ · 2026-12-15

**От:** 007 · **Кому:** 006 (Диагност) · **Основание:** OWNER, 15:29 UTC: «нет ораньжевой линии бро! предлагаю Бриф с 006 !»
**Задача:** read-only диагноз — почему в `shared`-режиме компактного полотна не рисуется оранжевый контур голоса (синий эталон F1 рисуется), при том что mic-кадры идут и `__pvizBridgeRaw.clock()` показывает боевой режим и якоря. Вернуть 007: первопричину (с доказательством из кода/лога), 2–3 альтернативы с как их отличить, и минимальную следующую диагностику/патч.

---

## 1. Что видит OWNER (скриншоты)

- Последний скрин (01:41 в треке, «Inst 41 · Voc 100», 🎤 ON, идёт воспроизведение): в компактном полотне **только синяя линия F1 reference**, оранжевого контура голоса нет вообще; плеер/микрофон работают.
- Ранее (тот же класс теста) OWNER видел **короткий оранжевый обрывок** у плейхэда после пауз/игры, и один раз — **оранжевый контур после остановки и возврата в куплет** (скрин 2: оранжевая линия от левого края до плейхэда в Verse 1). Значит путь отрисовки голоса в принципе живой; нестабильность/пропадание связаны с состоянием/временем.
- Ожидание OWNER: оранжевый контур голоса в shared идёт от плейхэда назад до края окна (вся спетая история в вьюпорте — как синий эталон), вперёд плейхэда не рисуется; на паузе/резюме не пропадает; слева/наложение в одной области (`shared`).

## 2. Текущее состояние кода (канон `/home/nikit/projects/beLive`, dirty 458; не коммичено)

### 2.1 `src/components/pitchviz/PitchCanvas.tsx` (SHA256 `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`)
- `:735-736`: `layerRef = d.presentation?.ref ?? d.ref`; `layerVoice = d.presentation?.voice ?? d.voice`
- `:828`: `vf = inWin(layerVoice)` (inWin = фильтр по `view.w0..view.w1`)
- `:831-835`:
  ```ts
  // OWNER 2026-12-15: ...в shared идёт от плейхэда назад до края окна...
  const FUTURE_EPS_SEC = 0.05
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr <= now + FUTURE_EPS_SEC)
  ```
- `:1451-1463` `paintVoiceLayer`: `voiced = fromNow(vf); wide = fromNow(wideVoice); if (wide.length > 0) { paint(voiced,'voice',C.voice,...); paintNotes(...toSeg(wide)...) }`; вызывается `:1563 if (showVoice) paintVoiceLayer()`, `showVoice = mode==='shared'||'split'||'voice-only'`.
- `C.voice = '#FFB020'`, `C.ref = '#60A5FA'`.
- Связанный тест `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` (SHA `19043292…`, untracked): тест 8 — shared now=3.2 (голос 2..3 c) виден, now=1.5 (голос впереди) скрыт; split показывает всегда. Все гейты зелёные (130/130 pitchviz).

### 2.2 `src/sandbox702/PitchVizBridge.tsx` (SHA256 `7b830790406e23b111f0082e4eaaf032f082e244062cd2c98016340ea31edd2a`)
Последние правки (после ряда итераций):
- `anchorClock(t)`: `liveMap.ctxAnchor = getAudioCtx()?.currentTime`; `liveMap.transportAnchor = t`; `liveMap.generation = generation` — **вызывается на каждом тике** `useAudioStore.subscribe`, когда `s.currentTime !== prev.currentTime` (при наличии реального транспорта — см. ниже), **без смены generation**.
- `reanchor(t)`: `generation += 1` + те же поля — только на настоящий `seek` (событие `'seek'` транспорта `window.__belive.transport`) и `playbackRate` change.
- `onTransportSeek(e)`: `logS2('seek'); reanchor(t);` + `console.info('[pviz] seek[transport] t=...')`.
- `onTransportState(e)`: detail.state === 'playing' → `anchorClock(store.currentTime); engineCall(micEngine,'resume'); engineCall(vocalEngine,'resume')`; иначе → `engineCall(...,'pause')`.
- `attachTransport()` слушает `'seek'` и `'statechange'` на `window.__belive.transport`; `realTransport = attachTransport()` в подписке; при `realTransport` ветка `currentTime`-тиков делает только `anchorClock(s.currentTime)` (fallback mismatch-вывод seek оставлен только без транспорта — для unit-тестов).
- `engineCall` — safe call pause/resume (моки тестов без методов); init-проверки паузы движков: `if (!isTransportPlaying()) engineCall(...,'pause')`, где `isTransportPlaying()` читает `window.__belive.transport?.state === 'playing'` (fallback store.isPlaying).
- Диагностика: `window.__pvizBridgeRaw = { ref(), voice(), windowedRef(), windowedVoice(), clock() }`; `clock()` = `{mode: seekTarget?'transport':'fallback', playing: store.isPlaying, ct: store.currentTime, ctxNow: getAudioCtx()?.currentTime ?? null, ctxAnchor: liveMap.ctxAnchor, transportAnchor: liveMap.transportAnchor, latencySec: liveMap.latencySec, generation}` (добавлено в последних правках). `windowedVoice() = bufSnapshot(voiceBuf)` → `{frames, voiced, types, minSec, maxSec, rmsMax}` где `minSec/maxSec = tContent/1000` (секунды транспорта).
- `onMsg(buf, src)` (`:371+`): `tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime ?? 0) * 1000`; `toFrame({tMs,...}, liveMap, src)`; `pushWindowed(buf, { ...f, generation, ... })`. Mic-сообщения → `voiceBuf, 'blind'`; vocal-энджин → `refBuf, 'ref'`.
- `toFrame`: `transportSec = ctxTimeToTransportSec(m.tMs/1000, liveMap)` = `transportAnchor + (ts − ctxAnchor) − latencySec`; `tContent = Math.round(transportSec * 1000)`.
- `publish()` каждые 60 мс: `pitchVizPublish.publish({ meta:{sr:1000,..., generation, clockMap:{...LIVE_CLOCK}}, ref: pub.ref, voice: pub.voice })`; `bridgePublication` фильтрует `filterByGeneration(refBuf|voiceBuf, generation)`.
- `liveMap.latencySec = aligned.machineAlignmentSec ?? 0` (`contentCenterPlaybackOffset = outputSec + inputSec`; в логах deltaMs 201.5–212.5 → commit 149.3 + out+in ~52–63 мс).
- `windowedVoice()` пустого буфера НЕ возвращает; точная форма — `bufSnapshot` (`:75-105`).

### 2.3 `src/stores/pitchViz.store.ts`
- `pitchVizPublish.publish(input)`: `validatePublish(input)` → при ошибках `setState({errors, publishedAt})` (store ref/voice/meta НЕ меняются); затем `if (!isMonotonic(input.voice ?? [])) { setState({errors:['voice не монотонен по tContent'], publishedAt}); return; }`; успех → `setState({contract:'v1', meta, ref, voice, seams, units, overview, publishedAt, errors:[]})`.
- `validatePublish` (`src/sandbox702/pitch/pitchviz.ts:345+`): проверяет meta-поля; **`ref` строго монотонен по `tContent`** (`if (!(f.tContent > prev)) errs.push('ref не монотонен по tContent')`); seams.
- **Важно:** при любом отклонении store сохраняет старые ref/voice (не очищает). `isMonotonic` для voice — строгое `>`.

### 2.4 `src/components/RehearsalRail.tsx` / `src/components/pitchviz/useLivePitchFeed.ts`
- `presentationFromData` (`:76-94`): `pVoice = live?.presentation?.voice ?? live?.voice ?? []`; `voiceReady = pVoice.length > 0`; `referenceReady = explicit... || f1Reference !== null || pRef.length > 0`; `resolvePresentation` → shared только если `ref==='ready' && voice==='ready'`.
- `useLivePitchFeed.pull` (подписка на `usePitchVizStore`): берёт `meta`, `base = _offlineFrames.length > 0 ? _offlineFrames : st.ref`, `setData(withPresentation({meta:{...}, ref: line.frames, voice: st.voice, ...}))`. То есть **в полотно идёт именно `st.voice`** (ДО `toPresentation`; `toPresentation` перемещает только `blind`-кадры из ref→voice).
- `PitchCanvas` с `getNow = window.__belive?.transport?.currentTime ?? useAudioStore.currentTime`.

## 3. Хронология правок и живых прогонов (факты)

1. **Диагноз 702_1/006** (OWNER-MIC-RUN): старый `fromNow` `>= now` отрезал 100% voice-кадров (mic-кадры всегда позади плейхэда на deltaMs + publish 60 мс). Добавили хвост 0.5 с → OWNER увидел лишь «коротенький обрывок» (0.5−0.2−0.06 ≈ 0.24 с).
2. OWNER: «сколько до конца края от середины полоски плейхэда — столько и нужно; сейчас пока никак не работает!» → заменили фильтр на `<= now + 0.05` (вся спетая история в окне). После этого:
   - прогон 13:10 UTC: в логе серии `event=seek` (gen 1→20) — ложные срабатывания вывода seek по порогу `|ΔcurrentTime|>0.35`; оранжевая появилась после реального seek и пропадала на паузе.
   - правки бриджа: `anchorClock` на каждом тике; `reanchor` без смены generation на pause/resume; pause/resume движков mic/vocal.
   - прогон 14:00 UTC: снова серии `event=seek` (gen 1→20) — теперь ложный вывод seek по расхождению `store.currentTime` (HybridClock на `performance.now()`) и `AudioContext.currentTime`; каждый ложный seek рвал generation.
   - правка: настоящий seek ловить событием транспорта `'seek'` (`TransportV3.seek()` → `dispatchEvent(new CustomEvent('seek',{detail:{time}}))`), `window.__belive.transport`; при наличии транспорта тики — только `anchorClock` без generation; добавили `clock()` probe.
   - прогон 14:25 UTC: кадров `[s702:v2]` нет до резюма; причина — init-pause по `store.isPlaying`, который в autoplay был `false` (statechange playing до подписки/сброшен); после Space resume движки разбудились, кадры пошли, оранжевая работала.
   - правка: `isTransportPlaying()` по `transport.state` + подписка на `'statechange'` транспорта (`playing` → anchorClock+resume движков, иначе pause).
   - прогон 14:49–14:51 UTC: кадры идут с самого старта (`frame:1` в 14:49:08), ложных seek нет (gen=1), но OWNER: «вообще нет(( ... под конец совсем пропал звук((»; в логе позже виден HMR (`?t=…:sourcemap`) и серии Space/резюмов; скрин 0:41 — только синяя линия.
3. **Последний прогон 15:26–15:28 UTC (текущая сборка 7b830):**
   - `[pviz] bridge mic-only` 15:26:44.532 (`micCtx=589.472`), `bridge both` 15:26:44.594, кадры `[s702:v2]` идут непрерывно с `frame:1` (`tContentMs=599264`, `deltaMs=212.5`, `refState='absent'` → позже `live`), `event=seek` в логе НЕТ, `gen=1` на паузе в 15:27:25.294 (`micCtx=630.232`).
   - Space-пауза 15:27:25.294 (`event=pause gen=1`), затем OWNER выполнил `__pvizBridgeRaw.clock()` — вывод:
     ```
     {mode: 'transport', playing: false, ct: 40.87740000000223, ctxNow: 642.7813333333334, ctxAnchor: 630.232, …}
     ```
     (показаны только первые поля, `…` = transportAnchor/latencySec/generation не видны; `ctxNow` на 12.5 с больше `ctxAnchor` — запрос был через ~12.5 с после паузы, пауза не тикает).
   - Затем OWNER выполнил `copy(JSON.stringify({clock: __pvizBridgeRaw.clock(), voice: __pvizBridgeRaw.windowedVoice(), ref: __pvizBridgeRaw.windowedRef()}))` — консоль напечатала `undefined` (нормально для `copy()`), но JSON в чат не попал (буфер позже перезаписан копированием лога; 007 проверил Windows-буфер — там только консольный лог).
   - Space-резюм 15:27:40 (`offset=40.88`), снова кадры `source:'blind'/'ref'`, `event=resume gen=1`; позже Space-пауза 15:27:41.677; резюм 15:27:57.796 (`offset=42.31`); Space-пауза 15:28:14.477. **Оранжевой OWNER не видел ни разу в этом прогоне.** Претензий к звуку в этом прогоне нет.

## 4. Что уже исключено / что под подозрением

**Факты (не гипотезы):**
- mic-кадры идут с самого старта; их `timestamp` в адаптере — content-center в часах `AudioContext` (worklet `currentFrame`), `tContentMs` в логе ≈ ctx-время −149 мс.
- `snapshot` бриджа: `clock().mode === 'transport'`, генерация 1 (нет ложных reanchor), на паузе `ctxAnchor = ctxAtPause` (630.232) — совпадает с S2LOG (`micCtx=630.232`), `ct=40.8774` — реальная позиция транспорта на паузе. Значит якорь обновляется тиками и «согласован» с моментом паузы.
- В `PitchCanvas` фильтр `<= now + 0.05` не имеет нижней границы — если кадры голоса есть в `st.voice` и лежат в пределах окна вьюпорта (`inWin`), они должны рисоваться (`paint` по `f0Cents`), как рисовались в скриншоте «после возврата в куплет».
- `presentationMode = 'shared'` требует `voiceReady = pVoice.length > 0`, где `pVoice` — из `live.presentation?.voice ?? live.voice`. `useLivePitchFeed` кладёт в `voice` ровно `st.voice` (из стора).
- `publish()` отклоняется целиком (store остаётся со СТАРЫМ voice/ref) при: (a) `validatePublish` — включая «ref не монотонен по tContent»; (b) `isMonotonic(input.voice)` — строгое возрастание `tContent`. После первого отклонения store не обновляется, а `refBuf`/`voiceBuf` в бридже копятся **до 10 мин** (`BUFFER_MS=600000`) — одна «плохая» пара в уже накопленном массиве может блокировать все последующие публикации до `reanchor`/смены generation!
- В `onMsg` для vocal-энджина (`initFromNode`, analyser-путь) `timestamp` адаптера = `performance.now()/1000 − (lag+0.5)*hop/sr` (это **performance.now**, НЕ часы AudioContext; в то время как mic-роль штампует content-center в часах AudioContext через worklet). Оба потока потом мапятся одним `liveMap` (`ctxAnchor = AudioContext.currentTime`, `transportAnchor = store.currentTime` от HybridClock на `performance.now`). В `liveMap` оба якоря берутся в одном тике стора (сдвиг `δ` = задержка от `transport.currentTime = performance.now()…` до чтения `ctx.currentTime` в колбэке, в норме микросекунды; при тяжёлом синхронном слушателе/GC в цепочке zustand-подписчиков может быть десятки мс).
- `voiceBuf`/`refBuf` хранят кадры разных generation (фильтруются в publish по `f.generation === generation`). Кадры старой генерации остаются в массиве, но отфильтровываются.

**Гипотезы (проверить в коде/по диагностике):**
- **H1 (главная):** публикация отклоняется из-за немонотонности `ref` (или `voice`) — например, из-за скачка `performance.now` vs `AudioContext.currentTime`/`δ` при обновлении якоря между тиками, или из-за смешивания форматов/генераций в `refBuf`; тогда `st.voice` / `st.ref` замирают в самом начале (пусто/1–2 кадра), `presentationMode` уходит в `reference-only`, и оранжевой нет. После `seek` (generation++) старые кадры отфильтровываются → публикация снова проходит → оранжевая появляется (как на скрине 2). При этом в `ref`-части полотна синяя F1-линия рисуется из `_offlineFrames` (F1), поэтому «эталон есть», хотя `st.ref` может быть мёртв.
- **H2:** `presentationMode !== 'shared'` или `d.voice` пуст в `PitchCanvas` (например, `st.voice` реально пуст из-за `isMonotonic` или `publish` не доходит до store) — проверить `__pvizStore.getState()` (мета/ошибки/длины).
- **H3:** кадры в сторе есть, но `PitchCanvas` их не видит: `view`/`inWin`/`now` (например, `now` в канвасе — paуза/сглаженный `clockRef` — уходит вперёд/назад), `fromNow` (`<= now+0.05`), `presentation` vs `voice` (для `shared`), `paint` (пустой `f0Cents`/`veto`/`conf`).
- **H4:** при старте без seek якорь **не там**: проверить, что `clock()` на playing (не на паузе) показывает `transportAnchor ≈ ct`, `ctxAnchor ≈ ctxNow`, и `windowedVoice().maxSec/1000 ≈ ct − ~0.2`; сравнить с `window.__pvizStore.getState().voice` (через `?s702=1` или прокси).
- **H5 (побочно):** HMR/двойной экземпляр бриджа в dev (`?t=…` в логе), сброс/перезапись стора при HMR, `pitchVizPublish.clearTracks()` в `tryStartVocal` при смене tap. Проверить `meta.sessionId`/`stemSha`, `publishedAt`, писателя (`writer:'bridge'`).

## 5. Что просим у 006

1. По коду (`PitchVizBridge.tsx`, `pitchviz.store.ts`, `PitchCanvas.tsx`, `RehearsalRail.tsx`, `useLivePitchFeed.ts`) назвать **наиболее вероятную первопричину** отсутствия оранжевой при живых mic-кадрах и работающем anchorClock (особое внимание: отклонения `pitchVizPublish.publish` → `validatePublish` ref/voice монотонность; смешение часов vocal `performance.now` и mic `AudioContext` в одном `liveMap`; поведение store при reject; presentationMode voiceReady).
2. Если нужна ещё диагностика — сформулировать **одну точную команду в консоль** (минимум полей, без `copy()`/`?s702`-зависимости там, где можно обойтись; учесть, что OWNER может скопировать не тот буфер) и ожидаемые значения-маркеры для каждой гипотезы.
3. Дать **минимальный патч-кандидат** (файл/строки/суть) для устранения самой вероятной причины; НЕ применять (007 → operator по MICRO-PACK).

**Дополнительные файлы/пути:** `team-m/reports/quality-gate/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md`; `team-m/reports/MICRO-PACK-ORANGE-LINE-2026-12-15.md`; `team-m/reports/MICRO-PACK-ORANGE-LINE-TRAIL-2026-12-15.md`; `team-m/reports/MICRO-PACK-ORANGE-LINE-CLOCK-2026-12-15.md`; `team-m/reports/MICRO-PACK-BRIDGE-SEEK-REAL-2026-12-15.md`; `team-m/reports/MICRO-PACK-BRIDGE-TRANSPORT-STATE-2026-12-15.md`; `team-m/reports/007-702_1-REPLY-MIC-RUN-2026-12-15.md`.
