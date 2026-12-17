#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Canonical candidate evaluator (702_1, 2026-12-18). Read-only simulation."""
import copy
import json
import os
import sys
import time
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vj_metric_v2 as V


def _merge(events):
    return V.merge_events(events)


def _owner_assign(merged):
    for g in merged:
        g['owner_window'] = V.owner_voronoi(g['mid'])
        mem = [m for m in g['members'] if m['case'] == g['owner_window']] or g['members']
        g['rep'] = max(mem, key=lambda m: (m['n'], -m['t']))
        g['confirmed'] = any(m['ref_kind'] == 'VJ_confirmed' for m in g['members'])
    return merged


def _match(base_events, after_events):
    """Match after events to base events by >50% overlap and same direction. Returns set of matched after indices."""
    matched = set()
    for ai, a in enumerate(after_events):
        for bi, b in enumerate(base_events):
            ov = min(a['tEnd'], b['tEnd']) - max(a['t'], b['t'])
            minlen = min(a['tEnd'] - a['t'], b['tEnd'] - b['t'])
            if ov > 0 and minlen > 0 and ov / minlen >= 0.5 and a['dir'] == b['dir']:
                matched.add(ai)
                break
    return matched


def eval_candidate(name, transform, mask, params=None):
    cases = V.load_cases()
    base_rows = {c['case']: V.load_rows(c, 'stab') for c in cases}
    base_ev = {}
    base_con = {}
    base_ref = {}
    base_seg = {}
    base_note = {}
    for c in cases:
        rows = base_rows[c['case']]
        base_ev[c['case']] = V.vj_core(rows, c, mask=mask, with_ref=True)
        con = V.build_contour(rows)
        base_con[c['case']] = con
        base_seg[c['case']] = V.contour_units_events(con, c, kind='segments', mask=mask)
        base_note[c['case']] = V.contour_units_events(con, c, kind='notes', mask=mask)
        base_ref[c['case']] = V.ref_octave_counts(rows, c, mask, 'slice')
    base_owner = _owner_assign(_merge([e for c in cases if c['case'] in V.OWNER for e in base_ev[c['case']]]))
    base_all = _merge([e for c in cases for e in base_ev[c['case']]])
    base_owner_seg = [e for c in cases if c['case'] in V.OWNER for e in base_seg[c['case']]]
    base_owner_note = [e for c in cases if c['case'] in V.OWNER for e in base_note[c['case']]]

    t0 = time.perf_counter()
    after_rows = {}
    for c in cases:
        after_rows[c['case']] = transform(copy.deepcopy(base_rows[c['case']]), c)
    t_transform = time.perf_counter() - t0

    after_ev = {}
    after_seg = {}
    after_note = {}
    after_ref = {}
    changed = 0
    changed_inside = 0
    changed_outside = 0
    per_case = {}
    for c in cases:
        cid = c['case']
        rows2 = after_rows[cid]
        rows0 = base_rows[cid]
        ev2 = V.vj_core(rows2, c, mask=mask, with_ref=True)
        after_ev[cid] = ev2
        con2 = V.build_contour(rows2)
        after_seg[cid] = V.contour_units_events(con2, c, kind='segments', mask=mask)
        after_note[cid] = V.contour_units_events(con2, c, kind='notes', mask=mask)
        ref2 = V.ref_octave_counts(rows2, c, mask, 'slice')
        after_ref[cid] = ref2
        # changed frames
        base_bounce_frames = set()
        for e in base_ev[cid]:
            base_bounce_frames.update(range(e['i'], e['j'] + 1))
        ch = 0; cin = 0; cout = 0
        for i, (a, b) in enumerate(zip(rows0, rows2)):
            if a != b:
                ch += 1
                if i in base_bounce_frames:
                    cin += 1
                else:
                    cout += 1
        changed += ch; changed_inside += cin; changed_outside += cout
        per_case[cid] = {
            'ds': c['ds'], 'time': c['time'], 'n_core': len(ev2),
            'n_confirmed': sum(1 for e in ev2 if e['ref_kind'] == 'VJ_confirmed'),
            'ref_slice_base': base_ref[cid], 'ref_slice_after': ref2,
            'ref_verdict': ('worsened' if ref2['oct_total'] > base_ref[cid]['oct_total']
                            else 'fixed' if ref2['oct_total'] < base_ref[cid]['oct_total'] else 'unchanged'),
            'changed': ch, 'changed_inside_bounce': cin, 'changed_outside_bounce': cout,
            'contour_seg_core': len(after_seg[cid]),
            'contour_seg_confirmed': sum(1 for e in after_seg[cid] if e['ref_kind'] == 'VJ_confirmed'),
            'contour_note_core': len(after_note[cid]),
            'contour_note_confirmed': sum(1 for e in after_note[cid] if e['ref_kind'] == 'VJ_confirmed'),
        }
    after_owner = _owner_assign(_merge([e for c in cases if c['case'] in V.OWNER for e in after_ev[c['case']]]))
    after_all = _merge([e for c in cases for e in after_ev[c['case']]])
    # match new events
    base_owner_flat = []
    for g in base_owner:
        r = dict(g['rep']); r['t'] = g['t']; r['tEnd'] = g['tEnd']; r['owner_window'] = g['owner_window']
        base_owner_flat.append(r)
    after_owner_flat = []
    for g in after_owner:
        r = dict(g['rep']); r['t'] = g['t']; r['tEnd'] = g['tEnd']; r['owner_window'] = g['owner_window']
        after_owner_flat.append(r)
    matched_owner = _match(base_owner_flat, after_owner_flat)
    new_owner = [after_owner_flat[i] for i in range(len(after_owner_flat)) if i not in matched_owner]
    # all25 unique flat
    def flat(merged):
        out = []
        for g in merged:
            r = dict(g['members'][0]); r['t'] = g['t']; r['tEnd'] = g['tEnd']
            out.append(r)
        return out
    base_all_flat = flat(base_all)
    after_all_flat = flat(after_all)
    matched_all = _match(base_all_flat, after_all_flat)
    new_all = [after_all_flat[i] for i in range(len(after_all_flat)) if i not in matched_all]

    after_owner_seg = [e for c in cases if c['case'] in V.OWNER for e in after_seg[c['case']]]
    after_owner_note = [e for c in cases if c['case'] in V.OWNER for e in after_note[c['case']]]
    ref_worsened = [cid for cid in per_case if per_case[cid]['ref_verdict'] == 'worsened']
    ref_fixed = [cid for cid in per_case if per_case[cid]['ref_verdict'] == 'fixed']
    res = {
        'name': name, 'params': params or {},
        'runtime_transform_ms': round(t_transform * 1000.0, 1),
        'owner_unique': {
            'base_total': len(base_owner), 'base_confirmed': sum(1 for g in base_owner if g['confirmed']),
            'after_total': len(after_owner), 'after_confirmed': sum(1 for g in after_owner if g['confirmed']),
            'after_by_window': {w: sum(1 for g in after_owner if g['owner_window'] == w) for w in V.OWNER},
            'new_total': len(new_owner), 'new_events': [{'t': e['t'], 'tEnd': e['tEnd'], 'midi': e['runMed'], 'dir': e['dir'], 'window': e['owner_window']} for e in new_owner],
            'remaining_events': [{'t': e['t'], 'tEnd': e['tEnd'], 'midi': e['runMed'], 'dir': e['dir'], 'kind': e['ref_kind'], 'window': e['owner_window']} for e in after_owner_flat],
        },
        'all25_unique': {
            'base_total': len(base_all), 'after_total': len(after_all), 'new_total': len(new_all),
            'new_events': [{'t': e['t'], 'tEnd': e['tEnd'], 'midi': e['runMed'], 'dir': e['dir'], 'case': e['case']} for e in new_all[:50]],
            'base_confirmed': sum(1 for g in base_all if any(m['ref_kind'] == 'VJ_confirmed' for m in g['members'])),
            'after_confirmed': sum(1 for g in after_all if any(m['ref_kind'] == 'VJ_confirmed' for m in g['members'])),
        },
        'changed': {'total': changed, 'inside_bounce': changed_inside, 'outside_bounce': changed_outside,
                    'outside_budget_54': changed_outside <= 54},
        'ref': {'worsened': ref_worsened, 'fixed': ref_fixed},
        'contour': {
            'base_seg_core': len(base_owner_seg), 'after_seg_core': len(after_owner_seg),
            'base_seg_confirmed': sum(1 for e in base_owner_seg if e['ref_kind'] == 'VJ_confirmed'),
            'after_seg_confirmed': sum(1 for e in after_owner_seg if e['ref_kind'] == 'VJ_confirmed'),
            'base_note_core': len(base_owner_note), 'after_note_core': len(after_owner_note),
            'base_note_confirmed': sum(1 for e in base_owner_note if e['ref_kind'] == 'VJ_confirmed'),
            'after_note_confirmed': sum(1 for e in after_owner_note if e['ref_kind'] == 'VJ_confirmed'),
        },
        'per_case': per_case,
    }
    res['criteria'] = {
        'C1_vj_core_owner_unique_0': res['owner_unique']['after_total'] == 0,
        'C2_new_vj_core_all25_0': res['all25_unique']['new_total'] == 0,
        'C3_vj_confirmed_owner_unique_0': res['owner_unique']['after_confirmed'] == 0,
        'C4_ref_worsened_0': len(ref_worsened) == 0,
        'C5_changed_outside_le_54': changed_outside <= 54,
    }
    return res


def print_summary(res):
    print('==', res['name'], 'transform_ms', res['runtime_transform_ms'])
    print('  OWNER unique core/confirmed:', res['owner_unique']['base_total'], '/', res['owner_unique']['base_confirmed'],
          '->', res['owner_unique']['after_total'], '/', res['owner_unique']['after_confirmed'],
          'new', res['owner_unique']['new_total'], 'by_window', res['owner_unique']['after_by_window'])
    print('  ALL25 unique core:', res['all25_unique']['base_total'], '->', res['all25_unique']['after_total'],
          'new', res['all25_unique']['new_total'], 'confirmed', res['all25_unique']['base_confirmed'], '->', res['all25_unique']['after_confirmed'])
    print('  changed', res['changed'], 'ref worsened', res['ref']['worsened'], 'fixed', res['ref']['fixed'])
    print('  contour seg', res['contour']['base_seg_core'], '->', res['contour']['after_seg_core'],
          'note', res['contour']['base_note_core'], '->', res['contour']['after_note_core'])
    print('  criteria', res['criteria'])
    if res['owner_unique']['remaining_events']:
        print('  remaining owner:', [(e['t'], e['midi'], e['dir'], e['kind']) for e in res['owner_unique']['remaining_events']])
    if res['owner_unique']['new_events']:
        print('  NEW owner:', res['owner_unique']['new_events'])
