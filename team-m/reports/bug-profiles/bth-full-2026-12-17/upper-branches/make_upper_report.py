#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

d = json.load(open(os.path.join(HERE, 'UPPER-BRANCHES-2026-12-17.json'), encoding='utf-8'))
mp4 = os.path.join(ROOT, 'team-m/reports/pilot-contour-2026-12-17/OPERATOR-MICRO-PACK-04-REVERT-PILOT2.md')
L = []; A = L.append
A('# 006 · UPPER-BRANCHES · верхние отскоки на окнах OWNER (1:20 / 1:27 / 1:33 / 2:01 / 2:10) — ветки, stabilize, плечи · 2026-12-17')
A('')
A('**От:** 006 (Диагност, WSL/Linux, read-only) · **Кому:** 007 / OWNER · **Статус:** разбор по существующим данным + точечный probe 2:10; **без правок кода и без новых порогов/параметров** (только факты и кандидаты на решение).')
A('**Контекст:** OWNER 17.12 ~22:35 «откат» → PILOT 2 (`subharmonicLift:true`) ОТКАЧЕН оператором (`MICRO-PACK 04`, `OPERATOR-MICRO-PACK-04-REVERT-PILOT2.md` SHA `' + sha(mp4) + '`); baseline восстановлен: `src/sandbox702/pitchline/f1-precompute.service.ts:50` = `{ octaveDipLift: false }`. Анализ — состояние baseline (после отката).')
A('')
A('## 1. Источники и техника')
s = d['sources']
A(f"- **BTH-FULL TRIAGE frames** (baseline + probes `probeHarm`/`probeTol0`, octDebug) — окна 1:20 / 1:27 / 1:33 / 2:01: `triage/out/<ID>/frames.ndjson` (SHA — в `sources.windows[id].slice.frames.sha256`; manifest SHA `{s['triage_manifest']['sha256']}`); прогон TRIAGE ранее 21:10 (fresh browser/окно, URL пуст, `ALGORITHM_VERSION f1-v2-2026-12-11-ab`).")
A(f"- **BTH-2M10 probe (новый, точечный, baseline post-revert):** `upper-branches/upper_probe_runner.mjs` SHA `{s['bth_2m10_probe']['runner_sha256']}`; call-meta SHA `{s['bth_2m10_probe']['call_meta_sha256']}`; frames SHA `{s['bth_2m10_probe']['frames_sha256']}`; срез BTH-2M10 `bth-2m10/slices/BTH-2M10-slice.wav` SHA `{s['bth_2m10_probe']['slice_wav_sha256']}` (sliceShaOk={s['bth_2m10_probe']['sliceShaOk']}); optionsKey `{s['bth_2m10_probe']['optsKey']}`; URL search=`\"{s['bth_2m10_probe']['urlSearch']}\"`; fresh browser+context; tree same={s['bth_2m10_probe']['tree_same']}; src porcelain {s['bth_2m10_probe']['srcPorcelain']}; pageErrors {s['bth_2m10_probe']['pageErrors']}. Сырые raw-rows 2:10 совпадают с baseline-прогоном 2:10 (467/467, diff 0).")
A(f"- **Классификатор:** `e3e5_analyze.classify_frame` (без изменений: MIN_RMS=0.012, октавы 950..1450 ¢, ветки: range_edge → depth_conf_fail → missed → onset_tail (граница ноты эталона ±0.05 c или тихий сосед) → пробы harm/tol0 → `octave_up_tolerance_first_min` / `octave_up_prefer_harmonic` / `octave_2tau_other`). **up-кадр** = paired & 950 ≤ e ≤ 1450 & e>0. **primary** = ±0.5 c вокруг тайм-кода; **срез** = ±5 c (inner ±4.5 c).")
A(f"- **MIDI-эталон:** BTH_vocals Melody.mid SHA `{s['midi_reference']['sha256']}`. **LEVERS-SWEEP** json SHA `{s['levers_sweep']['sha256']}` (плечи — только для таблицы «почему не лечили»).")
A('')
A('## 2. Факты по окнам (baseline, raw)')
A('')
A('| окно | срез: up-кадров | ветки в срезе (onset_tail / tolerance_first_min / depth_conf_fail / 2tau_other) | primary ±0.5 c: up | primary-ветки | stab срез: up | stab primary: up |')
A('|---|---|---|---|---|---|---|')
order = ['BTH-FULL-02', 'BTH-FULL-03', 'BTH-FULL-04', 'BTH-FULL-05', 'BTH-2M10']
for wid in order:
    w = d['windows'][wid]
    b = w['raw']['slice_up_branches']
    br = ' / '.join(str(b.get(k, 0)) for k in ['onset_tail', 'octave_up_tolerance_first_min', 'depth_conf_fail', 'octave_2tau_other'])
    pb = w['raw']['primary_up_branches']
    pbs = ', '.join(f'{k} {v}' for k, v in pb.items()) or '—'
    A(f"| **{w['time']}** ({wid}) | {w['raw']['slice_up_count']} | {br} | {w['raw']['primary_up_count']} | {pbs} | {w['stab']['slice_up_count']} | {w['stab']['primary_up_count']} |")
ag = d['aggregate']
A(f"| **ИТОГО** | **{ag['slice_up_total']}** | **{ag['slice_up_branches'].get('onset_tail',0)} ({ag['slice_up_share_pct'].get('onset_tail')}%) / {ag['slice_up_branches'].get('octave_up_tolerance_first_min',0)} ({ag['slice_up_share_pct'].get('octave_up_tolerance_first_min')}%) / {ag['slice_up_branches'].get('depth_conf_fail',0)} ({ag['slice_up_share_pct'].get('depth_conf_fail')}%) / {ag['slice_up_branches'].get('octave_2tau_other',0)} ({ag['slice_up_share_pct'].get('octave_2tau_other')}%)** | **{ag['primary_up_total']}** | **{', '.join(f'{k} {v}' for k, v in ag['primary_up_branches'].items())}** | **{ag['stab_slice_up_total']}** | **{ag['stab_primary_up_total']}** |")
A('')
A('**Ключевые факты по primary (±0.5 c):**')
A('- **1:20** — 1 кадр: 79.523 c (onset_tail, e≈+1146). **1:27** — 0 (ближайшие серии в срезе 83.941–83.984 n3, 84.603–84.645 n3, 85.776–85.819 n3; ближайшая Δ−1.22 c).')
A('- **1:33** — 5 кадров: 93.099–93.461 c; ветки: 4× `octave_up_tolerance_first_min` (93.099/93.120/93.205/93.291/93.461 — 4 tol + 1 onset) — «два верхних рядом» OWNER попадают в эту зону. **2:01** — 6 кадров: 121.141–121.163 (2× onset_tail) + 121.397–121.461 (4× `octave_2tau_other`, medE≈+1324). **2:10** — 0 в ±0.5 c; в срезе 41 (см. серии ниже).')
A('')
A('**Механика веток (код, без правок):**')
A(f"- `onset_tail` ({ag['onset_boundary']}/{ag['slice_up_branches'].get('onset_tail',0)} up-кадров — ровно на границе старт/конец ноты эталона ±0.05 c; 1 — тихий сосед): окно 2048 сэмплов (42.7 мс) нахлёстывает соседнюю ноту/переход, и выбор τ попадает на гармонику/переходную волну — октавный скачок. Ни одна существующая опция это не адресует.")
A(f"- `octave_up_tolerance_first_min` (36/122 = 29.5% среза; 4/12 primary): правило «первого локального минимума в допуске» `src/sandbox702/upcoming-notes.ts:234-238` (`tolerance=opts.tolerance??0.10`; первый локальный минимум с `cmnd[t] <= depthMin + tolerance`) останавливается на τ≈½ истинного периода (median `tauPick/trueTau = 0.50` по 122 кадрам). Проба `tolerance:0` чинит **все 36/36** (и `probeTol0.tauPick / tauPick` median = 2.008 — истинный период 2τ; |eT| после пробы — 0…−158 ¢, т.е. ok/small). `preferHarmonicOctave` (:244-248) их НЕ чинит (harmFix=0 из 122) — потому что удлинение 2τ включено лишь при `fundamentalAbsent`.")
A(f"- `depth_conf_fail` (14/122 = 11.5% среза; 0 primary): кадры с `depth > 0.5` (до `maxDepth=0.8`, `upcoming-notes.ts:214`) — шумные/рычащие кадры; в них октавная оценка идёт на низкой уверенности.")
A(f"- `octave_2tau_other` (12/122 = 9.8% среза; 4/12 primary — все на 2:01): ни `tolerance:0`, ни `preferHarmonicOctave:false` не чинят (neither_fixes=12) — сигнальная неоднозначность (гармоника октавой выше реально конкурирует/сильнее).")
A('')
A('## 3. Серии в срезе (сырые, n≥2 или primary; полный список — JSON `windows[id].raw.slice_up_runs`)')
A('')
for wid in order:
    w = d['windows'][wid]
    A(f"**{w['time']} ({wid})** — up в срезе {w['raw']['slice_up_count']}; серии n≥2:")
    rs = [r for r in w['raw']['slice_up_runs'] if r['n'] >= 2]
    for r in rs:
        brs = ', '.join(f'{k} {v}' for k, v in r['branches'].items())
        A(f"- `{r['tStart']:.3f}–{r['tEnd']:.3f}` c, n={r['n']} ({r['durMs']} мс), medE≈{r['medE']} ¢, ветки: {brs}; stabilize выжило {r['stabSurviveFrames']}/{r['n']}" + ('; **primary**' if r['inPrimary'] else ''))
    ones = [r for r in w['raw']['slice_up_runs'] if r['n'] == 1 and r['inPrimary']]
    if ones:
        A('- primary-одиночки: ' + '; '.join(f"`{r['tStart']:.3f}` ({', '.join(r['branches'].keys())})" for r in ones))
    A('')
A('## 4. Что подавляет stabilize (и чего не подавляет)')
A('')
A('- **Механизм (`upcoming-notes.ts:405-436`):** медиана-5 по `midi` (только голосовые кадры, :410-421) убирает одиночные выбросы; `midiF` сворачивается в ±6 полутонов от `midi` (:423-436) — октавная ошибка в дробной высоте снимается, если `midi`-медиана верна. `octaveDipLift` (:450-469) на верхние кадры не влияет (только подъём коротких 2-октавных провалов вниз).')
A('- **Факт raw → stab (срез):** 1:20 15→7; 1:27 29→24; 1:33 22→15; 2:01 15→12; 2:10 41→21. **primary:** 1:20 1→0; 1:27 0→0; 1:33 5→1; 2:01 6→6; 2:10 0→0.')
A('- **Серии n≥3 выживают полностью** (медиана-5 не сдвигает большинство в окне ±2): 1:27 — 83.941–83.984 n3, 84.603–84.645 n3, 85.776–85.819 n3 (3/3 выжили), 91.237–91.344 n6 (6/6); 1:33 — 91.243–91.349 n6 (6/6), 90.752–90.795 n3 (3/3); 2:01 — primary 121.141–121.163 n2 + 121.397–121.461 n4 (все 6/6 выжили — stab primary up=6); 2:10 — 126.195–126.259 n4, 127.795–127.901 n6, 133.405–133.448 n3 — выжили; в stab они сливаются: **127.709–127.901 (n10)** = «два верхних рядом» OWNER.')
A('- **Stabilize убирает только одиночки/короткие спайки (n=1–2, если в окне ±2 большинство верное)**; напр. 1:33 primary 5→1 (одиночки 93.099–93.291 убиты медианой; остался onset-кадр 93.461). Стабилизация также *добавляет* серии в 2:01 (122.997–123.083 n5) и 1:33 (93.675–93.739 n4) — побочный эффект медианы.')
A('')
A('## 5. Почему LEVERS-SWEEP-arm\'ы это не лечили')
A('')
A('| окно | baseline | octaveEvidence | subharmonicLift | octaveDipLift | octMode_fundamental | preferHarmonicOctave_false | evidence_plus_sublift |')
A('|---|---|---|---|---|---|---|---|')
armnames = ['baseline', 'octaveEvidence', 'subharmonicLift', 'octaveDipLift', 'octMode_fundamental', 'preferHarmonicOctave_false', 'evidence_plus_sublift']
for wid in ['BTH-FULL-02', 'BTH-FULL-03', 'BTH-FULL-04', 'BTH-FULL-05']:
    t = d['lever_arms'][wid]
    A(f"| {d['windows'][wid]['time']} | " + ' | '.join(str(t[a]['slice_up']) for a in armnames) + ' |')
t2 = d['lever_arms']['BTH-2M10']
A(f"| 2:10 (только sublift) | {t2['baseline']['slice_up']} | — | {t2['subharmonicLift']['slice_up']} | — | — | — | — |")
A('')
A('*(slice `octave_up` кадры, baseline → arm; primary ±0.5 c у sublift: 1:20 1→0, 1:27 0→0, 1:33 5→0, 2:01 6→0 — этим и объясняется «fixed» в sweep, но в срезе верх остаётся)*')
A('')
A('- **Все рычаги бьют по down-стороне (субгармонический призрак f/2):** `subharmonicLift` поднимает +12 при `rC<θ` (`subharmonic-lift.ts:216-223`); `octaveDipLift` поднимает короткие 2-октавные провалы вниз (`upcoming-notes.ts:450-469`); `octaveEvidence` — отдельный evidence-проход по субгармонике; `octMode_fundamental` — спуск вниз по периоду (`upcoming-notes.ts:307-327`). **Ни один не меняет правило выбора τ (первый локальный минимум в допуске, :234-238) и не трогает границы нот (`onset_tail`).**')
A('- **Почему sublift частично снижает up (15→4, 29→20, 15→11, 41→18):** не из-за подъёма, а из-за Прохода 3 деспайка (`subharmonic-lift.ts:233-258`) — медиана-5 по помеченным кадрам (помечаются все измеренные voiced-кадры, :228-229) ремонтирует одиночные/короткие спайки. Серии и граничные раны выживают (см. §4); на 1:33 up даже вырос 22→24.')
A('- **octaveDipLift** — идентичен baseline по up (15/29/22/15) — он не про верх. **octaveEvidence / evidence_plus_sublift** — up растёт (16/33/31/26 и 4/22/30/11): evidence-проход добавляет верхние выборы. **preferHarmonicOctave:false** — up растёт (18/36/31/16): выключение 2τ-удлинения создаёт новые верхние ошибки на кадрах, которые дефолт лечит. **octMode_fundamental** — снижает up (9/14/16/4), но множит down (2:01 16→46; 1:27 4→8) — не чистый рычаг.')
A('- **Вывод:** верхние отскоки на окнах OWNER — это НЕ субгармонический призрак (down-семейство), а: (а) границы нот ~49%, (б) первый локальный минимум в допуске → τ/2 ~30%, (в) шумные кадры depth 0.5–0.8 ~11%, (г) сигнальная неоднозначность ~10%. Поэтому ни одно из шести плечей LEVERS-SWEEP не сводит верх к нулю ни на одном окне.')
A('')
A('## 6. Кандидаты (только предложения; НЕ применять без решения OWNER/007)')
A('')
A('**Кандидат 1 — «глубокий 2τ» при выборе периода (ветка `octave_up_tolerance_first_min`; 36/122 среза, 4/12 primary — в т.ч. 4 из 5 primary на 1:33).**')
A('- **Место:** `src/sandbox702/upcoming-notes.ts:236-238` (выбор первого локального минимума в допуске); рядом с блоком `preferHarmonicOctave` `:244-248`.')
A('- **Суть (без нового порога):** после выбора `picked` проверить `picked.tau*2 < tauMax && cmnd[picked.tau*2] < cmnd[picked.tau]` → взять `2τ` (строго более глубокий минимум на двойном лаге; это ровно то, что делает зонд `tolerance:0` — он чинит 36/36 кадров, median τ-ratio 2.008).')
A('- **Ожидание (по пробе):** все 36 кадров ветки уходят из октавы (|eT| 0…−158 ¢ → ok/small); primary 1:33 5→1 (4 tol-кадра), 1:20/2:01/2:10 primary без tol-кадров — там без изменений; срез 122→≈86 по счёту этой ветки (оценка «в лоб», не прогон).')
A('- **Риск/оговорки:** ровно эта логика («самый глубокий минимум») опасна на рыке/бридже — без допуска уезжает на субгармонику вниз (комментарий `:226-233`); нужен обязательный регресс на A-корпусе/A-15 и BTH-окнах до любого GO; возможны обратные (down) эффекты. Без правок — только предложение.')
A('')
A('**Кандидат 2 — гейт уверенности для кадров `depth_conf_fail` (14/122 среза = 11.5%; 0 primary).**')
A('- **Место:** `src/sandbox702/upcoming-notes.ts:214` (`maxDepth = opts.maxDepth ?? 0.8`); в движке уже есть константа уверенности `DEPTH_MAX = 0.5` (`src/sandbox702/pitch/subharmonic-lift.ts:94`).')
A('- **Суть:** не выпускать октавное решение (или не отдавать кадр) при `depth > 0.5` — переиспользовать существующую константу, без новых чисел.')
A('- **Ожидание:** минус 14 up-кадров в срезах (1:27 7, 1:33 5, 1:20 1, 2:10 1), primary не меняется (там depth_conf_fail нет).')
A('- **Риск:** затрагивает покрытие/сегментацию в шумных участках (кадры depth 0.5–0.8 сейчас участвуют в нотах); нужен A-15/BTH-регресс и слово OWNER.')
A('')
A('**FINDING (без чистого рычага):** `onset_tail` (60/122 среза = 49.2%, 4/12 primary; 59/60 — на границах нот эталона) и `octave_2tau_other` (12/122 = 9.8%, 4/12 primary — все на 2:01) — **готового минимального рычага в существующих опциях нет**: ни одна опция не меняет кадры на границе нот, а 2tau_other не чинится ни `tolerance:0`, ни `preferHarmonicOctave:false`. Для onset-семейства нужен отдельный дизайн (напр., onset-guard по соседям — меняет сегментацию; не в этом разборе) и отдельное решение; 2tau_other — сигнальная неоднозначность, кандидат не выделяется.')
A('')
A('## 7. Артефакты')
A(f"- **JSON:** `team-m/reports/bug-profiles/bth-full-2026-12-17/upper-branches/UPPER-BRANCHES-2026-12-17.json` SHA `{sha(os.path.join(HERE,'UPPER-BRANCHES-2026-12-17.json'))}` (полные runs, flags, sources, lever_arms, code_refs).")
A(f"- **Probe 2:10:** `upper-branches/upper_probe_runner.mjs` SHA `{sha(os.path.join(HERE,'upper_probe_runner.mjs'))}`; `upper-branches/out/BTH-2M10/{{frames.ndjson,raw-rows.json,stab-rows.json,call-meta.json}}`; анализ-скрипт `upper-branches/upper_branches_analyze.py` SHA `{sha(os.path.join(HERE,'upper_branches_analyze.py'))}`; сборка отчёта `upper-branches/make_upper_report.py`.")
A('- **Read-only:** `src/` не тронут (porcelain 82; tree before==after в probe); golden/§4/подписанные A-артефакты не тронуты; новых порогов/правок кода нет; в буфер/Downloads/CEO-пакет не клалось.')
A('')
A('— 006 · 2026-12-17 · UPPER-BRANCHES (read-only; baseline restored).')
md = os.path.join(HERE, 'UPPER-BRANCHES-2026-12-17.md')
open(md, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('WROTE', md, sha(md))
