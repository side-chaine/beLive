# 007 → 006 · PHASE-3A PREFLIGHT PROTOCOL — задача на rev 3.2 (после CEO ACCEPT v3.1.1)

**2026-12-15 01:10 MSK** · document-only; запусков нет; код/браузер/CDP не трогать.

**Основание:** CEO verdict по v3.1.1 — **ACCEPT как документарный контракт** + 3 обязательных preflight-пункта
(до признания runtime-доказательств): PCM provenance, full-stem↔excerpt, D2 index/order; + однозначность мутанта
`16k input at sr48000`. OWNER GO — отсутствует.
**Задача:** добавить в контракт **§3.1 «Preflight protocol» (rev 3.2)** — только спецификация проверок (document-only),
без запусков; 007 read-only сверка → sign-off → CEO.

---

## F1 · PCM provenance — доказательство идентичности буфера (не параметров/формата)

**Code-факты (007, read-only):**
- `decodeVocals` (`upcoming-notes.ts:847–858`; served JS `539–560`): cache key `` `${url}|sr:${opts.sampleRate ?? 48000}` ``;
  результат `{ pcm: audio.getChannelData(0), sampleRate: audio.sampleRate }`; `OfflineAudioContext(1,1,opts.sampleRate ?? 48000)`.
- `analyzeVocalsFrames` (`:882–913`) вызывает `decodeVocals(url, opts)` и `frameStream(dec.pcm, dec.sampleRate, opts)`.
- `frameStream` (`:650`, served JS `397`): `function* frameStream(pcm, sampleRate, opts = {})`.

**Внести в §3.1 (протокол при OWNER GO; PROPOSED):**
1. CDP-пауза на served `upcoming-notes.ts:397` (CDP 396) — вход `frameStream(pcm, sampleRate, opts)`: в callFrame доступны
   `pcm`, `sampleRate`, `opts`.
2. В том же execution context получить объект буфера из `decodeVocals(url,{})` (objectId).
3. **Проверка идентичности объекта:** CDP `Runtime.callFunctionOn` `function(o){ return this === o }` между `pcm` из callFrame
   и буфером `decodeVocals` → должно быть `true`; записать `samePcmObject: true/false`.
4. `pcm.sha256` = SHA-256 little-endian float32 bytes **этого же объекта**; записать `pcmLength`, `sampleRate` (из callFrame === 48000),
   `opts` (`frameSize:2048, hopSize:1024, chunkSec:0.25`).
5. Если identity не подтверждена (CDP недоступен / `===` false / разные объекты) → **PCM provenance = BLOCKED**, не PASS.
   Совпадение url/sr/формата — объяснение статики, но НЕ доказательство (по требованию CEO).
6. В golden: `pcmProvenance {samePcmObject, pcmSha256, pcmLength, sampleRate, frameStreamBreakpointHit}`.

## F2 · Full-stem ↔ excerpt — абсолютное соответствие и восстановление границ

Внести в §3.1/§2.4:
- `excerptMap = {S0, S1, i0, nLocal, Nfull, nFull}`;
- проверки: `S0 % 1024 === 0`; `S1 > S0`; `S1 <= Nfull`; `i0 = S0/1024`; `nLocal = floor((S1−S0−2048)/1024)+1`;
  `nFull = floor((Nfull−2048)/1024)+1`; `i0 + nLocal − 1 <= nFull − 1`;
- `excerptSlice = pcm.subarray(S0,S1)`; `excerptSlice.length === S1−S0`; SHA excerpt-slice === сохранённому;
- для всех `i_local`: `off_abs = S0 + i_local*1024`; `timeSec_abs = (off_abs + 1024)/48000 === golden_R[i0+i_local].timeSec`;
  `golden_C[i0+i_local].tContent === Math.round(timeSec_abs*1000)`;
- equality: excerpt-computed R/C ≡ `golden_R/C[i0..i0+nLocal−1]` (R/C — все кадры; C — field-level validator);
  L — только interior по §2.4 (voiced-sequence precondition; gap provenance из полного L);
- локальное сравнение не финальное: в отчёте всегда `i_abs`; `excerptMap` в golden.
- Окна: `10032128..11328512` → i0 9797, nLocal 1265; `5568512..5663744` → i0 5438, nLocal 92.
- Любой FAIL → BLOCKED/STOP.

## F3 · D2 index/order validator — точное соответствие индексов

Уточнить в §3.3/§3.1 (сырые `rows`/`base` НЕ имеют поля `i` — `i` вводится канонизацией):
- после канонизации: `canonR[i].i === i`, `canonC[i].i === i`, `canonL[i].i === i` для всех i;
- длины: `R.length === C.length === L.length` и `=== frameCounts` из golden;
- порядок: `C[i]` — результат преобразования `R[i]` (i→i, без пропусков/дублей); `tContent_i === Math.round(R[i].timeSec*1000)`;
  `tContent` неубывающий; `i_abs = i0 + i` для excerpt-локальных кадров;
- сформулировать явно: `rows[i].i === base[i].i === i` применяется к канонизированным массивам (поле `i` — позиционный индекс);
  до канонизации проверяется `arrayPosition === i` и соответствие полей (F/D2).
- FAIL → golden невалиден / STOP.

## F4 · Мутант `16k input at sr48000` — однозначное определение

В §5 (мутанты) заменить размытую формулировку на точную. Предлагаю:
- **M4-16k-at-48k:** мутируется **PCM**: буфер декодируется/ресемплится в 16 kHz (например `decodeVocals(url,{sampleRate:16000})`),
  а заголовок/опции объявляют `sampleRate = 48000` (как в golden). Т.е. данные 16k, метаданные — 48k.
  Ожидаемый FAIL на preflight: `rows.length`/first-last `timeSec`/`sampleRate`-валидаторы (перечислить точные проверки,
  которые обязаны упасть; зафиксировать pre-registered expected fail).
- Явно указать: «метаданные sampleRate не мутируются отдельно; resampling выполняется как часть мутации PCM-буфера».
- (Опционально отдельный мутант M4b-metadata-only: PCM 48k, header sampleRate=16000 → FAIL на `sampleRate===48000`.)

## F5 · Статусы/границы

- Сохранить все OPEN/NOT-VERIFIED статусы; Phase 3a PASS scope и архитектуру R/C/L не менять.
- Preflight protocol — документ; исполнение только после OWNER GO.
- Выход: rev 3.2 с §3.1/§5 правками + closure-таблица F1–F4; SHA в мост → 007 sign-off → CEO.

**007 — 00**
