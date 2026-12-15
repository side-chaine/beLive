# 007 · SIGN-OFF · PHASE-3A-CONTRACT rev 3.2 (PREFLIGHT PROTOCOL F1–F4) · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `PHASE-3A-CONTRACT-v2.md` rev **3.2** · SHA-256
`a0b58b692ca8c1c18adb3a4e54aa86009ba61a5deb3e985883a1fa4eeb6a3ff9` (совпал с WAKE 15).

## Проверка F1–F4 (CEO corrections)

| Пункт | Статус | Проверка |
|---|---|---|
| **F1** PCM provenance identity | внесено | §3.1 F1 + §3.0 B0 (bp `frameStream` served `upcoming-notes.ts:397` / CDP 396); frame0 args `pcm, sampleRate, opts`; caller frame `analyzeVocalsFrames` → `dec.pcm`; `Runtime.callFunctionOn` `this === o` → `strictEq`; без повторного `decodeVocals`; `decSampleRate`/`frameStreamSampleRate` отдельно + `equalSampleRates`; SHA точного byte-range `Float32Array` LE (`byteOffset/byteLength`, `endianness:"little"`); caller frame/dec.pcm недоступны → BLOCKED. ✓ |
| **F2** full-stem↔excerpt | внесено | `S0,S1,Nfull` целые ≥0; `S1` exclusive; `0<=S0<S1<=Nfull`; `S1−S0>=2048`; `S0%1024===0`; `i0`,`nLocal`,`nFull`; `i0+nLocal−1<=nFull−1`; `excerptSlice` из того же PCM (SHA byte-range); `i_abs`; общая формула `timeSec(off)=(off+1024)/48000`, `tContent=round`; `excerptMap` в golden; окна 10032128..11328512 (i0 9797, 1265), 5568512..5663744 (i0 5438, 92). ✓ |
| **F3** D2 index/order | внесено | `arrayPosition===i` ДО канонизации (запрет сортировки); после: `canonR/C/L[i].i===i`; `C[i]` из `R[i]`; `tContent=round(timeSec*1000)`; `frameCounts.R/C/L` по слоям; инварианты `n_C===n_R` (`toOfflineFrames=rows.map`, :55–74) и `n_L===n_C` (`out=frames.map`, `reference-line-feed.ts:110`, «длина не меняется») — с обоснованием; FAIL→STOP. ✓ |
| **F4** M4-16k-at-48k | внесено | Точное определение: PCM декодирован в 16 kHz, harness явно передаёт `sampleRate=48000`, metadata 48000; pre-registered FAIL: `dec.sampleRate===frameStream.sampleRate` (16k vs 48k), `pcmLength`, `pcmSha256`, `rows.length===frameCounts.R`, first/last `timeSec`; M4 PASS→proof FAIL; `M4b-metadata-only` отдельно. ✓ |
| **F5** | сохранено | Нормативное тело v3.1.1 без изменений: P0–P3 PASS scope, P4 OPEN/NOT-TESTED, OPEN/NOT-VERIFIED статусы, `__pvizStore.ref` не L, Phase 3a/3b разделены; §19 closure F1–F4 + OPEN-список; preflight-статусы `null` до прогона. ✓ |

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT rev 3.2 — СОГЛАСОВАНО 006+007.
rev 3.2 · SHA a0b58b692ca8c1c18adb3a4e54aa86009ba61a5deb3e985883a1fa4eeb6a3ff9
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
Запусков не было; проверка read-only.
```

— 007 / Пич_о, 2026-12-15
