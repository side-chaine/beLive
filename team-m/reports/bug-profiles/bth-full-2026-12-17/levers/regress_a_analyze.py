#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · minimal A-slices regression check for subharmonicLift arm vs E3/E5 baseline raw rows (read-only).
Baseline = e3e5/out/e3/ADJ-xx/frames.ndjson (same baseline analyze opts); arm = levers/out/regress-a/subharmonicLift/ADJ-xx/raw-rows.json.
Exploratory; NOT a gate. Writes levers/out/regress-a-result.json."""
import json, os, hashlib, importlib.util, statistics
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
E3 = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5')
OUT = os.path.join(HERE, 'out')
ARM_DIR = os.path.join(OUT, 'regress-a', 'subharmonicLift')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def load_helpers():
    p = os.path.join(E3, 'e3e5_analyze.py')
    spec = importlib.util.spec_from_file_location('e3e5_analyze_ro2', p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m, p


def classify(frames, ref, classify_frame):
    of = []
    for i, fr in enumerate(frames):
        rn = ref.at(fr['tAbs'])
        nbq = any((frames[k].get('rms') is not None and frames[k]['rms'] < 0.012) for k in (i - 1, i + 1) if 0 <= k < len(frames))
        of.append(classify_frame(fr, rn, None, nb_quiet=nbq))
    return of


def metrics(of, idx):
    idx = sorted(idx)
    C = Counter(of[i]['class'] for i in idx)
    A = Counter(of[i]['branch'] for i in idx if of[i]['anomaly'])
    runs = []; cur = None
    for i in idx:
        f = of[i]; e = f.get('e')
        ok = bool(f.get('paired') and e is not None and 950 <= abs(e) <= 1450)
        d = ('up' if e > 0 else 'down') if ok else None
        if ok:
            if cur is not None and cur['last'] == i - 1 and cur['dir'] == d:
                cur['last'] = i; cur['n'] += 1
            else:
                if cur: runs.append(cur)
                cur = {'first': i, 'last': i, 'n': 1, 'dir': d}
        else:
            if cur: runs.append(cur); cur = None
    if cur: runs.append(cur)
    return {'n': len(idx), 'classes': {k: C.get(k, 0) for k in ['ok', 'small', 'octave_down', 'octave_up', 'gross', 'far', 'missed', 'silence', 'out_while_ref_gap'] if C.get(k, 0)},
            'anomaly': sum(1 for i in idx if of[i]['anomaly']), 'branches': {k: v for k, v in A.items() if k is not None},
            'v3': {'ge2': len([r for r in runs if r['n'] >= 2]), 'sustained_ge3': len([r for r in runs if r['n'] >= 3]), 'long_ge8': len([r for r in runs if r['n'] >= 8]),
                   'down_ge3': len([r for r in runs if r['n'] >= 3 and r['dir'] == 'down']), 'up_ge3': len([r for r in runs if r['n'] >= 3 and r['dir'] == 'up']),
                   'list_ge3': [{'dir': r['dir'], 'n': r['n'], 'tStart': round(of[r['first']]['tAbs'], 3)} for r in runs if r['n'] >= 3]}}


def main():
    H, e3_helpers = load_helpers()
    smf_notes, Ref, classify_frame = H.smf_notes, H.Ref, H.classify_frame
    prereg = json.load(open(os.path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), encoding='utf-8'))
    refs = {}
    for tr, info in prereg['tracks'].items():
        _, notes = smf_notes(os.path.join('/mnt/c/Users/nikit/Desktop/Референсы', info['midi']))
        refs[tr] = Ref(notes)
    meta = json.load(open(os.path.join(OUT, 'regress-a', 'run-regress-a.json'), encoding='utf-8'))
    res = {'probe': 'BTH-FULL-LEVERS-REGRESS-A', 'author': '006', 'arm': 'subharmonicLift', 'status': 'EXPLORATORY minimal regression; NOT a gate',
           'baseline': {'path': 'e3e5/out/e3/ADJ-xx/frames.ndjson', 'note': 'E3/E5 baseline raw frames (same analyze opts: chunkSec 0.25, octMode off, octaveDipLift false, harm1, evidence/sublift off)'},
           'arm': {'path': 'levers/out/regress-a/subharmonicLift/ADJ-xx/raw-rows.json', 'opts': {'chunkSec': 0.25, 'octMode': 'off', 'octaveDipLift': False, 'subharmonicLift': True}},
           'slices': {'source': 'e3e5/out/slices/ADJ-xx/slice.wav', 'count': len(meta.get('cases', {}))},
           'scripts': {'regress_a_runner.mjs': meta.get('scriptSha'), 'regress_a_analyze.py': sha(os.path.abspath(__file__)), 'e3e5_analyze.py': sha(e3_helpers)},
           'windows': {}}
    tot = {'primary': {'base': 0, 'arm': 0, 'new_down': 0, 'new_up': 0, 'lost_down': 0, 'lost_up': 0, 'fixed': [], 'worsened': [], 'unchanged': []},
           'slice': {'base': 0, 'arm': 0, 'new_down': 0, 'new_up': 0, 'lost_down': 0, 'lost_up': 0, 'fixed': [], 'worsened': [], 'unchanged': []}}
    for w in prereg['selection']['windows']:
        aid = w['adj']; tr = w['track_code']; t0 = float(w['time_start_s']); ref = refs[tr]
        sm = json.load(open(os.path.join(E3, 'out/slices', aid, 'slice-meta.json'), encoding='utf-8'))
        s0 = sm['slice_start_s']; sdur = sm['slice_dur_s']
        base_lines = [json.loads(l) for l in open(os.path.join(E3, 'out/e3', aid, 'frames.ndjson'), encoding='utf-8') if l.strip()]
        base_fr = []
        for fr in base_lines:
            base_fr.append({'timeSec': fr.get('timeSec'), 'tAbs': fr['tAbs'], 'midi': fr.get('midi'), 'midiF': fr.get('midiF'), 'rms': fr.get('rms'), 'depth': fr.get('depth'), 'amb': fr.get('amb', 0), 'octFlag': fr.get('octFlag', 0), 'tauPick': fr.get('tauPick'), 'probeHarm': fr.get('probeHarm') or {}, 'probeTol0': fr.get('probeTol0') or {}})
        arm_rows = json.load(open(os.path.join(ARM_DIR, aid, 'raw-rows.json'), encoding='utf-8'))
        arm_fr = []
        for r in arm_rows:
            arm_fr.append({'timeSec': r['timeSec'], 'tAbs': round(s0 + r['timeSec'], 6), 'midi': r.get('midi'), 'midiF': r.get('midiF'), 'rms': r.get('rms'), 'depth': r.get('depth'), 'amb': r.get('amb', 0), 'octFlag': r.get('octFlag', 0), 'tauPick': None, 'probeHarm': {}, 'probeTol0': {}})
        base_of = classify(base_fr, ref, classify_frame); arm_of = classify(arm_fr, ref, classify_frame)
        prim = [i for i, f in enumerate(base_fr) if t0 - 0.5 - 1e-9 <= f['tAbs'] <= t0 + 0.5 + 1e-9]
        inner = [i for i, f in enumerate(base_fr) if s0 + 0.5 - 1e-9 <= f['tAbs'] <= s0 + sdur - 0.5 + 1e-9]
        wrec = {'adj': aid, 'track': tr, 'timecode': w.get('timecode'), 'time_s': t0, 'direction': w['direction'], 'window_class': w.get('window_class'), 'slice': {'start_s': s0, 'dur_s': sdur, 'wavSha256': sm['slice_sha256']['slice.wav'], 'mp3ShaOk': sm.get('mp3_sha_ok')}}
        for scope, idx in (('primary', prim), ('slice', inner)):
            bm = metrics(base_of, idx); am = metrics(arm_of, idx)
            idx = sorted(idx)
            bd = bm['classes'].get('octave_down', 0); bu = bm['classes'].get('octave_up', 0); ad = am['classes'].get('octave_down', 0); au = am['classes'].get('octave_up', 0)
            new_down = sum(1 for i in idx if arm_of[i]['class'] == 'octave_down' and base_of[i]['class'] != 'octave_down')
            new_up = sum(1 for i in idx if arm_of[i]['class'] == 'octave_up' and base_of[i]['class'] != 'octave_up')
            lost_down = sum(1 for i in idx if base_of[i]['class'] == 'octave_down' and arm_of[i]['class'] != 'octave_down')
            lost_up = sum(1 for i in idx if base_of[i]['class'] == 'octave_up' and arm_of[i]['class'] != 'octave_up')
            clean_to_oct = sum(1 for i in idx if base_of[i]['class'] in ('ok', 'small') and arm_of[i]['class'] in ('octave_down', 'octave_up'))
            anom_to_ok = sum(1 for i in idx if base_of[i]['class'] in ('octave_down', 'octave_up', 'gross', 'far', 'missed') and arm_of[i]['class'] == 'ok')
            bo, ao = bd + bu, ad + au
            verdict = 'fixed' if ao < bo else ('worsened' if ao > bo else 'unchanged')
            wrec[scope] = {'base': bm, 'arm': am, 'oct_base': bo, 'oct_arm': ao, 'oct_delta': ao - bo, 'verdict': verdict,
                           'down': {'base': bd, 'arm': ad}, 'up': {'base': bu, 'arm': au},
                           'new_down': new_down, 'new_up': new_up, 'lost_down': lost_down, 'lost_up': lost_up,
                           'clean_to_oct': clean_to_oct, 'anom_to_ok': anom_to_ok,
                           'overturned': {k: {'base': bm['classes'].get(k, 0), 'arm': am['classes'].get(k, 0), 'delta': am['classes'].get(k, 0) - bm['classes'].get(k, 0)} for k in ['gross', 'far', 'missed']}}
            tt = tot[scope]; tt['base'] += bo; tt['arm'] += ao; tt['new_down'] += new_down; tt['new_up'] += new_up; tt['lost_down'] += lost_down; tt['lost_up'] += lost_up; tt[verdict].append(aid)
        res['windows'][aid] = wrec
    res['summary'] = {s: {k: v for k, v in tot[s].items()} for s in ['primary', 'slice']}
    res['summary']['fixed_primary'] = len(tot['primary']['fixed']); res['summary']['worsened_primary'] = len(tot['primary']['worsened']); res['summary']['unchanged_primary'] = len(tot['primary']['unchanged'])
    res['summary']['fixed_slice'] = len(tot['slice']['fixed']); res['summary']['worsened_slice'] = len(tot['slice']['worsened']); res['summary']['unchanged_slice'] = len(tot['slice']['unchanged'])
    res['meta'] = {'runner': meta.get('runner'), 'scriptSha': meta.get('scriptSha'), 'asserts': meta.get('asserts'), 'tree': meta.get('tree'), 'runJsonSha': sha(os.path.join(OUT, 'regress-a', 'run-regress-a.json'))}
    out = os.path.join(OUT, 'regress-a-result.json')
    open(out, 'w', encoding='utf-8').write(json.dumps(res, ensure_ascii=False, indent=1) + '\n')
    print('WROTE', out, os.path.getsize(out), 'sha', sha(out))
    print('SUMMARY primary', json.dumps(res['summary']['primary'], ensure_ascii=False)[:500])
    print('SUMMARY slice', json.dumps(res['summary']['slice'], ensure_ascii=False)[:500])


if __name__ == '__main__':
    main()
