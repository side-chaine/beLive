# 006 · BTH-FULL LEVERS SWEEP (9 BTH-срезов) · exploratory · 2026-12-17

**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 / OWNER · **Статус:** exploratory-свип существующих леверов; **без новых констант/порогов/плеч post-hoc, без правок продукта**; **не gate и не «winner»-утверждение.**
**Основание:** OWNER GO 17.12 ~21:20 («работаем по конкретике / опытным путём») через 007; 9 BTH-full срезов (manifest SHA `932c9acc…`), baseline `harm1` default.
**Режим:** READ-ONLY; `src/` не тронут (porcelain 82; tree before==after); дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не менялись; все выходы — `team-m/reports/bug-profiles/bth-full-2026-12-17/levers/` + этот отчёт; в буфер/Downloads/CEO-пакет не клалось.
**JSON результатов:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.json` SHA `d9f3635ae1d5330ae5c2f203ee2a8867f75771ab42fa9cb3c368387244e1e3b9` (per-arm/per-window counts, compare, extended (reachability, changedFramesVsBaseline, candidateEvaluation, regressionA)).

## 0. Достижимость леверов (по коду; без правок продукта)

| левер | код (file:line) | default | достижимость без правок / что нужно | свипано |
|---|---|---|---|---|
| `octaveEvidence:true` | upcoming-notes.ts:110, evidencePass:684-688; pitch/octave-evidence.ts (PI_DEFAULT=6.6 :60, WINDOW_DEFAULT=8 :61) | false (opt-in) | API analyzeVocalsFrames(opts) — доступен без правок (свипано). DEV flags A8/useUpcomingNotes: ?oct=1/?a8octev=1 (a8-raw-source.ts:140,181; useUpcomingNotes.ts:103). F1: ensureF1Source понимает args.opts, но f1-precompute.service.ts:50 не передаёт → в F1 продукт нужен микропатч (GO). | да |
| `subharmonicLift:true` | upcoming-notes.ts:120, evidencePass:690-694; pitch/subharmonic-lift.ts (THETA_DEFAULT=0.02 :85, окно 2/деспайк 5 — структурные константы) | false (opt-in) | API analyzeVocalsFrames(opts) — доступен без правок (свипано). DEV: ?sublift=1/?octroot=1 (a8-raw-source.ts:147-148,181). F1: args.opts понимает, но f1-precompute.service.ts:50 не передаёт → F1 продукт нужен микропатч (GO). | да |
| `octaveDipLift:true` | upcoming-notes.ts:60, stabilizeFrames:450; f1-source.ts:145,169 hard-off; f1-precompute.service.ts:50 BASE_PRECOMPUTE_OPTIONS {octaveDipLift:false} | false (F1 hard-off) | raw/stabilize API: stabilizeFrames(raw,{octaveDipLift:true}) (свипано как post-stabilize; analyzeVocalsFrames dip не применяет) + DEV A8 ?octlift=1 (a8-raw-source.ts:136,186). В F1 — НЕДОСТИЖИМ без правки кода (hard-off :145/:169) → GO. | да |
| `octMode:'fundamental'` | upcoming-notes.ts:68, detectFrameMidi:307 (descentByPeriodGain); f1-source.ts:149-152 (DEV ?octmode= or args.opts); f1-precompute.service.ts:57-62 devOctMode | 'off' | API opts — доступен (свипано). F1: DEV URL ?octmode=fundamental + args.opts; продукт default off → код/GO для включения. octMode shorten/lengthen/both не свипались (вне списка, в коде отмечены убыточными). | да |
| `preferHarmonicOctave:false` | upcoming-notes.ts:70, detectFrameMidi:244 | true | API opts и F1 args.opts (spread) — доступен; сравнение (свипано как harm0). | да |
| `residueMode` | upcoming-notes.ts:76, :351 (только ветка lengthen|both); pitch/odd-comb.ts:15 | 'legacy' | опция достижима (A8 DEV ?residue=both/?octroot=1), но при octMode off/fundamental ветка :351 не выполняется → эффекта нет; отдельно не свипано; значения не менялись. | — |
| `subLiftTheta / octEvidencePi / octEvidenceWindow` | subharmonic-lift.ts:85 THETA_DEFAULT=0.02; octave-evidence.ts:60-61 PI_DEFAULT=6.6, WINDOW_DEFAULT=8 | module defaults | не подбирались (по заданию): arms subharmonicLift/octaveEvidence вызваны с дефолтами модулей (theta/pi/window не передавались). | — |
| `octMargin / tolerance / maxDepth / minRms` | upcoming-notes.ts AnalyzeOptions:79-90 | 0.15 / 0.10 / 0.8 / 0.012 | не подбирались; дефолты продукта. | — |

**Итог достижимости:** `octaveEvidence`, `subharmonicLift`, `octMode:"fundamental"`, `preferHarmonicOctave:false` — достижимы через `analyzeVocalsFrames(opts)` (так и свипано; URL пуст). `octaveDipLift` — только post-stabilize (`stabilizeFrames(raw,{octaveDipLift:true})`); в F1 `ensureF1Source` жёстко hard-off (`f1-source.ts:145,169`) и `BASE_PRECOMPUTE_OPTIONS` (`f1-precompute.service.ts:50`) → **в F1 продукт недостижим без GO на микропатч**. В F1 продуктовом пути сейчас не включён ни один из этих леверов (`f1-precompute.service.ts:125` opts только `{octaveDipLift:false, octMode: off|dev fundamental}`; `?octmode` — DEV URL) → любой пилот = микропатч в F1 по GO. `residueMode` достижим, но при `octMode off/fundamental` не выполняется (`upcoming-notes.ts:351`); `subLiftTheta`/`octEvidencePi`/`octEvidenceWindow` — дефолты модулей (`THETA_DEFAULT=0.02`, `PI_DEFAULT=6.6`, window=8), **не подбирались**.

## 1. RUN / TECH / TREE

- **TREE:** `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (c83c4eebbb95af31ad7d1206c4ada35c02be5ce9) · dirty 465 · src porcelain 82 · before==after: **True**.
- **Срезы/окружение:** 9 BTH-full срезов (manifest `932c9acc431d6c443aee59c24292a93b705f66f95fb909f40a6f40d158f42e42`, 18 файлов wav+f32 SHA 18/18 ok); fresh browser + fresh context per (arm,window); clears f1Source/vocalsFramesCache/decodedCache = true во всех случаях; **URL search = "" во всех 63 случаях**; `ALGORITHM_VERSION f1-v2-2026-12-11-ab`; variant `Y`; rowsLen==frames_expected (467/1222); pageErrors 0; assertFailures 0.
- **Прогон:** 7 arms × 9 окон = 63 случая; 61 в первом проходе + 2 транзиентных Vite `Failed to fetch dynamically imported module` перезапущены в свежем браузере (`levers_retry.mjs`: baseline/BTH-FULL-05, preferHarmonicOctave_false/BTH-FULL-08); итог 63/63, errors 0. Скрипты: `levers/sweep_runner.mjs` `daf83f0b8f9f8565c7825f63f8b372f3a1e646458d8dfcdf04b169d11851a545`; `levers/levers_retry.mjs` `36f213daadbb5419804a626345d8f82eff510c0503d97da7a7c9e87c23753181`; `levers/levers_analyze.py` `9169d791bd7592f664ee748c6f51ddd15b8fcc8dfe57d53e33b85afca023a2cc`; `levers/make_levers_report.py` `58b6c7f9279cf8a46820050463e7f7197ac56e233387208a2f7a31549019889d`; helper `e3e5_analyze.py` `2acf539aa3233d194fa2e59579a270481b872fd943d5f7f18929e69f9cba08d9`. Run-meta `levers/out/run-sweep-20261217a.json` `2b7313159e3fb4c46541bd25a0dbf5e196c0e1106e453c9f0073182cc7ed8497` (merged 63 cases); retry-meta `a1384b0d27575a17a4c5858440bf73e8b4aed69dd38e88b57d767a33d43f21e0`.
- **Override применён (optionsKeyRaw по армам, одинаков на 9 окнах):** baseline `48000|2048|1024|off|harm1|res0|off|dbg0|…|oct0|sub0|leg0|dip0|spk0`; octaveEvidence → `…|oct1::|…`; subharmonicLift → `…|sub1:|…`; octaveDipLift → opts baseline + `stabilizeFrames(raw,{octaveDipLift:true})` (post-stage); octMode_fundamental → `|fundamental|`; preferHarmonicOctave_false → `|harm0|`; evidence_plus_sublift → `|oct1::|sub1:|`. Фактические изменения кадров vs baseline (midi/midiF): `octaveEvidence` raw 213/4958 (stab 306); `subharmonicLift` raw 620/4958 (stab 796); **`octaveDipLift` raw 0 / stab 0 (no-op на этих 9 срезах: паттерн 2-октавного дипа не сработал)**; `octMode_fundamental` raw 526; `preferHarmonicOctave_false` raw 199; `evidence_plus_sublift` raw 794. (Поле `rawOctLifted` — счётчик меток слоя, не число сдвигов.)
- **Тех-примечания:** `servedEqualsDisk=false` для TS — Vite dev отдаёт трансформированный модуль (исходники не менялись; `sourceShas` в JSON). В первом прогоне `expectKeyOk=false` для `oct1::` был из-за шаблона `|oct1:|` (косметический substring-баг раннера) — перепроверено по `optionsKeyRaw` (все override применены); parity raw↔direct для arm-свипа не требуется и не выполнялся.

## 2. Метрики exploratory (без порогов/gate; только факты)

- **Классы** — как E3/E5/triage: `MIN_RMS=0.012`; paired = refActive && out_voiced; |e|=|midiF−refMidi|·100: ok ≤50¢, small ≤200¢, octave_down/up 950–1450¢ (знак), gross 200–950¢, far ≥950¢ (вне окна), missed (refActive & rms≥0.012 & не voiced), out_while_ref_gap (voiced при неактивной MIDI-ноте). Primary ±0.5 c вокруг `time_s` (47 кадров); inner slice — срез без 0.5 c по краям (422 кадра; 3:00 — 1177).
- **V3 runs:** строгие серии по последовательным кадрам (paired, octave-like |e| 950–1450, один знак) на inner slice: n≥2 событие, **n≥3 sustained**, n≥8 long; `D_cov=((n−1)*1024+2048)/48000*1000` мс.
- **Сравнение с baseline (harm1):** по окну `base_oct = down+up → arm_oct`; verdict fixed/worsened/unchanged (по нетто), отдельно: `new_down/new_up` (кадры, ставшие octave_down/up из другого класса), `lost_down/up`, `down↔up`, **`clean→oct`** (baseline ok/small → arm octave_down/up = новые ошибки из чистых кадров), дельты gross/far/missed. **Stabilized** (`stabilizeFrames(octaveDipLift:false)`) и **contour Y** (buildContour по raw rows — конвенция E3/triage; плюс `contourStab` по stab-rows в JSON) считаются теми же метриками.
- **3:00 (BTH-FULL-09):** не octave-кандидат, исключён из scoring (primary ±0.5 c: 47/47 out_while_ref_gap, refAct 0/47, anomaly 0 у всех arm; octave 0→0); факт по slice — см. §5.

## 3. Сводка по армам (8 octave-окон scoring: BTH-FULL-01..08; 03:00 — факт)

| arm | raw ±0.5 fixed/wors/unch | oct P base→arm (Δ%) | newD/newU P; clean→oct P | raw slice fixed/wors/unch | oct S base→arm (Δ%) | clean→oct S | stab P fix/wors; slice fix/wors | contour P fix/wors; slice fix/wors | V3 n≥3 P/S base→arm | 3:00 primary / slice oct |
|---|---|---|---|---|---|---|---|---|---|---|
| `octaveEvidence` | 2/2/4 | 40→43 (7.5%) | 0/6; 6 | 1/6/1 | 389→430 (10.5%) | 76 | 0/2; 1/5 | 2/2; 1/6 | 2→2 / 46→47 | 0→0 / 17→20 |
| `subharmonicLift` | 6/0/2 | 40→11 (-72.5%) | 4/0; 4 | 7/0/1 | 389→291 (-25.2%) | 86 | 3/0; 6/2 | 6/0; 7/0 | 2→1 / 46→31 | 0→0 / 17→11 |
| `octaveDipLift` | 0/0/8 | 40→40 (0.0%) | 0/0; 0 | 0/0/8 | 389→389 (0.0%) | 0 | 0/0; 0/0 | 0/0; 0/0 | 2→2 / 46→46 | 0→0 / 17→17 |
| `octMode_fundamental` | 4/1/3 | 40→35 (-12.5%) | 14/0; 14 | 6/2/0 | 389→382 (-1.8%) | 137 | 1/2; 5/3 | 4/1; 6/2 | 2→5 / 46→37 | 0→0 / 17→26 |
| `preferHarmonicOctave_false` | 2/2/4 | 40→49 (22.5%) | 0/12; 12 | 3/5/0 | 389→396 (1.8%) | 77 | 0/2; 3/4 | 2/2; 3/5 | 2→4 / 46→53 | 0→0 / 17→10 |
| `evidence_plus_sublift` | 6/0/2 | 40→11 (-72.5%) | 3/1; 4 | 6/2/0 | 389→335 (-13.9%) | 131 | 2/0; 4/4 | 6/0; 6/2 | 2→1 / 46→41 | 0→0 / 17→14 |

**newD/newU** — кадры, ставшие octave_down/up из любого другого класса; **clean→oct** — из ok/small (новые ошибки из чистых кадров); verdict — по нетто `down+up` в окне. Stabilized/contour — fixed/worsened по нетто; 3:00 — сумма down+up в inner slice (факт, не scoring).

### Per-window (raw ±0.5 c и slice; все arm × 9 окон)

| arm | окно | raw ±0.5 base→arm (↓/↑→↓/↑) | verdict P | newD/U P; clean→oct | raw slice base→arm | verdict S | V3 n≥3 P/S base→arm | stab P / stab S | contour P / contour S |
|---|---|---|---|---|---|---|---|---|---|
| `octaveEvidence` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→65 | worsened | 1→1 / 7→5 | unchanged / worsened | unchanged / worsened |
| `octaveEvidence` | BTH-FULL-02 | 1→1 (0/1→0/1) | unchanged | 0/0; 0 | 16→16 | unchanged | 0→0 / 1→1 | unchanged / unchanged | unchanged / unchanged |
| `octaveEvidence` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→37 | worsened | 0→0 / 6→6 | unchanged / worsened | unchanged / worsened |
| `octaveEvidence` | BTH-FULL-04 | 7→6 (2/5→0/6) | fixed | 0/1; 1 | 24→31 | worsened | 0→0 / 2→4 | worsened / worsened | fixed / worsened |
| `octaveEvidence` | BTH-FULL-05 | 12→12 (6/6→6/6) | unchanged | 0/0; 0 | 31→35 | worsened | 1→1 / 3→2 | unchanged / worsened | unchanged / worsened |
| `octaveEvidence` | BTH-FULL-06 | 10→13 (1/9→1/12) | worsened | 0/3; 3 | 82→92 | worsened | 0→0 / 9→12 | unchanged / worsened | worsened / worsened |
| `octaveEvidence` | BTH-FULL-07 | 3→5 (0/3→0/5) | worsened | 0/2; 2 | 124→125 | worsened | 0→0 / 16→15 | worsened / fixed | worsened / worsened |
| `octaveEvidence` | BTH-FULL-08 | 1→0 (1/0→0/0) | fixed | 0/0; 0 | 33→29 | fixed | 0→0 / 2→2 | unchanged / unchanged | fixed / fixed |
| `octaveEvidence` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→20 | worsened | 0→0 / 2→2 | unchanged / unchanged | unchanged / worsened |
| `subharmonicLift` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→33 | fixed | 1→1 / 7→5 | unchanged / fixed | unchanged / fixed |
| `subharmonicLift` | BTH-FULL-02 | 1→0 (0/1→0/0) | fixed | 0/0; 0 | 16→4 | fixed | 0→0 / 1→0 | unchanged / fixed | fixed / fixed |
| `subharmonicLift` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→20 | fixed | 0→0 / 6→3 | unchanged / fixed | unchanged / fixed |
| `subharmonicLift` | BTH-FULL-04 | 7→0 (2/5→0/0) | fixed | 0/0; 0 | 24→24 | unchanged | 0→0 / 2→3 | fixed / worsened | fixed / unchanged |
| `subharmonicLift` | BTH-FULL-05 | 12→5 (6/6→5/0) | fixed | 4/0; 4 | 31→17 | fixed | 1→0 / 3→1 | fixed / fixed | fixed / fixed |
| `subharmonicLift` | BTH-FULL-06 | 10→0 (1/9→0/0) | fixed | 0/0; 0 | 82→69 | fixed | 0→0 / 9→7 | unchanged / worsened | fixed / fixed |
| `subharmonicLift` | BTH-FULL-07 | 3→0 (0/3→0/0) | fixed | 0/0; 0 | 124→110 | fixed | 0→0 / 16→10 | fixed / fixed | fixed / fixed |
| `subharmonicLift` | BTH-FULL-08 | 1→0 (1/0→0/0) | fixed | 0/0; 0 | 33→14 | fixed | 0→0 / 2→2 | unchanged / fixed | fixed / fixed |
| `subharmonicLift` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→11 | fixed | 0→0 / 2→2 | unchanged / fixed | unchanged / fixed |
| `octaveDipLift` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→46 | unchanged | 1→1 / 7→7 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-02 | 1→1 (0/1→0/1) | unchanged | 0/0; 0 | 16→16 | unchanged | 0→0 / 1→1 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→33 | unchanged | 0→0 / 6→6 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-04 | 7→7 (2/5→2/5) | unchanged | 0/0; 0 | 24→24 | unchanged | 0→0 / 2→2 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-05 | 12→12 (6/6→6/6) | unchanged | 0/0; 0 | 31→31 | unchanged | 1→1 / 3→3 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-06 | 10→10 (1/9→1/9) | unchanged | 0/0; 0 | 82→82 | unchanged | 0→0 / 9→9 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-07 | 3→3 (0/3→0/3) | unchanged | 0/0; 0 | 124→124 | unchanged | 0→0 / 16→16 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-08 | 1→1 (1/0→1/0) | unchanged | 0/0; 0 | 33→33 | unchanged | 0→0 / 2→2 | unchanged / unchanged | unchanged / unchanged |
| `octaveDipLift` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→17 | unchanged | 0→0 / 2→2 | unchanged / unchanged | unchanged / unchanged |
| `octMode_fundamental` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→78 | worsened | 1→1 / 7→8 | unchanged / worsened | unchanged / worsened |
| `octMode_fundamental` | BTH-FULL-02 | 1→0 (0/1→0/0) | fixed | 0/0; 0 | 16→12 | fixed | 0→0 / 1→0 | unchanged / fixed | fixed / fixed |
| `octMode_fundamental` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→22 | fixed | 0→0 / 6→2 | unchanged / fixed | unchanged / fixed |
| `octMode_fundamental` | BTH-FULL-04 | 7→4 (2/5→2/2) | fixed | 0/0; 0 | 24→18 | fixed | 0→0 / 2→2 | unchanged / fixed | fixed / fixed |
| `octMode_fundamental` | BTH-FULL-05 | 12→22 (6/6→19/3) | worsened | 13/0; 13 | 31→50 | worsened | 1→4 / 3→7 | worsened / worsened | worsened / worsened |
| `octMode_fundamental` | BTH-FULL-06 | 10→1 (1/9→1/0) | fixed | 0/0; 0 | 82→69 | fixed | 0→0 / 9→6 | worsened / fixed | fixed / fixed |
| `octMode_fundamental` | BTH-FULL-07 | 3→1 (0/3→1/0) | fixed | 1/0; 1 | 124→107 | fixed | 0→0 / 16→10 | fixed / fixed | fixed / fixed |
| `octMode_fundamental` | BTH-FULL-08 | 1→1 (1/0→1/0) | unchanged | 0/0; 0 | 33→26 | fixed | 0→0 / 2→2 | unchanged / worsened | unchanged / fixed |
| `octMode_fundamental` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→26 | worsened | 0→0 / 2→2 | unchanged / worsened | unchanged / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→47 | worsened | 1→1 / 7→7 | unchanged / unchanged | unchanged / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-02 | 1→2 (0/1→0/2) | worsened | 0/1; 1 | 16→19 | worsened | 0→0 / 1→2 | worsened / worsened | worsened / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→40 | worsened | 0→0 / 6→7 | unchanged / worsened | unchanged / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-04 | 7→6 (2/5→1/5) | fixed | 0/0; 0 | 24→32 | worsened | 0→0 / 2→2 | unchanged / worsened | fixed / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-05 | 12→12 (6/6→6/6) | unchanged | 0/0; 0 | 31→28 | fixed | 1→1 / 3→2 | unchanged / fixed | unchanged / fixed |
| `preferHarmonicOctave_false` | BTH-FULL-06 | 10→20 (1/9→0/20) | worsened | 0/11; 11 | 82→93 | worsened | 0→2 / 9→14 | worsened / worsened | worsened / worsened |
| `preferHarmonicOctave_false` | BTH-FULL-07 | 3→3 (0/3→0/3) | unchanged | 0/0; 0 | 124→114 | fixed | 0→0 / 16→15 | unchanged / fixed | unchanged / fixed |
| `preferHarmonicOctave_false` | BTH-FULL-08 | 1→0 (1/0→0/0) | fixed | 0/0; 0 | 33→23 | fixed | 0→0 / 2→4 | unchanged / fixed | fixed / fixed |
| `preferHarmonicOctave_false` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→10 | fixed | 0→0 / 2→1 | unchanged / fixed | unchanged / fixed |
| `evidence_plus_sublift` | BTH-FULL-01 | 6→6 (0/6→0/6) | unchanged | 0/0; 0 | 46→52 | worsened | 1→1 / 7→5 | unchanged / worsened | unchanged / worsened |
| `evidence_plus_sublift` | BTH-FULL-02 | 1→0 (0/1→0/0) | fixed | 0/0; 0 | 16→4 | fixed | 0→0 / 1→0 | unchanged / fixed | fixed / fixed |
| `evidence_plus_sublift` | BTH-FULL-03 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 33→22 | fixed | 0→0 / 6→3 | unchanged / fixed | unchanged / fixed |
| `evidence_plus_sublift` | BTH-FULL-04 | 7→0 (2/5→0/0) | fixed | 0/0; 0 | 24→30 | worsened | 0→0 / 2→4 | fixed / worsened | fixed / worsened |
| `evidence_plus_sublift` | BTH-FULL-05 | 12→4 (6/6→4/0) | fixed | 3/0; 3 | 31→15 | fixed | 1→0 / 3→1 | fixed / fixed | fixed / fixed |
| `evidence_plus_sublift` | BTH-FULL-06 | 10→0 (1/9→0/0) | fixed | 0/0; 0 | 82→81 | fixed | 0→0 / 9→9 | unchanged / worsened | fixed / fixed |
| `evidence_plus_sublift` | BTH-FULL-07 | 3→1 (0/3→0/1) | fixed | 0/1; 1 | 124→117 | fixed | 0→0 / 16→17 | unchanged / worsened | fixed / fixed |
| `evidence_plus_sublift` | BTH-FULL-08 | 1→0 (1/0→0/0) | fixed | 0/0; 0 | 33→14 | fixed | 0→0 / 2→2 | unchanged / fixed | fixed / fixed |
| `evidence_plus_sublift` | BTH-FULL-09 | 0→0 (0/0→0/0) | unchanged | 0/0; 0 | 17→14 | fixed | 0→0 / 2→2 | unchanged / unchanged | unchanged / fixed |

## 4. Кандидат / FINDING (строго по критерию; exploratory)

**СТРОГИЙ РЕЗУЛЬТАТ: FINDING — ни один arm не удовлетворяет критерию «уменьшает octave-события в ≥2 окнах И не даёт новых/worsened на 9 окнах».**

- **Лучший по нетто — `subharmonicLift:true`** (не формальный candidate из-за новых кадров): raw ±0.5 **fixed 6/8** (02,04,05,06,07,08), worsened 0, unchanged 2 (01,03); octave **40→11 (−29; −72.5%)**; raw slice **fixed 7/8** (01,02,03,05,06,07,08), worsened 0, unchanged 1 (04); octave **389→291 (−98; −25.2%)**; stabilized primary fixed 3 / worsened 0; stab slice fixed 6 / worsened 2 (04 15→20, 06 67→68); contour Y primary fixed 6 / worsened 0; V3 n≥3 primary 2→1, slice 46→31; 3:00 slice 17→11, primary 0→0.
  - **Почему НЕ «без новых/worsened»:** primary **BTH-FULL-05 — 4 новых octave_down из ok** (t≈120.523, 120.672, 120.693, 120.907 c; e +7.1…+14.7¢ → −1195.9…−1197.4¢; нетто окна 12→5 fixed); primary **BTH-FULL-01 far +2** (ok→far; oct не менялся); slice — новые up/down кадры в fixed-окнах: clean→oct 86 (01 newD7/newU2; 04 newU17 при нетто 24→24; 05 newD4/newU5; 06 newD11/newU11; 07 newD24/newU9; 08 newU5; 03 newU1); новые V3 sustained n≥3 up-раны в slice 04 (95.42 n=3, 95.51 n=7), в 09 base down-раны → arm up-раны.
- **Другие arm:** `octaveEvidence` — primary worsened 2 (06,07), slice worsened 6; clean→oct 6/76 — не подходит. `octaveDipLift` — **no-op (0 изменённых кадров raw/stab)** + в F1 hard-off — не подходит. `octMode:"fundamental"` — worsened primary 1 (05: 12→22; 13 new down), slice 2 (01,05); clean→oct 14/137 — не подходит. `preferHarmonicOctave:false` — worsened primary 2 (02,06), slice 5; clean→oct 12/77 — не подходит. `evidence_plus_sublift` — fixed 6 primary, но slice worsened 2 (01,04), new up primary 07; clean→oct 4/131 — хуже одного `subharmonicLift`.
- **Если OWNER/007 разрешит exploratory-пилот, осознанно приняв новые кадры/риск — единственный pilot-претендент: `subharmonicLift:true`; микропатч (только предложение, НЕ применять без GO):** `src/sandbox702/pitchline/f1-precompute.service.ts:50` — в `BASE_PRECOMPUTE_OPTIONS` добавить `subharmonicLift: true` (opts :125 → `ensureF1Source` :196 → `args.opts` spread `f1-source.ts:142-147` → `analyzeVocalsFrames` → `evidencePass` `upcoming-notes.ts:690-694`; `ensureF1Source` его не перетирает, в отличие от `octaveDipLift`). `optionsKey` станет `sub1:` → кэши сами инвалидируются; по комментарию `f1-source.ts:14` при изменении preprocessing рекомендуется bump `F1_ALGORITHM_VERSION`. Полный регресс (A-15 + SYN + held-out) — после пилота, отдельно; этот свип — не gate.
- **Что дальше:** если строгое «без новых/worsened» обязательно — **FINDING**, чистого существующего левера нет (новые пороги не вводились). Если OWNER/007 даёт GO на exploratory-пилот sublift — оператор 1-строчный микропатч + 006 готовит RETEST-01c (9 окон + контроль 15 A-срезов) и OWNER ретестит.

## 5. 3:00 end (BTH-FULL-09) — факт (вне scoring)

| arm | primary ±0.5 (179.5–180.5): классы | oct P | slice inner: oct (down/up) |
|---|---|---|---|
| `baseline` | {"out_while_ref_gap": 47} | 0 | 17 (14/3) |
| `octaveEvidence` | {"out_while_ref_gap": 47} | 0 | 20 (10/10) |
| `subharmonicLift` | {"out_while_ref_gap": 47} | 0 | 11 (1/10) |
| `octaveDipLift` | {"out_while_ref_gap": 47} | 0 | 17 (14/3) |
| `octMode_fundamental` | {"out_while_ref_gap": 47} | 0 | 26 (24/2) |
| `preferHarmonicOctave_false` | {"out_while_ref_gap": 47} | 0 | 10 (6/4) |
| `evidence_plus_sublift` | {"out_while_ref_gap": 47} | 0 | 14 (1/13) |

Baseline 3:00: в ±0.5 c — 47/47 `out_while_ref_gap` (MIDI-пауза 177.66–180.63; refAct 0/47), anomaly 0; slice — 17 oct (14 down/3 up), 32 anomaly-кадра (вне ±0.5 c). `subharmonicLift` в slice снижает oct 17→11 (1 down/10 up; clean→oct 8) и не меняет ±0.5 c; остальные — см. таблицу. 3:00 не octave-кандидат и из scoring исключён.

## 6. Минимальная проверка A-срезов (15 A-срезов; exploratory, НЕ gate)

- **`subharmonicLift:true` vs E3/E5 baseline** (`levers/out/regress-a-result.json` SHA `88fdcbcd26c50085c9218af9cad29e2fe37171f03d2b1f77bb3f60f3fb083770`; baseline — `e3e5/out/e3/ADJ-xx/raw-rows.json`, read-only; arm — свежий браузер на срез, 15/15 cases, errors 0).
- **primary ±0.5 c:** fixed **9** ['ADJ-27', 'ADJ-28', 'ADJ-29', 'ADJ-11', 'ADJ-33', 'ADJ-59', 'ADJ-71', 'ADJ-92', 'ADJ-80']; **worsened 1** ['ADJ-93']; unchanged 5 ['ADJ-26', 'ADJ-38', 'ADJ-55', 'ADJ-75', 'ADJ-76']; octave **46→22** (Δ -24); new_up 6, new_down 0.
- **slice inner:** fixed **12**; worsened 1 ['ADJ-55']; unchanged 2 ['ADJ-11', 'ADJ-38']; octave **350→225** (Δ -125); new_up 69, new_down 2.
- **Вывод A-проверки:** `subharmonicLift` улучшает нетто на A-срезах (primary 46→22; slice 350→225), но **тоже не чист**: ADJ-93 primary worsened 11→12 (new_up 3), ADJ-55 slice worsened 31→40 (new_up 17); новые up-кадры в ADJ-26/59/93 (primary) и др. Это подтверждает FINDING по строгому критерию; полный регресс — только после возможного пилота.

## 7. Артефакты / SHA / tech

- **LEVERS JSON:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.json` SHA `d9f3635ae1d5330ae5c2f203ee2a8867f75771ab42fa9cb3c368387244e1e3b9`; **этот MD:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.md` (SHA — в копии/докладе).
- **Скрипты:** `levers/sweep_runner.mjs` `daf83f0b8f9f8565c7825f63f8b372f3a1e646458d8dfcdf04b169d11851a545`; `levers/levers_retry.mjs` `36f213daadbb5419804a626345d8f82eff510c0503d97da7a7c9e87c23753181`; `levers/levers_analyze.py` `9169d791bd7592f664ee748c6f51ddd15b8fcc8dfe57d53e33b85afca023a2cc`; `levers/make_levers_report.py` `58b6c7f9279cf8a46820050463e7f7197ac56e233387208a2f7a31549019889d`; `levers/regress_a_runner.mjs` `2a578b11384009e938274e4d99c8023f47635c3496600d54d3ad665f5caf8f75`; `levers/regress_a_analyze.py` `d5d4a0a3e03bfb6da33d7dbc752a324dd4080d7007856b8477bc015f9633b74f`; `e3e5_analyze.py` helper `2acf539aa3233d194fa2e59579a270481b872fd943d5f7f18929e69f9cba08d9`.
- **Прогон:** `levers/out/run-sweep-20261217a.json` SHA `2b7313159e3fb4c46541bd25a0dbf5e196c0e1106e453c9f0073182cc7ed8497` (63/63; errors 0; retried ['baseline/BTH-FULL-05', 'preferHarmonicOctave_false/BTH-FULL-08']); retry `a1384b0d27575a17a4c5858440bf73e8b4aed69dd38e88b57d767a33d43f21e0`; per-arm/window `levers/out/<arm>/<BTH-FULL-xx>/` (raw-rows.json, stab-rows.json, contour.json, contour-stab.json, call-meta.json).
- **A-регресс:** `levers/out/regress-a/run-regress-a.json` SHA `25af67b6a09c9b4c9850d806728fbbbafbd80e7a2444d9a06472ff232ece8385` (15/15 cases, errors 0, tree same); `levers/out/regress-a-result.json` SHA `88fdcbcd26c50085c9218af9cad29e2fe37171f03d2b1f77bb3f60f3fb083770`; raw rows `levers/out/regress-a/subharmonicLift/ADJ-xx/raw-rows.json`.
- **Manifest/срезы/MIDI:** manifest `932c9acc431d6c443aee59c24292a93b705f66f95fb909f40a6f40d158f42e42`; срезы 18/18 SHA ok; BTH MIDI SHA `938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1` (shaOk=True, 388 нот).
- **TREE/tech:** `pitch-solutions-2026-12-10` · HEAD `c83c4ee` · dirty 465 · src porcelain 82 (before==after; `src/` не тронут); fresh browser+context per (arm,window); clears=true; URL search="" (63/63); ALGORITHM_VERSION `f1-v2-2026-12-11-ab`; variant Y; rowsLen==frames_expected; pageErrors 0; assertFailures 0; parity raw↔direct не требуется для arm. `sourceShas` (10 ключевых TS-файлов) — в JSON; `servedEqualsDisk=false` из-за Vite-трансформации (исходники не менялись).
- **Копии/доставка:** LEVERS-SWEEP MD/JSON — outbox 006→007 и `beLive-bridge/board/006/`; запись — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`; краткий блок — `team-m/SHARED-REGISTRY.md` (атомарно).

## 8. Ограничения / что не доказано

- Exploratory: 9 BTH-срезов (8 scoring + 3:00 факт); без порогов/CI/значимости/причинности; не winner. A-15 — минимальная exploratory-проверка (не полный регресс и не gate).
- `octaveDipLift` no-op на этих срезах не доказывает бесполезность на других данных; в F1 он вдобавок hard-off. `residueMode`/`subLiftTheta`/`octEvidencePi` не перебирались (дефолты модулей); `octMode shorten/lengthen/both` не свипались.
- `servedEqualsDisk=false` — Vite dev transform; аудит исходников по `sourceShas` + tree before==after + `src/` porcelain 82; продукт/дефолты/golden/§4 не менялись.

— 006 · 2026-12-17 · BTH-FULL LEVERS SWEEP завершён; предложение микропатча НЕ применено; `src/` не тронут.
