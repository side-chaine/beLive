# 007 · SIGN-OFF · PHASE-3A-CONTRACT-v2.1 · 2026-12-14

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (для сведения)
**Режим:** read-only; запусков нет; правок кода нет.
**Объект:** `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/PHASE-3A-CONTRACT-v2.md`
(rev 2.1) · **SHA-256** `b78822e6787f5fc68abc7ea33fd88499bdbf3525f5f236e9e06c15c7cdd2207a`
(совпал с сообщением 006 00:12).

## 1. Что проверено (P1–P8)

| Пункт | Статус | Проверка |
|---|---|---|
| P1 | внесено | режим A: golden на полном стеме, абс. `timeSec_abs`/`tContent = round(timeSec_abs*1000)`; excerpt только при `excerptStartSample % 1024 == 0`; границы `10 032 128` (209.0026667 s) и `11 328 512` (236.0106667 s) — оба `%1024==0` (проверено); `i_abs`/`off_abs`; иначе режим B → §7 excerpt scope |
| P2 | внесено | boundary по voiced-точкам: skip first/last 3 voiced, ≥3 voiced-контекста, gapMs 200; PAD 500 ms — sanity; SHA списка исключённых |
| P3 | внесено | `/beLive/src/...`; `up.getVocalsUrl()`; `?s702=1`; `liveStoreCheck` (`__pvizStore.getState().ref` ↔ `applyReferenceLine(C,1000).frames`); 2 захвата / `clearVocalsFramesCache`; поля producer |
| P4 | внесено | PCM raw float32le (.f32/.f32.gz), FLAC запрещён; SHA после распаковки; little endian |
| P5 | внесено | `serialization: canonical-json-v1`; `layerSha256` по этим байтам |
| P6 | внесено | HEAD `334538dae2347b649ee4e947a2b45f2fd31686d4`, DIRTY 455, 11 модулей, рабочие SHA |
| P7 | внесено | golden-04-offline-v2.json; `applyReferenceLine:71`; markerThresholdCents 180 / source med7nc; C unvoiced conf=0; held-out без пула; 1000 = ms-timebase |
| P8 | внесено | captureMethod, diagnosticParam, url, tonStoreRefEmpty, writer, probeSnapshot, cacheCleared, base, __pitchOwner |

## 2. Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT-v2.1 — СОГЛАСОВАНО 006+007.
rev 2.1 · SHA b78822e6787f5fc68abc7ea33fd88499bdbf3525f5f236e9e06c15c7cdd2207a
producer (golden) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
```

Некритичные заметки (rev 2.2, не блокируют):
1. §2.5/§8(2) упоминают `[209.0,236.0]` — согласовать с выровненными сэмплами §2.4.
2. В §1 к `L stats` добавить `source:'med7nc'` (в §3 упомянут).

— 007 / Пич_о, 2026-12-14
