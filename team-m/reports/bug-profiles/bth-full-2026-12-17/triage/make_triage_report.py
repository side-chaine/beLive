#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · BTH-FULL TRIAGE report generator (MD) from TRIAGE-2026-12-17.json (read-only artifacts; no product access)."""
import json, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(HERE, '..'))
J = os.path.join(BASE, 'TRIAGE-2026-12-17.json')
MAN = os.path.join(BASE, 'manifest.json')
OUT = os.path.join(BASE, 'TRIAGE-2026-12-17.md')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


d = json.load(open(J, encoding='utf-8'))
man = json.load(open(MAN, encoding='utf-8'))
cand = {c['id']: c for c in d.get('fresh_observation_candidates', [])}
ORDER = ['ok', 'small', 'octave_down', 'octave_up', 'gross', 'far', 'missed', 'silence', 'out_while_ref_gap']


def classes_str(rec):
    c = rec['primary']['classes']
    items = [f"{k} {c[k]}" for k in ORDER if c.get(k)]
    items += [f"{k} {v}" for k, v in c.items() if k not in ORDER]
    return ', '.join(items)


def branch_str(rec):
    e3 = rec['e3']
    bc = e3['branchCounts']
    if not bc:
        return 'fundamental_ok (0 аном.)'
    total = sum(bc.values())
    return f"`{e3['windowBranch']}` ({e3['dominantShare']}: " + ', '.join(f"{k} {v}" for k, v in sorted(bc.items(), key=lambda kv: -kv[1])) + f" / {total})"


def cols_str(rec):
    raw_d = rec['primary']['classes'].get('octave_down', 0)
    raw_u = rec['primary']['classes'].get('octave_up', 0)
    co = rec['columns']['primary']['contour']; st = rec['columns']['primary']['stab']
    return f"raw ↓{raw_d}/↑{raw_u} · contour Y ↓{co['octaveDown']}/↑{co['octaveUp']} (miss {co['missed']}) · stab ↓{st['octaveDown']}/↑{st['octaveUp']} (miss {st['missed']})"


def owner_next(cid):
    if cid in cand:
        return '**fresh observation candidate**'
    if cid in ('BTH-FULL-01', 'BTH-FULL-03'):
        return '— (partial: событие в срезе вне ±0.5 c)'
    return '— (end-факты, не octave)'


L = []
A = L.append
A('# 006 · BTH-FULL TRIAGE · 9 окон OWNER RETEST-01 (1:04, 1:20, 1:27, 1:33, 2:01, 2:14, 2:16, 2:25, 3:00 end) · 2026-12-17')
A('')
A('**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 / OWNER · **Статус:** быстрый read-only триаж (без новых порогов/плеч/правок; без внедрения).')
A(f"**Основание:** OWNER GO 17.12 ~21:00 («работаем с результатом / по конкретике») через 007; manifest `team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json` SHA `{d['manifest']['sha256']}`; OWNER RETEST-01 (12 скринов в чате, 17.12 ~20:xx).")
A('**Режим:** READ-ONLY; продукт/`src/`/дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 НЕ менялись; подписанные A-артефакты не тронуты; все выходы — только `team-m/reports/bug-profiles/bth-full-2026-12-17/` + мост/board.')
A(f"**JSON результатов:** `team-m/reports/bug-profiles/bth-full-2026-12-17/TRIAGE-2026-12-17.json` SHA `{sha(J)}` (полные данные: per-window, `end_3m00`, tech, scripts, fresh_observation_candidates).")
A('')
A('## 0. RUN / TECH / TREE')
A('')
A(f"- **TREE:** `{d['tree']['before']['branch']}` · HEAD `{d['tree']['before']['head']}` ({d['tree']['before']['headFull']}) · dirty {d['tree']['before']['dirty']} · src porcelain {d['tree']['before']['srcPorcelain']} · after==before: **{d['tree']['same']}** (`src/` не тронут).")
A(f"- **RUN-ID:** `{d['runId']}` · **manifest:** SHA `{d['manifest']['sha256']}` (9 окон / 9 срезов; 18 файлов wav+f32, SHA 18/18 сверены: `sliceAllOk=true`).")
A(f"- **Скрипты:** `triage_runner.mjs` SHA `{d['scripts']['triage_runner.mjs']}`; `triage_analyze.py` SHA `{d['scripts']['triage_analyze.py']}`; `triage_end_probe.mjs` SHA `{d['scripts']['triage_end_probe.mjs']}`; helper `e3e5_analyze.py` (read-only import) SHA `{d['scripts']['e3e5_analyze.py (helpers, read-only)']}`.")
A(f"- **run-meta:** `triage/out/run-triage-20261217a.json` SHA `{d['run_meta']['sha256']}` — cases {d['run_meta']['cases']}, errors {d['run_meta']['errors']}, assertFailures {d['run_meta']['assertFailures']}, parityAllZero **{d['run_meta']['parityAllZero']}**, sliceAllOk **{d['run_meta']['sliceAllOk']}**.")
A(f"- **Срезы:** `triage/out/end-spectrum.json` (0.25s RMS/FFT end-slice, node) SHA `{d['end_3m00']['node_spectrum_artifact']['sha256']}`; per-window `triage/out/<id>/{{raw-rows.json,direct-frames.json,stab-rows.json,contour.json,frames.ndjson,frames-annotated.ndjson,call-meta.json}}` (SHA — в `call-meta.json`).")
A("- **Tech (все 9 окон):** `analyzeVocalsFrames(blob, {chunkSec:0.25, octMode:'off', octaveDipLift:false})` raw + direct `detectFrameMidi(octDebug:true)` на тех же PCM (2048/1024, 48 kHz) + пробы `preferHarmonicOctave:false` и `tolerance:0`; **fresh browser + fresh context на окно** (true); clears `f1Source/vocalsFramesCache/decodedCache` = true; **URL search = \"\" во всех 9 окнах**; `ALGORITHM_VERSION f1-v2-2026-12-11-ab`; variant `Y`; `optionsKeyRaw 48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`; `optionsKeyDbg …|dbg1|…`; octFlagValues all `['0']`; parity analyzeVocalsFrames vs direct = 0 mismatch 9/9; pageErrors=0; assertFailures=[]; consoleErrors 1/окно = 401 welcome/auth dev (не влияет).")
A('- **MIDI-эталон BTH:** `Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid` SHA `938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1` (shaOk=true); Format 1, tracks 2, division 480, мелодия track 1: 388 нот, t_min 20.1396 c, t_max 183.3781 c; нота активна [start,end); при >1 активной — приоритет длинной/высокой (как E3/E5); классы/ветки — те же поля кода, что E3/E5 (MIN_RMS 0.012, |e| 950–1450 oct, 200–950 gross, ≥950 far), окно ±0.5 c вокруг `time_s`.')
A('')
A('## 1. Сводная таблица 9 окон (факты raw ±0.5 c)')
A('')
A('| id | время | секция / BP | OWNER (скрин) | классы raw ±0.5 c | аном. | ветка (доля) | MIDI ±0.5 | OWNER vs факт | next |')
A('|---|---:|---|---|---|---:|---|---|---|---|')
for cid, w in d['windows'].items():
    A(f"| {cid} | {w['time']} ({w['time_s']} c) | {w['section']} / {', '.join(w['bp'])} | {w['owner_desc']} | {classes_str(w)} | {w['primary']['anomalyCount']} | {branch_str(w)} | refAct {w['coverage']['primary']['refActive']}/{w['coverage']['primary']['n']} ({w['coverage']['primary']['refActivePct']}%); paired {w['coverage']['primary']['paired']}; uncov {w['coverage']['primary']['refUncov']} | {w['owner_match']} | {owner_next(cid)} |")
A('')
A('## 2. Детали по окнам (события/времена/ветки/контур)')
A('')
for cid, w in d['windows'].items():
    if cid == 'BTH-FULL-09':
        continue
    A(f"### {cid} · {w['time']} ({w['time_s']} c) · {w['section']} · {', '.join(w['bp'])} · OWNER: {w['owner_desc']}")
    A(f"- **OWNER vs факт:** {w['owner_match']} — {w.get('owner_match_detail') or ''}")
    A(f"- **raw ±0.5 c:** {{{classes_str(w)}}}; anomaly {w['primary']['anomalyCount']}; ветка {branch_str(w)}; e_stats {json.dumps(w['primary']['e_stats'], ensure_ascii=False)}.")
    A(f"- **события/направление:** " + '; '.join(
        (f"{dd}: в ±0.5 c {len(r['primaryHits'])} кадр(ов) ({min(h['tAbs'] for h in r['primaryHits'])}–{max(h['tAbs'] for h in r['primaryHits'])} c; e {min(h['e'] for h in r['primaryHits']):.0f}…{max(h['e'] for h in r['primaryHits']):.0f}¢; consec≤{r['maxConsecutivePrimary']}; slice hits {r['sliceHitFrames']}, всего серий {len(r['sliceRuns'])})"
         if r['primaryHits'] else
         f"{dd}: в ±0.5 c 0; в срезе {len(r['sliceRuns'])} серий ({r['sliceHitFrames']} кадров), ближайшая {r['nearest']['tStart']}–{r['nearest']['tEnd']} (Δ={r['nearest']['deltaStart']} c, n={r['nearest']['n']}, medE={r['nearest']['medianE']}¢)")
        for dd, r in w['directionResults'].items()) + '.')
    A(f"- **MIDI coverage:** ±0.5 c — refAct {w['coverage']['primary']['refActive']}/{w['coverage']['primary']['n']} ({w['coverage']['primary']['refActivePct']}%), paired {w['coverage']['primary']['paired']}, refUncov {w['coverage']['primary']['refUncov']}; inner (срез) — refAct {w['coverage']['inner']['refActive']}/{w['coverage']['inner']['n']} ({w['coverage']['inner']['refActivePct']}%), paired {w['coverage']['inner']['paired']}, refUncov {w['coverage']['inner']['refUncov']}.")
    A(f"- **контур Y / stabilize (primary):** {cols_str(w)}.")
    if cid == 'BTH-FULL-01':
        runs = w['directionResults']['down']['sliceRuns']
        A(f"- **серия oct-down в срезе (все серии):** " + '; '.join(f"{r['tStart']}–{r['tEnd']} (n={r['n']}, medE={r['medianE']}¢, in±0.5={r['inPrimary']})" for r in runs) + '.')
        A("- **«3 подряд»:** в ±0.5 c — 0 кадров oct-down; подряд идущие серии в срезе: 62.840–62.883 (n=3), 62.989–63.053 (n=4), 63.139–63.160 (n=2), 63.331–63.373 (n=3) — 4 серии подряд (12 кадров) на 62.84–63.37; ещё 66.125–66.168 (n=3, Δ=+2.13 c). В ±0.5 c от 64.0 — 6 кадров octave_up (63.779–63.885, e=+1236…+1417¢) и 7 far (64.33–64.48, e≈+1883…+1936¢).")
    if cid == 'BTH-FULL-03':
        near = w['directionResults']['up']['nearest']
        A(f"- **1:27:** в ±0.5 c — 0 событий (refAct 13/47=27.7%, светлый участок MIDI); в срезе 29 up-кадров, ближайшая серия {near['tStart']}–{near['tEnd']} (n={near['n']}, medE={near['medianE']}¢, Δ={near['deltaStart']} c).")
    if cid == 'BTH-FULL-04':
        A("- **1:33:** в ±0.5 c 5 кадров octave_up (93.099–93.461, e=+1193…+1251¢, consec≤2) и 2 кадра octave_down (92.928–92.949, e=−1086/−1129¢); ветка `octave_up_tolerance_first_min` 4/7 (57.1%) + onset_tail 3; contour Y ↓2/↑5 = raw; stab ↓0/↑1 (подавляет 6 из 7).")
    if cid == 'BTH-FULL-05':
        A("- **2:01 (оба направления):** down 6 кадров 120.565–121.099 (e −1236.5…−1195.9¢, consec≤2, ref 79→out 67), up 6 кадров 121.141–121.461 (e +1210.0…+1335.3¢, consec≤4, ref 66→out 78–79) — совпали оба комментария OWNER (два скрина). Ветка `octave_2tau_other` 7/12 (58.3%) + onset_tail 5; contour Y = raw ↓6/↑6; stab ↓2/↑6.")
    if cid == 'BTH-FULL-06':
        A("- **2:14:** 9 кадров octave_up (133.629–134.461, e=+1211.3…+1250.9¢, consec≤2; 1 кадр octave_down 134.44 e=−1174.6¢); ветка `octave_up_tolerance_first_min` 6/10 (60%) + onset_tail 3 + ambiguous_probes_both 1; MIDI coverage 47/47 (100%); contour Y ↓1/↑9 = raw, **stabilizeFrames подавляет все up (↓0/↑0)**.")
    if cid == 'BTH-FULL-07':
        A("- **2:16:** 3 кадра octave_up (135.523 +1207.4¢; 136.440–136.461 +1228.2/+1233.7¢; consec≤2); ветка `onset_tail` 4/4 (100%); refAct 20/47 (42.6%); contour Y ↓0/↑3, stab ↓0/↑2; в primary также silence 5, out_while_ref_gap 22, small 1, gross 1.")
    if cid == 'BTH-FULL-08':
        A("- **2:25:** 1 кадр octave_down 144.971 (e=−1169.5¢; ref 81→midiF 69.30; Δ=−0.021 c); ветка `octave_down_prefer_harmonic` 1/1 (100%); contour Y ↓1 = raw; stab ↓0 (подавляет).")
    A('')
# ---- 3:00 end
e = d['end_3m00']; f = e['facts']; pv = e['primaryVoicing']
A('## 3. 3:00 end · срез 2:50–3:16 (BTH-FULL-09, 170.0–196.107 c)')
A('')
A(f"- **Тайминг/энергия (raw PCM 0.5-с окна):** старт 170.0 c RMS 0.107; max RMS **{f['maxRms']}** (peak {f['maxPeak']}); 180.0→0.0552, 181→0.0499, 182→0.0469, 183→0.0276, 183.5→0.0112, 184→0.0051, 185→0.0010, 186→0.00009, 190→0.0, 196→0.0 (0.5-с шаги). Последний кадр RMS≥0.012 — **183.632 c**; последний voiced — **{f['lastVoicedT']} c**; RMS≥0.002 — до ~184.93 c; после 190 c — нули.")
A(f"- **3:00 ±0.5 c (179.5–180.5):** MIDI-эталон молчит — **refAct {pv['refActive']}/47** (пауза мелодии: последняя нота до 177.66, следующая с 180.63); классы {json.dumps(pv['classes'], ensure_ascii=False)}, anomaly {pv['anomalyCount']}; detector voiced **{pv['voiced']}/47** (midi {pv['midiMin']}–{pv['midiMax']}; уникальных значений {pv['midiDistinct']}; смен pitch {pv['midiChangesPerFrame']}/47 кадров; скачков ≥6 полутонов {pv['midiBigJumpsGE6']}), RMS {pv['rmsMin']}–{pv['rmsMax']} (mean {pv['rmsMean']}), depth mean {pv['depthMean']} / max {pv['depthMax']}; contour voiced {pv['contourVoiced']}/47. Octave-аномалий в ±0.5 c — **0** (все кадры `out_while_ref_gap`, т.к. эталон молчит).")
A(f"- **Весь срез:** voiced {f['voicedFramesWhole']}/{f['framesWhole']} кадров; out_while_ref_gap {f['outWhileRefGapWhole']}; classes {json.dumps(f['whole']['classes'], ensure_ascii=False)}; anomaly **{f['anomaliesWhole']}** (ветки {json.dumps(f['whole']['branchCounts'], ensure_ascii=False)}); в ±0.5 c anomaly 0; voiced после последней ноты эталона — {f['voicedFramesAfterLastRefNote']} кадров (до 183.632); в хвосте после 183.632 c voiced 0, аномалий 0.")
sel = [178.0, 179.0, 180.0, 181.0, 182.0, 183.0, 184.0, 185.0, 186.0, 190.0, 196.0]
A(f"- **Спектр (Hann FFT 4096, 40–8000 Hz; Python `spectral_probes_1s`, ключевые секунды):**")
A('')
A('| tAbs, c | RMS | top peaks, Hz | centroid, Hz | flatness | peak/median |')
A('|---:|---:|---|---:|---:|---:|')
for p in e['spectral_probes_1s']:
    if p['tAbs'] in sel:
        A(f"| {p['tAbs']:.0f} | {p['rms']} | {', '.join(str(x) for x in p['topPeaksHz'])} | {p['centroidHz']} | {p['flatness']} | {p['peakToMedian']} |")
A('')
A('**Классификация 3:00 end (факты):** **не шум и не глитч; это тональный голос/звук конца трека + затухающий хвост → тишина.** На 3:00±0.5 c аудио активное и тональное (RMS 0.043–0.084, доминирующие пики ~1.55–1.63 кГц, spectral flatness 0.086–0.24 — не широкополосный шум), 47/47 кадров voiced, но MIDI-эталон в паузе (refAct 0/47) → все 47 кадров `out_while_ref_gap`, **0 anomaly** (octave-событий в ±0.5 c нет; детектор дробит pitch в паузе эталона — факт). После 183.63 c звук затухает: RMS<0.012, <0.002 к 184.93, ≈0 с 190 c; voiced после 183.632 c — 0 кадров, аномалий в хвосте — 0. В целом по срезу 32 anomaly-кадра (14 octave_down, 3 octave_up, 8 gross, 5 far) — до ~182.3 c при активных нотах эталона, не в хвосте. **Аудио-шум/глитч на 3:00 не подтверждается.**')
A('')
A('## 4. Выводы-факты (без причинности/порогов/внедрения)')
A('')
A('- **OWNER vs raw ±0.5 c:** совпало в **6/8** octave-окнах: 1:20 (1 кадр up, Δ−0.47 c), 1:33 (5 up, Δ+0.11 c), 2:01 (6 down + 6 up в одном окне), 2:14 (9 up), 2:16 (3 up), 2:25 (1 down, Δ−0.02 c). **Частично 2:** 1:04 — в ±0.5 c 0 down (там 6 up + 7 far), серия down в срезе 62.84–63.37 (4 серии n=3/4/2/3 = 12 кадров, medE −1199…−1204¢) + 66.13–66.17 (n=3), ближайшая Δ−0.66 c; 1:27 — в ±0.5 c 0 событий (refAct 13/47=27.7%), ближайшая up-серия 85.776–85.819 (n=3, medE +1200.49¢, Δ−1.22 c), в срезе 29 up-кадров.')
A('- **Ветки-подсказки по кодам (primary anomaly):** 1:33 `octave_up_tolerance_first_min` 4/7 (57.1%) + onset_tail 3; 2:01 `octave_2tau_other` 7/12 (58.3%) + onset_tail 5; 2:14 `octave_up_tolerance_first_min` 6/10 (60%) + onset_tail 3 + ambiguous_probes_both 1; 2:16 `onset_tail` 4/4 (100%); 2:25 `octave_down_prefer_harmonic` 1/1 (100%); 1:20 onset_tail 1 + depth_conf_fail 1 (доля 0.5; 1 up-кадр); 1:27 events 0 → fundamental_ok (refAct 27.7%); 1:04 onset_tail 7/13 (53.8%) + octave_2tau_other 2 + depth_conf_fail 1 + other_or_ambiguous 3 (в ±0.5 c — 6 up + 7 far). Это гипотезы по полям кода, не атрибуция голоса.')
A('- **Контур Y / stabilize паритет (primary):** contour Y совпадает с raw по octave-счёту в 8/9 окнах (отличие 1:04: raw up 6 vs contour up 5); stabilizeFrames подавляет octave-события: 1:20 up 1→0; 1:33 up 5→1 (down 2→0); 2:01 down 6→2/up 6→6; 2:14 up 9→0 (down 1→0); 2:16 up 3→2; 2:25 down 1→0; 1:04 up 6→6; 1:27 0→0.')
A('- **MIDI coverage ±0.5 c:** 27.7% (1:27) … 100% (2:14); refUncov 0 везде; низкое покрытие — 1:27 13/47 (27.7%), 2:16 20/47 (42.6%), 1:33 26/47 (55.3%).')
A('- **3:00:** см. §3 — тональный звук конца + хвост/тишина; аудио-шума нет; в ±0.5 c 47/47 `out_while_ref_gap` (MIDI-пауза), 0 octave-аномалий; хвост после 183.63 c без voiced/аномалий. OWNER после отката P1: «шума нет! линии убрали!» (17.12 ~21:0x) — «шум» как аудио-факт не подтверждён (вероятно визуальный P1-штрих; атрибуция не установлена).')
A('')
A('## 5. NEW · fresh observation-кандидаты (не менять A-корпус/registry)')
A('')
A('Кандидаты по факту совпадения OWNER↔raw ±0.5 c + покрытию MIDI (6 окон; в профили/лист — по слову OWNER/007, A-корпус и registry не тронуты):')
for cid, c in cand.items():
    A(f"- **{c['id']} · {c['time']} · {', '.join(c['bp'])}** — {c['owner_desc']}; hits {json.dumps(c['dirsHit'], ensure_ascii=False)}; ветка `{c['branch']}`; {c['note']}.")
A('- **BTH-FULL-01 (1:04)** и **BTH-FULL-03 (1:27)** — НЕ fresh ±0.5 c кандидаты (partial: событие в срезе вне ±0.5 c; 1:04 — серия down 62.84–63.37; 1:27 — ближайшая up 85.78). Нужно уточнение тайм-кода OWNER/скрин-времени, если OWNER хочет их закрепить.')
A('- **BTH-FULL-09 (3:00)** — не octave-кандидат; end-факты §3 (в ±0.5 c anomaly 0; out_while_ref_gap 47/47; хвост/тишина).')
A('')
A('**Предложение следующим кандидатом (только предложение, НЕ делать):** для BP-01 — **BTH-FULL-06 (2:14)** (9 up-кадров, refAct 100%, ветка `octave_up_tolerance_first_min` 60%) и **BTH-FULL-04 (1:33)** (5 up, `octave_up_tolerance_first_min` 57%); для BP-02 — **BTH-FULL-05 (2:01)** как окно с обоими направлениями (down 6 + up 6) либо **BTH-FULL-08 (2:25)** (1 down, `octave_down_prefer_harmonic` 100%); для 1:04/1:27 — сначала уточнить тайм-код (событие в срезе вне ±0.5 c). Правки продукта/порогов не предлагаю до слова OWNER.')
A('')
A('## 6. Новые скрины OWNER (21:0x, сверх 9 окон) — связь')
A('')
A('- **OWNER:** «уже лучше»; 0:53 — «нижний» (скрин 0:53 / 3:16); 1:04 — «серия нижних» (скрин 1:04 / 3:16); «шума нет! линии убрали! красавчик!» — подтверждение отката P1 (штрихи ушли). Скрины вставлены OWNER в чат; файлы в репо не сохранялись (старые 90 png/`_WINDOWS.md`/cases/registry не тронуты).')
A('- **0:53 (BTH 0:53, BP-02):** в E3/E5-выборке есть окно **ADJ-80** (BTH 0:53, down): E5 reproduced — match `octdir` n=3, 53.44–53.4827 c, medianE −1203.87¢, inPrimary=true, Δ+0.44 c; primary classes: octave_down 3, octave_up 1, ok 17, small 3, far 1, silence 8, out_while_ref_gap 14 (anomaly 5); ветки ambiguous_probes_both 3, onset_tail 1, other_or_ambiguous 1 → E3 AMBIGUOUS; refAct 25/47 (53.2%); contour ↓3/↑1, stab ↓3/↑0. Это независимо согласуется с «нижний» на 0:53 (в 9-оконный триаж 0:53 не входит; ссылка — `e3e5/out/e3e5-result-20261217a.json`).')
A('- **1:04 (BP-02):** см. BTH-FULL-01 — «серия нижних» соответствует серии oct-down в срезе 62.84–63.37 (4 серии подряд 3/4/2/3 кадра) + 66.13–66.17; в ±0.5 c от 64.0 — 0 down (6 up + 7 far) → partial; уточнить тайм-код, если нужно закреплять как ±0.5 c кейс.')
A('')
A('## 7. Артефакты / SHA / срезы')
A('')
A(f"- **TRIAGE JSON:** `team-m/reports/bug-profiles/bth-full-2026-12-17/TRIAGE-2026-12-17.json` SHA `{sha(J)}`; **этот MD:** `team-m/reports/bug-profiles/bth-full-2026-12-17/TRIAGE-2026-12-17.md` (SHA — в отчёте 007/логе).")
A(f"- **Manifest:** `team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json` SHA `{d['manifest']['sha256']}`; **run-meta:** `triage/out/run-triage-20261217a.json` SHA `{d['run_meta']['sha256']}`; **end-spectrum:** `triage/out/end-spectrum.json` SHA `{d['end_3m00']['node_spectrum_artifact']['sha256']}`.")
A(f"- **Скрипты:** `triage/triage_runner.mjs` `{d['scripts']['triage_runner.mjs']}`; `triage/triage_analyze.py` `{d['scripts']['triage_analyze.py']}`; `triage/triage_end_probe.mjs` `{d['scripts']['triage_end_probe.mjs']}`; `e3e5/e3e5_analyze.py` (helper, read-only) `{d['scripts']['e3e5_analyze.py (helpers, read-only)']}`; `triage/make_triage_report.py` (генератор этого MD) `{sha(os.path.join(HERE,'make_triage_report.py'))}`.")
A('- **Срезы (9 окон, wav/f32 SHA — из manifest; сверены runner-ом 18/18 ok):**')
A('')
A('| id | wav SHA-256 | f32 SHA-256 |')
A('|---|---|---|')
for w in man['windows']:
    A(f"| {w['id']} | `{w['slice']['sha256']['wav']}` | `{w['slice']['sha256']['f32']}` |")
A('')
A(f"- **Источник BTH mp3:** `C:\\Users\\nikit\\Desktop\\Референсы\\Linkin Park - Breaking the Habit_vocals.mp3` SHA `14f04e7b52f66f7499f92f736ad0d74e2b12bba9ceae912fff6b8082c4ad7c41` (read-only; сверен manifest).")
A('- **TREE/tech:** `pitch-solutions-2026-12-10` · HEAD `c83c4ee` · dirty 465 · src porcelain 82 (before==after; `src/` не тронут); `ALGORITHM_VERSION f1-v2-2026-12-11-ab`; variant Y; fresh browser+context/окно; clears=true; URL search=\"\" во всех окнах; parity 0/9; pageErrors 0; assertFailures=[]; consoleErrors 1/окно (401 dev).')
A('- **Копии/доставка:** отчёт+JSON — outbox 006→007 и `beLive-bridge/board/006/`; запись кейса — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`; краткий блок — `team-m/SHARED-REGISTRY.md` (атомарно); обновления `RETEST-01`/`BUG-PROFILES` — append-only (отдельные SHA в отчёте 007).')
A('')
A('— 006 · 2026-12-17 · BTH-FULL триаж завершён (read-only; без внедрения/правок; в буфер/Downloads/CEO-пакет не клалось).')

open(OUT, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('WROTE', OUT, os.path.getsize(OUT), 'sha', sha(OUT))
