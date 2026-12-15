# PHASE 3a GOLDEN CAPTURE · 2026-12-15 · producer 007

**OWNER GO:** дано OWNER (BRO) 2026-12-15 ~01:18 MSK («00 / даю GO !») — Phase 3a: браузерный producer 007
(CDP preflight + golden) + runner 006. Вне Phase 3a (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — не входит.
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev 3.3 (SHA `bdd4407f…`; F1–F4, F4 corrected) — применён.
**TREE-ID:** canonical `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `334538d` · DIRTY 455 ·
dev `http://localhost:3000/beLive/`.
**Браузер:** HeadlessChrome/160.0.0.0 (Playwright MCP), page URL `/beLive/`. **pitchOwner:** `bridge`.
**Стем:** `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2`.
**ТОН·LAB ref:** false (precondition выполнено). **Microphone permission:** выдано (Playwright context), т.к. PitchVizBridge
требует mic init для публикации; золотые слои сняты из offline-path; mic-кадры не использовались.
**CDP:** Debugger breakpoints (точки — served-JS 1-based → CDP lineNumber 0-based):
B0 `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; condition `opts.chunkSec===0.25`) → `pcm`, sampleRate, opts;
caller frame `analyzeVocalsFrames` → `dec.pcm`, `dec.sampleRate`;
B1 `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R_actual);
B2 `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99, condition sr===1000) → `out`, `stats`;
B3 `setData` after `applyReferenceLine` (`useLivePitchFeed.ts` served 369 / CDP 368, condition baseSr===1000) → `base` (C), `line` (L).
Все 4 захвата — в одной странице/одном offline-цикле.

## Preflight F1–F4 (фактические результаты)

| Пункт | Результат 007 | Подробности |
|---|---|---|
| **F1 PCM provenance identity** | **PASS** | `pcm === dec.pcm` → **strictEq true**; `decSampleRate=48000`, `frameStreamSampleRate=48000`, equal; `pcmLength=19 030 150`; byteLength 76 120 600; byteOffset 0; sha256 `b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c`; endianness little; opts `{chunkSec:0.25}`; B0 hit 1, caller analyzeVocalsFrames найден. |
| **F2 full-stem ↔ excerpt** | **PASS** | S0=10 032 128, S1=11 328 512 (exclusive), S0%1024=0; i0=9797; nLocal=1265; nFull=18 583; sliceLen=1 296 384; slice sha256 `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d`; `timeSec[0]=1024/48000`; last `timeSec=396.43733333333336 === n*1024/48000`; шаг 1024/48000 exact; t0 окна =209.024 s, tContent0=209024; i0+nLocal−1=11061 < nFull. |
| **F3 D2 index/order + lengths** | **PASS** | длины R=C=L=18 583 (=frameCounts); `fieldBad=0` (полный field-level validator R→C по всем 18 583 кадрам); `B2 out === B3 line.frames` (lEq true); `stats.det` B2 vs B3 equal; порядок сохранён; `i` — позиционный индекс при канонизации. |
| **F4 M4-16k-at-48k** | **PRE-REGISTERED / NOT-RUN** | В golden `preflight.M4 = {preRegisteredExpected:"FAIL", result:null}`; 5 FAIL + 1 SAME-контроль по контракту rev 3.3; мутант запускает runner (006). |
| **Boundary/L** | PASS (golden-derived) | voiced in excerpt = 927; skipped first/last 3 voiced = 6; `gapTransitionInteriorCount=4`; gap-check (first point after gap: f0Cents=null/source none/vetoReason line-gap) = PASS; skippedVoicedIndicesSha = в golden. |

## Артефакты (`team-m/reports/phase3a-golden-2026-12-15/`)

| Файл | SHA-256 |
|---|---|
| `golden-04-offline-v2.json` | см. SHA256SUMS (меняется с createdAt; актуальный — в `SHA256SUMS.txt`) |
| `layer-R.ndjson` | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` |
| `layer-C.ndjson` | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` |
| `layer-L.ndjson` | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` |
| `layer-L-stats.det.json` | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| `golden-04-offline-pcm.f32` (excerpt PCM) | `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d` |

`SHA256SUMS.txt` — актуальные SHA (вкл. envelope). `raw/` — сырые JSON захвата (R/C/L/meta) для аудита.
`layer-R`/`C`/`L` — canonical NDJSON (UTF-8, LF, порядок ключей §1; отсутствующие optional → null). Envelope — canonical JSON,
`layersRef` only (inline arrays запрещены).

## Границы / OPEN

- CDP runtime preflight выполнен фактически (B0–B3); `callFrameId`/breakpointId в этом захвате не сохранялись в файле
  (сохранены hitId/line/functionName; `cdpLog.hitLog` в golden) — при необходимости 006 может запросить повторный лог.
- `reactCommit` / `displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved); не утверждаются.
- `matchesRecomputedL` = true по факту: `out` (B2) === `line.frames` (B3) и stats.det равны.
- P4 — OPEN/NOT-TESTED; Phase 3b — отдельно; ненулевой ε — не применялся; ε=0 default.
- Runner (006) получает golden и запускает parity P0–P3 + мутанты; golden не изменяется.

— 007 / Пич_о, 2026-12-15
