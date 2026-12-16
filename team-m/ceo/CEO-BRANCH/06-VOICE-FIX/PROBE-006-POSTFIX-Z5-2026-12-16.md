# PROBE-006 · POSTFIX Z5 · Runtime re-probe после MICRO-PACK Z5 (`wholeSurface`) · 2026-12-16

**Автор:** 006 (Диагност) · **Режим:** read-only runtime-замер через существующие DEV-зонды (`?s702=1`) и `?pvizSplit=1`; код/конфиги/Git не менялись; golden #1 / contract rev 3.4 не трогались.
**Основание:** OWNER GO (16.12 ~15:45) — «re-probe тем же протоколом после Z5: fullscreen whole не рисует voice-кирпичи, контур полный».
**Предыдущий замер (PRE-Z5):** `team-m/reports/voice-fix/PROBE-006-POSTFIX-2026-12-16.md` SHA `84db2093…` + `.json` SHA `94e30d8a…`.
**Протокол-база:** `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` SHA `1533e7ff…` + `.json` `9f4e03d9…`.

---

## 1. TREE-ID и целостность

| Параметр | Значение |
|---|---|
| ветка / HEAD | `pitch-solutions-2026-12-10` · `37f324059dd51200e5c0fd7bff9b0ad76692be74` (short `37f3240`) |
| DIRTY / `src/` porcelain | **465** / **82** — до замера (15:43) = 82, после (15:53) = 82; **замер не вырос** |
| dev :3000 | `GET /beLive/` → **200**; `/beLive/?s702=1` и `?s702=1&pvizSplit=1` → 200 |
| served-маркеры Z5 | `PitchCanvas.tsx` 200: **`wholeSurface`×4** · `PitchFullscreen.tsx` 200: **`wholeSurface`×1** — **dev отдаёт Z5-код** (hard reload, каждый сценарий — свежая навигация) |
| golden 11 модулей | **11/11 SHA = `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource`** — не тронуты |
| тесты (006, независимо) | `npx vitest run …voice-render-contract.test.ts …accept11-axis-independence.test.ts …whole-voice-bricks.test.tsx` → **3 files / 39 tests passed** (15:43); `whole-voice-bricks.test.tsx` отдельно — **2/2** (15:51) |

**SHA изменённых файлов Z5 (рабочее дерево, 15:43):**
- `src/components/pitchviz/PitchCanvas.tsx` — `6f8ef4a5d0ef9f9402096511cb0de98d03d0f40702c31fb202736a4a57053456` (= заявленный `6f8ef4a5…`; PRE-Z5 было `de88c6dd…`). Якоря: prop `:68`, прокидка `:140/149/150`, draw-call `:549` (`!!propsRef.current.forceWindow || !!propsRef.current.wholeSurface`), whole-ветка `:1538–1541` (`measureNotes` без `paintNotes`).
- `src/components/pitchviz/PitchFullscreen.tsx` — `06f6704a254c96665fdc29232aece20ead375cc53c71a07680aa75aa291ae73a` (= заявленный `06f6704a…`; PRE-Z5 `e9bf3e15…`). Якорь: `:89 wholeSurface={mode === 'whole'}`.
- `src/components/pitchviz/__tests__/whole-voice-bricks.test.tsx` — `d544c38ece563abfce61d0b9fdde54039a142b63629d3cb54db8d01643fe832c` (= заявленный `d544c38e…`; новый файл, +1 к src-porcelain: 81 → 82).

## 2. Данные и среда

Тот же детерминированный реконструированный буфер (seed `20261216`, пересобран заново):
**voice 1313 кадров / 583 voiced / 730 null** (span 0.37…56.25 s, med Δt **0.043 s**, first voiced 0.37) · **ref 834 / 773 voiced** (0.27…56.26 s, first voiced ref 0.808 s) · `meta` прежний (contract v1, sr/hop/frame 1000, confFloor 0.12, writer bridge, maskId M2, `draw.jumpCents=300`). Публикация — реальным `pitchVizPublish.publish({meta, ref, voice})` + `publishBridgeState({status:'running', message:'probe-reconstructed live buffer', generation:1})`; `errs=[]`.
Страница: `http://localhost:3000/beLive/?s702=1` (и `&pvizSplit=1`), HeadlessChrome/160.0.0.0 (Playwright MCP), 1280×720; онбординг «Пропустить →», трек `probe-voice`, `now` — через `__probeSetNow(t)`; зонды `__pvizDraw`, `__pviz.geometry()`, `__pvizStore`, `__probePixels()`, `__probeMeasure()`, `__PROBE_WHOLE_METRICS()`; пересчёт сегментов/связок реальными функциями `core.ts` (`medianDeltaSec`, `gapLimitOf`, `splitSegments`, `buildColumnLayer`, `framesPerPixel`).
Единственные ошибки консоли — `MicAcquireError: permission-denied` (headless без микрофона, ожидаемо; не рендер).

**Инструментация «фактически нарисованных кирпичей»:** monkeypatch `CanvasRenderingContext2D.prototype.fill` (path-fill, которым рисуются кирпичи через `rr()` в `notes-render.ts`) — на каждый вызов лог `{fillStyle, globalAlpha, inDialog}`; группировка вызовов в кадры (разрыв > 4 мс). Voice-тело = `#ffb020` @ alpha **0.8**, devHi = `#ffb020` @ 0.16. Контурные колонки рисуются `fillRect` (`PitchCanvas.tsx:1310,1425`) и в `fill()`-лог не попадают — контур проверен отдельно: coverage + `col`/`link` пересчёт + пиксели (`orangePx`, `orangeRange`, `orangeFracRange`). В clean-режиме `?s702=1` ref-кирпичи прозрачны (`rgba(0,0,0,0)@0.95/@0.16`) — их `fill()`-вызовы в логе есть, к voice не относятся.

---

## 3. Ожидание → наблюдение → вердикт (PRE-Z5 → Z5)

| # | Пункт | Ожидание (POST-Z5) | PRE-Z5 | POST-Z5 (наблюдение) | Вердикт |
|---|---|---|---|---|---|
| 1 | **whole @56.46 · voice-кирпичи НАРИСОВАНЫ** | **0** | рисовались (alpha 0.8; orangePx 13424) | **0 voice-fill на 24 кадрах отрисовки диалога** (`#ffb020`@0.8 — ноль; второй прогон 21 кадр — тоже 0). В `fill()`-логе только `rgba(0,0,0,0)@0.95` и `rgba(0,0,0,0)@0.16` (прозрачные ref-кирпичи clean-режима). `notesDrawn 196` (ref 98/d4, voice 98/d23) — **measure-проход** `measureNotes` (PitchCanvas.tsx:1538–1541), кирпичи не рисуются; `endBranch=false` | ✅ |
| 2 | **whole @56.46 · контур** | drawn 583/583; cols 544 / links 333; falseLinks 0; maxLinkDt≈0.043; selfTest pass | coverage 1.000 из 583; cols 544; links 333; fl 0; mld 0.043; 27/27 | coverage **1.000 из 583** (`voice-drawn-coverage`); `voice-no-edge-over-segment: ok` (333 рёбер / 187 сегм.); med 0.043 → gap 0.0645; fpp **1.0935** → **cols 544, links 333**, **falseLinks 0**, **maxLinkDt 0.043**; exp X [14,1185] → px **[14,1182]**; orangePx **1703**, range **[14,1182]** (frac 0.011…0.941 = **94.1 % ширины**) — контур по ширине, кирпичей нет; `accept7-no-glue: ok` (1075); selfTest **27/27** | ✅ |
| 3 | **whole @0 (idle)** | now=0; vis 1313/583; coverage 1.000; horizon=tMaxDrag; isEnd false; orangePx>0; len-1×56 / len-2×41 | now 0; 1313/583; coverage 1.000; orangePx 13453 [14,1188]; 25/26 (Z1); len1 56/len2 41 | now **0**; окно −0.3…**58.56** (tMax **58.26**, w1 = tMax+0.3 → horizon=`tMaxDrag`); в окне **1313/583**; coverage **1.000 из 583**; `endBranch=false`; fpp 1.0898 → cols **542**, links **333**, falseLinks 0, maxLinkDt 0.043; segs 187: **len-1×56, len-2×41**; orangePx **1720**, range **[14,1186]** (0.011…0.944) — контур по ширине, кирпичей нет; exp X [14,1189]; selfTest **25/26** — FAIL `accept11-scales` (**Z1**, pre-existing) | ✅ (с Z1) |
| 4 | **compact @56.46** | voice-кирпичи РИСУЮТСЯ (`wholeSurface=false`); orangePx ≥1424; notesDrawn 10; selfTest pass | notesDrawn 10; 27/27; orangePx 2069 [0,237] | **voice-кирпичи рисуются**: `fill()`-лог — **5 × `#ffb020@0.8` на кадр** (16/16 кадров; + 5×@0.16 devHi, 5×@1), окно 53.26…61.26; notesDrawn **10** (byTrack ref 5/d0, voice 5/d0); selfTest **27/27**; coverage `1.000 из 31`; orangePx **2054** [0,237] (frac 0…0.37; PRE-Z5 2069, Δ −15 px / 0.7 %, порог ≥1424) | ✅ |
| 5 | **split (`?pvizSplit=1`) @56.46** | весь `layerVoice`, без регрессий | surface compact; byTrack ref 5/d0, voice 98/d23; orangePx 2274 [0,629] (0…0.983); 27/27; coverage 1.000 из 31 | surface compact 640×287; окно ref 53.26…61.26; **byTrack ref 5/d0, voice 98/d23 (= whole)**; notesDrawn 103, dotsDrawn 23; orangePx **2271**, range **[0,629]** (frac 0…**0.983**); selfTest **27/27**; `voice-drawn-coverage: 1.000 из 31` (скоуп ref-окна — Z2; полный слой подтверждён byTrack 98/23 и 98.3 % ширины) | ✅ |
| 6 | **dense-gap (1670, дыра 36.0–37.3 с)** | без ложной склейки | segs [826,844]; cols 1178; links 685; crossGap 0; fl 0; mld 0.043; coverage 1670; 22/22; orangePx 40959 | now 74, окно −0.3…76.3; coverage **1.000 из 1670**; segs **2 [826, 844]**, bounds [0.5…35.98], [37.31…73.56]; med 0.043, gap 0.0645, fpp 1.4183 → cols **1178**, links **685**, **crossGap 0**, **falseLinks 0** (проверено по неокруглённым границам), maxLinkDt **0.043**; `voice-no-edge-over-segment: ok` (685 / сегм. 2); selfTest **22/22**; orangePx **4079** [13,1210] (контур; кирпичей нет); notesDrawn 116 / dots 1 — measure | ✅ |
| 7 | **фикстуры (a)–(d)**, brief | voice виден; len-1/len-2 живы | a 13424; b 13424; c 837; d 355 | **a (ref=[])**: 22/22; coverage 1.000 из 583; cols 544 / links 333 / fl 0; orangePx **1583** [14,1182] · **b (short ref 71 кадр/59 voiced)**: 24/24; coverage 1.000 из 583; notes ref 7/d1 + voice 98/d23; orangePx **1703** [14,1182] · **c (short voice 109/43)**: 27/27; coverage 1.000 из 43; exp X [14,111] → px **[14,111]**; orangePx **172**; notes ref 98/d4 + voice 7/d4 · **d (синтетика 15)**: 22/22; segs 5 (len1 1, len2 2); cols 15; coverage 1.000 из 15; exp X [297,1182] → px **[295,1182]**; orangePx **211** | ✅ |

**Δ PRE-Z5 → Z5 (кирпичи ушли, контур остался):**
- orangePx: whole@56.46 **13424 → 1703** (−87.3 %), range [14,1184] → [14,1182]; whole@0 **13453 → 1720** (−87.2 %), [14,1188] → [14,1186]; dense-gap **40959 → 4079** (−90.0 %); фикстуры: a 13424 → **1583**, b 13424 → **1703**, c 837 → **172**, d 355 → **211**.
- Контур whole: 583/583, cols 544, links 333, falseLinks 0, maxLinkDt 0.043 (идентично PRE-Z5); idle cols 542 / links 333, len-1×56 / len-2×41.
- compact 2069 → 2054 (Δ −0.7 %, диапазон тот же); split 2274 → 2271 (Δ −3 px, диапазон/плёт 0.983 тот же).

**Визуальная сверка скринов (006 видит изображения):** `whole-56.46-postz5.png` — только тонкий оранжевый контур по всей ширине, оранжевых кирпичей нет, курсор у правого края; `whole-0-idle-postz5.png` — тот же контур по всей ширине, курсор слева (x≈14), кирпичей нет; `compact-56.46-postz5.png` — 5 оранжевых нот-кирпичей голоса в левой трети (37 %) + хэтч-полоса снизу; `split-compact-56.46-postz5.png` — оранжевый контур по всей ширине панели (98 %); `whole-dense-gap-postz5.png` — контур двумя сегментами с разрывом, без кирпичей.

---

## 4. Пояснения (measure vs paint; Z1–Z2)

- **`notesDrawn`/`byTrack` в whole ≠ нарисованные кирпичи.** В whole-ветке (PitchCanvas.tsx:1538–1541) вызывается `measureNotes(..., notesOut)` пока `!isEnd(now, tMaxNow)` — счётчики `notesOut` (196 = ref 98 + voice 98, d4/d23), `N1/N4` считаются по ним. Вызовов `paintNotes` (и `ctx.fill()` с цветом `#ffb020`/alpha 0.8) в диалоге **0** — измерено monkeypatch-логом, не по коду. Это ровно то поведение Z5, что задумано: кирпичи не рисуются, measure-проход остаётся.
- **Почему orangePx упал, а контур на месте.** Кирпичи (толстые плашки alpha 0.8) давали основную оранжевую массу пикселей; контурные колонки — 1px (`fillRect`), их 1703 px по 94.1 % ширины (whole@56.46) / 1720 px по 94.4 % (idle) / 4079 px (dense). Снижение orangePx — ожидаемый эффект Z5, не потеря контура; coverage 583/583, cols 544, links 333, falseLinks 0, maxLinkDt 0.043.
- **Z1 (без изменений):** на `now=0` ровно `selfTest` 25/26, FAIL `accept11-scales` — pre-existing логика проверки в HEAD (word-окно [−0.75, 0.75] без voiced ref, первый voiced ref 0.808 с); при `now=0.81` PASS; не регрессия Z5.
- **Z2 (без изменений):** split `voice-drawn-coverage` считает скоуп по ref-окну (31 voiced), полный слой подтверждён byTrack voice 98/d23 и пикселями на 98.3 % ширины.

## 5. NOT-VERIFIABLE (границы замера)

- live-микрофон / живая сессия бриджа (только реконструированный probe-буфер; в headless mic permission-denied — ожидаемо).
- Реальный seek/перемотка трека, `resize` окна, производительность/FPS.
- `fill()`-инструментация покрывает path-fill (кирпичи/точки), но не `fillRect` (контурные колонки) — контур подтверждён пиксельным замером + coverage/col/link-пересчётом.
- Fullscreen открыт кликом кнопки «весь трек» (DOM `.click()`, диалог `aria-label="Пич: весь трек"`), без pointer-событий Playwright и без ручной оценки Никиты.
- `tsc --noEmit` и полный прогон всех тестов 006 не перепроверял (прогнаны 3 файла 39/39 + golden 11/11); заявлено 007: tsc 0.
- Owned-вкус «красиво/ступени» — замер объективный (coverage/пиксели/связки), финальная визуальная оценка OWNER.

## 6. Вывод

**Z5 исправлен — подтверждено runtime-замером.** Voice-кирпичи в fullscreen whole **фактически не рисуются** (0 voice-fill на 21 и 24 кадрах отрисовки диалога), `notesDrawn 196` — только measure-проход; контур полный: **583/583**, fpp 1.0935 → **cols 544 / links 333**, **falseLinks 0**, **maxLinkDt 0.043**, selfTest **27/27**; whole@0 idle: now=0, 1313/583, coverage 1.000, horizon=tMaxDrag, isEnd false, len-1×56 / len-2×41, контур по ширине (94.4 %); **compact не регрессировал** (кирпичи рисуются: 5×`#ffb020@0.8` на кадр, orangePx 2054 ≥ 1424, notesDrawn 10, 27/27); **split** без регрессий (2271 px, 0.983, 27/27); dense-gap и фикстуры (a)–(d) — ✅.
TREE-ID: HEAD `37f3240`, src porcelain **82** до и после замера (не вырос), golden 11/11 не тронуты, dev :3000 отдаёт Z5-код (`wholeSurface`×4 / ×1), SHA совпали с заявленными 007. Замечания Z1–Z2 — прежние, не дефекты.

**Скриншоты:** `team-m/reports/voice-fix/probe-postfix-2026-12-16/` —
`compact-56.46-postz5.png 48704254…`, `whole-56.46-postz5.png e700b75d…`, `whole-0-idle-postz5.png adf10b14…`, `split-compact-56.46-postz5.png a68011d3…`, `whole-dense-gap-postz5.png 8a07dbb9…`.
**JSON:** `PROBE-006-POSTFIX-Z5-2026-12-16.json`.

— 006, 2026-12-16 15:55
