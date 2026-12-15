# SOURCE-IDENTITY-PROOF

**Claim to prove:** identity chain for ONE measurement frame from producer to diagnostic snapshot.
**Result:** PARTIAL · yin-path = NOT-VERIFIABLE · pcm-path = block-level identity only.

## A · yin-path (P1)

| # | Стадия | Что происходит | Идентичность кадра |
|---|---|---|---|
| 1 | audio thread | аккумуляция 2048 сэмплов | окно сэмплов, без индекса (`yin-processor.js:18-21,80-85`) |
| 2 | produce | `postMessage({type:'pitch', frequency, confidence, rms, midi, timestamp:currentTime})` | **НЕТ** id/sequence/generation (`:164-171`) |
| 3 | delivery | structured clone в main thread | объект-клон |
| 4 | collector | `msg.tAudible = this._audibleNow()` — **мутация принятого объекта** | добавлено поле ПОСЛЕ доставки (`pitch-engine.ts:347`) |
| 5 | ring | `ring.push({frequency, midi, confidence, timestamp})` | теряются `rms`, `source`, флаги; ёмкость 300 с перезаписью (`pitch-engine.ts:349-354`; `ring-buffer.ts:13-23`) |
| 6 | listener | синхронный вызов подписчиков | порядок = порядок Set, счётчика нет (`:356`) |
| 7 | adapter | **новый объект** `WorkletMessage` с `timestamp: tContentSec` | исходный `timestamp` заменён; id не переносится (`PitchEngineV2Adapter.ts:293-300,479-486`) |
| 8 | publish | `Frame` контракта pitchviz | `tContent` в сэмплах + `generation?` (`pitchviz.ts:38-52`) |

**Разрывы цепочки:** (2) нет source id; (4) мутация после доставки; (5) lossy ring; (7) пере-эмиссия нового объекта.

**Вывод:** source identity для yin-кадра **NOT-VERIFIABLE**. `tAudible` нельзя считать source evidence: заморозка уже мутированного клона не создаёт целостность источника.

## B · pcm-capture path (P2)

| # | Стадия | Что происходит | Идентичность |
|---|---|---|---|
| 1 | audio thread | блок 2048 сэмплов | `blockStartFrame` (currentFrame первого сэмпла), `blockIndex` (`pcm-capture.processor.js:26-39`) |
| 2 | produce | `postMessage({pcm, blockStartFrame, currentFrameAtPost, blockIndex, sr})` | **ЕСТЬ** source sequence = `blockIndex` |
| 3 | delivery | clone | сохраняет поля |
| 4 | adapter | `contentCenterOfBlock({blockStartFrame, blockIndex})` → `samples = blockStartFrame + F/2 − lag·H`, `contentIndex = blockIndex − lag` | **derived** индекс (`clock-domain.ts:48-57`) |
| 5 | frame | `tContentMs = tContentSec*1000` | derived (`PitchEngineV2Adapter.ts:430`) |
| 6 | emit/publish | новый `WorkletMessage`; `Frame` | id не переносится |

**Вывод:** идентичность блока доказуема (`blockIndex` + `blockStartFrame`), но identity **кадра после Viterbi** производна от адаптера (`contentIndex = blockIndex − lag`), а не от источника. Generation отсутствует.

## C · Обязательные правила (проверены по коду)

| Правило | Статус | Доказательство |
|---|---|---|
| `observedSequence` ≠ `collectorSequence` ≠ `sourceSequence` | CONFIRMED: ни одно из полей не сведено к другому | yin: нет вовсе; pcm: только `blockIndex` |
| adapter не восстанавливает `sourceSequence`/`sourceGeneration` | CONFIRMED | `PitchEngineV2Adapter.ts:269-274` — только derived contentIndex |
| заморозка скопированного мутированного не создаёт source integrity | CONFIRMED | `pitch-engine.ts:347` |
| четыре источника потерь раздельно | CONFIRMED | см. `LOSS-BOUNDARIES.md` |
| `TruthPipeline.push` = мутация, не read-only наблюдение | CONFIRMED (push в общий буфер) | `metrics.ts:31` (`frames.push(f)`) |
| `TruthAccumulator.summary()` runtime-safe до доказательства владения | NOT-VERIFIED | агрегатор не найден в инспектированных файлах |
| ClockMap = NOT-VERIFIABLE без bridge и anchors | CONFIRMED как логика | `pitchviz.ts:88-100,131-154`; anchors см. `CLOCK-BRIDGE-PROOF.md` |
