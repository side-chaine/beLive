#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · UPPER-BRANCHES analyzer (read-only; OWNER decision 17.12 ~22:35 revert PILOT 2; baseline restored).
Uses existing BTH-FULL TRIAGE frames (probes) for 1:20/1:27/1:33/2:01 + fresh probe frames for 2:10 (upper_probe_runner.mjs, baseline).
Classifier = e3e5_analyze.classify_frame (same thresholds; no new params). Writes out/UPPER-BRANCHES-2026-12-17.json."""
import json, os, importlib.util, hashlib, statistics, datetime
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
TRIAGE_OUT = os.path.join(HERE, '..', 'triage', 'out')
MANIFEST = os.path.join(HERE, '..', 'manifest.json')
LEVERS = os.path.join(HERE, '..', 'LEVERS-SWEEP-2026-12-17.json')
PROBE_OUT = os.path.join(HERE, 'out', 'BTH-2M10')
B2 = os.path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/bth-2m10')
OUT = os.path.join(HERE, 'out')
MIDI = '/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'
MIN_RMS = 0.012; SR = 48000

def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def r2(x): return None if x is None else round(x, 2)
def r3(x): return None if x is None else round(x, 3)
def r4(x): return None if x is None else round(x, 4)

spec = importlib.util.spec_from_file_location('e3e5_analyze_ro', os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py'))
H = importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
info, notes = H.smf_notes(MIDI)
ref = H.Ref(notes)

def classify_frames(frames):
    of = []
    for i, fr in enumerate(frames):
        rn = ref.at(fr['tAbs'])
        nb = any((frames[k].get('rms') is not None and frames[k]['rms'] < MIN_RMS) for k in (i - 1, i + 1) if 0 <= k < len(frames))
        of.append(H.classify_frame(fr, rn, None, nb_quiet=nb))
    return of

def is_up(o):
    return bool(o['paired'] and o['e'] is not None and 950 <= o['e'] <= 1450)

def runs_of(flags, of):
    runs = []; cur = None
    for i in flags:
        if cur and cur['last'] == i - 1: cur['last'] = i; cur['n'] += 1
        else:
            if cur: runs.append(cur)
            cur = {'first': i, 'last': i, 'n': 1}
    if cur: runs.append(cur)
    out = []
    for r in runs:
        seg = [of[i] for i in range(r['first'], r['last'] + 1)]
        es = [abs(f['e']) for f in seg if f['e'] is not None]
        br = Counter(f['branch'] for f in seg if f['branch'])
        out.append({'start_i': r['first'], 'end_i': r['last'], 'n': r['n'], 'tStart': r4(seg[0]['tAbs']), 'tEnd': r4(seg[-1]['tAbs']),
                    'durMs': round(((r['n'] - 1) * 1024 + 2048) / SR * 1000.0, 1),
                    'medE': r2(statistics.median(es)) if es else None,
                    'branches': {k: v for k, v in br.most_common()},
                    'depthMed': r2(statistics.median([f['depth'] for f in seg if f['depth'] is not None]))})
    return out

def stab_up(frames, inner, prim):
    su = []
    for i in inner:
        st = frames[i].get('stab') or {}
        rn = ref.at(frames[i]['tAbs'])
        if st.get('midiF') is not None and rn:
            e = st['midiF'] * 100.0 - rn['midi'] * 100.0
            if 950 <= e <= 1450: su.append(i)
    sp = [i for i in prim if i in set(su)]
    return su, sp

def window_block(wid, time, time_s, s0, dur, frames, frame_meta):
    of = classify_frames(frames)
    prim = [i for i, f in enumerate(frames) if time_s - 0.5 - 1e-9 <= f['tAbs'] <= time_s + 0.5 + 1e-9]
    inner = [i for i, f in enumerate(frames) if s0 + 0.5 - 1e-9 <= f['tAbs'] <= s0 + dur - 0.5 + 1e-9]
    up = [i for i in inner if is_up(of[i])]
    up_prim = [i for i in prim if is_up(of[i])]
    runs = runs_of(up, of)
    prim_runs = runs_of(up_prim, of)
    su, sp = stab_up(frames, inner, prim)
    stab_runs = runs_of(su, of)
    # onset breakdown for onset_tail up frames
    onset_b = 0; onset_q = 0
    for i in up:
        f = of[i]
        if f['branch'] == 'onset_tail':
            rs, re_ = f.get('refStart'), f.get('refEnd')
            b = (rs is not None and abs(f['tAbs'] - rs) <= 0.05) or (re_ is not None and abs(f['tAbs'] - re_) <= 0.05)
            if b: onset_b += 1
            else: onset_q += 1
    ratios = []
    for i in up:
        tp = of[i]['tauPick']; rm = of[i]['refMidi']
        if tp and rm is not None:
            ratios.append(tp / (SR / (440.0 * 2 ** ((rm - 69) / 12.0))))
    # raw→stab survival per run
    su_set = set(su)
    for r in runs:
        r['inPrimary'] = bool(set(range(r['start_i'], r['end_i'] + 1)) & set(prim))
        r['stabSurviveFrames'] = sum(1 for i in range(r['start_i'], r['end_i'] + 1) if i in su_set)
    probe_fix = Counter()
    for i in up:
        b = of[i]['branch']
        if b == 'octave_up_tolerance_first_min': probe_fix['tol0_fixes'] += 1
        elif b == 'octave_up_prefer_harmonic': probe_fix['harm_fixes'] += 1
        elif b == 'octave_2tau_other': probe_fix['neither_fixes'] += 1
    return {
        'id': wid, 'time': time, 'time_s': time_s, 'slice': {'start_s': s0, 'dur_s': dur, 'frames': frame_meta},
        'raw': {
            'slice_up_count': len(up), 'slice_up_share_pct': round(100.0 * len(up) / len(inner), 1),
            'slice_up_branches': {k: v for k, v in Counter(of[i]['branch'] for i in up).most_common()},
            'slice_up_runs': runs,
            'primary_up_count': len(up_prim),
            'primary_up_branches': {k: v for k, v in Counter(of[i]['branch'] for i in up_prim).most_common()},
            'primary_up_runs': prim_runs,
            'onset_tail_split': {'at_ref_boundary_0p05': onset_b, 'adjacent_quiet_only': onset_q},
            'tauPick_over_trueTau_median': r3(statistics.median(ratios)) if ratios else None,
            'probe_fixes_on_up_frames': dict(probe_fix),
        },
        'stab': {
            'slice_up_count': len(su), 'slice_up_runs': stab_runs,
            'primary_up_count': len(sp),
            'note': 'stabilizeFrames: median-5 по midi (только голосовые) + сворачивание midiF в ±6 полутонов от медианы; изолированные спайки уходят, серии ≥3–5 кадров в окне выживают'
        },
    }

man = json.load(open(MANIFEST, encoding='utf-8'))
win = {w['id']: w for w in man['windows']}
windows = {}
for wid in ['BTH-FULL-02', 'BTH-FULL-03', 'BTH-FULL-04', 'BTH-FULL-05']:
    w = win[wid]
    path = os.path.join(TRIAGE_OUT, wid, 'frames.ndjson')
    frames = [json.loads(l) for l in open(path, encoding='utf-8') if l.strip()]
    cm = json.load(open(os.path.join(TRIAGE_OUT, wid, 'call-meta.json'), encoding='utf-8'))
    windows[wid] = window_block(wid, w['time'], w['time_s'], w['slice']['start_s'], w['slice']['dur_s'], frames,
        {'path': f'triage/out/{wid}/frames.ndjson', 'sha256': sha(path), 'source': 'BTH-FULL TRIAGE (baseline frames + probes)'})
pmeta = json.load(open(os.path.join(PROBE_OUT, 'call-meta.json'), encoding='utf-8'))
frames = [json.loads(l) for l in open(os.path.join(PROBE_OUT, 'frames.ndjson'), encoding='utf-8') if l.strip()]
windows['BTH-2M10'] = window_block('BTH-2M10', '2:10', 130.0, 125.0, 10.0, frames,
    {'path': 'upper-branches/out/BTH-2M10/frames.ndjson', 'sha256': sha(os.path.join(PROBE_OUT, 'frames.ndjson')), 'source': 'upper_probe_runner.mjs (baseline post-revert + probes)'})
windows['BTH-2M10']['slice']['wav_sha256'] = pmeta['slice']['wavSha256']
windows['BTH-2M10']['slice']['sliceShaOk'] = pmeta['slice']['sliceShaOk']

# aggregate
agg = {'slice_up_total': 0, 'slice_up_branches': Counter(), 'primary_up_total': 0, 'primary_up_branches': Counter(),
       'stab_slice_up_total': 0, 'stab_primary_up_total': 0, 'onset_boundary': 0, 'onset_quiet': 0}
for wid, b in windows.items():
    agg['slice_up_total'] += b['raw']['slice_up_count']
    agg['slice_up_branches'].update(b['raw']['slice_up_branches'])
    agg['primary_up_total'] += b['raw']['primary_up_count']
    agg['primary_up_branches'].update(b['raw']['primary_up_branches'])
    agg['stab_slice_up_total'] += b['stab']['slice_up_count']
    agg['stab_primary_up_total'] += b['stab']['primary_up_count']
    agg['onset_boundary'] += b['raw']['onset_tail_split']['at_ref_boundary_0p05']
    agg['onset_quiet'] += b['raw']['onset_tail_split']['adjacent_quiet_only']
agg['slice_up_branches'] = {k: v for k, v in agg['slice_up_branches'].most_common()}
agg['primary_up_branches'] = {k: v for k, v in agg['primary_up_branches'].most_common()}
agg['slice_up_share_pct'] = {k: round(100.0 * v / agg['slice_up_total'], 1) for k, v in agg['slice_up_branches'].items()}

# lever arms facts
lv = json.load(open(LEVERS, encoding='utf-8'))
armtab = {}
for wid in ['BTH-FULL-02', 'BTH-FULL-03', 'BTH-FULL-04', 'BTH-FULL-05']:
    armtab[wid] = {}
    for a in lv['arms']:
        w = lv['arms'][a]['windows'].get(wid) or {}
        r = w.get('raw', {})
        s = w.get('stab', {})
        armtab[wid][a] = {'slice_up': r.get('slice', {}).get('classes', {}).get('octave_up', 0),
                          'slice_down': r.get('slice', {}).get('classes', {}).get('octave_down', 0),
                          'primary_up': r.get('primary', {}).get('classes', {}).get('octave_up', 0),
                          'stab_slice_up': s.get('slice', {}).get('classes', {}).get('octave_up', 0)}
# 2:10 arms from BTH-2M10 (baseline/subharmonicLift, fresh context; read-only from earlier report)
b2 = json.load(open(os.path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/BTH-2M10-2026-12-17.json'), encoding='utf-8'))
armtab['BTH-2M10'] = {
    'baseline': {'slice_up': b2['arms']['baseline']['slice']['oct_up'], 'slice_down': b2['arms']['baseline']['slice']['oct_down'], 'primary_up': b2['arms']['baseline']['primary']['oct'], 'stab_slice_up': b2['arms']['baseline']['stab_slice']['oct_up']},
    'subharmonicLift': {'slice_up': b2['arms']['subharmonicLift']['slice']['oct_up'], 'slice_down': b2['arms']['subharmonicLift']['slice']['oct_down'], 'primary_up': b2['arms']['subharmonicLift']['primary']['oct'], 'stab_slice_up': b2['arms']['subharmonicLift']['stab_slice']['oct_up']},
}

result = {
    'id': 'UPPER-BRANCHES-2026-12-17', 'author': '006 (Диагност, WSL/Linux)', 'to': '007 / OWNER',
    'created_at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
    'status': 'read-only разбор; без правок кода, без новых параметров/порогов',
    'context': 'OWNER decision 17.12 ~22:35: PILOT 2 (subharmonicLift:true) REVERTED (operator MICRO-PACK 04); baseline restored',
    'scope_windows': ['1:20', '1:27', '1:33', '2:01', '2:10'],
    'sources': {
        'triage_manifest': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json', 'sha256': sha(MANIFEST)},
        'triage_frames_note': 'BTH-FULL TRIAGE frames.ndjson (baseline analyzeVocalsFrames + direct probeHarm/probeTol0, octDebug)',
        'bth_2m10_probe': {'runner': 'upper-branches/upper_probe_runner.mjs', 'runner_sha256': sha(os.path.join(HERE, 'upper_probe_runner.mjs')), 'call_meta_sha256': sha(os.path.join(PROBE_OUT, 'call-meta.json')), 'frames_sha256': sha(os.path.join(PROBE_OUT, 'frames.ndjson')), 'slice_wav_sha256': pmeta['slice']['wavSha256'], 'sliceShaOk': pmeta['slice']['sliceShaOk'], 'optsKey': pmeta['identity']['optionsKeyRaw'], 'urlSearch': pmeta['urlFlags']['search'], 'algorithmVersion': pmeta['algorithmVersion'], 'freshBrowser': pmeta['freshBrowser'], 'freshContext': pmeta['freshContext'], 'tree_same': pmeta['tree']['same'], 'srcPorcelain': pmeta['tree']['after']['srcPorcelain'], 'pageErrors': len(pmeta['pageErrors'])},
        'levers_sweep': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/LEVERS-SWEEP-2026-12-17.json', 'sha256': sha(LEVERS)},
        'bth_2m10_report': {'path': 'team-m/reports/pilot-sublift-2026-12-17/BTH-2M10-2026-12-17.json', 'sha256': sha(os.path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17/BTH-2M10-2026-12-17.json'))},
        'midi_reference': {'path': 'BTH_vocals Melody.mid', 'sha256': sha(MIDI)},
    },
    'method': 'E3/E5 classifier (e3e5_analyze.classify_frame: MIN_RMS=0.012, |e| bands 950..1450 octave, branch priority range_edge → depth_conf_fail → missed → onset_tail (ref start/end ±0.05 s или тихий сосед) → probes (harm/tol0) → octave_*_tolerance_first_min / octave_*_prefer_harmonic / octave_2tau_other). Stabilize layer = stab rows из frames.ndjson. Без новых порогов.',
    'windows': windows,
    'aggregate': agg,
    'lever_arms': armtab,
    'code_refs': {
        'detectFrameMidi_tolerance_first_min': 'src/sandbox702/upcoming-notes.ts:234-238 (tolerance=opts.tolerance??0.10 :234; цикл первого локального минимума :236-238)',
        'preferHarmonicOctave_lengthen': 'src/sandbox702/upcoming-notes.ts:244-248 (2τ если fundamentalAbsent)',
        'octMode_fundamental': 'src/sandbox702/upcoming-notes.ts:307-327 (descentByPeriodGain ±k: спуск вниз, :319)',
        'stabilizeFrames': 'src/sandbox702/upcoming-notes.ts:405-470 (медиана-5 midi :410-421; midiF в ±6 от midi :423-436; octaveDipLift :450-469)',
        'subharmonicLift_layer': 'src/sandbox702/pitch/subharmonic-lift.ts:155-262 (Проход 1 rC :167-188; подъём +12 :216-223; деспайк медианой-5 :233-258)',
        'depth_gate': 'src/sandbox702/upcoming-notes.ts:214 (maxDepth = opts.maxDepth ?? 0.8)',
        'DEPTH_MAX_conf': 'src/sandbox702/pitch/subharmonic-lift.ts:94 (DEPTH_MAX = 0.5 — константа слоя, не baseline)',
    },
}
os.makedirs(OUT, exist_ok=True)
jp = os.path.join(HERE, 'UPPER-BRANCHES-2026-12-17.json')
open(jp, 'w', encoding='utf-8').write(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
print('WROTE', jp, sha(jp))
print('AGG', json.dumps(agg, ensure_ascii=False))
for wid, b in windows.items():
    print('--', wid, b['time'], 'slice_up', b['raw']['slice_up_count'], 'prim_up', b['raw']['primary_up_count'], 'stab_slice', b['stab']['slice_up_count'], 'stab_prim', b['stab']['primary_up_count'], 'branches', b['raw']['slice_up_branches'])
