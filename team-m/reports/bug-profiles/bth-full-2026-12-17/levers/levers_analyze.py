#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · BTH-FULL LEVERS SWEEP analyzer (exploratory; no thresholds/gate; read-only artifacts).
Reads out/<arm>/<BTH-FULL-xx>/{raw-rows.json,stab-rows.json,contour.json,contour-stab.json,call-meta.json} + manifest +
BTH MIDI (SMF stdlib helper from e3e5_analyze.py read-only) -> per-window/per-arm counts, V3 runs n>=2/n>=3, deltas vs baseline
(harm1 default), frame-level transitions (down<->up, new/lost), raw/stabilized/contour summaries. Writes LEVERS-SWEEP JSON."""
import json, os, hashlib, importlib.util, statistics
from collections import Counter, OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(HERE, '..'))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
OUT = os.path.join(HERE, 'out')
RUN_ID = '20261217a'
MANIFEST = os.path.join(BASE, 'manifest.json')
MIDI_PATH = '/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'
MIDI_SHA_EXPECTED = '938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1'
MIN_RMS = 0.012
ARMS = ['baseline', 'octaveEvidence', 'subharmonicLift', 'octaveDipLift', 'octMode_fundamental', 'preferHarmonicOctave_false', 'evidence_plus_sublift']
CLASSES = ['ok', 'small', 'octave_down', 'octave_up', 'gross', 'far', 'missed', 'silence', 'out_while_ref_gap']


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def r2(x): return None if x is None else round(x, 2)
def r4(x): return None if x is None else round(x, 4)


def load_helpers():
    p = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py')
    spec = importlib.util.spec_from_file_location('e3e5_analyze_ro', p)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m, p


def make_frames(rows, start):
    fr = []
    for r in rows:
        fr.append({
            'timeSec': r.get('timeSec'), 'tAbs': round(start + r.get('timeSec', 0), 6),
            'midi': r.get('midi'), 'midiF': r.get('midiF'), 'rms': r.get('rms'), 'depth': r.get('depth'), 'amb': r.get('amb', 0),
            'octFlag': r.get('octFlag', 0), 'tauPick': r.get('tauPick'), 'probeHarm': r.get('probeHarm') or {}, 'probeTol0': r.get('probeTol0') or {},
        })
    return fr


def make_contour_frames(raw_rows, contour, start):
    pts = contour.get('points') or []
    fr = []
    for i, r in enumerate(raw_rows):
        p = pts[i] if i < len(pts) else {}
        voiced = bool(p.get('voiced')) and p.get('cents') is not None
        cents = p.get('cents') if voiced else None
        midiF = (cents / 100.0) if voiced else None
        midi = round(midiF) if midiF is not None else None
        fr.append({
            'timeSec': r.get('timeSec'), 'tAbs': round(start + r.get('timeSec', 0), 6),
            'midi': midi, 'midiF': midiF, 'rms': r.get('rms'), 'depth': r.get('depth'), 'amb': r.get('amb', 0),
            'octFlag': 0, 'tauPick': None, 'probeHarm': {}, 'probeTol0': {},
        })
    return fr


def classify_all(frames, ref, classify_frame):
    of = []
    for i, fr in enumerate(frames):
        rn = ref.at(fr['tAbs'])
        nb_quiet = any((frames[k].get('rms') is not None and frames[k]['rms'] < MIN_RMS) for k in (i - 1, i + 1) if 0 <= k < len(frames))
        of.append(classify_frame(fr, rn, None, nb_quiet=nb_quiet))
    return of


def v3_runs(of, idx):
    idx = sorted(idx)
    runs = []
    cur = None
    for i in idx:
        f = of[i]
        e = f.get('e')
        ok = bool(f.get('paired') and e is not None and 950 <= abs(e) <= 1450)
        d = ('up' if e > 0 else 'down') if ok else None
        if ok:
            if cur is not None and cur['last_i'] == i - 1 and cur['dir'] == d:
                cur['last_i'] = i; cur['n'] += 1; cur['idxs'].append(i)
            else:
                if cur: runs.append(cur)
                cur = {'first_i': i, 'last_i': i, 'n': 1, 'dir': d, 'idxs': [i]}
        else:
            if cur: runs.append(cur); cur = None
    if cur: runs.append(cur)
    out = []
    for r in runs:
        seg = [of[i] for i in r['idxs']]
        es = [f['e'] for f in seg if f['e'] is not None]
        out.append({'dir': r['dir'], 'start_i': r['first_i'], 'end_i': r['last_i'], 'n': r['n'],
                    'tStart': r4(seg[0]['tAbs']), 'tEnd': r4(seg[-1]['tAbs']),
                    'medianE': r2(statistics.median(es)) if es else None,
                    'DcovMs': round(((r['n'] - 1) * 1024 + 2048) / 48000 * 1000.0, 1)})
    return out


def scope_metrics(of, idx):
    idx = sorted(idx)
    C = Counter(of[i]['class'] for i in idx)
    A = Counter(of[i]['branch'] for i in idx if of[i]['anomaly'])
    Es = [of[i]['e'] for i in idx if of[i]['paired'] and of[i]['e'] is not None]
    runs = v3_runs(of, idx)
    def rc(lst):
        return len([r for r in lst if r['n'] >= 2]), len([r for r in lst if r['n'] >= 3]), len([r for r in lst if r['n'] >= 8])
    down_runs = [r for r in runs if r['dir'] == 'down']; up_runs = [r for r in runs if r['dir'] == 'up']
    dn2, dn3, dn8 = rc(down_runs); up2, up3, up8 = rc(up_runs)
    n = len(idx)
    classes = {k: C.get(k, 0) for k in CLASSES if C.get(k, 0)}
    shares = {k: round(100.0 * v / max(1, n), 2) for k, v in classes.items()}
    return {
        'n': n, 'classes': classes, 'sharesPct': shares,
        'refActive': sum(1 for i in idx if of[i]['refActive']),
        'paired': sum(1 for i in idx if of[i]['paired']),
        'anomaly': sum(1 for i in idx if of[i]['anomaly']),
        'branchCounts': {k: v for k, v in A.items() if k is not None},
        'e_stats': {'n': len(Es), 'maxAbs': r2(max(abs(x) for x in Es)) if Es else None,
                    'medianAbs': r2(statistics.median(abs(x) for x in Es)) if Es else None},
        'v3': {'runsTotal': len(runs), 'n_ge2': len([r for r in runs if r['n'] >= 2]), 'sustained_n_ge3': len([r for r in runs if r['n'] >= 3]),
               'long_n_ge8': len([r for r in runs if r['n'] >= 8]),
               'down': {'ge2': dn2, 'ge3': dn3, 'ge8': dn8}, 'up': {'ge2': up2, 'ge3': up3, 'ge8': up8},
               'sustained_list': [r for r in runs if r['n'] >= 3]},
    }


def assess_source(frames, ref, classify_frame, t0, s0, sdur):
    of = classify_all(frames, ref, classify_frame)
    prim = [i for i, f in enumerate(frames) if t0 - 0.5 - 1e-9 <= f['tAbs'] <= t0 + 0.5 + 1e-9]
    inner = [i for i, f in enumerate(frames) if s0 + 0.5 - 1e-9 <= f['tAbs'] <= s0 + sdur - 0.5 + 1e-9]
    return {'primary': scope_metrics(of, prim), 'slice': scope_metrics(of, inner), '_of': of, '_prim': prim, '_inner': inner}


def compare(base_m, arm_m, of_base, of_arm, idx):
    idx = sorted(idx)
    def c(cls): return sum(1 for i in idx if of_base[i]['class'] == cls), sum(1 for i in idx if of_arm[i]['class'] == cls)
    deltas = {}
    for cls in ['octave_down', 'octave_up', 'gross', 'far', 'ok', 'missed', 'anomaly']:
        if cls == 'anomaly':
            b = sum(1 for i in idx if of_base[i]['anomaly']); a = sum(1 for i in idx if of_arm[i]['anomaly'])
        else:
            b, a = c(cls)
        deltas[cls] = {'base': b, 'arm': a, 'delta': a - b}
    new_down = sum(1 for i in idx if of_arm[i]['class'] == 'octave_down' and of_base[i]['class'] != 'octave_down')
    new_up = sum(1 for i in idx if of_arm[i]['class'] == 'octave_up' and of_base[i]['class'] != 'octave_up')
    lost_down = sum(1 for i in idx if of_base[i]['class'] == 'octave_down' and of_arm[i]['class'] != 'octave_down')
    lost_up = sum(1 for i in idx if of_base[i]['class'] == 'octave_up' and of_arm[i]['class'] != 'octave_up')
    down_to_up = sum(1 for i in idx if of_base[i]['class'] == 'octave_down' and of_arm[i]['class'] == 'octave_up')
    up_to_down = sum(1 for i in idx if of_base[i]['class'] == 'octave_up' and of_arm[i]['class'] == 'octave_down')
    clean = ('ok', 'small'); octs = ('octave_down', 'octave_up'); anoms = ('octave_down', 'octave_up', 'gross', 'far', 'missed')
    clean_to_oct = sum(1 for i in idx if of_base[i]['class'] in clean and of_arm[i]['class'] in octs)
    clean_to_any = sum(1 for i in idx if of_base[i]['class'] in clean and of_arm[i]['class'] in anoms)
    anom_to_ok = sum(1 for i in idx if of_base[i]['class'] in anoms and of_arm[i]['class'] == 'ok')
    base_oct = deltas['octave_down']['base'] + deltas['octave_up']['base']
    arm_oct = deltas['octave_down']['arm'] + deltas['octave_up']['arm']
    if arm_oct < base_oct: verdict = 'fixed'
    elif arm_oct > base_oct: verdict = 'worsened'
    else: verdict = 'unchanged'
    return {'deltas': deltas, 'base_oct_total': base_oct, 'arm_oct_total': arm_oct,
            'oct_delta': arm_oct - base_oct, 'verdict': verdict,
            'new_down': new_down, 'new_up': new_up, 'lost_down': lost_down, 'lost_up': lost_up,
            'down_to_up': down_to_up, 'up_to_down': up_to_down,
            'clean_to_oct': clean_to_oct, 'clean_to_any_anom': clean_to_any, 'anom_to_ok': anom_to_ok}


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    run_meta = json.load(open(os.path.join(OUT, f'run-sweep-{RUN_ID}.json'), encoding='utf-8'))
    retry_meta = json.load(open(os.path.join(OUT, f'run-sweep-{RUN_ID}-retry1.json'), encoding='utf-8')) if os.path.exists(os.path.join(OUT, f'run-sweep-{RUN_ID}-retry1.json')) else None
    # merge retried cases into cases map (transient failures)
    cases = dict(run_meta.get('cases', {}))
    retries_used = []
    if retry_meta:
        for k, v in retry_meta.get('cases', {}).items():
            cases[k] = dict(v); retries_used.append(k)
    H, e3_path = load_helpers()
    smf_notes, Ref, classify_frame = H.smf_notes, H.Ref, H.classify_frame
    midi_sha = sha(MIDI_PATH)
    info, notes = smf_notes(MIDI_PATH)
    ref = Ref(notes)
    windows = manifest['windows']
    w_by_id = {w['id']: w for w in windows}
    # arm defs from run meta (all arms defined even if retry); add human description/reachability
    arm_defs = {a['id']: a for a in run_meta['arms']}
    results = {'probe': 'BTH-FULL-LEVERS-SWEEP', 'author': '006 (Диагност, WSL/Linux)', 'to': '007 / OWNER',
               'runId': RUN_ID, 'status': 'EXPLORATORY — no gate/thresholds/winner claims; facts only',
               'manifest': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json', 'sha256': sha(MANIFEST)},
               'run_meta': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/levers/out/run-sweep-20261217a.json', 'sha256': sha(os.path.join(OUT, f'run-sweep-{RUN_ID}.json')),
                            'scriptSha': run_meta.get('scriptSha'), 'casesOriginal': len(run_meta.get('cases', {})),
                            'errorsOriginal': run_meta.get('errors', []), 'retryMeta': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/levers/out/run-sweep-20261217a-retry1.json', 'sha256': sha(os.path.join(OUT, f'run-sweep-{RUN_ID}-retry1.json')) if retry_meta else None,
                                                                                                                                  'scriptSha': retry_meta.get('scriptSha') if retry_meta else None,
                                                                                                                                  'retriedCases': retries_used, 'errors': retry_meta.get('errors', []) if retry_meta else None}},
               'tree': run_meta.get('tree'), 'sourceShas': run_meta.get('sourceShas'), 'servedEqualsDisk': run_meta.get('servedEqualsDisk'),
               'scripts': {'levers_runner': {'name': 'levers/sweep_runner.mjs', 'sha256': run_meta.get('scriptSha')},
                           'levers_retry': {'name': 'levers/levers_retry.mjs', 'sha256': retry_meta.get('scriptSha') if retry_meta else None},
                           'levers_analyze': {'name': 'levers/levers_analyze.py', 'sha256': sha(os.path.abspath(__file__))},
                           'e3e5_analyze_helper': {'name': 'e3e5/e3e5_analyze.py (read-only import)', 'sha256': sha(e3_path)}},
               'midi_reference': {'path': MIDI_PATH, 'sha256': midi_sha, 'shaExpected': MIDI_SHA_EXPECTED, 'shaOk': midi_sha == MIDI_SHA_EXPECTED, 'notes': len(notes)},
               'arms': OrderedDict(), 'windows': OrderedDict()}
    # per arm/window metrics
    for arm in ARMS:
        results['arms'][arm] = {'id': arm, 'def': arm_defs.get(arm), 'windows': OrderedDict(), 'summary': {}}
        for w in windows:
            cid = w['id']; start = w['slice']['start_s']; dur = w['slice']['dur_s']; t0 = w['time_s']
            d = os.path.join(OUT, arm, cid)
            raw = json.load(open(os.path.join(d, 'raw-rows.json'), encoding='utf-8'))
            stab = json.load(open(os.path.join(d, 'stab-rows.json'), encoding='utf-8'))
            contour = json.load(open(os.path.join(d, 'contour.json'), encoding='utf-8'))
            contour_stab = json.load(open(os.path.join(d, 'contour-stab.json'), encoding='utf-8'))
            cm = json.load(open(os.path.join(d, 'call-meta.json'), encoding='utf-8'))
            raw_m = assess_source(make_frames(raw, start), ref, classify_frame, t0, start, dur)
            stab_m = assess_source(make_frames(stab, start), ref, classify_frame, t0, start, dur)
            cont_m = assess_source(make_contour_frames(raw, contour, start), ref, classify_frame, t0, start, dur)
            contstab_m = assess_source(make_contour_frames(stab, contour_stab, start), ref, classify_frame, t0, start, dur)
            results['arms'][arm]['windows'][cid] = {
                'time': w['time'], 'time_s': t0, 'section': w['section'], 'bp': w['bp'],
                'callMeta': {'sha256': sha(os.path.join(d, 'call-meta.json')), 'optionsKeyRaw': cm.get('identity', {}).get('optionsKeyRaw'),
                             'optsRequested': cm.get('optsRequested'), 'stabOpts': cm.get('stabOpts'),
                             'algorithmVersion': cm.get('algorithmVersion'), 'variant': cm.get('variant'),
                             'urlSearch': cm.get('urlFlags', {}).get('search'), 'clears': cm.get('clears'),
                             'sliceShaOk': cm.get('slice', {}).get('sliceShaOk'), 'pageErrors': len(cm.get('pageErrors', [])),
                             'rawOctLifted': cm.get('rawOctLifted'), 'stabOctLifted': cm.get('stabOctLifted')},
                'raw': {'primary': raw_m['primary'], 'slice': raw_m['slice']},
                'stab': {'primary': stab_m['primary'], 'slice': stab_m['slice']},
                'contour': {'primary': cont_m['primary'], 'slice': cont_m['slice']},
                'contourStab': {'primary': contstab_m['primary'], 'slice': contstab_m['slice']},
                '_of': {'raw_base': None, 'raw_arm': raw_m['_of'], 'raw_prim': raw_m['_prim'], 'raw_inner': raw_m['_inner'],
                        'stab_base': None, 'stab_arm': stab_m['_of'], 'stab_prim': stab_m['_prim'], 'stab_inner': stab_m['_inner'],
                        'cont_base': None, 'cont_arm': cont_m['_of'], 'cont_prim': cont_m['_prim'], 'cont_inner': cont_m['_inner'],
                        'cstab_base': None, 'cstab_arm': contstab_m['_of'], 'cstab_prim': contstab_m['_prim'], 'cstab_inner': contstab_m['_inner']},
            }
    # comparisons vs baseline
    for arm in ARMS[1:]:
        for w in windows:
            cid = w['id']
            b = results['arms']['baseline']['windows'][cid]; a = results['arms'][arm]['windows'][cid]
            comp = {}
            PRE = {'raw': 'raw', 'stab': 'stab', 'contour': 'cont', 'contourStab': 'cstab'}
            for src in ['raw', 'stab', 'contour', 'contourStab']:
                pre = PRE[src]
                bo = b['_of'][f'{pre}_arm']
                ao = a['_of'][f'{pre}_arm']
                pri = a['_of'][f'{pre}_prim']; inn = a['_of'][f'{pre}_inner']
                comp[src] = {'primary': compare(b[src]['primary'], a[src]['primary'], bo, ao, pri),
                             'slice': compare(b[src]['slice'], a[src]['slice'], bo, ao, inn)}
            # also baseline 'source' key naming for raw/stab works because _of keys raw_arm/stab_arm/contour_arm/contourStab_arm
            results['arms'][arm]['windows'][cid]['compare'] = comp
    # strip _of and build summaries
    for arm in ARMS:
        wins = results['arms'][arm]['windows']
        for cid in wins:
            wins[cid].pop('_of', None)
        sumd = {'scoringWindows': [w['id'] for w in windows if w['id'] != 'BTH-FULL-09'], 'endWindow': 'BTH-FULL-09'}
        if arm == 'baseline':
            results['arms'][arm]['summary'] = {'note': 'baseline (reference)'}
            continue
        for src in ['raw', 'stab', 'contour', 'contourStab']:
            for scope in ['primary', 'slice']:
                fixed = []; worsened = []; unchanged = []; new_dn = []; new_up = []; shifts = []
                tot_b = 0; tot_a = 0; c2o = 0
                for cid in sumd['scoringWindows']:
                    c = wins[cid]['compare'][src][scope]
                    if c['verdict'] == 'fixed': fixed.append(cid)
                    elif c['verdict'] == 'worsened': worsened.append(cid)
                    else: unchanged.append(cid)
                    if c['new_down'] > 0: new_dn.append([cid, c['new_down']])
                    if c['new_up'] > 0: new_up.append([cid, c['new_up']])
                    if c['down_to_up'] or c['up_to_down']:
                        shifts.append([cid, c['down_to_up'], c['up_to_down']])
                    tot_b += c['base_oct_total']; tot_a += c['arm_oct_total']; c2o += c['clean_to_oct']
                sumd[f'{src}_{scope}'] = {'fixed': fixed, 'worsened': worsened, 'unchanged': unchanged,
                                          'new_down_windows': new_dn, 'new_up_windows': new_up, 'shifts_down_up': shifts,
                                          'clean_to_oct_total': c2o,
                                          'oct_total_base': tot_b, 'oct_total_arm': tot_a, 'oct_delta': tot_a - tot_b}
            # V3 sustained n>=3 totals on slice & primary? compute from metrics stored
        basewins = results['arms']['baseline']['windows']
        for src in ['raw', 'stab', 'contour', 'contourStab']:
            sb = sum(basewins[cid][src]['slice']['v3']['sustained_n_ge3'] for cid in sumd['scoringWindows'])
            sa = sum(wins[cid][src]['slice']['v3']['sustained_n_ge3'] for cid in sumd['scoringWindows'])
            pb = sum(basewins[cid][src]['primary']['v3']['sustained_n_ge3'] for cid in sumd['scoringWindows'])
            pa = sum(wins[cid][src]['primary']['v3']['sustained_n_ge3'] for cid in sumd['scoringWindows'])
            sumd[f'{src}_v3_sustained_n3'] = {'slice_base': sb, 'slice_arm': sa, 'primary_base': pb, 'primary_arm': pa}
        # end window facts
        end = wins['BTH-FULL-09']
        sumd['end_3m00'] = {'raw_primary': {'base': {'oct': end['compare']['raw']['primary']['base_oct_total']}, 'arm': {'oct': end['compare']['raw']['primary']['arm_oct_total'], 'new_down': end['compare']['raw']['primary']['new_down'], 'new_up': end['compare']['raw']['primary']['new_up']}},
                             'raw_slice': {'base': end['compare']['raw']['slice']['base_oct_total'], 'arm': end['compare']['raw']['slice']['arm_oct_total']}}
        results['arms'][arm]['summary'] = sumd
    # provenance/tech summary: all call-metas checks
    tech = {'arms': {}, 'allCases': len(cases)}
    for arm in ARMS:
        okopts = []; keys = set(); algo = set(); var = set(); search = set(); clears_ok = True; sliceok = True; perr = 0; rows_ok = True
        for w in windows:
            cid = w['id']; d = os.path.join(OUT, arm, cid); cm = json.load(open(os.path.join(d, 'call-meta.json'), encoding='utf-8'))
            keys.add(cm.get('identity', {}).get('optionsKeyRaw')); algo.add(cm.get('algorithmVersion')); var.add(cm.get('variant'))
            search.add(cm.get('urlFlags', {}).get('search'))
            if not cm.get('slice', {}).get('sliceShaOk'): sliceok = False
            if not all(cm.get('clears', {}).values()): clears_ok = False
            perr += len(cm.get('pageErrors', []))
            if cm.get('rowsLen') != w['slice'].get('frames_expected'): rows_ok = False
        tech['arms'][arm] = {'optionsKeyRawSet': sorted(keys), 'algorithmVersion': sorted(str(x) for x in algo), 'variant': sorted(str(x) for x in var),
                             'urlSearchSet': sorted(str(x) for x in search), 'clearsAllTrue': clears_ok, 'sliceShaOkAll': sliceok, 'pageErrors': perr, 'rowsLenMatchesFramesExpected': rows_ok}
    results['techChecks'] = tech
    out_path = os.path.join(BASE, 'LEVERS-SWEEP-2026-12-17.json')
    open(out_path, 'w', encoding='utf-8').write(json.dumps(results, ensure_ascii=False, indent=1) + '\n')
    print('WROTE', out_path, os.path.getsize(out_path), 'sha', sha(out_path))
    # compact console summary
    for arm in ARMS[1:]:
        s = results['arms'][arm]['summary']
        print('===', arm)
        for src in ['raw', 'stab', 'contour', 'contourStab']:
            for scope in ['primary', 'slice']:
                x = s[f'{src}_{scope}']
                print(f"  {src:11s} {scope:7s} fixed={len(x['fixed'])} {x['fixed']} worsened={len(x['worsened'])} {x['worsened']} unchanged={len(x['unchanged'])} oct {x['oct_total_base']}->{x['oct_total_arm']} newDn={x['new_down_windows']} newUp={x['new_up_windows']} shifts={x['shifts_down_up']}")
        print('  v3', s['raw_v3_sustained_n3'], 'stab', s['stab_v3_sustained_n3'], 'contour', s['contour_v3_sustained_n3'])
    print('TECH', json.dumps(tech, ensure_ascii=False)[:1200])


if __name__ == '__main__':
    main()
