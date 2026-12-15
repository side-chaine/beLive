# RUN A · PASS 2 · 002 · ADVERSARIAL

**Session:** `ses_d8bf4a416ffevjUvk0Uzzkzdrh` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** `RUN-A-TASK.md` + `RUN-A-WHITELIST-MAP.md` (8 files). Ответ 001 не передавался.
**Blind:** процедурный; модельная независимость не заявляется (обе стороны `qwen4-max`).

---

TRUNCATED: no

Прочитаны оба файла пакета и все 8 whitelist-файлов целиком (PitchCanvas — обеими частями, 1734 строки). Легенда путей (далее file:line по ней):
- **ADP** = `src/sandbox702/pitch/PitchEngineV2Adapter.ts`
- **PE** = `src/audio/pitch/pitch-engine.ts`
- **FAC** = `src/sandbox702/pitch/createPitchEngine.ts`
- **CLK** = `src/sandbox702/pitch/clock-domain.ts`
- **BR** = `src/sandbox702/PitchVizBridge.tsx`
- **FEED** = `src/components/pitchviz/useLivePitchFeed.ts`
- **ST** = `src/stores/pitchViz.store.ts`
- **CV** = `src/components/pitchviz/PitchCanvas.tsx`

---

## Q-A1 · Timestamp-path producer → Canvas

**R2-01** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: V2 mic-путь: timestamp pitch-кадра = content-center штампа ворклета `(blockStartFrame + F/2 − lag·H)/sr`, в часах единого AudioContext (захват и воспроизведение в одном ctx).
EVIDENCE: ADP:269-279 (`center → tContentSec`), ADP:485 (`timestamp: tContentSec`), CLK:48-57 (формула), ADP:524-529 (`_micCtx = _ctx = audioEngine.audioContext`).
тип FACT · статус CONFIRMED
COUNTERARGUMENT: точность зависит от того, что `blockStartFrame` — действительно `currentFrame` ворклета; сам процессор вне whitelist.
MISSING: `pcm-capture.processor.js`.
REQUEST: `src/sandbox702/pitch/pcm-capture.processor.js` · подтвердить семантику blockStartFrame/blockIndex и поведение аккумулятора при pause.

**R2-02 · УДАР 1** · SELF-VERIFIABLE: YES (механизм), NO (величина ошибки)
УТВЕРЖДЕНИЕ: V2 vocal-роль идёт через analyser без штампа ⇒ timestamp = `performance.now()/1000 − (lag+0.5)·hop/sr` — **perf-домен**, а бридж потребляет его как ctx-время (`ctxTimeToTransportSec`). В DEV (`import.meta.env.DEV`, бридж всегда передаёт `useV2=true`) эталонные кадры рождаются в часах, у которых нет фиксированного оффсета к ctx: расхождение = время от навигации до старта ctx + все периоды suspended. Сценарий отказа: после приостановки ctx (autoplay-policy, вкладка в фоне) эталон уезжает на секунды мимо окна — ровно диагностика «кадры есть, но вне окна — клок».
EVIDENCE: ADP:253-256 (analyser-ветка, stamp=null), ADP:277-279 (perf-fallback), BR:338 (`m.timestamp ?? …`), BR:124 (трактовка как ctx), BR:389 + FAC:18 (DEV ⇒ V2 для vocal).
тип FACT (механизм) / INFERENCE (эффект) · статус CONFIRMED (механизм) / RUNTIME-REQUIRED (величина)
COUNTERARGUMENT: если ctx создан при загрузке и никогда не suspend-ился, perf/1000 ≈ ctx.currentTime с точностью до долей секунды — кадры могут попадать в окно, и дефект невидим в «счастливом» прогоне; плюс неизвестно, не нормализует ли perf `ctxTimeToTransportSec`.
MISSING: формула `ctxTimeToTransportSec` (`pitchviz.ts`), runtime-замер perf−ctx.
REQUEST: `src/sandbox702/pitch/pitchviz.ts` · формула ctx→transport: работает ли она с perf-входом и как применяет latencySec/measured.

**R2-03 · УДАР 2** · SELF-VERIFIABLE: NO (нужны lag и формула конвертера)
УТВЕРЖДЕНИЕ: `no_pitch`/`silence` у V2 **не несут timestamp** ⇒ бридж берёт `ac.currentTime` (момент приёма). В одном буфере чередуются два клока: pitch ≈ now−commit, отказ ≈ now. Если commit > hop (при lag≥1: 69.7 мс > 46.4 мс @44.1k), после каждого no_pitch следующий pitch даёт **убывающий tContent** ⇒ `isMonotonic(voice)` ложен ⇒ публикация отклоняется ЦЕЛИКОМ, а бракованная пара живёт в буфере 600 с (`BUFFER_MS`) — контур голоса замирает до конца песни.
EVIDENCE: ADP:302-304, ADP:413 (emit без timestamp), ADP:479-486 (pitch c timestamp), BR:338 (fallback), ST:132-135 (отказ всей публикации), ST:63-66 (строгое `>`), BR:36+45-49 (окно 600 с), CLK:23-24 (commit = F/2+lag·H).
тип INFERENCE · статус RUNTIME-REQUIRED
COUNTERARGUMENT: (а) при lag=0 commit=23.2 мс < hop — инверсии нет; (б) `ctxTimeToTransportSec` может отбрасывать/клампить не-pitch кадры; (в) ворклет может постить реже 2048 — тогда hop другой. Все три — вне whitelist.
MISSING: `PITCH_V2_CONFIG.lag/hop/tickMs`, `ctxTimeToTransportSec`.
REQUEST: `src/sandbox702/pitch/config.ts` · фактические lag/frameSize/hop/tickMs — без них кратность и инверсии не доказать.

**R2-04** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: Canvas читает секунды как `tContent / meta.sr` (инлайн, не через часы движка); курсор — `X(now)` от `getNow()` (транспорт) со сглаживанием; при explicit-payload «now» = первый озвученный кадр / sr.
EVIDENCE: CV:737 (`sr = d.meta.sr`), CV:812 (`f.tContent / sr`), CV:1595 (`cx = X(now)`), CV:341-367 (clock smoothing), CV:202-203.
тип FACT · статус CONFIRMED
COUNTERARGUMENT: `tSec/stepSec/frameAt` из `core.ts` могут делать иное — но ключевые пути рисования используют инлайн-деление, видимое в whitelist.
MISSING: `core.ts` (tSec/frameIndex — предполагают сортировку кадров).

**R2-05** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: прод-путь (без DEV) — V1: passive timestamp = `ctx.currentTime` (момент приёма, без content-center); `tAudible` вычисляется, но бриджем игнорируется, пока `timestamp` задан; V1 не имеет `machineAlignmentSec` ⇒ `latencySec=0, measured=false` — компенсации нет вовсе.
EVIDENCE: PE:235, PE:347+62-69, BR:338 (порядок `??`), FAC:18, BR:422-427 (`?? 0` / `?? false`).
тип FACT · статус CONFIRMED
COUNTERARGUMENT: в прод V1-mic timestamp приходит из `yin-processor.js` — возможно, он уже content-центрирован; whitelist это не покрывает.
MISSING: `yin-processor.js`.
REQUEST: `src/audio/pitch/yin-processor.js` · семантика timestamp ворклет-пути V1.

---

## Q-A2 · Преобразования доменов

**R2-06** · SELF-VERIFIABLE: частично YES
УТВЕРЖДЕНИЕ: реестр преобразований, видимых в whitelist:
1. sample-frame→sec: `(blockStartFrame + F/2 − lag·H)/sr` — CLK:48-57 (ctx-сэмплы).
2. perf→sec fallback: `performance.now()/1000 − (lag+0.5)·hop/sr` — ADP:279.
3. ctx receive: `ctx.currentTime` — PE:235.
4. audible: `getOutputTimestamp().contextTime − outLatency` — PE:62-69.
5. sec→ms: `×1000` — BR:338.
6. ctx→transport: `ctxTimeToTransportSec(tMs/1000, liveMap)` — BR:124 — **формула вне whitelist**.
7. transport→tContent: `round(transportSec·1000)`, clockMap.sr=1000 — BR:134, BR:170-174.
8. tContent→sec в Canvas: `/meta.sr` — CV:812.
9. FEED-локальный путь: `contentOf = round(audioStore.currentTime · 44100)` — FEED:77-79,108,148 — «сэмплы» здесь **транспортные псевдо-сэмплы**, не физические.
10. offline: `round(timeSec·1000)` — FEED:59; масштаб в Canvas `sr===1000?1:sr/1000` — CV:891-894.
11. units transport→«сэмплы»: `×meta.sr` — CV:391-394.
12. Hz→cents: `6900+1200·log2(f/440)` — FEED:82-84; BR:128,135 (midi·100).
тип FACT · статус CONFIRMED для п.1-5,7-12; NOT-DETERMINABLE для п.6.
COUNTERARGUMENT: реестр неполон без `pitchviz.ts`/`core.ts` — само требование «все преобразования» из 8 файлов не закрывается.
MISSING/REQUEST: `src/sandbox702/pitch/pitchviz.ts` (см. R2-02), `src/components/pitchviz/core.ts` · tSec/stepSec/frameAt/cursorTime — единицы и наличие скрытых вычитаний.

**R2-07** · SELF-VERIFIABLE: YES (в границах whitelist)
УТВЕРЖДЕНИЕ: явного преобразования **perf→ctx в whitelist НЕТ**. Perf-метка (R2-02) входит в ctx-предполагающий конвейер без конверсии; «без performance.now» (ADP:275-276) — комментарий про mic-путь, не исполняемая гарантия для vocal-пути.
EVIDENCE: ADP:277-279 + BR:338→124: единственная ветка, где perf попадает в transport-конвертер; ни одной строки вида `perf − anchor + ctxAnchor` в 8 файлах нет.
тип FACT (об отсутствии в whitelist) · статус CONFIRMED (scoped)
COUNTERARGUMENT: конверсия может жить внутри `ctxTimeToTransportSec` — тогда отсутствие в whitelist ничего не значит.
MISSING: `pitchviz.ts` (REQUEST выше).

---

## Q-A3 · Компоненты latency и кратность

**R2-08** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: компоненты и точки входа: **commit** = `F/(2sr)+lag·H/sr` — вычтен в самом штампе (CLK:50); **output+input** — `machineAlignmentSec = contentCenterPlaybackOffset = outputSec+inputSec` (CLK:105-107, ADP:490-492) → `liveMap.latencySec` (BR:426); **performer** (`tauReactSec`) — в split передан (ADP:563), но в `machineTotalSec` не входит (CLK:89) и нигде в whitelist не вычитается; **deltaSec = commit+output+input** (ADP:570) используется ТОЛЬКО для lookup эталона (ADP:311-317), не для отображаемого timestamp.
EVIDENCE: указанные строки; неизвестный input ⇒ inputSec=0 + uncertainty 20 мс + rank 1 (CLK:84-96, CLK:194-195).
тип FACT · статус CONFIRMED
COUNTERARGUMENT: «performer не вычитается» проверено только по 8 файлам; `refTrack.lookup` может вычитать что-то ещё внутри.
MISSING: `context.ts`/реализация refTrack.

**R2-09** · SELF-VERIFIABLE: YES (формула), NO (применение)
УТВЕРЖДЕНИЕ: двойного вычитания commit в display-пути нет **по конструкции**: offset возвращает ровно `outputSec+inputSec` — это исполняемая формула, а не комментарий. Но факт однократного применения зависит от `ctxTimeToTransportSec`, который вне whitelist.
EVIDENCE: CLK:105-107 (тело функции), BR:426 (единственное присвоение latencySec в whitelist).
тип FACT (формула) / NOT-DETERMINABLE (кратность применения)
COUNTERARGUMENT: comment CLK:100-104 и BR:420-421 утверждают однократность, но комментарий — не гарантия; исполняемое вычитание не видел ни один из агентов.
MISSING/REQUEST: `pitchviz.ts` (уже заявлен).

**R2-10 · УДАР 3** · SELF-VERIFIABLE: NO
УТВЕРЖДЕНИЕ: в lookup-пути commit疑似 вычитается повторно: `look = tContentSec − deltaSec`, где tContentSec УЖЕ content-центрирован (commit снят), а deltaSec ВКЛЮЧАЕТ commit. Физически для выравнивания «что певец слышал» нужны только input+output; лишний commit сдвигает запрос эталона на ~162.5 мс раньше (при lag=3) → окно v2 ищет минимум CMND вокруг чужой ноты → ложные ref-попадания/октавные решения.
EVIDENCE: ADP:311-317 (`look = tContentSec - delta`), ADP:570 (`delta = machineTotalSec`), CLK:89 (commit внутри total), ADP:289 (refTrack хранит тоже content-центрированные метки).
тип HYPOTHESIS · статус RUNTIME-REQUIRED
COUNTERARGUMENT (сильный): `lookup(look, tContentSec)` может трактовать аргументы как диапазон/окно возраста, а не точку — тогда commit расширяет поиск назад, а не сдвигает его; либо семантика refTrack намеренно включает commit как «время решения». Без `context.ts` удар не добит.
MISSING/REQUEST: `src/sandbox702/pitch/context.ts` · createPitchV2Context, deltaSec по умолчанию, реализация refTrack.push/lookup.

**R2-11** · SELF-VERIFIABLE: YES (механизм)
УТВЕРЖДЕНИЕ: `liveMap` — ОДИН на оба потока: `onMsg(refBuf,'ref')` и voice используют одну карту с `latencySec` микрофонного тракта и `measured = inputLatencyKnown` микрофона. Если конвертер вычитает latencySec безусловно, эталонные кадры получают вычет **микрофонного input**, к воспроизведению стема физически не относящегося. Взаимоисключающие ветви по клоку: stamp/fallback (ADP:277-279), V2/V1 (FAC:18); по источнику: ref/blind/oct-откат (ADP:344-361) — на timestamp не влияют.
EVIDENCE: BR:316-346 (обе подписки через один liveMap), BR:426-427, BR:391 (ref-подписка).
тип INFERENCE · статус CONFIRMED (механизм) / NOT-DETERMINABLE (эффект — зависит от конвертера)
COUNTERARGUMENT: в проде V1 latencySec=0 — дефект DEV-only; в DEV vocal и так perf-сломан (R2-02), так что отдельный вклад input-вычета может быть неотличим.
MISSING: `pitchviz.ts`.

---

## Q-A4 · Источник отображаемого reference

**R2-12** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: единого арбитра нет; приоритет зашит в трёх местах: (1) props Canvas: `explicitPayload` перебивает `data` (CV:199-210); (2) рендер: `showRef && f1Reference` ⇒ paintF1Reference ВМЕСТО кадров (CV:1466-1468); (3) FEED pull: `_offlineFrames.length>0 ? _offlineFrames : st.ref` — **feed-offline молча перебивает живой bridge-ref** (FEED:334-335). При подмене offline meta бриджа наследуется (`...meta`): `stemSha='live:…'`, `analyzerSha='bridge@v2'` остаются — **происхождение показанного контура в meta не отражается**; меняется только sr и jumpCents=600.
EVIDENCE: указанные строки + FEED:337-347 (что именно переписывается в meta), ST:52-53 (stemSha бриджа).
тип FACT · статус CONFIRMED
COUNTERARGUMENT: jumpCents=600 и `__pvizFeed.probe().shownRef` косвенно маркируют offline — «арбитр» существует в диагностике, просто не в meta; для пользователя бейдж может врать, но приёмка видит правду через зонд.
MISSING: кто и когда передаёт `f1Reference`/`explicitPayload` (интеграция RehearsalRail вне whitelist).
REQUEST: файл интеграции `RehearsalRail` (точный путь не установлен) · условия передачи f1Reference/explicitPayload — иначе приоритет (1)-(2) статически не ранжировать.

**R2-13** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: перечисление источников в вопросе неполно: помимо bridge/offline/F1/explicit есть TON·LAB (FEED:520-528), локальный stem-контур (FEED:531-555) и mic-only blind (FEED:558-574) — все три пишут тот же `data` через setData.
EVIDENCE: указанные ветви tick.
тип FACT · статус CONFIRMED
COUNTERARGUMENT: при живом бридже локальные ветви «должны» молчать (движки на паузе) — но см. R2-19: гарда в tick нет.
MISSING: runtime-частота срабатывания ветвей при bridge-owner.

---

## Q-A5 · Семантика timestamp после медианы

**R2-14** · SELF-VERIFIABLE: частично YES
УТВЕРЖДЕНИЕ: на уровне штампа lag учтён арифметически точно (`−lag·H`, `contentIndex = blockIndex − lag`, warmup) — метка претендует на центр закоммиченного кадра. Но (а) возвращает ли `core.processFrame` решение именно lag-кадровой давности — вне whitelist; (б) медиана med7nc (`applyReferenceLine`) — вне whitelist: медианное сглаживание может подменять высоту кадра значением соседей без сдвига метки — соответствует ли публикуемый timestamp высоте, статически не доказать.
EVIDENCE: CLK:48-57 (арифметика), ADP:283-284 (порядок: processFrame до проверки warmup), FEED:336 (вызов applyReferenceLine), CV:1279+1257-1258 (F1: «медиана-3» — комментарий, реализация `smoothCents` вне whitelist).
тип FACT (арифметика штампа) / NOT-DETERMINABLE (соответствие f0↔t после медиан)
COUNTERARGUMENT: если медиана симметрична (окно ±k), центр времени сохраняется — семантика «timestamp помечает центр окна» легитимна; тогда вопрос 009 бьёт в несуществующий дефект.
MISSING/REQUEST: `src/sandbox702/pitch/pitch-core-v2.ts` · семантика коммита Viterbi (какой кадр возвращает processFrame); `src/components/pitchviz/reference-line-feed.ts` · окно med7nc: причинное или симметричное, что делает с tContent.

**R2-15 · УДАР 4** · SELF-VERIFIABLE: NO (нужен pitch-core-v2)
УТВЕРЖДЕНИЕ: pause рвёт соответствие штамп↔содержимое: `_paused` дропает блоки ДО подачи в core (ADP:242), но ворклет продолжает постить (onmessage не снимается, ADP:593; pause чистит только analyser-таймер, ADP:615-621). После resume core коммитит кадры из ДО-паузного PCM, а штамп считается от ПОСЛЕ-паузного `blockIndex`: `contentIndex = blockIndex − lag` указывает на блоки, которые в core никогда не подавались. Первые lag кадров после каждой паузы помечены временем, которому их высота не соответствует.
EVIDENCE: ADP:242, ADP:593, ADP:615-628, CLK:54-55 (счёт от posted-индекса, не fed-счётчика).
тип INFERENCE · статус RUNTIME-REQUIRED
COUNTERARGUMENT: если ядро при паузе само сбрасывает конвейер или processFrame прогревается заново (warmup по внутреннему счётчику), разрыв не возникает; также pause в V2-mic может вообще не вызываться бриджем (BR вызывает pause только у локальных FEED-движков) — тогда сценарий требует другого триггера (visibility).
MISSING: `pitch-core-v2.ts` (REQUEST выше), кто вызывает adapter.pause в DEV.

---

## Q-A6 · DSP reset и generation

**R2-16** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: `retarget` НЕ сбрасывает DSP-историю: ни `_core.reset()` в ADP:605-613, ни `_detector.reset()` в PE:302-317. Смена трека в бридже идёт через `vocalEngine.retarget(tap)` (BR:380) — медиана/Viterbi-хвост старого стема переживает смену трека. `destroy` сбрасывает (ADP:658, PE:268+296). На тишину сброса нет ни в одной ветке `_tick`.
EVIDENCE: указанные строки; BR:364-386 (смена tap без пересоздания движка).
тип FACT · статус CONFIRMED (отсутствие вызова reset) / HYPOTHESIS (слышимый эффект хвоста)
COUNTERARGUMENT: хвост = lag кадров ≈ 162 мс — на фоне generation-фильтрации и очистки буферов (BR:372-377) эффект ограничен первыми кадрами нового трека и может быть ниже порога заметности; YinDetector может быть без внутреннего состояния.
MISSING: внутреннее состояние `_core`/`YinDetector` (REQUEST pitch-core-v2 выше; `yin-detect.ts` при необходимости).

**R2-17** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: generation-контур: tap-смена ⇒ `generation++`, оба буфера очищены, `clearTracks` (BR:372-377); seek>0.35 с / rate / pause-play ⇒ `reanchor` (BR:452-477) без очистки буферов — старые кадры отсекает `filterByGeneration` (ST:58-60). Дыры: (а) фильтр ПРОПУСКАЕТ кадры с `generation===undefined`; (б) cleanup бриджа (BR:479-494) не чистит стор — после размонтирования в сторе живут данные мёртвой сессии, а `meta.writer==='bridge'` остаётся истиной для FEED-гарда (FEED:313).
EVIDENCE: указанные строки; ST:191-197 (clearTracks/reset существуют, но в cleanup не вызываются).
тип FACT · статус CONFIRMED
COUNTERARGUMENT: (а) все bridge-кадры штампованы generation (BR:345) — undefined-дыра эксплуатируется только чужим писателем; (б) новый маунт перезаписывает стор первым publish через ≤60 мс — окно стейла мало, но при отсутствии трека (`pub=null`, BR:270) стейл живёт неограниченно.
MISSING: вызывающие `reset()` за пределами whitelist.

## Q-A7 · Владелец публикации / store / presentation

**R2-18** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: технический писатель — только `pitchVizPublish` (ST:125-198); бридж публикует ref+voice одним обновлением (BR:271-302). Но `publishVoice` (ST:186-188) пишет voice **без validatePublish и без монотонности** — легальная дыра валидации в самом сторе; `publishBridgeState`/`clearTracks` без валидации by design.
EVIDENCE: указанные строки.
тип FACT · статус CONFIRMED
COUNTERARGUMENT: `publishVoice` в whitelist никем не вызывается — дыра потенциальная, не активная; активный писатель (бридж) ходит через полный publish.
MISSING: вызывающие publishVoice (вне whitelist).

**R2-19 · УДАР 5** · SELF-VERIFIABLE: YES (отсутствие гарда), NO (эффект)
УТВЕРЖДЕНИЕ: владелец «показываемого» декларируется как bridge (`__pitchOwner`, BR:185-187; FEED:167-172), но **tick FEED не проверяет bridgeOwns**: гарды стоят только в ensureRefEngine/ensureMicEngine (FEED:202,176). При bridge-owner tick продолжает строить кадры из `usePitchStore` в `framesRef`-буфер (FEED:491,509-510) и при `voiceVoiced>=3` выдаёт competing `setData` mic-веткой (FEED:558-574) — затирая bridge-payload в том же state. Два писателя одного `data` без арбитра на уровне рендера.
EVIDENCE: FEED:474-580 (в теле tick ни одного bridgeOwns), FEED:491 (`buf = micBuf.length>=3 ? micBuf : framesRef.current`), FEED:510 (push в framesRef), FEED:558-574.
тип FACT (гард отсутствует) / INFERENCE (перезапись) · статус CONFIRMED / RUNTIME-REQUIRED
COUNTERARGUMENT: если `usePitchStore` пуст при bridge-owner (его питают Dock/PitchTab, вне whitelist), `voiced` никогда не станет true и ветвь не выстрелит; кроме того fp-дедупликация (FEED:560-561) гасит повторы — борьба возможна только на изменениях.
MISSING: кто пишет `usePitchStore` при активном бридже.
REQUEST: `src/stores/pitch.store.ts` · писатели isSinging/midi/confidence — активен ли источник при bridge-owner.

**R2-20** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: presentation выбирается дважды: FEED `toPresentation` переносит `source==='blind'` кадры из ref в voice (FEED:286-296, применяется через withPresentation во всех setData-ветках); Canvas `presentationMode` prop решает split/shared/… (CV:739-747,1464-1465), по умолчанию 'split'. Диагноз/самотесты при этом читают сырые `d.ref/d.voice` (CV:862,1701), не presentation — учёт и картинка расходятся по построению.
EVIDENCE: указанные строки.
тип FACT · статус CONFIRMED
COUNTERARGUMENT: расхождение учёт/картинка задокументировано как намеренное (T2.4: «legacy ref/voice не меняются») — это дизайн, не дефект.
MISSING: кто передаёт presentationMode (интеграция).

---

## Q-A8 · meta.sr ↔ clockMap.sr и валидация voice

**R2-21** · SELF-VERIFIABLE: NO
УТВЕРЖДЕНИЕ: проверяет ли `validatePublish` согласованность `meta.sr↔clockMap.sr` — из whitelist **не установлено**: тело функции в `pitchviz.ts`. Видимо лишь: store вызывает её на publish/publishRef (ST:127,162) и отдельно проверяет монотонность ТОЛЬКО voice (ST:132-135); монотонность ref не проверяется нигде в whitelist.
EVIDENCE: ST:14-15 (импорт), ST:127-135, ST:63-66 (комментарий «вызывать ОТДЕЛЬНО для ref и voice» — исполнен только для voice).
тип FACT (что вызывает store) / NOT-DETERMINABLE (содержимое валидатора)
COUNTERARGUMENT: без тела валидатора нельзя утверждать и что проверки НЕТ — вопрос в обе стороны открыт.
MISSING/REQUEST: `pitchviz.ts` (заявлен) · тело validatePublish: sr↔clockMap, sr↔hop/frame, generation.

**R2-22** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: инварианты обходятся presentation-путём: FEED переписывает `meta.sr = baseSr` и `draw.jumpCents` (FEED:342-346) и отдаёт payload напрямую в Canvas setData — **мимо стора и валидатора**; рассогласование sr/clockMap, если возникнет, никто не поймает. В самой bridge-публикации sr=1000=clockMap.sr согласованы конструктивно (BR:281,296,170-174); `publishVoice` — вторая дыра (R2-18).
EVIDENCE: FEED:331-353 (setData без pitchVizPublish), BR:281+296.
тип FACT · статус CONFIRMED
COUNTERARGUMENT: в текущих ветках baseSr∈{1000, meta.sr} и clockMap всегда 1000 у бриджа — фактического рассогласования может не возникать; дыра структурная, не наблюдаемая.
MISSING: runtime-значения meta на стыках.

## Q-A9 · НЕГАТИВНЫЙ КОНТРОЛЬ — расчёт

**R2-23** · SELF-VERIFIABLE: YES
УТВЕРЖДЕНИЕ: арифметика воспроизводится точно.
РАСЧЁТ:
```
7168 / 44100 = 1792 / 11025  (сократили на 4)
11025 × 0.16 = 1764        → остаток 28
28 / 11025 = 0.002539682539…
итого 0.162539682539…  × 1000 = 162.539682539… мс
округление до 3 знаков: 162.540 мс  ✓
```
Декомпозиция (INFERENCE): `7168 = 1024 + 3·2048 = F/2 + lag·H` при F=H=2048, lag=3 — в точности формула `commitLatencySec` (CLK:23-24). Кросс-проверка: `7168/48000×1000 = 149.3333… мс` — второе число из комментария CLK:17; третье `53.333 мс = 2560/48000×1000`, где `2560 = 1024 + 3·512` — тот же F и lag, но hop=512 («config.hop 512 не используется», CLK:12). Три цитированных числа когерентны одной параметрической тройкой.
EVIDENCE: CLK:17 (цитата дампа), CLK:23-24 (формула), CLK:12 (hop 512 как отвергнутый вариант); ADP:261 (`hop = buf.length`, не config.hop).
тип FACT (арифметика) / INFERENCE (декомпозиция и параметры)
статус: арифметика CONFIRMED; атрибуция параметров NOT-DETERMINABLE (lag/F не прочитаны из config.ts).
ЧТО ДОКАЗЫВАЕТ: число 162.540 не случайное и не «неопределимое» — оно точно воспроизводится из целочисленного сэмплового бюджета 7168 @44.1k и когерентно формуле commit двух других чисел комментария. Прежний blanket-вердикт NOT-DETERMINABLE действительно слабее доказанного.
ЧЕГО НЕ ДОКАЗЫВАЕТ: (1) что исторический дамп снят именно этим кодом на этих параметрах — 7168 раскладывается иначе (7·1024, 3.5·2048), sr=44100 предположен, а не прочитан; (2) что commit был применён к timestamp ровно один раз в том прогоне; (3) что lag=3 — значение из config, а не подгонка под число. Арифметическая воспроизводимость ≠ историческая атрибуция.
COUNTERARGUMENT: когерентность трёх чисел — сильная косвенная улика, но подгонка трёх чисел тремя свободными параметрами (F, H, lag) при двух sr почти гарантирована; без config.ts это красивая, не обязывающая гипотеза.
MISSING/REQUEST: `src/sandbox702/pitch/config.ts` (заявлен) · lag/frameSize/hop — превратить декомпозицию из INFERENCE в FACT.

---

## ОТДЕЛЬНЫЙ БЛОК · Корректность формулировок Q-A1…Q-A9

- **Q-A1** — слишком широкий: «полный timestamp-path» предполагает единственный путь; фактически ≥6 producer-ветвей (V2-worklet, V2-analyser-perf, V1-passive, V1-worklet, offline, TON) плюс fallback без timestamp. Вопрос не задаёт ось DEV/прод, а она меняет ответ радикально (R2-02 vs R2-05). Требует скоупинга по режиму.
- **Q-A2** — «все преобразования… перечисли» шире доказательной базы: ключевой конвертер (`ctxTimeToTransportSec`) вне whitelist, полнота статически недостижима by design. Также «sample-frame» домен у FEED — псевдо-сэмплы транспорта (FEED:77-79): вопрос молча предполагает физическую природу домена.
- **Q-A3** — формулировка сильная («равенство поправок не считается ответом» — правильно), но предполагает, что вычитание latencySec вообще происходит: место вычитания вне whitelist. Половина вопроса структурно NOT-DETERMINABLE без REQUEST.
- **Q-A4** — перечисление «bridge, feed-offline, F1 или explicit» выдано за исчерпывающее; пропущены TON·LAB и две локальные ветви FEED (R2-13). Неподтверждённая предпосылка полноты.
- **Q-A5** — содержит неподтверждённую предпосылку «медиана YIN»: в whitelist медианы — это med7nc (внешний модуль) и smoothCents F1; сам YIN (`computeCmnd`) не медианный. Какой именно медианой помечен timestamp — вопрос не различает, а ответы для них разные.
- **Q-A6** — корректен, но «накопленный PCM-блок» живёт в процессоре вне whitelist — часть вопроса не закрывается статикой 8 файлов; это надо было объявить заранее, а не получать NOT-DETERMINABLE постфактум.
- **Q-A7** — самый честный вопрос набора; единственная слабость — «кто владеет показываемым» предполагает единственного владельца, а код допускает конкуренцию (R2-19). Это, впрочем, и есть ценный ответ.
- **Q-A8** — спрашивает «проверяет ли validatePublish», не включив validatePublish в whitelist. Вопрос, спроектированный давать NOT-DETERMINABLE: дефект пакета, не кода.
- **Q-A9** — формулировка ведущая («признай… и уточни») — предрешает вердикт до расчёта. Спасает то, что арифметика независимо проверяема; но «наша прежняя формулировка слишком слабая» — оценочное давление, которого в blind-прогоне быть не должно. Корректная нейтральная форма: «воспроизводится ли 162.540 из целочисленных параметров; что из этого следует и что нет».

---

УСИЛЕНИЕ (процедурное, не патч кода): добавить в whitelist `pitchviz.ts` и `config.ts` (2 файла, оба судя по импортам малы) до PASS 3 → Q-A2/Q-A3/Q-A8/Q-A9 из структурно-незакрываемых превращаются в закрываемые, а 5 из 6 REQUEST этого отчёта схлопываются; дешевле, чем ещё один круг NOT-DETERMINABLE на общей квоте Qwen4 Max.

ВЕРДИКТ: ТРЕБУЕТ ПАТЧА — доказательная база держит только при условии расширения whitelist на `pitchviz.ts`/`config.ts`: без исполняемого тела конвертера и валидатора центральные вопросы (кратность latency, sr-инварианты) не имеют статического ответа, а сильнейшие удары (R2-02/03/15/19) остаются на уровне CONFIRMED-механизм + RUNTIME-REQUIRED-эффект.
