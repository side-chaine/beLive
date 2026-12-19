# README · G1-RUNNER-HURT · Johnny Cash — Hurt · Tier A parity smoke (G1) · 006 · 2026-12-19

**Статус:** PREP (исполняемый runner готов, **НЕ запускался** — запуск только после отдельного **OWNER GO**).
**Scope (CEO пакет 19, CONDITIONAL GO; OWNER GO REQUIRED):** **Hurt · Tier A · G1 parity smoke ONLY**.
**Вне scope:** Levitating, Back To Black, Creep, ISKALA, Hallelujah; EXP-01R/01b/01c/02R/03R; любые изменения кода/F1/R2/параметров/defaults; D0/C1; A corpus и held-out.

## Файлы

| файл | роль |
|---|---|
| `g1prep/g1-runner-hurt.mjs` | исполняемый runner (Node ESM); **не импортирует product-код**; читает только закреплённые пути; не меняет `src/`; пишет G1 RESULT |
| `g1prep/README-G1-RUNNER-HURT.md` | этот README (команда запуска, входы, выходы, поля отчёта) |

Проверка синтаксиса (без запуска): `node --check team-m/reports/observations/newtracks-2026-12-18/g1prep/g1-runner-hurt.mjs`.

## Команда запуска (ТОЛЬКО после OWNER GO)

```
node team-m/reports/observations/newtracks-2026-12-18/g1prep/g1-runner-hurt.mjs --go
```

- Без флага `--go` runner печатает `STOP: ... OWNER GO ...` и завершается с кодом 2, **ничего не читает и не считает**.
- Флаг `--go` — это подтверждение, что OWNER GO получен; сам runner никаких GO не выдаёт.
- Код возврата: `0` — PASS; `1` — FAIL / NOT_VERIFIABLE (STOP).

## Входы (закреплены; любое расхождение = STOP)

| вход | путь | pinned |
|---|---|---|
| Tier A PCM Hurt | `team-m/reports/observations/newtracks-2026-12-18/pcm-tier-a/hurt_left48.f32` | 41 578 784 Б · 10 394 696 samples · f32le raw · 48 000 Гц · 1 канал LEFT · SHA-256 `5ae0aced48b8f006edc2b80c30cd107f1f626d2f4b957c81f51eeefaaaebcf26` |
| F1 dump Hurt | `team-m/reports/observations/newtracks-2026-12-18/raw/f1-contour-JohnnyCash-Hurt.json` | SHA-256 `849644abbdd07cc714a78ad63e686afa758acb92174d50e08f28b6a4c40522fc` |
| base.mjs | `team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs` | SHA-256 `5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b` |
| snapshot MANIFEST | `team-m/reports/quality-gate/octave-jumps-2026-12-18/CEO-F1-SNAPSHOT-2026-12-18-R2/MANIFEST.json` | SHA-256 `d5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066` |
| git | repo root | HEAD `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7` · branch `pitch-solutions-2026-12-10` |
| algorithmVersion | dump | `f1-v2-2026-12-11-ab` |
| optionsKey | dump | `48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0` (22 поля) |
| params | `f1Params(48000,1024)` | `sampleRateHz 48000, hopSamples 1024, confFloor 0.12, lineConfFloor 0.5, jumpCents 300, confirmFrames 2, gapBreakMs 32, minNoteMs 128, windowMs 149.33333333333331, depthScale 1, transitionMs 0` |

**22 фактических значения опций** (порядок = поля optionsKey): `sampleRate 48000`, `frameSize 2048`, `hopSize 1024`, `octMode 'off'`, `preferHarmonicOctave true`, `residueMode 'legacy'`, `octProvenMode 'off'`, `octDebug false`, `octMargin 0.15`, `minRms 0.012`, `maxDepth 0.8`, `tolerance 0.1`, `minLenSec 0.1`, `hystCents 70`, `confirmFrames 2`, `bridgeFrames 4`, `displayMinLenSec 0.07`, `octaveEvidence false`, `subharmonicLift false`, `legacySegmentation false`, `octaveDipLift false`, `keepSpikes false`.

PCM **не передекодируется** (никакого повторного MP3-декода); Tier B (CROSS_DECODER) в этот прогон не входит и в вердикт Tier A не входит.

## Что делает runner (A–E)

**A. Freeze-check до всего:** SHA PCM + размер; SHA F1 dump; SHA `base.mjs`; SHA snapshot MANIFEST; `algorithmVersion`; полный `optionsKey` + все 22 значения; `f1Params(48000,1024)` (полный объект, сверка с dump params); identity (`sampleRateHz 48000 / hopSamples 1024 / frameSize 2048`); HEAD/branch; `analyzeOptionsKey(OPTIONS)` из `base.mjs` == `optionsKey`. Любое расхождение → STOP.

**B. PCM до детектирования:** ровно 41 578 784 байта; 10 394 696 float32 samples; little-endian (endianness хоста `LE`); 1 канал; SHA-256 = pinned; 48 000 Гц (`identity`/`params`).

**C. Кадры и voiced:** `detectFrameMidi` по кадрам 2048/hop 1024 (opts 22 поля) → rows; frames 10 150; `point.voiced` 4 415; `frame.voiced` 4 986 (по `midi != null` после `stabilizeFrames(rows, {octaveDipLift:false})`); segments 218; notes 151.
Раздельно: `midi == null && midiF != null` = 0 (raw и stabilized); `midi != null && midiF == null` — raw и stabilized раздельными счётчиками (ожидается stabilized **70 = 69 unvoiced + 1 voiced**).
`depth` — finite number; `null/undefined/NaN/Infinity` → STOP, без авто-подстановки.

**D. Время и pitch:** `tSec = (off + 1024) / 48000`; сравнение точек **по индексу** (не nearest); `cents = (midiF ?? midi) * 100`; допуск `1e-3`; публикуются `max|Δcents|`, mean/p95, mismatch count, индексы несовпадений; count несовпадений `tSec`.

**E. Segments / notes (Addendum 18):** **только counts** (218 segments, 151 notes). Границы, времена, pitch identity и полная объектная идентичность **не проверяются и не заявляются**.

## STOP-условия (немедленный STOP, любое из 11)

1. PCM SHA / размер / формат не совпадают.
2. Изменился optionsKey, algorithmVersion, params или SHA базового snapshot.
3. Кадров не 10 150.
4. point.voiced не 4 415.
5. frame.voiced не 4 986.
6. Недопустимые depth.
7. `midi == null && midiF != null` не равно 0.
8. tSec не совпадает с ожидаемой сеткой.
9. `max|Δcents|` > 1e-3.
10. Counts segments/notes не 218/151.
11. Tier A недоступен (verdict `NOT_VERIFIABLE`).

Никаких исправлений harness/алгоритма на ходу; несовпадение = **FINDING**; параметры не подбирать; альтернативные варианты не запускать; Tier B вместо Tier A не использовать.

## Выходы

`g1prep/G1-RESULT-Hurt-<YYYY-MM-DD>.json` и `g1prep/G1-RESULT-Hurt-<YYYY-MM-DD>.md`.

Поля RESULT (обязательные): `identity` (commit, branch, HEAD, snapshot) · `pcm` (SHA, bytes, samples, format, channel, sample rate) · `decoder` (Chrome version, provenance) · `algorithm` (base SHA, algorithmVersion) · `options` (полный optionsKey + 22 поля) · `params` (полный объект) · `counts` (frames, point.voiced, frame.voiced, segments, notes) · `midi` (оба mismatch-счётчика, raw/stabilized раздельно) · `timing` (tSec mismatches) · `pitch` (max/mean/p95 |Δcents|, mismatch count, индексы) · `invalid_data` (invalid depth count) · `tier_b` (`NOT_RUN`; в вердикт Tier A не входит) · `runtime` (Node version, platform, timestamp) · `verdict` (`PASS` / `FAIL` / `NOT_VERIFIABLE`) · `provenance` (SHA входов; SHA самих отчётов фиксируются в 006-отчёте/outbox) · `findings`, `stop_condition`, `stop_reason`.

## Границы

- Runner не меняет `src/` (porcelain 88), не делает commit/push, не читает ничего кроме закреплённых путей, не импортирует product-код.
- Никаких прогонов G1/EXP до OWNER GO; в подготовке допускался только `node --check`.
- Код/параметры/F1/R2/defaults не менялись; held-out и A corpus не трогались.

— 006 · 2026-12-19 · G1-RUNNER-HURT · prep only
