#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · E2-SYN + E7 analyzer (diagnostics only, READ-ONLY inputs).
Baseline + A1..A3 (out/e2/<ARM>/SYN-xx/f1-contour.json) + B1..B6 (out/e7/<ARM>/SYN-xx/f1-contour.json)
+ A4 descriptive (out/a4/SYN-xx/deepest-raw.json).
Classifier logic reused from /tmp/opencode/e1_analyze2.py (E1 report §0 defs) and
validate_f1rt.py:130-139,421-450 (E-sets, V3 events, SYN-07 sub_stats/down3_6, SYN-08).
Writes out/e2e7-result-20261217a.json.
"""
import json, math, os, hashlib, statistics
from collections import OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
SYN = os.path.join(ROOT, 'team-m/reports/quality-gate/syn')
BASE = os.path.join(ROOT, 'team-m/reports/quality-gate/f1rt/out')
E2OUT = os.path.join(HERE, 'out/e2')
A4OUT = os.path.join(HERE, 'out/a4')
E7OUT = os.path.join(HERE, 'out/e7')
RUN_ID = '20261217a'
HOP, SR = 1024, 48000
HW = 2048.0 / SR / 2.0  # half window 2048 samples (s)
CASES = [f'SYN-{i:02d}' for i in range(1, 13)]
E2_ARMS = ['A1', 'A2', 'A3']
E7_ARMS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']
CLASSES = ['range', 'range_missed', 'range_octdown', 'range_octup', 'range_other',
           'octdown', 'octup', 'onset_pitch', 'onset_missed', 'onset_inherited',
           'other_medium', 'other_gross', 'other_far', 'other_missed', 'other_false_clean',
           'ok', 'ok_gt25']
DEN = {}
for k in ['range', 'range_missed', 'range_octdown', 'range_octup', 'range_other', 'onset_missed', 'other_missed']:
    DEN[k] = 'truthVoiced'
for k in ['octdown', 'octup', 'onset_pitch', 'other_medium', 'other_gross', 'other_far', 'ok', 'ok_gt25']:
    DEN[k] = 'paired'
for k in ['onset_inherited', 'other_false_clean']:
    DEN[k] = 'truthUnvoiced'


def sha_file(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def r2(x): return None if x is None else round(x, 2)
def r4(x): return None if x is None else round(x, 4)


def load_truth(c):
    return json.load(open(os.path.join(SYN, 'truth', f'{c}.truth.json'), encoding='utf-8'))


def seg_of(t, tm):
    for s in t['segments']:
        if s['t0'] <= tm < s['t1']:
            return s
    return None


def edge_ms(c):
    return 100.0 if c == 'SYN-02' else 50.0


def in_eset(c, t, i):
    if c in ('SYN-10', 'SYN-11'):
        return True
    if c == 'SYN-12':
        return seg_of(t, t['frames'][i]['timeSec']) is not None
    tm = t['frames'][i]['timeSec']
    s = seg_of(t, tm)
    if not s:
        return False
    e = edge_ms(c) / 1000.0
    return s['t0'] + e <= tm < s['t1'] - e


def interior_idx(times, segs, edge_ms_):
    e = edge_ms_ / 1000.0
    out = []
    for i, tm in enumerate(times):
        for s in segs:
            if s['t0'] + e <= tm <= s['t1'] - e:
                out.append(i)
                break
    return out


def pts_from_contour(path):
    C = json.load(open(path, encoding='utf-8'))
    pts = C['points']
    pv = [bool(p['voiced']) for p in pts]
    pc = [p['cents'] for p in pts]
    # voiced must be cents!==null (conf floor applied in buildContour; row-level for offline A4)
    for i, p in enumerate(pts):
        if pv[i]:
            assert pc[i] is not None, path
    return pv, pc, C


def pts_from_raw_rows(path):
    rows = json.load(open(path, encoding='utf-8'))
    pv = [r.get('midi') is not None for r in rows]
    pc = [(r['midi'] * 100.0 if r.get('midi') is not None else None) for r in rows]
    return pv, pc, rows


def prep_case(c, pv, pc, t=None):
    t = t or load_truth(c)
    fr = t['frames']
    n = len(fr)
    assert len(pv) == n, (c, len(pv), n)
    times = [x['timeSec'] for x in fr]
    tvoiced = [bool(x['voiced']) for x in fr]
    tmidi = [x['midi'] if x['voiced'] else None for x in fr]
    paired = [pv[i] and tvoiced[i] for i in range(n)]
    eC = [None] * n
    for i in range(n):
        if paired[i]:
            eC[i] = pc[i] - tmidi[i] * 100.0
    return {'t': t, 'fr': fr, 'n': n, 'times': times, 'tvoiced': tvoiced, 'tmidi': tmidi,
            'pv': pv, 'pc': pc, 'paired': paired, 'eC': eC, 'pc_none_voiced': [i for i in range(n) if pv[i] and pc[i] is None]}


def v3_runs(eC, times):
    runs = []
    cur = None
    for i in range(len(eC)):
        v = eC[i]
        if v is not None and 950.0 <= abs(v) <= 1450.0:
            sgn = 1 if v > 0 else -1
            if cur is not None and cur['sign'] == sgn and cur['last'] == i - 1:
                cur['n'] += 1
                cur['last'] = i
            else:
                if cur is not None:
                    runs.append(cur)
                cur = {'start': i, 'last': i, 'n': 1, 'sign': sgn}
        else:
            if cur is not None:
                runs.append(cur)
                cur = None
    if cur is not None:
        runs.append(cur)
    out = []
    for r in runs:
        out.append({'start': r['start'], 'end': r['last'], 'n': r['n'],
                    'dir': 'up' if r['sign'] > 0 else 'down', 'sign': r['sign'],
                    'DcovMs': round(((r['n'] - 1) * HOP + 2048) / SR * 1000.0, 2),
                    'tStart': round(times[r['start']], 4)})
    return out


def events_summary(runs):
    n2 = sum(1 for r in runs if r['n'] >= 2)
    n3 = sum(1 for r in runs if r['n'] >= 3)
    n8 = sum(1 for r in runs if r['n'] >= 8)
    return {
        'runs': len(runs), 'n1': sum(1 for r in runs if r['n'] == 1),
        'n_ge2': n2, 'sustained_ge3': n3, 'long_ge8': n8,
        'up_ge2': sum(1 for r in runs if r['n'] >= 2 and r['sign'] > 0),
        'down_ge2': sum(1 for r in runs if r['n'] >= 2 and r['sign'] < 0),
        'up_ge3': sum(1 for r in runs if r['n'] >= 3 and r['sign'] > 0),
        'down_ge3': sum(1 for r in runs if r['n'] >= 3 and r['sign'] < 0),
        'long_list': [r for r in runs if r['n'] >= 8],
        'list_ge2': [r for r in runs if r['n'] >= 2],
    }


def classify(c, P):
    """E1 bucket classification (e1_analyze2.py) on one case's pv/pc."""
    t = P['t']; fr = P['fr']; n = P['n']
    pv, pc, paired, eC, times, tvoiced = P['pv'], P['pc'], P['paired'], P['eC'], P['times'], P['tvoiced']
    edgeS = edge_ms(c) / 1000.0
    B = {k: 0 for k in CLASSES}
    rows = []
    for i in range(n):
        x = fr[i]; tm = x['timeSec']; s = seg_of(t, tm)
        outv = pv[i]
        e = eC[i]
        cls = None
        if x['voiced']:
            is_range = x['f0Hz'] is not None and (x['f0Hz'] < 65.04 or x['f0Hz'] > 1066.67)
            is_edge = (s is not None) and (tm < s['t0'] + edgeS or tm >= s['t1'] - edgeS)
            if is_range:
                cls = 'range'
                B['range'] += 1
                if not outv: B['range_missed'] += 1
                elif 950 <= abs(e) <= 1450 and e < 0: B['range_octdown'] += 1
                elif 950 <= abs(e) <= 1450: B['range_octup'] += 1
                else: B['range_other'] += 1
            elif outv and 950 <= abs(e) <= 1450:
                cls = 'octdown' if e < 0 else 'octup'
                B[cls] += 1
            elif outv and abs(e) <= 50:
                cls = 'ok'; B['ok'] += 1
                if abs(e) > 25: B['ok_gt25'] += 1
            elif not outv and is_edge:
                cls = 'onset_missed'; B['onset_missed'] += 1
            elif outv and is_edge:
                cls = 'onset_pitch'; B['onset_pitch'] += 1
            elif not outv:
                cls = 'other_missed'; B['other_missed'] += 1
            else:
                a = abs(e)
                cls = 'other_far' if a >= 950 else ('other_gross' if a > 200 else 'other_medium')
                B[cls] += 1
        else:
            if outv:
                edge = any((tm + HW > s2['t0'] and tm - HW < s2['t1']) for s2 in t['segments'])
                if edge:
                    cls = 'onset_inherited'; B['onset_inherited'] += 1
                else:
                    cls = 'other_false_clean'; B['other_false_clean'] += 1
            else:
                cls = 'silence'
        rows.append({'i': i, 't': tm, 'truthVoiced': x['voiced'], 'outVoiced': outv, 'e': (r2(e) if e is not None else None), 'cls': cls})
    truthVoiced = sum(1 for x in fr if x['voiced'])
    truthUnvoiced = n - truthVoiced
    pairedn = sum(1 for x in paired if x)
    dens = {'truthVoiced': truthVoiced, 'paired': pairedn, 'truthUnvoiced': truthUnvoiced}
    per_class = OrderedDict()
    for k in CLASSES:
        dname = DEN[k]
        den = dens[dname]
        per_class[k] = {'num': B[k], 'den': den, 'sharePct': r4(100.0 * B[k] / den) if den else None, 'denName': dname}
    runs = v3_runs(eC, times)
    return {'buckets': B, 'denominators': dens, 'perClass': per_class, 'events': events_summary(runs), 'rows': rows}


def syn07_details(c, P):
    t = P['t']; times = P['times']; eC = P['eC']; paired = P['paired']; tvoiced = P['tvoiced']; pv = P['pv']
    segs = t['segments']
    segs12 = [s for s in segs if s.get('subDB') == -12]
    segs6 = [s for s in segs if s.get('subDB') == -6]

    def sub_stats(sub):
        idx = []
        for s in sub:
            idx.extend(interior_idx(times, [s], 50))
        ee = [eC[i] for i in idx if paired[i]]
        oc = sum(1 for x in ee if 950.0 <= abs(x) <= 1450.0)
        ocd = sum(1 for x in ee if -1450.0 <= x <= -950.0)
        ocu = sum(1 for x in ee if 950.0 <= x <= 1450.0)
        tv = [i for i in idx if tvoiced[i]]
        both = [i for i in tv if pv[i]]
        return {'n': len(idx), 'truthVoiced': len(tv), 'paired': len(ee), 'coveragePct': r4(100.0 * len(both) / len(tv)) if tv else None,
                'maxAbsCents': r4(max(abs(x) for x in ee)) if ee else None,
                'medianAbsCents': r4(statistics.median(abs(x) for x in ee)) if ee else None,
                'octaveLikeCount': oc, 'octaveDown': ocd, 'octaveUp': ocu,
                'downFrames': [i for i in idx if paired[i] and -1450.0 <= eC[i] <= -950.0],
                'upFrames': [i for i in idx if paired[i] and 950.0 <= eC[i] <= 1450.0]}
    runs = v3_runs(eC, times)
    st12 = sub_stats(segs12); st6 = sub_stats(segs6)

    def sustained_down(sub):
        out = []
        for r in runs:
            if r['n'] >= 3 and r['sign'] < 0 and any(s['t0'] <= times[r['start']] < s['t1'] for s in sub):
                out.append({'start': r['start'], 'end': r['end'], 'n': r['n'], 'tStart': r['tStart'], 'DcovMs': r['DcovMs']})
        return out
    return {'sub12': st12, 'sub6': st6,
            'sub12_sustained_down': sustained_down(segs12), 'sub6_sustained_down': sustained_down(segs6),
            'sub12_sustained_down_count': len(sustained_down(segs12)),
            'sub6_sustained_down_count': len(sustained_down(segs6)),
            'full_sustained_down_count': sum(1 for r in runs if r['n'] >= 3 and r['sign'] < 0),
            'segs6_direct_downframes_all': [i for i in range(len(times)) if -1450.0 <= (eC[i] if eC[i] is not None else 1e9) <= -950.0 and any(s['t0'] <= times[i] < s['t1'] for s in segs6)]}


def syn08_details(c, P):
    t = P['t']; times = P['times']; pv = P['pv']; pc = P['pc']; tmidi = P['tmidi']; tvoiced = P['tvoiced']; n = P['n']
    segs = t['segments']
    reps = []
    first_vals = []
    for s in segs:
        t0 = s['t0']
        idx_after = [i for i in range(n) if times[i] >= t0 - 1e-9]
        first = None
        for i in idx_after:
            if pv[i]:
                first = i
                break
        efirst = None
        if first is not None and tmidi[first] is not None:
            efirst = r2(pc[first] - tmidi[first] * 100.0)
        first_vals.append(efirst)
        first2 = []
        for i in idx_after[:2]:
            first2.append({'i': i, 't': round(times[i], 4), 'voiced': pv[i],
                           'eCents': r2(pc[i] - tmidi[i] * 100.0) if (pv[i] and tmidi[i] is not None) else None})
        reps.append({'repeat': len(reps) + 1, 't0': t0, 'attackMs': s['attackMs'], 'firstVoicedIndex': first,
                     'firstVoicedECents': efirst, 'firstVoicedOk': efirst is not None and abs(efirst) <= 25.0,
                     'postSilenceTransient': first2})
    tu = [i for i in range(n) if not tvoiced[i]]
    inh = [i for i in tu if pv[i]]
    first_t0 = segs[0]['t0'] if segs else 0.0
    def sil_cat(i): return 'leading' if times[i] < first_t0 - 1e-9 else 'inter_tone'
    inh_leading = [i for i in inh if sil_cat(i) == 'leading']
    inh_inter = [i for i in inh if sil_cat(i) == 'inter_tone']
    den_leading = [i for i in tu if sil_cat(i) == 'leading']
    den_inter = [i for i in tu if sil_cat(i) == 'inter_tone']
    return {
        'inherited': {'count': len(inh), 'denominator_truthUnvoiced': len(tu),
                      'sharePct': r4(100.0 * len(inh) / len(tu)) if tu else None,
                      'indices': inh, 'times': [round(times[i], 4) for i in inh],
                      'breakdown': {
                          'leading': {'count': len(inh_leading), 'den': len(den_leading), 'indices': inh_leading,
                                      'times': [round(times[i], 4) for i in inh_leading]},
                          'inter_tone': {'count': len(inh_inter), 'den': len(den_inter), 'indices': inh_inter,
                                         'times': [round(times[i], 4) for i in inh_inter]}}},
        'firstVoiced': {'repeats': reps, 'valuesCents': first_vals,
                        'allOkLe25': all(r['firstVoicedOk'] for r in reps),
                        'failedRepeats': [r['repeat'] for r in reps if not r['firstVoicedOk']]},
    }


def analyze_arm(cid, pv, pc):
    P = prep_case(cid, pv, pc)
    cls = classify(cid, P)
    res = {'case': cid, 'n': P['n'], 'truthVoiced': cls['denominators']['truthVoiced'],
           'paired': cls['denominators']['paired'], 'buckets': cls['buckets'],
           'perClass': cls['perClass'], 'events': cls['events']}
    if cid == 'SYN-07':
        res['syn07'] = syn07_details(cid, P)
    if cid == 'SYN-08':
        res['syn08'] = syn08_details(cid, P)
    return res, cls


def arm_contour_path(arm, cid):
    if arm in E2_ARMS:
        return os.path.join(E2OUT, arm, cid, 'f1-contour.json')
    return os.path.join(E7OUT, arm, cid, 'f1-contour.json')


def compare_arm(arm, base_cases, arm_cases, base_runs, arm_runs):
    """Worsening rules + matrix per manifest criteria."""
    per_case = {}
    matrix_entries = []
    for cid in CASES:
        b = base_cases[cid]; a = arm_cases[cid]
        bb = b['buckets']; ab = a['buckets']
        bc = b['perClass']; ac = a['perClass']
        diffs = {}
        for k in CLASSES:
            bn = bb[k]; an = ab[k]
            bs = bc[k]['sharePct']; as_ = ac[k]['sharePct']
            rel_growth = None
            if bs is not None and as_ is not None and bs > 0:
                rel_growth = round(100.0 * (as_ - bs) / bs, 2)
            worsened = False; single_obs = False; fixed = False; reason = []
            if bn == 0:
                if an == 1:
                    single_obs = True; reason.append('new 1 frame (single observation)')
                elif an >= 2:
                    worsened = True; reason.append(f'new {an} frames (baseline 0)')
            else:
                if an < bn:
                    fixed = True
                if an - bn > 1:
                    worsened = True; reason.append(f'+{an - bn} frames > 1')
                if rel_growth is not None and rel_growth > 10.0:
                    worsened = True; reason.append(f'share +{rel_growth}% > 10%')
            diffs[k] = {'base': bn, 'arm': an, 'delta': an - bn, 'baseSharePct': bs, 'armSharePct': as_,
                        'relativeShareGrowthPct': rel_growth, 'worsened': worsened, 'singleObservation': single_obs,
                        'fixed': fixed, 'reason': reason}
        # sustained octave events: new sustained (n>=3) runs not matching baseline same-sign runs
        bruns = base_runs[cid]; aruns = arm_runs[cid]
        def new_sustained(b_list, a_list, sign):
            news = []
            for r in a_list:
                if r['n'] < 3 or r['sign'] != sign:
                    continue
                matched = any(rb['sign'] == sign and rb['n'] >= 3 and not (r['end'] < rb['start'] - 1 or r['start'] > rb['end'] + 1) for rb in b_list)
                if not matched:
                    news.append({'start': r['start'], 'end': r['end'], 'n': r['n'], 'tStart': r['tStart'], 'dir': r['dir']})
            return news
        new_down = new_sustained(bruns, aruns, -1)
        new_up = new_sustained(bruns, aruns, +1)
        # opposite-octave: new sustained opposite of the direction that was fixed (baseline had down>0 fixed and new sustained up, or vice versa)
        base_down_runs = [r for r in bruns if r['n'] >= 3 and r['sign'] < 0]
        base_up_runs = [r for r in bruns if r['n'] >= 3 and r['sign'] > 0]
        opposite = []
        if len(new_up) > 0 and len(base_down_runs) > 0:
            opposite.append({'dir': 'up'})
        if len(new_down) > 0 and len(base_up_runs) > 0:
            opposite.append({'dir': 'down'})
        also_opposite_any = []
        # unconditional: any new sustained of opposite sign to a class that decreased in arm? manifest: any new sustained opposite-octave -> unconditional regression
        for r in new_up:
            if any(ad in ('octdown', 'range_octdown') for ad in ['octdown'] if diffs[ad]['arm'] < diffs[ad]['base']):
                also_opposite_any.append({'dir': 'up', 'run': r})
        sust = {
            'base_down_ge3': sum(1 for r in bruns if r['n'] >= 3 and r['sign'] < 0),
            'base_up_ge3': sum(1 for r in bruns if r['n'] >= 3 and r['sign'] > 0),
            'arm_down_ge3': sum(1 for r in aruns if r['n'] >= 3 and r['sign'] < 0),
            'arm_up_ge3': sum(1 for r in aruns if r['n'] >= 3 and r['sign'] > 0),
            'new_sustained_down': new_down, 'new_sustained_up': new_up,
            'new_sustained_any': len(new_down) + len(new_up),
            'new_opposite_unconditional': len(opposite) > 0 or len(also_opposite_any) > 0,
            'regression': (len(new_down) + len(new_up)) > 0,
        }
        per_case[cid] = {'classes': diffs, 'sustainedEvents': sust}
        # matrix entries
        for k in CLASSES:
            d = diffs[k]
            if d['worsened']:
                if k in ('octdown', 'octup') and sust['new_sustained_any'] > 0:
                    cat = 'Worsened same-class'
                else:
                    cat = 'Worsened same-class'
                matrix_entries.append({'case': cid, 'class': k, 'category': cat, 'base': d['base'], 'arm': d['arm'], 'reason': d['reason']})
            elif d['fixed']:
                cat = 'Fixed'
                matrix_entries.append({'case': cid, 'class': k, 'category': cat, 'base': d['base'], 'arm': d['arm']})
            elif d['singleObservation']:
                matrix_entries.append({'case': cid, 'class': k, 'category': 'Unchanged (single observation: 1 new frame)', 'base': d['base'], 'arm': d['arm']})
        for r in new_down + new_up:
            # repeated-sustained event is itself a regression even if class not worsened (should already reflect in counts, but mark explicitly)
            if not any(e['case'] == cid and e['class'] in ('octdown', 'octup') and e['category'].startswith('Worsened') for e in matrix_entries):
                matrix_entries.append({'case': cid, 'class': 'sustained-octave-' + r['dir'], 'category': 'Worsened same-class', 'run': r})
        if sust['new_opposite_unconditional']:
            matrix_entries.append({'case': cid, 'class': 'opposite-octave', 'category': 'New opposite-octave', 'runs': new_up if base_down_runs else new_down})
        # New other-class: class base==0 new >=2 / new frames in class not present in baseline and not octave classes
        # (already captured as Worsened same-class for class k; manifest matrix separates New other-class)
    # reclassify: entries for baseline==0 non-octave classes -> 'New other-class'
    for e in matrix_entries:
        if e['category'] == 'Worsened same-class' and 'class' in e and e['class'] not in ('octdown', 'octup') and e.get('base') == 0:
            e['category'] = 'New other-class'
    summary = {}
    for e in matrix_entries:
        summary[e['category']] = summary.get(e['category'], 0) + 1
    regressions = [e for e in matrix_entries if e['category'] in ('Worsened same-class', 'New opposite-octave', 'New other-class')]
    return {'perCase': per_case, 'matrixEntries': matrix_entries, 'matrixSummary': summary,
            'hasRegression': len(regressions) > 0, 'regressions': regressions}


def target_syn07(cid_res, label):
    s = cid_res['syn07']
    oc6 = s['sub6']['octaveLikeCount']
    oc6d = s['sub6']['octaveDown']
    sd6 = s['sub6_sustained_down_count']
    ok_frames = (oc6d <= 89)
    ok_sust = (sd6 <= 1)
    return {'label': label, 'sub6_octaveDownFrames': oc6d, 'sub6_octaveLikeFrames': oc6,
            'sub6_sustainedDown': sd6, 'sub6_sustainedDownRuns': s['sub6_sustained_down'],
            'frames_le_89': ok_frames, 'sustained_le_1': ok_sust,
            'targetMet': ok_frames and ok_sust,
            'condition': 'oct-down E frames sub-6 <=89 (baseline 178) AND sustained oct-down in segs6 <=1 (baseline 2)',
            'sub12': {k: s['sub12'][k] for k in ('n', 'paired', 'maxAbsCents', 'medianAbsCents', 'octaveLikeCount', 'octaveDown', 'octaveUp')},
            'sub12_sustainedDown': s['sub12_sustained_down_count'],
            'full_sustained_down': s['full_sustained_down_count']}


def main():
    manifest = json.load(open(os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json'), encoding='utf-8'))
    manifest_sha = sha_file(os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json'))
    assert manifest_sha == 'a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951', manifest_sha

    out = {'probe': 'E2-SYN+E7', 'author': '006', 'date': '2026-12-17', 'runId': RUN_ID,
           'layer': 'F1RT (primary); A4 offline descriptive separate; offline-S not pooled',
           'manifest': {'path': 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json', 'sha256': manifest_sha},
           'defs': {
               'e': 'e_i(cents) = point.cents - truthMidi_i*100; paired = out voiced && truth voiced',
               'E_sets': 'interior [t0+edge, t1-edge]: edge 50 ms (SYN-02 100 ms); SYN-10/11 all frames; SYN-12 frames inside truth segments',
               'classes': 'E1 report §0 (range / range-missed/octdown/octup / = (in-range) octave-down/up |e| in [950,1450] / onset-tail pitch,missed,inherited / other medium,gross,far,missed,false_clean / ok, ok>25)',
               'events': 'V3 strict runs over consecutive point indices (paired, octave-like, same sign) on full case sequence: n>=2 event, n>=3 sustained, n>=8 long; D_cov=((n-1)*1024+2048)/48000 ms',
               'denominators': 'per class: truthVoiced (all truth-voiced frames) / paired (truth-voiced & out-voiced frames) / truthUnvoiced (all truth-unvoiced frames) — see DEN mapping in perClass[].denName',
               'matrix': 'Fixed: baseline>0 and arm<baseline; Worsened same-class: growth >1 frame or share growth >10% (baseline>0) / >=2 frames (baseline 0); New opposite-octave: new sustained opposite-octave run; New other-class: new >=2 frames in non-octave class with baseline 0; Unchanged: equal (1 new frame on baseline 0 = single observation)',
           },
           'baseline': {'dir': 'team-m/reports/quality-gate/f1rt/out', 'runId': '20261216b'},
           'arms': {'E2': E2_ARMS, 'E7': E7_ARMS, 'A4': 'offline descriptive'}, 'cases': {}}

    base_cases = {}; base_runs = {}
    for cid in CASES:
        p = os.path.join(BASE, cid, 'f1-contour.json')
        pv, pc, _ = pts_from_contour(p)
        res, cls = analyze_arm(cid, pv, pc)
        base_cases[cid] = res
        base_runs[cid] = cls['events']['list_ge2'] if 'list_ge2' in cls['events'] else []
        base_runs[cid] = cls['events']['list_ge2']
        # keep full runs for overlap matching
        P = prep_case(cid, pv, pc)
        base_runs[cid] = v3_runs(P['eC'], P['times'])
        res['events']['list_ge2'] = [r for r in base_runs[cid] if r['n'] >= 2]
        res['contourSha256'] = sha_file(p)
    out['cases']['baseline'] = base_cases

    comp = {}
    for arm in E2_ARMS + E7_ARMS:
        arm_cases = {}; arm_runs = {}
        for cid in CASES:
            p = arm_contour_path(arm, cid)
            pv, pc, _ = pts_from_contour(p)
            res, cls = analyze_arm(cid, pv, pc)
            P = prep_case(cid, pv, pc)
            arm_cases[cid] = res
            arm_runs[cid] = v3_runs(P['eC'], P['times'])
            res['events']['list_ge2'] = [r for r in arm_runs[cid] if r['n'] >= 2]
            res['contourSha256'] = sha_file(p)
        out['cases'][arm] = arm_cases
        cmp = compare_arm(arm, base_cases, arm_cases, base_runs, arm_runs)
        # drop noisy repeated per-case run objects from matrix entries already stored; keep for report
        tgt = target_syn07(arm_cases['SYN-07'], arm)
        syn08 = {'baseline': base_cases['SYN-08']['syn08'], 'arm': arm_cases['SYN-08']['syn08']}
        comp[arm] = {'comparison': cmp, 'syn07Target': tgt, 'syn08': syn08,
                     'syn07BaselineTarget': target_syn07(base_cases['SYN-07'], 'baseline')}
    comp['baselineTarget'] = target_syn07(base_cases['SYN-07'], 'baseline')
    comp['baselineSyn08'] = base_cases['SYN-08']['syn08']
    out['comparison'] = comp

    # A4 descriptive (offline raw rows; separate; no thresholds/criteria)
    a4 = {}
    for cid in CASES:
        p = os.path.join(A4OUT, cid, 'deepest-raw.json')
        pv, pc, rows = pts_from_raw_rows(p)
        res, cls = analyze_arm(cid, pv, pc)
        res['events']['list_ge2'] = [r for r in cls['events']['list_ge2'] if r['n'] >= 2]
        res['fileSha256'] = sha_file(p)
        a4[cid] = res
    out['a4_descriptive'] = {'note': 'A4 offline deepest-min diagnostic (analyzeVocalsFrames chunkSec 0.25, preferHarmonicOctave false, tolerance 0) — raw rows, MIDI*100 as cents; separate from F1RT; no stabilizeFrames, no contour; NO thresholds/criteria/criterion applied; shown for diagnostic material only', 'cases': a4,
                            'syn07Sub6InfoOnly': {'sub6': {k: v for k, v in a4['SYN-07']['syn07']['sub6'].items() if k not in ('downFrames', 'upFrames')}, 'sustainedDown': a4['SYN-07']['syn07']['sub6_sustained_down_count']}}
    out['scripts'] = {
        'e2e7_analyze.py': sha_file(os.path.abspath(__file__)),
        'e2_capture.mjs': sha_file(os.path.join(HERE, 'e2_capture.mjs')),
        'e7_arms.test.ts': sha_file(os.path.join(HERE, 'e7_arms.test.ts')),
        'vitest.config.ts': sha_file(os.path.join(HERE, 'vitest.config.ts')),
    }
    outp = os.path.join(HERE, 'out/e2e7-result-20261217a.json')
    with open(outp, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('WROTE', outp, os.path.getsize(outp), 'sha', sha_file(outp))
    # console summary
    for arm in ['baseline'] + E2_ARMS + E7_ARMS:
        c07 = (base_cases if arm == 'baseline' else out['cases'][arm])['SYN-07']
        t = comp['baselineTarget'] if arm == 'baseline' else comp[arm]['syn07Target']
        s8 = (base_cases if arm == 'baseline' else out['cases'][arm])['SYN-08']['syn08']
        print(arm, 'SYN07sub6 octDown', t['sub6_octaveDownFrames'], 'sust', t['sub6_sustainedDown'],
              'target', t['targetMet'], '| SYN08 inh', s8['inherited']['count'], 'first', s8['firstVoiced']['valuesCents'],
              '| regr', (None if arm == 'baseline' else comp[arm]['comparison']['hasRegression']),
              'matrix', (None if arm == 'baseline' else comp[arm]['comparison']['matrixSummary']))
    a4s7 = out['a4_descriptive']['syn07Sub6InfoOnly']
    print('A4(desc only) SYN07sub6 octDown', a4s7['sub6']['octaveDown'], 'octLike', a4s7['sub6']['octaveLikeCount'], 'sust', a4s7['sustainedDown'])


if __name__ == '__main__':
    main()
