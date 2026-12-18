# EXP-01R · ADDENDUM (ответ на gate-review CEO: optionsKey, voiced parity, segments/notes, PCM manifest, G1 scope) · 2026-12-19

**JSON:** `exp01r/EXP01R-ADDENDUM-2026-12-19.json` SHA-256 `7c0d389082b30b7799ca29fe3f9647df7bdc54c5421c078144e794a2137beb06`

**Статус:** PRE-REGISTERED/NOT RUN; G1 HOLD; commit `0e2e651` не переписывается; addendum идёт отдельным follow-up commit.

## 1. optionsKey: 22 поля

| # | опция | значение | contour-sensitive | влияние |
|---|---|---|---|---|
| 1 | `sampleRate` | `48000` | ДА | частота анализа/сетки |
| 2 | `frameSize` | `2048` | ДА | окно кадра/FFT |
| 3 | `hopSize` | `1024` | ДА | шаг кадров |
| 4 | `octMode` | `off` | ДА | октавный классификатор off |
| 5 | `preferHarmonicOctave` | `harm1 (true)` | ДА | активен при octMode off; сдвиг вниз через fundamentalAbsent('both') |
| 6 | `residueMode` | `res0` | нет | влияет только на octMode-lengthen; harm1 хардкодит 'both' |
| 7 | `octProvenMode` | `off` | нет | provenance-метаданные octMode |
| 8 | `octDebug` | `dbg0 (false)` | нет | debug |
| 9 | `octMargin` | `0.15` | нет | octMode margin |
| 10 | `minRms` | `0.012` | ДА | порог RMS детектора |
| 11 | `maxDepth` | `0.8` | ДА | порог depth детектора |
| 12 | `tolerance` | `0.10` | ДА | допуск CMND |
| 13 | `minLenSec` | `0.10` | нет | нотный путь/сегментация |
| 14 | `hystCents` | `70` | нет | гистерезис сегментации (НЕ minF0) |
| 15 | `confirmFrames` | `2` | нет | сегментация/нотный путь |
| 16 | `bridgeFrames` | `4` | нет | мост дыр сегментации |
| 17 | `displayMinLenSec` | `0.07` | нет | отображение нот |
| 18 | `octaveEvidence` | `oct0 (false)` | ДА | octave evidence off |
| 19 | `subharmonicLift` | `sub0 (false)` | ДА | subharmonic lift off |
| 20 | `legacySegmentation` | `leg0 (false)` | нет | legacy сегментация off |
| 21 | `octaveDipLift` | `dip0 (false)` | ДА | dip lift off |
| 22 | `keepSpikes` | `spk0 (false)` | нет | keep spikes off |

Contour-sensitive (11): 1,2,3,4,5,10,11,12,18,19,21. Остальные при octMode=off — нотный путь/сегментация/метаданные.

## 2. Voiced parity (однозначно)

- `dump.voiced` — это **ContourPoint.voiced** = `cents != null && conf >= 0.5`; для Hurt = **4415**.
- `Frame.voiced` = `midi != null` (эквивалентно `cents != null` в f1RowsToFrames); для Hurt = **4986**; выводится отдельно, **не** сравнивается с dump.voiced.
- `conf = frame.voiced ? clamp(1-depth, 0.05, 1) : 0`; `depth` обязан быть finite number. Если `depth` null/undefined/NaN/non-finite → STOP/frame error, не молча voiced; счётчик invalid frames в отчёт.
- Parity: computed `point.voiced` count == dump 4415 (exact); `frame.voiced` 4986 (exact) — отдельная строка отчёта.

## 3. Segments / notes

- G1: **count parity only**: Hurt segments **218**, notes **151**. Границы/времена/pitch identity НЕ проверяются; в отчёте писать `segments/notes count parity only`.
- Полная объектная сверка — отдельная задача (не G1).

## 4. Tier A PCM Hurt — manifest (обязательные поля)

| поле | значение |
|---|---|
| decoder | Chrome 160.0.8195.19 |
| source stem SHA | `32d5be30c44a6b39d58baebf9671d6a48b88e1ae2841dbc6edddba0fe0a9ebef` |
| channel | LEFT (Branch A) |
| sample rate | 48000 Hz |
| channels в PCM | 1 |
| samples | 10 394 696 |
| format | float32 little-endian raw (f32le, no header) |
| binary size | 41 578 784 bytes |
| PCM SHA-256 | заполняется 006 из фактического файла; 702_1/007 сверяют |
| RMS | профиль по 1 с |
| manifest SHA-256 | пиннится после заполнения |
| path | `team-m/reports/observations/newtracks-2026-12-18/pcm-tier-a/hurt_left48.f32` |

## 5. G1 scope

- G1 = **только Hurt**; после PASS Hurt **пять остальных треков — отдельный scope, отдельное подтверждение CEO/OWNER**; никакого авто-продолжения.
- EXP-01b/01c/02R/03R в G1 не входят; код/F1/R2/params/defaults не меняются; D0/C1 без изменений.
