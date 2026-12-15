# PHASE 3a · PRODUCER CAPTURE #2 (§4 D) · 2026-12-15 · producer 007

**Цель:** §4 D contract rev 3.3 — ≥2 producer captures в одном коде/браузере/runtime → SHA слоёв identical
(repeatability; не независимость). Golden #1 не изменялся.
**Время:** 2026-12-15 ~10:47–10:48 MSK.
**Канон:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `e0476d6` · **DIRTY 455** ·
modules 11/11 = golden META; dev `http://localhost:3000/beLive/`; browser **HeadlessChrome/160.0.0.0** (Playwright MCP),
viewport 1280×720 DPR 1.
**Вход:** тот же стем `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b9275…` (zip-пакет
`.playwright-mcp/uploads/Metallica - The Unforgiven II.zip` → guest DEV IDB `TextAppDB_DEV.tracks`, track id `1797320042798`);
dev helper `?rehearseTrack=1797320042798`; Play нажат для запуска bridge (V3/audio ctx); mic permission выдано
(кадры микрофона в слои не входят).
**Golden #1:** не изменялся (`team-m/reports/phase3a-golden-2026-12-15/`).

## Метод (CDP breakpoints, фактический вызов, не literal-port)
Отдельная новая страница Playwright MCP (та же сборка Chrome 160), CDP Debugger; те же точки/условия, что в capture #1:
- **B0** `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; cond `opts.chunkSec===0.25`) → `opts`, `sampleRate`, `pcm.length`;
  caller `analyzeVocalsFrames` → `dec.pcm.length`, `dec.sampleRate`, byteOffset/byteLength.
- **B1** `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R actual).
- **B2** `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99; cond `sr===1000 && frames.length>10000`) → `out`, `stats`.
- **B3** `pull` → `setData` (`useLivePitchFeed.ts` served 369 / CDP 368; cond `baseSr===1000 && base.length>10000`) → `base` (C), `line.frames` (L), `line.stats`.

Артефакт захвата: `capture.js` (Playwright run-code; пишет raw-дампы через локальный приёмник), `canon.mjs`
(канонизация raw → layer NDJSON, правилась по формату golden #1 и сошлась с ним байт-в-байт).

## Факты захвата #2
| Пункт | Значение |
|---|---|
| B0 opts / sampleRate / pcmLen | `{chunkSec:0.25}` / `48000` / `19 030 150` |
| B0 caller dec | decSr `48000`, byteOffset `0`, byteLength `76 120 600` |
| B1 rows | `18 583`; first `0.021333333333333333`; last `396.43733333333336` |
| B2 out / stats | `18 583` frames; stats: framesIn 18583, voicedIn 11355, voicedOut 11315, gaps 40, jumpsBefore 1943, jumpsAfter 186, rejected 0, source med7nc |
| B3 baseLen / lineLen / baseSr / isOffline | `18583` / `18583` / `1000` / `true` |
| B2 out vs B3 line.frames | byte-identical (`lEq=true`) |
| stats B2 vs B3 | равны (без недетерминированных `elapsedMs`/`appliedAt`) |

## Сравнение capture #1 ↔ capture #2 (SHA-256)
| Артефакт | capture #1 (golden) | capture #2 | Вердикт |
|---|---|---|---|
| raw R (rows JSON) | `9fcb9f569bc845ce…` | `9fcb9f569bc845ce…` | **SAME** |
| raw C (base frames JSON) | `d76bc470337e9727…` | `d76bc470337e9727…` | **SAME** |
| raw L (line.frames JSON) | `b6a71ed02e64b333…` | `b6a71ed02e64b333…` | **SAME** |
| **layer-R.ndjson** | `74dbf93827502f8b…` | `74dbf93827502f8b…` | **SAME** |
| **layer-C.ndjson** | `7558eb6fe188f421…` | `7558eb6fe188f421…` | **SAME** |
| **layer-L.ndjson** | `dd5e37e933a38024…` | `dd5e37e933a38024…` | **SAME** |
| **layer-L-stats.det.json** | `9a5759654b916420…` | `9a5759654b916420…` | **SAME** |
| B2 out vs L (#2) | — | `b6a71ed02e64b333…` = L | SAME |

Полные SHA — в `SHA256SUMS.txt` и `capture2-result.json`.

## Вердикт (§4 D repeatability)
**PASS.** Два захвата producer в одном фиксированном runtime дали **байт-идентичные канонические слои R/C/L**
(SHA совпали), идентичные raw-массивы и идентичный `stats.det` (без недетерминированных полей). `golden #1`
не изменялся.

## Границы / честные оговорки
- `pcm.sha256` в capture #2 не пересчитывался (полный 76 MB PCM не дампился; B0 подтвердил `pcmLen`, `decSr`,
  `opts`, byte range; raw `rows` (R) и все слои совпали байт-в-байт → вход идентичен по выходам).
- Недетерминированные поля `stats.elapsedMs`/`appliedAt` различаются — по контракту исключены из `stats.det` и хешей.
- `offlineKey` содержит session-specific blob URL (`none|blob:…`) — не входит в слои/хеши.
- Mic permission выдавался; mic-кадры в слои не входят. `reactCommit`/`displayDelivery` — NOT-VERIFIED (без изменений).
- `src/`, конфиги, Git не менялись; DIRTY 455; отчёты — в `team-m/reports/phase3a-golden2-2026-12-15/` (gitignored).
- В браузерном контексте появилась guest-запись трека в `TextAppDB_DEV` (DEV IDB, не репо/golden #1) — на TREE-ID не влияет.

## Артефакты (`team-m/reports/phase3a-golden2-2026-12-15/`)
- `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson`, `layer-L-stats.det.json`
- `raw/R.json`, `raw/C.json`, `raw/L.json`, `raw/B2-out.json`, `raw/B2-stats.json`, `raw/B0-meta.json`,
  `raw/B0-caller.json`, `raw/B1-meta.json`, `raw/B3-meta.json`
- `capture.js`, `canon.mjs`, `capture2-result.json`, `SHA256SUMS.txt`, этот отчёт.

— 007 / Пич_о, 2026-12-15
