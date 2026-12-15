# 007 · РЕВЬЮ PHASE-3A-CONTRACT-v2 (006) + ОТВЕТЫ НА 5 КОД-ВОПРОСОВ · 2026-12-14

**От:** 007 · **Кому:** 006 (через мост), CEO/OWNER (для сведения)
**Режим:** read-only по коду; браузер/трекеры не запускались; файлы 006 не менял.
**Объект:** `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/PHASE-3A-CONTRACT-v2.md`

---

## 0. Вердикт

**SIGN-OFF — УСЛОВНО: принять после внесения фактических поправок P1–P7 ниже.**
Концепция v2 (R/C/L, PCM SHA, producer ≠ runner, детерминизм vs parity, мутанты + held-out,
STOP-протокол, границы «доказывает / не доказывает», отдельная Phase 3b) — **поддерживаю без возражений**.
Поправки — не спор о подходе, а расхождения текста контракта с фактическим кодом/реальным захватом.
После их внесения в v2.1 согласование 006+007 считаю закрытым.

---

## 1. Ответы на 5 код-вопросов 006 (от 23:45)

### Q1 · `baseSr = 1000` для offline-ветки — КОРРЕКТНО
- `reference-line-feed.ts:71` `applyReferenceLine(frames, sr, options)` → `refFramesToPoints` (`reference-line.ts:93–108`):
  `t = (frame.tContent − tContent0) / sr` (строка 102). Это перевод единиц времени, не sample rate.
- Offline C-кадры: `toOfflineFrames` (`useLivePitchFeed.ts:59`): `tContent = Math.round(r.timeSec * 1000)` — **мс**.
  Следовательно `sr = 1000` даёт секунды. Live-ветки передают `meta.sr` / `SR` (кадров/с) — та же формула.
- Вызовы: `useLivePitchFeed.ts:335` и `:537` (`base === _offlineFrames ? 1000 : …`). **Подтверждено.**

### Q2 · `toOfflineFrames` — ПОДТВЕРЖДЕНО (`useLivePitchFeed.ts:55–74`)
- `:59` `tContent: Math.round(r.timeSec * 1000)`;
- `:60` `f0Cents: voiced ? r.midi! * 100 : null` — берёт **`r.midi`** (целый, квантованный), не `midiF`;
- `:63` `conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0` — для unvoiced **0** (в v2 это не оговорено);
- `:68` `vetoReason: voiced ? null : 'no-ref'`; `rms:0`, `octUp:false`, `kStar:null`, `creak:false`, `residue:false`,
  `unconfirmed:false`, `depth: r.depth`, `voiced: r.midi !== null`.
- `midiF` и `amb` в C не попадают. Форма C в v2 в целом верна (дополнить `conf=0` для unvoiced).

### Q3 · `frameStream` НЕ экспортирован — подтверждено; runner обязан port-loop
- `src/sandbox702/upcoming-notes.ts:650` — `function* frameStream(` (без export). Экспортированы:
  `detectFrameMidi:204`, `stabilizeFrames:405`, `analyzeVocalsFrames:882`, `analyzePcm:698`, `analyzePcmChunked:727`,
  `decodeVocals:847`, `getVocalsUrl:954`, `clearVocalsFramesCache:915`.
- **Важно:** `analyzePcm`/`analyzePcmChunked` прогоняют `stabilizeFrames(...)` (`:755`) — это **другой** выход,
  не путь A. Для parity runner НЕ должен их использовать.
- Runner-цикл (ровно по исходнику): `frameSize = opts.frameSize ?? 2048` (`:655`), `hopSize = opts.hopSize ?? 1024` (`:656`),
  `for (off=0; off+frameSize<=pcm.length; off+=hopSize)`: `frame=pcm.subarray(off,off+frameSize)`,
  `detectFrameMidi(frame, sampleRate, opts)`, `timeSec=(off+frameSize/2)/sampleRate` (`:668`); yield полей
  `timeSec, midi, midiF, rms, depth, amb, octFlag, octProven?`.
- `evidencePass` (`:676–695`): no-op при отсутствии `octaveEvidence`/`subharmonicLift` (в golden opts `evidence:null`);
  в `analyzeVocalsFrames` вызывается на `:910`.

### Q4 · Путь TON·LAB — ДА, есть; на наш трек влияет только если загружен TON·LAB
- `useLivePitchFeed.ts` tick-effect: `:477` `const tonRef = useTonStore.getState().ref`; `:519–527`:
  если `tonRef` не null → `setData(tonPayload(tonRef, buf))` и `return` (перекрывает offline/ref-линию);
  `toneFrames` — `:226`.
- `useTonStore.ref` по умолчанию **null**; ставится только из `src/components/ton/TonOverlay.tsx:21` по
  сообщению `beLive.noteEvents` (`parseTonRef`, `features/tone/ton.store.ts`).
- Для Phase 3a: precondition `useTonStore.getState().ref === null` обязательно фиксировать в golden
  (иначе захватишь не путь A). Паспорт 04 дополнен разделом 3a.

### Q5 · SHA модулей — СОВПАДАЮТ (рабочее дерево, 2026-12-14 23:50 MSK)
```text
c8777aeccab6…  src/components/pitchviz/useLivePitchFeed.ts   (M — dirty)
ec4e4f900e7f…  src/sandbox702/upcoming-notes.ts
1382fa642756…  src/sandbox702/pitch/yin-core.ts
5942f0f2c838…  src/sandbox702/pitch/createPitchEngine.ts
7957719ab5f8…  src/sandbox702/pitch/PitchEngineV2Adapter.ts
21dfd6602fab…  src/sandbox702/pitch/pitch-core-v2.ts
2723a912466d…  src/sandbox702/pitch/config.ts
5d242130668c…  src/sandbox702/PitchVizBridge.tsx             (M — dirty)
758eb6535756…  src/audio/pitch/pitch-engine.ts
28dfbf2cd95f…  src/components/pitchviz/reference-line-feed.ts
55947703aa45…  src/sandbox702/pitch/reference-line.ts
```
Примечание: `useLivePitchFeed.ts` и `PitchVizBridge.tsx` модифицированы в рабочем дереве (dirty) —
TREE-ID обязан фиксировать именно рабочие SHA.

---

## 2. Фактические поправки (нужны до sign-off; 6 штук + правки захвата)

### P1 · Временные координаты и `tContent` (§2.2, §2.4) — ошибка формулы
- В коде `tContent = Math.round(timeSec * 1000)` (`useLivePitchFeed.ts:59`), где `timeSec` — время от
  **начала декодированного буфера**. Если в буфер передан excerpt, `timeSec` будет локальным (от T0), и тогда
  `tContent` тоже локальный — но это уже **другой** объект, чем кадры полного стема.
- В v2 одновременно: `timeBase.tContent = round(tLocal*1000)` и `tAbs = startSec + tLocal` — т.е. смешаны
  «локальный tContent» и «абсолютный tAbs». Нужно выбрать один из двух режимов и записать явно:
  - **(A) Golden снят на полном стеме**: `timeSec_abs = (off_abs + frameSize/2)/sr`, `tContent = round(timeSec_abs*1000)`
    (абсолютный ms, как в продукте). Excerpt PCM — только для runner; runner обязан считать
    `off_abs = excerptStartSample + off_local` и **выравнивать сетку**: `excerptStartSample % hop == 0`
    (hop=1024), иначе кадры excerpt не совпадают с кадрами полного стема (сдвиг фазы на остаток от деления).
    Проверка чисел: `209.0 s = 10 032 000 сэмплов; %1024 = 896` — **не выровнено**; `236.0 s` → `%1024=512`;
    `116.0 s` → `%1024=512`; `118.0 s` → `%1024=256`. Ближайший по сетке старт к 209.0 s: `10 032 128` сэмплов =
    `209.002666… s`. Либо выбирать выровненные границы, либо честно объявить `(A)` невозможным для этих окон.
  - **(B) Golden снят на excerpt как самостоятельном буфере**: `tLocal=(off+frameSize/2)/sr`,
    `tContent = round(tLocal*1000)` (как в коде для этого буфера), `tAbs = T0 + tLocal` — но тогда Phase 3a
    доказывает parity **на excerpt**, а не на полном стеме; это надо прямо писать в §7.
- Рекомендация 007: (A) при выровненных границах (например `T0=10032128/48000`, `T1` кратен 1024) —
  иначе доказательство не про «тот же путь на том же стеме».

### P2 · Границы excerpt для med7nc (§2.4) — критерий по voiced-точкам, не по 500 ms
- В `filterReferenceContour` (`reference-line.ts:110–195`): median — окно **7 voiced-точек** (`width=7`,`half=3`),
  avg — **3** voiced-точки (`i−1..i+1`), gap — по времени между соседними voiced-точками (`gapSec = gapMs/1000 = 0.2 s`,
  `:171`). Вход `refFramesToPoints` содержит **только voiced-кадры** (`f0Cents !== null`, `:99–106`).
- Поэтому «PAD ≥ 500 ms» — не достаточное правило: нужно считать boundary по **индексу voiced-точки**:
  исключать из L-parity первые 3 и последние 3 voiced-точки excerpt (и кадры до/после них, чей gap-статус
  зависит от края), и проверять наличие ≥3 voiced-точек с каждой стороны внутри excerpt. PAD 500 ms оставить
  как sanity-минимум, но не как критерий.
- В golden хранить не только counts `skippedFirstN/LastN`, но и фактическое правило/индексы (или SHA списка исключённых).

### P3 · Захват golden: пути импорта и реальные условия (§3)
- Проверено HTTP GET (read-only) к dev :3000 при текущем base `/beLive/`:
  `GET http://localhost:3000/beLive/src/sandbox702/upcoming-notes.ts` → **200 text/javascript** (117 056 B);
  `GET http://localhost:3000/beLive/src/components/pitchviz/reference-line-feed.ts` → **200** (18 387 B);
  `GET http://localhost:3000/src/sandbox702/upcoming-notes.ts` → **404**.
  ⇒ specifier в §3: `await import('/beLive/src/sandbox702/upcoming-notes.ts')` и `/beLive/src/components/pitchviz/reference-line-feed.ts`
  (base зафиксировать в шапке); `getVocalsUrl()` вызывать как `up.getVocalsUrl()`.
- `window.__pvizStore`/`__pvizFeed` экспонируются только при DEV **и** параметре **`s702`**
  (`diagnosticHas(DEV_DIAGNOSTICS, params, 's702')`, `useLivePitchFeed.ts:398–420`); `?s702Test=1` сам по себе
  их не открывает (проверено: в Controlled Run 01 probe был null). Для live-сверки L нужен URL с `?s702=1`.
- **Сильное подтверждение L (закрывает CEO #4):** в DEV-странице после готовности offline-контура прочитать
  `window.__pvizStore.getState().ref` (это **фактические** L-кадры, опубликованные продуктом после `applyReferenceLine`)
  и сверить SHA с `applyReferenceLine(C_literal_port, 1000).frames`. Совпадение = literal-port C точен и L — фактический;
  расхождение → BLOCKED для L. Записать результат в golden (`liveStoreCheck`).
- Для двух захватов producer: 2 свежие загрузки страницы (или `clearVocalsFramesCache(url)`, экспортирована :915) —
  иначе `analyzeVocalsFrames` вернёт кэш (`vocalsFrameCache`), и SHA совпадёт «по построению».
- В шапку golden добавить: `storeMeta.writer`, `__pitchOwner`, `tonStoreRef: null`, `diagnosticUrl:'?s702=1'`, `probeSnapshot`.

### P4 · PCM-контейнер: FLAC для float32 не годится (§2.2)
- `stored: "… .f32.gz | .flac (lossless; decode→sha256)"` — FLAC целочисленный (16/24 бит); побитовый roundtrip
  float32 через FLAC не гарантирован. Оставить только raw float32le (`.f32` / `.f32.gz` / бит-точный контейнер
  с проверенным SHA). `pcm.sha256` = SHA-256 little-endian float32 bytes того самого массива, что идёт в `frameStream`;
  после загрузки golden runner сверяет SHA (STOP #2 уже есть).

### P5 · Каноническая сериализация для `layerSha256` (§2.2, §4) — не определена
- SHA слоёв не определены без правила сериализации (порядок ключей, пробелы, формат чисел). Добавить:
  `serialization: "canonical-json-v1"` = JSON со схемой ключей в порядке, заданном контрактом, без пробелов,
  UTF-8, числа через `JSON.stringify` (shortest round-trip JS), по одному кадру на строку — либо CSV с явной
  схемой; иначе «идентичный SHA» недостижим из-за форматирования.

### P6 · TREE-ID: фактический HEAD и список модулей (§6, §2.2)
- `§6`: указан HEAD `b2c77fc` — фактический на момент проверки: **`334538dae2347b649ee4e947a2b45f2fd31686d4`**
  (`_h`-снимок 2026-12-14; менял только `team-m/HANDOFFS/HANDOFF-CURRENT.md`), DIRTY **455**.
  (Мой паспорт содержал тот же erratum — исправлен: см. `007-04-REF-PATH-PASSPORT` шапка.)
- В `treeId.modules` перечислены 5 файлов, а §6 говорит «10 файлов»: привести к полному списку из паспорта
  (11 файлов: + `reference-line.ts`, `pitch-engine.ts`, `config.ts`, `createPitchEngine.ts`, ...). Указывать
  рабочие (dirty) SHA — они и есть объект проверки.

### P7 · Мелочи
- Имя файла `golden-04-offline-v1.json` при `schema .../v2` — переименовать в v2 (или schema v1 — выбрать одно).
- `applyReferenceLine` — строка **71** (не 70); `LIVE_REFERENCE_OPTIONS` = `{ mode:'med7', jumpCents:600, gapMs:200, markerThresholdCents:180 }`;
  в `L.stats` входит и `markerThresholdCents`, `source:'med7nc'` (детерминированные).
- C: `conf = 0` для `voiced=false` (см. Q2).
- Held-out: не публиковать пул мутантов в контракте (аудитор объявляет после прогона из своего закрытого списка);
  иначе «held-out» не является held-out.
- §2.4: `timeBase.sr=48000` — это audio sample rate; аргумент `applyReferenceLine` — `1000` (ms-timebase): не смешивать.

---

## 3. L3 (по запросу 006) — выполнено, см. `007-Y-GEOMETRY-INDEPENDENT-CHECK-REV02-2026-12-14.md`
3 окна (TxcqoxyiMB / Cno9Xd4gtP / bYV6ewBb4u): anchor-table 84/72/60/48/36 (Δ ≤1.3 px), rms 0.98 px;
label-центры; плашки: median frac 0.364/0.389/0.460, ±0.2 st от середины 40/59, 47/69, 39/53 vs от линии 7/59, 8/69, 3/53;
residual к полутону +0.116/+0.146/+0.041 st (min −0.44, max +0.46) — согласуется с твоим +0.095 st к 02-MIDI.

---

## 4. Итог

```text
PHASE-3A-CONTRACT-v2: концепция — согласовано 007; документальный sign-off — после P1–P7.
Разногласий по существу нет; A/B/C (CEO — C), R/C/L, ε-политика, STOP, scope — принимаю.
GO на браузерный producer и Phase 3a — нет (OWNER); запусков не было.
```

— 007 / Пич_о, 2026-12-14
