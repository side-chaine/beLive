# VOICE FIX CONTRACT v3 · ERRATA · 2026-12-16

> 001 (reconcile STAGE5) на STAGE4-009 «PASS С УСЛОВИЯМИ». Только исправления к v2; остальное без изменений.
> READ-ONLY, патч не пишется. Проверено по `009-FINAL-REVIEW` и `accept11-axis-independence.test.ts`.

## 1. Blocker · effective alpha кирпичей

**Снять multiply на base 0.16.** Точное правило: убрать внешние присваивания `ctx.globalAlpha = 0.16` в `PitchCanvas.tsx:1461` (voice) и `:1500` (ref), оставив `save/restore` (`:1460-1463`, `:1499-1504`) как защиту контекста. В `notes-render.ts` alpha задаются **абсолютно**: voice body `0.8` (`:47`), ref body `0.95` (`:47`), devHi-полоса `0.16` (`:42`), штриховка `0.45`/`1` (`:24`), dots `0.8` (`:57`); сбросы `globalAlpha = 1` (`:26,45,49,64`) заменить на локальный `save()/restore()` вокруг тела `paintNotes` (не перетирать и не умножать вызывающего). Effective alpha compact voice = **0.8** (сейчас 0.8; `0.16×0.8=0.128` отвергнуто) → `orangePx≥1424` достижим; тест «alpha voice-кирпича = 0.8, не 0.128».

## 2. Major 1 · сигнатура `selfTest`

`selfTest(p, drawn, now, host, noted = [], fixture = false, env?: SelfTestEnv)` — 7-й **опциональный** параметр:
`SelfTestEnv = { tMaxDrag: number; view: { w0: number; w1: number; lo: number; hi: number } | null; horizon: number; medRef: number; medVoice: number }`.
Прокидка: в `PitchCanvas` обновлять `envRef.current` в RAF/draw (`tMaxDrag`, `viewRef.current`, `horizon`, `medRef`, `medVoice`), а в зонде `:566` звать `selfTest(payRef.current, drawnRef.current, nowRef.current, hostRef.current, notesRef.current, fixFlagRef.current, envRef.current)`. Чистота функции сохраняется (всё через аргумент). **Валидация env:** если `env` отсутствует или не содержит всех числовых полей + `view`‑объекта — игнорировать целиком и работать по legacy-default (`tMaxDrag=tMaxS`, `view=null`, med=`stepSec(d)`); это гарантирует, что `accept11-axis-independence.test.ts:57-65` (7-й аргумент `{w0,w1,lo,hi}`) остаётся зелёным и checks совпадают без/с «лишним view». Новые env-кейсы — отдельным тестом, старый не менять.

## 3. Major 2 · `tMaxDrag` не трогает span/seamShare

Из списка `tMaxDrag` **исключить** `PitchCanvas.tsx:1683` и `:1696`. `spanS :1683` и `haveSpan :1696` остаются **по `ref`**: `seamShare :1684` — доля ref-швов от ref-span (`d.seams` — ref-клок); `accept11-scales :1698-1702` — guard «трасса ref <12 c → n/a». `tMaxDrag` идёт только в `tMaxNow :1434-1437` (объединить с live-веткой), `isEnd :1477`, `:1590`, и selfTest `:1737` `tMaxS → tMaxDrag` через `env` (для `runNoteChecks` → `isEnd`/`N6-end-empty note-checks:57`).

## 4. Major 3 · `origin` у `DrawnEdge` и F1-рёбра

В `DrawnEdge` (`core.ts:180-182`) добавить `origin?: 'frames' | 'cols' | 'f1'`. Проставлять: `'f1'` в `paintF1Reference` (`PitchCanvas.tsx:1232-1239`, цикл `:1228-1240`); `'frames'` в `paint` (`:1395-1400`); `'cols'` у соединителей колонок (новый push). `accept7-no-glue :1686`: `drawn.edges.filter(e => e.origin !== 'f1')`, порог — свой на track: `track==='voice' → env.medVoice` (fallback `stepSec`), `track==='ref' → env.medRef`; F1-рёбра в accept7 не входят (отдельная проверка `f1-edge-max` либо ничего). `bug4-no-edge-over-seam :1687` — только `origin!=='f1'` и свои seams (voice — по границам сегментов, см. Major 5/7).

## 5. Major 4 · «связка колонок» (определение)

- Колонка: `{ segmentId, x, min, max, count }` (`x = floor(X(t))`), пишется в `drawn.cols` (поле `DrawnRecord` `core.ts:180-184`; инициализация/сброс `PitchCanvas.tsx:147,727`).
- **Связка** — между **последовательными колонками одного сегмента в порядке кадров/времени** (не «соседние по x»): если `dx = next.x - cur.x` в `[1, 2]` (Δt≤1.5·med даёт Δx до ~1.43 px → `floor` даёт пропуск 2), рисовать соединитель шириной ≤1 px от `[cur.min,cur.max]` к `[next.min,next.max]` (либо расширить bbox на 1 px в сторону соседа); если `dx>2` — соединителя нет (сегмент уже разорван gap-правилом).
- Стиль/alpha соединителя: тот же цвет, alpha колонок track (`ref 0.14 / voice 0.12`, как `:1371`), без смены стиля от conf (confidence — только стиль линии при `fpp≤1`).
- В `drawn.edges`: писать `origin:'cols'`, `t0/t1` = центры соседних колонок, `c0/c1` = их min/max-центры; порог `t1-t0 ≤ st×1.5` своей дорожки — иначе не писать (не должно быть; сегмент уже разломан).
- **Снять противоречие:** `fpp≤1` — ломаная по кадрам (стилевые runs); `fpp>1` — колонки; при `1<fpp≤1.5` к колонкам добавляются соединители последовательных колонок того же сегмента (это не «ломаная по кадрам»); `fpp>1.5` — только колонки + bbox.

## 6. Minors

1. **Семантика:** убрать `PitchCanvas.tsx:1386-1387`; опора — `core.ts:58,70` + `PitchCanvas:834`.
2. **U1:** `<4` положительных Δ → `min(stepSec(d), 0.25)`; при `stepSec=1` ожидание `0.25` (`gapLimit=min(1.5×0.25,0.5)=0.375`), не «stepSec»; «fallback stepSec» — только когда `stepSec(d) ≤ 0.25`.
3. **selfTest count:** вместо «24/24» — «было 24 (`PROBE-006:31`) + новые checks (coverage, voice-инварианты), все pass»; total станет >24.
4. **`SegFrame`:** в `core.ts:46` разрешить опциональные `generation?: number; sourceInstance?: number`; `toSeg` (`PitchCanvas:1438-1444`) пробрасывать их, только если поле есть в кадре; в `splitSegments` рвать при смене **обоих определённых** значений. Данные существуют только если выжили публикацию (`adaptV1:231-239`, `useLivePitchFeed:277-293` режут → OWNER GO); в fixture отсутствуют — no-op.
5. **whole при voice-only:** правило «Voice-кирпичи не рисовать» = `wholeMode===true` (`:711/516`) **без** условия `ref.length>200`; локальная `whole = wholeMode && d.ref.length>200` (`:1488`) остаётся только для ref-ветки и на Voice не применяется; при `ref=[]` (voice-only whole) кирпичи voice выключены, measure-проход выполняется.
6. **measure-проход `notesOut`:** выполнять только если `!isEnd(now, tMaxDrag)`; при `isEnd` (конец трека, non-live) не пушить `NoteDrawn` — `N6-end-empty` (`note-checks:57`) остаётся выполнен.
7. **Гистерезис LOD:** включать колонки при `fpp > 1.05`, выключать при `fpp < 0.95` (состояние в ref/чистом helper; вход считается по `target`-span и `med` дорожки); U3 проверяет: 1.0→полилиния, >1.05→колонки, 1.0→колонки, <0.95→полилиния.
8. **U3/U7 sync:** добавлены проверки effective-alpha 0.8; `notesDrawn=10` compact; `voice-drawn-coverage=1.0`; split весь `layerVoice`; `isEnd+N6` в whole.

## 7. Готово к реализации после OWNER GO

- **К реализации (после OWNER GO на не-golden `src/components/pitchviz/*`):** P0 №1–8 + P1 №9–10 v2 с правками v3: alpha без multiply (`:1461,1500`), `SelfTestEnv` + прокидна `:566`, `tMaxDrag` без `:1683/:1696`, `DrawnEdge.origin` + `DrawnRecord.cols` (`core.ts:180-184`), связка последовательных колонок, `SegFrame` поля, `wholeMode===true`, measure только `!isEnd`, гистерезис 1.05/0.95.
- **Red-green до кода:** U1–U8 (в т.ч. U1 2 кадра/5 c; U2 2 кадра/5 c; U3 колонки+связка+гистерезис; U4 voice-only; U5 `vis=1313`, `isEnd=false`; U6 без склейки, `accept7` per-track + F1; U7 alpha 0.8/`notesDrawn=10`/split; U8 coverage=1.0), `accept11-axis-independence.test.ts` зелёный, `npm run typecheck` (`package.json:19`).
- **OWNER GO отдельно:** runtime (§5 PROBE-006); `contract.ts`/golden (`VoiceFrame`, `adaptV1:231-239`, `useLivePitchFeed:277-293`, канонический `hopSamples`); FROZEN; golden #1/rev 3.4; STOP+GO, если причина в golden.
- **NOT-VERIFIABLE/до runtime:** effective-alpha и `orangePx≥1424`/`notesDrawn=10` в пикселях; связка колонок визуально; perf WeakMap/колонок на 100k; `wholeMode===true` на всех путях whole (`PitchFullscreen` не открыт); live mic/seek/resize; SHA и `tests count` (без bash); медиана ref (≈67 мс — среднее).
- **Сейчас:** патч не пишется; код/конфиги/Git/golden не тронуты.

**Прочитано дополнительно:** `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-STAGE4-009-FINAL-REVIEW-2026-12-16.md`; `src/components/pitchviz/__tests__/accept11-axis-independence.test.ts` (1–80). SHA не считал — NOT-VERIFIABLE.
