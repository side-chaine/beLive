# VOICE FIX CONTRACT · engineering spec · 2026-12-16

> Статус: **только спецификация**, read-only, патч не разрешён. Автор: 001 (первичный аналитик, цепочка 001→002→001→009).
> Основание: TASK-02 (`STAGE1-001.md:22-44`) + атака 002 (`STAGE2-002.md:23-33`) + PROBE-006 + CEO REPLY-02 §5/§10.

## 1. Scope и границы

| Зона | Файлы / функции (точки по коду) | Статус |
|---|---|---|
| Не-golden (будущий патч после OWNER GO) | `src/components/pitchviz/PitchCanvas.tsx` — RAF `:364-380`, `vp.tick :398-430`, `draw :738, 811-834, 1165, 1349-1426, 1434-1465`, `selfTest :1662-1742`, зонд `:565-573` | разрешено |
| | `src/components/pitchviz/core.ts` — `median/stepSec :16-21`, `splitSegments :49-76`, `voiceStyleOf :185-187` | разрешено |
| | `src/components/pitchviz/session-viewport.ts` — `SessionViewportInput :9-16`, whole-окно `:71-76` | разрешено |
| | `src/components/pitchviz/notes.ts` (`:20-23, 33-35, 57, 59, 62-64`), `notes-render.ts` (`:19, 35, 47-49, 56-63`) — только P1 | разрешено |
| | новый чистый модуль (напр. `src/components/pitchviz/voice-model.ts`) + `__tests__/voice-render-contract.test.ts` | разрешено |
| Not-touch | golden 11 (в т.ч. `PitchVizBridge.tsx`, `useLivePitchFeed.ts`, `reference-line-feed.ts`, `config.ts`, `upcoming-notes.ts`, `reference-line.ts`), `sandbox702/pitchline/*`, golden #1 / rev 3.4, FROZEN (`AudioEngineV2`, `patchV1`, `bridges/*`, `track.orchestrator`) | запрещено |

**Закрывается ли P0 целиком в не-golden зоне — ДА** для UI-контракта: (1) viewport `tMax=max(ref, voice, dur)` — `PitchCanvas.tsx:380,423-430` + `session-viewport.ts:74-76`; (2) `now` fallback — `PitchCanvas.tsx:364-366,374-377,202-203`; (3) реальная медиана Δt кадров считается **внутри** `PitchCanvas/core` вместо `meta.hopSamples/sr` (`PitchVizBridge.tsx:309` = 1 с); (4) сегментация/LOD/точки — `core.ts:49-76`, `PitchCanvas.tsx:1349-1426`; (5) selfTest — `PitchCanvas.tsx:1662-1742`.
**НЕ закрывается без golden GO:** полная семантика Voice «silence vs отказ детектора» — `VoiceFrame` (`contract.ts:28-35`) не несёт `source/residue/unconfirmed/analyzed`, `toSeg` подставляет `source:'ref'` (`PitchCanvas.tsx:1438-1444`), `analyzed` есть в `Frame` (`contract.ts:22`) и `toFrame` (`PitchVizBridge.tsx:150`), но теряется в `useLivePitchFeed.ts:277-282,290-293` (NOT-VERIFIABLE: файл не открывался, цитата из отчётов). Канонический `meta.hopSamples` тоже остаётся 1 с (`PitchVizBridge.tsx:309`) — обходим локальным расчётом.

## 2. Модель данных: «данные → сегменты → экран»

| Понятие | Контрактное правило | Опорный код |
|---|---|---|
| Ось времени | абсолютная `tSec = tContent / sr`; один `X(t)=(t-w0)/(w1-w0)*W` на вьюпорт; Voice не растягивается на ширину и не начинается искусственно с 0 | `PitchCanvas.tsx:742-747`; `core.ts:22` |
| Viewport | `whole: [w0,w1]=[-0.3, tMaxDrag+0.3]`, `tMaxDrag=max(refEnd, voiceEnd, getDur(), f1End?)`; `practice: anchorWindow(now, tMaxDrag, span, .4)`, span 1.5/8/40; при пустом/коротком `ref` voice-only окно не схлопывается | `session-viewport.ts:9-16,71-76`; `PitchCanvas.tsx:380,423-430`; `notes.ts:117-122` |
| `now` / горизонт | `t>0.001` → `now=smooth`; `t≤0.001` → **не** первый voiced `ref` (`:364-366,374-377,202-203`): whole/idle горизонт = `tMaxDrag`; compact/practice курсорfallback = первый voiced объединения `ref∪voice`, иначе 0. `fromNow` режет только `t > horizon+0.05` (`:832-834`), split не режет | `PitchCanvas.tsx:364-377,811-812,828,832-834` |
| Сегмент (voice) | максимальный run кадров, где `f0Cents!==null` (+ `source!=='none'`, `residue!==true` при наличии поля); разрыв при `Δt > gapLimit = 1.5 × median(Δt>0)` кадров трека (fallback `stepSec(d)`), при `Δt≤0` (немонотонность), при смене `generation/sourceInstance` (когда поля есть), при подтверждённом скачке `> draw.jumpCents` (одиночный спайк → точка) | `core.ts:49-76` (порог `:70`); `core.ts:21` |
| Confidence | **только стиль**: `solid | uncertain` (порог `meta.confFloor`, Voice `:185-187`), не предикат сегмента и не фильтр линии; крик (`vetoReason='scream'`) = uncertain, не разрыв | `core.ts:79-86,185-187`; `PitchVizBridge.tsx:310` |
| «Не записано» | до первого кадра и после последнего — отсутствие: без интерполяции, без линии к нулю; буфер после seek честно начинается со своего первого кадра; live-буфер = его собственный generation | `session-viewport.ts:61-62` |
| Явная семантика | `silence` / `no_pitch` (`f0Cents===null` или `source==='none'`/`residue`) → разрыв, без соединителя; `gap` (нет кадров, `Δt>gapLimit`) → разрыв; `source/generation` discontinuity → разрыв; `low-conf/uncertain` → тот же сегмент, пунктир; `no data` → пусто | `core.ts:58,70`; `PitchCanvas.tsx:1386-1387` |
| LOD по `fpp` | `fpp = span / medianΔdt / W`; при `fpp≤1` — ломаная по кадрам внутри сегмента (стилевые runs; `len=1` → точка/маркер); при `fpp>1` — **колонки min/max + count** по x внутри сегмента, ключ `(segmentId, x)` — колонки разных сегментов не склеиваются; колонки — исключительная альтернатива ломаной (без двойной отрисовки) | `PitchCanvas.tsx:1165,1359-1375` (сейчас: порог от `st=1с`, `Map` только по `x`, без count, затем всё равно рисуется ломаная) |
| Subpixel | сегмент короче 1 px или `len=1` рисуется точкой/маркером (≥1 px, alpha/стиль по conf), не выбрасывается | `PitchCanvas.tsx:1381` (`run.length>1` — дефект) |
| compact / split / whole | **compact**: окно 8 с уровня, общий `X(t)`, горизонт `now`, `fpp` обычно ≤1. **split**: отдельные абсолютные `Xv/Yv` по `voicePanelModel`, своя оценка окна голоса, `fromNow` не применяется (диагностический), те же сегменты/LOD. **whole**: вся партия по `tMaxDrag`, общий `X(t)`, idle-горизонт `tMaxDrag`; `fpp` от медианы Δt (56.86/0.043/1256≈1.05 → колонки); никаких особых правил сегментации от поверхности | `PitchCanvas.tsx:99-120,740-746,1451-1457`; `session-viewport.ts:71-76` |

## 3. Минимальный набор изменений

| № | P | Функция / правило | Файл:строки | Изменение (структура) |
|---|---|---|---|---|
| 1 | P0 | `medianDeltaSec(frames, sr)` — новый helper в `core.ts` рядом с `median/stepSec` | `core.ts:16-21` | медиана положительных Δt (`tContent/sr`) по кадрам трека; <2 кадров → `stepSec(d)`; кэш по массиву как `frameIndex :7-14` |
| 2 | P0 | `fpp` и `gapLimit` от медианы Δt, не от `meta.hopSamples` | `PitchCanvas.tsx:738,1165,1358`; `core.ts:70`; `selfTest :1672,1686` | локальный `st` для voice/ref в `draw` = `medianDeltaSec`; `fpp = span/st/W`; `splitSegments` gap-порог `1.5×med`; `accept7-no-glue` — тот же `med`, добавить в detail значение `st` |
| 3 | P0 | whole-окно `tMaxDrag = max(ref, voice, getDur, f1)` | `PitchCanvas.tsx:380,423-430` (+ `session-viewport.ts:74-76` формула не меняется) | в `vp.tick` передавать объединённый `tMax`; voice-only/длинный F1 больше не режет окно `[-0.3,0.3]` |
| 4 | P0 | `now`/горизонт | `PitchCanvas.tsx:364-366,374-377,202-203,832-834` | убрать fallback «первый voiced ref»; ввести `horizon` (whole/idle = `tMaxDrag`, иначе `now`); `fromNow` режет по `horizon`; compact fallback = первый voiced `ref∪voice` |
| 5 | P0 | `splitSegments` | `core.ts:49-76` | добавить разрыв при немонотонных Δt≤0 и при смене `generation/sourceInstance` (опциональные поля SegFrame); null/none/residue/свипы/скачки сохранить |
| 6 | P0 | `paint` LOD и короткие сегменты | `PitchCanvas.tsx:1349-1426` | `fpp>1`: только колонки `(segmentId,x)` min/max+count (без последующей ломаной); `fpp≤1`: сегменты, стилевые runs внутри, `len=1` → точка/маркер (убрать `run.length>1`-дроп); `voiceC`/учёт — только реально представленные кадры |
| 7 | P0 | `paintVoiceLayer` | `PitchCanvas.tsx:1451-1465` | `fromNow` по `horizon`; все сегменты (включая len-1/len-2) на экран |
| 8 | P1 | Voice-кирпичи в whole | `PitchCanvas.tsx:1460-1463`; `notes-render.ts:47-49`; `notes.ts:20-23,57,59` | recommendation: в whole (span>12 / wholeMode) Voice-кирпичи **не рисовать** (учёт `notesOut` — только если нужен `note-checks`, иначе не подменять линию); в compact оставить, но `notes-render` не перетирает внешний alpha (`min(ctx.globalAlpha, …)`); `QUANT_PORT.confFloor=0.5` — это порт квантователя (`notes.ts:1-4`), не «тюнить» под линию |
| 9 | P1 | selfTest | `PitchCanvas.tsx:1662-1742` (`:1686`) | новая проверка `voice-drawn-coverage`: представленные voiced-кадры Voice в окне / voiced-кадры Voice в окне ≥ 0.98 (denominator — voiced, не 1313); инварианты `bug4-no-edge-over-seam :1687`, `uncertain-not-solid :1715-1719`, `accept10/12/13/14`, `seam-clock`, `note-checks` сохранить/дать замену при колонках |

Примечание: `stepSec(d)` в `billyState` (`core.ts:131`) и hover `frameAt` (`PitchCanvas.tsx:1614-1615`) — вне P0; после патча пометить как «остаточный 1 с в непорождающих контур местах», либо передать `med` параметром (отдельное решение 002).

## 4. Acceptance criteria и тесты

| ID | Вход | Ожидание |
|---|---|---|
| U1 `medianDeltaSec` | кадры 43 мс ×20; 1 кадр; с немонотонным кадром | `0.043`; fallback `stepSec`; немонотонный Δ≤0 не попадает в медиану |
| U2 сегменты | voiced×3@43мс, null, voiced×2; пропуск кадра (Δ86 мс); conf пересекает 0.12; scream | 2 сегмента и нет ребра через null; разрыв на Δ86>64.5 мс; смена стиля не рвёт сегмент; `len=1` и `len=2` присутствуют в выходе |
| U3 LOD/fpp | whole span 56.86 c, medΔt .043, W1256; два сегмента в одной x-колонке; compact span 8 c, W640 | `fpp≈1.05>1` → колонки с min/max+count; 2 записи колонок, не склеены; `fpp<1` → ломаная, колонок 0 |
| U4 whole viewport | refEnd 56.26, voiceEnd 56.25, dur 0, whole, now=0; ref=[] voiceEnd 56.25 | `w0=-0.3`, `w1=56.56`; voice-only окно покрывает Voice; `session-viewport.test.ts:14-22` остаётся зелёным (tMax передаётся явно) |
| U5 whole@0 | данные PROBE-006 (1313/583 voiced), idle whole | `horizon=tMaxDrag` → проходят все 12?→ **1313** кадров (не 12), представлено 583/583 voiced (не 1/12), `orangePx>0` — runtime §5 |
| U6 нет склейки | ребро через gap/`source/generation` | `splitSegments` и `drawn` не содержат ребра между сегментами; `accept7-no-glue` с med-Δt ловит ребро `2×Δt` (не вакуумен) |
| U7 compact regression | compact@56.46 | существующие проверки selfTest зелёные; визуальный счёт того же порядка (runtime §5); новых срабатываний в `note-checks` нет |
| U8 selfTest coverage | фикстура «44.4 % представлено» vs «100 %» | первая FAIL по `voice-drawn-coverage`, вторая PASS; `drawn.voiceC`/учёт колонок консистентны |

Гейты: `npm run typecheck` (`tsc --noEmit`, `package.json:19`), `npx vitest run` — полный прогон, счёт тестов не уменьшается, новые U1–U8 зелёные; после патча — read-only `sha256sum` 11 golden-модулей не изменились, `tests count/tsc` фиксируются в отчёте исполнения (сейчас NOT-VERIFIABLE: не запускалось).

## 5. NOT-VERIFIABLE сейчас и runtime-проверки ПОСЛЕ реализации

**NOT-VERIFIABLE (эта сессия, read-only, без bash/runtime):** фактическая пиксельная картинка после патча; стоимость медианы Δt на каждый кадр (нужен кэш/бенч на 100k кадров); живой микрофон/seek/resize/perf; текущие SHA кодовых файлов и `tests count`; внутреннее поведение `note-checks.ts` (`port-conf-floor` — файл не открывался, цитируется из отчётов); точные строки `useLivePitchFeed.ts:277-282,290-293` (не открывался, из 002/009); производительность агрегации колонок в браузере.

**Runtime-проверки после реализации (протокол PROBE-006, только по OWNER GO):** `?s702=1`, тот же `__probeData` буфер и существующие зонды `__pvizDraw`, `__pviz.geometry()`, `__pviz.selfTest()`, `__pvizStore`, `__pvizFeed`, `__probePixels()`, `__probeStats()`, `__probeSetNow(t)` без нового кода:
1. whole@56.46 (`now=56.46`): `__pvizDraw` `w0/w1`, `byTrack`, `notesDrawn`; `drawn voice` = 583/583 voiced, `style/columns` активны (`fpp≈1.05`), `orangePx` по всей ширине, `selfTest` pass (новый `voice-drawn-coverage` ≥0.98, `accept7-no-glue` с med-Δt не вакуумен).
2. whole@0 idle: `now`/горизонт = `tMaxDrag`, `vis` = 1313 (не 12), `orangePx>0` (не 0), len-1/len-2 сегменты видны (счётчик drawn/dots), 583 voiced представлены.
3. compact@56.46: `orangePx` и `notesDrawn` не хуже PROBE-006 (1424 px / 5 нот), существующий selfTest 24/24 pass без ослабления.
4. «нет склейки»: по `drawn.edges`/колонкам нет ребра через null/gap/смену generation; `st` в отчёте = `~0.042–0.043` (не 1 с).
5. Smoke live-mic/seek/resize (если разрешит OWNER) — отдельным протоколом; до этого NOT-VERIFIABLE.

## 6. Решение о патче и OWNER GO

- **Сейчас: патч НЕ делать.** Этот документ — только спека; файлы/код/конфиги/Git не изменялись; golden #1 и rev 3.4 не тронуты.
- **Требует OWNER GO:** (a) любые правки кода в не-golden файлах `src/components/pitchviz/*` (P0 №1–7, P1 №8–9); (b) любые runtime/браузерные проверки по §5; (c) **любое** касание golden-модулей (`PitchVizBridge.tsx`, `useLivePitchFeed.ts`) — для полной семантики Voice (`source/analyzed`) и канонического `meta.hopSamples`; (d) расширение `contract.ts` `VoiceFrame` (сам файл не golden, но заполнение идёт из golden `useLivePitchFeed`) — отдельным GO; (e) `golden #1`/`rev 3.4`/FROZEN — запрещены без отдельного решения OWNER; (f) если зонд покажет, что причина остаётся в golden-файлах — STOP + OWNER GO (гейт 009).

## Вопросы к 002/009

1. **002:** подтверждаешь, что `conf`/`vetoReason` — только стиль (не рвут сегмент), а Voice-предикат = `f0Cents!==null` (+ присутствующие поля)? Это оставляет 8 uncertain-кадров в линии, а не режет их (PROBE-006: 8/583).
2. **002/009:** `gapLimit = 1.5 × median Δt` (≈64 мс при 43 мс) — принимаем? Пропуск одного кадра (86 мс) считается gap; иначе нужен 2.5×.
3. **002:** whole@0 idle — горизонт `tMaxDrag` с курсором на конце данных или курсор оставить 0 и отключить `fromNow` только в whole? Второй вариант честнее по «пью» курсора, первый проще.
4. **009:** порог `voice-drawn-coverage ≥0.98` (denominator = voiced в окне, 583) или строго 1.0? Null-кадры (730) в знаменатель не входят по контракту.
5. **002/009:** при `fpp>1` колонки заменяют ломаную — принимаем замену инвариантов `accept7-no-glue`/`uncertain-not-solid` на `voice-drawn-coverage` + «нет записей через границу сегмента» (иначе `drawn.edges` пуст и старые проверки становятся вакуумными)?

## SHA прочитанного

Считал ли я SHA файлов: **нет** (нет bash в этой сессии) → SHA кода/CEO-REPLY-02 — NOT-VERIFIABLE. Прочитано (без SHA): `team-m/reports/ceo-outputs/2026-12-16_CEO-REPLY-02.md`; `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md`, `STAGE1-001.md`, `STAGE2-002.md`, `STAGE3-001-RECONCILE.md`, `STAGE4-009.md`, `CHAIN-FINAL-SUMMARY-2026-12-16.md`; код: `src/components/pitchviz/PitchCanvas.tsx`, `core.ts`, `session-viewport.ts`, `notes.ts`, `notes-render.ts`, `contract.ts`; `src/sandbox702/PitchVizBridge.tsx`; `package.json`; `src/components/pitchviz/__tests__/session-viewport.test.ts` (частично).
