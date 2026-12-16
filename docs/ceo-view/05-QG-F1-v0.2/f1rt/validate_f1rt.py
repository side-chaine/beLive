#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
006 · QG F1 · F1 RUNTIME KNOWN-TRUTH VALIDATION · DESIGN v0.2 · metrics F-M1..F-M8 + draft verdicts.

Reads (R1 primary, Chrome): out/SYN-xx/f1-contour.json (points/segments/notes) + syn/truth/SYN-xx.truth.json.
R0 (Node) equals R1 per out/r0-compare.json (same raw frames) — R1 numbers are used for the metrics.
Denominators explicitly separated (design §3, B):
  F-M1/F-M2(frame)/F-M3/F-M8(bias): paired voiced points (F1 voiced & truth voiced)
  F-M4a coverage: truth-voiced points (interior)
  F-M4b false voicing: truth-unvoiced points (all truth-unvoiced frames of the case)
  F-M4c precision: F1 voiced points
  F-M2 events / F-M5 / F-M6 / F-M7: truth segments/notes/steps (not frames)
Draft thresholds are §4 of the design (DRAFT, not gate — "draft-оценка").
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SYN = os.path.normpath(os.path.join(HERE, '..', 'syn'))
OUT = os.path.join(HERE, 'out')
HOP = 1024
SR = 48000
HOP_MS = HOP * 1000.0 / SR


def q7(sorted_vals, p):
    n = len(sorted_vals)
    if n == 0:
        return None
    h = (n - 1) * p
    lo = int(math.floor(h))
    hi = min(n - 1, lo + 1)
    fr = h - lo
    return sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * fr


def r2(x):
    return None if x is None else round(x, 2)


def r4(x):
    return None if x is None else round(x, 4)


def load_case(cid):
    T = json.load(open(os.path.join(SYN, 'truth', f'{cid}.truth.json'), encoding='utf-8'))
    C = json.load(open(os.path.join(OUT, cid, 'f1-contour.json'), encoding='utf-8'))
    meta = json.load(open(os.path.join(OUT, cid, 'call-meta.json'), encoding='utf-8'))
    return T, C, meta


def prep(cid):
    T, C, meta = load_case(cid)
    F = json.load(open(os.path.join(OUT, cid, 'f1-frames.json'), encoding='utf-8'))
    tf = T['frames']
    pts = C['points']
    n = len(tf)
    assert len(pts) == n, (cid, len(pts), n)
    # frozen identity from call-meta (pre-register): 48000/1024/2048/generation 1/variant Y/keysEqual/wavShaOk
    ident = meta.get('identity') or {}
    assert ident.get('sampleRateHz') == 48000, (cid, 'sampleRateHz')
    assert ident.get('hopSamples') == 1024, (cid, 'hopSamples')
    assert ident.get('frameSize') == 2048, (cid, 'frameSize')
    assert ident.get('generation') == 1 and meta.get('generation') == 1, (cid, 'generation')
    assert meta.get('variant') == 'Y', (cid, 'variant')
    assert meta.get('keysEqual') is True, (cid, 'keysEqual')
    assert meta.get('wavShaOk') is True, (cid, 'wavShaOk')
    assert meta.get('trackId') == f"f1rt-{cid}-{meta.get('runId')}", (cid, 'trackId')
    assert len(F) == n, (cid, 'f1-frames len', len(F), n)
    times = [f['timeSec'] for f in tf]
    tvoiced = [bool(f['voiced']) for f in tf]
    tmidi = [f['midi'] if f['voiced'] else None for f in tf]
    pv = [bool(p['voiced']) for p in pts]
    pc = [p['cents'] for p in pts]
    pt = [p['tSec'] for p in pts]
    # consistency: voiced == cents!==null && conf>=lineConfFloor(0.5)
    pv_calc = [(pts[i]['cents'] is not None and pts[i]['conf'] >= 0.5) for i in range(n)]
    assert pv == pv_calc, cid
    # HARD time-grid assert: |point.tSec - truth.timeSec| <= 0.5 ms (pairing strictly by index)
    grid_ms = max(abs(pt[i] - times[i]) * 1000.0 for i in range(n))
    assert grid_ms <= 0.5 + 1e-9, (cid, 'grid', grid_ms)
    # rowVoiced (f1RowsToFrames: voiced = midi!==null) / depth>0.5 dropped by conf<0.5
    row_voiced = sum(1 for f in F if f.get('voiced') is True)
    depth_gt05 = sum(1 for f in F if f.get('voiced') is True and float(f.get('depth') or 0.0) > 0.5)
    point_voiced = sum(1 for x in pv if x)
    assert row_voiced - depth_gt05 == point_voiced, (cid, row_voiced, depth_gt05, point_voiced)
    paired = [pv[i] and tvoiced[i] for i in range(n)]
    eC = [None] * n
    for i in range(n):
        if paired[i]:
            eC[i] = pc[i] - tmidi[i] * 100.0  # e_cents = point.cents - truthMidi*100
    return {
        'cid': cid, 'T': T, 'C': C, 'meta': meta, 'F': F, 'n': n,
        'times': times, 'tvoiced': tvoiced, 'tmidi': tmidi,
        'pv': pv, 'pc': pc, 'pt': pt, 'paired': paired, 'eC': eC,
        'segs': T['segments'], 'grid_ms': grid_ms,
        'row_voiced': row_voiced, 'depth_gt05': depth_gt05, 'point_voiced': point_voiced,
    }


def interior_idx(times, segs, edge_ms):
    edge = edge_ms / 1000.0
    out = []
    for i, t in enumerate(times):
        for s in segs:
            if s['t0'] + edge <= t <= s['t1'] - edge:
                out.append(i)
                break
    return out


def seg_full_idx(times, segs):
    out = []
    for i, t in enumerate(times):
        for s in segs:
            if s['t0'] <= t < s['t1']:
                out.append(i)
                break
    return out


def main():
    res = {
        'probe': 'F1RT', 'author': '006', 'date': '2026-12-16',
        'contour': 'F1-runtime', 'variant': 'Y',
        'params': {'jumpCents': 300, 'confirmFrames': 2, 'gapBreakMs': 32, 'minNoteMs': 128,
                   'lineConfFloor': 0.5, 'confFloor': 0.12, 'windowMs': 149.33333333333331, 'transitionMs': 0},
        'defs': {
            'e': 'e_i(cents) = point.cents - truthMidi_i*100; paired = F1 point.voiced && truth frame voiced',
            'F1 point.voiced': 'cents !== null && conf >= lineConfFloor(0.5) (buildContour)',
            'E sets': 'interior [t0+edge, t1-edge]: edge 50 ms (SYN-02: 100 ms); SYN-10/11 — all frames; SYN-12 — frames inside truth segments',
            'octave-like': '[950,1450] cents; gross: 200<|e|<950; far: |e|>=1450',
            'events': 'V3 strict runs over consecutive point indices (paired, octave-like, same sign): n>=2 event, n>=3 sustained, n>=8 long; D_cov=((n-1)*1024+2048)/48000 ms (computed on the full case sequence)',
            'lag': 'lag* = 0 — DECLARED (not measured): truth on the same hop-1024 grid; argmin MAE not recomputed',
        },
        'cases': {},
    }
    summary = {}
    for ci in range(1, 13):
        cid = f'SYN-{ci:02d}'
        P = prep(cid)
        n = P['n']
        times, tvoiced, tmidi = P['times'], P['tvoiced'], P['tmidi']
        pv, pc, pt, paired, eC = P['pv'], P['pc'], P['pt'], P['paired'], P['eC']
        pt = P['pt']
        segs = P['segs']

        edge = 100 if cid == 'SYN-02' else 50
        allidx = list(range(n))
        if cid in ('SYN-10', 'SYN-11'):
            E = allidx
            etype = 'all frames'
        elif cid == 'SYN-12':
            E = seg_full_idx(times, segs)
            etype = 'frames inside truth segments'
        else:
            E = interior_idx(times, segs, edge)
            etype = f'interior {edge} ms'

        # ---- F-M1/F-M3 frame metrics on E (paired voiced)
        ev = [eC[i] for i in E if paired[i]]
        absv = sorted(abs(x) for x in ev)
        signed = sorted(ev)
        N = len(ev)
        m1 = {
            'N': N, 'MAE': r4(sum(absv) / N) if N else None,
            'median': r4(q7(absv, 0.5)), 'p90': r4(q7(absv, 0.90)), 'p95': r4(q7(absv, 0.95)),
            'max': r4(absv[-1]) if N else None,
        }
        gross = sum(1 for x in ev if 200.0 < abs(x) < 950.0)
        far = sum(1 for x in ev if abs(x) >= 1450.0)
        octcnt = sum(1 for x in ev if 950.0 <= abs(x) <= 1450.0)
        oct_up = sum(1 for x in ev if 950.0 <= x <= 1450.0)
        oct_down = sum(1 for x in ev if -1450.0 <= x <= -950.0)
        fm3 = {'grossCount': gross, 'grossRatePct': r4(100.0 * gross / N) if N else None,
               'farCount': far, 'farRatePct': r4(100.0 * far / N) if N else None}

        # ---- V3 events over the full case sequence
        runs = []
        cur = None
        for i in range(n):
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
        for rr in runs:
            rr['direction'] = 'up' if rr['sign'] > 0 else 'down'
            rr['DcovMs'] = round(((rr['n'] - 1) * HOP + 2048) / SR * 1000.0, 2)
        n2 = sum(1 for r in runs if r['n'] >= 2)
        n3 = sum(1 for r in runs if r['n'] >= 3)
        n8 = sum(1 for r in runs if r['n'] >= 8)
        events = {
            'runs': len(runs),
            'n1': sum(1 for r in runs if r['n'] == 1),
            'n_ge2': n2, 'sustained_ge3': n3, 'long_ge8': n8,
            'up_ge3': sum(1 for r in runs if r['n'] >= 3 and r['sign'] > 0),
            'down_ge3': sum(1 for r in runs if r['n'] >= 3 and r['sign'] < 0),
            'up_ge2': sum(1 for r in runs if r['n'] >= 2 and r['sign'] > 0),
            'down_ge2': sum(1 for r in runs if r['n'] >= 2 and r['sign'] < 0),
            'sumDcovMs': round(sum(r['DcovMs'] for r in runs if r['n'] >= 2), 2),
            'maxDcovMs': max([r['DcovMs'] for r in runs], default=0.0),
            'list': [{'start': r['start'], 'end': r['last'], 'n': r['n'], 'dir': r['direction'],
                      'DcovMs': r['DcovMs'],
                      'tStart': round(times[r['start']], 4)} for r in runs[:60]],
        }
        # per truth segment attribution (by run start frame time)
        per_seg = {}
        for r in runs:
            t_start = times[r['start']]
            for s in segs:
                if s['t0'] <= t_start < s['t1']:
                    key = s['id']
                    per_seg.setdefault(key, {'segment': key, 'kind': s['kind'], 'f0StartHz': s['f0StartHz'],
                                              'runs': 0, 'n_ge2': 0, 'sustained_ge3': 0})
                    per_seg[key]['runs'] += 1
                    if r['n'] >= 2:
                        per_seg[key]['n_ge2'] += 1
                    if r['n'] >= 3:
                        per_seg[key]['sustained_ge3'] += 1
                    break

        # ---- F-M4a coverage (truth-voiced inside E) / F-M4b false voicing (all truth-unvoiced frames) / F-M4c precision (all F1 voiced)
        tvE = [i for i in E if tvoiced[i]]
        bothE = [i for i in tvE if pv[i]]
        f4a = {'E_truthVoiced': len(tvE), 'paired_voiced': len(bothE),
               'coveragePct': r4(100.0 * len(bothE) / len(tvE)) if tvE else None}
        tuAll = [i for i in range(n) if not tvoiced[i]]
        fvOnUnvoiced = [i for i in tuAll if pv[i]]
        f4b = {'truthUnvoiced': len(tuAll), 'falseVoiced': len(fvOnUnvoiced),
               'falseVoicingPct': r4(100.0 * len(fvOnUnvoiced) / len(tuAll)) if tuAll else None,
               'indices': fvOnUnvoiced[:40]}
        # F-M4b breakdown: edge-of-tone (2048-sample window overlaps a truth tone) vs clean silence
        HALF_WIN = 1024.0 / SR  # 21.3333 ms
        edge_idx = []
        clean_idx = []
        for i in tuAll:
            t = times[i]
            is_edge = any((t + HALF_WIN) > s['t0'] and (t - HALF_WIN) < s['t1'] for s in segs)
            (edge_idx if is_edge else clean_idx).append(i)
        fv_edge = [i for i in edge_idx if pv[i]]
        fv_clean = [i for i in clean_idx if pv[i]]
        f4b['breakdown'] = {
            'definition': 'edge = truth-unvoiced frame whose 2048-sample window (centre +-21.333 ms) overlaps any truth tone segment; cleanSilence = rest; denominator = all truth-unvoiced frames of the case',
            'edge': {'denominator': len(edge_idx), 'falseVoiced': len(fv_edge),
                     'pct': r4(100.0 * len(fv_edge) / len(edge_idx)) if edge_idx else None},
            'cleanSilence': {'denominator': len(clean_idx), 'falseVoiced': len(fv_clean),
                             'pct': r4(100.0 * len(fv_clean) / len(clean_idx)) if clean_idx else None},
        }
        f1voicedAll = [i for i in range(n) if pv[i]]
        bothAll = [i for i in f1voicedAll if tvoiced[i]]
        f4c = {'F1voiced': len(f1voicedAll), 'paired': len(bothAll),
               'precisionPct': r4(100.0 * len(bothAll) / len(f1voicedAll)) if f1voicedAll else None}

        # ---- F-M8 latency / offset / bias
        grid_ms = max(abs(pt[i] - times[i]) * 1000.0 for i in range(n))
        bias = q7(sorted(ev), 0.5) if N else None
        f8 = {'lag': 0, 'lagDeclared': True, 'lagMeasured': False, 'gridMaxAbsMs': r4(grid_ms), 'biasMedianCents': r4(bias), 'N': N}

        # ---- assembles
        case = {
            'case': cid, 'verdict': None,
            'nFrames': n, 'truthVoicedFrames': sum(1 for x in tvoiced if x),
            'evalSet': {'type': etype, 'n': len(E), 'edgeMs': edge if etype.startswith('interior') else None},
            'F-M1': m1, 'F-M2': {'frame_octaveLikeCount': octcnt,
                                  'frame_octaveLikeRatePct': r4(100.0 * octcnt / N) if N else None,
                                  'frame_octaveUp': oct_up, 'frame_octaveDown': oct_down,
                                  'events': events, 'perSegment': per_seg},
            'F-M3': fm3, 'F-M4a': f4a, 'F-M4b': f4b, 'F-M4c': f4c, 'F-M8': f8,
            'details': {},
        }
        # truth voiced count / F1 voiced count for the report
        case['F1voicedAll'] = len(f1voicedAll)
        case['pairedAll'] = len(bothAll)
        case['voicingDiag'] = {
            'rowVoiced_f1RowsToFrames': P['row_voiced'],
            'pointVoiced_contour': P['point_voiced'],
            'depthGt05Dropped': P['depth_gt05'],
            'note': 'F1 point.voiced = cents!==null && conf>=lineConfFloor(0.5); row voiced = f1RowsToFrames voiced (midi!==null); depth>0.5 dropped = row voiced with depth>0.5 (conf<0.5)',
        }

        # ---------------- per-case draft criteria (§4)
        crit = []
        if cid == 'SYN-01':
            # in-range tones 65.4..1046.5 (12): f0 between 65.04 and 1066.67 Hz
            inr = [s for s in segs if 65.04 <= s['f0StartHz'] <= 1066.67]
            oor = [s for s in segs if s not in inr]
            inr_inter = []
            per_tone = []
            for s in segs:
                idx = interior_idx(times, [s], 50)
                gray = [i for i in idx if paired[i]]
                ee = [eC[i] for i in gray]
                inrange = (65.04 <= s['f0StartHz'] <= 1066.67)
                tv_s = [i for i in idx if tvoiced[i]]
                both_s = [i for i in tv_s if pv[i]]
                row = {'id': s['id'], 'f0Hz': s['f0StartHz'], 'inRange': inrange,
                       'nInterior': len(idx), 'truthVoicedInterior': len(tv_s), 'paired': len(both_s),
                       'coveragePct': r4(100.0 * len(both_s) / len(tv_s)) if tv_s else None,
                       'maxAbsCents': r4(max(abs(x) for x in ee)) if ee else None,
                       'medianAbsCents': r4(q7(sorted(abs(x) for x in ee), 0.5)) if ee else None,
                       'octaveLikeCount': sum(1 for x in ee if 950.0 <= abs(x) <= 1450.0)}
                per_tone.append(row)
                if inrange:
                    inr_inter.extend(idx)
            ev_inr = [eC[i] for i in inr_inter if paired[i]]
            tv_inr = [i for i in inr_inter if tvoiced[i]]
            both_inr = [i for i in tv_inr if pv[i]]
            cov = 100.0 * len(both_inr) / len(tv_inr) if tv_inr else None
            maxe = max((abs(x) for x in ev_inr), default=None)
            octi = sum(1 for x in ev_inr if 950.0 <= abs(x) <= 1450.0)
            # octave-like over in-range frames (full segment frames)
            inr_full = []
            for s in inr:
                inr_full.extend([i for i in range(n) if s['t0'] <= times[i] < s['t1']])
            oct_full = sum(1 for i in inr_full if paired[i] and 950.0 <= abs(eC[i]) <= 1450.0)
            # sustained octave runs within in-range tones
            sus_inr = 0
            for r in runs:
                if r['n'] >= 3 and any(s['t0'] <= times[r['start']] < s['t1'] for s in inr):
                    sus_inr += 1
            crit.append({'id': 'inrange_coverage_ge_95pct', 'threshold': 95.0, 'measured': r4(cov),
                         'pass': cov is not None and cov >= 95.0})
            crit.append({'id': 'inrange_max_abs_e_le_10c', 'threshold': 10.0, 'measured': r4(maxe),
                         'pass': maxe is not None and maxe <= 10.0})
            crit.append({'id': 'inrange_octave_frames_eq_0', 'threshold': 0,
                         'measured': {'interior': octi, 'full': oct_full, 'fullN': len(inr_full)},
                         'pass': (octi == 0 and oct_full == 0)})
            crit.append({'id': 'inrange_sustained_octave_ge3_eq_0', 'threshold': 0, 'measured': sus_inr,
                         'pass': sus_inr == 0})
            inr_agg = {
                'N_interior': len(inr_inter), 'truthVoicedInterior': len(tv_inr),
                'paired': len(both_inr), 'coveragePct': r4(cov),
                'MAE': r4(sum(abs(x) for x in ev_inr) / len(ev_inr)) if ev_inr else None,
                'medianAbsCents': r4(q7(sorted(abs(x) for x in ev_inr), 0.5)) if ev_inr else None,
                'p90AbsCents': r4(q7(sorted(abs(x) for x in ev_inr), 0.90)) if ev_inr else None,
                'p95AbsCents': r4(q7(sorted(abs(x) for x in ev_inr), 0.95)) if ev_inr else None,
                'maxAbsCents': r4(maxe) if maxe is not None else None,
                'octaveLikeInterior': octi, 'octaveLikeFull': oct_full, 'fullFramesN': len(inr_full),
                'sustainedOctaveInRange': sus_inr,
            }
            case['details']['inRangeAggregate'] = inr_agg
            case['details']['perTone'] = per_tone
            case['details']['inRangeGate'] = {
                'N_truthVoicedInterior': len(tv_inr), 'paired': len(both_inr),
                'coveragePct': r4(cov), 'maxAbsCents': r4(maxe),
                'octaveFramesInterior': octi, 'octaveFramesFull': oct_full,
                'sustainedOctaveGe3': sus_inr,
            }
            case['details']['inRangeSet'] = {'toneIds': [s['id'] for s in inr], 'n': len(inr)}
            case['details']['outOfRangeTones'] = [s['f0StartHz'] for s in oor]
            # structural draft: segment recall + fragmentation on in-range tones (002 def: >=50% of truth-segment frames covered by an F1 segment)
            f1segs = P['C']['segments']
            seg_frames_inr = {}
            for k, s in enumerate(segs):
                seg_frames_inr[k] = [i for i in range(n) if s['t0'] <= times[i] < s['t1']]

            def _match_frac(si, sg):
                fr = seg_frames_inr[si]
                if not fr:
                    return 0.0
                pf0, pf1 = sg['pointIndexStart'], sg['pointIndexEndExclusive']
                return sum(1 for i in fr if pf0 <= i < pf1) / len(fr)

            inr_idx = [k for k, s in enumerate(segs) if 65.04 <= s['f0StartHz'] <= 1066.67]
            matched = 0
            for k in inr_idx:
                if any(_match_frac(k, sg) >= 0.5 for sg in f1segs):
                    matched += 1
            rec = 100.0 * matched / len(inr_idx) if inr_idx else None
            ov_f1 = sum(1 for sg in f1segs if any(_match_frac(k, sg) > 0 for k in inr_idx))
            frag = (ov_f1 / len(inr_idx)) if inr_idx else None
            case['details']['structure'] = {'inrangeTruthSegments': len(inr_idx), 'f1SegmentsOverlappingInrange': ov_f1,
                                            'matchedTruthSegments': matched, 'segmentRecallPct': r4(rec),
                                            'fragmentation': r4(frag), 'f1SegmentsTotal': len(f1segs),
                                            'definition': 'matched = F1 segment covers >=50% of truth-segment frames (truth-grid centres within [t0,t1)); pitch separately'}
            crit.append({'id': 'draft_segment_recall_ge_80pct_inrange', 'threshold': 80.0, 'measured': r4(rec),
                         'pass': rec is not None and rec >= 80.0, 'draft': True})
            # report-only boundary probes (58/1080)
            case['details']['boundaryProbes'] = [r for r in per_tone if not r['inRange']]

        elif cid == 'SYN-02':
            crit.append({'id': 'p95_abs_e_le_35c_interior100', 'threshold': 35.0,
                         'measured': r4(q7(absv, 0.95)), 'pass': q7(absv, 0.95) is not None and q7(absv, 0.95) <= 35.0})
            # per-variant info
            pv_rows = []
            for s in segs:
                idx = interior_idx(times, [s], 100)
                ee = [eC[i] for i in idx if paired[i]]
                pv_rows.append({'id': s['id'], 'f0Hz': s['f0StartHz'], 'n': len(idx), 'paired': len(ee),
                                'p95': r4(q7(sorted(abs(x) for x in ee), 0.95)) if ee else None,
                                'median': r4(q7(sorted(abs(x) for x in ee), 0.5)) if ee else None,
                                'max': r4(max(abs(x) for x in ee)) if ee else None})
            case['details']['perVariant'] = pv_rows

        elif cid == 'SYN-03':
            gross_rate = 100.0 * gross / N if N else None
            crit.append({'id': 'gross_non_octave_le_5pct', 'threshold': 5.0, 'measured': r4(gross_rate),
                         'pass': gross_rate is not None and gross_rate <= 5.0})
            crit.append({'id': 'sustained_octave_events_eq_0', 'threshold': 0, 'measured': n3, 'pass': n3 == 0})

        elif cid in ('SYN-04', 'SYN-05', 'SYN-06'):
            up3 = events['up_ge3']
            crit.append({'id': 'sustained_octave_up_events_eq_0', 'threshold': 0, 'measured': up3, 'pass': up3 == 0})
            # informational: n=1 glitches
            case['details']['octaveRuns'] = runs[:20]

        elif cid == 'SYN-07':
            # split by subDB: gate only -12 dB segments; -6 dB -> KNOWN-S-FINDING (report, not gate)
            segs12 = [s for s in segs if s.get('subDB') == -12]
            segs6 = [s for s in segs if s.get('subDB') == -6]
            def sub_stats(sub):
                idx = []
                for s in sub:
                    idx.extend(interior_idx(times, [s], 50))
                ee = [eC[i] for i in idx if paired[i]]
                oc = sum(1 for x in ee if 950.0 <= abs(x) <= 1450.0)
                return {'n': len(idx), 'paired': len(ee), 'maxAbsCents': r4(max(abs(x) for x in ee)) if ee else None,
                        'medianAbsCents': r4(q7(sorted(abs(x) for x in ee), 0.5)) if ee else None,
                        'octaveLikeCount': oc}
            st12 = sub_stats(segs12)
            st6 = sub_stats(segs6)
            # events in -12 dB segments
            down3_12 = sum(1 for r in runs if r['n'] >= 3 and r['sign'] < 0 and
                           any(s['t0'] <= times[r['start']] < s['t1'] for s in segs12))
            down3_6 = sum(1 for r in runs if r['n'] >= 3 and r['sign'] < 0 and
                          any(s['t0'] <= times[r['start']] < s['t1'] for s in segs6))
            crit.append({'id': 'gate_sub12_sustained_octave_down_eq_0', 'threshold': 0, 'measured': down3_12,
                         'pass': down3_12 == 0})
            crit.append({'id': 'gate_sub12_max_abs_e_le_25c', 'threshold': 25.0, 'measured': st12['maxAbsCents'],
                         'pass': st12['maxAbsCents'] is not None and st12['maxAbsCents'] <= 25.0})
            case['details']['sub12'] = st12
            case['details']['sub6'] = st6
            case['details']['sub6_sustained_down'] = down3_6
            case['details']['sub6_verdict'] = 'KNOWN-S-FINDING (report-only; not gate)'
            crit.append({'id': 'KNOWN-S-FINDING_sub6_sustained_octave_down', 'threshold': None,
                         'measured': {'sustained_down': down3_6, **st6}, 'pass': None, 'gate': False,
                         'status': 'KNOWN-S-FINDING'})

        elif cid == 'SYN-08':
            reps = []
            first_vals = []
            for s in segs:
                t0, t1 = s['t0'], s['t1']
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
                                   'eCents': r2(pc[i] - tmidi[i] * 100.0) if (pv[i] and tmidi[i] is not None) else None,
                                   'conf': r4(pts_conf(P, i))})
                reps.append({'repeat': len(reps) + 1, 't0': t0, 'attackMs': s['attackMs'],
                             'firstVoicedIndex': first,
                             'firstVoicedECents': efirst,
                             'firstVoicedOk': efirst is not None and abs(efirst) <= 25.0,
                             'postSilenceTransient': first2})
            all_ok = all(r['firstVoicedOk'] for r in reps)
            crit.append({'id': 'first_voiced_after_silence_le_25c_all_repeats', 'threshold': 25.0,
                         'measured': first_vals, 'pass': all_ok})
            tu = [i for i in range(n) if not tvoiced[i]]
            inh = [i for i in tu if pv[i]]
            # inherited breakdown (002): leading silence (before first tone) vs inter-tone silence (between tones)
            first_t0 = segs[0]['t0'] if segs else 0.0

            def _sil_cat(i):
                return 'leading' if times[i] < first_t0 - 1e-9 else 'inter_tone'

            # ONE finding, TWO statuses (702_1 verify §5.2): SYN-08 F-M5 inherited and F-M4b are the same frames
            same_finding = {
                'note': 'SYN-08 F-M5 inherited and F-M4b — ONE finding 2/117 (indices [140,210], t=3.008/4.5013); two statuses: F-M4b report-only; inherited gate FAIL (threshold 0)',
                'count': len(inh), 'denominator_truthUnvoiced': len(tu),
                'indices': inh, 'times': [round(times[i], 4) for i in inh],
                'sameAsF_M4b_indices': (sorted(fvOnUnvoiced) == sorted(inh)),
                'statuses': {'F_M4b': 'report-only', 'inherited': 'gate FAIL (threshold 0)'},
            }
            case['details']['sameFinding'] = same_finding
            case['F-M4b']['sameFinding'] = {
                'note': 'same finding as F-M5 inherited (SYN-08): 2/117, indices [140,210]; F-M4b report-only; inherited gate FAIL (threshold 0)',
                'indices': inh, 'sameIndicesAsF_M5_inherited': sorted(fvOnUnvoiced) == sorted(inh),
            }
            inh_leading = [i for i in inh if _sil_cat(i) == 'leading']
            inh_inter = [i for i in inh if _sil_cat(i) == 'inter_tone']
            den_leading = [i for i in tu if _sil_cat(i) == 'leading']
            den_inter = [i for i in tu if _sil_cat(i) == 'inter_tone']
            inh_breakdown = {
                'leading': {'denominator_truthUnvoiced': len(den_leading), 'count': len(inh_leading),
                            'indices': inh_leading, 'times': [round(times[i], 4) for i in inh_leading],
                            'pct': r4(100.0 * len(inh_leading) / len(den_leading)) if den_leading else None},
                'inter_tone': {'denominator_truthUnvoiced': len(den_inter), 'count': len(inh_inter),
                               'indices': inh_inter, 'times': [round(times[i], 4) for i in inh_inter],
                               'pct': r4(100.0 * len(inh_inter) / len(den_inter)) if den_inter else None},
            }
            crit.append({'id': 'inherited_frames_eq_0', 'threshold': 0,
                         'measured': {'count': len(inh), 'denominator_truthUnvoiced': len(tu),
                                      'breakdown': {k: {'count': v['count'], 'denominator': v['denominator_truthUnvoiced']} for k, v in inh_breakdown.items()},
                                      'indices': inh, 'times': [round(times[i], 4) for i in inh]},
                         'pass': len(inh) == 0})
            same_finding = {
                'note': 'SYN-08 F-M5 inherited and F-M4b — ONE finding 2/117 (indices [140,210], t=3.008/4.5013); two statuses: F-M4b report-only; inherited gate FAIL (threshold 0)',
                'sameFinding': True,
                'count': len(inh), 'denominator_truthUnvoiced': len(tu),
                'indices': inh, 'times': [round(times[i], 4) for i in inh],
                'sameIndicesAsF_M4b': sorted(fvOnUnvoiced) == sorted(inh),
                'statuses': {'F_M4b': 'report-only', 'inherited': 'gate FAIL (threshold 0)'},
            }
            case['details']['sameFinding'] = same_finding
            case['F-M4b']['sameFinding'] = {
                'note': 'same finding as F-M5 inherited (SYN-08): 2/117, indices [140,210]; F-M4b report-only; inherited gate FAIL (threshold 0)',
                'indices': list(inh), 'sameIndicesAsF_M5_inherited': sorted(fvOnUnvoiced) == sorted(inh),
            }
            case['details']['repeats'] = reps
            case['details']['postSilenceTransient'] = 'report-only (separate category; not inherited; first 2 truth-grid frames after silence = t>=t0)'
            case['details']['inherited'] = {'count': len(inh), 'n_truth_unvoiced': len(tu),
                                            'indices': inh, 'times': [round(times[i], 4) for i in inh],
                                            'breakdown': inh_breakdown}
            case['F-M5'] = {
                'kind': 'boundary_firstVoiced_inherited_transient',
                'sameFindingAsF_M4b': {'note': 'same finding as F-M4b (SYN-08): 2/117, indices [140,210]; inherited gate FAIL (threshold 0); F-M4b report-only', 'indices': inh},
                'firstVoicedECents': first_vals,
                'firstVoicedPassCount': sum(1 for r in reps if r['firstVoicedOk']),
                'N_truth_tone_segments': len(segs),
                'firstVoicedOk': all_ok,
                'inherited': {'count': len(inh), 'denominator_truthUnvoiced_framesInSilence': len(tu),
                              'indices': inh, 'times': [round(times[i], 4) for i in inh],
                              'breakdown': inh_breakdown,
                              'sameFinding': same_finding},
                'postSilenceTransient': 'report-only separate category (first 2 truth-grid frames after silence), not mixed with inherited',
            }
            # structural draft: gap-glue

        elif cid == 'SYN-09':
            rows = []
            for s in segs:
                idx = interior_idx(times, [s], 50)
                ee = [eC[i] for i in idx if paired[i]]
                tvs = [i for i in idx if tvoiced[i]]
                boths = [i for i in tvs if pv[i]]
                rows.append({'id': s['id'], 'noiseType': s.get('noiseType'), 'snrDB': s.get('snrDB'),
                             'nInterior': len(idx), 'truthVoiced': len(tvs), 'paired': len(ee),
                             'coveragePct': r4(100.0 * len(boths) / len(tvs)) if tvs else None,
                             'p95AbsCents': r4(q7(sorted(abs(x) for x in ee), 0.95)) if ee else None,
                             'medianAbsCents': r4(q7(sorted(abs(x) for x in ee), 0.5)) if ee else None,
                             'maxAbsCents': r4(max(abs(x) for x in ee)) if ee else None,
                             'octaveLikeCount': sum(1 for x in ee if 950.0 <= abs(x) <= 1450.0)})
            snr20 = [r for r in rows if r['snrDB'] == 20]
            snr10 = [r for r in rows if r['snrDB'] == 10]
            snr0 = [r for r in rows if r['snrDB'] == 0]
            g1 = all(r['p95AbsCents'] is not None and r['p95AbsCents'] <= 50.0 for r in snr20)
            g2 = all(r['p95AbsCents'] is not None and r['p95AbsCents'] <= 100.0 for r in snr10)
            crit.append({'id': 'snr20_p95_le_50c', 'threshold': 50.0, 'measured': [r['p95AbsCents'] for r in snr20], 'pass': g1})
            crit.append({'id': 'snr10_p95_le_100c', 'threshold': 100.0, 'measured': [r['p95AbsCents'] for r in snr10], 'pass': g2})
            crit.append({'id': 'snr0_reportOnly_INCONCLUSIVE', 'threshold': None,
                         'measured': [{'noiseType': r['noiseType'], 'p95': r['p95AbsCents'],
                                       'coveragePct': r['coveragePct']} for r in snr0],
                         'pass': None, 'gate': False, 'status': 'INCONCLUSIVE (report-only)'})
            case['details']['perSegment'] = rows

        elif cid == 'SYN-10':
            fv = 100.0 * len(fvOnUnvoiced) / len(tuAll) if tuAll else 0.0
            crit.append({'id': 'false_voiced_le_1pct_truth_unvoiced', 'threshold': 1.0, 'measured': r4(fv),
                         'pass': fv <= 1.0})

        elif cid == 'SYN-11':
            # M8-style detected notes: maximal run voiced F1 points with constant round(cents/100), n>=3
            det = []
            cur = None
            for i in range(n):
                if pv[i] and pc[i] is not None:
                    key = round(pc[i] / 100.0)
                    if cur is not None and cur['midi'] == key and cur['last'] == i - 1:
                        cur['n'] += 1
                        cur['last'] = i
                    else:
                        if cur is not None:
                            det.append(cur)
                        cur = {'midi': key, 'start': i, 'last': i, 'n': 1}
                else:
                    if cur is not None:
                        det.append(cur)
                        cur = None
            if cur is not None:
                det.append(cur)
            det = [d for d in det if d['n'] >= 3]
            for d in det:
                d['t0'] = pt[d['start']] - HOP_MS / 2000.0
                d['t1'] = pt[d['last']] + HOP_MS / 2000.0
            truth_notes = segs
            per_dur = {}
            for s in truth_notes:
                d_ms = int(round((s['t1'] - s['t0']) * 1000.0))
                rec = per_dur.setdefault(d_ms, {'notes': 0, 'exact': 0, 'near': 0, 'octave': 0, 'missed': 0})
                rec['notes'] += 1
                best = None
                ref_midi = round(69.0 + 12.0 * math.log2(s['f0StartHz'] / 440.0))
                for dn in det:
                    ov = max(0.0, min(s['t1'], dn['t1']) - max(s['t0'], dn['t0']))
                    shorter = min(s['t1'] - s['t0'], dn['t1'] - dn['t0'])
                    if shorter > 0 and ov / shorter >= 0.5:
                        dm = abs(dn['midi'] - ref_midi)
                        if best is None or dm < best:
                            best = dm
                if best is None:
                    rec['missed'] += 1
                elif best == 0:
                    rec['exact'] += 1
                elif best <= 1:
                    rec['near'] += 1
                elif best >= 9.5:
                    rec['octave'] += 1
            for d_ms, rec in per_dur.items():
                rec['exactPct'] = r4(100.0 * rec['exact'] / rec['notes']) if rec['notes'] else None
                rec['exactOrNearPct'] = r4(100.0 * (rec['exact'] + rec['near']) / rec['notes']) if rec['notes'] else None
            # precision: detected notes matched to any truth note (exact)
            matched_det = 0
            for dn in det:
                hit = False
                for s in truth_notes:
                    ov = max(0.0, min(s['t1'], dn['t1']) - max(s['t0'], dn['t0']))
                    shorter = min(s['t1'] - s['t0'], dn['t1'] - dn['t0'])
                    ref_midi = round(69.0 + 12.0 * math.log2(s['f0StartHz'] / 440.0))
                    if shorter > 0 and ov / shorter >= 0.5 and dn['midi'] == ref_midi:
                        hit = True
                        break
                if hit:
                    matched_det += 1
            g80 = per_dur.get(80, {}).get('exactPct')
            g120 = per_dur.get(120, {}).get('exactPct')
            crit.append({'id': 'dur80ms_exact_ge_90pct', 'threshold': 90.0, 'measured': g80,
                         'pass': g80 is not None and g80 >= 90.0})
            crit.append({'id': 'dur120ms_exact_ge_90pct', 'threshold': 90.0, 'measured': g120,
                         'pass': g120 is not None and g120 >= 90.0})
            crit.append({'id': 'dur40ms_INCONCLUSIVE', 'threshold': None,
                         'measured': per_dur.get(40), 'pass': None, 'gate': False, 'status': 'INCONCLUSIVE'})
            crit.append({'id': 'dur60ms_report_only', 'threshold': None,
                         'measured': per_dur.get(60), 'pass': None, 'gate': False, 'status': 'report-only'})
            case['details']['perDuration'] = {str(k): v for k, v in sorted(per_dur.items())}
            n_exact_truth = sum(v['exact'] for v in per_dur.values())
            n_near_truth = sum(v['near'] for v in per_dur.values())
            n_octave_truth = sum(v['octave'] for v in per_dur.values())
            case['details']['detectedNotes'] = len(det)
            case['details']['detectedMatched'] = matched_det
            case['details']['precisionPct'] = r4(100.0 * matched_det / len(det)) if det else None
            case['details']['recallPct'] = r4(100.0 * n_exact_truth / len(truth_notes)) if truth_notes else None
            case['details']['octaveNoteErrors'] = n_octave_truth
            case['details']['truthNotes'] = len(truth_notes)
            case['F-M6'] = {
                'primaryDefinition': 'design round-run: maximal run of voiced F1 contour points with constant round(cents/100), n>=3; match: overlap >=50% of shorter + |dmidi|=0 exact / <=1 near / >=9.5 octave-note',
                'truthNotes': len(truth_notes), 'detectedNotes': len(det),
                'matchedDetectedExact': matched_det,
                'precisionPct': r4(100.0 * matched_det / len(det)) if det else None,
                'truthMatchedExact': n_exact_truth, 'truthMatchedNear': n_near_truth,
                'truthOctaveNote': n_octave_truth,
                'recallPct': r4(100.0 * n_exact_truth / len(truth_notes)) if truth_notes else None,
                'octaveNoteRatePct': r4(100.0 * n_octave_truth / len(truth_notes)) if truth_notes else None,
                'perDuration': {str(k): v for k, v in sorted(per_dur.items())},
            }
            # separate DIAGNOSTIC table: product contour.notes (buildContour params Y: minNoteMs 128, jumpCents 300, confirmFrames 2)
            # NOT used for the F-M6 gate (independent of design round-run definition)
            notesC = P['C'].get('notes', [])
            cn_per_dur = {}
            for s in truth_notes:
                d_ms = int(round((s['t1'] - s['t0']) * 1000.0))
                rc = cn_per_dur.setdefault(d_ms, {'notes': 0, 'matchedExact': 0})
                rc['notes'] += 1
                ref_midi = round(69.0 + 12.0 * math.log2(s['f0StartHz'] / 440.0))
                for cn in notesC:
                    a0, a1 = cn['tStartSec'], cn['tEndSec']
                    ov = max(0.0, min(s['t1'], a1) - max(s['t0'], a0))
                    shorter = min(s['t1'] - s['t0'], a1 - a0)
                    if shorter > 0 and ov / shorter >= 0.5 and cn.get('targetMidi') == ref_midi:
                        rc['matchedExact'] += 1
                        break
            for kk, rc in cn_per_dur.items():
                rc['matchedPct'] = r4(100.0 * rc['matchedExact'] / rc['notes']) if rc['notes'] else None
            case['F-M6_contourNotes_diagnostic'] = {
                'note': 'diagnostic only — product contour.notes (buildContour params Y: minNoteMs 128, jumpCents 300, confirmFrames 2); NOT used for F-M6 gate',
                'contourNotesCount': len(notesC),
                'perDurationMatched': {str(k): v for k, v in sorted(cn_per_dur.items())},
                'notes': [{'noteId': nn['noteId'], 'tStartSec': round(nn['tStartSec'], 3), 'tEndSec': round(nn['tEndSec'], 3), 'targetMidi': nn['targetMidi']} for nn in notesC[:12]],
            }

        elif cid == 'SYN-12':
            ocj = [s for s in segs if s['kind'] == 'octave_jump']
            steps = [(ocj[k - 1], ocj[k]) for k in range(1, len(ocj))]
            jumps = []
            for prev, cur in steps:
                t_step = cur['t0']
                i_step = next(i for i in range(n) if times[i] >= t_step - 1e-9)
                first_ok = None
                for i in range(i_step, n):
                    if times[i] >= cur['t1']:
                        break
                    if paired[i] and abs(eC[i]) <= 50.0:
                        first_ok = i
                        break
                delay = (first_ok - i_step) if first_ok is not None else None
                # max octave run inside new segment
                seg_idx = [i for i in range(i_step, n) if times[i] < cur['t1']]
                maxrun = 0
                run = 0
                prev_i = None
                for i in seg_idx:
                    if paired[i] and 950.0 <= abs(eC[i]) <= 1450.0:
                        run = run + 1 if prev_i == i - 1 else 1
                        prev_i = i
                        maxrun = max(maxrun, run)
                    else:
                        run = 0
                        prev_i = None
                jumps.append({'fromHz': prev['f0StartHz'], 'toHz': cur['f0StartHz'],
                              'tStep': round(t_step, 4), 'iStep': i_step,
                              'firstCorrectFrame': first_ok, 'delayFrames': delay,
                              'delayOk': delay is not None and delay <= 2,
                              'maxOctaveRunInNewSegment': maxrun, 'runOk': maxrun <= 2})
            c1 = all(j['delayOk'] for j in jumps)
            c2 = all(j['runOk'] for j in jumps)
            crit.append({'id': 'octave_jump_delay_le_2_frames', 'threshold': 2,
                         'measured': [j['delayFrames'] for j in jumps], 'pass': c1})
            crit.append({'id': 'no_sustained_octave_error_gt_2_frames', 'threshold': 2,
                         'measured': [j['maxOctaveRunInNewSegment'] for j in jumps], 'pass': c2})
            case['details']['jumps'] = jumps
            case['details']['nTruthOctaveJumpSteps'] = len(steps)
            case['F-M5'] = {
                'kind': 'octave_jump_delay',
                'N_truth_octave_jump_steps': len(steps),
                'delayFrames': [j['delayFrames'] for j in jumps],
                'maxOctaveRunInNewSegment': [j['maxOctaveRunInNewSegment'] for j in jumps],
                'delayOk': c1, 'runOk': c2,
            }

        # ---------------- F-M7 contour structure (all cases) — 002 clarifications
        # matched: overlap >=50% of truth-segment duration over truth-grid frames inside the segment (interior points); pitch separately
        # gap-glue: F1 segment has points BEFORE and AFTER a truth silence >50 ms AND >=1 point INSIDE it
        # fragmentation: N F1 segments / N truth segments; max unvoiced run: absolute
        f1segs = P['C']['segments']

        def sg_range(sg):
            return sg['pointIndexStart'], sg['pointIndexEndExclusive']

        # truth silences >50 ms: complement of truth segments inside [0, durationSec]
        dur = float(P['T']['durationSec'])
        intervals = sorted([(s['t0'], s['t1']) for s in segs])
        silences = []
        cursor = 0.0
        for a, b in intervals:
            if a - cursor > 0.050:
                silences.append((cursor, a))
            cursor = max(cursor, b)
        if dur - cursor > 0.050:
            silences.append((cursor, dur))

        seg_frames = [[i for i in range(n) if s['t0'] <= times[i] < s['t1']] for s in segs]

        def seg_match_fraction(si, sg):
            frames = seg_frames[si]
            if not frames:
                return 0.0
            pf0, pf1 = sg_range(sg)
            return sum(1 for i in frames if pf0 <= i < pf1) / len(frames)

        matched_truth = 0
        for si in range(len(segs)):
            if any(seg_match_fraction(si, sg) >= 0.5 for sg in f1segs):
                matched_truth += 1
        matched_f1 = sum(1 for sg in f1segs if any(seg_match_fraction(si, sg) >= 0.5 for si in range(len(segs))))
        rec_all = 100.0 * matched_truth / len(segs) if segs else None
        frag_all = (len(f1segs) / len(segs)) if segs else None

        gap_glue_pairs = 0
        gap_glue_segs = set()
        for (a, b) in silences:
            for k, sg in enumerate(f1segs):
                pf0, pf1 = sg_range(sg)
                idxs = range(pf0, pf1)
                has_before = any(times[i] < a - 1e-9 for i in idxs)
                has_inside = any(a - 1e-9 <= times[i] < b - 1e-9 for i in idxs)
                has_after = any(times[i] >= b - 1e-9 for i in idxs)
                if has_before and has_inside and has_after:
                    gap_glue_pairs += 1
                    gap_glue_segs.add(k)
        gap_glue = len(gap_glue_segs)

        mu = 0
        cur_u = 0
        for i in range(n):
            if pv[i]:
                cur_u = 0
            else:
                cur_u += 1
                mu = max(mu, cur_u)

        case['F-M7'] = {
            'truthSegments': len(segs), 'f1Segments': len(f1segs),
            'matchedTruthSegments': matched_truth, 'matchedF1Segments': matched_f1,
            'segmentRecallPct': r4(rec_all), 'fragmentation': r4(frag_all),
            'truthSilences_gt50ms': len(silences),
            'gapGlue': gap_glue, 'gapGluePairs': gap_glue_pairs,
            'maxUnvoicedRunFrames': mu, 'maxUnvoicedRunMs': r4(mu * HOP_MS),
            'definitions': 'matched = F1 segment covers >=50% of truth-segment frames (truth-grid centres within [t0,t1)); pitch separately; gapGlue = F1 segment with points before AND after a truth silence >50 ms AND >=1 point inside; fragmentation = N F1 segments / N truth segments',
        }
        # structural draft gates
        if cid in ('SYN-08', 'SYN-10', 'SYN-12'):
            crit.append({'id': 'draft_gap_glue_eq_0', 'threshold': 0, 'measured': gap_glue,
                         'pass': gap_glue == 0, 'draft': True})
        if cid == 'SYN-01':
            pass  # segment recall gate already added (in-range) above

        case['criteria'] = crit
        gates = [c for c in crit if c.get('gate', True)]
        if any(c['pass'] is False for c in gates):
            case['verdict'] = 'FAIL'
        elif any(c['pass'] is None for c in gates) or not gates:
            case['verdict'] = 'INCONCLUSIVE'
        else:
            case['verdict'] = 'PASS'
        res['cases'][cid] = case
        summary[cid] = {
            'verdict': case['verdict'],
            'gate': [{'id': c['id'], 'measured': c['measured'], 'pass': c['pass']} for c in crit if c.get('gate', True)],
            'nonGate': [{'id': c['id'], 'measured': c['measured'], 'status': c.get('status')} for c in crit if not c.get('gate', True)],
        }
        gtxt = '; '.join(f"{c['id']}={'None' if c['pass'] is None else ('PASS' if c['pass'] else 'FAIL')} ({c['measured'] if not isinstance(c['measured'], dict) else '{...}'})" for c in crit if c.get('gate', True))
        print(f"{cid} {case['verdict']:>10} | {gtxt}")

    verdicts = {cid: c['verdict'] for cid, c in res['cases'].items()}
    cnt = {}
    for v in verdicts.values():
        cnt[v] = cnt.get(v, 0) + 1
    all_pass = all(v == 'PASS' for v in verdicts.values())
    res['summary'] = {
        'draftVerdict': 'PASS' if all_pass else 'FAIL',
        'note': 'draft-оценка по порогам §4 (DRAFT; не gate без отдельного review); overall PASS только если все gate-кейсы PASS',
        'verdicts': verdicts, 'counts': cnt,
    }
    with open(os.path.join(OUT, 'validation.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('validation.json written')


def pts_conf(P, i):
    return P['C']['points'][i]['conf']


if __name__ == '__main__':
    main()
