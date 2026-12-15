# RUN A · PASS 1 · 001 · STATIC SUPPLEMENT

**Session:** `ses_d8bf78fb4ffez3Nvp4QY43KwzE` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** `RUN-A-TASK.md` + `RUN-A-WHITELIST-MAP.md` (8 files, 8/8 SAFE)
**Blind:** PASS 2 (002) не получал этот ответ; артефакт записан только после завершения PASS 2.

---

TRUNCATED: no

Формат-конфликт: канон 001 «≤40 строк» vs диспатч Run A (9 вопросов × 8 полей). Task §8 сам предвидит это (F-19) и требует полноту с TRUNCATED-статусом — следую диспатчу, ответ плотный. Расхождение с диспатчем по сути задачи: нет. Прочитаны оба файла пакета и все 8 whitelist-файлов целиком; вне whitelist ничего не открывал.

---

## Q-A1 · timestamp-path producer → Canvas

**A1.1** · Mic-V2 timestamp рождается в домене sample-frame ctx: `s = blockStartFrame + F/2 − lag·H`, `sec = s/sr`, публикуется без изменений.
SELF-VERIFIABLE: YES · EVIDENCE: `PitchEngineV2Adapter.ts:269-279,485` (stamp→center→`timestamp: tContentSec`); `clock-domain.ts:48-56` (формула центра). Тип FACT · CONFIRMED.
COUNTERARGUMENT: семантика `blockStartFrame` (первый квант блока) задана ворклетом `pcm-capture.processor.js` — вне whitelist; если штамп неверен, формула верна на бумаге. MISSING: сам ворклет.
REQUEST: `src/sandbox702/pitch/pcm-capture.processor.js` · доказать origin `blockStartFrame/currentFrameAtPost`.

**A1.2** · Vocal-V2 (analyser, без штампа) timestamp = `performance.now()/1000 − (lag+0.5)·hop/sr` — **perf-домен**, не ctx.
SELF-VERIFIABLE: YES · EVIDENCE: `PitchEngineV2Adapter.ts:254-256` (analyser-ветвь без stamp), `:277-279` (fallback), `:299` (`timestamp: tContentSec`); vocal создаётся через `initFromNode` (`PitchVizBridge.tsx:389-392`). Тип FACT · CONFIRMED.
COUNTERARGUMENT: комментарий `:275-276` «без performance.now» относится только к mic-пути — не исполняемая гарантия для vocal. MISSING: значения lag/hop (`config.ts`).

**A1.3** · Canvas читает `tContent/meta.sr`; bridge конвертирует `m.timestamp ?? m.tAudible ?? ac.currentTime` → `ctxTimeToTransportSec` → `round(transportSec·1000)`, sr=1000.
SELF-VERIFIABLE: YES (цепочка до границы формулы) · EVIDENCE: `PitchVizBridge.tsx:338,124,134,281,296`; `PitchCanvas.tsx:737,811-812` (`f.tContent/sr`); legacy-штамп `pitch-engine.ts:235` (`ctx.currentTime`), `:347` (`tAudible`). Тип FACT · CONFIRMED.
COUNTERARGUMENT: сама формула `ctxTimeToTransportSec` вне whitelist — конечный смысл якоря не доказан. REQUEST: `src/sandbox702/pitch/pitchviz.ts` · `ctxTimeToTransportSec/buildLiveClockMap`.

**A1.4** · Perf-доменный vocal-timestamp подставляется в ctx-якорную карту (`liveMap.ctxAnchor = ac.currentTime`) — смешение доменов perf≠ctx на эталонной дорожке.
SELF-VERIFIABLE: NO · EVIDENCE: `PitchVizBridge.tsx:406-407,454-455` (якорь в ctx) + A1.2. Тип INFERENCE · NOT-DETERMINABLE (величина сдвига = timeOrigin-разница, runtime).
COUNTERARGUMENT: если ctx создан почти на загрузке страницы, расхождение мало; формула конвертации может содержать поправку. MISSING: `pitchviz.ts`, runtime-замер.

## Q-A2 · преобразования доменов

**A2.1** · Реестр (все формулы из whitelist):
1. sample→ctx-sec: `s/sr` — `clock-domain.ts:53`.
2. perf→«content»: `perf/1000 − (lag+0.5)·hop/sr` — `Adapter:279` (вычитание длительности, домен остаётся perf).
3. ctx→transport: `ctxTimeToTransportSec(tMs/1000, cm)` — `Bridge:124` (формула вне whitelist).
4. transport-sec→tContent-ms: `round(t·1000)` — `Bridge:134`; обратно `tContent/1000` — `LIVE_CLOCK:170-174`.
5. transport→samples@44100: `round(t·44100)` — `useLivePitchFeed.ts:77-79,29-30`.
6. ctx→audible: `getOutputTimestamp().contextTime − L_s` — `pitch-engine.ts:62-69`.
7. tContent→sec в Canvas: `/meta.sr` — `PitchCanvas.tsx:737,812`.
8. offline-ms→база payload: `scale = sr===1000 ? 1 : sr/1000` — `PitchCanvas.tsx:891-894`; `baseSr = offline?1000:meta.sr` — `feed:334-336`.
9. sec→ms в V3: `tContentSec·1000` — `Adapter:430`.
SELF-VERIFIABLE: YES · Тип FACT · CONFIRMED.
**A2.2** · Преобразования **perf→ctx в whitelist нет ни одного**; переход 2→3 молча предполагает perf≈ctx.
SELF-VERIFIABLE: YES (негативный поиск по 8 файлам) · Тип FACT · CONFIRMED.
COUNTERARGUMENT: конвертация может жить в `pitchviz.ts`/`context.ts`. MISSING: оба файла. REQUEST: `src/sandbox702/pitch/context.ts` · RefTrack/часы.

## Q-A3 · компоненты latency и кратность

**A3.1** · Компоненты: `commit = F/(2sr) + lag·H/sr` (`clock-domain.ts:18-25`); `machineTotal = commit+output+input` (`:89`); `performer` не вычитается никогда (`:66,75,86-87` — вне суммы). Точки применения: (a) commit внутри штампа `−lag·H, +F/2` (`:50`); (b) fallback вычитает `(lag+0.5)·hop/sr` ≡ commit при hop=F (`Adapter:279`); (c) `deltaSec = machineTotal` только для lookup эталона: `look = tContent − Δ` (`Adapter:311-317,570`); (d) показ: `latencySec = output+input` (`Adapter:490-492`, `clock-domain.ts:105-107`, `Bridge:426`) — один liveMap на обе дорожки (`Bridge:339-342`).
SELF-VERIFIABLE: YES · Тип FACT · CONFIRMED.
COUNTERARGUMENT: пункт (d) — вычитание внутри `ctxTimeToTransportSec` не видно; «применяется» пока по контракту комментария. MISSING: `pitchviz.ts`.

**A3.2** · Подозрение на двойной commit в lookup: refTrack хранит уже content-center метки (`Adapter:289`), mic ищет по `tContent − machineTotal`, т.е. снимает commit повторно относительно базы, где он уже учтён → пере-сдвиг ~commit (149.333 мс @48k).
SELF-VERIFIABLE: NO · EVIDENCE: `Adapter:289,311-317,570` + `clock-domain.ts:100-104` (предупреждение о двойной компенсации относится к мосту, не к lookup). Тип INFERENCE · NOT-DETERMINABLE.
COUNTERARGUMENT: `lookup(look, tContentSec)` — второй аргумент может ренормировать; домены vocal(perf)/mic(ctx) различаются, и «двойной» commit может маскироваться доменным сдвигом. REQUEST: `src/sandbox702/pitch/context.ts` · семантика `RefTrack.lookup/push`.

**A3.3** · Показной `latencySec` включает mic-input, но применяется и к ref-дорожке (внутренний тап, input-плеча нет) → ref сдвигается на inputSec лишне.
SELF-VERIFIABLE: NO · EVIDENCE: `Bridge:426,339-342` (один liveMap для ref и voice). Тип INFERENCE · NOT-DETERMINABLE.
COUNTERARGUMENT: при `inputKnown=false` inputSec=0 (`clock-domain.ts:84-85`) — в частом случае эффект нулевой. MISSING: формула конвертации.

**A3.4** · Взаимоисключающие ветви: V2/legacy (`createPitchEngine.ts:18`, DEV-гейт); stamp/fallback (`Adapter:269-279`); bridge/local-движки (`feed:167-176,176,202`); offline/live-база (`feed:334`). SELF-VERIFIABLE: YES · FACT · CONFIRMED.

## Q-A4 · источник отображаемого reference

**A4.1** · Приоритет в feed-pull: `_offlineFrames.length>0 ? _offlineFrames : st.ref` — **offline побеждает bridge**; затем `applyReferenceLine` (med7nc). В Canvas F1-проп перебивает ref-слой; explicitPayload перебивает data. Локальный tick: TON·LAB > stem > mic-only.
SELF-VERIFIABLE: YES · EVIDENCE: `useLivePitchFeed.ts:334-336,520-574,536`; `PitchCanvas.tsx:1466-1468` (`showRef && f1Reference → paintF1Reference`), `:198-210`. Тип FACT · CONFIRMED.
COUNTERARGUMENT: единого арбитра-объекта нет — решение размазано (feed-тернарник + пропсы Canvas); кто передаёт `f1Reference/explicitPayload` (RehearsalRail) — вне whitelist. MISSING: монтажный файл. REQUEST: файл монтажа PitchCanvas (RehearsalRail; точный путь не установлен) · арбитр F1/explicit.

## Q-A5 · timestamp после медианы YIN

**A5.1** · Публикуемый timestamp = центр кадра, закоммиченного Viterbi (`blockStart+F/2−lag·H`), а f0 берётся из `coreFrame = processFrame(buf)` текущего блока — соответствие метки высоте зависит от внутреннего лага ядра.
SELF-VERIFIABLE: NO · EVIDENCE: `Adapter:283,287-299`; `clock-domain.ts:45` («центр того кадра, который Viterbi закоммитил» — комментарий). Тип INFERENCE · NOT-DETERMINABLE.
COUNTERARGUMENT: если `processFrame` сам возвращает закоммиченный (задержанный) кадр, метка корректна by design. REQUEST: `src/sandbox702/pitch/pitch-core-v2.ts` · лаг commit в processFrame.
**A5.2** · Медиана med7nc выполняется в `applyReferenceLine` — вне whitelist; утверждение «возвращает те же времена» (`feed:332-333`) — комментарий, не гарантия. SELF-VERIFIABLE: NO · Тип FACT (о расположении) · RUNTIME-REQUIRED/NOT-DETERMINABLE по семантике. REQUEST: `src/components/pitchviz/reference-line-feed.ts` · сдвигает ли медиана tContent.

## Q-A6 · reset и generation

**A6.1** · Смена трека: bridge чистит буферы, `generation++`, `clearTracks`, но движок лишь `retarget` — а `retarget` **не сбрасывает `_core`** (reset только в `destroy`). История V2-ядра переживает смену трека.
SELF-VERIFIABLE: YES · EVIDENCE: `PitchVizBridge.tsx:372-380`; `Adapter:605-613` (retarget без reset), `:658` (`_core.reset()` в destroy). Тип FACT · CONFIRMED (отсутствие вызова); наличие истории в ядре — MISSING (`pitch-core-v2.ts`).
COUNTERARGUMENT: ядро может быть stateless между кадрами — тогда отсутствие reset безвредно.
**A6.2** · Legacy: `retarget` не сбрасывает `_detector` (`pitch-engine.ts:302-317`); destroy сбрасывает (`:268,296`). FACT · CONFIRMED. SELF-VERIFIABLE: YES.
**A6.3** · Seek/pause/rate: `reanchor` — generation++ и переякорь **без чистки буферов**; старые кадры отсекаются фильтром при публикации. Тишина: reset нет, `pause` лишь глушит `_tick`.
SELF-VERIFIABLE: YES · EVIDENCE: `Bridge:452-459,461-477`; `store:58-60`; `Adapter:242,615-621`. Тип FACT · CONFIRMED.
COUNTERARGUMENT: PCM-аккумулятор ворклета при паузе/новой сессии не виден. REQUEST: `pcm-capture.processor.js` · сброс аккумулятора/счётчика блоков. `store.reset()` (`:195-197`) вызывающих в whitelist нет.

## Q-A7 · владелец публикации / store / presentation

**A7.1** · Технический писатель — только `pitchVizPublish`; владение декларировано `window.__pitchOwner='bridge'`, feed уважает флаг и meta.writer.
SELF-VERIFIABLE: YES · EVIDENCE: `store:125-198`; `Bridge:185-187`; `feed:167-176,313`. Тип FACT · CONFIRMED.
**A7.2** · Дыра валидации: `publishVoice` пишет voice **без validatePublish и без монотонности** (в отличие от `publish`); `publishBridgeState` обходит валидацию намеренно.
SELF-VERIFIABLE: YES · EVIDENCE: `store:186-188` против `:127-135`; `:182-184`. Тип FACT · CONFIRMED.
COUNTERARGUMENT: вызывающих `publishVoice` в whitelist нет — дыра может быть неактивной. MISSING: grep вызовов вне whitelist.
**A7.3** · Показываемым содержимым владеет feed (`setData`: offline-приоритет, `withPresentation`); presentation выбирает Canvas-проп `presentationMode` (default 'split'), blind-кадры переезжают ref→voice в `toPresentation`. Canvas в сторы не пишет (прямое чтение `usePitchVizStore` только для A8-сырья).
SELF-VERIFIABLE: YES · EVIDENCE: `feed:286-301,334-353`; `PitchCanvas.tsx:735-739,862`. Тип FACT · CONFIRMED.

## Q-A8 · meta.sr ↔ clockMap.sr и валидация voice

**A8.1** · В whitelist доказуемо: `publish` = validatePublish + строгая монотонность voice (`>`); `publishRef` — только validatePublish (монотонность ref не проверяется); `publishVoice` — ничего. Bridge публикует sr=1000 и clockMap.sr=1000 согласованно; offline-подмена sr=1000 совпадает с LIVE_CLOCK.
SELF-VERIFIABLE: YES · EVIDENCE: `store:127-135,159-175,186-188,63-65`; `Bridge:281,296,170-174`; `feed:335,342`. Тип FACT · CONFIRMED.
**A8.2** · Проверяет ли **сам `validatePublish`** инвариант sr↔clockMap.sr и voice — не определимо: реализация в `pitchviz.ts`, вне whitelist.
SELF-VERIFIABLE: NO · Тип FACT (о границе знания) · NOT-DETERMINABLE. REQUEST: `src/sandbox702/pitch/pitchviz.ts` · тело validatePublish.
COUNTERARGUMENT: округление до мс (`Bridge:134`) + строгое `>` может валить всю публикацию при коллизии кадров — проверка есть, но грубая. MISSING: tickMs (`config.ts`).

## Q-A9 · негативный контроль · арифметика

**A9.1** · Расчёт вручную: `7168 / 44100 = 0.1625396825396825…` (44100 × 0.16254 = 7168.014 ⇒ доля чуть меньше 0.16254); `× 1000 = 162.5396825396825… мс` ⇒ округление до 3 знаков = **162.540 мс**. Разложение: `7168 = 1024 + 3·2048 = F/2 + lag·H` при F=H=2048, lag=3 — в точности `commitLatencySec` (`clock-domain.ts:23-24`). Кросс-проверка комментария `clock-domain.ts:17`: `7168/48000×1000 = 149.333…` ✓; `2560/48000×1000 = 53.333…` где `2560 = 1024 + 3·512` (вариант config.hop=512) ✓.
SELF-VERIFIABLE: YES (арифметика) / NO (параметры) · EVIDENCE: `clock-domain.ts:17-25` — формула и заявленные дампом числа. Тип FACT · **CONFIRMED: арифметическая воспроизводимость** 162.540 мс из commit-формулы при sr=44100, F=H=2048, lag=3.
**Что НЕ доказывает:** историческую атрибуцию конкретного дампа — (1) lag=3 и F=2048 взяты из комментария/предположения, `config.ts` вне whitelist; (2) sr=44100 предположен, не измерен; (3) число 7168 достижимо и другими разложениями/путями (например, чистый analyser-fallback `(lag+0.5)·hop`); (4) самого дампа в whitelist нет. Атрибуция: NOT-DETERMINABLE.
COUNTERARGUMENT: совпадение всех трёх чисел комментария (149.333/162.540/53.333) с одной формулой при двух sr — сильная косвенная улика, но не первичное доказательство. REQUEST: `src/sandbox702/pitch/config.ts` · lag/frameSize/hop; `src/sandbox702/pitch/r1-live-dump.ts` · происхождение дампа.

---

## Плохо поставленные вопросы (не заменяет ответы)

- **Q-A8** — худший: спрашивает о теле `validatePublish`, которого нет в whitelist. Карта дефектна: вопрос неразрешим выданными средствами.
- **Q-A3** — предпосылка «какие вычитаются повторно» подсказывает ответ; кратность недоказуема без `pitchviz.ts` + `context.ts` (оба вне карты).
- **Q-A5** — медиана живёт в `reference-line-feed.ts` вне whitelist; вопрос о семантике после медианы статикой по карте не закрыть.
- **Q-A1** — слишком широк: «полный путь» требует ≥3 внешних файлов (ворклет, pitchviz.ts, config.ts).
- **Q-A4** — арбитр F1/explicit находится в монтаже (RehearsalRail), не в whitelist.
- Q-A2, Q-A6, Q-A7, Q-A9 — поставлены корректно и закрываются картой (частично для A6).

**Сводный REQUEST-лист (7):** `pitchviz.ts`, `config.ts`, `context.ts`, `pitch-core-v2.ts`, `reference-line-feed.ts`, `pcm-capture.processor.js`, `r1-live-dump.ts` (+ монтаж RehearsalRail, путь не установлен). Ни один не открыт.
