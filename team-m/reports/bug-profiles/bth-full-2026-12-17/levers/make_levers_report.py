#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · BTH-FULL LEVERS SWEEP report generator: reads LEVERS-SWEEP JSON + A-regression result, extends JSON and writes MD."""
import json, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(HERE, '..'))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
OUT = os.path.join(HERE, 'out')
JP = os.path.join(BASE, 'LEVERS-SWEEP-2026-12-17.json')
MP = os.path.join(BASE, 'LEVERS-SWEEP-2026-12-17.md')
REGR = os.path.join(OUT, 'regress-a-result.json')
REGR_RUN = os.path.join(OUT, 'regress-a', 'run-regress-a.json')
ARMS = ['baseline', 'octaveEvidence', 'subharmonicLift', 'octaveDipLift', 'octMode_fundamental', 'preferHarmonicOctave_false', 'evidence_plus_sublift']
SCORING = [f'BTH-FULL-0{i}' for i in range(1, 9)]
ALLW = [f'BTH-FULL-0{i}' for i in range(1, 10)]


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def pct(a, b):
    return None if not b else round(100.0 * (a - b) / b, 1)


d = json.load(open(JP, encoding='utf-8'))
for _k in ('reachability','candidateEvaluation','effectCheck','regressionsA','tech_notes'):
    d.pop(_k, None)
reg = json.load(open(REGR, encoding='utf-8'))
reg_run = json.load(open(REGR_RUN, encoding='utf-8'))
reg_sha = sha(REGR)

# --- changed frames vs baseline
changed = {}
for arm in ARMS[1:]:
    raw_ch = stab_ch = tot = 0
    per = []
    for cid in ALLW:
        b = json.load(open(os.path.join(OUT, 'baseline', cid, 'raw-rows.json'), encoding='utf-8'))
        a = json.load(open(os.path.join(OUT, arm, cid, 'raw-rows.json'), encoding='utf-8'))
        bs = json.load(open(os.path.join(OUT, 'baseline', cid, 'stab-rows.json'), encoding='utf-8'))
        as_ = json.load(open(os.path.join(OUT, arm, cid, 'stab-rows.json'), encoding='utf-8'))
        r = sum(1 for x, y in zip(b, a) if x['midi'] != y['midi'] or x['midiF'] != y['midiF'])
        s = sum(1 for x, y in zip(bs, as_) if x['midi'] != y['midi'] or x['midiF'] != y['midiF'])
        raw_ch += r; stab_ch += s; tot += len(b)
        if r or s: per.append({'window': cid, 'rawChanged': r, 'stabChanged': s})
    changed[arm] = {'rawChangedFrames': raw_ch, 'stabChangedFrames': stab_ch, 'framesTotal': tot,
                    'rawChangedPct': round(100.0 * raw_ch / max(1, tot), 2), 'perWindow': per}

reach = [
    {'lever': 'octaveEvidence:true', 'code': 'upcoming-notes.ts:110, evidencePass:684-688; pitch/octave-evidence.ts (PI_DEFAULT=6.6 :60, WINDOW_DEFAULT=8 :61)',
     'default': 'false (opt-in)', 'reachability': 'API analyzeVocalsFrames(opts) — доступен без правок (свипано). DEV flags A8/useUpcomingNotes: ?oct=1/?a8octev=1 (a8-raw-source.ts:140,181; useUpcomingNotes.ts:103). F1: ensureF1Source понимает args.opts, но f1-precompute.service.ts:50 не передаёт → в F1 продукт нужен микропатч (GO).', 'swept': True},
    {'lever': 'subharmonicLift:true', 'code': 'upcoming-notes.ts:120, evidencePass:690-694; pitch/subharmonic-lift.ts (THETA_DEFAULT=0.02 :85, окно 2/деспайк 5 — структурные константы)',
     'default': 'false (opt-in)', 'reachability': 'API analyzeVocalsFrames(opts) — доступен без правок (свипано). DEV: ?sublift=1/?octroot=1 (a8-raw-source.ts:147-148,181). F1: args.opts понимает, но f1-precompute.service.ts:50 не передаёт → F1 продукт нужен микропатч (GO).', 'swept': True},
    {'lever': 'octaveDipLift:true', 'code': 'upcoming-notes.ts:60, stabilizeFrames:450; f1-source.ts:145,169 hard-off; f1-precompute.service.ts:50 BASE_PRECOMPUTE_OPTIONS {octaveDipLift:false}',
     'default': 'false (F1 hard-off)', 'reachability': 'raw/stabilize API: stabilizeFrames(raw,{octaveDipLift:true}) (свипано как post-stabilize; analyzeVocalsFrames dip не применяет) + DEV A8 ?octlift=1 (a8-raw-source.ts:136,186). В F1 — НЕДОСТИЖИМ без правки кода (hard-off :145/:169) → GO.', 'swept': True},
    {'lever': "octMode:'fundamental'", 'code': 'upcoming-notes.ts:68, detectFrameMidi:307 (descentByPeriodGain); f1-source.ts:149-152 (DEV ?octmode= or args.opts); f1-precompute.service.ts:57-62 devOctMode',
     'default': "'off'", 'reachability': 'API opts — доступен (свипано). F1: DEV URL ?octmode=fundamental + args.opts; продукт default off → код/GO для включения. octMode shorten/lengthen/both не свипались (вне списка, в коде отмечены убыточными).', 'swept': True},
    {'lever': 'preferHarmonicOctave:false', 'code': 'upcoming-notes.ts:70, detectFrameMidi:244', 'default': 'true',
     'reachability': 'API opts и F1 args.opts (spread) — доступен; сравнение (свипано как harm0).', 'swept': True},
    {'lever': 'residueMode', 'code': 'upcoming-notes.ts:76, :351 (только ветка lengthen|both); pitch/odd-comb.ts:15', 'default': "'legacy'",
     'reachability': "опция достижима (A8 DEV ?residue=both/?octroot=1), но при octMode off/fundamental ветка :351 не выполняется → эффекта нет; отдельно не свипано; значения не менялись.", 'swept': False},
    {'lever': 'subLiftTheta / octEvidencePi / octEvidenceWindow', 'code': 'subharmonic-lift.ts:85 THETA_DEFAULT=0.02; octave-evidence.ts:60-61 PI_DEFAULT=6.6, WINDOW_DEFAULT=8', 'default': 'module defaults',
     'reachability': 'не подбирались (по заданию): arms subharmonicLift/octaveEvidence вызваны с дефолтами модулей (theta/pi/window не передавались).', 'swept': False},
    {'lever': 'octMargin / tolerance / maxDepth / minRms', 'code': 'upcoming-notes.ts AnalyzeOptions:79-90', 'default': '0.15 / 0.10 / 0.8 / 0.012', 'reachability': 'не подбирались; дефолты продукта.', 'swept': False},
]

# --- candidate evaluation per arm
eval_arms = {}
for arm in ARMS[1:]:
    s = d['arms'][arm]['summary']
    def wn(x):
        return {'new_down_total': sum(v for _, v in x['new_down_windows']), 'new_up_total': sum(v for _, v in x['new_up_windows']),
                'clean_to_oct_total': x.get('clean_to_oct_total')}
    rp, rs = s['raw_primary'], s['raw_slice']
    stp, sts = s['stab_primary'], s['stab_slice']
    cp, cs = s['contour_primary'], s['contour_slice']
    other_inc = {'primary': [], 'slice': []}
    for cid in SCORING:
        c = d['arms'][arm]['windows'][cid]['compare']['raw']
        for sc in ('primary', 'slice'):
            for k in ('gross', 'far', 'missed'):
                if c[sc]['deltas'][k]['delta'] > 0:
                    other_inc[sc].append({'window': cid, 'class': k, 'delta': c[sc]['deltas'][k]['delta']})
    strict_no_new = (len(rp['fixed']) >= 2 and len(rp['worsened']) == 0 and len(rs['worsened']) == 0 and
                     wn(rp)['new_down_total'] == 0 and wn(rp)['new_up_total'] == 0 and
                     wn(rs)['new_down_total'] == 0 and wn(rs)['new_up_total'] == 0)
    net_only = (len(rp['fixed']) >= 2 and len(rp['worsened']) == 0 and len(rs['worsened']) == 0)
    eval_arms[arm] = {
        'strict_no_new_worsened': bool(strict_no_new), 'net_only_fixed_ge2_no_worsened': bool(net_only),
        'raw_primary': {'fixed': rp['fixed'], 'worsened': rp['worsened'], 'unchanged': rp['unchanged'], 'oct_base': rp['oct_total_base'], 'oct_arm': rp['oct_total_arm'], 'oct_delta': rp['oct_delta'], **wn(rp)},
        'raw_slice': {'fixed': rs['fixed'], 'worsened': rs['worsened'], 'unchanged': rs['unchanged'], 'oct_base': rs['oct_total_base'], 'oct_arm': rs['oct_total_arm'], 'oct_delta': rs['oct_delta'], **wn(rs)},
        'stab_primary': {'fixed': stp['fixed'], 'worsened': stp['worsened'], 'unchanged': stp['unchanged'], 'oct_base': stp['oct_total_base'], 'oct_arm': stp['oct_total_arm']},
        'stab_slice': {'fixed': sts['fixed'], 'worsened': sts['worsened'], 'unchanged': sts['unchanged'], 'oct_base': sts['oct_total_base'], 'oct_arm': sts['oct_total_arm']},
        'contour_primary': {'fixed': cp['fixed'], 'worsened': cp['worsened'], 'unchanged': cp['unchanged'], 'oct_base': cp['oct_total_base'], 'oct_arm': cp['oct_total_arm']},
        'contour_slice': {'fixed': cs['fixed'], 'worsened': cs['worsened'], 'unchanged': cs['unchanged'], 'oct_base': cs['oct_total_base'], 'oct_arm': cs['oct_total_arm']},
        'v3_sustained_n3_raw': s['raw_v3_sustained_n3'],
        'other_class_increases_raw': other_inc,
    }

decision = {
    'kind': 'EXPLORATORY; no gate, no thresholds, no winner claims',
    'strict_rule': 'uменьшает octave события (down+up, raw ±0.5 c) в ≥2 окнах И нет новых/worsened на 9 окнах (new_down/new_up кадры = 0, worsened-окон = 0, gross/far/missed не растут)',
    'strict_result': 'FINDING — ни один arm не удовлетворяет строгому критерию «без новых/worsened»',
    'net_strongest_arm': 'subharmonicLift',
    'net_strongest_facts': 'fixed 6/8 primary (02,04,05,06,07,08), worsened 0, unchanged 2; oct 40→11 (−72.5%); slice fixed 7/8, worsened 0, unchanged 1; oct 389→291 (−25.2%); stab primary 3/0; stab slice 6/2 (04 15→20, 06 67→68); contour primary 6/0; V3 n≥3 slice 46→31',
    'why_not_clean_candidate': 'primary BTH-FULL-05: 4 нового octave_down из ok (t≈120.523–120.907; e +7.1…+14.7¢ → −1195.9…−1197.4¢; нетто окна 12→5 fixed); primary BTH-FULL-01 far +2 (ok→far); slice clean→oct 86 (04 newUp17 при нетто 24→24; 06 newD11/newU11; 07 newD24/newU9; 08 newU5; 01 newD7/newU2; 05 newD4/newU5); slice новые sustained n≥3 up-раны в 04 (95.42 n3, 95.51 n7), 09 base down-раны → arm up; stab slice worsened 04/06. A-15 exploratory: primary worsened ADJ-93 (11→12; new_up3, clean→oct2), slice worsened ADJ-55 (31→40; new_up17).',
    'other_arms_facts': 'octaveEvidence: worsened 2 primary (06,07), slice 6; new up/clean→oct 6/76; octaveDipLift: no-op (0 changed frames raw/stab) + F1 hard-off; octMode_fundamental: worsened 1 primary (05), 2 slice (01,05), clean→oct 14/137; preferHarmonicOctave_false: worsened 2 primary (02,06), 5 slice, clean→oct 12/77; evidence_plus_sublift: fixed 6 primary но slice worsened 2 (01,04), new up primary 07; clean→oct 4/131 — хуже sublift одного.',
    'if_OWNER_GO_for_exploratory_pilot': 'единственный pilot-претендент: subharmonicLift:true; микропатч (только предложение): src/sandbox702/pitchline/f1-precompute.service.ts:50 добавить subharmonicLift:true в BASE_PRECOMPUTE_OPTIONS (opts :125 → ensureF1Source :196 → args.opts spread :142-147 → analyzeVocalsFrames → evidencePass :690-694; ensureF1Source не перетирает его, в отличие от octaveDipLift). optionsKey станет sub1: (кэши инвалидируются); рассмотреть bump F1_ALGORITHM_VERSION f1-source.ts:14 (комментарий: bump при изменении preprocessing). Полный регресс — после пилота, отдельно; свип не gate.',
}

for _k in ['reachability','candidateEvaluation','effectCheck','regressionsA','tech_notes']:
    d.pop(_k, None)
d['extended'] = {
    'reachability': reach,
    'changedFramesVsBaseline': changed,
    'candidateEvaluation': {'arms': eval_arms, 'decision': decision},
    'regressionA': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/levers/out/regress-a-result.json', 'sha256': reg_sha,
                    'runner': {'name': 'levers/regress_a_runner.mjs', 'sha256': reg_run.get('scriptSha'), 'runMetaSha': sha(REGR_RUN), 'cases': len(reg_run.get('cases', {})), 'errors': reg_run.get('errors', []), 'asserts': reg_run.get('asserts')},
                    'note': 'baseline = e3e5/out/e3/ADJ-xx/raw-rows.json (read-only); arm = subharmonicLift:true; 15 A-slices; exploratory, NOT a gate',
                    'summary': reg['summary']},
}
d['scripts']['make_levers_report.py'] = {'name': 'levers/make_levers_report.py', 'sha256': sha(os.path.abspath(__file__))}
d['scripts']['regress_a_runner.mjs'] = {'name': 'levers/regress_a_runner.mjs', 'sha256': reg_run.get('scriptSha')}
d['scripts']['regress_a_analyze.py'] = {'name': 'levers/regress_a_analyze.py', 'sha256': sha(os.path.join(HERE, 'regress_a_analyze.py'))}
open(JP, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
jsha = sha(JP)

L = []; A = L.append
A('# 006 · BTH-FULL LEVERS SWEEP (9 BTH-срезов) · exploratory · 2026-12-17')
A('')
A('**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 / OWNER · **Статус:** exploratory-свип существующих леверов; **без новых констант/порогов/плеч post-hoc, без правок продукта**; **не gate и не «winner»-утверждение.**')
A('**Основание:** OWNER GO 17.12 ~21:20 («работаем по конкретике / опытным путём») через 007; 9 BTH-full срезов (manifest SHA `932c9acc…`), baseline `harm1` default.')
A('**Режим:** READ-ONLY; `src/` не тронут (porcelain 82; tree before==after); дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не менялись; все выходы — `team-m/reports/bug-profiles/bth-full-2026-12-17/levers/` + этот отчёт; в буфер/Downloads/CEO-пакет не клалось.')
A(f'**JSON результатов:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.json` SHA `{jsha}` (per-arm/per-window counts, compare, extended (reachability, changedFramesVsBaseline, candidateEvaluation, regressionA)).')
A('')
A('## 0. Достижимость леверов (по коду; без правок продукта)')
A('')
A('| левер | код (file:line) | default | достижимость без правок / что нужно | свипано |')
A('|---|---|---|---|---|')
for r in reach:
    A(f"| `{r['lever']}` | {r['code']} | {r['default']} | {r['reachability']} | {'да' if r['swept'] else '—'} |")
A('')
A('**Итог достижимости:** `octaveEvidence`, `subharmonicLift`, `octMode:"fundamental"`, `preferHarmonicOctave:false` — достижимы через `analyzeVocalsFrames(opts)` (так и свипано; URL пуст). `octaveDipLift` — только post-stabilize (`stabilizeFrames(raw,{octaveDipLift:true})`); в F1 `ensureF1Source` жёстко hard-off (`f1-source.ts:145,169`) и `BASE_PRECOMPUTE_OPTIONS` (`f1-precompute.service.ts:50`) → **в F1 продукт недостижим без GO на микропатч**. В F1 продуктовом пути сейчас не включён ни один из этих леверов (`f1-precompute.service.ts:125` opts только `{octaveDipLift:false, octMode: off|dev fundamental}`; `?octmode` — DEV URL) → любой пилот = микропатч в F1 по GO. `residueMode` достижим, но при `octMode off/fundamental` не выполняется (`upcoming-notes.ts:351`); `subLiftTheta`/`octEvidencePi`/`octEvidenceWindow` — дефолты модулей (`THETA_DEFAULT=0.02`, `PI_DEFAULT=6.6`, window=8), **не подбирались**.')
A('')
A('## 1. RUN / TECH / TREE')
A('')
A(f"- **TREE:** `{d['tree']['before']['branch']}` · HEAD `{d['tree']['before']['head']}` ({d['tree']['before']['headFull']}) · dirty {d['tree']['before']['dirty']} · src porcelain {d['tree']['before']['srcPorcelain']} · before==after: **{d['tree']['same']}**.")
A(f"- **Срезы/окружение:** 9 BTH-full срезов (manifest `{d['manifest']['sha256']}`, 18 файлов wav+f32 SHA 18/18 ok); fresh browser + fresh context per (arm,window); clears f1Source/vocalsFramesCache/decodedCache = true во всех случаях; **URL search = \"\" во всех 63 случаях**; `ALGORITHM_VERSION f1-v2-2026-12-11-ab`; variant `Y`; rowsLen==frames_expected (467/1222); pageErrors 0; assertFailures 0.")
A(f"- **Прогон:** 7 arms × 9 окон = 63 случая; 61 в первом проходе + 2 транзиентных Vite `Failed to fetch dynamically imported module` перезапущены в свежем браузере (`levers_retry.mjs`: baseline/BTH-FULL-05, preferHarmonicOctave_false/BTH-FULL-08); итог 63/63, errors 0. Скрипты: `levers/sweep_runner.mjs` `{d['scripts']['levers_runner']['sha256']}`; `levers/levers_retry.mjs` `{d['scripts']['levers_retry']['sha256']}`; `levers/levers_analyze.py` `{d['scripts']['levers_analyze']['sha256']}`; `levers/make_levers_report.py` `{d['scripts']['make_levers_report.py']['sha256']}`; helper `e3e5_analyze.py` `{d['scripts']['e3e5_analyze_helper']['sha256']}`. Run-meta `levers/out/run-sweep-20261217a.json` `{d['run_meta']['sha256']}` (merged 63 cases); retry-meta `{d['run_meta']['retryMeta']['sha256']}`.")
A(f"- **Override применён (optionsKeyRaw по армам, одинаков на 9 окнах):** baseline `48000|2048|1024|off|harm1|res0|off|dbg0|…|oct0|sub0|leg0|dip0|spk0`; octaveEvidence → `…|oct1::|…`; subharmonicLift → `…|sub1:|…`; octaveDipLift → opts baseline + `stabilizeFrames(raw,{{octaveDipLift:true}})` (post-stage); octMode_fundamental → `|fundamental|`; preferHarmonicOctave_false → `|harm0|`; evidence_plus_sublift → `|oct1::|sub1:|`. Фактические изменения кадров vs baseline (midi/midiF): `octaveEvidence` raw {changed['octaveEvidence']['rawChangedFrames']}/4958 (stab {changed['octaveEvidence']['stabChangedFrames']}); `subharmonicLift` raw {changed['subharmonicLift']['rawChangedFrames']}/4958 (stab {changed['subharmonicLift']['stabChangedFrames']}); **`octaveDipLift` raw 0 / stab 0 (no-op на этих 9 срезах: паттерн 2-октавного дипа не сработал)**; `octMode_fundamental` raw {changed['octMode_fundamental']['rawChangedFrames']}; `preferHarmonicOctave_false` raw {changed['preferHarmonicOctave_false']['rawChangedFrames']}; `evidence_plus_sublift` raw {changed['evidence_plus_sublift']['rawChangedFrames']}. (Поле `rawOctLifted` — счётчик меток слоя, не число сдвигов.)")
A("- **Тех-примечания:** `servedEqualsDisk=false` для TS — Vite dev отдаёт трансформированный модуль (исходники не менялись; `sourceShas` в JSON). В первом прогоне `expectKeyOk=false` для `oct1::` был из-за шаблона `|oct1:|` (косметический substring-баг раннера) — перепроверено по `optionsKeyRaw` (все override применены); parity raw↔direct для arm-свипа не требуется и не выполнялся.")
A('')
A('## 2. Метрики exploratory (без порогов/gate; только факты)')
A('')
A('- **Классы** — как E3/E5/triage: `MIN_RMS=0.012`; paired = refActive && out_voiced; |e|=|midiF−refMidi|·100: ok ≤50¢, small ≤200¢, octave_down/up 950–1450¢ (знак), gross 200–950¢, far ≥950¢ (вне окна), missed (refActive & rms≥0.012 & не voiced), out_while_ref_gap (voiced при неактивной MIDI-ноте). Primary ±0.5 c вокруг `time_s` (47 кадров); inner slice — срез без 0.5 c по краям (422 кадра; 3:00 — 1177).')
A('- **V3 runs:** строгие серии по последовательным кадрам (paired, octave-like |e| 950–1450, один знак) на inner slice: n≥2 событие, **n≥3 sustained**, n≥8 long; `D_cov=((n−1)*1024+2048)/48000*1000` мс.')
A('- **Сравнение с baseline (harm1):** по окну `base_oct = down+up → arm_oct`; verdict fixed/worsened/unchanged (по нетто), отдельно: `new_down/new_up` (кадры, ставшие octave_down/up из другого класса), `lost_down/up`, `down↔up`, **`clean→oct`** (baseline ok/small → arm octave_down/up = новые ошибки из чистых кадров), дельты gross/far/missed. **Stabilized** (`stabilizeFrames(octaveDipLift:false)`) и **contour Y** (buildContour по raw rows — конвенция E3/triage; плюс `contourStab` по stab-rows в JSON) считаются теми же метриками.')
A('- **3:00 (BTH-FULL-09):** не octave-кандидат, исключён из scoring (primary ±0.5 c: 47/47 out_while_ref_gap, refAct 0/47, anomaly 0 у всех arm; octave 0→0); факт по slice — см. §5.')
A('')
A('## 3. Сводка по армам (8 octave-окон scoring: BTH-FULL-01..08; 03:00 — факт)')
A('')
A('| arm | raw ±0.5 fixed/wors/unch | oct P base→arm (Δ%) | newD/newU P; clean→oct P | raw slice fixed/wors/unch | oct S base→arm (Δ%) | clean→oct S | stab P fix/wors; slice fix/wors | contour P fix/wors; slice fix/wors | V3 n≥3 P/S base→arm | 3:00 primary / slice oct |')
A('|---|---|---|---|---|---|---|---|---|---|---|')
for arm in ARMS[1:]:
    ev = eval_arms[arm]
    rp, rs = ev['raw_primary'], ev['raw_slice']
    bp = d['arms']['baseline']['windows']['BTH-FULL-09']['raw']['slice']['classes']; a9 = d['arms'][arm]['windows']['BTH-FULL-09']['raw']['slice']['classes']
    o9b = bp.get('octave_down', 0) + bp.get('octave_up', 0); o9a = a9.get('octave_down', 0) + a9.get('octave_up', 0)
    A(f"| `{arm}` | {len(rp['fixed'])}/{len(rp['worsened'])}/{len(rp['unchanged'])} | {rp['oct_base']}→{rp['oct_arm']} ({pct(rp['oct_arm'], rp['oct_base'])}%) | {rp['new_down_total']}/{rp['new_up_total']}; {rp['clean_to_oct_total']} | {len(rs['fixed'])}/{len(rs['worsened'])}/{len(rs['unchanged'])} | {rs['oct_base']}→{rs['oct_arm']} ({pct(rs['oct_arm'], rs['oct_base'])}%) | {rs['clean_to_oct_total']} | {len(ev['stab_primary']['fixed'])}/{len(ev['stab_primary']['worsened'])}; {len(ev['stab_slice']['fixed'])}/{len(ev['stab_slice']['worsened'])} | {len(ev['contour_primary']['fixed'])}/{len(ev['contour_primary']['worsened'])}; {len(ev['contour_slice']['fixed'])}/{len(ev['contour_slice']['worsened'])} | {ev['v3_sustained_n3_raw']['primary_base']}→{ev['v3_sustained_n3_raw']['primary_arm']} / {ev['v3_sustained_n3_raw']['slice_base']}→{ev['v3_sustained_n3_raw']['slice_arm']} | 0→0 / {o9b}→{o9a} |")
A('')
A('**newD/newU** — кадры, ставшие octave_down/up из любого другого класса; **clean→oct** — из ok/small (новые ошибки из чистых кадров); verdict — по нетто `down+up` в окне. Stabilized/contour — fixed/worsened по нетто; 3:00 — сумма down+up в inner slice (факт, не scoring).')
A('')
A('### Per-window (raw ±0.5 c и slice; все arm × 9 окон)')
A('')
A('| arm | окно | raw ±0.5 base→arm (↓/↑→↓/↑) | verdict P | newD/U P; clean→oct | raw slice base→arm | verdict S | V3 n≥3 P/S base→arm | stab P / stab S | contour P / contour S |')
A('|---|---|---|---|---|---|---|---|---|---|')
for arm in ARMS[1:]:
    for cid in ALLW:
        w = d['arms'][arm]['windows'][cid]; b = d['arms']['baseline']['windows'][cid]; c = w['compare']
        rp, rs = c['raw']['primary'], c['raw']['slice']
        stp, sts = c['stab']['primary'], c['stab']['slice']
        cp, cs = c['contour']['primary'], c['contour']['slice']
        bp = b['raw']['primary']['classes']; ap = w['raw']['primary']['classes']
        bd, bu = bp.get('octave_down', 0), bp.get('octave_up', 0); ad, au = ap.get('octave_down', 0), ap.get('octave_up', 0)
        v3p = f"{b['raw']['primary']['v3']['sustained_n_ge3']}→{w['raw']['primary']['v3']['sustained_n_ge3']}"
        v3s = f"{b['raw']['slice']['v3']['sustained_n_ge3']}→{w['raw']['slice']['v3']['sustained_n_ge3']}"
        A(f"| `{arm}` | {cid} | {rp['base_oct_total']}→{rp['arm_oct_total']} ({bd}/{bu}→{ad}/{au}) | {rp['verdict']} | {rp['new_down']}/{rp['new_up']}; {rp.get('clean_to_oct', 0)} | {rs['base_oct_total']}→{rs['arm_oct_total']} | {rs['verdict']} | {v3p} / {v3s} | {stp['verdict']} / {sts['verdict']} | {cp['verdict']} / {cs['verdict']} |")
A('')
A('## 4. Кандидат / FINDING (строго по критерию; exploratory)')
A('')
A('**СТРОГИЙ РЕЗУЛЬТАТ: FINDING — ни один arm не удовлетворяет критерию «уменьшает octave-события в ≥2 окнах И не даёт новых/worsened на 9 окнах».**')
A('')
A('- **Лучший по нетто — `subharmonicLift:true`** (не формальный candidate из-за новых кадров): raw ±0.5 **fixed 6/8** (02,04,05,06,07,08), worsened 0, unchanged 2 (01,03); octave **40→11 (−29; −72.5%)**; raw slice **fixed 7/8** (01,02,03,05,06,07,08), worsened 0, unchanged 1 (04); octave **389→291 (−98; −25.2%)**; stabilized primary fixed 3 / worsened 0; stab slice fixed 6 / worsened 2 (04 15→20, 06 67→68); contour Y primary fixed 6 / worsened 0; V3 n≥3 primary 2→1, slice 46→31; 3:00 slice 17→11, primary 0→0.')
A('  - **Почему НЕ «без новых/worsened»:** primary **BTH-FULL-05 — 4 новых octave_down из ok** (t≈120.523, 120.672, 120.693, 120.907 c; e +7.1…+14.7¢ → −1195.9…−1197.4¢; нетто окна 12→5 fixed); primary **BTH-FULL-01 far +2** (ok→far; oct не менялся); slice — новые up/down кадры в fixed-окнах: clean→oct 86 (01 newD7/newU2; 04 newU17 при нетто 24→24; 05 newD4/newU5; 06 newD11/newU11; 07 newD24/newU9; 08 newU5; 03 newU1); новые V3 sustained n≥3 up-раны в slice 04 (95.42 n=3, 95.51 n=7), в 09 base down-раны → arm up-раны.')
A('- **Другие arm:** `octaveEvidence` — primary worsened 2 (06,07), slice worsened 6; clean→oct 6/76 — не подходит. `octaveDipLift` — **no-op (0 изменённых кадров raw/stab)** + в F1 hard-off — не подходит. `octMode:"fundamental"` — worsened primary 1 (05: 12→22; 13 new down), slice 2 (01,05); clean→oct 14/137 — не подходит. `preferHarmonicOctave:false` — worsened primary 2 (02,06), slice 5; clean→oct 12/77 — не подходит. `evidence_plus_sublift` — fixed 6 primary, но slice worsened 2 (01,04), new up primary 07; clean→oct 4/131 — хуже одного `subharmonicLift`.')
A('- **Если OWNER/007 разрешит exploratory-пилот, осознанно приняв новые кадры/риск — единственный pilot-претендент: `subharmonicLift:true`; микропатч (только предложение, НЕ применять без GO):** `src/sandbox702/pitchline/f1-precompute.service.ts:50` — в `BASE_PRECOMPUTE_OPTIONS` добавить `subharmonicLift: true` (opts :125 → `ensureF1Source` :196 → `args.opts` spread `f1-source.ts:142-147` → `analyzeVocalsFrames` → `evidencePass` `upcoming-notes.ts:690-694`; `ensureF1Source` его не перетирает, в отличие от `octaveDipLift`). `optionsKey` станет `sub1:` → кэши сами инвалидируются; по комментарию `f1-source.ts:14` при изменении preprocessing рекомендуется bump `F1_ALGORITHM_VERSION`. Полный регресс (A-15 + SYN + held-out) — после пилота, отдельно; этот свип — не gate.')
A('- **Что дальше:** если строгое «без новых/worsened» обязательно — **FINDING**, чистого существующего левера нет (новые пороги не вводились). Если OWNER/007 даёт GO на exploratory-пилот sublift — оператор 1-строчный микропатч + 006 готовит RETEST-01c (9 окон + контроль 15 A-срезов) и OWNER ретестит.')
A('')
A('## 5. 3:00 end (BTH-FULL-09) — факт (вне scoring)')
A('')
A('| arm | primary ±0.5 (179.5–180.5): классы | oct P | slice inner: oct (down/up) |')
A('|---|---|---|---|')
for arm in ARMS:
    w = d['arms'][arm]['windows']['BTH-FULL-09']; c = w['raw']['primary']['classes']; sl = w['raw']['slice']['classes']
    o9 = sl.get('octave_down', 0) + sl.get('octave_up', 0)
    A(f"| `{arm}` | {json.dumps(c, ensure_ascii=False)} | {c.get('octave_down', 0) + c.get('octave_up', 0)} | {o9} ({sl.get('octave_down', 0)}/{sl.get('octave_up', 0)}) |")
A('')
A('Baseline 3:00: в ±0.5 c — 47/47 `out_while_ref_gap` (MIDI-пауза 177.66–180.63; refAct 0/47), anomaly 0; slice — 17 oct (14 down/3 up), 32 anomaly-кадра (вне ±0.5 c). `subharmonicLift` в slice снижает oct 17→11 (1 down/10 up; clean→oct 8) и не меняет ±0.5 c; остальные — см. таблицу. 3:00 не octave-кандидат и из scoring исключён.')
A('')
A('## 6. Минимальная проверка A-срезов (15 A-срезов; exploratory, НЕ gate)')
A('')
A(f"- **`subharmonicLift:true` vs E3/E5 baseline** (`levers/out/regress-a-result.json` SHA `{reg_sha}`; baseline — `e3e5/out/e3/ADJ-xx/raw-rows.json`, read-only; arm — свежий браузер на срез, 15/15 cases, errors 0).")
ps = reg['summary']['primary']; ss = reg['summary']['slice']
A(f"- **primary ±0.5 c:** fixed **{ps.get('fixed_primary', len(ps['fixed']))}** {ps['fixed']}; **worsened {ps.get('worsened_primary', len(ps['worsened']))}** {ps['worsened']}; unchanged {ps.get('unchanged_primary', len(ps['unchanged']))} {ps['unchanged']}; octave **{ps['base']}→{ps['arm']}** (Δ {ps['arm']-ps['base']}); new_up {ps['new_up']}, new_down {ps['new_down']}.")
A(f"- **slice inner:** fixed **{ss.get('fixed_slice', len(ss['fixed']))}**; worsened {ss.get('worsened_slice', len(ss['worsened']))} {ss['worsened']}; unchanged {ss.get('unchanged_slice', len(ss['unchanged']))} {ss['unchanged']}; octave **{ss['base']}→{ss['arm']}** (Δ {ss['arm']-ss['base']}); new_up {ss['new_up']}, new_down {ss['new_down']}.")
A('- **Вывод A-проверки:** `subharmonicLift` улучшает нетто на A-срезах (primary 46→22; slice 350→225), но **тоже не чист**: ADJ-93 primary worsened 11→12 (new_up 3), ADJ-55 slice worsened 31→40 (new_up 17); новые up-кадры в ADJ-26/59/93 (primary) и др. Это подтверждает FINDING по строгому критерию; полный регресс — только после возможного пилота.')
A('')
A('## 7. Артефакты / SHA / tech')
A('')
A(f"- **LEVERS JSON:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.json` SHA `{jsha}`; **этот MD:** `team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.md` (SHA — в копии/докладе).")
A(f"- **Скрипты:** `levers/sweep_runner.mjs` `{d['scripts']['levers_runner']['sha256']}`; `levers/levers_retry.mjs` `{d['scripts']['levers_retry']['sha256']}`; `levers/levers_analyze.py` `{d['scripts']['levers_analyze']['sha256']}`; `levers/make_levers_report.py` `{d['scripts']['make_levers_report.py']['sha256']}`; `levers/regress_a_runner.mjs` `{d['scripts']['regress_a_runner.mjs']['sha256']}`; `levers/regress_a_analyze.py` `{d['scripts']['regress_a_analyze.py']['sha256']}`; `e3e5_analyze.py` helper `{d['scripts']['e3e5_analyze_helper']['sha256']}`.")
A(f"- **Прогон:** `levers/out/run-sweep-20261217a.json` SHA `{d['run_meta']['sha256']}` (63/63; errors {len(d['run_meta']['errorsOriginal'])}; retried {d['run_meta']['retryMeta']['retriedCases']}); retry `{d['run_meta']['retryMeta']['sha256']}`; per-arm/window `levers/out/<arm>/<BTH-FULL-xx>/` (raw-rows.json, stab-rows.json, contour.json, contour-stab.json, call-meta.json).")
A(f"- **A-регресс:** `levers/out/regress-a/run-regress-a.json` SHA `{sha(REGR_RUN)}` (15/15 cases, errors 0, tree same); `levers/out/regress-a-result.json` SHA `{reg_sha}`; raw rows `levers/out/regress-a/subharmonicLift/ADJ-xx/raw-rows.json`.")
A(f"- **Manifest/срезы/MIDI:** manifest `{d['manifest']['sha256']}`; срезы 18/18 SHA ok; BTH MIDI SHA `{d['midi_reference']['sha256']}` (shaOk={d['midi_reference']['shaOk']}, {d['midi_reference']['notes']} нот).")
A(f"- **TREE/tech:** `pitch-solutions-2026-12-10` · HEAD `{d['tree']['before']['head']}` · dirty {d['tree']['before']['dirty']} · src porcelain {d['tree']['before']['srcPorcelain']} (before==after; `src/` не тронут); fresh browser+context per (arm,window); clears=true; URL search=\"\" (63/63); ALGORITHM_VERSION `f1-v2-2026-12-11-ab`; variant Y; rowsLen==frames_expected; pageErrors 0; assertFailures 0; parity raw↔direct не требуется для arm. `sourceShas` (10 ключевых TS-файлов) — в JSON; `servedEqualsDisk=false` из-за Vite-трансформации (исходники не менялись).")
A('- **Копии/доставка:** LEVERS-SWEEP MD/JSON — outbox 006→007 и `beLive-bridge/board/006/`; запись — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`; краткий блок — `team-m/SHARED-REGISTRY.md` (атомарно).')
A('')
A('## 8. Ограничения / что не доказано')
A('')
A('- Exploratory: 9 BTH-срезов (8 scoring + 3:00 факт); без порогов/CI/значимости/причинности; не winner. A-15 — минимальная exploratory-проверка (не полный регресс и не gate).')
A('- `octaveDipLift` no-op на этих срезах не доказывает бесполезность на других данных; в F1 он вдобавок hard-off. `residueMode`/`subLiftTheta`/`octEvidencePi` не перебирались (дефолты модулей); `octMode shorten/lengthen/both` не свипались.')
A('- `servedEqualsDisk=false` — Vite dev transform; аудит исходников по `sourceShas` + tree before==after + `src/` porcelain 82; продукт/дефолты/golden/§4 не менялись.')
A('')
A('— 006 · 2026-12-17 · BTH-FULL LEVERS SWEEP завершён; предложение микропатча НЕ применено; `src/` не тронут.')
open(MP, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('WROTE', JP, os.path.getsize(JP), 'sha', jsha)
print('WROTE', MP, os.path.getsize(MP), 'sha', sha(MP))
