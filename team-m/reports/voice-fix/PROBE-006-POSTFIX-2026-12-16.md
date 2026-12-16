# PROBE-006 · POSTFIX · Voice runtime-замер после Voice-фикса v3 · 2026-12-16

**Автор:** 006 (Диагност) · **Режим:** read-only runtime-замер через существующие DEV-зонды (`?s702=1`) и `?pvizSplit=1`; код/конфиги/Git не менялись.
**Основание:** OWNER GO (16.12 ~14:15) — «runtime-замер PROBE-006 ПОСЛЕ Voice-фикса v3 тем же протоколом и тем же реконструированным буфером».
**Протокол-база (PRE):** `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` (SHA `1533e7ff…`) + `.json` (SHA `9f4e03d9…`).

---

## 1. TREE-ID и целостность

| Параметр | Значение |
|---|---|
| ветка / HEAD | `pitch-solutions-2026-12-10` · `37f324059dd51200e5c0fd7bff9b0ad76692be74` (short `37f3240`) |
| DIRTY / `src/` porcelain | **464** / **81** — до замера (14:22) = 81, после (14:35) = 81; **замер не вырос** |
| dev :3000 | `GET /beLive/` → **200**; `/beLive/?s702=1` и `?s702=1&pvizSplit=1` → 200 |
| served-маркеры v3 | `PitchCanvas.tsx` 200: `voice-drawn-coverage`×3, `buildColumnLayer`×2, `voiceStyleOf`×4, `horizonAt`×3, `wholeMode`×3 · `core.ts`: `horizonAt`, `buildColumnLayer`, `medianDeltaSec`, `coverageRatio`, `voiceStyleOf` · `notes-render.ts`: `NOTE_ALPHA`×7, `measureNotes`×2, `voiceBody`×2 · `notes.ts`: `QUANT_PORT`×2 · `PitchFullscreen.tsx`: `presentationMode`×2, `viewport`×3 — **dev отдаёт v3-код** |
| golden 11 модулей | **11/11 SHA = `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource`** — не тронуты |
| тесты (006, независимо) | `npx vitest run …voice-render-contract.test.ts …accept11-axis-independence.test.ts` → **2 files / 37 tests passed** (2.25 s) |

**SHA изменённых файлов (рабочее дерево, 14:32):**
- `src/components/pitchviz/PitchCanvas.tsx` — `de88c6ddd3ebc6cd338edac74d87cb96b759e00662223432f754b67330bcc8b4` (= заявленный `de88c6dd…`)
- `src/components/pitchviz/core.ts` — `9606ec37b34b42c21c60ff5a6c61a943b314729026fb24ac91bb7509913a209a` (= `9606ec37…`)
- `src/components/pitchviz/notes-render.ts` — `0509f2441803e84c6593eea7cdfcf4d5bf6417668d702b8cb2deed2d4728db88` (= `0509f244…`)
- `src/components/pitchviz/notes.ts` — `63c1b62ac317605479958ab6574ac1c0db05698850a77c09e94cef80a30758e6` (= `63c1b62a…`)
- `src/components/pitchviz/__tests__/voice-render-contract.test.ts` — `60b4556d32428faff94c6f9c888cd9a11a4d6f9df726b2ec82c15622112da99c` (= `60b4556d…`)
- `src/components/pitchviz/__tests__/accept11-axis-independence.test.ts` — `56892d34f9819896a7585c971f3a0939b8a50498850fecc8c31d4843efe3da26`
- доп. изменённые/новые в `src/` (входят в baseline 81): `PitchFullscreen.tsx e9bf3e15…`, `RehearsalRail.tsx 7ffb5669…`, `session-viewport.ts a6013bc5…`

## 2. Данные и среда

Тот же детерминированный реконструированный буфер (seed `20261216`, пересобран заново после рестарта сервера):
**voice 1313 кадров / 583 voiced / 730 null** (span 0.37…56.25 s, med Δt **0.043 s**, first voiced 0.37) · **ref 834 / 773 voiced** (0.27…56.26 s, first voiced ref 0.808 s) · `meta`: contract v1, sr/hop/frame 1000, confFloor 0.12, writer bridge, maskId M2, clockMap, `draw.jumpCents=300`.
Публикация — реальным `pitchVizPublish.publish({meta, ref, voice})` + `publishBridgeState({status:'running', message:'probe-reconstructed live buffer', generation:1})`; `store.errors=[]`, `gen=1`.
Страница: `http://localhost:3000/beLive/?s702=1` (и `&pvizSplit=1`), HeadlessChrome/160.0.0.0 (Playwright MCP), 1280×720; онбординг «Пропустить →», трек `probe-voice`, `now` — через `__probeSetNow(t)`; зонды `__pvizDraw`, `__pviz.geometry()`, `__pviz.selfTest()`, `__pvizStore`, `__pvizFeed`, `__probePixels()`, `__probeMeasure()`; пересчёт сегментов/связок реальными функциями `core.ts` (`medianDeltaSec`, `gapLimitOf`, `splitSegments`, `buildColumnLayer`, `framesPerPixel`).
Единственные ошибки консоли — `MicAcquireError: permission-denied` (headless без микрофона, ожидаемо; не рендер).

---

## 3. Ожидание → наблюдение → вердикт (PRE → POST)

| # | Пункт | Ожидание (POST) | PRE (PROBE-006) | POST (наблюдение) | Вердикт |
|---|---|---|---|---|---|
| 1 | **compact @56.46** | notesDrawn 10 (ref 5 + voice 5); selfTest pass; voice alpha 0.8; orangePx ≥1424 | notesDrawn 10; selfTest 24/24; orangePx **1424**, range 0…170 | notesDrawn **10** (byTrack ref 5/d0, voice 5/d0); selfTest **27/27**; `voice-drawn-coverage: 1.000 из 31`; `voice-run-style: ok`; `voice-no-edge-over-segment: ok (21 рёбер, 187 сегм.)`; **orangePx 2069**, range [0,237] (37.0 % ширины); alpha voiceBody **0.8** (`NOTE_ALPHA`, абсолютный; `ctx.save/restore`) | ✅ |
| 2 | **whole @56.46** (playing) | drawn voice 583/583; cols/связка (fpp≈1.05); orangePx по ширине; кирпичи voice не рисуются; coverage 1.0; isEnd false | drawn 583/1313 (44.4 %); fpp 0.0453; сегм. 187 (1×56, 2×41); voice-vis 583/1313; orangePx 15178, range 30…1230; 24/24 | **drawn 583/583** (`voice-drawn-coverage: 1.000 из 583`); **fpp 1.0935** → cols **544**, links **333**; voice-рёбер 333 / сегм. 187; **orangePx 13424**, range **[14,1184]** (frac 0.011…0.943), 19/20 бинов заняты; `endBranch=false`; notesDrawn 196 — measure-проход, voice-кирпичи **не рисуются** (PitchCanvas.tsx:1536-1542); selfTest **27/27** | ✅ |
| 3 | **whole @0 (idle)** | now=0; vis 1313 / 583 voiced; coverage 1.0; horizon=tMaxDrag; isEnd false; orangePx>0; len-1/len-2 видны | now **0.81** (fallback на первый voiced ref); vis **12**, voiced **1**; исключено 1301; orangePx **0**; 1 сегм. len-1 | `now=0` (transport 0); **в окне 1313 / 583 voiced**; `voice-drawn-coverage: 1.000 из 583`; окно −0.3…58.56 (tMax 58.26; horizon=`horizonAt(0,tMaxDrag)=tMaxDrag`); `endBranch=false`; **orangePx 13453**, range [14,1188] (0.011…0.946); сегм. 187: **len-1×56, len-2×41** (cols 542, links 333, falseLinks 0); selfTest **25/26** — см. замечание Z1 | ✅ (с Z1) |
| 4 | **split (`?pvizSplit=1`) @56.46** | весь `layerVoice` (не только 8-с окно ref) | не измерялось | surface compact 640×287; окно ref 53.26…61.26; своя ось Voice `lo=5400, hi=6461`; byTrack **ref 5/d0, voice 98/d23** (= whole!); orangePx **2274**, range **[0,629]** (frac 0…0.983); selfTest **27/27**; `voice-drawn-coverage: 1.000 из 31` (в скоупе ref-окна; полный слой подтверждён byTrack 98/23 и пикселями на 98.3 % ширины) | ✅ |
| 5 | **Нет ложной склейки** | edges/cols без перехода через gap/границу сегмента; voice med ≈0.043; accept7 per-track | step=1 c → gap 1.5 c, accept7 вакуумен | main whole: med **0.043** → gapLimit **0.0645**; links 333, **falseLinks 0**, maxLinkDt **0.043 ≤ 0.0645**; `voice-no-edge-over-segment: ok` (333 рёбер / 187 сегм.); `accept7-no-glue: ok` (1075 рёбер); **dense-gap фикстура** (1670 кадров, дыра 1.3 с, fpp 1.4183): segs **2** [826, 844] границы [0.5…35.98], [37.31…73.56], cols 1178, links 685, **crossGap 0, falseLinks 0, maxLinkDt 0.043**, coverage `1.000 из 1670`, selfTest 22/22 | ✅ |
| 6 | **CEO (a)** ref=[] + voice | voice виден на whole | — | refFrames 0, notesDrawn 98 (voice), coverage `1.000 из 583`, orangePx **13424** [14,1184] (как в main), selfTest 22/22 (ref-зависимые na), скрин `whole-fixture-a-emptyRef.png` | ✅ |
| 6 | **CEO (b)** короткий ref + длинный voice | voice 583/583 | — | ref 71 кадр / 58 voiced (5.0 с): refFrames 71; voice coverage `1.000 из 583`; orangePx 13424 [14,1184] по всей ширине; selfTest 24/24; скрин `whole-fixture-b-shortRef.png` | ✅ |
| 6 | **CEO (c)** длинный ref + короткий voice | voice 43/43, без обрезки ref | — | voice 109 кадров / 43 voiced (5.0 с): coverage `1.000 из 43`; orangePx **837**, range **[14,111]** = ожидаемый X voiced [14,111]; notes ref 98 + voice 7; selfTest 27/27; скрин `whole-fixture-c-shortVoice.png` | ✅ |
| 6 | **CEO (d)** singleton/короткие сегменты сохраняются | len-1/len-2 не теряются | len-1/len-2 не рисовались (44.4 %) | синтетика 15 кадров: segs `[1,2,6,2,4]` (len-1×1, len-2×2), coverage `1.000 из 15`, cols 15 (≥1 на сегмент); ожидаемый X [297,1182] → пиксели **[295,1182]**; byTrack voice n2/d3; selfTest 22/22; скрин `whole-fixture-d-singletons.png` | ✅ |
| 6 | **CEO (e)** временная сетка | линейная X(t), курсор/окно верные | — | compact: окно 53.26…61.26 (8 с), voice 53.26…56.25 → ожидаемо 37.4 % ширины → orangeFracRange **[0,0.370]**; whole: ожидаемый X voiced **[14,1185]** → пиксели **[14,1184]**; idle [14,1188]; dense [13,1210] при ожидаемом [0.5→…73.56→] полном покрытии; `now` в draw = 56.46 / 0 ровно | ✅ |
| 6 | **CEO (f)** нет соединения через gaps | links только внутри сегментов | — | main 333 links / 0 false / max 0.043 ≤ 0.0645; dense-gap: 685 links, **crossGap 0**, false 0; `voice-no-edge-over-segment: ok` (сегм. 187 / 2), `accept7-no-glue: ok` | ✅ |
| 6 | **CEO (g)** кирпичи не доминируют контур в whole | voice-кирпичи не рисуются; контур по ширине | voice-кирпичи рисовались (n98) поверх линии | voice bricks в whole — только `measureNotes` (PitchCanvas.tsx:1536-1542), ref-кирпичи в `?s702=1` прозрачны; контур оранжевый по **94.3 %** ширины (13424 px, range 14…1184); N1 `плашек в 8 с: 7`, N4 `медиана ноты 0.34 с`; скрин `whole-56.46.png` | ✅ |

**Визуальная сверка скринов (006 видит изображения):** `compact-56.46.png` — 5 оранжевых нот-кирпичей голоса в левой трети (37 %) + хэтч-полоса снизу; `whole-56.46.png` — оранжевые штрихи/точки по всей ширине до курсора у правого края; `whole-0-idle.png` — та же картина по всей ширине, курсор слева (x≈14), пустого полотна нет; `split-compact-56.46.png` — оранжевый контур голоса по всей ширине панели (98 %); `whole-fixture-a/b` — полная картина voice; `whole-fixture-c` — оранжевый только слева ~9 % (короткий voice, ref скрыт в clean); `whole-fixture-d` — редкие маркеры точно в 5 позициях (10/20/30/40 с).

---

## 4. Замечания (не блокируют Voice-фикс, для решения 007/OWNER)

- **Z1 · selfTest на `now=0` ровно: `25/26`, FAIL `accept11-scales`** («шкалы различны»). Причина: `windowFor('word', 0)` даёт окно [−0.75, 0.75], а первый voiced ref — 0.808 с → `honestRange` = `null` → проверка требует три непустых диапазона. Логика проверки **идентична HEAD** (`git show HEAD:…PitchCanvas.tsx` строки 1592–1602), т.е. это **pre-existing артефакт самопроверки на t≈0**, не регрессия v3; при `now=0.81` (как в PRE) — PASS. В `voice`-проверках и рендере всё зелёное (`voice-drawn-coverage 1.000 из 583`). Если нужно 26/26 на idle — в `accept11-scales` добавить `na` при пустом word-окне (рецепт, не применял).
- **Z2 · split `voice-drawn-coverage` считает скоуп по ref-окну** (31 voiced), а не по всей `layerVoice` (583); полный слой в split подтверждён byTrack voice 98/d23 (= whole) и пикселями на 98.3 % ширины. Кандидат на уточнение проверки (не применял).
- **Z3 · alpha 0.8** подтверждена кодом (`NOTE_ALPHA.voiceBody=0.8`, локальный save/restore `notes-render.ts:7-13,48`) и `voice-run-style: ok`; прямого попиксельного замера alpha тела кирпича не делал.
- **Z4 · тесты:** 006 прогнал только 2 файла (37 тестов, passed); заявленные 007 «51/51» по остальным файлам 006 не перепроверял.

## 5. NOT-VERIFIABLE (границы замера)

- live-микрофон / живая сессия бриджа (только реконструированный probe-буфер; в headless mic permission-denied — ожидаемо).
- Реальный seek/перемотка трека, `resize` окна, производительность/FPS.
- Fullscreen открыт **реальным кликом кнопки «весь трек»** (DOM `.click()` — обработчик UI сработал, диалог `aria-label="Пич: весь трек"`), но без pointer-событий Playwright и без ручной оценки Никиты.
- Owned-вкус «красиво/ступени» — замер объективный (coverage/пиксели/связки), финальная визуальная оценка OWNER.

## 6. Вывод

**Фикс подтверждён.** Все пункты ожидания POST выполнены в runtime на том же буфере и протоколе:
- `whole@56.46`: **583/583 (100 %)** voiced отрисованы (PRE 44.4 %), `fpp 1.0935` → колонки+связки (544 cols / 333 links), 0 ложных связей, 27/27 selfTest;
- `whole@0`: **now=0**, все **1313/583** кадров в окне (PRE 12/1), `orangePx 13453` (PRE 0), horizon=tMaxDrag, isEnd=false, len-1×56 / len-2×41 сохранены;
- `compact@56.46`: 10 нот, orangePx 2069 (≥1424), 27/27;
- `split`: вся `layerVoice` (byTrack 98/23; пиксели на 98.3 % ширины);
- CEO-критерии (a)–(g) — все ✅ (включая dense-gap фикстуру: crossGap 0);
- TREE-ID: HEAD `37f3240`, src porcelain **81** без роста, golden 11/11 не тронуты, dev :3000 отдаёт v3-код.
Замечания Z1–Z4 — уточнения самопроверки/границ, не дефекты Voice-рендера.

**Скриншоты:** `team-m/reports/voice-fix/probe-postfix-2026-12-16/` — `compact-56.46.png c3dece3f…`, `whole-56.46.png e0e4da69…`, `whole-0-idle.png ac46b622…`, `split-compact-56.46.png 51defb4a…`, `whole-fixture-a-emptyRef.png 0c71ae51…`, `whole-fixture-b-shortRef.png 2c607690…`, `whole-fixture-c-shortVoice.png 793e1178…`, `whole-fixture-d-singletons.png a54c99e0…`.
**JSON:** `PROBE-006-POSTFIX-2026-12-16.json`.

— 006, 2026-12-16 14:35
