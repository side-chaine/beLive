#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SYN-01..12 validator · QG F1 v0.2.2 §2/§4 + V3 canon · 006 · 2026-12-16.

Reads: truth/SYN-xx.truth.json + out/SYN-xx/layer-R.ndjson (primary) + layer-L.ndjson (secondary).
Writes: out/validation.json (per-case metrics, criteria, verdict) and prints a summary table.

Definitions (QG F1 v0.2.2 §3, §4):
  e_i = midiF_i - refMidi_i (semitones; x100 = cents); L: f0Cents/100 - refMidi.
  paired P = layer voiced AND reference voiced.  R voiced: midiF != null; L voiced: voiced && f0Cents != null.
  octave-like: 9.5 <= |e| <= 14.5 st; gross non-octave: 2.0 < |e| < 9.5; far: |e| >= 14.5.
  octave event = maximal strict consecutive run (i, i+1, ..) of paired octave-like frames of one sign;
  null/unpaired/non-octave breaks the run; n>=2 event, n>=3 sustained, n>=8 long;
  D_cov = ((n-1)*1024 + 2048) / 48000 ms; D_legacy = n*1024/48000*1000.
  interior of a tone: frame centre time in [t0 + edge, t1 - edge]; edge = 50 ms default, 100 ms for SYN-02.
  Lag: exact truth on the same hop-1024 grid => lag* = 0 (fixed); diagnostic frame-offset scan reported.
"""

import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
TRUTH_DIR = os.path.join(HERE, 'truth')
OUT_DIR = os.path.join(HERE, 'out')
HOP = 1024
FRAME_SIZE = 2048
SR = 48000
HOP_MS = HOP * 1000.0 / SR          # 21.3333 ms
DCOV = lambda n: ((n - 1) * HOP + FRAME_SIZE) * 1000.0 / SR
DLEG = lambda n: n * HOP * 1000.0 / SR


def load_ndjson(p):
    with open(p, 'r', encoding='utf-8') as f:
        return [json.loads(line) for line in f if line.strip()]


def quantile(sorted_vals, p):
    n = len(sorted_vals)
    if n == 0:
        return None
    h = (n - 1) * p
    lo = int(math.floor(h))
    hi = min(n - 1, lo + 1)
    fr = h - lo
    return sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * fr


def r4(x):
    if x is None:
        return None
    return round(x, 4)


def frame_metrics(e_arr, idx=None):
    """e_arr: list aligned to frame index; None where not paired. idx: list of frame indices to evaluate."""
    if idx is None:
        idx = list(range(len(e_arr)))
    vals = []
    for i in idx:
        v = e_arr[i]
        if v is not None:
            vals.append(abs(v) * 100.0)
    signed = [e_arr[i] * 100.0 for i in idx if e_arr[i] is not None]
    s = sorted(vals)
    n = len(vals)
    out = {
        'n': n,
        'maeCents': r4(sum(vals) / n) if n else None,
        'medianAbsCents': r4(quantile(s, 0.5)) if n else None,
        'p90AbsCents': r4(quantile(s, 0.90)) if n else None,
        'p95AbsCents': r4(quantile(s, 0.95)) if n else None,
        'maxAbsCents': r4(s[-1]) if n else None,
        'biasMedianCents': r4(quantile(sorted(signed), 0.5)) if n else None,
        'octaveLikeCount': sum(1 for v in signed if 950.0 <= abs(v) <= 1450.0),
        'octaveLikeUp': sum(1 for v in signed if 950.0 <= v <= 1450.0),
        'octaveLikeDown': sum(1 for v in signed if -1450.0 <= v <= -950.0),
        'grossNonOctaveCount': sum(1 for v in signed if 200.0 < abs(v) < 950.0),
        'farCount': sum(1 for v in signed if abs(v) >= 1450.0),
    }
    if n:
        out['octaveLikeRatePct'] = r4(100.0 * out['octaveLikeCount'] / n)
        out['grossNonOctaveRatePct'] = r4(100.0 * out['grossNonOctaveCount'] / n)
        out['farRatePct'] = r4(100.0 * out['farCount'] / n)
    else:
        out['octaveLikeRatePct'] = None
        out['grossNonOctaveRatePct'] = None
        out['farRatePct'] = None
    return out


def octave_runs(e_arr, sign_filter=None):
    """Strict consecutive runs of paired octave-like frames of one sign."""
    runs = []
    cur = None
    for i, e in enumerate(e_arr):
        if e is None:
            cur = None
            continue
        a = abs(e)
        if 9.5 <= a <= 14.5:
            sgn = 1 if e > 0 else -1
            if cur is not None and cur['sign'] == sgn and cur['end'] == i - 1:
                cur['end'] = i
                cur['n'] += 1
            else:
                cur = {'start': i, 'end': i, 'n': 1, 'sign': sgn}
                runs.append(cur)
        else:
            cur = None
    if sign_filter is not None:
        runs = [r for r in runs if r['sign'] == sign_filter]
    return runs


def runs_summary(runs):
    s = {'runs': len(runs), 'n1': 0, 'n2': 0, 'n3plus': 0, 'sustained': 0, 'long': 0,
         'sumDcovMs': 0.0, 'maxDcovMs': 0.0, 'runsList': []}
    for r in runs:
        n = r['n']
        if n == 1:
            s['n1'] += 1
        if n >= 2:
            s['n2'] += 1
            s['sumDcovMs'] += DCOV(n)
            s['maxDcovMs'] = max(s['maxDcovMs'], DCOV(n))
        if n >= 3:
            s['n3plus'] += 1
            s['sustained'] += 1
        if n >= 8:
            s['long'] += 1
        if len(s['runsList']) < 50:
            s['runsList'].append({'start': r['start'], 'end': r['end'], 'n': n, 'sign': r['sign'],
                                  'DcovMs': round(DCOV(n), 2), 'DlegacyMs': round(DLEG(n), 2)})
    s['sumDcovMs'] = round(s['sumDcovMs'], 2)
    s['maxDcovMs'] = round(s['maxDcovMs'], 2)
    return s


def build_layers(truth, R, L):
    n = len(truth['frames'])
    t_voiced = [bool(fr['voiced']) for fr in truth['frames']]
    t_midi = [fr['midi'] if fr['voiced'] else None for fr in truth['frames']]
    assert len(R) == n and len(L) == n, (len(R), len(L), n)
    # R voiced = midiF != null (QG v0.2.2 §3.1); value in semitones = midiF
    r_voiced = [r.get('midiF') is not None for r in R]
    r_val = [r.get('midiF') for r in R]
    # L voiced = voiced && f0Cents != null; value = f0Cents/100
    l_voiced = [(l.get('voiced') is True) and (l.get('f0Cents') is not None) for l in L]
    l_val = [(l['f0Cents'] / 100.0) if l_voiced[i] else None for i, l in enumerate(L)]
    eR = [None] * n
    eL = [None] * n
    for i in range(n):
        if t_voiced[i] and r_voiced[i]:
            eR[i] = r_val[i] - t_midi[i]
        if t_voiced[i] and l_voiced[i]:
            eL[i] = l_val[i] - t_midi[i]
    return {
        'n': n, 't_voiced': t_voiced, 't_midi': t_midi,
        'R': {'voiced': r_voiced, 'val': r_val, 'e': eR},
        'L': {'voiced': l_voiced, 'val': l_val, 'e': eL},
    }


def voicing_metrics(voiced, t_voiced, idx):
    n = len(idx)
    ref_v = sum(1 for i in idx if t_voiced[i])
    ref_u = n - ref_v
    both_v = sum(1 for i in idx if t_voiced[i] and voiced[i])
    only_v = sum(1 for i in idx if (not t_voiced[i]) and voiced[i])
    miss = sum(1 for i in idx if t_voiced[i] and (not voiced[i]))
    both_u = sum(1 for i in idx if (not t_voiced[i]) and (not voiced[i]))
    return {
        'frames': n, 'refVoiced': ref_v, 'refUnvoiced': ref_u,
        'paired': both_v, 'falseVoiced': only_v, 'missedVoiced': miss, 'bothUnvoiced': both_u,
        'recallPct': r4(100.0 * both_v / ref_v) if ref_v else None,
        'falseVoicingPct': r4(100.0 * only_v / ref_u) if ref_u else None,
        'agreementPct': r4(100.0 * (both_v + both_u) / n) if n else None,
    }


def interior_idx(truth, edge_ms):
    """Frame indices whose centre time is inside [t0+edge, t1-edge] of some truth segment."""
    edge = edge_ms / 1000.0
    idx = []
    for i, fr in enumerate(truth['frames']):
        t = fr['timeSec']
        for seg in truth['segments']:
            if seg['t0'] + edge <= t <= seg['t1'] - edge:
                idx.append(i)
                break
    return idx


def seg_interior(truth, seg, edge_ms):
    edge = edge_ms / 1000.0
    t0 = seg['t0'] + edge
    t1 = seg['t1'] - edge
    return [i for i, fr in enumerate(truth['frames']) if t0 <= fr['timeSec'] <= t1]


def case_metrics(truth, layers, idx, side):
    e = layers[side]['e']
    voiced = layers[side]['voiced']
    t_voiced = layers['t_voiced']
    m = frame_metrics(e, idx)
    m.update(voicing_metrics(voiced, t_voiced, idx))
    return m


def side_full(truth, layers, side, edge_ms):
    n = layers['n']
    all_idx = list(range(n))
    inter = interior_idx(truth, edge_ms)
    full_m = frame_metrics(layers[side]['e'], all_idx)
    full_m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], all_idx))
    inter_m = case_metrics(truth, layers, inter, side)
    runs = octave_runs(layers[side]['e'])
    ev = runs_summary(runs)
    ev_up = runs_summary([r for r in runs if r['sign'] > 0])
    ev_down = runs_summary([r for r in runs if r['sign'] < 0])
    return {
        'full': full_m,
        'interior': {'edgeMs': edge_ms, 'n': len(inter), **inter_m},
        'events': {'all': ev, 'up': ev_up, 'down': ev_down},
    }


# ----------------------------------------------------------------------------- per-case checks


def check_syn01(truth, layers):
    edge = 50
    res = {'case': 'SYN-01', 'edgeMs': edge}
    sides = {}
    for side in ('R', 'L'):
        seg_rows = []
        all_inter = []
        for j, seg in enumerate(truth['segments']):
            idx = seg_interior(truth, seg, edge)
            all_inter.extend(idx)
            e = layers[side]['e']
            m = frame_metrics(e, idx)
            m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], idx))
            seg_rows.append({'tone': j + 1, 'f0Hz': seg['f0StartHz'], 'n': len(idx),
                             'refVoiced': m['refVoiced'], 'paired': m['paired'],
                             'recallPct': m['recallPct'],
                             'maxAbsCents': m['maxAbsCents'], 'p95AbsCents': m['p95AbsCents'],
                             'octaveLikeCount': m['octaveLikeCount']})
        overall = frame_metrics(layers[side]['e'], all_inter)
        overall.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], all_inter))
        runs = octave_runs(layers[side]['e'])
        oct_all = sum(1 for v in layers[side]['e'] if v is not None and 9.5 <= abs(v) <= 14.5)
        max_tone = max(r['maxAbsCents'] if r['maxAbsCents'] is not None else 0.0 for r in seg_rows)
        min_recall = min(r['recallPct'] if r['recallPct'] is not None else 0.0 for r in seg_rows)
        sides[side] = {'perTone': seg_rows, 'interiorOverall': overall,
                       'octaveFramesWholeCase': oct_all,
                       'events': runs_summary(runs),
                       'worstToneMaxAbsCents': max_tone, 'minToneRecallPct': min_recall}
    r = sides['R']
    crit = [
        {'id': 'all_tones_max_abs_e_le_10c', 'threshold': 10, 'measured': r['worstToneMaxAbsCents'],
         'pass': r['worstToneMaxAbsCents'] <= 10.0},
        {'id': 'octave_frames_eq_0', 'threshold': 0, 'measured': r['octaveFramesWholeCase'],
         'pass': r['octaveFramesWholeCase'] == 0},
        {'id': 'voiced_recall_interior_ge_95pct', 'threshold': 95, 'measured': r['minToneRecallPct'],
         'pass': r['minToneRecallPct'] >= 95.0},
    ]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def check_syn02(truth, layers):
    edge = 100
    res = {'case': 'SYN-02', 'edgeMs': edge}
    sides = {}
    for side in ('R', 'L'):
        rows = []
        all_inter = []
        for j, seg in enumerate(truth['segments']):
            idx = seg_interior(truth, seg, edge)
            all_inter.extend(idx)
            e = layers[side]['e']
            m = frame_metrics(e, idx)
            m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], idx))
            rows.append({'variant': j + 1, 'f0Hz': seg['f0StartHz'], 'depthCents': seg.get('vibAmplitudeCents'),
                         'n': len(idx), 'paired': m['paired'], 'p95AbsCents': m['p95AbsCents'],
                         'medianAbsCents': m['medianAbsCents'], 'maxAbsCents': m['maxAbsCents'],
                         'octaveLikeCount': m['octaveLikeCount'], 'recallPct': m['recallPct']})
        overall = frame_metrics(layers[side]['e'], all_inter)
        overall.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], all_inter))
        sides[side] = {'perVariant': rows, 'interiorOverall': overall,
                       'events': runs_summary(octave_runs(layers[side]['e']))}
    r = sides['R']
    crit = [{'id': 'p95_abs_e_interior_le_35c', 'threshold': 35,
             'measured': r['interiorOverall']['p95AbsCents'],
             'pass': (r['interiorOverall']['p95AbsCents'] is not None and r['interiorOverall']['p95AbsCents'] <= 35.0)}]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def check_syn03(truth, layers):
    edge = 50
    res = {'case': 'SYN-03', 'edgeMs': edge}
    sides = {}
    for side in ('R', 'L'):
        all_inter = []
        for seg in truth['segments']:
            all_inter.extend(seg_interior(truth, seg, edge))
        e = layers[side]['e']
        m = frame_metrics(e, all_inter)
        m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], all_inter))
        runs = octave_runs(e)
        sides[side] = {'interior': {'n': len(all_inter), **m},
                       'events': runs_summary(runs),
                       'eventsUp': runs_summary([r for r in runs if r['sign'] > 0]),
                       'eventsDown': runs_summary([r for r in runs if r['sign'] < 0]),
                       'full': frame_metrics(e)}
    r = sides['R']
    sustained = r['events']['sustained']
    gross_rate = r['interior'].get('grossNonOctaveRatePct')
    crit = [
        {'id': 'gross_non_octave_le_5pct', 'threshold': 5, 'measured': gross_rate,
         'pass': gross_rate is not None and gross_rate <= 5.0},
        {'id': 'sustained_octave_events_eq_0', 'threshold': 0, 'measured': sustained,
         'pass': sustained == 0},
    ]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def _octave_event_case(cid, truth, layers, edge, direction, extra_frame_max=None):
    res = {'case': cid, 'edgeMs': edge, 'direction': direction}
    sides = {}
    for side in ('R', 'L'):
        e = layers[side]['e']
        runs = octave_runs(e)
        ev_up = runs_summary([x for x in runs if x['sign'] > 0])
        ev_down = runs_summary([x for x in runs if x['sign'] < 0])
        inter = interior_idx(truth, edge)
        m = frame_metrics(e, inter)
        m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], inter))
        sides[side] = {'events': runs_summary(runs), 'eventsUp': ev_up, 'eventsDown': ev_down,
                       'interior': {'n': len(inter), **m}, 'full': frame_metrics(e)}
    r = sides['R']
    key = 'eventsUp' if direction == 'up' else 'eventsDown'
    sust = r[key]['sustained']
    crit = [{'id': f'sustained_octave_{direction}_events_eq_0', 'threshold': 0,
             'measured': sust, 'pass': sust == 0}]
    if extra_frame_max is not None:
        mx = r['interior']['maxAbsCents']
        crit.append({'id': 'interior_max_abs_e_le_25c', 'threshold': 25, 'measured': mx,
                     'pass': mx is not None and mx <= 25.0})
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def check_syn08(truth, layers):
    res = {'case': 'SYN-08'}
    sides = {}
    for side in ('R', 'L'):
        e = layers[side]['e']
        voiced = layers[side]['voiced']
        t_voiced = layers['t_voiced']
        reps = []
        inherited_total = 0
        all_first_ok = True
        for j, seg in enumerate(truth['segments']):
            t0 = seg['t0']
            t1 = seg['t1']
            prev_end = seg['t0'] - 0.5  # silence start
            # frames with centre inside the preceding silence (0.5 s)
            sil_idx = [i for i, fr in enumerate(truth['frames'])
                       if prev_end <= fr['timeSec'] < t0]
            sil_voiced = [i for i in sil_idx if voiced[i]]
            # frames after silence onset: first two grid points with t >= t0
            after = [i for i, fr in enumerate(truth['frames']) if t0 <= fr['timeSec']]
            first_two = after[:2]
            # first voiced frame after silence
            first_voiced = None
            for i in after:
                if voiced[i]:
                    first_voiced = i
                    break
            fv = None
            if first_voiced is not None:
                fv = {'i': first_voiced, 't': truth['frames'][first_voiced]['timeSec'],
                      'eCents': None if e[first_voiced] is None else round(e[first_voiced] * 100.0, 3),
                      'delayFrames': first_voiced - after[0]}
            ft = []
            for i in first_two:
                ft.append({'i': i, 't': round(truth['frames'][i]['timeSec'], 4),
                           'voiced': voiced[i],
                           'eCents': None if e[i] is None else round(e[i] * 100.0, 3)})
            inherited = len(sil_voiced)  # voiced frames inside silence (carry-over from previous phrase)
            inherited_total += inherited
            ok = fv is not None and fv['eCents'] is not None and abs(fv['eCents']) <= 25.0
            if not ok:
                all_first_ok = False
            reps.append({'repeat': j + 1, 't0': seg['t0'], 't1': seg['t1'], 'attackMs': seg['attackMs'],
                         'silenceFrames': len(sil_idx), 'silenceVoicedFrames': inherited,
                         'firstVoiced': fv, 'firstTwoAfterSilence': ft,
                         'firstVoicedEok': ok})
        sides[side] = {'repeats': reps, 'inheritedFramesTotal': inherited_total,
                       'allFirstVoicedOk': all_first_ok,
                       'full': frame_metrics(e)}
    r = sides['R']
    crit = [
        {'id': 'first_voiced_after_silence_abs_e_le_25c_all_repeats', 'threshold': 25,
         'measured': [rep['firstVoiced']['eCents'] if rep['firstVoiced'] else None for rep in r['repeats']],
         'pass': r['allFirstVoicedOk']},
        {'id': 'inherited_frames_eq_0', 'threshold': 0, 'measured': r['inheritedFramesTotal'],
         'pass': r['inheritedFramesTotal'] == 0},
    ]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    res['definitionNote'] = ('inherited frames operationalised as voiced layer frames with centre inside the preceding '
                             '0.5 s silence (carry-over from previous phrase); tone 220 Hz repeats so an "inherited" '
                             'pitch equals the new phrase pitch — first-two-after-silence frames reported explicitly')
    return res


def check_syn09(truth, layers):
    edge = 50
    res = {'case': 'SYN-09', 'edgeMs': edge}
    sides = {}
    for side in ('R', 'L'):
        rows = []
        for j, seg in enumerate(truth['segments']):
            idx = seg_interior(truth, seg, edge)
            e = layers[side]['e']
            m = frame_metrics(e, idx)
            m.update(voicing_metrics(layers[side]['voiced'], layers['t_voiced'], idx))
            rows.append({'segment': j + 1, 'noise': seg.get('noiseType', seg.get('noise')), 'snrDb': seg.get('snrDB', seg.get('snrDb')),
                         'n': len(idx), 'paired': m['paired'], 'recallPct': m['recallPct'],
                         'p95AbsCents': m['p95AbsCents'], 'medianAbsCents': m['medianAbsCents'],
                         'maxAbsCents': m['maxAbsCents'], 'octaveLikeCount': m['octaveLikeCount']})
        sides[side] = {'perSegment': rows,
                       'events': runs_summary(octave_runs(layers[side]['e']))}
    r = sides['R']
    crit = []
    details = []
    for row in r['perSegment']:
        snr = row['snrDb']
        p95 = row['p95AbsCents']
        if snr == 20:
            ok = p95 is not None and p95 <= 50.0
            crit.append({'id': f"snr20_{row['noise']}_p95_le_50c", 'threshold': 50, 'measured': p95, 'pass': ok})
        elif snr == 10:
            ok = p95 is not None and p95 <= 100.0
            crit.append({'id': f"snr10_{row['noise']}_p95_le_100c", 'threshold': 100, 'measured': p95, 'pass': ok})
        else:
            details.append({'segment': row['segment'], 'noise': row['noise'], 'snrDb': 0,
                            'p95AbsCents': p95, 'subverdict': 'INCONCLUSIVE', 'gate': 'report-only'})
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['snr0_reportOnly'] = [{'segment': row['segment'], 'noise': row['noise'], 'p95AbsCents': row['p95AbsCents']}
                              for row in r['perSegment'] if row['snrDb'] == 0]
    res['verdict'] = verdict_from(crit)
    return res


def check_syn10(truth, layers):
    res = {'case': 'SYN-10'}
    sides = {}
    for side in ('R', 'L'):
        voiced = layers[side]['voiced']
        n = layers['n']
        fv = sum(1 for v in voiced if v)
        sides[side] = {'frames': n, 'falseVoicedFrames': fv,
                       'falseVoicedPct': r4(100.0 * fv / n),
                       'firstVoicedIndices': [i for i, v in enumerate(voiced) if v][:20]}
    r = sides['R']
    crit = [{'id': 'false_voiced_le_1pct', 'threshold': 1, 'measured': r['falseVoicedPct'],
             'pass': r['falseVoicedPct'] <= 1.0}]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def detect_notes(layer_voiced, layer_val, n):
    """QG M8: detected note = maximal run of voiced frames with constant round(midiF), n>=3."""
    runs = []
    cur = None
    for i in range(n):
        if layer_voiced[i] and layer_val[i] is not None:
            m = round(layer_val[i])
            if cur is not None and cur['midiRound'] == m and cur['end'] == i - 1:
                cur['end'] = i
                cur['n'] += 1
            else:
                cur = {'start': i, 'end': i, 'n': 1, 'midiRound': m}
                runs.append(cur)
        else:
            cur = None
    out = []
    for rr in runs:
        if rr['n'] < 3:
            continue
        t_start = rr['start'] * HOP / SR + HOP / SR - FRAME_SIZE / (2.0 * SR)
        t_end = rr['end'] * HOP / SR + HOP / SR + FRAME_SIZE / (2.0 * SR)
        out.append({'start': rr['start'], 'end': rr['end'], 'n': rr['n'], 'midiRound': rr['midiRound'],
                    'tStart': t_start, 'tEnd': t_end})
    return out


def check_syn11(truth, layers):
    res = {'case': 'SYN-11'}
    sides = {}
    for side in ('R', 'L'):
        det = detect_notes(layers[side]['voiced'], layers[side]['val'], layers['n'])
        rows = []
        per_dur = {}
        for seg in truth['segments']:
            d = seg.get('durationMs')
            if d is None:
                d = int(round((seg['t1'] - seg['t0']) * 1000.0))
            t0, t1 = seg['t0'], seg['t1']
            dref = t1 - t0
            match_exact = None
            match_near = None
            best_ov = 0.0
            for dn in det:
                ov = max(0.0, min(t1, dn['tEnd']) - max(t0, dn['tStart']))
                shorter = min(dref, dn['tEnd'] - dn['tStart'])
                ovf = ov / shorter if shorter > 0 else 0.0
                dm = abs(dn['midiRound'] - round(57.0))
                if ovf >= 0.5:
                    if dm == 0 and match_exact is None:
                        match_exact = dn
                    if dm <= 1 and match_near is None:
                        match_near = dn
                best_ov = max(best_ov, ovf)
            per_dur.setdefault(d, {'notes': 0, 'matchedExact': 0, 'matchedNear': 0})
            per_dur[d]['notes'] += 1
            if match_exact is not None:
                per_dur[d]['matchedExact'] += 1
            if match_near is not None:
                per_dur[d]['matchedNear'] += 1
            rows.append({'durMs': d, 't0': round(t0, 4), 't1': round(t1, 4),
                         'matchExact': match_exact is not None,
                         'matchNear': match_near is not None,
                         'bestOverlapFraction': round(best_ov, 3)})
        summary = {}
        for d, v in per_dur.items():
            summary[str(d)] = {'notes': v['notes'], 'matchedExact': v['matchedExact'],
                               'matchedNear': v['matchedNear'],
                               'exactPct': r4(100.0 * v['matchedExact'] / v['notes']),
                               'nearPct': r4(100.0 * v['matchedNear'] / v['notes'])}
        sides[side] = {'detectedNotes': len(det), 'perDuration': summary, 'perNote': rows}
    r = sides['R']
    crit = []
    sub = {}
    for d in ('80', '120'):
        if d in r['perDuration']:
            pct = r['perDuration'][d]['exactPct']
            crit.append({'id': f'dur{d}ms_detected_ge_90pct', 'threshold': 90, 'measured': pct,
                         'pass': pct is not None and pct >= 90.0})
    if '40' in r['perDuration']:
        sub['40ms'] = {'verdict': 'INCONCLUSIVE', 'exactPct': r['perDuration']['40']['exactPct'],
                       'gate': 'INCONCLUSIVE'}
    if '60' in r['perDuration']:
        sub['60ms'] = {'verdict': 'report-only', 'exactPct': r['perDuration']['60']['exactPct'],
                       'gate': 'none (report-only)'}
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['subverdicts'] = sub
    res['verdict'] = verdict_from(crit)
    return res


def check_syn12(truth, layers):
    res = {'case': 'SYN-12'}
    sides = {}
    for side in ('R', 'L'):
        e = layers[side]['e']
        voiced = layers[side]['voiced']

        # --- real octave jump part: segments with kind octave_jump
        oct_segs = [s for s in truth['segments'] if s['kind'] == 'octave_jump']
        jumps = []
        # transitions between adjacent octave_jump segments (220->110 and 110->220)
        for a, b in zip(oct_segs[:-1], oct_segs[1:]):
            t_step = b['t0']
            t_step_prev_end = a['t1']
            frames_after = [i for i, fr in enumerate(truth['frames']) if fr['timeSec'] >= t_step]
            i_step = frames_after[0] if frames_after else None
            correct = None
            for i in frames_after:
                ev = e[i]
                if ev is not None and abs(ev) < 1.0:
                    correct = i
                    break
            delay = (correct - i_step) if (correct is not None and i_step is not None) else None
            # octave-like runs inside the new segment after the step
            seg_idx = [i for i, fr in enumerate(truth['frames']) if t_step <= fr['timeSec'] < b['t1']]
            ends_at = b['t1']  # not used in e slicing
            runs_all = octave_runs(e)
            runs_in_new = [rr for rr in runs_all if rr['start'] >= i_step and rr['end'] <= max(seg_idx)]
            max_run = max([rr['n'] for rr in runs_in_new], default=0)
            jumps.append({
                'fromHz': a['f0StartHz'], 'toHz': b['f0StartHz'], 'tStep': round(t_step, 4),
                'iStep': i_step, 'firstCorrectFrame': correct, 'delayFrames': delay,
                'correctWithin2Frames': delay is not None and delay <= 2,
                'maxOctaveRunInNewSegment': max_run,
                'runsInNewSegment': [{'start': rr['start'], 'end': rr['end'], 'n': rr['n'], 'sign': rr['sign']} for rr in runs_in_new],
            })
        # --- semitone step part (informational)
        semi_segs = [s for s in truth['segments'] if s['kind'] == 'step_semitone']
        semi = []
        for s in semi_segs:
            idx = seg_interior(truth, s, 50)
            m = frame_metrics(e, idx)
            m.update(voicing_metrics(voiced, layers['t_voiced'], idx))
            semi.append({'f0Hz': s['f0StartHz'], 'n': len(idx), 'paired': m['paired'],
                         'medianAbsCents': m['medianAbsCents'], 'maxAbsCents': m['maxAbsCents'],
                         'octaveLikeCount': m['octaveLikeCount']})
        sides[side] = {'octaveJumps': jumps, 'semitoneSteps': semi,
                       'events': runs_summary(octave_runs(e))}
    r = sides['R']
    c1 = all(j['correctWithin2Frames'] for j in r['octaveJumps'])
    c2 = all(j['maxOctaveRunInNewSegment'] <= 2 for j in r['octaveJumps'])
    crit = [
        {'id': 'octave_jump_first_correct_frame_le_2_frames_after_step', 'threshold': 2,
         'measured': [j['delayFrames'] for j in r['octaveJumps']], 'pass': c1},
        {'id': 'no_sustained_octave_error_gt_2_frames', 'threshold': 2,
         'measured': [j['maxOctaveRunInNewSegment'] for j in r['octaveJumps']], 'pass': c2},
    ]
    res['R'] = r
    res['L'] = sides['L']
    res['criteria'] = crit
    res['verdict'] = verdict_from(crit)
    return res


def verdict_from(crit):
    if not crit:
        return 'INCONCLUSIVE'
    passed = sum(1 for c in crit if c['pass'])
    if passed == len(crit):
        return 'PASS'
    if passed == 0:
        return 'FAIL'
    return 'PARTIAL'


CHECKS = {
    'SYN-01': lambda t, l: check_syn01(t, l),
    'SYN-02': lambda t, l: check_syn02(t, l),
    'SYN-03': lambda t, l: check_syn03(t, l),
    'SYN-04': lambda t, l: _octave_event_case('SYN-04', t, l, 50, 'up'),
    'SYN-05': lambda t, l: _octave_event_case('SYN-05', t, l, 50, 'up'),
    'SYN-06': lambda t, l: _octave_event_case('SYN-06', t, l, 50, 'up'),
    'SYN-07': lambda t, l: _octave_event_case('SYN-07', t, l, 50, 'down', extra_frame_max=25),
    'SYN-08': lambda t, l: check_syn08(t, l),
    'SYN-09': lambda t, l: check_syn09(t, l),
    'SYN-10': lambda t, l: check_syn10(t, l),
    'SYN-11': lambda t, l: check_syn11(t, l),
    'SYN-12': lambda t, l: check_syn12(t, l),
}


def lag_diagnostic(all_cases):
    """diagnostic frame-offset scan on R: offsets -5..+5 frames (hop 21.33 ms); min at 0 expected."""
    for off in range(-5, 6):
        tot = 0.0
        n = 0
        for cid, (truth, layers) in all_cases.items():
            e = layers['R']['e']
            rv = layers['R']['voiced']
            tm = layers['t_midi']
            tv = layers['t_voiced']
            nn = len(e)
            for i in range(nn):
                j = i + off
                if 0 <= j < nn and rv[i] and tv[j] and layers['R']['val'][i] is not None:
                    tot += abs(layers['R']['val'][i] - tm[j]) * 100.0
                    n += 1
        if n:
            print('lagdiag off=%+d frames: MAE=%.2f c n=%d' % (off, tot / n, n))


def main():
    out = {'validation': 'SYN-01..12', 'author': '006', 'date': '2026-12-16',
           'reference': 'QG F1 v0.2.2 §2/§4; V3 canon: event n>=2, sustained n>=3, D_cov=((n-1)*1024+2048)/48000',
           'lag': 'lag* = 0 fixed (exact truth on the same hop-1024 grid)',
           'cases': {}, 'summary': {'counts': {}}}
    all_cases = {}
    for ci in range(1, 13):
        cid = f'SYN-{ci:02d}'
        with open(os.path.join(TRUTH_DIR, f'{cid}.truth.json'), 'r', encoding='utf-8') as f:
            truth = json.load(f)
        R = load_ndjson(os.path.join(OUT_DIR, cid, 'layer-R.ndjson'))
        L = load_ndjson(os.path.join(OUT_DIR, cid, 'layer-L.ndjson'))
        layers = build_layers(truth, R, L)
        # grid sanity
        max_dt = max(abs(R[i]['timeSec'] - truth['frames'][i]['timeSec']) for i in range(layers['n']))
        layers['gridMaxDtSec'] = max_dt
        all_cases[cid] = (truth, layers)
        res = CHECKS[cid](truth, layers)
        res['frames'] = layers['n']
        res['truthVoicedFrames'] = sum(1 for v in layers['t_voiced'] if v)
        res['R'] = res['R']
        res['gridMaxDtSec'] = max_dt
        # side-level quick numbers
        res['R']['fullSide'] = frame_metrics(layers['R']['e'])
        res['L']['fullSide'] = frame_metrics(layers['L']['e'])
        out['cases'][cid] = res
        v = res['verdict']
        out['summary']['counts'][v] = out['summary']['counts'].get(v, 0) + 1
        crit_txt = '; '.join(('%s=%s' % (c['id'], c['measured'])) for c in res['criteria'])
        print(f'{cid}  {v:<10}  frames={layers["n"]:>4}  {crit_txt}')
    lag_diagnostic(all_cases)
    with open(os.path.join(OUT_DIR, 'validation.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('summary', out['summary']['counts'])
    # verdict for statuses that need INCONCLUSIVE substatus (SYN-11 40ms etc. recorded in subverdicts)


if __name__ == '__main__':
    main()
