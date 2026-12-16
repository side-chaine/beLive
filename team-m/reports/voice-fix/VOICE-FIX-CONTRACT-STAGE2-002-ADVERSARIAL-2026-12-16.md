# VOICE FIX CONTRACT · STAGE2 · 002 ADVERSARIAL REVIEW · 2026-12-16

> Ответ 002 на черновик 001 `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-DRAFT-2026-12-16.md`.
> Read-only; проверено по исходникам (читал: `PitchCanvas.tsx`, `core.ts`, `session-viewport.ts`, `notes*.ts`, `note-checks.ts`, `contract.ts`, `useLivePitchFeed.ts`, `PitchVizBridge.tsx`, `package.json`).

**ВЕРДИКТ: ТРЕБУЕТ ПАТЧА** — каркас контракта верный, но 3 места ломают существующее поведение (`split`/`inWin`, `isEnd`/`N6`, alpha-противоречие), а 2 цитаты неверны.

## Таблица проверки утверждений черновика

| Утверждение черновика | Статус | Факт file:line |
|---|---|---|
| `stepSec = hopSamples/sr`; `median/stepSec :16-21` | верно | `core.ts:16-21` |
| `splitSegments :49-76`, порог `step*1.5 :70`, null/none/residue `:58`, confirmed-jump `:68-70` | верно | `core.ts:49-76` |
| `voiceStyleOf :185-187`, `styleOf :79-86` | верно | `core.ts:79-86,185-187` |
| `stepSec(d)` в `billyState :131` | верно | `core.ts:131` |
| `SessionViewportInput :9-16`, whole `:74-76`, anchor `:71-76` | верно | `session-viewport.ts:9-16,71-76` |
| `session-viewport.ts:61-62` = «не записано/после seek» | **ложно** | `:61-62` — `range = referenceRange ?? voiceRange; if (range===null)`. Про отсутствие/seek там ничего нет |
| `PitchCanvas.tsx:1386-1387` = «явная семантика silence/gap» | **ложно** | `:1386-1387` — `dashed`/`setLineDash`. Семантика только `core.ts:58,70` |
| `PitchCanvas.tsx:380` tMax по последнему кадру ref (не max) | верно | `:380` — `tSec(last ref)`, без voice/`getDur`/F1 |
| `now` fallback первый voiced ref: `:364-366,374-377,202-203` | верно | `:364-366,374-377,202-203` |
| `fromNow` режет `> now+0.05`, split не режет `:832-834` | верно | `:832-834`, но комментарий `:829-831` — OWNER F-06 «вперёд плейхэда не рисуем» |
| `paint :1349-1426`, колонки `:1359-1375`, `run.length>1 :1381`, `drawn.voiceC :1423-1425` | верно | `PitchCanvas.tsx:1349-1426`; колонки — `Map` только по `x`, без count, затем ломаная всё равно рисуется (`:1377+`) |
| `paintVoiceLayer :1451-1465`, кирпичи `:1460-1463`, alpha 0.16 | верно | `:1451-1465` |
| `notes-render :47` перетирает 0.16→0.8; `:19` coarse `span>12`; `:56-63` dots только !coarse | верно | `notes-render.ts:19,42-49,56-64` |
| `notes.ts` `QUANT_PORT :20-23`, предикат `:57`, gap `:62-64` | верно | `notes.ts:20-23,57,62-64` |
| `selfTest :1662-1742`, `accept7 :1686`, `bug4 :1687`, `uncertain-not-solid :1715-1719` | верно | `:1662-1742`; но `uncertain-not-solid` проверяет **только ref-runs** (`:1716 filter track==='ref'`) |
| `VoiceFrame` без `source/residue/unconfirmed/analyzed` | верно | `contract.ts:28-35` |
| `analyzed` в `Frame :22`, в `toFrame PitchVizBridge:150` | верно | `contract.ts:22`; `PitchVizBridge.tsx:150` |
| `toSeg` подставляет `source:'ref'` `:1438-1444` | верно | `PitchCanvas.tsx:1438-1444` |
| «теряется в `useLivePitchFeed:277-282,290-293`» (было NOT-VERIFIABLE) | **подтверждено** | `useLivePitchFeed.ts:277-282` (`toVoice`), `:290-293` (`toPresentation` белые кадры) — оба роняют `generation/sourceInstance` |
| `meta.hopSamples/sr=1 c` в `PitchVizBridge:309` | верно | `PitchVizBridge.tsx:309`: `sr:1000, hopSamples:1000` |
| `package.json:19` typecheck | верно | `package.json:19` `tsc --noEmit` |
| PROBE-006: 1313/583 voice, whole@0 vis=12, compact 1424px, selfTest 24/24 | верно | `PROBE-006…md:6,14-31`; но compact `notesDrawn=10` (ref 5 + voice 5), а не «5 нот» — «5 нот» это voice-плашки |
| `split` «fromNow не применяется, те же сегменты/LOD» | **ложно по факту кода** | `vf = inWin(layerVoice)` (`:828`) режет голос окном **ref-вьюпорта** даже в split; `geom`/`vModel` (`:744,1455`) не спасает `vf`. `fpp` (`:1165`) один, от `view`, не от `vModel` |
| «`generation/sourceInstance` разрыв, когда поля есть» | **дыра** | типы есть (`contract.ts:32-34`), но `adaptV1` voice (`contract.ts:231-239`) их **срезает**; плюс `toVoice/toPresentation` (`useLivePitchFeed:277-282,290-293`). В live-пути (`:323,349 voice: st.voice`) поля, возможно, живут, в payload — нет |
| «`notes-render` не перетирает alpha (`min(ctx.globalAlpha,…)`)» | **противоречит U7** | `min(0.16,0.8)=0.16` → кирпичи станут в 5× бледнее (сейчас 0.8), а U7 требует compact `orangePx` не хуже 1424 (это в основном кирпичи). Внутри `notes-render` серии `globalAlpha=1` (`:26,45,49,64`) — min не спасёт без base-multiply |

## Удары (по убыванию тяжести)

**УДАР 1: split рисует не весь голос.** `vf=inWin(layerVoice)` (`PitchCanvas:828`) фильтрует voice по `view.w0/w1` даже в `splitMode`, а `Xv` (`:746`) растягивает `vModel` (весь `layerVoice`, `:744,99-120`) на W. Прогон: ref-окно 8 с в середине трека, split → голос нарисован сжатым куском внутри своей панели, остальное пусто; `drawn.voiceC` неполон → `voice-drawn-coverage` FAIL. → патч: в `paintVoiceLayer` для split брать `layerVoice` (без `inWin`) в `voiced` и в `wide`; `wb = wideVoice` тоже без `inWin` (сейчас `:1447-1448` уже так для `wideVoice`, а `voiced` — нет).

**УДАР 2: `tMaxDrag` ломает `isEnd`/`N6-end-empty`.** `tMaxNow` (`:1434-1437`) и `tMaxS` selfTest (`:1737`) считаются только по `layerRef`; §3 №3 расширяет `tMaxDrag` до `getDur()/voice/f1`, но не эти три места. Прогон: ref 56.26, voice 56.25, `dur=60` (или Q3 «курсор на конце»: `now=tMaxDrag=56.56` при `tMaxNow=56.25`) → `isEnd(now,tMaxNow)` (`:1477,1590`) истинен → рисуется «трек закончился — данных нет» и ветка paint ref пропускается; `N6-end-empty` (`note-checks.ts:57`) требует `rec notes empty`, а кирпичи ещё рисуются → selfTest FAIL. → патч: единый `tMaxDrag` прокинуть в `:1434-1437`, `:1477`, `:1590`, `:1683`, `:1696`, `:1737`, `note-checks` tMax; с `meta.live` (`max(last+2, now+2, dur)`) объединить явно, а не заменять.

**УДАР 3: `fpp`/`st`/медиана коллизируют треки и окна.** 001 пишет `st` для voice/ref, но `fpp` один (`:1165`), `selfTest` один `st` (`:1672`), `accept7-no-glue` один порог для всех `drawn.edges`, включая F1-рёбра (`:1228-1240`). По PROBE-006 ref — 834 кадра на 0.27…56.26 с (средний Δ≈67 мс) против voice 43 мс: если selfTest возьмёт voice-медиану (1.5×43=64.5 мс), ref-рёбра 67 мс → `accept7` FAIL; если ref-медиану — voice-рёбра могут пройти незаметно. Плюс `fpp` в split должен считаться от `vModel`-span, а в practice `view`-span анимируется follow'ом (может мигать через порог 1.0 на resize/зуме). → патч: `medRef=medianDeltaSec(layerRef,sr)`, `medVoice=medianDeltaSec(layerVoice,sr)`; `paint` получает свой `(st, spanPx)` или geom несёт `span`; `accept7` проверяет рёбра против `st` **своего track** (F1 — отдельный порог/исключение); LOD-порог с гистерезисом (по `target`-span, не `view`).

**УДАР 4: медиана Δt будет считаться по отфильтрованному массиву или по 2 кадрам.** Если `medianDeltaSec` вызывать внутри `paint(frames,…)` (`:1358`) — это `fromNow(vf)` / `inWin` (новый массив каждый draw) → WeakMap-кэш мимо каждый RAF (sort 1313+ кадров 60 раз/с), а если передавать только voiced — Δt через паузы раздует медиану (gapLimit 1.5×, пропадут разрывы). После seek буфер может содержать 2 кадра через 5 с → median=5 с → gapLimit=7.5 с и «склейка» до набора буфера. → патч: `medianDeltaSec(d.layer, sr)` считать строго по **полному** массиву трека (`layerVoice`/`layerRef`) до `inWin/fromNow`; кэш WeakMap по этому массиву; `positiveΔ.length < 4` → fallback `min(stepSec(d), 0.25)`; `gapLimit = Math.min(1.5*med, 0.5)` (или зафиксировать 64.5 мс при 43 мс); в U1 добавить кейс «2 кадра через 5 с».

**УДАР 5: `horizon=tMaxDrag` в whole при playing показывает будущее.** Если правило «whole/idle горизонт = tMaxDrag» читать буквально для whole всегда — при `now=10` playing `fromNow` (сейчас `:834` режет `>now+0.05` по OWNER F-06 `:829-831`) пропустит штампованные вперёд кадры (F-06). → патч: `horizon = (now <= 0.001) ? tMaxDrag : now`; whole меняет поведение **только на idle/нуле**, split — без `fromNow` как сейчас (`:834`).

**УДАР 6: «len-1/len-2 на экран» размазано и в split/`fpp>1` теряется.** `paint` (`:1381`) дропает `run.length===1`; `splitSegments` кладёт в `dots` только спайки (`core.ts:63-64`), len-1 сегменты — не dots. §3 №7 отправляет в `paintVoiceLayer`, где дропа нет; менять надо `paint` (§3 №6). При `fpp>1` (whole: ≈1.05) колонки `Map` по `x` (`:1360-1367`) склеивают сегменты в одном пикселе — 001 это заметил (ключ `(segId,x)`), но не учёл: при `fpp≈1.05` колонки 1 px заменяют ломаную → контур становится частоколом 1px-столбиков (шаг ≈0.95 px, через пропуск кадра — дыра 2 px) без соединителя; U3/U5 не проверяют, что визуально не хуже. → патч: `(segId, x)` + `count`; при `1 < fpp ≤ ~1.5` рисовать колонки **и** связывать соседние колонки одного сегмента (или поднять порог колонок до 1.5 и ломаной рисовать 1px-сегменты); записывать колонки в `drawn` (поле `cols`), чтобы `voice-drawn-coverage` считал по факту.

**УДАР 7: `uncertain-not-solid` — не инвариант голоса.** Он фильтрует `track==='ref'` (`:1716`); `bug4-no-edge-over-seam` сверяет только `d.seams` (ref-швы), голосовых швов в `d.seams` нет. Если 001 «сохраняет/меняет их при колонках», для Voice они вакуумны всегда. → патч: добавить voice-версии проверок (style vs `voiceStyleOf`, edge/колонка через разрыв/границу сегмента) в `DrawnRecord`; ref-версии не трогать.

## Уточнения/исправления (для 001-reconcile)

1. `VOICE-FIX-CONTRACT-DRAFT:29` — убрать ссылку `session-viewport.ts:61-62` как «не записано»; заменить на «правило контракта (новое); в коде отсутствия/seek-семантики нет».
2. `:30` — убрать `PitchCanvas.tsx:1386-1387` из опоры семантики; оставить `core.ts:58,70` + `PitchCanvas:834`.
3. `:33` — split-строка: «`fromNow` не применяется (`:834`), но сейчас `inWin` (`:828`) ошибочно режет voice; патч: bypass `inWin` для split»; fpp split — от `vModel.w1-vModel.w0`.
4. §3 №2/№9 — `med` per track (`layerRef`/`layerVoice`), not per filtered `frames`; `accept7` — порог своей дорожки; F1-рёбра `:1228-1240` исключить/отдельный порог.
5. §3 №3/№4 — явно: `horizon=tMaxDrag` только при `now<=0.001`; при `now>0.001` — `now`; `tMaxDrag` прокинуть в `tMaxNow :1434-1437`, `isEnd :1477`, selfTest `:1683,1696,1737`, `note-checks` tMax.
6. §3 №8 — убрать `min(ctx.globalAlpha,…)`; вместо этого в `notes-render` умножать `base=ctx.globalAlpha` на локальные 0.8/0.16/0.45/1 и восстанавливать через `save/restore`; иначе compact `orangePx` упадёт vs U7. Уточнить условие «whole»: `wholeMode===true` (не `span>12`), `notesOut`: если кирпичи не рисуем — сохранить `measure`-проход (push `NoteDrawn` без fill), иначе `byTrack`/`oct-no-transpose` меняются.
7. §1 line 18 и §3 — добавить `contract.ts:231-239` (`adaptV1` срезает `generation/sourceInstance`) и `useLivePitchFeed.ts:277-282,290-293`; контракт разрыва по generation в payload сейчас нереализуем без правки парсера (не только типа). **OWNER GO** на `contract.ts` и golden отдельным гейтом.
8. `:59` — «12?» убрать; U5: PROBE-006 whole@0 имел `now=0.81` (`PROBE-006:17`, ветка `:364-366`), а не 0; после патча `now` в idle остаётся 0 → ожидания записать как «`vis=1313` при `now=0` и `horizon=tMaxDrag`».
9. `:73` — compact: `notesDrawn=10` (ref5+voice5), `5 нот` — только voice (`PROBE-006:28-30`); формулировка «не хуже 1424 px / 10 notesDrawn» с учётом смены alpha.
10. §5 — `note-checks.ts` уже читаем: `port-conf-floor` `:95` = `conf<0.5`; `N6-end-empty` `:57`; `oct-no-transpose` `:64-69` вакуумен без voice-записи; `N3-dots-anchored` `:30-36` захардкожен `halfHop=0.0232` — при med 43 мс и len-1-точках проверку нужно либо не трогать (dots от `notes.ts`, не от `splitSegments`), либо явно оговорить.

## Ответы на 5 вопросов 001

1. **Да**, `conf/vetoReason` — только стиль (`core.ts:185-187`), не предикат сегмента; 8 uncertain/583 остаются в линии пунктиром. Оговорка: `toPresentation` переносит blind-кадры в voice (`useLivePitchFeed:286-295`) с `unconfirmed=true` — `voiceStyleOf` его не смотрит; решите, считать ли такие кадры `uncertain` (сейчас — solid при conf≥0.12).
2. **Да, 1.5×**, при условиях УДАРа 4: медиана по полному массиву каждой дорожки, ≥4 положительных Δ, cap 0.5 с; 86 мс — честный gap, 2.5× не нужен (иначе пропуск кадра склеивается).
3. **Второй вариант**: курсор не двигать (idle `now=0`), в whole просто не применять срез `fromNow` (эквивалент `horizon=tMaxDrag` при `now=0`). Первый вариант ломает `isEnd`/`N6`/подпись «трек закончился» (УДАР 2).
4. **Строго 1.0** в selfTest (`представлено voiced === voiced в окне∩горизонт`), потому что контракт гарантирует точку/маркер для len-1 — допуск 0.98 маскирует 11 кадров и противоречит цели; 0.98 допустим только как порог пиксельного зонда.
5. **Нет, не заменять.** Заменить = потерять регрессию. Расширить `DrawnRecord` полем `cols` (segmentId, x, min, max, count) и проверять: (а) колонки не смешивают сегменты; (б) соседние колонки одного сегмента не через gap; (в) `voice-drawn-coverage=1.0`; старые `accept7/bug4` оставить для polyline-ветки и перевести на `med` своей дорожки; `uncertain-not-solid` дополнить voice-версией (УДАР 7).

## Что должно уйти в 001-reconcile (коротко)

- Исправить 2 битые ссылки (`:29`, `:30`), split/inWin (`:828`), alpha `min`→multiply/restore, `fpp/st` per track + split-span, `tMaxDrag` во все 6 мест selfTest/`isEnd`/`note-checks`, `horizon` только при `now<=0` в whole, `contract.ts:231-239` + `useLivePitchFeed:277-293` в список GO-гейтов, PROBE-номера compact/whole@0, ответы 1–5 выше.
- Что 001 сделал верно: локализация 3 причин (viewport/`stepSec=1с`/LOD), отказ от «стиль — главная причина», `(segmentId,x)+count`, сохранение golden-границы и `OWNER GO`, честный NOT-VERIFIABLE (часть уже проверяема — не открыл `note-checks.ts`/`useLivePitchFeed.ts`), запрет патча сейчас.
- Снять: `min(ctx.globalAlpha,…)`; «split те же LOD»; фразу «P0 целиком в не-golden» без оговорки про `adaptV1:231-239` (иначе generation-разрыв мёртв); «12?».
