#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · E8/E9 analyzer per pre-reg E8-E9-PREREG-2026-12-17 (b4997781…/0ed1e247…).
E8: parity gate C4 + probe agreement C3 + C2 event/window criterion from mirror frames (in-page JS) and signed e3e5 refs.
E9: C5 transitions + C6 signal/floor/secondary from harm1/harm0 product rows (Playwright runner)."""
import json, os, hashlib
from collections import Counter, OrderedDict
import statistics

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
E3E5 = os.path.normpath(os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5'))
OUT = os.path.join(HERE, 'out')
PREREG = os.path.join(HERE, 'E8-E9-PREREG-2026-12-17.json')
RUN_ID = '20261217b'
SEL = ['ADJ-11','ADJ-26','ADJ-27','ADJ-28','ADJ-29','ADJ-33','ADJ-38','ADJ-55','ADJ-59','ADJ-71','ADJ-75','ADJ-76','ADJ-80','ADJ-92','ADJ-93']
R_EXCLUDED = {'range_edge', 'depth_conf_fail', 'missed', 'onset_tail', 'octave_2tau_other'}
E3_ALLOWED = {'octave_down_prefer_harmonic','octave_up_prefer_harmonic','octave_down_tolerance_first_min','octave_up_tolerance_first_min','ambiguous_probes_both','other_or_ambiguous'}
BRANCHES = ['H_fired','H_cond_fa_false','deepest_diff','basal_argmin']
TOL_TRANS = ['disappeared','new_opposite','worsened_same','fixed_down','fixed_up','new_other','unchanged']

def sha(p):
    h = hashlib.sha256(); h.update(open(p, 'rb').read()); return h.hexdigest()
def r2(x): return None if x is None else round(x, 2)
def r4(x): return None if x is None else round(x, 4)

def load_json(p):
    return json.load(open(p, encoding='utf-8'))

def ndjson(p):
    return [json.loads(l) for l in open(p, encoding='utf-8') if l.strip()]

def eq_obj(a, b, midif_tol=1e-6):
    if a is None or b is None: return False
    am = a.get('midi'); bm = b.get('midi')
    if am != bm: return False
    at = a.get('tauPick'); bt = b.get('tauPick')
    if at != bt: return False
    af = a.get('midiF'); bf = b.get('midiF')
    if af is None or bf is None:
        if af is None and bf is None: return True
        return False
    return abs(af - bf) <= midif_tol

def state_of(arm_row, ref_active, ref_midi):
    if not ref_active or arm_row is None or arm_row.get('midi') is None or arm_row.get('midiF') is None:
        return {'paired': False, 'class': None, 'e': None}
    e = arm_row['midiF'] * 100.0 - ref_midi * 100.0
    if e <= -950.0: cls = 'down'
    elif e >= 950.0: cls = 'up'
    else: cls = 'other'
    return {'paired': True, 'class': cls, 'e': e}

def secondary_counts(base_rows, arm_rows, base_voiced, arm_voiced, idx):
    def nv(v): return v is not None and bool(v)
    vb = sum(1 for i in idx if nv(base_voiced[i]))
    va = sum(1 for i in idx if nv(arm_voiced[i]))
    both = sum(1 for i in idx if nv(base_voiced[i]) and nv(arm_voiced[i]))
    lost = sum(1 for i in idx if nv(base_voiced[i]) and not nv(arm_voiced[i]))
    gained = sum(1 for i in idx if not nv(base_voiced[i]) and nv(arm_voiced[i]))
    return {'n': len(idx), 'voiced_base': vb, 'voiced_arm': va, 'voiced_both': both, 'voiced_lost': lost, 'voiced_gained': gained}

def main():
    prereg = load_json(PREREG)
    wins_meta = {w['adj']: w for w in prereg['windows']}
    e8par = load_json(os.path.join(OUT, 'e8-parity.json'))
    e8meta = load_json(os.path.join(OUT, 'e8-run-meta.json'))
    e9meta = load_json(os.path.join(OUT, 'run-e9-20261217b.json'))
    result = {'probe': 'E8/E9', 'author': '006', 'date': '2026-12-17', 'runId': RUN_ID,
              'prereg': {'md': 'team-m/reports/research-detector-2026-12-17/e8e9/E8-E9-PREREG-2026-12-17.md', 'mdSha256': sha(os.path.join(HERE, 'E8-E9-PREREG-2026-12-17.md')),
                         'json': 'team-m/reports/research-detector-2026-12-17/e8e9/E8-E9-PREREG-2026-12-17.json', 'jsonSha256': sha(PREREG)},
              'ownerGo': {'file': 'e8e9/OWNER-GO-2026-12-17.md', 'sha256': sha(os.path.join(HERE, 'OWNER-GO-2026-12-17.md'))},
              'tree': {'before': e8meta['tree']['before'], 'after': e9meta['tree']['after']},
              'scripts': {'e8_mirror.mjs': sha(os.path.join(HERE, 'e8_mirror.mjs')), 'e8e9_runner.mjs': sha(os.path.join(HERE, 'e8e9_runner.mjs')), 'e8e9_analyze.py': sha(os.path.abspath(__file__))},
              'refs': {'e3e5_frames_total': 7005, 'e3e5_verify_sha256': '05d7c0da26c4dfdc3295b4c1058bc433fd68d9fad33fd93baec7e5addbac3378'},
              'e8': {}, 'e9': {}, 'windows': OrderedDict()}
    # ---------- E8 ----------
    parity_pass = bool(e8par['parity_pass']) and e8par['frames_total'] == 7005 and e8par['midi_mismatch'] == 0 and e8par['tauPick_mismatch'] == 0 and e8par['midiF_mismatch'] == 0 and e8par['nullReason_mismatch'] == 0 and e8par['coverage_fail'] == 0
    e8_windows = OrderedDict()
    probe_checked = {'H_fired': 0, 'deepest_diff': 0}; probe_mismatch = {'H_fired': 0, 'deepest_diff': 0}; probe_examples = []
    e8_event_total = 0; e8_event_detail_all = []
    for aid in SEL:
        sm = load_json(os.path.join(E3E5, 'out/slices', aid, 'slice-meta.json'))
        s = sm['slice_start_s']
        mframes = ndjson(os.path.join(OUT, 'e8', aid, 'mirror-frames.ndjson'))
        ann = ndjson(os.path.join(E3E5, 'out/e3', aid, 'frames-annotated.ndjson'))
        direct = load_json(os.path.join(E3E5, 'out/e3', aid, 'direct-frames.json'))
        assert len(mframes) == len(ann) == len(direct) == 467, (aid, len(mframes), len(ann), len(direct))
        # primary 47 frames: tAbs in [t0-0.5, t0+0.5] using signed tAbs
        t0 = float(wins_meta[aid]['time_start_s'])
        primary = [i for i, a in enumerate(ann) if t0 - 0.5 - 1e-9 <= a['tAbs'] <= t0 + 0.5 + 1e-9]
        refAct = sum(1 for i in primary if ann[i].get('refActive'))
        refUncov = len(primary) - refAct
        # event frames: exact predicate parity with signed anomaly == True
        ev_idx = [i for i in primary if ann[i].get('anomaly') is True]
        # cross-check predicate from raw fields + ref (defensive; must equal signed anomaly)
        mis_pred = 0
        for i in primary:
            a = ann[i]; m = mframes[i]; d = direct[i]
            refActive = bool(a.get('refActive')); refMidi = a.get('refMidi')
            paired = refActive and d['midi'] is not None and d['midiF'] is not None
            out_voiced = d['midi'] is not None and d['midiF'] is not None
            e = (d['midiF'] * 100.0 - refMidi * 100.0) if paired else None
            anom = bool(refActive and d.get('rms') is not None and d['rms'] >= 0.012 and (
                (paired and e is not None and abs(e) >= 200) or
                (out_voiced and d.get('depth') is not None and d['depth'] > 0.5) or
                (not out_voiced)))
            if anom != bool(a.get('anomaly')): mis_pred += 1
        e8_event_total += len(ev_idx)
        # probe agreement C3 on event frames
        for i in ev_idx:
            m = mframes[i]; d = direct[i]; a = ann[i]
            br = m.get('branch')
            if br == 'H_fired':
                probe_checked['H_fired'] += 1
                ph = d.get('probeHarm') or {}; base = d
                ok = (ph.get('midiF') is not None and base.get('midiF') is not None and abs((ph['midiF'] - base['midiF']) - 12.0) <= 1.0)
                if not ok:
                    probe_mismatch['H_fired'] += 1
                    if len(probe_examples) < 20: probe_examples.append({'case': aid, 'i': i, 'check': 'H_fired', 'probeHarm_midiF': ph.get('midiF'), 'baseline_midiF': base.get('midiF')})
            elif br == 'deepest_diff':
                probe_checked['deepest_diff'] += 1
                pt = d.get('probeTol0') or {}
                mt0 = {'midi': m.get('tol0_midi'), 'midiF': m.get('tol0_midiF'), 'tauPick': m.get('tol0_tauPick')}
                base = {'midi': d.get('midi'), 'midiF': d.get('midiF'), 'tauPick': d.get('tauPick')}
                eqm = eq_obj(pt, mt0)
                diff = not eq_obj(pt, base)
                alt = (mt0.get('tauPick') is not None and mt0.get('tauPick') == m.get('argmin_tau'))
                ok = eqm and (diff or alt)
                if not ok:
                    probe_mismatch['deepest_diff'] += 1
                    if len(probe_examples) < 20: probe_examples.append({'case': aid, 'i': i, 'check': 'deepest_diff', 'eq_mirror_tol0': eqm, 'probeTol0': pt, 'mirror_tol0': mt0, 'baseline': base, 'diff_baseline': diff, 'alt_argmin': alt})
        # window branch C2
        num = {b: 0 for b in BRANCHES}
        branch_counts_raw = Counter(); cross = Counter(); label_counts = Counter()
        excluded_count = 0; unknown_labels = 0
        event_detail = []
        for i in ev_idx:
            m = mframes[i]; a = ann[i]
            br = m.get('branch') if m.get('branch') is not None else ('null_' + str(m.get('null_reason')))
            e3lab = a.get('branch')
            if e3lab is None: e3lab = 'none'
            if e3lab in R_EXCLUDED: excluded_count += 1
            elif e3lab not in E3_ALLOWED: unknown_labels += 1
            branch_counts_raw[br] += 1
            label_counts[e3lab] += 1
            cross[f'{br}|{e3lab}'] += 1
            if m.get('branch') in BRANCHES and e3lab not in R_EXCLUDED:
                num[m['branch']] += 1
            event_detail.append({'i': i, 'tAbs': r4(m['tAbs']), 'branch_code': m.get('branch'), 'null_reason': m.get('null_reason'), 'e3_label': e3lab, 'excluded_R': e3lab in R_EXCLUDED,
                                 'e3_class': a.get('class'), 'e': a.get('e'), 'mirror_midi': m.get('mirror_midi'), 'mirror_tauPick': m.get('mirror_tauPick'), 'argmin_tau': m.get('argmin_tau'), 'H_cond': m.get('H_cond'), 'fa_absent': m.get('fa_absent')})
        den = len(ev_idx)
        if den == 0:
            wverdict = 'fundamental_ok'; dominant = None; share = None; tie = False
        else:
            mx = max(num.values()); top_branches = [b for b in BRANCHES if num[b] == mx]
            tie = len(top_branches) > 1
            dominant = top_branches[0] if not tie else None
            share = round(mx / den, 4) if den else None
            if mx > 0 and share is not None and share >= 0.5 and not tie:
                wverdict = 'unambiguous'
            else:
                wverdict = 'residual_ambiguous'
        e8_window = {
            'adj': aid, 'track_code': wins_meta[aid]['track_code'], 'time_start_s': t0, 'direction': wins_meta[aid]['direction'], 'window_class': wins_meta[aid]['window_class'],
            'refAct': refAct, 'refUncovered': refUncov, 'event_frames': den,
            'event_by_code_branch': dict(branch_counts_raw), 'event_by_e3_label': dict(label_counts),
            'cross_table_code_branch_x_e3_ref_class': dict(cross),
            'numerator_counts': num, 'dominant_branch': dominant, 'dominant_share': share, 'tie': tie,
            'window_verdict': wverdict, 'excluded_R_frames': excluded_count, 'unknown_e3_labels': unknown_labels,
            'predicate_parity_mismatch': mis_pred, 'eventDetail': event_detail,
        }
        e8_windows[aid] = e8_window
        e8_event_detail_all.extend([{**d, 'case': aid} for d in event_detail])
    probe_total_mm = probe_mismatch['H_fired'] + probe_mismatch['deepest_diff']
    probe_pass = probe_total_mm == 0
    unamb = [a for a in e8_windows if e8_windows[a]['window_verdict'] == 'unambiguous']
    fund_ok = [a for a in e8_windows if e8_windows[a]['window_verdict'] == 'fundamental_ok']
    resid = [a for a in e8_windows if e8_windows[a]['window_verdict'] == 'residual_ambiguous']
    e8_success = parity_pass and probe_pass and len(unamb) >= 9
    e8_verdict = 'SUCCESS' if e8_success else ('STOP_PARITY_FAIL' if not parity_pass else 'FINDING')
    by_track = {}
    for tr in ['FTI','ITE','BTH']:
        wl = [e8_windows[a] for a in SEL if e8_windows[a]['track_code'] == tr]
        by_track[tr] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['window_verdict'] == 'unambiguous'), 'verdicts': dict(Counter(x['window_verdict'] for x in wl))}
    by_dir = {}
    for d in ['up','down','na']:
        wl = [e8_windows[a] for a in SEL if e8_windows[a]['direction'] == d]
        by_dir[d] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['window_verdict'] == 'unambiguous'), 'verdicts': dict(Counter(x['window_verdict'] for x in wl))}
    loto = {}
    for tr in ['FTI','ITE','BTH']:
        wl = [e8_windows[a] for a in SEL if e8_windows[a]['track_code'] != tr]
        loto['leave_' + tr + '_out'] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['window_verdict'] == 'unambiguous'), 'pct': round(100.0*sum(1 for x in wl if x['window_verdict']=='unambiguous')/len(wl), 2), 'verdicts': dict(Counter(x['window_verdict'] for x in wl))}
    result['e8'] = {
        'parity_gate': {'pass': parity_pass, 'frames_total': e8par['frames_total'], 'midi_mismatch': e8par['midi_mismatch'], 'tauPick_mismatch': e8par['tauPick_mismatch'], 'midiF_mismatch': e8par['midiF_mismatch'], 'nullReason_mismatch': e8par['nullReason_mismatch'], 'coverage_fail': e8par['coverage_fail'], 'null_counts': e8par['null_counts'], 'branch_counts': e8par['branch_counts'], 'parity_pass': e8par['parity_pass']},
        'probe_agreement': {'pass': probe_pass, 'event_frames_total': e8_event_total, 'H_fired_checked': probe_checked['H_fired'], 'H_fired_mismatch': probe_mismatch['H_fired'], 'deepest_diff_checked': probe_checked['deepest_diff'], 'deepest_diff_mismatch': probe_mismatch['deepest_diff'], 'examples': probe_examples},
        'criterion': {'unambiguous_windows': len(unamb), 'total': len(SEL), 'threshold_windows': 9, 'criterion_met': len(unamb) >= 9, 'parity_pass': parity_pass, 'probe_pass': probe_pass, 'success': e8_success, 'verdict': e8_verdict, 'fundamental_ok_windows': fund_ok, 'residual_windows': resid, 'unambiguous_list': unamb},
        'aggregates': {'byTrack': by_track, 'byDirection': by_dir, 'loto': loto},
        'windows': e8_windows, 'eventDetailsAll': e8_event_detail_all,
    }
    # ---------- E9 ----------
    e9_windows = OrderedDict()
    run_ok = (e9meta['baselineParity']['mismatches'] == 0 and e9meta['baselineParity']['frames'] == 7005 and e9meta['asserts']['allPassed'] and e9meta['asserts']['errors'] == 0)
    for aid in SEL:
        sm = load_json(os.path.join(E3E5, 'out/slices', aid, 'slice-meta.json'))
        ann = ndjson(os.path.join(E3E5, 'out/e3', aid, 'frames-annotated.ndjson'))
        h1 = load_json(os.path.join(OUT, 'e9', aid, 'harm1_baseline-rows.json'))
        h0 = load_json(os.path.join(OUT, 'e9', aid, 'harm0-rows.json'))
        ch1 = load_json(os.path.join(OUT, 'e9', aid, 'harm1_baseline-contour.json'))
        ch0 = load_json(os.path.join(OUT, 'e9', aid, 'harm0-contour.json'))
        sh1 = load_json(os.path.join(OUT, 'e9', aid, 'harm1_baseline-stab.json'))
        sh0 = load_json(os.path.join(OUT, 'e9', aid, 'harm0-stab.json'))
        cm1 = load_json(os.path.join(OUT, 'e9', aid, 'call-meta-harm1_baseline.json'))
        cm0 = load_json(os.path.join(OUT, 'e9', aid, 'call-meta-harm0.json'))
        assert len(h1) == len(h0) == len(ann) == 467, aid
        t0 = float(wins_meta[aid]['time_start_s'])
        # verify row grid/time alignment with signed tAbs
        primary = [i for i, a in enumerate(ann) if t0 - 0.5 - 1e-9 <= a['tAbs'] <= t0 + 0.5 + 1e-9]
        # sanity: timeSec matches signed ann timeSec
        time_mis = sum(1 for i in range(467) if abs((sm['slice_start_s'] + h1[i]['timeSec']) - ann[i]['tAbs']) > 1e-5)
        U = [i for i in primary if ann[i].get('refActive') is True]
        trans = {k: 0 for k in TOL_TRANS}
        base_down = base_up = arm_down = arm_up = paired_both = missed_base = missed_arm = missed_any = 0
        for i in U:
            a = ann[i]; rb = h1[i]; ra = h0[i]
            ref_midi = a['refMidi']
            sb = state_of(rb, True, ref_midi); sa = state_of(ra, True, ref_midi)
            B = sb['paired']; A = sa['paired']
            # counters
            if B and sb['class'] == 'down': base_down += 1
            if B and sb['class'] == 'up': base_up += 1
            if A and sa['class'] == 'down': arm_down += 1
            if A and sa['class'] == 'up': arm_up += 1
            if B and A: paired_both += 1
            rms_ok = rb.get('rms') is not None and rb['rms'] >= 0.012
            if ann[i].get('refActive') and rms_ok and rb.get('midi') is None: missed_base += 1
            if ann[i].get('refActive') and rms_ok and ra.get('midi') is None: missed_arm += 1
            if ann[i].get('refActive') and rms_ok and (rb.get('midi') is None or ra.get('midi') is None): missed_any += 1
            # transition priority C5
            if B and not A:
                tr = 'disappeared'
            elif B and A:
                bc = sb['class']; ac = sa['class']; baseOct = bc in ('down','up'); armOct = ac in ('down','up')
                eb = abs(sb['e']); ea = abs(sa['e'])
                if baseOct and armOct and bc != ac:
                    tr = 'new_opposite'
                elif (baseOct and armOct and ea >= eb) or ((not baseOct) and armOct):
                    tr = 'worsened_same'
                elif baseOct and not armOct:
                    tr = 'fixed_down' if bc == 'down' else 'fixed_up'
                elif baseOct and armOct and ea < eb:
                    tr = 'new_other'
                else:
                    tr = 'unchanged'
            elif (not B) and A:
                tr = 'new_other'
            else:
                tr = 'unchanged'
            trans[tr] += 1
        trans_sum_ok = sum(trans.values()) == len(U)
        refAct = len(U); refActPct = round(100.0 * refAct / 47.0, 1) if primary else 0.0
        eligible = refAct >= 10
        trigger = bool(eligible and base_down >= 1 and trans['fixed_down'] >= 1)
        # secondary all-voiced / contour / stabilize / slice-wide
        allidx = list(range(467))
        def raw_voiced(rows): return [r.get('midi') is not None for r in rows]
        def contour_voiced(pts): return [bool(p.get('voiced')) for p in pts]
        def stab_voiced(rows): return [r.get('midi') is not None for r in rows]
        sec_raw = secondary_counts(h1, h0, raw_voiced(h1), raw_voiced(h0), primary)
        sec_cont = secondary_counts(ch1, ch0, contour_voiced(ch1), contour_voiced(ch0), primary)
        sec_stab = secondary_counts(sh1, sh0, stab_voiced(sh1), stab_voiced(sh0), primary)
        sw_raw = secondary_counts(h1, h0, raw_voiced(h1), raw_voiced(h0), allidx)
        sw_cont = secondary_counts(ch1, ch0, contour_voiced(ch1), contour_voiced(ch0), allidx)
        sw_stab = secondary_counts(sh1, sh0, stab_voiced(sh1), stab_voiced(sh0), allidx)
        rec = {'adj': aid, 'track_code': wins_meta[aid]['track_code'], 'time_start_s': t0, 'direction': wins_meta[aid]['direction'], 'window_class': wins_meta[aid]['window_class'],
               'refAct': refAct, 'refActPct': refActPct, 'refUncovered': 47 - refAct, 'eligible_primary': eligible,
               'paired_both': paired_both, 'transitions': trans, 'sum_check': {'sum': sum(trans.values()), 'U': refAct, 'ok': trans_sum_ok},
               'shares_vs_U': {k: (round(100.0 * trans[k] / refAct, 2) if refAct else None) for k in TOL_TRANS},
               'baseline_paired_octave_down': base_down, 'baseline_paired_octave_up': base_up,
               'arm_paired_octave_down': arm_down, 'arm_paired_octave_up': arm_up,
               'missed': missed_any, 'missed_baseline': missed_base, 'missed_arm': missed_arm,
               'trigger_window': trigger, 'time_parity_mismatch': time_mis,
               'secondary': {'allvoiced_raw': sec_raw, 'allvoiced_contour': sec_cont, 'allvoiced_stabilize': sec_stab,
                             'slicewide': {'raw': sw_raw, 'contour': sw_cont, 'stabilize': sw_stab}},
               'callMeta': {'harm1_optionsKey': cm1.get('optionsKey'), 'harm0_optionsKey': cm0.get('optionsKey'), 'harm1_sha256': cm1.get('sha256'), 'harm0_sha256': cm0.get('sha256')}}
        e9_windows[aid] = rec
    bad_keys = ['disappeared','worsened_same','new_opposite','new_other']
    guard = {k: sum(e9_windows[a]['transitions'][k] for a in SEL) for k in bad_keys}
    triggers = [a for a in SEL if e9_windows[a]['trigger_window']]
    signal = bool(len(triggers) > 0 and sum(guard.values()) == 0)
    e9_verdict = 'SIGNAL' if signal else 'FINDING'
    # sensitivity table floors frames 0,5,10,15 (eligible window |U|>=floor); global guard constant over all 15; signal per floor
    sens = []
    for fl in [0, 5, 10, 15]:
        tw = [a for a in SEL if e9_windows[a]['refAct'] >= fl and e9_windows[a]['baseline_paired_octave_down'] >= 1 and e9_windows[a]['transitions']['fixed_down'] >= 1]
        sens.append({'floor_frames': fl, 'floor_pct_of_47': round(100.0*fl/47.0, 1), 'eligible_windows': sum(1 for a in SEL if e9_windows[a]['refAct'] >= fl),
                     'trigger_windows': tw, 'trigger_count': len(tw), 'guard_counts_all15': guard, 'guard_sum': sum(guard.values()),
                     'signal': bool(len(tw) > 0 and sum(guard.values()) == 0)})
    by_track9 = {}; by_dir9 = {}
    for tr in ['FTI','ITE','BTH']:
        wl = [e9_windows[a] for a in SEL if e9_windows[a]['track_code'] == tr]
        by_track9[tr] = {'n': len(wl), 'trigger_windows': [x['adj'] for x in wl if x['trigger_window']], 'transitions': {k: sum(x['transitions'][k] for x in wl) for k in TOL_TRANS}, 'missed': sum(x['missed'] for x in wl)}
    for d in ['up','down','na']:
        wl = [e9_windows[a] for a in SEL if e9_windows[a]['direction'] == d]
        by_dir9[d] = {'n': len(wl), 'trigger_windows': [x['adj'] for x in wl if x['trigger_window']], 'transitions': {k: sum(x['transitions'][k] for x in wl) for k in TOL_TRANS}, 'missed': sum(x['missed'] for x in wl)}
    result['e9'] = {
        'baseline_parity': {'ok': e9meta['baselineParity']['mismatches'] == 0, 'frames': e9meta['baselineParity']['frames'], 'mismatches': e9meta['baselineParity']['mismatches'], 'fields': ['timeSec','midi','midiF','rms','depth','amb','octFlag']},
        'run_ok': run_ok, 'full_prog': 'absent',
        'signal': signal, 'verdict': e9_verdict, 'trigger_windows': triggers,
        'worsening_guard_total': guard, 'worsening_guard_sum': sum(guard.values()),
        'sensitivity_table': sens,
        'byTrack': by_track9, 'byDirection': by_dir9,
        'totals': {k: sum(e9_windows[a]['transitions'][k] for a in SEL) for k in TOL_TRANS},
        'missed_total': sum(e9_windows[a]['missed'] for a in SEL),
        'windows': e9_windows,
    }
    # combined windows in result
    for aid in SEL:
        result['windows'][aid] = {'meta': wins_meta[aid], 'e8': e8_windows[aid], 'e9': e9_windows[aid]}
    # cross-check all script SHAs present / run meta
    result['run_meta'] = {'e8RunMetaSha256': sha(os.path.join(OUT, 'e8-run-meta.json')), 'e8ParitySha256': sha(os.path.join(OUT, 'e8-parity.json')),
                          'e9RunMetaSha256': sha(os.path.join(OUT, 'run-e9-20261217b.json')),
                          'e9BaselineParityFrames': e9meta['baselineParity']['frames'], 'e9BaselineParityMismatches': e9meta['baselineParity']['mismatches'],
                          'e9AssertFailures': e9meta.get('assertFailures', []), 'e9Errors': e9meta.get('errors', [])}
    outp = os.path.join(OUT, 'e8e9-result-20261217b.json')
    open(outp, 'w', encoding='utf-8').write(json.dumps(result, ensure_ascii=False, separators=(',', ':')))
    print('WROTE', outp, os.path.getsize(outp), 'sha', sha(outp))
    print('E8 parity', parity_pass, 'probe', probe_pass, 'unambiguous', len(unamb), '/15', 'verdict', e8_verdict, 'fund', fund_ok, 'resid', resid)
    print('E8 probes', probe_checked, probe_mismatch)
    print('E9 signal', signal, e9_verdict, 'triggers', triggers, 'guard', guard, 'totals', result['e9']['totals'], 'missed', result['e9']['missed_total'])
    for a in SEL:
        w=e8_windows[a]; z=e9_windows[a]
        print(a, wins_meta[a]['track_code'], wins_meta[a]['direction'], '| E8 ev', w['event_frames'], w['window_verdict'], w['dominant_branch'], w['dominant_share'], w['numerator_counts'], '| E9 refU', z['refAct'], 'trig', z['trigger_window'], {k:z['transitions'][k] for k in TOL_TRANS if z['transitions'][k]}, 'baseDn', z['baseline_paired_octave_down'], 'miss', z['missed'])

if __name__ == '__main__':
    main()
