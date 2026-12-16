# Pitch engine · механика контура · источники

> Визуал · 16.12.2026 · ветка `pitch-solutions-2026-12-10`, HEAD `37f3240`.
> Каждая цифра/надпись в `index.html` — из прочитанных файлов ниже (`file:line` + SHA256 на момент сборки).
> Что не читал/не проверял — написано прямо («не проверено»).

## 1. Код (только чтение)

| Файл | SHA256 | Что взято |
|---|---|---|
| `src/components/pitchviz/core.ts` | `9606ec37b34b42c21c60ff5a6c61a943b314729026fb24ac91bb7509913a209a` | `splitSegments` :113-144 (null/none/residue, Δt≤0, gap, generation/sourceInstance, подтверждённый скачок, спайк→точка); `gapLimitOf` :44; `horizonAt` :57; `lodColumns` :59-61; `framesPerPixel` :64-65; `dragEnd` :47-54; `styleOf` :147-154; `buildColumnLayer` :259-299; `voiceStyleOf` :300-302 |
| `src/components/pitchviz/PitchCanvas.tsx` | `6f8ef4a5d0ef9f9402096511cb0de98d03d0f40702c31fb202736a4a57053456` | цвета `ref '#60A5FA'`, `voice '#FFB020'` :84; `FUTURE_EPS_SEC`/`fromNow` :881-883; LOD/колонки/связки :1407-1442 (alpha колонок :1422); len-1/len-2/точки :1458-1501; voice-слой и выключение кирпичей в whole :1529-1548 (ветка :1538-1542); F1-отрисовка :1295-1351, приоритет F1 :1558-1560; ref-слой :1579-1587 |
| `src/components/pitchviz/PitchFullscreen.tsx` | `06f6704a254c96665fdc29232aece20ead375cc53c71a07680aa75aa291ae73a` | `wholeSurface={mode === 'whole'}` :89 |
| `src/components/pitchviz/notes.ts` | `63c1b62ac317605479958ab6574ac1c0db05698850a77c09e94cef80a30758e6` | `QUANT_PORT` :23-26 (confFloor 0.5, octaveMin 10 / max 14, confirm 3, gap 0.150, minDur 0.060, hatchMin 0.300); `anchorWindow` :120-124 |
| `src/components/pitchviz/notes-render.ts` | `0509f2441803e84c6593eea7cdfcf4d5bf6417668d702b8cb2deed2d4728db88` | `NOTE_ALPHA` :7-14 (voiceBody 0.8, refBody 0.95, devHi 0.16, dots 0.8); абсолютный alpha тела :77; точки :86-92; `measureNotes` :23-36 |
| `src/components/pitchviz/session-viewport.ts` | `a6013bc5ea710429eec8b9691ecfdba8b756fe95e4fb12ce80053545d1659af8` | span окна word 1.5 / line 8 / block 40 :71; whole-окно `[-0.3, tMax+0.3]` :74-75 |
| `src/components/pitchviz/contract.ts` | `927492c8220a040e93b13bea1c2edf0ebb81eb651e1111d0a9f2a501b5587ea8` | `Frame` / `VoiceFrame` :13-35; `DRAW_DEFAULT` :88; `adaptV1` :175-259 |
| `src/sandbox702/pitch/reference-line.ts` | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` | `REFERENCE_CANON` :67-74 (mode med7, width 7, avg 3, gapMs 200, markerThreshold 180, unwrap false); `filterReferenceContour` :110+ |
| `src/sandbox702/PitchVizBridge.tsx` | `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443` | живой meta: `sr: 1000, hopSamples: 1000, frameSamples: 1000` :309, `draw { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 }` :304-318 |
| `src/components/pitchviz/reference-line-feed.ts` | `28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820` | «563/902 скачка» в живом пути :1-8 |

## 2. Отчёты и замеры (только чтение)

| Документ | SHA256 | Что взято |
|---|---|---|
| `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` | `1533e7fff97ee63926aeadf8893ff023a93a302ed681c0f0f6294ee9008cf8d9` | PRE (до v3): whole@0 `now 0.81`, 12/1 кадров, исключено 1301, orangePx 0; whole@56.46: 583/1313 (44.4 %), fpp 0.0453, 187 сегментов (len-1×56, len-2×41, 3–5×60, 6–10×30), 575 solid / 8 uncertain, 12 смен стиля, 27 точек, orangePx 15178; compact 1424; selfTest 24/24 |
| `team-m/reports/voice-fix/PROBE-006-POSTFIX-2026-12-16.md` | `84db2093e6c08214e61126ec5a75a3789d240b303b8ee3794e38483df1c96d5d` | после v3 (PRE-Z5): drawn 583/583, fpp 1.0935 → cols 544 / links 333 / falseLinks 0 / maxLinkDt 0.043; whole@0 now 0, 1313/583, orangePx 13453; whole@56.46 orangePx 13424; compact 2069 / 10 нот; dense 40959; selfTest 27/27 |
| `team-m/reports/voice-fix/PROBE-006-POSTFIX-Z5-2026-12-16.md` | `83aef027053136cfcc7005fa99ca7c3ecd0851657d06cf0b003b1a2140afe2c4` | Z5: 0 voice-fill (21 и 24 кадра), measure 196 нот; orangePx whole@56.46 1703, whole@0 1720, dense 4079, a 1583 / b 1703 / c 172 / d 211; compact 2054; split 2271 (byTrack 98/23, ось 5400–6461); idle cols 542 / links 333; selfTest 25/26 при now=0 (Z1); §5 NOT-VERIFIABLE (live-mic, seek, resize, perf) |
| `team-m/reports/quality-gate/702_1-PROBE-006-POSTFIX-VERIFY-Z5-2026-12-16.md` | `002c9f5abd442b1d1e8327e83b14b5547953bb051589afe40e14ff52748ef348` | итог CONFIRMED; §3 тест whole-voice-bricks не тавтологичен; §4 оговорки (fill() не ловит fillRect; pixel-alpha; compact −0.7 %); §5 Z1/Z2/Z3 |
| `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-v0.2.2-2026-12-16.md` | `6289c5913e5c56c6e47925d37a0e9b7d11bcf3791fdf758fb2be3725b05f8119` | §1: hop 1024 / 48 кГц = 21.3333 мс, frame 2048; слои R (primary) / C (контроль) / L (вторичные); golden `statsDet` (med7, jumpCents 600, gapMs 200, markerThresholdCents 180); три источника S/A/P, pYIN — comparator |
| `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-v3-ERRATA-2026-12-16.md` | `131e9cd4a4358491989cc1dce8cad8b73be21afe21426386392bb5c8514c2b84` | §5 определение связки колонок (dx 1–2, порог 1.5×med), LOD-ветки (≤1 ломаная; 1–1.5 колонки+связка; >1.5 колонки), гистерезис 1.05/0.95; §6 wholeMode без условия ref>200 |
| `team-m/reports/visual/BRIEF-2026-12-16.md` | — (задание) | структура темы №1, список первоисточников |

## 3. Что упрощено (рисунки условные)

- **Формы кривых на канвасах сгенерированы детерминированно** (seed 20261216 / 7719) по тем же параметрам, что в замерах:
  голос — 1313 кадров, 583 voiced, медиана Δt ≈ 0.043 с, 56 сегментов длины 1 и 41 длины 2; эталон — 834 кадра / 773 voiced, Δt ≈ 0.067 с.
  Это иллюстрация формы, **не пиксельная копия** экрана.
- **Цвет/alpha на миниатюрах** подобраны для читаемости. В продукте: колонки voice alpha 0.12 / ref 0.14 (`PitchCanvas.tsx:1422`),
  линия voice 1.8 px (`:1537`), кирпичи voice 0.8 / ref 0.95 (`notes-render.ts:7-14`).
- **Окно на канвасе `screen`** (слой «Экран») — иллюстративное (30–38 с), чтобы было видно оба контура.
  В канвасе `winCompact` — реальное окно замера 53.26…61.26 при now = 56.46 (voice занимает 37 % ширины, как в замере).
- **«Точки-спайки 27»** — число из PRE-замера (whole@56.46, `dotsDrawn`); в Z5 отдельно не пересчитывалось.

## 4. Не проверено / границы

- **live-микрофон и живая сессия бриджа** — не проверено: замер шёл на реконструированном probe-буфере (seed 20261216) в headless Chrome; `MicAcquireError: permission-denied` ожидаемо (Z5 §2).
- **seek / перемотка, resize окна, производительность / FPS** — не проверено (Z5 §5).
- **pixel-alpha кирпича** — не измерялся попиксельно; alpha 0.8 подтверждена кодом и selfTest (verify §4-5).
- **Ветка fpp > 1.5 («только колонки»)** — замера с fpp > 1.5 нет; показано по коду (`PitchCanvas.tsx:1418` + errata §5), помечено «не проверено».
- **Z1** — `accept11-scales` FAIL при ровно now = 0 (word-окно [−0.75; 0.75] без voiced ref, первый voiced ref 0.808 с): поведение идентично HEAD, не регрессия Voice-фикса.
- **Z2** — split `voice-drawn-coverage` считает скоуп по ref-окну; полный слой подтверждён byTrack 98/23 и пикселями на 98.3 % ширины.
- **F1 accuracy и октавы** — отдельный контур QG F1 (`R` primary, `L` secondary; pYIN — comparator, не истина); Voice-фикс их не лечит и не должен.
- **Визуал сам рантайм не запускал**: числа взяты из отчётов 006 и verify 702_1, код читал. HTML открыт локально в браузере (Playwright), ошибок JS нет.
