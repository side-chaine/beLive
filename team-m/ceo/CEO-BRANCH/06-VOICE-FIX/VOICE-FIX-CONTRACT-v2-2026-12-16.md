# VOICE FIX CONTRACT v2 · STAGE3 · 001 reconcile · 2026-12-16

> READ-ONLY. Патч не пишется. 001 (reconcile) на STAGE2-002 (7 ударов, 10 уточнений).
> Прочитано дополнительно: `note-checks.ts` (1–98), `useLivePitchFeed.ts` (250–369).

## A. 7 ударов 002 — вердикты 001 (все ПРИНЯТО)

| Удар | Вердикт | Проверка по коду | Что входит в v2 |
|---|---|---|---|
| 1. split рисует не весь голос | ПРИНЯТО | `PitchCanvas.tsx:828` `vf=inWin(layerVoice)` режет по `view` даже в split; `Xv` `:746` растягивает `vModel` `:744`; `wideVoice` уже без `inWin` в split `:1447-1448`, а `voiced=fromNow(vf)` `:1456` — нет | split: `voiced`/`wide` из `layerVoice` без `inWin`; fpp/span от `vModel` |
| 2. `tMaxDrag` ломает `isEnd`/`N6` | ПРИНЯТО | `tMaxNow :1434-1437` (live уже `max(last+2, now+2, dur)`, non-live — только ref); `isEnd :1477`, `:1590`; selfTest `:1683,1696,1737` → `note-checks:57 N6-end-empty` | `tMaxDrag` объединить с live-формулой (не заменять) и прокинуть в 6 мест + `note-checks` tMax |
| 3. `fpp`/`st`/медиана коллизируют треки | ПРИНЯТО | `fpp` один `:1165` от `view`; split-span `vModel :744,1453`; `accept7 :1686` один `st` (`:1672`) на все edges, F1-edges `:1228-1240`; ref 834 кадра / 55.99 c → средний Δ≈67 мс (медиану ref не мерил — NOT-VERIFIABLE) | `medRef`/`medVoice`; `accept7` — порог своей дорожки; F1-edges — отдельный порог/исключение; LOD-порог по `target`-span (гистерезис) |
| 4. медиана по отфильтрованному/2 кадрам | ПРИНЯТО | `paint` получает `fromNow(vf)`/`inWin` — новый массив каждый draw (`:1356,1459`), WeakMap мимо; voiced-only раздует Δt через паузы; после seek 2 кадра через 5 с → med=5 c | медиана по полному `layerRef`/`layerVoice` до фильтров; WeakMap по массиву (как `frameIndex core.ts:7-14`); `<4` положительных Δ → fallback `min(stepSec(d),0.25)`; `gapLimit=min(1.5×med,0.5)` |
| 5. `horizon=tMaxDrag` в whole при playing | ПРИНЯТО | `fromNow :832-834` режет `>now+0.05` (OWNER F-06 `:829-831`) | `horizon = (now <= 0.001) ? tMaxDrag : now`; split — без `fromNow` (`:834`) |
| 6. len-1/len-2 и колонки при `fpp≈1.05` | ПРИНЯТО | дроп `run.length>1 :1381` в `paint` (не в `paintVoiceLayer`); `dots` `splitSegments :63-64` — только спайки; колонки `Map` по `x` `:1360-1367` без count, затем ломаная всё равно рисуется `:1377+` | `(segId,x)+count`; `fpp≤1` ломаная+маркер len-1; `1<fpp≤1.5` колонки + связка соседних колонок одного сегмента; `>1.5` только колонки; без двойной отрисовки; `drawn.cols` |
| 7. voice-инварианты вакуумны | ПРИНЯТО | `uncertain-not-solid :1716` фильтр `track==='ref'`; `bug4 :1687` только `d.seams` (ref-швы); `oct-no-transpose note-checks:64-69` вакуумен без voice-записи | voice-версии: стиль voice-run против `voiceStyleOf`, нет edge/колонки через границу сегмента/gap; `oct-no-transpose` сохранить measure-проходом `notesOut` |

## B. 10 уточнений — вердикты 001 (все ПРИНЯТО)

1. `session-viewport.ts:61-62` — только `range=referenceRange??voiceRange; if(range===null)`; «не записано/после seek» — новое правило контракта.
2. `PitchCanvas.tsx:1386-1387` — `dashed`/`setLineDash`, не семантика; семантика: `core.ts:58,70` + `PitchCanvas:834`.
3. split: `fromNow` не режет (`:834`), но `inWin :828` ошибочно режет `voiced`; fpp split от `vModel.w1-w0` (`:1453`).
4. `med` per track по полному массиву; `accept7` per-track med; F1-edges `:1228-1240` исключить/отдельный порог.
5. `horizon` только `now<=0.001`; `tMaxDrag` в `:1434-1437,1477,1590,1683,1696,1737` + `note-checks` tMax.
6. «`min(alpha,…)`» снять; вместо — `base=ctx.globalAlpha` × локальные 0.8/0.16/0.45/1 + `save/restore`. Условие whole — `wholeMode===true` (`PitchCanvas:711,516,1488`), не `span>12`; `notesOut` — measure-проход (push `NoteDrawn` без fill).
7. `contract.ts:231-239` `adaptV1` voice срезает `generation/sourceInstance`; `useLivePitchFeed.ts:277-282,290-293` — тоже. Generation-разрыв в payload нереализуем без парсера → гейт OWNER GO на `contract.ts` + golden.
8. «12?» убрать: в PROBE-006 `whole@0` было `now=0.81` (`PROBE-006:17`), после патча idle `now=0`; ожидание: `vis=1313` при `now=0` и `horizon=tMaxDrag`.
9. compact `notesDrawn=10` (ref 5 + voice 5; `PROBE-006:29`), voice-плашек 5; порог «не хуже 1424 px / 10 notesDrawn» с учётом alpha.
10. `note-checks.ts`: `port-conf-floor :95` (`conf<0.5`), `N6 :57`, `oct-no-transpose :64-69`, `N3-dots-anchored :30-36` (`halfHop=0.0232`). `N3` относится к `NoteDot` из `notes.ts` → не трогаем; если маркеры попадут в `rec.dots` — обновить `halfHop` на med.

## C. Ответы 002 на 5 вопросов (001)

1. **Q1 — принять частично.** Confidence только стиль — да. Оговорку про `unconfirmed` blind-кадров **отклоняю**: `toFrame` ставит `unconfirmed: !voiced || source==='blind'` (`PitchVizBridge.tsx:137`), т.е. у всех mic/blind кадров `unconfirmed=true`; делать их `uncertain` = красить весь живой Voice пунктиром.
2. **Q2 — принято:** `gapLimit=1.5×med` при условиях Удара 4 (полный массив, ≥4 Δ, cap 0.5 c); пропуск кадра 86 мс — gap.
3. **Q3 — принято:** вариант 2 — курсор idle остаётся `0`; в whole при `now<=0.001` срез `fromNow` не применяется. Для compact/practice idle-якорь окна — первый voiced `ref∪voice`.
4. **Q4 — принято:** строго `1.0` в selfTest (`представлено === voiced в view∩horizon`, маркеры/спайки/колонки входят); `0.98` — только порог пиксельного зонда.
5. **Q5 — принято:** `DrawnRecord` (`core.ts:180-184`) расширить `cols: {segmentId,x,min,max,count}[]`; старые `accept7/bug4/uncertain-not-solid` для ref оставить; добавить voice-версии и проверку «колонки не смешивают сегменты / не через gap»; coverage=1.0.

---

# VOICE FIX CONTRACT v2 (2026-12-16)

> Спецификация, read-only, **патч не разрешён**. v2: учтены 7 ударов и 10 уточнений 002. Основание: TASK-02 + STAGE2-002 + PROBE-006 + CEO REPLY-02 §5/§10.

## 1. Scope и границы

| Зона | Файлы / функции | Статус |
|---|---|---|
| Не-golden (после OWNER GO) | `PitchCanvas.tsx` — RAF `:364-430`, `draw :738,811-834,1165,1349-1465`, `selfTest :1662-1742`, зонд `:565-573`; `core.ts` — `:7-21,49-76,180-187`; `session-viewport.ts` — `:9-16,71-76`; `notes.ts :20-23,33-35,57,59,62-64`; `notes-render.ts :19,35,47-49,56-63`; новый модуль `voice-model.ts` + `__tests__/voice-render-contract.test.ts`; `note-checks.ts` не менять (tMax передаёт selfTest) | разрешено |
| Not-touch | golden 11 (`PitchVizBridge.tsx`, `useLivePitchFeed.ts`, `reference-line-feed.ts`, `config.ts`, `upcoming-notes.ts`, `reference-line.ts`, …), `sandbox702/pitchline/*`, golden #1 / rev 3.4, FROZEN (`AudioEngineV2`, `patchV1`, `bridges/*`, `track.orchestrator`) | запрещено |
| Отдельный OWNER GO | `contract.ts:231-239` (`adaptV1` срезает `generation/sourceInstance`), `VoiceFrame :28-35`; golden `useLivePitchFeed.ts:277-282,290-293` | гейт |

**P0 в не-golden:** ДА для UI-контракта (viewport, now/horizon, per-track медиана Δt внутри `core/PitchCanvas` вместо `meta.hopSamples/sr`, сегментация/LOD/маркеры, selfTest). **С оговорками:** (i) generation/sourceInstance-разрыв надёжен только там, где поля пережили публикацию; в payload `adaptV1 :231-239` их срезает → полный разрыв = OWNER GO; (ii) семантика «silence vs отказ детектора» требует `VoiceFrame` + golden (`useLivePitchFeed`), `toSeg` подставляет `source:'ref'` (`PitchCanvas:1438-1444`); (iii) `meta.hopSamples=1 с` (`PitchVizBridge:309`) остаётся, обходим локально.

## 2. Модель данных «данные → сегменты → экран»

| Понятие | Правило | Опорный код |
|---|---|---|
| Ось | абсолютная `tSec=tContent/sr`; один `X(t)` на вьюпорт; Voice не растягивается/не стартует с 0 | `PitchCanvas:742-747`; `core.ts:22` |
| Viewport | `whole: [-0.3, tMaxDrag+0.3]`, `tMaxDrag=max(refEnd, voiceEnd, getDur(), f1End?, live-ветка max(last+2, now+2, dur))`; practice `anchorWindow(now,tMaxDrag,span,.4)` 1.5/8/40; voice-only не схлопывается | `session-viewport:9-16,71-76`; `PitchCanvas:380,423-430,1434-1437` |
| now / horizon | `now>0.001` → `smooth`; `now≤0.001` idle: курсор остаётся `0` (не первый voiced ref `:364-366,374-377,202-203`), `horizon=tMaxDrag`; при `now>0.001` `horizon=now`. `fromNow` режет `>horizon+0.05`; split не режет (`:834`) | `PitchCanvas:811-812,828,832-834` |
| Сегмент (voice) | максимальный run с `f0Cents!==null` (+ `source!=='none'`,`residue!==true` при наличии); разрыв при `Δt>gapLimit`, `Δt≤0`, смене `generation/sourceInstance` (где поле выжило), подтверждённом скачке `>jumpCents` (спайк→точка). `med` = медиана положительных Δt по **полному** массиву трека (`layerRef`/`layerVoice`), WeakMap-кэш; `<4` Δ → fallback `min(stepSec(d),0.25)`; `gapLimit=min(1.5×med,0.5)` | `core.ts:49-76` (`:58,63-70`); `core.ts:7-21` |
| Confidence | только стиль `solid/uncertain` (`core.ts:79-86,185-187`); не предикат сегмента; scream = uncertain; `unconfirmed` blind не считать (все mic-кадры unconfirmed, `PitchVizBridge:137`) | `PitchVizBridge:310` |
| «Не записано» | до первого/после последнего кадра — отсутствие, без интерполяции/линии к нулю; live-буфер начинается со своего первого кадра. **Новое правило контракта; в коде сейчас отсутствует** (`session-viewport:61-62` — это `range===null`) | — |
| Явная семантика | silence/no_pitch (`f0Cents===null`/`source='none'`/`residue`) → разрыв, без соединителя; gap (`Δt>gapLimit`) → разрыв; source/generation discontinuity → разрыв; low-conf/uncertain → тот же сегмент, пунктир; no data → пусто | `core.ts:58,70`; `PitchCanvas:834,1386-1387` |
| LOD по fpp | `fpp=span/medTrack/W` (per track; split span `vModel.w1-w0`; порог с гистерезисом по `target`-span, не по анимируемому `view`). `fpp≤1`: ломаная + `len=1` маркер. `1<fpp≤1.5`: колонки `(segId,x)` min/max+count **и** связка соседних колонок одного сегмента. `fpp>1.5`: только колонки. Колонки/ломаная взаимоисключающи; сегменты не смешиваются; всё пишется в `drawn.cols` | `PitchCanvas:1165,1359-1375` |
| Subpixel | сегмент <1 px / `len=1` → точка/маркер (≥1 px, alpha/стиль по conf), не дропается | `PitchCanvas:1381` (дефект) |
| compact/split/whole | **compact**: окно 8 c, общий `X(t)`, horizon=now, idle-якорь окна первый voiced `ref∪voice`. **split**: `Xv/Yv` по `voicePanelModel`, `voiced`/`wide` из `layerVoice` **без `inWin`**, `fromNow` не режет, fpp от `vModel`-span. **whole**: `tMaxDrag`, общий `X(t)`, при `now≤0.001` без среза `fromNow`; fpp≈1.05 → колонки со связкой | `PitchCanvas:99-120,740-746,828,1447-1457`; `session-viewport:71-76` |

## 3. Минимальный набор изменений

| № | P | Правило | Файл:строки |
|---|---|---|---|
| 1 | P0 | `medianDeltaSec(layer, sr)`: полный массив `layerRef/layerVoice` до фильтров, WeakMap, `<4` Δ → `min(stepSec(d),0.25)`, применить в draw до `inWin/fromNow` | `core.ts:7-21`; `PitchCanvas:735-736,738` |
| 2 | P0 | `medRef`/`medVoice`; `fpp` per track и от нужного span (split `vModel`, практика по `target`); `splitSegments` gap = `min(1.5×med,0.5)`; `accept7` — свой `st` дорожки, F1-edges `:1228-1240` исключить/отдельный порог | `PitchCanvas:738,1165,1358`; `core.ts:70`; `selfTest:1672,1686` |
| 3 | P0 | `tMaxDrag` (объединить с live-формулой `:1435-1436`) → `vp.tick :423-430`, `tMaxNow :1434-1437`, `isEnd :1477`, `:1590`, selfTest `:1683,1696,1737` → `note-checks:57`; формула окна `session-viewport:74-76` не меняется | `PitchCanvas:380,423-430,1434-1437,1477,1590,1683,1696,1737` |
| 4 | P0 | Убрать fallback «первый voiced ref» `:364-366,374-377,202-203`; idle курсор `0`; `horizon = now<=0.001 ? tMaxDrag : now`; `fromNow` по `horizon`, split bypass; idle-якорь окна compact/practice — первый voiced `ref∪voice` | `PitchCanvas:364-377,202-203,832-834` |
| 5 | P0 | split: `voiced` в `paintVoiceLayer` из `layerVoice` без `inWin`; `wideVoice` уже так `:1447-1448`; `geom`/fpp от `vModel` | `PitchCanvas:828,1446-1459` |
| 6 | P0 | `splitSegments`: разрыв при `Δt≤0` и смене `generation/sourceInstance` (если поля есть); null/none/residue/спайк/скачок сохранить; для generation в payload пометить «требует OWNER GO (парсер)» | `core.ts:49-76`; `contract.ts:231-239` |
| 7 | P0 | `paint` LOD: `fpp≤1` ломаная, стилевые runs внутри, `len=1` маркер (снять `run.length>1` дроп); `1<fpp≤1.5` колонки `(segId,x)`+count+связка; `>1.5` только колонки; без двойной отрисовки; `drawn.cols`; `voiceC`/учёт = реально представленные (runs+маркеры+спайки+колонки) | `PitchCanvas:1349-1426`; `core.ts:180-184` |
| 8 | P0 | `paintVoiceLayer`: `horizon`, все сегменты на экран, split без `inWin` | `PitchCanvas:1451-1465` |
| 9 | P1 | whole (`wholeMode===true :711/516/1488`): Voice-кирпичи не рисовать, но measure-проход `notesOut` (push `NoteDrawn` без fill) — `byTrack`/`oct-no-transpose` живы; `notes-render` alpha: base=ctx.globalAlpha × 0.8/0.16/0.45/1 через save/restore (не `min`, не `=1`); `QUANT_PORT` не тюнить (`notes.ts:1-4`) | `PitchCanvas:1458-1464`; `notes-render:19,26,35,45,47-49,64` |
| 10 | P1 | selfTest: `voice-drawn-coverage` = представлено/voiced в view∩horizon **=1.0** (0.98 только пиксельный зонд); voice-версии: стиль voice-runs по `voiceStyleOf`, нет edge/колонки через границу сегмента/gap; ref `accept7/bug4/uncertain-not-solid` сохранить (per-track med, `tMaxDrag`); `N3-dots-anchored` не трогать | `PitchCanvas:1662-1742`; `note-checks:30-36,57,64-69,95` |

## 4. Acceptance (unit)

| ID | Вход | Ожидание |
|---|---|---|
| U1 | Δt 43 мс×20; 1 кадр; немонотонный; 2 кадра через 5 с | `0.043`; fallback `stepSec`; Δ≤0 не в медиане; 2 кадра через 5 с → `<4` Δ → `min(stepSec,0.25)=0.25`, `gapLimit=0.375`, разрыв 5 c |
| U2 | voiced×3@43мс/null/voiced×2; пропуск кадра 86 мс; conf 0.12; scream; 2 кадра через 5 с | 2 сегмента, нет ребра через null; 86>64.5 → разрыв; смена стиля не рвёт; len-1/len-2 в выходе; 2 кадра через 5 с — 2 сегмента, не склеены |
| U3 | whole span 56.86, med .043, W1256; 2 сегмента в одной x; compact 8 c W640; split vModel; `fpp>1.5` | `fpp≈1.05` → колонки `(segId,x)` min/max+count, 2 сегмента не слиты, связка соседних колонок одного сегмента; `>1.5` — колонки без связки; `<1` — ломаная, 0 колонок; split-fpp от `vModel`-span |
| U4 | refEnd 56.26, voiceEnd 56.25, dur 60, whole; ref=[] voiceEnd 56.25 | `w1=max+0.3` (60.3 / 56.55), voice-only не схлопывается; `session-viewport.test.ts:14-22` зелёные; `tMaxDrag` в live-ветке объединён |
| U5 | whole@0 idle, данные PROBE-006 (1313/583) | `now=0` (курсор не сдвинут), `horizon=tMaxDrag`, `vis=1313` (не 12), представлено 583/583 voiced, `isEnd(0,tMaxDrag)` false; `orangePx>0` — runtime |
| U6 | рёбра/колонки через gap/generation/границу сегмента; `2×Δt` на voice | нет записей между сегментами; `accept7` per-track med ловит `2×Δt` на voice; ref-рёбра — свой med; F1-edges не валят accept7 |
| U7 | compact@56.46; split с ref-окном 8 c в середине | compact: `notesDrawn=10` (ref5+voice5), `orangePx` ≥1424, selfTest 24/24 pass, alpha-умножение не бледнит; split: `drawn.voiceC` = весь voice, не сжат в кусок |
| U8 | фикстура 44.4 % представлено vs 100 % | FAIL/PASS по `voice-drawn-coverage` (строго 1.0); voice-версии ловят плохой стиль/пересечение сегмента; старые ref-инварианты активны |

Гейты: `npm run typecheck` (`package.json:19`), `npx vitest run` — счёт тестов не меньше, U1–U8 зелёные; после патча read-only `sha256sum` 11 golden-модулей без изменений; `tests count/tsc` — в отчёт исполнения (сейчас NOT-VERIFIABLE).

## 5. NOT-VERIFIABLE и runtime после реализации

**NOT-VERIFIABLE сейчас:** пиксельная картинка после патча; стоимость медианы/WeakMap и колонок на 100k кадров; живой mic/seek/resize/perf; SHA кода и `tests count`; визуальное качество связки колонок; приходит ли fullscreen-whole всегда с `forceWindow` (`wholeMode` — `PitchFullscreen` не открывался); реальная медиана ref (≈67 мс — среднее, не медиана); точный статус `oct-no-transpose` до measure-прохода. **Уже проверено чтением:** `note-checks.ts` (`:30-36,57,64-69,95`), `useLivePitchFeed.ts:277-282,290-293` (частично), `contract.ts:231-239`.

**Runtime (протокол PROBE-006, только OWNER GO):** `?s702=1`, `__probeData`, зонды `__pvizDraw`, `__pviz.geometry()`, `__pviz.selfTest()`, `__pvizStore`, `__probePixels()`, `__probeStats()`, `__probeSetNow(t)`:
1. whole@56.46: drawn voice 583/583, `cols` присутствуют (`fpp≈1.05`) со связкой, `orangePx` по ширине, `byTrack` voice measure есть, selfTest pass (coverage=1.0).
2. whole@0 idle: `now=0`, `vis=1313`, `horizon=tMaxDrag`, нет плашки «трек закончился», `orangePx>0`, len-1/len-2 видны.
3. compact@56.46: `orangePx≥1424`, `notesDrawn=10`, selfTest 24/24.
4. нет склейки: `drawn.edges/cols` без перехода через сегмент/gap; `st` voice ≈0.043, ref — свой.
5. split: ref-окно 8 c в середине → voice на всю панель (`drawn.voiceC` полон).
6. live-mic/seek/resize — отдельным GO.

## 6. Сейчас НЕ делается и OWNER GO-гейты

- **Сейчас: патч не пишется.** Файлы, код, конфиги, Git не менялись; golden #1 и rev 3.4 не тронуты; это только спецификация v2.
- **OWNER GO обязателен:** (a) любые правки кода в не-golden `src/components/pitchviz/*` (P0 №1–8, P1 №9–10), (b) любые runtime-проверки §5, (c) `contract.ts` (`VoiceFrame`, `adaptV1:231-239` — парсер) отдельным гейтом, (d) golden-модули `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — `source/analyzed` и выживание `generation/sourceInstance`, канонический `hopSamples`, (e) FROZEN-зоны, (f) golden #1/rev 3.4, (g) STOP + OWNER GO, если зонд покажет, что причина остаётся в golden-файлах.

## Что изменилось vs черновик (для 009)

1. Сняты 2 битые ссылки: «не записано» больше не опирается на `session-viewport.ts:61-62`; семантика — только `core.ts:58,70` + `PitchCanvas:834`.
2. Исправлен split: `inWin :828` резал voice — теперь bypass; fpp split от `vModel`, не от `view`.
3. Медиана Δt: строго по полному массиву трека, WeakMap, ≥4 Δ, fallback `min(stepSec,0.25)`, `gapLimit=min(1.5×med,0.5)`; per-track `med`/`fpp`/`accept7`; F1-edges отдельно.
4. `tMaxDrag` прокинут во все 6 мест (`tMaxNow`, `isEnd`, `__pvizDraw`, selfTest `:1683,1696,1737`, `note-checks` tMax), объединён с live-формулой; `horizon` только при `now≤0.001`, курсор idle=0.
5. LOD: `(segId,x)+count`, гибрид `1<fpp≤1.5` (колонки+связка), `>1.5` только колонки, `DrawnRecord.cols`, new voice-инварианты; coverage=1.0 строго.
6. P1: alpha — multiply/restore (не `min`), whole=`wholeMode===true`, `notesOut` measure-проход; `QUANT_PORT`/`N3` не тронуты; compact-ожидание — `notesDrawn=10`, 1424 px.
7. Гейты: `contract.ts:231-239` (`adaptV1` срезает generation/sourceInstance) и `useLivePitchFeed:277-293` — OWNER GO; «P0 целиком в не-golden» c этой оговоркой.
8. Q1: оговорку про `unconfirmed` blind отклоняю (все mic-кадры unconfirmed, `PitchVizBridge:137`).

**SHA:** не считал (нет bash) → SHA файлов NOT-VERIFIABLE. Прочитаны дополнительно: `src/components/pitchviz/note-checks.ts`, `src/components/pitchviz/useLivePitchFeed.ts` (250–369), `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-STAGE2-002-ADVERSARIAL-2026-12-16.md`, `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-DRAFT-2026-12-16.md`.
