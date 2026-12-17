#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Candidates A (sticky-octave DP) and B (note-segment confidence/onset) — canonical simulation."""
import json
import os
import sys
import statistics

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vj_metric_v2 as V
import candidate_eval as CE

INF = 1e9


def transform_A(rows, case, C=3.0, emit_pen=1.0):
    """Sticky-octave Viterbi on stab rows: states midi, midi-12, midi+12."""
    n = len(rows)
    cands = []
    emis = []
    for r in rows:
        m = r['midi']
        if m is None:
            cands.append([None]); emis.append([0.0])
        else:
            cands.append([m, m - 12, m + 12]); emis.append([0.0, emit_pen, emit_pen])
    dp = [[INF] * len(cands[i]) for i in range(n)]
    bk = [[-1] * len(cands[i]) for i in range(n)]
    for j in range(len(cands[0])):
        dp[0][j] = emis[0][j]
    for i in range(1, n):
        for j, s in enumerate(cands[i]):
            best = INF; bi = -1
            for k, p in enumerate(cands[i - 1]):
                if dp[i - 1][k] >= INF:
                    continue
                if s is None or p is None:
                    tc = 0.0
                else:
                    d = abs(s - p)
                    if d <= 2:
                        tc = 0.0
                    elif d >= 9:
                        tc = C
                    else:
                        tc = 0.5
                val = dp[i - 1][k] + tc + emis[i][j]
                if val < best:
                    best = val; bi = k
            dp[i][j] = best; bk[i][j] = bi
    j = min(range(len(cands[-1])), key=lambda x: dp[-1][x])
    path = [None] * n
    for i in range(n - 1, -1, -1):
        path[i] = cands[i][j]
        j = bk[i][j]
    out = []
    for r, s in zip(rows, path):
        r2 = dict(r)
        if s is not None and r['midi'] is not None:
            d = s - r['midi']
            r2['midi'] = s
            if r2.get('midiF') is not None:
                r2['midiF'] = r['midiF'] + d
        out.append(r2)
    return out


def _onset_boundary(rows, idx):
    """Onset at boundary idx-1 | idx from rms ratio (fixed simple rule)."""
    bvals = [rows[i]['rms'] for i in (idx - 2, idx - 1) if 0 <= i < len(rows) and rows[i].get('rms') is not None]
    avals = [rows[i]['rms'] for i in (idx, idx + 1) if 0 <= i < len(rows) and rows[i].get('rms') is not None]
    if not bvals or not avals:
        return False
    b = max(bvals); a = max(avals)
    if b < 0.012 and a >= 0.012:
        return True
    if a > 1.5 * b:
        return True
    if a - b > 0.05:
        return True
    return False


def transform_B(rows, case, max_frames=11, share_max=0.25, onset_gate=True):
    """Note-segment confidence/onset-weighted octave decision on buildContour segments."""
    con = V.build_contour(rows)
    segs = []
    for u in con['segments']:
        s, e = u['start'], u['end']
        vals = [rows[i]['midi'] for i in range(s, e) if rows[i]['midi'] is not None]
        if not vals:
            continue
        w = 0.0
        for i in range(s, e):
            if rows[i]['midi'] is not None:
                d = rows[i].get('depth')
                conf = max(0.05, min(1.0, 1.0 - (d if d is not None else 0.5)))
                w += conf
        segs.append({'s': s, 'e': e, 'n': e - s, 'med': statistics.median(vals), 'w': w})
    out = [dict(r) for r in rows]
    for k, sg in enumerate(segs):
        if sg['n'] > max_frames:
            continue
        if k == 0 or k + 1 >= len(segs):
            continue
        p = segs[k - 1]; nx = segs[k + 1]
        if sg['s'] - p['e'] > 1 or nx['s'] - sg['e'] > 1:
            continue
        if p['n'] < 3 or nx['n'] < 3:
            continue
        if abs(p['med'] - nx['med']) > 2:
            continue
        ctx = (p['med'] + nx['med']) / 2.0
        d = sg['med'] - ctx
        if not (11.0 <= abs(d) <= 13.0):
            continue
        if V.pc_delta(sg['med'], ctx) > 1:
            continue
        tot_w = p['w'] + sg['w'] + nx['w']
        if tot_w <= 0 or sg['w'] / tot_w >= share_max:
            continue
        if onset_gate and (_onset_boundary(rows, sg['s']) or _onset_boundary(rows, sg['e'])):
            continue
        shift = 12 if sg['med'] < ctx else -12
        for i in range(sg['s'], sg['e']):
            if out[i]['midi'] is not None:
                out[i]['midi'] += shift
            if out[i].get('midiF') is not None:
                out[i]['midiF'] += shift
    return out


if __name__ == '__main__':
    mask = V.load_anomalies(V.DEFAULT_ANOM)
    resA = CE.eval_candidate('A_sticky_dp_C3', lambda rows, c: transform_A(rows, c, C=3.0), mask, {'C': 3.0, 'emit_pen': 1.0})
    CE.print_summary(resA)
    resB = CE.eval_candidate('B_note_segment_conf_onset', transform_B, mask,
                             {'max_frames': 11, 'share_max': 0.25, 'onset_gate': True})
    CE.print_summary(resB)
    resB0 = CE.eval_candidate('B_no_onset_gate', lambda rows, c: transform_B(rows, c, onset_gate=False), mask,
                              {'max_frames': 11, 'share_max': 0.25, 'onset_gate': False})
    CE.print_summary(resB0)
    out = {'A': resA, 'B': resB, 'B_no_onset': resB0}
    json.dump(out, open(os.path.join(HERE, 'VJ-CANDIDATE-AB-2026-12-18.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
