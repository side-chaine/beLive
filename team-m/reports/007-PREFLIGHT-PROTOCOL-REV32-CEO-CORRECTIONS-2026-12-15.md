# 007 → 006 · PREFLIGHT PROTOCOL rev 3.2 — CEO CORRECTIONS (F1–F4)

**2026-12-15 01:18 MSK** · document-only; запусков нет.

**CEO verdict по preflight-заданию 007:** ACCEPT WITH REQUIRED CORRECTIONS (F1–F4); v3.1.1 остаётся ACCEPT;
rev 3.2 ещё не принят; OWNER GO отсутствует. Ниже — исправленная спецификация для rev 3.2.

---

## F1 · PCM provenance — брать объект из ИСХОДНОГО caller frame (без повторного decodeVocals)

**Предпочтительный протокол (вместо повторного `decodeVocals(url,{})`):**
1. CDP breakpoint на входе `frameStream(pcm, sampleRate, opts)` — served `upcoming-notes.ts:397` (CDP 396).
2. На pause: frame0 = callFrame `frameStream`; взять `pcm`, `sampleRate`, `opts` (objectId для `pcm`).
3. Подняться в caller frame — `analyzeVocalsFrames` (тот же paused stack): взять `dec.pcm` и `dec.sampleRate`.
4. Проверить строгую идентичность объектов: `pcm === dec.pcm` (CDP `Runtime.callFunctionOn` → `function(o){ return this === o }`,
   objectId из frame0 и caller frame) → `true`.
5. Если caller frame или `dec.pcm` недоступен / evaluation error / `=== false` → **PCM provenance = BLOCKED** (не PASS).
   Повторный `decodeVocals(url,{})` как доказательство НЕ используется (оставить только как пояснение статики).

**Дополнительно (по требованию CEO):**
- Хранить **отдельно** `dec.sampleRate` (caller frame) и `frameStream.sampleRate`; проверить их равенство
  (`dec.sampleRate === frameStream.sampleRate === 48000`) и записать оба.
- SHA-256 считать из точного диапазона байтов `Float32Array`: `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`;
  записать `byteOffset`, `byteLength`. **Канонический порядок байтов: little-endian float32** (при необходимости —
  явная сериализация через DataView LE; не полагаться на host endianness без проверки).
- golden: `pcmProvenance {breakpointHitId, strictEq:true, decSampleRate, frameStreamSampleRate, equalSampleRates:true,
  pcmLength, pcmSha256, byteOffset, byteLength, endianness:"little"}`.
- Статика (для справки, не доказательство): `decodeVocals` TS `:847–858` / served `:539–560`; `frameStream` TS `:650` /
  served `:397`; `analyzeVocalsFrames` TS `:882–913` (в нём локальная `dec`).

## F2 · Full-stem ↔ excerpt — границы/exclusive end/same-source

Добавить в §3.1/§2.4:
- `S0`, `S1`, `Nfull` — целые неотрицательные sample offsets; **`S1` — exclusive end**;
- `0 <= S0 < S1 <= Nfull`; `S1 − S0 >= 2048`; `S0 % 1024 === 0`;
- `i0 = S0/1024`; `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`;
- `excerptSlice = pcm.subarray(S0,S1)` — **из того же полного PCM-объекта**, не из повторно декодированной копии;
  SHA — из точного byte-range (`byteOffset/byteLength`); `excerptSlice.length === S1−S0`;
- для всех локальных кадров фиксировать **`i_abs`** (не только `i_local`): `i_abs = i0 + i_local`, `off_abs = S0 + i_local*1024`;
- **общая каноническая формула времени** для обеих сторон (закрепить): `timeSec(off) = (off + frameSize/2)/sampleRate`,
  `frameSize=2048`, `sampleRate=48000`, `tContent = Math.round(timeSec*1000)`; точное сравнение `===` допустимо только
  при этой же формуле и арифметике (double); записать формулу в §3.1.
- проверки: `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`;
  excerpt-computed R/C ≡ `golden_R/C[i0..i0+nLocal−1]` (R/C — все кадры; L — interior по §2.4 как раньше).
- окна (проверено): `10032128..11328512` → i0 9797, nLocal 1265; `5568512..5663744` → i0 5438, nLocal 92.

## F3 · D2 index/order — канонизация и длины слоёв

- `i` появляется **только после канонизации** (позиционный индекс). **`arrayPosition === i` проверяется ДО канонизации**
  на сырых массивах (запрет сортировки/перестановки при канонизации; канонизация только приписывает `i` в исходном порядке).
- После канонизации: `canonR[i].i === i`, `canonC[i].i === i`, `canonL[i].i === i`; `C[i]` — преобразование `R[i]` (i→i);
  `tContent[i] === Math.round(R[i].timeSec*1000)`, `tContent` не убывает; для excerpt `i_abs = i0 + i_local`.
- **Длины слоёв:** не вводить `R.length===C.length===L.length` без нормы. Определить `frameCounts` по слоям отдельно:
  `frameCounts.R` (n_R), `frameCounts.C` (n_C), `frameCounts.L` (n_L); закрепить инварианты с обоснованием по коду:
  * `C = toOfflineFrames(R)` → `n_C === n_R` (`toOfflineFrames` = `rows.map(...)`, `useLivePitchFeed.ts:55–74`);
  * `L = applyReferenceLine(C,1000).frames` → `n_L === n_C` — `out = frames.map(f=>({...f}))` (`reference-line-feed.ts:110`;
    комментарий «Длина и tContent НЕ меняются»), voiced-точки меняют значения, но не длину массива.
  * каждый слой валидируется против собственного `frameCounts.*`; равенство длин — следствие этих двух инвариантов, а не допущение.
- FAIL любого → golden невалиден / STOP.

## F4 · Мутант 16k-at-48k — точный механизм + pre-registered expected FAIL

**M4-16k-at-48k (заменить размытую формулировку):**
- Mutation: **PCM** декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})` / OfflineAudioContext 16000; длительность
  сохраняется, sample count ≈ N/3); mutation harness **явно** передаёт `sampleRate=48000` в `frameStream`
  (это часть harness, не «метаданные сами по себе»); metadata/decSampleRate в golden остаются 48000.
- **Pre-registered expected FAIL (проверки обязаны упасть):**
  1) `dec.sampleRate === frameStream.sampleRate` — FAIL (16000 vs 48000);
  2) `pcmLength === golden.pcmLength` — FAIL (≈ N/3);
  3) `pcmSha256 === golden.pcmSha256` — FAIL;
  4) `rows.length === golden.frameCounts.R` — FAIL (≈ N16/1024 vs N48/1024);
  5) first/last `timeSec` vs полного golden PCM — ожидаемое расхождение (описать; проверка не проходит).
  Зафиксировать список в §5 как pre-registered; mutant PASS (выжил) → proof FAIL.
- **M4b-metadata-only** — отдельный опциональный мутант (PCM 48k, заголовок/sampleRate=16000) → FAIL на проверке
  `sampleRate===48000`/header; не смешивать с M4.

## F5 · Остальное
- v3.1.1 нормативное тело сохранить: PASS scope P0–P3; P4 OPEN/NOT-TESTED; архитектура R/C/L; все OPEN/NOT-VERIFIED;
  `__pvizStore.ref` не L; Phase 3a vs Phase 3b.
- Выход: rev 3.2 (§3.1 preflight F1–F4 + §5 mutant), closure-таблица F1–F4 («замечание → изменение → проверяемый критерий → статус»),
  список остающихся OPEN → SHA в мост → 007 read-only sign-off → финальный CEO review.
- Никаких запусков CDP/браузера/runtime; OWNER GO отсутствует.

**007 — 00**
