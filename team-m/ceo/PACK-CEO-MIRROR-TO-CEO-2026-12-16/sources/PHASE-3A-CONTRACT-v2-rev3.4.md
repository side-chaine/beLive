# PHASE-3A-CONTRACT-v2 · согласованный (006 + 007)

**Дата:** 2026-12-14 · **Авторы:** 006 (методология/схема evidence) + 007 (сверка с кодом/реализуемость)
**Статус:** **v3.4** — v3.3 + ERRATA §4 S1 (envelope/manifest: обязательная шапка §2.2 целиком + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; приведено к факту golden #1, golden не меняется). База: v3.1.1 ACCEPT documentary; F1–F3 ACCEPT; F4 corrected (rev 3.3).
**Статус v3.3 (история):** **v3.3** — rev 3.2 + F4 CORRECTION (CEO: sampleRate table split golden/mutant; first timeSec = expected SAME control; last timeSec = expected FAIL).
**Статус v3.2 (история):** **v3.2** — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 DOCUMENTARY + REQUIRED CORRECTIONS F1–F4): §3.1 preflight (PCM provenance identity из исходного caller frame; full-stem↔excerpt map; канонизация/индексы и длины слоёв; мутант M4-16k-at-48k), §5 M4/M4b, §2.2 pcmProvenance/excerptMap, §19 closure F1–F4.
**Статусы v3.2:** v3.1.1 — ACCEPT documentary (CEO); preflight rev 3.2 — на review; CDP runtime — OPEN; preCallSourceObserved — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Статусы v3.0:** CDP runtime — OPEN; `preCallSourceObserved` (B3) — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Режим:** document-only; **GO не выдан**; запусков нет.
**Основание:** CEO R2 (REVISION REQUIRED по 4 пунктам), 007-паспорт 04 (`98f7956a…`), 007-L3 (`b43220a2…`),
007-L4 (8/8), 006 факты (`FACTS-007-VERIFIED.md`).

---

## 0. Как закрыты 4 замечания CEO к контракту

| Замечание CEO | Решение в v2 |
|---|---|
| №1 Golden JSON vs Raw Frame[] | **Единый golden = три слоя R / C / L** (не только Frame[]). R — сырой выход детектора до квантования; C — потребительские Frame после `toOfflineFrames`; L — фактический выход `applyReferenceLine`. Потеря «где возникло расхождение» исключена. §1–§2 |
| №2 PCM excerpt и время | Golden **обязан** хранить PCM-буфер и его SHA; определены `t_local`/`t_abs`, правило excerpt; `PAD ≥ 500 ms` — только sanity (не критерий), `boundary_skipped` и достаточность контекста med7nc — по voiced-правилу §2.4. §2.3–2.6 |
| №3 Допуски | Разделены: **детерминизм** = байт-идентичный SHA двух прогонов (ε=0); **parity producer↔runner** = ε по умолчанию 0; ненулевой ε допускается **только** после измеренной калибровки (`calibration`-раздел golden: ≥2 producer× ≥2 runner) и утверждения CEO. Никаких заранее «назначенных» 1e-6. §5 |
| №4 Съёмка L | **L — CDP-захват фактического L** (не store!): breakpoint на `return {frames: out, stats, gapTimes}` в `reference-line-feed.ts` (served стр. 100 / CDP 99) → снять `out`; или на `setData(...)` после `const line = applyReferenceLine(base, baseSr)` (served 368–369/580–581) → `line.frames`/`line.stats`; фильтр `baseSr === 1000` / `frames.length>0`. Сверить SHA(L_cdp) с `applyReferenceLine(C_actual,1000).frames`; mismatch → BLOCKED. **C — CDP-захват фактического аргумента** (`toOfflineFrames` rows; `applyReferenceLine` frames); literal-port не доказательство; нет CDP → BLOCKED. §3 |
| **CEO R2 (15.12)** | C: literal-port → CDP-capture (иначе C_UNVERIFIED/BLOCKED); 2 захвата producer = повторяемость, не независимость (зафиксировано); canonical-json-v1 определён детально (порядок ключей, null, числа, -0, LF/UTF-8); P4 вынесен в отдельный `OPEN / NOT-TESTED` (не входит в PASS Phase 3a) |

**Разногласия 006↔007:** по существу нет; единственная правка 007-черновика — golden не «raw Frame[]»,
а R/C/L (это и позиция CEO). Остальные 4 вопроса 007-черновика закрыты ниже (§2, §4, §5, §6).

---

## 1. Единый контракт R / C / L

| Слой | Определение | Поля (обязательные) |
|---|---|---|
| **R · raw producer** | `detectFrameMidi` (upcoming-notes.ts:204), как его вызывает `frameStream:650` | `i`, `timeSec` (центр кадра `(off+frameSize/2)/sr`), `midiF` (float\|null при unvoiced), `midi` (int\|null), `rms`, `depth`, `amb`, `octFlag` (0\|1\|2), `octProven` (true\|null; при отсутствии — null, не omit) |
| **C · consumer frames** | `toOfflineFrames` (useLivePitchFeed.ts:55-74) — то, что видит `applyReferenceLine` | `i`, `tContent` (ms, round(timeSec*1000)), `f0Cents` (`midi*100` \| null), `source` ('ref'\|'none'), `unconfirmed`, `conf` (`voiced ? clamp(1−depth,.05,1) : 0`), `depth`, `rms` (0), `octUp` (false), `kStar` (null), `vetoReason` (null\|'no-ref'), `creak` (false), `residue` (false), `voiced` |
| **L · display feed** | `applyReferenceLine(base, 1000)` (reference-line-feed.ts:71) — med7nc, `LIVE_REFERENCE_OPTIONS` (jumpCents 600, gapMs 200) | `frames`: список Frame той же формы, что C, после med7nc (`f0Cents` изменён, `source`, `vetoReason`); `stats`: `mode`, `jumpCents`, `gapMs`, `markerThresholdCents` (180), `source:'med7nc'`, `framesIn`, `framesOut`, `voicedIn`, `voicedOut`, `points`, `jumpsBefore`, `jumpsAfter`, `rejected`, `gaps` |

Не участвуют в parity (недетерминированные/UI): `stats.elapsedMs`, `stats.appliedAt`, `_feedMs`, `_uiMs`,
`gapTimes` как float (сравнивать только по числу/индексам при необходимости).

Golden = один файл `golden-04-offline-v2.json` со всеми тремя слоями + метаданными (§2–§4) + SHA слоёв.

---

## 2. Golden JSON: producer, вход, время, excerpt

### 2.1 Producer (не runner)
- Golden снимает **producer** — отдельная роль, **не** тот runner, который потом проверяется.
  Рекомендация: producer = **007** (отдельная роль; не runner), runner = **006**; утверждает OWNER в GO.
- Путь producer: реальный offline-путь `analyzeVocalsFrames(url,{chunkSec:0.25})`, dev-браузер (:3000), без правок
  кода. Нужен отдельный OWNER GO на браузерный запуск.

### 2.2 Обязательная шапка
```json
{
  "schema":"beLive/parity-04-offline/v2",
  "goldenId":"g-YYYYMMDD-<hash8>",
  "createdAt":"<ISO>",
  "producer":{
    "kind":"browser-offline","entry":"useLivePitchFeed.ts:379",
    "treeId":{"head":"334538dae2347b649ee4e947a2b45f2fd31686d4","dirty":455,"note":"dirty-файлы: SHA рабочие",
      "modules":{
        "useLivePitchFeed.ts":"c8777aec…","upcoming-notes.ts":"ec4e4f90…","yin-core.ts":"1382fa64…",
        "createPitchEngine.ts":"5942f0f2…","PitchEngineV2Adapter.ts":"7957719a…","pitch-core-v2.ts":"21dfd660…",
        "config.ts":"2723a912…","PitchVizBridge.tsx":"5d242130…","pitch-engine.ts":"758eb653…",
        "reference-line-feed.ts":"28dfbf2c…","reference-line.ts":"55947703…"}},
    "env":"DEV|PROD","dev":true,"pitchOwner":"bridge|tab|undefined",
    "browser":"<name/version>","runtime":"OfflineAudioContext.decodeAudioData",
    "opts":{"chunkSec":0.25,"frameSize":2048,"hopSize":1024,"sampleRate":48000,
            "evidence":null,"extra":null}
  },
  "input":{
    "source":"vocals stem (url-id)","vocalsSha256":"<mp3 sha>",
    "pcm":{"sha256":"<sha raw float32le>","numSamples":0,"encoding":"float32le","endianness":"little",
           "excerptSample":{"start":10032128,"end":11328512,"startModHop":0,"alignedToHop":true,
                            "startSec":209.0026667,"endSec":236.0106667},
           "isExcerpt":true,
           "stored":"golden-04-offline-pcm.f32.gz (только raw float32le; FLAC запрещён)"},
    "decode":{"method":"OfflineAudioContext.decodeAudioData","sampleRate":48000,"channels":1},
    "pcmProvenance":{"breakpointHitId":null,"strictEq":null,"decSampleRate":null,"frameStreamSampleRate":null,
                     "equalSampleRates":null,"pcmLength":null,"pcmSha256":null,"byteOffset":null,"byteLength":null,
                     "endianness":"little"},
    "excerptMap":{"S0":10032128,"S1":11328512,"i0":9797,"nLocal":1265,"Nfull":null,"nFull":null,"S1Exclusive":true}
  },
  "timeBase":{"clock":"audio-context","audioSampleRate":48000,"hopSize":1024,"frameSize":2048,
              "goldenMode":"A_full-stem",
              "timeSec_abs":"(off_abs + frameSize/2) / audioSampleRate; off_abs = excerptStartSample + off_local",
              "tContent":"round(timeSec_abs*1000)  // абсолютный ms, как в продукте; НЕ локальный",
              "note":"applyReferenceLine(base, 1000) — 1000 это ms-timebase (refFramesToPoints делит tContent на sr), НЕ audio sr"},
  "layersRef":{"R":"layer-R.ndjson","C":"layer-C.ndjson","L":"layer-L.ndjson"},
  "frameCounts":{"R":null,"C":null,"L":null},
  "serialization":"canonical-json-v1",
  "layerSha256":{"R_raw":"<sha>","C_frames":"<sha>","L_line_frames":"<sha>","L_stats_det":"<sha>"},
  "boundary":{"rule":"L: skip first/last 3 voiced points (index by voiced-point, not time/frame); require >=3 voiced context each side; gapMs 200 by voiced-points",
              "skippedVoicedIndicesSha256":"<sha>","gapTransitionInteriorCount":null,
              "gapTransitionCheck":null,"padMsSanity":500},
  "calibration":{"epsilonPolicy":"zero-default","measured":null},
  "lCapture":{"method":"cdp-caller(B3-preCallSourceObserved)|cdp-return(B2)","status":"preCallSourceObserved","servedUrlByMethod":{"B2":"http://localhost:3000/beLive/src/components/pitchviz/reference-line-feed.ts","B3":"http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts"},"servedLineCDPByMethod":{"B2":99,"B3":[368,580]},"L_actual_sha256":null,"matchesRecomputedL":null,"sameCallAsC":null},
  "rProvenance":{"b1HitId":null,"rowsSha256":null,"rowsLength":null,"b3HitId":null,"cSha256":null,"order":"B1→B3 (one offline cycle)"},
  "reactCommit":"NOT-VERIFIED","displayDelivery":"NOT-VERIFIED",
  "cdpLog":{"hits":null,"servedModuleSha":{"useLivePitchFeed.ts":"b367e54f…","reference-line-feed.ts":"5637a970…"},"breakpointIds":[]},"probeSnapshot":{},
  "notes":[]
}
```

### 2.3 PCM provenance и 48 kHz
- Вход — **тот же стем**, что декодирует браузер: `decodeVocals` → `OfflineAudioContext(1,1,48000)` →
  `decodeAudioData` → mono Float32 @ **48000 Гц**. 16 kHz FLAC (pYIN-пакет) для parity НЕ используется.
- `pcm.sha256` = SHA-256 raw little-endian float32 массива **ровно того буфера**, что подаётся в `frameStream`.
- **Runner обязан использовать этот PCM** (из golden-контейнера), НЕ декодировать mp3 самостоятельно:
  одинаковый sr ≠ одинаковый PCM (ресемплеры браузера/fmpeg могут отличаться на LSB).
- Если хранится не полный стем: `isExcerpt=true`, `excerptSample.start/end` обязательны (см. §2.4).
- **PCM provenance identity (F1, CEO corrections):** доказательством тождества PCM служит **один pause на входе
  `frameStream(pcm, sampleRate, opts)`** (served `upcoming-notes.ts:397` / CDP 396) + подъём в **исходный caller frame**
  `analyzeVocalsFrames` → `dec.pcm`; проверка строгой идентичности объектов `pcm === dec.pcm` (`Runtime.callFunctionOn`,
  `function(o){ return this === o }`). **Повторный `decodeVocals(url,{})` для identity НЕ используется** (только пояснение
  статики). Если caller frame / `dec.pcm` недоступны или `=== false` → **PCM provenance = BLOCKED** (не PASS).
  `dec.sampleRate` и `frameStream.sampleRate` хранятся **отдельно**, проверяется равенство 48000.
  SHA-256 — из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`; канонический порядок —
  **little-endian float32** (явная сериализация через DataView LE, не полагаться на host endianness).
  golden: `input.pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates,
  pcmLength, pcmSha256, byteOffset, byteLength, endianness:"little"}`.
- **Контейнер PCM — только raw float32le** (`.f32` / `.f32.gz`); FLAC/целочисленные контейнеры запрещены
  (побитовый roundtrip float32 не гарантирован). `pcm.sha256` = SHA-256 little-endian float32 bytes
  ровно того массива, что идёт в `frameStream`; runner сверяет SHA после распаковки.

### 2.4 Excerpt, время и границы (P1+P2)

**Режим A (принят):** golden-слои R/C/L снимаются на **полном стеме** (абсолютное время, как в продукте).
Excerpt PCM — только контейнер для runner; runner обязан сохранить сетку кадров:

- **Границы excerpt (F2, CEO corrections):** `S0`, `S1`, `Nfull` — целые неотрицательные sample offsets; **`S1` —
  exclusive end**; `0 <= S0 < S1 <= Nfull`; `S1 − S0 >= 2048`; `S0 % 1024 === 0`; `i0 = S0/1024`;
  `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
  `excerptSlice = pcm.subarray(S0,S1)` — **из того же полного PCM-объекта** (не из повторно декодированной копии);
  SHA — из точного byte-range (`byteOffset/byteLength`); `excerptSlice.length === S1−S0`.
  Для каждого локального кадра фиксируется `i_abs = i0 + i_local` и `off_abs = S0 + i_local*1024`.
  **Каноническая формула времени (общая для обеих сторон):** `timeSec(off) = (off + frameSize/2)/sampleRate`,
  frameSize=2048, sampleRate=48000; `tContent = Math.round(timeSec*1000)`; точное `===` допустимо только при этой же
  формуле/арифметике (double). `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`.
- `excerptSample.start % hopSize == 0` (hop=1024) — иначе фаза кадров сдвинется; ближайший выровненный
  старт к 209.0 s = sample **10 032 128** (= 209.0026667 s), к 236.0 s конец = **11 328 512** (= 236.0106667 s);
  116.0/118.0 s в сырье не выровнены (mod 1024 = 512 и 256) — только выровненные границы.
- Для runner: `off_abs = excerptStartSample + off_local`; `timeSec_abs = (off_abs + frameSize/2)/48000`;
  `tContent = Math.round(timeSec_abs*1000)`; `i_abs = excerptStartSample/1024 + i_local`.
  Сравнение: локальный кадр i_local ↔ golden[i_abs]. Если excerpt не выровнен → **режим B** (excerpt как
  самостоятельный объект, `tContent` локальный) — тогда §7 прямо ограничивает Phase 3a excerpt'ом; без него не смешивать.

**Границы L (med7nc) — обоснование и правило (по коду `reference-line.ts:93–107,134–135,171`):**
- `refFramesToPoints` берёт **только voiced-точки** (`f0Cents !== null`); median — окно **7 voiced-точек** (±3),
  avg — **3 voiced-точки** (±1); окна обрезаются краями массива; gap — `t_j − t_{j−1} > 0.2 s` (gapMs 200);
  gap-маркер обнуляет **первую точку после gap** (`f0Cents=null, source='none', vetoReason='line-gap'`).
- **Режим A (`S0 % 1024 == 0`):** R и C для всех кадров excerpt совпадают с полным стемом (окно 2048 внутри excerpt =
  полное окно). **L** совпадает с полным L для voiced-точек, у которых **≥3 voiced-точки до и ≥3 после** внутри excerpt.
  `tContent0` различается, но t-разности (gap-порог) не меняются.
- **gap-статус:** для j≥1 (предыдущая voiced-точка внутри excerpt) статус совпадает с полным; может отличаться только
  j=0 (предыдущей нет) — он входит в skip. **Условие силы:** утверждение «краевой gap-эффект только у j=0» верно только
  если excerpt содержит все необходимые предыдущие voiced-точки и временная сетка полная (одно выравнивание по hop этого
  не гарантирует). **Precondition (D3):** voiced-последовательность excerpt должна бит-в-бит совпасть со срезом полной
  voiced-последовательности golden L (та же индексация, те же времена); prefix/suffix полных voiced-точек известен.
  Эталон предыдущей voiced-точки и gap-переходов для interior — **полный L/C golden**, не только excerpt.
  If unavailable/mismatch → L-check = **BLOCKED**, не PASS.
- **boundary_skipped (L):** первые 3 и последние 3 **voiced-точки** excerpt (по индексу voiced-точки, не по времени/кадрам);
  unvoiced-кадры фильтром не меняются — сравниваются напрямую. Хранить `skippedVoicedIndicesSha256`.
- **gap-dependent проверка (обязательна, D3):** отдельно фиксировать все voiced-точки **внутри interior**, перед которыми
  был gap-переход (`t_j − t_{j−1} > 0.2 s`); **эталон предыдущей voiced-точки `t_{j−1}` — полный L стема, а не только
  локальный excerpt**; сравнить их L-поля с полным L (ожидается: `f0Cents=null`, `source='none'`, `vetoReason='line-gap'`)
  и записать `gapTransitionInteriorCount` + результат/SHA. Если полный L недоступен → **L-check = BLOCKED (не PASS)**.
  Их **не** исключать заранее из interior; несовпадение → BLOCKED для L.
- **R/C vs L (явно):** R/C parity — все кадры excerpt; L parity — только interior по voiced-правилу. Это разные по scope
  утверждения; нельзя писать «parity пути» одной строкой без разделения.
- **golden.boundary:** `rule`, `skippedVoicedIndicesSha256`, `gapTransitionInteriorCount`, `gapTransitionCheck`, `padMsSanity:500`.
- Для unvoiced-кадров C: `conf = 0` (не clamp) — как в коде `useLivePitchFeed.ts:63`.

### 2.5 Набор окон (ответ на вопрос 007 №4)
- Минимум: 1 excerpt основного стема, **выровненный по hop**: samples `10 032 128..11 328 512` = `[209.0026667, 236.0106667]` s (покрывает 3 события TxcqoxyiMB).
- Рекомендуется 2-й короткий `[116.0106667, 117.9946667]` s (выровненные samples `5 568 512..5 663 744`; зона длинного OCTAVE-UP) — отдельно, PASS по каждому.
- Невыровненные 209.0/236.0/116.0/118.0 из текста — только ориентир; см. §2.4 (P1).
- Синтетика/fixtures для краевых состояний (§6 P4) — отдельный набор, не смешивается с основным parity.

---

### 2.6 Golden validity & capture validators (M2 — в теле контракта)

**Golden validity rule (D1):**
- Если в golden `lCapture.matchesRecomputedL === true` / `sameCallAsC === true` / `cdpLog.hits > 0`, но нет
  соответствующего provenance (hitId, callFrameId, `cdpLog`, shaC/shaL) → **golden невалиден → BLOCKED/STOP**.
- Отсутствие CDP evidence ≠ совпадение. До фактического CDP-захвата все эти поля — `null` (`true` запрещены).
- Значения заполняются **только** из фактического `cdpLog`; ручной/предзаполненный `true` не принимается.
- golden с `true` без `cdpLog` → невалиден (то же правило, что в §2.2).

**Capture validators (обязательные проверки при снятии/валидации golden):**
- `rows.length === floor((pcm.length − 2048)/1024) + 1` (полный стем/subarray, frame 2048, hop 1024);
- первый кадр: `timeSec === 1024/48000` (0.021333… s);
- `pcm.sha256` совпадает с golden; **excerpt-slice SHA** — точный срез, не re-decode;
- `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`;
- `clearDecodedCache` НЕ вызывать между decode и analyze (pcmCache key `${url}|sr:48000`);
- окна (выровненные):
  1) `S0=10 032 128 .. 11 328 512` → `i0 = 9797`, кадров **1265**, `tAbs0 = 209.024 s`, `[209.0026667..236.0106667] s`;
  2) `S0=5 568 512 .. 5 663 744` → `i0 = 5438`, кадров **92**, `tAbs0 = 116.032 s`, `[116.0106667..117.9946667] s`.
- Любой validator FAIL → golden невалиден → STOP/BLOCKED.


---

## 3. Реализуемый захват golden в браузере без изменения кода

**Все шаги — только экспортированные функции / чтение; никаких правок продукта.**

### 3.0 PCM/R preflight (PASS/FAIL) — P1 (BLOCKING)

Обязателен до CDP-захвата; любой FAIL → golden невалиден → STOP/BLOCKED.

1. `pcm.sampleRate === 48000`, Float32 mono; `pcm.sha256` = SHA-256 raw float32le exact buffer, поданного в `frameStream`.
2. `rows.length === floor((pcm.length − 2048)/1024) + 1`.
3. first `timeSec === 1024/48000`. Для последнего кадра (индекс `n−1`, где `n = rows.length`): `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate`; при frameSize=2048, hopSize=1024, sampleRate=48000 это `((n−1)*1024 + 1024)/48000 = n*1024/48000`. Шаг `timeSec` между соседними кадрами `=== 1024/48000` (i=0,1,last или весь ряд).
4. Excerpt: `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`; excerpt-slice = точный `pcm.subarray(S0,S1)`, его SHA256; `excerptSlice.length === S1−S0`; `n_local = floor((S1−S0−2048)/1024)+1`.
   Окна (выровненные): `10 032 128..11 328 512` → i0 9797, n=**1265**, tAbs0 209.024 s; `5 568 512..5 663 744` → i0 5438, n=**92**, tAbs0 116.032 s.
5. `clearDecodedCache` НЕ вызывать между decode и analyze (`pcmCache` key `${url}|sr:48000`).

**Chunking proof (007, по коду `upcoming-notes.ts:892–908`):** `chunkFrames = Math.max(8, round(0.25*48000/1024)) = 12`; цикл только считает кадры и делает `await new Promise(r => setTimeout(r,0))` каждые 12 кадров — PCM НЕ режется, `frameStream` (`:650–668`) гонит единую сетку `off += 1024`; пропусков/дублей на границах чанков нет, порядок кадров не меняется. Зафиксировано как доказательство сохранения hop-сетки при `chunkSec=0.25`.

### 3.1 Preflight protocol (PASS/FAIL, BLOCKING) — F1–F4 (CEO corrections)

Выполняется producer'ом **до** любого захвата golden; результат — `preflight`-блок golden (PASS/FAIL по каждому пункту).
Любой FAIL/BLOCKED → захват не начинается (STOP) либо слой помечается BLOCKED. Никаких подмен «совпадение параметров».

**F1. PCM provenance identity (B0, исходный caller frame).**
1. CDP breakpoint на входе `frameStream(pcm, sampleRate, opts)` — served `upcoming-notes.ts:397` (CDP 396).
2. На pause: frame0 = `frameStream`; взять `pcm` (objectId), `sampleRate`, `opts`.
3. Подняться в caller frame — `analyzeVocalsFrames` (тот же paused stack): взять `dec.pcm` (objectId) и `dec.sampleRate`.
4. `Runtime.callFunctionOn` на objectId `pcm`: `function(o){ return this === o }` с `dec.pcm` → `strictEq` (должно быть `true`).
5. Если caller frame / `dec.pcm` недоступны, evaluation error или `=== false` → **PCM provenance = BLOCKED** (не PASS).
   Повторный `decodeVocals(url,{})` для identity **не используется**.
6. Хранить отдельно `decSampleRate` и `frameStreamSampleRate`; проверить `decSampleRate === frameStreamSampleRate === 48000`.
7. `pcmSha256` — SHA-256 из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`;
   записать `byteOffset`, `byteLength`, `endianness:"little"` (float32 LE, при необходимости явная сериализация DataView LE).
   `pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates, pcmLength,
   pcmSha256, byteOffset, byteLength, endianness:"little"}`.
Статика (справочно, не доказательство): `decodeVocals` TS :847–858 / served :539–560; `frameStream` TS :650 / served :397;
`analyzeVocalsFrames` TS :882–913 (локальная `dec`).

**F2. Full-stem ↔ excerpt map (валидаторы).**
- `S0,S1,Nfull` — целые ≥0 offsets; **`S1` exclusive**; `0 <= S0 < S1 <= Nfull`; `S1−S0 >= 2048`; `S0 % 1024 === 0`;
  `i0 = S0/1024`; `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
- `excerptSlice = pcm.subarray(S0,S1)` из **того же** полного PCM; SHA из byte-range; `excerptSlice.length === S1−S0`;
  `excerptMap {S0,S1,i0,nLocal,Nfull,nFull}` пишется в golden (`input.excerptMap`).
- Для всех локальных кадров: `i_abs = i0 + i_local`, `off_abs = S0 + i_local*1024`;
  `timeSec_abs = (off_abs + 2048/2)/48000`; `tContent = Math.round(timeSec_abs*1000)`.
- Проверки: `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`;
  excerpt-computed R/C ≡ `golden_R/C[i0 .. i0+nLocal−1]` (R/C — все кадры); L — только interior по §2.4 (D3 precondition).
  Локальное сравнение не финальное — всегда `i_abs`.
- Окна (проверено): `10 032 128..11 328 512` → i0 9797, nLocal 1265; `5 568 512..5 663 744` → i0 5438, nLocal 92.

**F3. Канонизация, индексы, длины слоёв (см. также §3.3).**
- `arrayPosition === i` проверять **ДО канонизации** (запрет сортировки/перестановки).
- После: `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` из `R[i]` (i→i); `tContent_i = Math.round(R[i].timeSec*1000)`.
- Длины: `frameCounts.R/C/L` по слоям; инварианты `n_C === n_R` (`toOfflineFrames = rows.map`, :55–74) и `n_L === n_C`
  (`applyReferenceLine out = frames.map`, `reference-line-feed.ts:110`) — обоснованы кодом, не допущение.
  FAIL → golden невалиден / STOP.

**F4. Мутант M4-16k-at-48k (pre-registered, см. §5) — CORRECTED (CEO, rev 3.3).**
- PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})` / OfflineAudioContext 16000; длительность сохраняется,
  sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
- **sampleRate-разделение (golden остаётся неизменным; в mutant capture пишется фактический `dec.sampleRate`):**

  | Значение | Golden | M4 |
  |---|---|---|
  | `dec.sampleRate` | 48000 | **16000** |
  | `frameStream.sampleRate` | 48000 | 48000 |
  | `golden.sampleRate` | 48000 | 48000 (не меняется) |
  | PCM | 48 kHz | 16 kHz |

  В mutant capture: `golden` не переписывается; `mutant.decSampleRate = 16000` (фактический), `mutant.frameStreamSampleRate = 48000`.
- **Pre-registered expected results (полный список; мутант «убит» только если совпали ВСЕ ожидания, включая контрольные SAME):**
  1) `dec.sampleRate === frameStream.sampleRate` — **FAIL** (16000 vs 48000);
  2) `pcmLength === golden.pcmLength` — **FAIL** (≈ N/3);
  3) `pcmSha256 === golden.pcmSha256` — **FAIL**;
  4) `rows.length === golden.frameCounts.R` — **FAIL** (≈ N16/1024 vs N48/1024);
  5) `last timeSec === golden_R[last].timeSec` — **FAIL** (PCM ≈ 1/3 samples → last off меньше);
  6) `first timeSec === golden_R[0].timeSec` — **контрольная проверка, ожидается SAME** (`t0 = frameSize/2 / sampleRate = 1024/48000` —
     при frameSize=2048 и принудительном sr=48000 не меняется). НЕ объявлять мутант успешным только по падению одной проверки:
     в отчёте — все 6 ожиданий (5 FAIL + 1 SAME-контроль).
  M4 PASS (выжил, т.е. хотя бы одно ожидание не совпало так, как предсказано) → proof FAIL.
- **M4b-metadata-only** — отдельный опциональный мутант (PCM 48k, заголовок/sampleRate=16000): FAIL на проверке
  `sampleRate===48000`/header; не смешивать с M4.

**preflight-блок golden:** `preflight:{F1:{status:"PASS|FAIL|BLOCKED",...}, F2:{...}, F3:{...}, M4:{preRegisteredExpected:"FAIL",result:null}}`;
до фактического прогона все статусы `null` (заполняются только CDP, не предзаполняются).

1. **PCM и R (raw):** в dev-браузере (:3000) на странице с загруженным треком:
   ```js
   // page.evaluate, read-only
   // dev server :3000, base /beLive/ (проверено 007: /beLive/src/... → 200; /src/... → 404)
   const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
   const url = up.getVocalsUrl();
   const { pcm, sampleRate } = await up.decodeVocals(url, {});
   // sampleRate=48000; pcm — Float32Array → выгрузить float32le bytes / sha256
   const framesR = await up.analyzeVocalsFrames(url, { chunkSec: 0.25 });  // R_raw (абсолютные timeSec)
   // framesR: [{timeSec, midi, midiF, rms, depth, amb, octFlag...}] — это R_raw
   ```
   `decodeVocals` и `analyzeVocalsFrames` — экспортированы (`upcoming-notes.ts:847,882`).
2. **CDP capture semantics (P2).** Ниже — предлагаемая семантика; **реализуемость подтверждена только
   статически (007, served-строки); runtime-подтверждение — OPEN до первого браузерного запуска (OWNER GO).**
   Никаких утверждений «CDP работает» до runtime-проверки.

   | Точка | served URL : line (CDP line 0-based) | pause | что доступно в callFrame | что снимаем | фильтр / условие |
   |---|---|---|---|---|---|
   | **B0** `frameStream` entry (F1) | `.../upcoming-notes.ts` served 397 (CDP 396) — вход `frameStream(pcm, sampleRate, opts)` | function call | frame0: `pcm`, `sampleRate`, `opts`; caller frame `analyzeVocalsFrames`: `dec.pcm`, `dec.sampleRate` | `pcmProvenance` (strictEq `pcm===dec.pcm`, оба sampleRate, byte-range SHA LE) | caller frame доступен; `pcm` — objectId; `===` через `Runtime.callFunctionOn`; иначе BLOCKED (не PASS) |
   | **B1** `toOfflineFrames` | `.../useLivePitchFeed.ts` line 26 (CDP 25) — вход функции | function call | аргумент `rows` (Array), `arguments`; locals — после входа строки | `rows.slice(i0,i1)` = R_actual (в выбранном окне) | `Array.isArray(rows) && rows.length > 0`; shape-check ключей (`timeSec,midi,midiF,rms,depth,amb,octFlag`) |
   | **B2** `applyReferenceLine` return | `.../reference-line-feed.ts` line 100 (CDP 99) — `return { frames: out, stats, gapTimes }` | line/return | locals `out`, `stats`, `gapTimes`; args `frames`, `sr`, `options` | `out` = L_actual; детерм. `stats` | `sr === 1000`; `out.length === frames.length` |
   | **B3** pre-call source (перед `setData(withPresentation(...))`) | `.../useLivePitchFeed.ts` served 369 / 581 (CDP 368 / 580) — `setData(withPresentation({...` сразу после `const line = applyReferenceLine(base, baseSr)` | line | locals `line`, `base`, `baseSr`, `line.frames`, `line.stats` | `base` = **C_actual**; `line.frames` = **L_actual**; `baseSr` | `baseSr === 1000 && base.length > 0`; `line.frames.length === base.length` |

   - Для каждой точки: **hitId** (`hitCount`), `breakpointId`, `callFrameId`, served URL/line, снятые SHA;
     всё пишется в `cdpLog` golden.
   - Снятие — через `Debugger.evaluateOnCallFrame` (`returnByValue:true` для примитивов; для массивов — срез окна,
     чтобы не превысить лимит сообщения CDP; полный массив не гоняем).
   - После снятия — `Debugger.resume`; breakpoints удаляются.
   - **Что считается `C_UNVERIFIED / BLOCKED`:** B1 не сработал после готовности offline-контура / `rows` не массив /
     shape не совпал / CDP недоступен (нет Debugger / Playwright CDP session) / снятый объект не соответствует вызову.
   - **literal-port `toOfflineFrames` не допускается как доказательство C** — только вспомогательная сверка
     (port vs C_actual, 1:1) после CDP-захвата.

3. **L_actual и корреляция C → L → Store (P3).**
   - **Основная точка — B3** (один pause даёт `base` = C_actual, `line.frames` = L_actual, `baseSr` одного и того же вызова):
     запись корреляции `cdpHit = {hitId, bpId, callFrameId, url, line, baseSr, shaC, shaL, sameCall: null /* заполняется CDP */}`.
   - **Контроль по B2**: `out` (L) того же вызова должен совпадать по SHA с `line.frames` из B3; несовпадение → BLOCKED для L.
   - **Store snapshot НЕ является L:** `window.__pvizStore.getState().ref` пишется 902-бриджем (`PitchVizBridge.tsx:271-301`,
     `pitchVizPublish.publish`) — это НЕ результат вызова `applyReferenceLine` из offline-пути; поэтому store в L не
     используется. Store (zustand) snapshot — `NOT-VERIFIABLE` / не L (не используется).
   - **B3 = preCallSourceObserved (P2 CEO):** breakpoint B3 (served 369/581, CDP 368/580) стоит ДО вызова
     `setData(withPresentation({...}))`; он доказывает локальный `line.frames` и исходное выражение того же вызова
     (`base`=C, `line.frames`=L, `baseSr===1000`), НО **не** фактический аргумент `setData`: между ними вызов
     `withPresentation(d)` (`useLivePitchFeed.ts:299–301`, served 329–330: `return { ...d, presentation: toPresentation(d.ref, d.voice) }`).
     → статус B3 = **`preCallSourceObserved: captured`**; НЕ утверждать, что фактический аргумент setData захвачен.
     `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`.
     Опционально (PROPOSED, только после runtime-подтверждения): пауза на входе `withPresentation` (`d.ref`) и/или
     `Debugger.setBreakpointOnFunctionCall` на `setData`; иначе — не заявляем.
   - **R→C provenance (P3 CEO):** канонический **R_actual** = `rows` из **B1** (вход `toOfflineFrames`) — того же
     offline-цикла (`useLivePitchFeed.ts:379–383`: `.then(rows => { _offlineFrames = toOfflineFrames(rows) })`);
     отдельный вызов `analyzeVocalsFrames` — **только контроль** (`R_control`), не замена R_actual.
     В golden: `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:"B1→B3 (один offline-цикл)"}`;
     проверки: `rows.length === base(C).length`; `Math.round(rows[i].timeSec*1000) === base[i].tContent`;
     `base === _offlineFrames` (если доступно в callFrame; иначе статическая ссылка на `:383`); вспомогательно:
     документированная карта `toOfflineFrames(rows)` → C 1:1 (проверка связности, не доказательство C).
   - **R→C field-level validator (D2 — полный):** для всех i = 0..n−1 проверить `base[i]` как результат `toOfflineFrames(rows[i])`:
     * `voiced_C === (rows[i].midi !== null)`;
     * `f0Cents_C === (voiced ? rows[i].midi * 100 : null)`;
     * `conf_C === (voiced ? Math.max(0.05, Math.min(1, 1 − rows[i].depth)) : 0)`;
     * `depth_C === rows[i].depth`;
     * `tContent_C === Math.round(rows[i].timeSec * 1000)`;
     * `source_C === (voiced ? 'ref' : 'none')`;
     * `vetoReason_C === (voiced ? null : 'no-ref')`;
     * `rms_C === 0`, `octUp_C === false`, `kStar_C === null`, `creak_C === false`, `residue_C === false`, `unconfirmed_C === false`;
     * порядок/индексы сохранены (`i → i`).
     Validator не заменяет CDP capture и не подменяет C_actual; целые/строки/null — exact, float — точное равенство того же JS-выражения.
   - **Канонизация, индексы, длины слоёв (F3, CEO corrections):** поле `i` появляется **только после канонизации**
     (позиционный индекс). **`arrayPosition === i` проверяется ДО канонизации** на сырых массивах (сортировка/перестановка
     при канонизации запрещены; канонизация только приписывает `i` в исходном порядке). После канонизации:
     `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` — преобразование `R[i]` (i→i); `tContent[i] =
     Math.round(R[i].timeSec*1000)`, `tContent` не убывает; для excerpt `i_abs = i0 + i_local`.
     Длины слоёв задаются **по слоям отдельно** `frameCounts.R` (n_R), `frameCounts.C` (n_C), `frameCounts.L` (n_L);
     инварианты с обоснованием по коду: `n_C === n_R` (`toOfflineFrames = rows.map(...)`, `useLivePitchFeed.ts:55–74`);
     `n_L === n_C` (`applyReferenceLine`: `out = frames.map(f => ({...f}))`, `reference-line-feed.ts:110`, «длина и
     tContent НЕ меняются»; voiced-точки меняют значения, но не длину). Равенство длин — следствие этих инвариантов,
     а не допущение. Каждый слой валидируется против собственного `frameCounts.*`. FAIL любого → golden невалиден / STOP.
   - Пересчёт `applyReferenceLine(C_actual, 1000)` — **только проверка (recomputed)**, не замена L_actual; несовпадение SHA → BLOCKED.
   - Если B3/B2 не удалось или `baseSr !== 1000` / `base.length === 0` → **L_actual = NOT-VERIFIABLE → BLOCKED**
     (не подменять повторным вызовом функции).
   - served-строки (Vite transformed JS): toOfflineFrames 26/CDP25; applyReferenceLine entry 18/CDP17; return 100/CDP99;
     `setData` served 369 / 581 (CDP 368 / 580); при изменении served-строки — перезамер (STOP/пересмотр).

4. **Producer пишет** `golden-04-offline-v2.json` + PCM-контейнер и SHA слоёв; **runner (006)** этих шагов не делает.
   Два захвата: 2 свежие загрузки страницы **или** `clearVocalsFramesCache(url)` (экспортирована :915) — иначе
   `analyzeVocalsFrames` вернёт кэш (`vocalsFrameCache`), и SHA совпадёт «по построению».
   `?s702=1` нужен только для диагностического `__pvizFeed/probeSnapshot` (`diagnosticHas(...,'s702')`, useLivePitchFeed.ts:398–420);
   для C/L он не используется (C/L — через CDP). `?s702Test=1` probe не открывает. В шапку: `captureMethod:"cdp-breakpoint"`,
   `diagnosticParam:"s702"`, `url`, `tonStoreRefEmpty:true` (useTonStore.ref === null — иначе TON·LAB перекрывает путь A),
   `writer`, `__pitchOwner`, `probeSnapshot`, `cacheCleared`, `base:'/beLive/'`.
5. Если какой-то шаг в браузере окажется невыполним без вмешательства в исследуемый путь →
   **честная пометка**: соответствующий слой не parity, статус BLOCKED для этого слоя (без имитации).

---

## 4. Раздельные правила: детерминизм vs parity (закрыто замечание №3)

### D. Детерминизм (внутри одного runner/runtime)
- 2 полных прогона runner на одном и том же PCM → **байт-идентичные файлы** (одинаковый SHA всех слоёв).
- То же для producer: ≥2 захвата golden → если SHA различаются — golden нестабилен → BLOCKED (не parity).
- ε здесь не применяется вообще: только exact/identical.

### R. Уровни доказательности (CEO FINAL P1)
- **`independent execution / verification`**: producer (007) ≠ runner (006) — разные роли/сессии; это независимая
  проверка ВОСПРОИЗВЕДЕНИЯ, а не независимая валидация алгоритма.
- **`repeatability`**: 2 захвата producer в одном коде/браузере/runtime — только повторяемость.
- **`algorithm validation`**: Phase 3a **НЕ доказывает** (нужны внешние аудио-референсы 03/05a/05b/OWNER — Phase 3b/metrics).
- **`cross-model / cross-runtime independence`**: отсутствует (все звенья — deepseek; один runtime) — не заявляем.
- **Мутанты** подтверждают чувствительность parity-теста, НЕ независимость исходной реализации.
- CDP C/L capture — снятие фактического объекта вызова; «независимым источником» не называется.

### P. Parity (producer golden ↔ runner)
- **По умолчанию ε = 0** (exact match) по всем полям R/C/L.
- Если exact fails на float-полях с малыми |Δ| (разные движки/сборки V8):
  1. фиксируется отчёт о расхождении (поля, max |Δ|, распределение);
  2. попытка устранить (тот же runtime/сборка Node/Chromium; no cross-runtime uncertainty);
  3. **только после измеренной калибровки**: ≥2 producer × ≥2 runner на калибровочном корпусе
     (excerpt + synthetic fixture), `ε_f = max_abs_difference` по каждому полю f; значения пишутся
     в golden `calibration.measured`; любое ненулевое ε требует утверждения CEO.
- Целочисленные/строковые/булевы поля (`voiced`, `midi`, `source`, `vetoReason`, флаги, индексы) — **всегда exact**, ε нет.
- `timeSec`/`tContent`/`t_abs`: exact (одна и та же формула в одном runtime; для разных runtime — только по калибровке).
- Любое расхождение вне ε → **FAIL** с `i`, полем, golden/runner значением.

### S. Каноническая сериализация (canonical-json-v1) — P5 (раздельные спецификации)

**S1. Envelope `golden-04-offline-v2.json` (ОБЯЗАТЕЛЬНО для acceptance golden) — ERRATA rev 3.4 (CEO):** canonical JSON
(UTF-8 no BOM, без пробелов, ключи в фиксированном порядке §2.2, числа `JSON.stringify`, `null` всегда, no `undefined`).
Envelope = **обязательная шапка §2.2 целиком** — `schema`, `goldenId`, `createdAt`, `producer` (`kind`, `entry`, `treeId`,
`env`, `dev`, `pitchOwner`, `browser`, `runtime`, `opts`), `input` (`source`, `vocalsSha256`, `pcm`, `decode`, `pcmProvenance`,
`excerptMap`), `timeBase`, `layersRef`, `frameCounts`, `serialization`, `layerSha256`, `boundary`, `calibration`, `lCapture`,
`rProvenance`, `reactCommit`, `displayDelivery`, `cdpLog`, `preflight`, `notes` — **плюс** `layersRef` (пути к
`layer-R/C/L.ndjson`), `frameCounts`, `layerSha256`.
**Inline-массивы R/C/L в acceptance golden ЗАПРЕЩЕНЫ** (данные слоёв — только в NDJSON); inline допускается только в
legacy/diagnostic (если понадобится) с проверкой S4. `probeSnapshot` — опционален (в golden #1 отсутствует: C/L сняты CDP, не probe).

**S2. NDJSON слоёв:** `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson` — 1 кадр = 1 строка, LF после каждой строки,
финальный LF, без пробелов, **порядок ключей** ровно как в §1. Все ключи всегда присутствуют; отсутствие = `null`
(не omit): `octProven: null|true`; `midiF: null` при unvoiced; числа: int — десятичное, float — ECMAScript
`Number.prototype.toString()` (shortest round-trip); **`-0` → `0`**; `NaN`/`±Infinity` запрещены (STOP); доп. округлений нет;
строки — стандартное JSON-экранирование; bool — `true`/`false`; null — `null`.
Optional-поля R: только `octProven` (и `tauPick`, если появится) — при отсутствии `null`; перечень фиксирован.

**S3. Что хешируется (явно):**
- `layerFileSha256` = SHA-256 UTF-8 байтов **файла NDJSON целиком** (включая финальный LF);
- `layerArraySha256` = SHA-256 UTF-8 байтов `'[' + lines.join(',') + ']'` (канонический JSON-массив);
- `envelopeSha256` = SHA-256 байтов canonical envelope;
- `L_stats_det_sha256` = SHA-256 canonical JSON-объекта stats (фикс. ключи; без `elapsedMs`/`appliedAt`);
- `layerSha256` в golden = **`layerFileSha256`** каждого слоя (явно указано).

**S4. Соответствие inline ↔ NDJSON (только legacy/diagnostic):** `jsonArrayBytes(inline)` (re-canonicalize) === `'[' + lines.join(',') + ']'`;
`sha256(jsonArrayBytes)` === `layerArraySha256`; иначе golden невалиден → STOP.

**S5. Обязательная проверка:** browser JS и Node дают **один SHA** на одном массиве; иначе BLOCKED (виноват сериализатор).

---

### T. L stats.det — каноническая структура (D5)

`stats.det` = canonical JSON-объект ровно с этими ключами в этом порядке (14 ключей):
`mode` (string, `"med7"`), `jumpCents` (number, 600), `gapMs` (number, 200), `markerThresholdCents` (number, 180),
`framesIn` (int ≥0), `framesOut` (int ≥0), `voicedIn` (int ≥0), `voicedOut` (int ≥0), `points` (int ≥0),
`jumpsBefore` (int ≥0), `jumpsAfter` (int ≥0), `rejected` (int ≥0), `gaps` (**number** — число gap-переходов, НЕ массив),
`source` (string, `"med7nc"`).

- `gaps` — скаляр (число), не массив. Сортировка/структура `gaps` не применима; список времён — `gapTimes` —
  **отдельный return `applyReferenceLine`**, вне `stats.det` и вне `L_stats_det_sha256`; если включается в golden,
  то только как отдельное **диагностическое** поле вне SHA (numeric ascending, дубликатов нет, exact-сравнение).
- **Исключены из `stats.det` и всех хешей:** `elapsedMs`, `appliedAt` (недетерминированные); `_feedMs`, `_uiMs`;
  `gapTimes` (отдельный return).
- `L_stats_det_sha256` = SHA-256 UTF-8 canonical JSON `stats.det` (ключи в порядке выше).

---

## 5. Поля сравнения (сводно) и мутанты

| Поле | Слой | Правило |
|---|---|---|
| counts, `i`, `voiced`, `midi`, `source`, `vetoReason`, `octFlag`, `kStar`, `creak`, `residue` | R/C/L | exact |
| `timeSec` / `tLocal` / `tAbs` / `tContent` | R/C | exact (иначе по калибровке) |
| `midiF` | R | exact по умолчанию; ε — только по §4 P |
| `rms`,`depth`,`amb` | R | exact по умолчанию; ε — только по калибровке |
| `f0Cents` | C/L | exact (кратен 100) |
| `conf` | C | exact по умолчанию; ε — только по калибровке |
| `L stats.det` (см. §4 T) | L | exact; 14 ключей в каноне; `gaps`=number; `gapTimes` — диагностика вне SHA |
| `boundary_skipped` кадры | **L only** | не входят в L-PASS; R/C сравниваются на всех кадрах excerpt |

**Мутанты (негативный контроль):** ≥5, все обязаны FAIL; PASS = «убито Y из Y».
- объявленные 4: (1) hop 512 вместо 1024; (2) frameSize 1024 вместо 2048; (3) `midiF` заменён квантованным `midi`
  в R-слое; (4) **M4-16k-at-48k** (F4, CORRECTED rev 3.3): PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})`,
  длительность сохраняется, sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
  Golden не меняется: `golden.sampleRate=48000`, `golden.decSampleRate=48000`; mutant capture пишет фактический
  `mutant.decSampleRate=16000`, `mutant.frameStreamSampleRate=48000`.
  **Pre-registered expected (5 FAIL + 1 SAME-контроль):** `dec.sampleRate===frameStream.sampleRate` FAIL (16k vs 48k);
  `pcmLength===golden.pcmLength` FAIL (≈N/3); `pcmSha256===golden.pcmSha256` FAIL; `rows.length===golden.frameCounts.R` FAIL
  (≈N16/1024 vs N48/1024); `last timeSec===golden_R[last].timeSec` FAIL; **`first timeSec===golden_R[0].timeSec` — SAME
  (контроль)**, т.к. `t0 = (0 + 2048/2)/48000 = 1024/48000`. M4 PASS (выжил) → proof FAIL.
  **M4b-metadata-only** (опционально, отдельно): PCM 48k, заголовок/sampleRate=16000 → FAIL на проверке `sampleRate===48000`/header; не смешивать с M4.
- **held-out ≥1**: объявляется аудитором ПОСЛЕ прогона из его закрытого списка; пул заранее не публикуется.
- Выживший мутант → parity FAIL (переделка proof).

**P4 — отдельный статус: `OPEN / NOT-TESTED`; в PASS Phase 3a НЕ входит.**
- Phase 3a PASS = только P0–P3 (паспорт, детерминизм runner, parity R/C/L, мутанты+held-out).
- P4 требует отдельного acceptance-контракта: корпус + заранее зафиксированные ожидания. Черновик корпуса (DRAFT, НЕ acceptance):
  реальная тишина из стема (сегмент+offset+SHA); синтетика тишина/шум; тон 220 (48k); weak-fund 277;
  submix 311+155; octave-bursts 10/30/50/100/200 ms; silence→tone; старт после reset.
- До прогона 006+007 подписывают для каждого состояния ожидаемые инварианты (voiced/f0Cents/midi/rms/…).
  Без этого P4 не запускается как acceptance; exploratory-прогон — только статус `NOT-TESTED`.

---

## 6. TREE-ID и STOP-протокол

- **TREE-ID** до старта: HEAD **`334538dae2347b649ee4e947a2b45f2fd31686d4`**, DIRTY **455**, SHA модулей — полный список 11 файлов (§2.2; `useLivePitchFeed.ts`/`PitchVizBridge.tsx` dirty — рабочие SHA; см. 007-паспорт).
- Сверка TREE-ID golden.producer.treeId ↔ runner.treeId (в момент исполнения) — обязательна; расхождение → STOP.
- **STOP-условия (немедленно, без «дорисуем»):**
  1) golden.producer ≠ runner (по журналу);
  2) SHA PCM не совпал / runner декодировал mp3 сам;
  3) TREE-ID изменился между producer и runner (или во время прогона);
  4) любой расхождение вне ε (после калибровки);
  5) golden без обязательных полей шапки;
  6) попытка получить golden через runner или через live V2/V1 вместо offline A;
  7) изменение кода/конфига во время подготовки (фиксируется SHА; если изменено — новый TREE-ID → новый golden).
- STOP → запись `stop_reason` в отчёт; старые артефакты не удаляются; продолжение только по новому OWNER GO.

---

## 7. Что Phase 3a доказывает и что НЕ доказывает

**Доказывает (если PASS):**
- Детерминированное воспроизведение **offline-path 04 (A)** (R/C/L) на зафиксированном PCM/опциях:
  runner выдает тот же контур (с точностью ε/0), что producer-браузер. (P4 в это не входит — отдельный OPEN/NOT-TESTED.)
- То, что будущие 04-метрики (сравнение с 03/05a/05b) можно считать именно для канона A.
- Что change в коде, ломающий путь, будет пойман parity (мутанты).

**НЕ доказывает:**
- правильность F0 относительно аудио-истины (это Phase 3b/метрики — 03/05/OWNER);
- качество `pitch-core-v2` (отдельно, Phase 3b);
- parity live/V2/V1 путей (не канон);
- synchronous onset/timing истину (sync отдельно не калиброван; Phase 1.4 не авторизовали);
- корректность med7nc как алгоритма (только что применён тот же фильтр);
- работу на других треках/сэмпл-рейтах (контракт — для этого стема 48k).

---

## 8. Открытые пункты и решения (v2.5 — полностью переписан, P4 CEO)

**Закрыто в этом контракте (не требует решения):**
- R/C/L — единая трёхслойная схема;
- C — CDP-capture фактического аргумента (literal-port запрещён как доказательство);
- L — CDP-capture результата `applyReferenceLine` этого же вызова; store.ref — не L;
- PCM — raw float32le, 48 kHz, SHA;
- excerpt — только выровненный по hop: `10 032 128..11 328 512` samples = `209.0026667..236.0106667` s
  (второй: `5 568 512..5 663 744` = `116.0106667..117.9946667` s);
- canonical-json-v1 — спецификация сериализации;
- детерминизм (ε=0, identical SHA) vs parity (ε=0 default, калибровка только по измерению + CEO);
- мутанты (4 + held-out); TREE-ID + STOP; Phase 3a PASS = P0–P3;
- P4 → `OPEN / NOT-TESTED` (отдельный контракт/корпус);
- producer 007 / runner 006 — согласовано (sign-off 2.4); OWNER может переназначить.

**Открыто (реальные открытые вопросы):**
1. **GO на браузерный producer и Phase 3a — НЕ ВЫДАН; только OWNER.**
2. **CDP runtime-подтверждение** (B1/B2/B3: hit, scope, args, served-строки) — OPEN; без runtime-данных
   `C_UNVERIFIED` / `L_UNVERIFIED` → BLOCKED (не имитировать).
3. **Store correlation** — `NOT-VERIFIABLE` без изменения продукта (store.ref пишет 902 bridge); не используется для L.
4. **P4** — `OPEN / NOT-TESTED` (корпус и ожидания — отдельно).
5. **Ненулевой ε** — только после `calibration.measured` + утверждения CEO.
6. **Окончательная геометрическая приёмка Y** (L3) — PRELIMINARY (3/9 PNG; остальные — интерполяция).
7. Выбор второго excerpt (опционально) — producer/OWNER.

**Устаревшее — удалено (P4):** literal-port как открытое решение; `[209.0,236.0]`/`[116.0,118.0]` без выравнивания;
любые ссылки на liveStoreCheck как часть контракта.

---

**Приложение A (L3/L4 от 007, приняты к сведению):** Y-геометрия независимо: 55 линий, шаг 14.796 px,
rms 1.03 px vs формула 006; 59 плашек, median frac 0.355, +0.146 st; 40/59 vs 10/59 → линия = граница строки.
L4: 8/8 OWNER-окон совпали с CSV (`05-OWNER-ACTIONS-v3.md` ↔ `data/02-vs-audio-mismatch-v3.csv`).
**Приложение B:** 009 в этом прогоне — `deepseek-v4.1-flash` (не astra) — см. `PHASE-3A-CONTRACT-REVISION` (v1) App. A.

— 006 + 007, 2026-12-14

---

## 9. Changelog rev 2.1 — применены P1–P8 ревью 007 (2026-12-15)

| Пункт 007 | Что исправлено |
|---|---|
| **P1** (блок) | Режим A: golden-слои на полном стеме (абсолютное время); `timeSec_abs=(off_abs+frameSize/2)/48000`, `tContent=round(timeSec_abs*1000)`; excerpt для runner только при `excerptStartSample % 1024 == 0` (+пример выровненных границ 10032128/11328512), `i_abs = start/1024 + i_local`, `off_abs = start + off_local`; иначе режим B (тогда §7 ограничивает scope excerpt'ом) |
| **P2** (блок) | Границы med7nc — по voiced-точкам: skip first/last 3 voiced, ≥3 voiced-контекста с обеих сторон, gapMs=200 по voiced-точкам; PAD 500 ms — только sanity; golden хранит правило + SHA списка исключённых |
| **P3** (блок) | Импорты dev-страницы `/beLive/src/...` (не `/src/`); `up.getVocalsUrl()`; `?s702=1` для `__pvizStore/__pvizFeed`; добавлен live cross-check `window.__pvizStore.getState().ref` ↔ `applyReferenceLine(C,1000).frames` → `liveStoreCheck`; 2 захвата через 2 загрузки / `clearVocalsFramesCache(url)`; поля captureMethod/diagnosticParam/url/tonStoreRefEmpty/writer/pitchOwner/probeSnapshot/cacheCleared |
| **P4** (блок) | PCM только raw float32le (`.f32`/`.f32.gz`); FLAC/целочисленные контейнеры запрещены; SHA после распаковки; endianness little |
| **P5** | `serialization: canonical-json-v1` (фикс. порядок ключей, без пробелов, UTF-8, NDJSON/CSV-схема). `layerSha256` по байтам этой сериализации |
| **P6** (блок) | HEAD `334538dae2347b649ee4e947a2b45f2fd31686d4`, DIRTY 455; полный список 11 модулей (вкл. `reference-line.ts 55947703…`), dirty SHA — рабочие |
| **P7** | golden → `golden-04-offline-v2.json`; `applyReferenceLine` строка 71; `LIVE_REFERENCE_OPTIONS` markerThresholdCents=180, source med7nc; C `conf=0` для unvoiced; held-out пул не публикуется; `applyReferenceLine(base,1000)` — ms-timebase ≠ audio sr 48000 |
| **P8** | Поля producer: captureMethod, diagnosticParam, url, tonStoreRefEmpty, writer, probeSnapshot, cacheCleared, base, __pitchOwner — в шапке |

— 006 + 007 (rev 2.1, 2026-12-15)


---

## 10. Changelog rev 2.3 — CEO R2 (15.12)

| Требование CEO | Что сделано |
|---|---|
| C: literal-port → проверка соответствия продукту | §3: C_actual снимается **CDP debugger** (breakpoint `useLivePitchFeed.ts:55` → rows; `reference-line-feed.ts:71` → frames при `sr===1000`); literal-port не допускается как доказательство, только вспомогательная сверка; нет CDP → C_UNVERIFIED/BLOCKED |
| Повторяемость ≠ независимость | §4 R: 2 захвата producer — только repeatability; независимость = роли producer 007 / runner 006 + CDP C/L + мутанты; кросс-модельной нет |
| ε=0 не догма; сериализация | §4 S: canonical-json-v1 детально: UTF-8 без BOM, LF, NDJSON, порядок ключей, null всегда, JS shortest-roundtrip float, `-0→0`, запрет NaN/Inf, layerSha256 по байтам файла слоя; browser↔Node cross-test |
| P4 не в PASS | §5/§7: `P4 STATUS: OPEN / NOT-TESTED`; Phase 3a PASS = P0–P3; отдельный корпус/ожидания до прогона |

— 006+007 rev 2.3, 2026-12-15


---

## 11. Changelog rev 2.4 — блокер 007 (L через CDP, served-строки, octProven)

| Пункт 007 | Что исправлено |
|---|---|
| Блокер: L через `__pvizStore.ref` — ошибка | §0/§3: `__pvizStore.ref` пишет 902-бридж, не offline; L снимается **CDP**: breakpoint на `return {frames:out,...}` `reference-line-feed.ts` served 100 (CDP 99) → `out`, или на `setData` после `applyReferenceLine` (served 369/581) → `line.frames` при `baseSr===1000`; сверка SHA с `applyReferenceLine(C_actual,1000)`. `liveStoreCheck` удалён; добавлены `lCapture`, `cdpLog` |
| served-JS vs TS строки | §3: таблица (toOfflineFrames 26/CDP25; applyReferenceLine 18/17; return 100/99; setData 369/581); URL по served-модулям (`b367e54f…`, `5637a970…`) |
| octProven optional vs «все ключи» | §1/§4 S: `midiF: null` при unvoiced; `octProven: null|true`; список optional фиксирован; null, не omit |

— 006+007 rev 2.4, 2026-12-15


---

## 11. Финальный контроль (CEO P5)

- **006** — методология и evidence (§1–§7, §4 S, §5–§7).
- **007** — сверка с кодом и реализуемость (§3 CDP semantics, served-строки, SHA модулей).
- Один общий документ (этот), один changelog (ниже), явные списки закрыто/открыто (§8).

## 12. Changelog rev 2.5 — CEO FINAL DOCUMENT REVISION (P1–P5)

| Пункт CEO | Что исправлено |
|---|---|
| P1 независимость | §4 R переписан: independent execution/verification (producer 007 ≠ runner 006), repeatability (2 захвата), algorithm validation — НЕ доказывается, cross-model/runtime independence — отсутствует; мутанты = чувствительность теста, не независимость |
| P2 CDP semantics | §3.2: таблица B1/B2/B3 (точкая served URL:line + CDP line, pause type, что доступно в callFrame, что снимаем, фильтр); runtime-подтверждение — OPEN; не заявляем реализуемость без данных; список C_UNVERIFIED/BLOCKED |
| P3 correlation | §3.3: B3 (один pause) даёт base=C_actual, line.frames=L_actual, baseSr, hitId; контроль B2 out==line.frames; store.ref НЕ L (пишет 902 bridge) → NOT-VERIFIABLE и не используется; recomputed — только проверка; нет B3/B2 → L NOT-VERIFIABLE/BLOCKED |
| P4 §8 consistency | §8 полностью переписан: закрыто/открыто; удалены literal-port и невыровненные `[209.0,236.0]`; указано GO не выдан; P4 OPEN/NOT-TESTED |
| P5 final control | §11: 006 методология/evidence, 007 код/реализуемость; один документ + один changelog + списки |

— 006 + 007, rev 2.5, 2026-12-15


---

## 13. Changelog rev 2.6 — WORD-FIX 007 (peered review rev 2.5)

- §2.1: убрано слово «независимый» из рекомендации producer=007/runner=006 (противоречило §4 R / CEO P1): теперь
  «отдельная роль; не runner».
- §2.2 `lCapture.method`: `"cdp-caller(B3)|cdp-return(B2)"`; добавлено `sameCallAsC:true`.
- §3.3: явно разделены `store (zustand) snapshot` (NOT-VERIFIABLE, не L) и **consumer boundary** —
  B3 pause → `line.frames` → `setData(withPresentation({ref: line.frames}))`; опциональная post-render проверка
  `PitchCanvas` props `data.ref` — PROPOSED/OPEN.

— 006+007 rev 2.6, 2026-12-15

- rev 2.7: typo-fix §3.3 — `setData` served 369 / 581 (CDP 368 / 580).


---

## 14. Changelog rev 2.8 — аудит 007 v2.7 (D1/D2 + мелочи)

- **D1:** §2.2 — `lCapture.L_actual_sha256/matchesRecomputedL/sameCallAsC` и `cdpLog.hits` по умолчанию **`null`** (не true/число);
  добавлено правило: golden с `true` без `cdpLog` → невалиден/BLOCKED.
- **D2:** §3.3 — B3 = только `callerArgBoundary: captured`; `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`;
  «→ PitchCanvas» убран как доказательство; fiber-проверка PROPOSED/OPEN.
- **Мелочь:** `servedLineCDPByMethod` (`B2:99`, `B3:[368,580]`); `servedUrlByMethod`; capture validators
  (`rows.length === floor((pcm.length-2048)/1024)+1`; first `timeSec === 1024/48000`; pcmSha; excerpt-slice SHA;
  не вызывать clearDecodedCache между decode и analyze).

— 006+007 rev 2.8, 2026-12-15


---

## 15. Changelog rev 2.9 — CEO P5/007: границы L и контекст med7nc

- §2.4 переписан по коду `reference-line.ts`:
  - refFramesToPoints только voiced; median 7 voiced (±3), avg ±1; gap `>0.2 s` обнуляет первую точку после gap
    (`f0Cents=null, source='none', vetoReason='line-gap'`);
  - режим A: R/C совпадают с полным стемом для всех кадров excerpt; L — только для voiced-точек с ≥3 voiced до/после;
  - gap-эффект у края возможен только j=0 (в skip);
  - boundary_skipped(L) = первые/последние 3 voiced-точки (по индексу voiced-точки); unvoiced — напрямую;
  - обязательная gap-dependent проверка interior (gapTransitionInteriorCount + gapTransitionCheck + SHA), несовпадение → BLOCKED;
  - явно разделены scope: R/C — все кадры excerpt; L — только interior;
  - golden.boundary: rule / skippedVoicedIndicesSha256 / gapTransitionInteriorCount / gapTransitionCheck / padMsSanity.

— 006+007 rev 2.9, 2026-12-15


---

## 16. Changelog rev 2.10 — M2/007: §2.6 (validity + capture validators в теле)

- Добавлен §2.6 «Golden validity & capture validators» (перенесено из changelog §14): D1 golden validity rule
  (true без cdpLog → невалиден/BLOCKED), capture validators (rows.length, first timeSec, pcmSha, excerpt-slice SHA,
  S0%1024, i_abs, clearDecodedCache, выровненные окна 10032128..11328512 / 5568512..5663744).
- §0 row №2: PAD ≥ 500 ms помечен как sanity (не критерий); boundary_skipped — по voiced-правилу §2.4.

— 006+007 rev 2.10, 2026-12-15


---

## 17. Changelog rev 3.0 — CEO FINAL REVISION P1–P7 (007 task)

| CEO/007 пункт | Что внесено |
|---|---|
| **P1** PCM/R preflight | §3.0 (PASS/FAIL): pcm.sha256; rows.length; first timeSec; **last timeSec === rows.length*1024/48000**; шаг timeSec; excerpt S0%1024, i_abs, slice SHA, n_local; окна 1265/92; clearDecodedCache; **chunking proof** (chunkFrames=12, yield only, единая сетка off+=1024) |
| **P2** B3 | B3 переименован в **preCallSourceObserved** (pause ДО setData(withPresentation(...)); withPresentation(d) :299–301 вставлен между → аргумент setData НЕ доказан); reactCommit/displayDelivery NOT-VERIFIED; опциональные B4 PROPOSED/OPEN |
| **P3** R→C provenance | R_actual = rows из B1 (вход toOfflineFrames) того же offline-цикла 379–383; отдельный analyzeVocalsFrames = R_control; `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:B1→B3}`; проверки rows.length==base.length, round(rows[i].timeSec*1000)==base[i].tContent, base===_offlineFrames |
| **P4** boundary_skipped | §5: `L only` (R/C — все кадры excerpt), согласовано с §2.4 |
| **P5** serialization | §4 S разделён: S1 envelope (recommend layersRef, без inline), S2 NDJSON слоёв, S3 какие байты: layerFileSha256 / layerArraySha256 / envelopeSha256 / L_stats_det_sha256 / layerSha256=layerFileSha256, S4 inline↔NDJSON, S5 browser↔Node |
| **P6** статусы | строка статусов в шапке: CDP OPEN; preCallSourceObserved; react/display NOT-VERIFIED; P4 OPEN/NOT-TESTED; ε по калибровке+CEO; OWNER GO NOT ISSUED |
| **P7** closure | таблица закрытия P1–P7 (этот §17) + один changelog; SHA в мост → 007 sign-off → CEO |

— 006+007 rev 3.0, 2026-12-15


---

## 18. Changelog rev 3.1 — CEO FINAL MICRO-REVISION D1–D5

| Пункт | Статус | Что внесено |
|---|---|---|
| **D1** lastTimeSec | CLOSED | §3.0: `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate = n*1024/48000` при 2048/1024/48000; шаг 1024/48000 |
| **D2** R→C mapping | CLOSED | §3.3: полный field-level validator всех полей toOfflineFrames (`voiced`, `f0Cents=midi*100|null`, `conf=clamp(1−depth)`, `depth`, `tContent=round(timeSec*1000)`, `source`, `vetoReason`, `rms=0`, `octUp=false`, `kStar=null`, `creak=false`, `residue=false`, `unconfirmed=false`, порядок i→i); не заменяет CDP C_actual |
| **D3** gap provenance | CLOSED | §2.4: условие силы j=0 (полные предыдущие voiced-точки + полная сетка); первая voiced-точка excerpt сверяется с полным L; эталон t_{j−1} — полный L стема; нет полного L → L-check BLOCKED |
| **D4** serialization | CLOSED | §4 S1: envelope = только layersRef + frameCounts + layerSha256; inline R/C/L в acceptance golden запрещены; S4 только legacy/diagnostic; §2.2 schema — layersRef |
| **D5** L stats | CLOSED | §4 T: канон stats.det (14 ключей в порядке mode…source, типы), `gaps`=number (не массив); `gapTimes` — отдельный return, диагностика вне stats.det и вне SHA; исключены elapsedMs/appliedAt/_feedMs/_uiMs; `L_stats_det_sha256` = canonical JSON stats.det; §5 L stats → exact канон |

— 006, rev 3.1, 2026-12-15

---

**rev 3.1.1 (2026-12-15, 006):** stale-line fix по 007 — §18 D5-строка выровнена с §4 T (`gaps`=number; `gapTimes` вне stats.det и вне SHA; `L_stats_det_sha256`); нормативное тело §2.4/§3.0/§4 T/D1–D5 без изменений.


---

## 19. Changelog rev 3.2 — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 + REQUIRED CORRECTIONS)

**База:** v3.1.1 (ACCEPT documentary CEO, SHA `fd72acad…`) — нормативное тело сохранено; добавлен §3.1 preflight, §5 M4/M4b,
§2.2 `pcmProvenance`/`excerptMap`, §2.3 F1, §2.4 F2, §3.3 F3, статусы обновлены (v3.1.1 ACCEPT documentary; rev 3.2 — на review).

### Closure F1–F4 (замечание → изменение → проверяемый критерий → статус)

| # | Замечание CEO | Изменение в rev 3.2 | Проверяемый критерий (PASS) | Статус |
|---|---|---|---|---|
| **F1** | PCM provenance identity | §3.1 F1 + §3.0 B0 (bp на `frameStream` served 397/CDP 396) + caller frame `analyzeVocalsFrames` → `dec.pcm`; `pcm===dec.pcm` через `Runtime.callFunctionOn`; без повторного `decodeVocals`; `decSampleRate`/`frameStreamSampleRate` отдельно; SHA byte-range LE float32; §2.2 `pcmProvenance` | `strictEq===true`; `equalSampleRates===true===48000`; `pcmSha256` = SHA(raw LE bytes from byteOffset/byteLength); caller frame доступен; иначе BLOCKED | CLOSED (документ) |
| **F2** | full-stem↔excerpt mapping | §3.1 F2 + §2.4: S0,S1,Nfull целые ≥0; `S1` exclusive; bounds; `S0%1024===0`; `i0`,`nLocal`,`nFull`; `excerptSlice` из того же PCM; `i_abs`; общая формула `timeSec(off)`; `excerptMap` в golden | Все неравенства/формулы выполняются; `timeSec_abs===golden_R[i_abs].timeSec`; excerpt-computed R/C ≡ golden_R/C slice; L interior §2.4; окна 1265/92 | CLOSED (документ) |
| **F3** | D2 index/order | §3.1 F3 + §3.3: `arrayPosition===i` ДО канонизации; после — `canonR/C/L[i].i===i`; `frameCounts.R/C/L` по слоям; инварианты `n_C===n_R` (:55–74), `n_L===n_C` (`reference-line-feed.ts:110`) | `arrayPosition`-проверка на сырых; индексы i→i; каждая длина против своего `frameCounts`; FAIL → STOP | CLOSED (документ) |
| **F4** | M4 16k-at-48k однозначность | §3.1 F4 + §5: точное определение (PCM 16k, harness передаёт sr 48000; sampleRate-таблица golden/mutant разведена); pre-registered expected (5 FAIL + 1 SAME); M4b-metadata-only отдельно | M4 обязан совпасть со всеми 6 ожиданиями (5 FAIL + first timeSec SAME-контроль); M4 PASS (выжил) → proof FAIL; M4b не смешивать с M4 | CLOSED после rev 3.3 (см. §20) |

### Остающиеся OPEN / NOT-VERIFIED (без изменений)

- **CDP runtime** — OPEN (до OWNER GO и первого браузерного прогона; все `null`, `true` не предзаполняются).
- **`preCallSourceObserved` (B3)** — captured только после CDP; reactCommit / displayDelivery — NOT-VERIFIED.
- **P4 acceptance** — OPEN / NOT-TESTED; вне PASS Phase 3a (PASS = P0–P3).
- **Ненулевой ε** — только по измеренной калибровке + утверждение CEO; default ε=0.
- **held-out мутант** — объявляется аудитором после прогона; пул не публикуется.
- **OWNER GO** — NOT ISSUED (ни документ, ни ACCEPT CEO не создают разрешения на запуск).

— 006, rev 3.2, 2026-12-15


---

## 20. Changelog rev 3.3 — F4 CORRECTION (CEO REVIEW rev 3.2: ACCEPT WITH ONE REQUIRED CORRECTION)

**База:** rev 3.2 (F1–F3 ACCEPT CEO; F4 — REQUIRED CORRECTION). Остальной текст v3.2 не изменён.

### Что исправлено в F4

| # | Замечание CEO | Исправление |
|---|---|---|
| **F4.1** | Противоречие в sampleRate: `decSampleRate` mutant должен быть 16000, golden — 48000 | §3.1 F4 + §5: добавлена таблица: golden `dec.sampleRate=48000`, `frameStream.sampleRate=48000`, `golden.sampleRate=48000`, PCM 48k; mutant: `dec.sampleRate=16000`, `frameStream.sampleRate=48000`, golden.sampleRate не меняется, PCM 16k; mutant capture пишет фактический `decSampleRate=16000` |
| **F4.2** | First timeSec не обязан падать (при frameSize=2048, sr=48000 `t0=1024/48000` тот же) | §3.1 F4 + §5: `first timeSec === golden_R[0].timeSec` перенесён в **expected SAME (контроль)**; `last timeSec === golden_R[last].timeSec` остаётся **expected FAIL** |
| **F4.3** | Нельзя объявлять мутант успешным по падению одной проверки | §3.1 F4: pre-registered список = 5 FAIL + 1 SAME-контроль; отчёт обязан показать все 6 ожиданий; M4 PASS/«выжил» (хотя бы одно ожидание не совпало) → proof FAIL |

### Closure (обновлено)

| Пункт | Решение CEO | Статус |
|---|---|---|
| F1 PCM identity | ACCEPT | CLOSED |
| F2 excerpt mapping | ACCEPT | CLOSED |
| F3 index/order | ACCEPT | CLOSED |
| F4 mutation | CORRECTED в rev 3.3 (таблица sampleRate; first= SAME; last= FAIL) | CLOSED (документ) → 007 sign-off → CEO |

### OPEN (без изменений; документарное уточнение runtime-статусы не закрывает)

CDP runtime preflight и корреляция B1/B2/B3; реальное доказательство C_actual/L_actual; PCM provenance runtime capture;
full-stem↔excerpt runtime equality; реальное прохождение D2 validator; `reactCommit`/`displayDelivery`; P4 — pitch quality;
ненулевой ε; финальная Y-геометрия; качество med7nc; Phase 3b. **OWNER GO отсутствует.**

— 006, rev 3.3, 2026-12-15


---

## 21. Changelog rev 3.4 — ERRATA §4 S1 (envelope/manifest), приведено к факту golden #1

**Проблема (CEO):** противоречие §2.2 «обязательная шапка» vs §4 S1 «Envelope хранит только `layersRef`, `frameCounts`, `layerSha256`».
**Исправление (только S1, остальной текст без изменений):**
- Envelope = **обязательная шапка §2.2 целиком** + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; S4 — только legacy/diagnostic.
- Список фактических ключей golden #1 (2026-12-15): `schema, goldenId, createdAt, producer, input (… pcmProvenance, excerptMap), timeBase, layersRef, frameCounts, serialization, layerSha256, boundary, calibration, lCapture, rProvenance, reactCommit, displayDelivery, cdpLog, preflight, notes`; `probeSnapshot` — опционален (в golden #1 нет).
- **Golden #1 не меняется** (его `notes.contractSha` = bdd4407f… = rev 3.3): rev 3.4 — документарная errata, data-пакет заморожен.
- Факт исполнения (для протокола): OWNER GO 2026-12-15 ~01:18; golden #1 снят 05:18; Chrome-runner (006) exact PASS ε=0 (R/C/L 0 diffs); Node cross-runtime ε_midiF=2^-47 — калибровка; held-out — commitment опубликован, ждёт выбора CEO.

— 006, rev 3.4, 2026-12-15
