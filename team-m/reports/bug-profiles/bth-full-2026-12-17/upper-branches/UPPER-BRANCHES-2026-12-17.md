# 006 · UPPER-BRANCHES · верхние отскоки на окнах OWNER (1:20 / 1:27 / 1:33 / 2:01 / 2:10) — ветки, stabilize, плечи · 2026-12-17

**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / OWNER · **Статус:** разбор по существующим данным + точечный probe 2:10; **без правок кода и без новых порогов/параметров** (только факты и кандидаты на решение).
**Контекст:** OWNER 17.12 ~22:35 «откат» → PILOT 2 (`subharmonicLift:true`) ОТКАЧЕН оператором (`MICRO-PACK 04`, `OPERATOR-MICRO-PACK-04-REVERT-PILOT2.md` SHA `64ea7e710e9101e6013d90ebbc3ebe70b50c65758733cb31ad33721cb4207fbb`); baseline восстановлен: `src/sandbox702/pitchline/f1-precompute.service.ts:50` = `{ octaveDipLift: false }`. Анализ — состояние baseline (после отката).

## 1. Источники и техника
- **BTH-FULL TRIAGE frames** (baseline + probes `probeHarm`/`probeTol0`, octDebug) — окна 1:20 / 1:27 / 1:33 / 2:01: `triage/out/<ID>/frames.ndjson` (SHA — в `sources.windows[id].slice.frames.sha256`; manifest SHA `932c9acc431d6c443aee59c24292a93b705f66f95fb909f40a6f40d158f42e42`); прогон TRIAGE ранее 21:10 (fresh browser/окно, URL пуст, `ALGORITHM_VERSION f1-v2-2026-12-11-ab`).
- **BTH-2M10 probe (новый, точечный, baseline post-revert):** `upper-branches/upper_probe_runner.mjs` SHA `ed174e535a8966062133068ba7c1c666bf3466c6fff5bf3703c2d3c0713cd3b0`; call-meta SHA `ae4af8e8772be10af6254caf0ffd0313912a5865b504b25ab1d0cc04c804fd97`; frames SHA `6d05158b1037f686427200c51039134a5e3ae05e6354a4e0b755c2e34fab8d27`; срез BTH-2M10 `bth-2m10/slices/BTH-2M10-slice.wav` SHA `b6a59be59d18ecabb6ad443e3e0213ceaa026d599cecdec28abe295485bcab82` (sliceShaOk=True); optionsKey `48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`; URL search=`""`; fresh browser+context; tree same=True; src porcelain 82; pageErrors 0. Сырые raw-rows 2:10 совпадают с baseline-прогоном 2:10 (467/467, diff 0).
- **Классификатор:** `e3e5_analyze.classify_frame` (без изменений: MIN_RMS=0.012, октавы 950..1450 ¢, ветки: range_edge → depth_conf_fail → missed → onset_tail (граница ноты эталона ±0.05 c или тихий сосед) → пробы harm/tol0 → `octave_up_tolerance_first_min` / `octave_up_prefer_harmonic` / `octave_2tau_other`). **up-кадр** = paired & 950 ≤ e ≤ 1450 & e>0. **primary** = ±0.5 c вокруг тайм-кода; **срез** = ±5 c (inner ±4.5 c).
- **MIDI-эталон:** BTH_vocals Melody.mid SHA `938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1`. **LEVERS-SWEEP** json SHA `d9f3635ae1d5330ae5c2f203ee2a8867f75771ab42fa9cb3c368387244e1e3b9` (плечи — только для таблицы «почему не лечили»).

## 2. Факты по окнам (baseline, raw)

| окно | срез: up-кадров | ветки в срезе (onset_tail / tolerance_first_min / depth_conf_fail / 2tau_other) | primary ±0.5 c: up | primary-ветки | stab срез: up | stab primary: up |
|---|---|---|---|---|---|---|
| **1:20** (BTH-FULL-02) | 15 | 12 / 2 / 1 / 0 | 1 | onset_tail 1 | 7 | 0 |
| **1:27** (BTH-FULL-03) | 29 | 15 / 6 / 7 / 1 | 0 | — | 24 | 0 |
| **1:33** (BTH-FULL-04) | 22 | 5 / 10 / 5 / 2 | 5 | octave_up_tolerance_first_min 4, onset_tail 1 | 15 | 1 |
| **2:01** (BTH-FULL-05) | 15 | 6 / 5 / 0 / 4 | 6 | octave_2tau_other 4, onset_tail 2 | 12 | 6 |
| **2:10** (BTH-2M10) | 41 | 22 / 13 / 1 / 5 | 0 | — | 21 | 0 |
| **ИТОГО** | **122** | **60 (49.2%) / 36 (29.5%) / 14 (11.5%) / 12 (9.8%)** | **12** | **onset_tail 4, octave_up_tolerance_first_min 4, octave_2tau_other 4** | **79** | **7** |

**Ключевые факты по primary (±0.5 c):**
- **1:20** — 1 кадр: 79.523 c (onset_tail, e≈+1146). **1:27** — 0 (ближайшие серии в срезе 83.941–83.984 n3, 84.603–84.645 n3, 85.776–85.819 n3; ближайшая Δ−1.22 c).
- **1:33** — 5 кадров: 93.099–93.461 c; ветки: 4× `octave_up_tolerance_first_min` (93.099/93.120/93.205/93.291/93.461 — 4 tol + 1 onset) — «два верхних рядом» OWNER попадают в эту зону. **2:01** — 6 кадров: 121.141–121.163 (2× onset_tail) + 121.397–121.461 (4× `octave_2tau_other`, medE≈+1324). **2:10** — 0 в ±0.5 c; в срезе 41 (см. серии ниже).

**Механика веток (код, без правок):**
- `onset_tail` (59/60 up-кадров — ровно на границе старт/конец ноты эталона ±0.05 c; 1 — тихий сосед): окно 2048 сэмплов (42.7 мс) нахлёстывает соседнюю ноту/переход, и выбор τ попадает на гармонику/переходную волну — октавный скачок. Ни одна существующая опция это не адресует.
- `octave_up_tolerance_first_min` (36/122 = 29.5% среза; 4/12 primary): правило «первого локального минимума в допуске» `src/sandbox702/upcoming-notes.ts:234-238` (`tolerance=opts.tolerance??0.10`; первый локальный минимум с `cmnd[t] <= depthMin + tolerance`) останавливается на τ≈½ истинного периода (median `tauPick/trueTau = 0.50` по 122 кадрам). Проба `tolerance:0` чинит **все 36/36** (и `probeTol0.tauPick / tauPick` median = 2.008 — истинный период 2τ; |eT| после пробы — 0…−158 ¢, т.е. ok/small). `preferHarmonicOctave` (:244-248) их НЕ чинит (harmFix=0 из 122) — потому что удлинение 2τ включено лишь при `fundamentalAbsent`.
- `depth_conf_fail` (14/122 = 11.5% среза; 0 primary): кадры с `depth > 0.5` (до `maxDepth=0.8`, `upcoming-notes.ts:214`) — шумные/рычащие кадры; в них октавная оценка идёт на низкой уверенности.
- `octave_2tau_other` (12/122 = 9.8% среза; 4/12 primary — все на 2:01): ни `tolerance:0`, ни `preferHarmonicOctave:false` не чинят (neither_fixes=12) — сигнальная неоднозначность (гармоника октавой выше реально конкурирует/сильнее).

## 3. Серии в срезе (сырые, n≥2 или primary; полный список — JSON `windows[id].raw.slice_up_runs`)

**1:20 (BTH-FULL-02)** — up в срезе 15; серии n≥2:
- `79.011–79.032` c, n=2 (64.0 мс), medE≈1274.62 ¢, ветки: onset_tail 2; stabilize выжило 1/2
- `80.952–80.973` c, n=2 (64.0 мс), medE≈1236.9 ¢, ветки: depth_conf_fail 1, onset_tail 1; stabilize выжило 0/2
- `81.059–81.080` c, n=2 (64.0 мс), medE≈1188.07 ¢, ветки: octave_up_tolerance_first_min 1, onset_tail 1; stabilize выжило 0/2
- `83.939–83.981` c, n=3 (85.3 мс), medE≈1236.69 ¢, ветки: onset_tail 2, octave_up_tolerance_first_min 1; stabilize выжило 3/3
- primary-одиночки: `79.523` (onset_tail)

**1:27 (BTH-FULL-03)** — up в срезе 29; серии n≥2:
- `83.408–83.429` c, n=2 (64.0 мс), medE≈1163.74 ¢, ветки: onset_tail 2; stabilize выжило 2/2
- `83.941–83.984` c, n=3 (85.3 мс), medE≈1227.05 ¢, ветки: onset_tail 2, octave_up_tolerance_first_min 1; stabilize выжило 3/3
- `84.603–84.645` c, n=3 (85.3 мс), medE≈1166.01 ¢, ветки: onset_tail 3; stabilize выжило 3/3
- `85.776–85.819` c, n=3 (85.3 мс), medE≈1200.49 ¢, ветки: onset_tail 3; stabilize выжило 3/3
- `90.661–90.683` c, n=2 (64.0 мс), medE≈1205.42 ¢, ветки: octave_up_tolerance_first_min 1, depth_conf_fail 1; stabilize выжило 2/2
- `90.747–90.789` c, n=3 (85.3 мс), medE≈1222.94 ¢, ветки: onset_tail 2, depth_conf_fail 1; stabilize выжило 3/3
- `91.237–91.344` c, n=6 (149.3 мс), medE≈1193.91 ¢, ветки: depth_conf_fail 4, octave_up_tolerance_first_min 1, octave_2tau_other 1; stabilize выжило 6/6

**1:33 (BTH-FULL-04)** — up в срезе 22; серии n≥2:
- `90.752–90.795` c, n=3 (85.3 мс), medE≈1243.42 ¢, ветки: onset_tail 2, depth_conf_fail 1; stabilize выжило 3/3
- `91.115–91.136` c, n=2 (64.0 мс), medE≈1174.49 ¢, ветки: octave_up_tolerance_first_min 2; stabilize выжило 0/2
- `91.243–91.349` c, n=6 (149.3 мс), medE≈1238.01 ¢, ветки: depth_conf_fail 4, octave_up_tolerance_first_min 1, octave_2tau_other 1; stabilize выжило 6/6
- `93.099–93.120` c, n=2 (64.0 мс), medE≈1195.39 ¢, ветки: octave_up_tolerance_first_min 2; stabilize выжило 0/2; **primary**
- primary-одиночки: `93.205` (octave_up_tolerance_first_min); `93.291` (octave_up_tolerance_first_min); `93.461` (onset_tail)

**2:01 (BTH-FULL-05)** — up в срезе 15; серии n≥2:
- `121.141–121.163` c, n=2 (64.0 мс), medE≈1210.05 ¢, ветки: onset_tail 2; stabilize выжило 2/2; **primary**
- `121.397–121.461` c, n=4 (106.7 мс), medE≈1308.8 ¢, ветки: octave_2tau_other 4; stabilize выжило 4/4; **primary**
- `122.955–122.976` c, n=2 (64.0 мс), medE≈1186.07 ¢, ветки: octave_up_tolerance_first_min 2; stabilize выжило 0/2
- `123.040–123.083` c, n=3 (85.3 мс), medE≈1197.48 ¢, ветки: onset_tail 2, octave_up_tolerance_first_min 1; stabilize выжило 3/3

**2:10 (BTH-2M10)** — up в срезе 41; серии n≥2:
- `125.683–125.704` c, n=2 (64.0 мс), medE≈1209.41 ¢, ветки: onset_tail 2; stabilize выжило 0/2
- `125.853–125.896` c, n=3 (85.3 мс), medE≈1300.19 ¢, ветки: onset_tail 2, octave_up_tolerance_first_min 1; stabilize выжило 3/3
- `126.195–126.259` c, n=4 (106.7 мс), medE≈1263.49 ¢, ветки: onset_tail 3, depth_conf_fail 1; stabilize выжило 4/4
- `127.709–127.731` c, n=2 (64.0 мс), medE≈1212.45 ¢, ветки: onset_tail 2; stabilize выжило 2/2
- `127.795–127.901` c, n=6 (149.3 мс), medE≈1195.76 ¢, ветки: octave_up_tolerance_first_min 3, onset_tail 3; stabilize выжило 6/6
- `132.637–132.659` c, n=2 (64.0 мс), medE≈1246.42 ¢, ветки: octave_up_tolerance_first_min 2; stabilize выжило 0/2
- `132.808–132.829` c, n=2 (64.0 мс), medE≈1276.26 ¢, ветки: onset_tail 2; stabilize выжило 0/2
- `133.405–133.448` c, n=3 (85.3 мс), medE≈1228.48 ¢, ветки: onset_tail 3; stabilize выжило 3/3
- `134.344–134.365` c, n=2 (64.0 мс), medE≈1225.34 ¢, ветки: octave_up_tolerance_first_min 1, octave_2tau_other 1; stabilize выжило 0/2
- `134.472–134.493` c, n=2 (64.0 мс), medE≈1232.77 ¢, ветки: octave_2tau_other 1, octave_up_tolerance_first_min 1; stabilize выжило 0/2

## 4. Что подавляет stabilize (и чего не подавляет)

- **Механизм (`upcoming-notes.ts:405-436`):** медиана-5 по `midi` (только голосовые кадры, :410-421) убирает одиночные выбросы; `midiF` сворачивается в ±6 полутонов от `midi` (:423-436) — октавная ошибка в дробной высоте снимается, если `midi`-медиана верна. `octaveDipLift` (:450-469) на верхние кадры не влияет (только подъём коротких 2-октавных провалов вниз).
- **Факт raw → stab (срез):** 1:20 15→7; 1:27 29→24; 1:33 22→15; 2:01 15→12; 2:10 41→21. **primary:** 1:20 1→0; 1:27 0→0; 1:33 5→1; 2:01 6→6; 2:10 0→0.
- **Серии n≥3 выживают полностью** (медиана-5 не сдвигает большинство в окне ±2): 1:27 — 83.941–83.984 n3, 84.603–84.645 n3, 85.776–85.819 n3 (3/3 выжили), 91.237–91.344 n6 (6/6); 1:33 — 91.243–91.349 n6 (6/6), 90.752–90.795 n3 (3/3); 2:01 — primary 121.141–121.163 n2 + 121.397–121.461 n4 (все 6/6 выжили — stab primary up=6); 2:10 — 126.195–126.259 n4, 127.795–127.901 n6, 133.405–133.448 n3 — выжили; в stab они сливаются: **127.709–127.901 (n10)** = «два верхних рядом» OWNER.
- **Stabilize убирает только одиночки/короткие спайки (n=1–2, если в окне ±2 большинство верное)**; напр. 1:33 primary 5→1 (одиночки 93.099–93.291 убиты медианой; остался onset-кадр 93.461). Стабилизация также *добавляет* серии в 2:01 (122.997–123.083 n5) и 1:33 (93.675–93.739 n4) — побочный эффект медианы.

## 5. Почему LEVERS-SWEEP-arm'ы это не лечили

| окно | baseline | octaveEvidence | subharmonicLift | octaveDipLift | octMode_fundamental | preferHarmonicOctave_false | evidence_plus_sublift |
|---|---|---|---|---|---|---|---|
| 1:20 | 15 | 16 | 4 | 15 | 9 | 18 | 4 |
| 1:27 | 29 | 33 | 20 | 29 | 14 | 36 | 22 |
| 1:33 | 22 | 31 | 24 | 22 | 16 | 31 | 30 |
| 2:01 | 15 | 26 | 11 | 15 | 4 | 16 | 11 |
| 2:10 (только sublift) | 41 | — | 18 | — | — | — | — |

*(slice `octave_up` кадры, baseline → arm; primary ±0.5 c у sublift: 1:20 1→0, 1:27 0→0, 1:33 5→0, 2:01 6→0 — этим и объясняется «fixed» в sweep, но в срезе верх остаётся)*

- **Все рычаги бьют по down-стороне (субгармонический призрак f/2):** `subharmonicLift` поднимает +12 при `rC<θ` (`subharmonic-lift.ts:216-223`); `octaveDipLift` поднимает короткие 2-октавные провалы вниз (`upcoming-notes.ts:450-469`); `octaveEvidence` — отдельный evidence-проход по субгармонике; `octMode_fundamental` — спуск вниз по периоду (`upcoming-notes.ts:307-327`). **Ни один не меняет правило выбора τ (первый локальный минимум в допуске, :234-238) и не трогает границы нот (`onset_tail`).**
- **Почему sublift частично снижает up (15→4, 29→20, 15→11, 41→18):** не из-за подъёма, а из-за Прохода 3 деспайка (`subharmonic-lift.ts:233-258`) — медиана-5 по помеченным кадрам (помечаются все измеренные voiced-кадры, :228-229) ремонтирует одиночные/короткие спайки. Серии и граничные раны выживают (см. §4); на 1:33 up даже вырос 22→24.
- **octaveDipLift** — идентичен baseline по up (15/29/22/15) — он не про верх. **octaveEvidence / evidence_plus_sublift** — up растёт (16/33/31/26 и 4/22/30/11): evidence-проход добавляет верхние выборы. **preferHarmonicOctave:false** — up растёт (18/36/31/16): выключение 2τ-удлинения создаёт новые верхние ошибки на кадрах, которые дефолт лечит. **octMode_fundamental** — снижает up (9/14/16/4), но множит down (2:01 16→46; 1:27 4→8) — не чистый рычаг.
- **Вывод:** верхние отскоки на окнах OWNER — это НЕ субгармонический призрак (down-семейство), а: (а) границы нот ~49%, (б) первый локальный минимум в допуске → τ/2 ~30%, (в) шумные кадры depth 0.5–0.8 ~11%, (г) сигнальная неоднозначность ~10%. Поэтому ни одно из шести плечей LEVERS-SWEEP не сводит верх к нулю ни на одном окне.

## 6. Кандидаты (только предложения; НЕ применять без решения OWNER/007)

**Кандидат 1 — «глубокий 2τ» при выборе периода (ветка `octave_up_tolerance_first_min`; 36/122 среза, 4/12 primary — в т.ч. 4 из 5 primary на 1:33).**
- **Место:** `src/sandbox702/upcoming-notes.ts:236-238` (выбор первого локального минимума в допуске); рядом с блоком `preferHarmonicOctave` `:244-248`.
- **Суть (без нового порога):** после выбора `picked` проверить `picked.tau*2 < tauMax && cmnd[picked.tau*2] < cmnd[picked.tau]` → взять `2τ` (строго более глубокий минимум на двойном лаге; это ровно то, что делает зонд `tolerance:0` — он чинит 36/36 кадров, median τ-ratio 2.008).
- **Ожидание (по пробе):** все 36 кадров ветки уходят из октавы (|eT| 0…−158 ¢ → ok/small); primary 1:33 5→1 (4 tol-кадра), 1:20/2:01/2:10 primary без tol-кадров — там без изменений; срез 122→≈86 по счёту этой ветки (оценка «в лоб», не прогон).
- **Риск/оговорки:** ровно эта логика («самый глубокий минимум») опасна на рыке/бридже — без допуска уезжает на субгармонику вниз (комментарий `:226-233`); нужен обязательный регресс на A-корпусе/A-15 и BTH-окнах до любого GO; возможны обратные (down) эффекты. Без правок — только предложение.

**Кандидат 2 — гейт уверенности для кадров `depth_conf_fail` (14/122 среза = 11.5%; 0 primary).**
- **Место:** `src/sandbox702/upcoming-notes.ts:214` (`maxDepth = opts.maxDepth ?? 0.8`); в движке уже есть константа уверенности `DEPTH_MAX = 0.5` (`src/sandbox702/pitch/subharmonic-lift.ts:94`).
- **Суть:** не выпускать октавное решение (или не отдавать кадр) при `depth > 0.5` — переиспользовать существующую константу, без новых чисел.
- **Ожидание:** минус 14 up-кадров в срезах (1:27 7, 1:33 5, 1:20 1, 2:10 1), primary не меняется (там depth_conf_fail нет).
- **Риск:** затрагивает покрытие/сегментацию в шумных участках (кадры depth 0.5–0.8 сейчас участвуют в нотах); нужен A-15/BTH-регресс и слово OWNER.

**FINDING (без чистого рычага):** `onset_tail` (60/122 среза = 49.2%, 4/12 primary; 59/60 — на границах нот эталона) и `octave_2tau_other` (12/122 = 9.8%, 4/12 primary — все на 2:01) — **готового минимального рычага в существующих опциях нет**: ни одна опция не меняет кадры на границе нот, а 2tau_other не чинится ни `tolerance:0`, ни `preferHarmonicOctave:false`. Для onset-семейства нужен отдельный дизайн (напр., onset-guard по соседям — меняет сегментацию; не в этом разборе) и отдельное решение; 2tau_other — сигнальная неоднозначность, кандидат не выделяется.

## 7. Артефакты
- **JSON:** `team-m/reports/bug-profiles/bth-full-2026-12-17/upper-branches/UPPER-BRANCHES-2026-12-17.json` SHA `e0095d721a2ece85eb948c4addedee69c37346b6db668182da29d8eed567288b` (полные runs, flags, sources, lever_arms, code_refs).
- **Probe 2:10:** `upper-branches/upper_probe_runner.mjs` SHA `ed174e535a8966062133068ba7c1c666bf3466c6fff5bf3703c2d3c0713cd3b0`; `upper-branches/out/BTH-2M10/{frames.ndjson,raw-rows.json,stab-rows.json,call-meta.json}`; анализ-скрипт `upper-branches/upper_branches_analyze.py` SHA `14d5da67e9edbb479078594c8ad39b40462da607c4032c92a78257a98cf6e687`; сборка отчёта `upper-branches/make_upper_report.py`.
- **Read-only:** `src/` не тронут (porcelain 82; tree before==after в probe); golden/§4/подписанные A-артефакты не тронуты; новых порогов/правок кода нет; в буфер/Downloads/CEO-пакет не клалось.

— 006 · 2026-12-17 · UPPER-BRANCHES (read-only; baseline restored).
