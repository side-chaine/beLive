#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · UPPER-FIX analyzer (read-only; same metric as TRIAGE/LEVERS: E3/E5 classify_frame, primary ±0.5 c, slice inner,
octave classes 950..1450, runs n>=2/n>=3, verdict fixed/worsened/unchanged by oct total)."""
import json, os, importlib.util, statistics, sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
E3 = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5')
OUT = os.path.join(HERE, 'out')
MIN_RMS = 0.012
BTH_MIDI = '/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'
REFS_DIR = '/mnt/c/Users/nikit/Desktop/Референсы'

def load_helpers():
    p = os.path.join(E3, 'e3e5_analyze.py')
    spec = importlib.util.spec_from_file_location('e3e5_analyze_ro', p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m

def make_frames(rows, s0):
    return [{'timeSec': r.get('timeSec'), 'tAbs': round(s0 + r.get('timeSec', 0), 6), 'midi': r.get('midi'), 'midiF': r.get('midiF'),
             'rms': r.get('rms'), 'depth': r.get('depth'), 'amb': r.get('amb', 0), 'octFlag': r.get('octFlag', 0),
             'tauPick': None, 'probeHarm': {}, 'probeTol0': {}} for r in rows]

def classify(frames, ref, H):
    of = []
    for i, fr in enumerate(frames):
        rn = ref.at(fr['tAbs'])
        nbq = any((frames[k].get('rms') is not None and frames[k]['rms'] < MIN_RMS) for k in (i - 1, i + 1) if 0 <= k < len(frames))
        of.append(H.classify_frame(fr, rn, None, nb_quiet=nbq))
    return of

def runs(of, idx):
    idx = sorted(idx); out = []; cur = None
    for i in idx:
        f = of[i]; e = f.get('e')
        ok = bool(f.get('paired') and e is not None and 950 <= abs(e) <= 1450)
        d = ('up' if e > 0 else 'down') if ok else None
        if ok:
            if cur is not None and cur['last'] == i - 1 and cur['dir'] == d:
                cur['last'] = i; cur['n'] += 1
            else:
                if cur: out.append(cur)
                cur = {'first': i, 'last': i, 'n': 1, 'dir': d}
        else:
            if cur: out.append(cur); cur = None
    if cur: out.append(cur)
    return [{'dir': r['dir'], 'n': r['n'], 'tStart': round(of[r['first']]['tAbs'], 3), 'tEnd': round(of[r['last']]['tAbs'], 3)} for r in out]

def scope(of, idx):
    idx = sorted(idx)
    C = Counter(of[i]['class'] for i in idx)
    rr = runs(of, idx)
    up_runs = [r for r in rr if r['dir'] == 'up']; down_runs = [r for r in rr if r['dir'] == 'down']
    return {'n': len(idx), 'classes': {k: v for k, v in C.items() if v}, 'oct_down': C.get('octave_down', 0), 'oct_up': C.get('octave_up', 0),
            'oct_total': C.get('octave_down', 0) + C.get('octave_up', 0), 'anomaly': sum(1 for i in idx if of[i]['anomaly']),
            'up_runs_ge2': len([r for r in up_runs if r['n'] >= 2]), 'up_runs_ge3': len([r for r in up_runs if r['n'] >= 3]),
            'up_runs_total': len(up_runs), 'down_runs_ge2': len([r for r in down_runs if r['n'] >= 2]), 'down_runs_ge3': len([r for r in down_runs if r['n'] >= 3]),
            'up_list_ge2': [r for r in up_runs if r['n'] >= 2], 'down_list_ge3': [r for r in down_runs if r['n'] >= 3]}

def diff(base_of, arm_of, idx, base_m, arm_m):
    idx = sorted(idx)
    def cnt(of, cls): return sum(1 for i in idx if of[i]['class'] == cls)
    new_up = sum(1 for i in idx if arm_of[i]['class'] == 'octave_up' and base_of[i]['class'] != 'octave_up')
    new_down = sum(1 for i in idx if arm_of[i]['class'] == 'octave_down' and base_of[i]['class'] != 'octave_down')
    lost_up = sum(1 for i in idx if base_of[i]['class'] == 'octave_up' and arm_of[i]['class'] != 'octave_up')
    lost_down = sum(1 for i in idx if base_of[i]['class'] == 'octave_down' and arm_of[i]['class'] != 'octave_down')
    clean_to_oct = sum(1 for i in idx if base_of[i]['class'] in ('ok', 'small') and arm_of[i]['class'] in ('octave_down', 'octave_up'))
    anom_to_ok = sum(1 for i in idx if base_of[i]['class'] in ('octave_down', 'octave_up', 'gross', 'far', 'missed') and arm_of[i]['class'] == 'ok')
    b_o, a_o = base_m['oct_total'], arm_m['oct_total']
    verdict = 'fixed' if a_o < b_o else ('worsened' if a_o > b_o else 'unchanged')
    return {'verdict': verdict, 'oct_base': b_o, 'oct_arm': a_o, 'oct_delta': a_o - b_o, 'up': [base_m['oct_up'], arm_m['oct_up']], 'down': [base_m['oct_down'], arm_m['oct_down']],
            'new_up': new_up, 'new_down': new_down, 'lost_up': lost_up, 'lost_down': lost_down, 'clean_to_oct': clean_to_oct, 'anom_to_ok': anom_to_ok,
            'missed': [cnt(base_of, 'missed'), cnt(arm_of, 'missed')], 'far': [cnt(base_of, 'far'), cnt(arm_of, 'far')], 'gross': [cnt(base_of, 'gross'), cnt(arm_of, 'gross')], 'ok': [cnt(base_of, 'ok'), cnt(arm_of, 'ok')]}

def main():
    H = load_helpers()
    smf_notes, Ref, classify_frame = H.smf_notes, H.Ref, H.classify_frame
    _, bnotes = smf_notes(BTH_MIDI); ref_bth = Ref(bnotes)
    prereg = json.load(open(os.path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), encoding='utf-8'))
    track_refs = {}
    for tr, info in prereg['tracks'].items():
        _, notes = smf_notes(os.path.join(REFS_DIR, info['midi']))
        track_refs[tr] = Ref(notes)
    cases = []
    manifest = json.load(open(os.path.join(ROOT, 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json'), encoding='utf-8'))
    for w in manifest['windows']:
        cases.append({'case': w['id'], 'dataset': 'BTH9', 'time': w['time'], 't0': w['time_s'], 's0': w['slice']['start_s'], 'dur': w['slice']['dur_s'], 'ref': ref_bth})
    m2 = json.load(open(os.path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/bth-2m10/slice-meta.json'), encoding='utf-8'))
    cases.append({'case': 'BTH-2M10', 'dataset': 'BTH-2M10', 'time': '2:10', 't0': 130.0, 's0': m2['slice']['start_s'], 'dur': m2['slice']['dur_s'], 'ref': ref_bth})
    for w in prereg['selection']['windows']:
        sm = json.load(open(os.path.join(E3, 'out/slices', w['adj'], 'slice-meta.json'), encoding='utf-8'))
        cases.append({'case': w['adj'], 'dataset': 'A-15', 'time': w['timecode'], 'track': w['track_code'], 'direction': w['direction'],
                      't0': w['time_start_s'], 's0': sm['slice_start_s'], 'dur': sm['slice_dur_s'], 'ref': track_refs[w['track_code']]})
    variants = sys.argv[1:] if len(sys.argv) > 1 else sorted([d for d in os.listdir(OUT) if os.path.isdir(os.path.join(OUT, d)) and d != 'base'])
    variants = ['base'] + [v for v in variants if v != 'base']
    res = {'variants': {}, 'cases': [c['case'] for c in cases]}
    # pre-load base
    cache = {}
    def load_variant(vid, scope_name):
        out = {}
        for c in cases:
            p = os.path.join(OUT, vid, c['dataset'], c['case'], scope_name + '-rows.json')
            if not os.path.exists(p): continue
            rows = json.load(open(p, encoding='utf-8'))
            fr = make_frames(rows, c['s0'])
            of = classify(fr, c['ref'], H) if False else None
            out[c['case']] = (fr, None)
        return out
    base_cache = {}
    for c in cases:
        rows = json.load(open(os.path.join(OUT, 'base', c['dataset'], c['case'], 'raw-rows.json'), encoding='utf-8'))
        fr = make_frames(rows, c['s0']); of = classify(fr, c['ref'], H)
        prim = [i for i, f in enumerate(fr) if c['t0'] - 0.5 - 1e-9 <= f['tAbs'] <= c['t0'] + 0.5 + 1e-9]
        inner = [i for i, f in enumerate(fr) if c['s0'] + 0.5 - 1e-9 <= f['tAbs'] <= c['s0'] + c['dur'] - 0.5 + 1e-9]
        base_cache[c['case']] = {'fr': fr, 'of': of, 'prim': prim, 'inner': inner}
    for vid in variants:
        vres = {'cases': {}, 'summary': {}}
        for c in cases:
            p_raw = os.path.join(OUT, vid, c['dataset'], c['case'], 'raw-rows.json'); p_stab = os.path.join(OUT, vid, c['dataset'], c['case'], 'stab-rows.json')
            if not (os.path.exists(p_raw) and os.path.exists(p_stab)): continue
            out = {'case': c['case'], 'dataset': c['dataset'], 'time': c['time']}
            for scope_name, fl in (('raw', p_raw), ('stab', p_stab)):
                rows = json.load(open(fl, encoding='utf-8'))
                fr = make_frames(rows, c['s0']); of = classify(fr, c['ref'], H)
                prim = [i for i, f in enumerate(fr) if c['t0'] - 0.5 - 1e-9 <= f['tAbs'] <= c['t0'] + 0.5 + 1e-9]
                inner = [i for i, f in enumerate(fr) if c['s0'] + 0.5 - 1e-9 <= f['tAbs'] <= c['s0'] + c['dur'] - 0.5 + 1e-9]
                bm_p, bm_i = scope(base_cache[c['case']]['of'], base_cache[c['case']]['prim']), scope(base_cache[c['case']]['of'], base_cache[c['case']]['inner'])
                am_p, am_i = scope(of, prim), scope(of, inner)
                out[scope_name] = {'primary': am_p, 'slice': am_i,
                                   'diff_primary': diff(base_cache[c['case']]['of'], of, prim, bm_p, am_p) if vid != 'base' else None,
                                   'diff_slice': diff(base_cache[c['case']]['of'], of, inner, bm_i, am_i) if vid != 'base' else None}
            vres['cases'][c['case']] = out
        # summaries
        for scope_name in ('raw', 'stab'):
            for layer, key in (('primary', 'diff_primary'), ('slice', 'diff_slice')):
                fixed = []; worsened = []; unchanged = []
                for c in cases:
                    cid = c['case']
                    if cid not in vres['cases'] or vres['cases'][cid].get(scope_name) is None: continue
                    d = vres['cases'][cid][scope_name].get(key)
                    if not d: continue
                    (fixed if d['verdict'] == 'fixed' else worsened if d['verdict'] == 'worsened' else unchanged).append(cid)
                vres['summary'][f'{scope_name}_{layer}'] = {'fixed': fixed, 'worsened': worsened, 'unchanged': unchanged,
                                                           'n_fixed': len(fixed), 'n_worsened': len(worsened), 'n_unchanged': len(unchanged)}
        res['variants'][vid] = vres
    jp = os.path.join(HERE, 'out', 'analysis.json')
    json.dump(res, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('WROTE', jp)
    # print compact table
    for vid in variants:
        v = res['variants'][vid]
        if vid == 'base': continue
        print('====', vid, '| summary raw_primary', v['summary']['raw_primary']['n_fixed'], '/', v['summary']['raw_primary']['n_worsened'], '| raw_slice', v['summary']['raw_slice']['n_fixed'], '/', v['summary']['raw_slice']['n_worsened'], '| stab_primary', v['summary']['stab_primary']['n_fixed'], '/', v['summary']['stab_primary']['n_worsened'], '| stab_slice', v['summary']['stab_slice']['n_fixed'], '/', v['summary']['stab_slice']['n_worsened'])
        for c in cases:
            if c['case'] not in v['cases']: continue
            cc = v['cases'][c['case']]
            r = cc['raw']; s = cc['stab']
            if c['dataset'] == 'A-15' and not (r['diff_slice'] and r['diff_slice']['verdict'] != 'unchanged' or r['diff_primary'] and r['diff_primary']['verdict'] != 'unchanged'):
                continue
            print(f"  {c['case']} ({c['time']}) rawP up {r['primary']['oct_up']} dn {r['primary']['oct_down']} (v={r['diff_primary']['verdict'] if r['diff_primary'] else '-'}) | rawS up {r['slice']['oct_up']} dn {r['slice']['oct_down']} runsUp2 {r['slice']['up_runs_ge2']} (v={r['diff_slice']['verdict'] if r['diff_slice'] else '-'}) | stabS up {s['slice']['oct_up']} dn {s['slice']['oct_down']} (v={s['diff_slice']['verdict'] if s['diff_slice'] else '-'})")

if __name__ == '__main__':
    main()
