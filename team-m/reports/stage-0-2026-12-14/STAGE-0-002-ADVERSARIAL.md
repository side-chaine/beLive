# STAGE-0 · PASS 2 · 002 · ADVERSARIAL REVIEW

**Session:** `ses_d8c58c0f7ffeeo1fVWr1vOvong` · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** `STAGE-0-EVIDENCE-PACKET.md` SHA-256 `a03078e8e442f52ad953771415deef7d49b6e51d2aa5f4f3915eff21cd8c9a93`
**Blind:** ответ 001 не передавался и в промпте не упоминался; карта построена 002 самостоятельно.

---

TRUNCATED: no

Проход 2 (002). Карту строил сам: прочитал пакет + первичные файлы (стор, бридж, адаптер движка, clock-domain, V3StatePublisher, feed, viewport, Canvas, F1-цепочку, frozen-канон, wiring-тесты). Ниже — удары по убыванию тяжести. Каждое утверждение с собственной ссылкой.

---

## УДАР 1 · Временная цепь ломается на домене штампа: DEV и PROD — два разных движка, пакет описывает один

**CLM-01** · В DEV vocal-движок — V2-адаптер на analyser+setInterval, без worklet-штампа; `tContentSec` берётся из `performance.now()/1000 − (lag+0.5)·hop/sr` → `src/sandbox702/pitch/PitchEngineV2Adapter.ts:277-279` (fallback при `center=null`), `:502-518` (initFromNode = analyser), `:138-141` (таймер), `:299` (emit `timestamp: tContentSec`) · FACT · VERIFIED

**CLM-02** · Бридж трактует `m.timestamp` как время AudioContext и вычитает якорь mainCtx: `tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime)*1000` → `src/sandbox702/PitchVizBridge.tsx:338`; `ctxTimeToTransportSec` → `src/sandbox702/pitch/pitchviz.ts:116-118`; якорь `ctxAnchor = ac.currentTime` → `PitchVizBridge.tsx:406-407` · FACT · VERIFIED

**CLM-03** · Следствие: `performance.now` эпоха ≠ эпоха `AudioContext.currentTime` (ctx создаётся после навигации и стоит suspended до жеста). Live-эталон в DEV сдвинут вправо на epochDelta (секунды при splash/autoplay-политике): `transportSec = transportAnchor + (perfNowSec − ctxAnchor) − latency`. Это ровно класс бага, описанного в комментарии `pitchviz.ts:79-86` («кадры улетали на сотни секунд»), но для V2-vocal он не закрыт. Wiring-тест мокает движок (`pitch-viz-bridge-wiring.test.tsx:32-37`) и шлёт `timestamp` сразу в ctx-домене — поймать не может; browser QA live-сцены NOT-REACHABLE (пакет D). Величина сдвига на устройстве — NOT-TESTED · INFERENCE (механизм — FACT) · PARTIAL

**CLM-04** · В PROD фабрика возвращает СТАРЫЙ движок: `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` → `src/sandbox702/pitch/createPitchEngine.ts:18`. Старый движок штампует `timestamp: ctx.currentTime` на момент опроса (`src/audio/pitch/pitch-engine.ts:235`) и отдельно `tAudible = audibleNow()` (`:347`, `:61-66`), но бридж предпочитает `timestamp` и игнорирует `tAudible` (`PitchVizBridge.tsx:338`). У старого движка нет `machineAlignmentSec` → `latencySec=0, measured=false` (`PitchVizBridge.tsx:422-427`). Итог PROD: эталон без компенсации output-задержки + джиттер опроса до 46 мс (`pitch-engine.ts:314-316`) · FACT · VERIFIED

**CLM-05** · Пакет C («разные ctx у mic и main» как неизвестное) противоречит коду: оба движка принудительно берут ОДИН mainCtx — `_getContext()` → `window.audioEngine.audioContext` (`PitchEngineV2Adapter.ts:118-124`, `:526-529`, комментарий R1b «crossContextOffset ≡ 0»). Настоящая неизвестная — домен штампа по ролям/путям, и её в пакете нет · FACT · VERIFIED

**CLM-06** · Одна `liveMap.latencySec` (output+input микрофона, `clock-domain.ts:105-107`) применяется и к vocal-кадрам (`PitchVizBridge.tsx:339-342`, `toFrame :124`): для цифрового тапа input-задержки нет → эталон дополнительно сдвигается влево на `inputSec` относительно голоса. Систематический ref/voice offset · INFERENCE · PARTIAL

Патч: единый контракт штампа (домен+эпоха в каждом сообщении, bridge валидирует домен), раздельная latency-компенсация по роли; не «подкрутить 0.35».

## УДАР 2 · Владение: теневой производитель эталона и невидимая смерть писателя

**CLM-07** · `useLivePitchFeed` — второй производитель live-данных, которого нет в карте A6/A7: модульные движки `_eng/_micEng` (`useLivePitchFeed.ts:42-47`), собственный offline-контур `_offlineFrames` через `analyzeVocalsFrames` (`:366-393`), и он ПОДМЕНЯЕТ ref бриджа в pull: `base = _offlineFrames.length>0 ? _offlineFrames : st.ref` (`:334-348`) с переопределением `meta.sr` и `draw.jumpCents=600`, при этом `meta.stemSha` остаётся бриджевым `live:<trackId>` → provenance лжёт о происхождении нарисованного · FACT · VERIFIED

**CLM-08** · Это ВТОРАЯ истина об эталоне параллельно F1: feed рисует сырые кадры без `stabilizeFrames`, F1 — стабилизированные (`f1-source.ts:169`). До готовности F1 пользователь видит один контур, после — другой; две цепочки предрасчёта одного стема не разведены в карте владения · FACT · VERIFIED

**CLM-09** · Внутри одного хука два писателя `setData`: pull от стора (`:309-359`) и tick от локальных буферов (`:473-580`); tick НЕ проверяет `bridgeOwns()`. При `refVoiced>=3` в локальном refBuf (накоплен до захвата владения бриджем) tick публикует свой stem-payload поверх бриджевого; дальше last-write-wins между 60-мс публикациями бриджа и 100-мс tick · FACT (код) · VERIFIED; частота осцилляции в рантайме — NOT-TESTED

**CLM-10** · Смерть писателя невидима: бридж монтируется только при `rehearsalSceneReady && mode==='rehearsal' && !catalogOpen && !syncOpen && !showActive && !featureActive` (`App.tsx:342`); cleanup удаляет `__pitchOwner` и рушит движки (`PitchVizBridge.tsx:479-494`), но НЕ публикует финальное состояние; `meta.writer='bridge'` и последние кадры остаются в сторе; `bridgeOwns()` истинно по meta (`useLivePitchFeed.ts:167-172`) → локальные движки не возобновляются; Canvas продолжает рисовать протухший payload как live (`meta.live=true`), статус моста замирает на 'running'. Состояние 'off' объявлено в типе (`pitchviz.ts:22`), но не эмитится никогда. Сценарий: открыл каталог во время игры → питч показывает «живой» контур мёртвого производителя · FACT · VERIFIED

**CLM-11** · Дубль истины «now»: `getNow` читает сначала глобал `window.__belive.transport.currentTime`, стор — fallback (`RehearsalRail.tsx:462,494,515`); бридж якорится ТОЛЬКО от стора (`PitchVizBridge.tsx:259,407,455`); V3StatePublisher пишет третий кэш `window.__belive.currentTime` (`V3StatePublisher.ts:94,131,209`). Курсор и якорь кадров могут ехать от разных источников · FACT (код) · VERIFIED; величина расхождения — NOT-TESTED

Патч: feed подчинить арбитражу (один писатель `live`-payload, offline-контур — через ту же F1-цепочку с provenance); при unmount бриджа публиковать 'off'; зафиксировать один источник now.

## УДАР 3 · Seek/pause: эвристики вместо событий, разные пороги у курсора и кадров

**CLM-12** · Реальное событие seek существует (`V3StatePublisher.ts:85-97`, 'seek-position-changed'), но бридж его не слушает и угадывает seek по `|ΔcurrentTime|>0.35` (`PitchVizBridge.tsx:462`). Seek <0.35 с (клик по строке, короткий scrub, короткий loop-wrap) не переякоривается → все последующие кадры смещены на величину seek до ближайшего pause/play/rate · FACT · VERIFIED

**CLM-13** · Курсор имеет СВОЙ порог снапа 0.25 с (`PitchCanvas.tsx:347`), бридж — 0.35. Полоса 0.25–0.35: курсор перескакивает, кадры остаются на старом якоре → видимое рассогласование курсора и контура. Два порога одного события — дубль истины о «что такое seek» · FACT · VERIFIED

**CLM-14** · Тик стора НЕ 60 Гц, как заявляют пакет A1 и комментарий `RehearsalRail.tsx:409`: rAF-цикл гейтится 50 мс (`V3StatePublisher.ts:160`) + `TICK_EPSILON_SEC=0.05` (`:10`) → ≤20 Гц при rate 1; фоновый fallback 250 мс (`:11`, `:220-222`). При playbackRate≥1.5 в скрытой вкладке Δ=0.375>0.35 → ЛОЖНЫЙ seek каждый тик → generation++ каждые 250 мс → все буферные кадры отсекаются фильтром (`pitchViz.store.ts:58-60`) → live-поток пустеет на время скрытости. Комментарий «Continuous 60Hz» (`V3StatePublisher.ts:21,53`) противоречит собственному коду · FACT (код) · VERIFIED; сценарий при rate≥1.5 — INFERENCE · PARTIAL (допустимые rate не установлены)

**CLM-15** · Пауза: микрофон не останавливается, reanchor фиксирует якорь (`PitchVizBridge.tsx:472-476`), но ctx продолжает идти → кадры голоса во время паузы получают РАСТУЩИЙ transportSec (`toFrame :124`) и рисуются правее замороженного курсора; на resume generation++ стирает спетое на паузе (`filterByGeneration`). Комментарий «на паузе полотно стоит» (`RehearsalRail.tsx:410`) ложен для bridge-голоса · FACT (код) · VERIFIED

**CLM-16** · После backward-seek трим буфера не работает: `pushWindowed` режет по `t1 − buf[0] > 600с` (`PitchVizBridge.tsx:45-49`); новые t1 меньше старых голов → старые generation-кадры копятся в памяти до прохода playback мимо старой головы+600 с; повторные seek → рост буфера. Кадры фильтруются при публикации, но не выселяются из буфера · INFERENCE · VERIFIED (логика кода)

Патч: reanchor от события seek (оно уже есть), один порог на курсор и бридж, пауза = заморозка штампа голоса (не растущий transportSec).

## УДАР 4 · Заявленные ENFORCED, которые DECLARED/PARTIAL

**CLM-17** · INV-01 «закрытый объект»: zustand-хук публично несёт `setState` (`pitchViz.store.ts:119`, `create` из zustand) — закрытость держится дисциплиной, не формой API. Грепом сторонних `usePitchVizStore.setState` в src нет — инвариант выполняется СЕГОДНЯ, но механизм в пакете назван неверно · FACT · VERIFIED

**CLM-18** · INV-03 монотонность voice: `publishVoice` пишет voice мимо `validatePublish` и мимо `isMonotonic` (`pitchViz.store.ts:186-188`); проверка есть только в `publish` (`:132-136`). Пакет cites именно `:132-136` как гарантию — путь `publishVoice` не покрыт. Сейчас его зовут только тесты — дыра открыта, не выстрелена · FACT · VERIFIED

**CLM-19** · INV-04: `filterByGeneration` пропускает кадры с `generation===undefined` (`pitchViz.store.ts:58-60`) — немаркированный кадр любого происхождения проходит. «Кадры другого generation не публикуются» верно только для маркированных · FACT · VERIFIED

**CLM-20** · INV-07 pin: тест «play releases the pin» идёт из paused→playing (`viewport-owner-wiring.test.tsx:132-142`); эффект снятия имеет deps `[isPlaying]` (`RehearsalRail.tsx:398`). Фокус-пин ИЗ fullscreen во время игры (isPlaying уже true) не снимается до следующей паузы — инвариант «pin снимается Play» на этом входе не работает, тестом не покрыт · FACT · VERIFIED

**CLM-21** · C-04/INV-13 split-геометрия: `paintF1Reference` рисует на ПОЛНУЮ высоту `H−6…(H−12)` (`PitchCanvas.tsx:1165-1167`) независимо от `splitMode`; вызывается при `showRef && f1Reference` (`:1466-1468`). В split+F1 (PROVISIONAL, оба готовы) эталон ляжет поверх голосовой половины. Тесты F1 гоняют только reference-only (`canvas-reference-integration.test.tsx:175-176`); browser F1 NOT-REACHABLE. Строка пакета «C-04: split band = H/2» верна лишь для не-F1 пути · FACT · VERIFIED

**CLM-22** · INV-08: машина существует — `.github/workflows/frozen-guard.yml:126-129` + `scripts/check-frozen-guard.sh`; пакет занижает до «запуск в CI не подтверждён». Реальное исполнение на remote и наличие workflow в main — NOT-VERIFIABLE локально; комментарий гейта: «не запускается на PR, пока сам не main» (`check-frozen-guard.sh:4`) · FACT (файлы) · VERIFIED; исполнение — NOT-VERIFIABLE

**CLM-23** · INV-09 держится при spec-resample: `decodeVocals` форсирует OfflineAudioContext(1,1,48000) (`upcoming-notes.ts:855-857`), запись самопроверяется (`f1-persistent-cache.ts:73-83`). Остаточный риск: если браузер вернёт decode-rate ≠48000, запись навсегда невалидна при чтении → тихий вечный промах кэша и повторный анализ каждый старт (`:170`) · INFERENCE · PARTIAL

**CLM-24** · INV-05 держит структурно: литерал 'PROVISIONAL' (`RehearsalRail.tsx:417`), `presentationMode` приходит только из session-модели (греп по tsx), Canvas по умолчанию 'split' (`PitchCanvas.tsx:739`). Подтверждаю без атаки — здесь край отсутствует · FACT · VERIFIED

**CLM-25** · Мелочь документации: ветка `anchorWindow` «нет будущего → 0.18, курсор слева» (`notes.ts:110-122`, заказ Босса 19.11) мертва — оба вызывателя передают `at=0.4` (`PitchCanvas.tsx:445`, `session-viewport.ts:76`). Пакет C повторяет 0.4, не отмечая, что декларированное поведение 0.18 недостижимо · FACT · VERIFIED

## NOT-VERIFIABLE (не додумывал)

- SHA пакета и HEAD/DIRTY — принять как зафиксировано 007 (bash deny).
- Реальные epochDelta perf/ctx, `machineAlignmentSec`, дрейф на устройстве — NOT-TESTED (нужен живой прогон, которого QA не имел).
- Исполнение frozen-guard на remote; допустимые значения playbackRate; расхождение transport-глобала и стора в рантайме.
- 9 сценариев пакета D — остаются NOT-REACHABLE; мои CLM-03/14/21 опираются на код, не на прогон.

## ТРИ самых опасных места

1. **Домен штампа live-эталона** — `PitchEngineV2Adapter.ts:277-279` + `PitchVizBridge.tsx:338` + `createPitchEngine.ts:18`: DEV-эталон в эпохе performance.now против ctx-якоря; PROD-эталон без latency-компенсации. Маскируется теневым offline-контуром (CLM-07) — потому и не всплыло.
2. **Теневой владелец эталона + невидимая смерть писателя** — `useLivePitchFeed.ts:334-348,473-580` + `App.tsx:342` + `PitchVizBridge.tsx:479-494`: provenance лжёт, stale-данные живут со статусом 'running'.
3. **Эвристика seek/pause вместо событий** — `PitchVizBridge.tsx:462,472-476` + `PitchCanvas.tsx:347` + `V3StatePublisher.ts:160,220-222`: малые seek теряются, курсор и кадры снапаются по разным порогам, на паузе голос «плывёт» вперёд.

## УСИЛЕНИЯ

- Reanchor от уже существующего 'seek-position-changed' (`V3StatePublisher.ts:86`) вместо подбора порога → убирает CLM-12/13/14 целиком, дешевле любой калибровки 0.35.
- Один `publishBridgeState({status:'idle'…'off'})` в cleanup бриджа → смерть писателя видна UI без новой инфраструктуры (тип 'off' уже есть, `pitchviz.ts:22`).
- `publishVoice` пропустить через тот же `isMonotonic` (две строки в `pitchViz.store.ts:186-188`) → INV-03 становится ENFORCED на всех путях, а не на одном.
- Feed-offline контур отдавать через F1-цепочку с её provenance (`f1-precompute.service.ts:232-235`) → один предрасчёт, один ключ, одна истина; убирает CLM-07/08 без смены сути F1.

## ВЕРДИКТ

**ТРЕБУЕТ ПАТЧА** — архитектура (единый публикатор, clockMap, generation, session-viewport) держит только при условиях: штамп кадра несёт явный домен/эпоху и валидируется бриджем; reanchor событийный; feed подчинён одному владельцу live-данных; смерть писателя публикуется. Без этих патчей CLM-03 — убивающий сценарий для live-эталона в DEV без offline-контура, а ярлыки ENFORCED в пакете (INV-01/03/04/07, C-04) завышены относительно кода.
