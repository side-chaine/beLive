#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""702_1 · canonical VJ metric v2 for F1 octave jumps · 2026-12-18 (read-only).

Canonical parameters (frozen by OCTAVE-JUMPS-PREREG-2026-12-18):
  runs: consecutive voiced frames with |midi - first_midi| <= 1
  VJ_core (ref-free): run length L <= Lmax (primary 8; sensitivity 11),
    gap to prev/next run <= G (1) None frames, context run length >= C (3),
    context = median of neighbor run (sensitivity: first frame),
    |prevMed - nextMed| <= 2, |runMed - ctx| in [11,13], pc_delta <= 1.
  VJ_confirmed: per-frame ref over run frames: >=80% ctx (|ref-ctx|<=2), 0% run
    (|ref-frame_midi|<=1), masked frames excluded (HIGH-confidence ref anomalies only).
  VJ_contour: same rule on buildContour segments and notes (secondary, mandatory).
  Dedup: union events merged by >50% time overlap (or start diff <= 2 hops);
    OWNER-6 assigned by Voronoi to nearest timecode (64,80,87,93,121,130).
No files outside the given output path are written. src/ is never touched.
"""
import argparse
import bisect
import json
import math
import os
import statistics
from collections import Counter

ROOT = '/home/nikit/projects/beLive'
UF = os.path.join(ROOT, 'team-m/reports/upper-fix-2026-12-17')
E3 = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5')
BTH = os.path.join(ROOT, 'team-m/reports/bug-profiles/bth-full-2026-12-17')
PILOT = os.path.join(ROOT, 'team-m/reports/pilot-sublift-2026-12-17')
REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
BTH_MIDI = os.path.join(REFS, 'Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid')
HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_ANOM = os.path.join(HERE, 'OCTAVE-REF-ANOMALIES-2026-12-18.json')

SR = 48000
HOP = 1024
FRAME = 2048
HOP_SEC = HOP / SR
HOP_MS = HOP_SEC * 1000.0
OWNER = ['BTH-FULL-01', 'BTH-FULL-02', 'BTH-FULL-03', 'BTH-FULL-04', 'BTH-FULL-05', 'BTH-2M10']
OWNER_TIMECODE = {
    'BTH-FULL-01': 64.0, 'BTH-FULL-02': 80.0, 'BTH-FULL-03': 87.0,
    'BTH-FULL-04': 93.0, 'BTH-FULL-05': 121.0, 'BTH-2M10': 130.0,
}
OWNER_BY_TC = {v: k for k, v in OWNER_TIMECODE.items()}
OWNER_BOUNDARIES = [72.0, 83.5, 90.0, 107.0, 125.5]

# ---------- SMF parser (independent; same melody-track rule as accepted E3/E5) ----------

def _vlq(d, i):
    v = 0
    while True:
        b = d[i]; i += 1
        v = (v << 7) | (b & 0x7f)
        if not (b & 0x80):
            return v, i


def parse_smf(path):
    d = open(path, 'rb').read()
    if d[:4] != b'MThd':
        raise ValueError('no MThd')
    hlen = int.from_bytes(d[4:8], 'big')
    fmt = int.from_bytes(d[8:10], 'big')
    ntrks = int.from_bytes(d[10:12], 'big')
    div = int.from_bytes(d[12:14], 'big')
    i = 8 + hlen
    tracks = []
    for _ in range(ntrks):
        if d[i:i + 4] != b'MTrk':
            raise ValueError('no MTrk')
        ln = int.from_bytes(d[i + 4:i + 8], 'big')
        t = d[i + 8:i + 8 + ln]; i += 8 + ln
        j = 0; tick = 0; run = None; evs = []; tempos = []
        while j < len(t):
            dt, j = _vlq(t, j); tick += dt
            if j >= len(t):
                break
            b = t[j]
            if b == 0xFF:
                j += 1; typ = t[j]; j += 1; ln2, j = _vlq(t, j); data = t[j:j + ln2]; j += ln2
                if typ == 0x51:
                    tempos.append((tick, int.from_bytes(data, 'big')))
                if typ == 0x2F:
                    break
                continue
            if b in (0xF0, 0xF7):
                j += 1; ln2, j = _vlq(t, j); j += ln2; continue
            if b & 0x80:
                run = b; j += 1
            st = run; hi = st & 0xf0
            if hi in (0x80, 0x90, 0xA0, 0xB0, 0xE0):
                d1 = t[j]; d2 = t[j + 1]; j += 2
            elif hi in (0xC0, 0xD0):
                d1 = t[j]; d2 = 0; j += 1
            else:
                j += 1; continue
            if hi in (0x80, 0x90):
                evs.append((tick, hi, d1, d2))
        tracks.append({'events': evs, 'tempos': tempos})
    return {'format': fmt, 'ntrks': ntrks, 'division': div, 'tracks': tracks}


def smf_notes(path):
    m = parse_smf(path)
    div = m['division']
    tempos = sorted({(tk, tp) for tr in m['tracks'] for (tk, tp) in tr['tempos']})
    if not tempos or tempos[0][0] > 0:
        tempos = [(0, 500000)] + [x for x in tempos if x[0] > 0]
    tmap = []
    for tk, tp in tempos:
        if tmap and tmap[-1][0] == tk:
            tmap[-1] = (tk, tp)
        else:
            tmap.append((tk, tp))

    def tick2sec(tick):
        sec = 0.0; prev_tick = 0; prev_tp = tmap[0][1]
        for tk, tp in tmap:
            if tk >= tick:
                break
            sec += (tk - prev_tick) * prev_tp / div / 1e6
            prev_tick = tk; prev_tp = tp
        return sec + (tick - prev_tick) * prev_tp / div / 1e6

    counts = [sum(1 for e in tr['events'] if e[1] == 0x90 and e[3] > 0) for tr in m['tracks']]
    melody_idx = max(range(len(counts)), key=lambda k: counts[k]) if counts else -1
    notes = []
    if melody_idx >= 0:
        tr = m['tracks'][melody_idx]
        active = {}
        for (tick, hi, p, v) in sorted(tr['events'], key=lambda x: x[0]):
            if hi == 0x90 and v > 0:
                active.setdefault(p, []).append((tick, v))
            elif hi == 0x80 or (hi == 0x90 and v == 0):
                if active.get(p):
                    st, vel = active[p].pop()
                    s, e = tick2sec(st), tick2sec(tick)
                    if e > s:
                        notes.append((s, e, p, vel))
        for p, lst in active.items():
            for st, vel in lst:
                notes.append((tick2sec(st), tick2sec(st) + 0.05, p, vel))
    notes.sort(key=lambda x: (x[0], x[1]))
    return notes


class Ref:
    def __init__(self, notes):
        self.notes = notes
        self.starts = [n[0] for n in notes]

    def at(self, t):
        hi = bisect.bisect_right(self.starts, t + 1e-9)
        cand = []
        for k in range(hi - 1, -1, -1):
            s, e, p, v = self.notes[k]
            if s > t:
                continue
            if hi - 1 - k > 8:
                break
            if s <= t < e:
                cand.append((s, e, p, v))
        if not cand:
            return None
        cand.sort(key=lambda x: (-(x[1] - x[0]), -x[2]))
        return {'midi': cand[0][2], 'start': cand[0][0], 'end': cand[0][1]}


# ---------- cases ----------

def load_cases():
    prereg = json.load(open(os.path.join(E3, 'E3-E5-PREREG-2026-12-17.json'), encoding='utf-8'))
    refs = {}
    for tr, info in prereg['tracks'].items():
        refs[tr] = Ref(smf_notes(os.path.join(REFS, info['midi'])))
    ref_bth = Ref(smf_notes(BTH_MIDI))
    cases = []
    man = json.load(open(os.path.join(BTH, 'manifest.json'), encoding='utf-8'))
    for w in man['windows']:
        cases.append({'case': w['id'], 'ds': 'BTH9', 't0': w['time_s'], 's0': w['slice']['start_s'],
                      'dur': w['slice']['dur_s'], 'time': w['time'], 'ref': ref_bth, 'track': 'BTH'})
    m2 = json.load(open(os.path.join(PILOT, 'bth-2m10/slice-meta.json'), encoding='utf-8'))
    cases.append({'case': 'BTH-2M10', 'ds': 'BTH-2M10', 't0': 130.0, 's0': m2['slice_start_s'],
                  'dur': m2['slice_dur_s'], 'time': '2:10', 'ref': ref_bth, 'track': 'BTH'})
    for w in prereg['selection']['windows']:
        sm = json.load(open(os.path.join(E3, 'out/slices', w['adj'], 'slice-meta.json'), encoding='utf-8'))
        cases.append({'case': w['adj'], 'ds': 'A-15', 't0': w['time_start_s'], 's0': sm['slice_start_s'],
                      'dur': sm['slice_dur_s'], 'time': w['timecode'], 'ref': refs[w['track_code']],
                      'track': w['track_code'], 'direction': w.get('direction')})
    return cases


def load_rows(case, scope='stab'):
    return json.load(open(os.path.join(UF, 'out/base', case['ds'], case['case'], scope + '-rows.json'), encoding='utf-8'))


def load_anomalies(path):
    if not path or not os.path.exists(path):
        return []
    d = json.load(open(path, encoding='utf-8'))
    out = []
    for e in d.get('entries', []):
        if e.get('mask_for_ref_metrics'):
            out.append((float(e['t_start']), float(e['t_end']), e['id']))
    return out


def masked(t, mask):
    for a, b, _ in mask:
        if a - 1e-9 <= t <= b + 1e-9:
            return True
    return False


# ---------- runs / VJ core ----------

def runs_of(rows):
    rr = []
    i = 0
    n = len(rows)
    while i < n:
        if rows[i]['midi'] is None:
            i += 1
            continue
        base = rows[i]['midi']
        j = i
        while j + 1 < n and rows[j + 1]['midi'] is not None and abs(rows[j + 1]['midi'] - base) <= 1:
            j += 1
        rr.append((i, j))
        i = j + 1
    return rr


def pc_delta(a, b):
    d = (round(a) - round(b)) % 12
    return min(d, 12 - d)


def median_vals(rows, a, b):
    return statistics.median([rows[q]['midi'] for q in range(a, b + 1) if rows[q]['midi'] is not None])


def classify_ref_event(e, rows, case, mask, ctx_mode='median'):
    run_n = e['n']; nrun = nctx = nother = nnone = nmask = 0
    for q in range(e['i'], e['j'] + 1):
        t = case['s0'] + rows[q]['timeSec']
        if masked(t, mask):
            nmask += 1
            continue
        rn = case['ref'].at(t)
        rm = rn['midi'] if rn else None
        if rm is None:
            nnone += 1
        elif abs(rm - rows[q]['midi']) <= 1:
            nrun += 1
        elif abs(rm - e['ctxmean']) <= 2:
            nctx += 1
        else:
            nother += 1
    valid = run_n - nmask
    e2 = dict(e)
    e2.update(nrun=nrun, nctx=nctx, nother=nother, nnone=nnone, nmask=nmask,
              run_frac=(nrun / valid if valid else 0.0), ctx_frac=(nctx / valid if valid else 0.0))
    if valid == 0:
        kind = 'masked'
    elif nrun / valid >= 0.5:
        kind = 'ref_run_overlap'
    elif (nctx / valid) >= 0.8 and nrun == 0:
        kind = 'VJ_confirmed'
    elif nnone / valid >= 0.5:
        kind = 'ref_gap'
    else:
        kind = 'other'
    e2['ref_kind'] = kind
    return e2


def vj_core(rows, case, Lmax=8, G=1, C=3, agree=2, jump_lo=11.0, jump_hi=13.0,
            pc_tol=1, ctx_mode='median', mask=None, with_ref=True):
    mask = mask or []
    rr = runs_of(rows)
    out = []
    for k, (i, j) in enumerate(rr):
        L = j - i + 1
        if L > Lmax:
            continue
        if k == 0 or k + 1 >= len(rr):
            continue
        pi, pj = rr[k - 1]
        ni, nj = rr[k + 1]
        if i - pj - 1 > G or ni - j - 1 > G:
            continue
        if (pj - pi + 1) < C or (nj - ni + 1) < C:
            continue
        if ctx_mode == 'median':
            prev = median_vals(rows, pi, pj)
            nxt = median_vals(rows, ni, nj)
        else:
            prev = rows[pi]['midi']
            nxt = rows[ni]['midi']
        if abs(prev - nxt) > agree:
            continue
        ctx = (prev + nxt) / 2.0
        run_med = median_vals(rows, i, j)
        d = run_med - ctx
        if not (jump_lo <= abs(d) <= jump_hi):
            continue
        if pc_delta(run_med, ctx) > pc_tol:
            continue
        e = {
            'case': case['case'], 'time': case['time'], 'ds': case['ds'],
            't': round(case['s0'] + rows[i]['timeSec'], 3),
            'tEnd': round(case['s0'] + rows[j]['timeSec'], 3),
            'i': i, 'j': j, 'n': L,
            'midi': rows[i]['midi'], 'runMed': run_med, 'ctx': [prev, nxt], 'ctxmean': ctx,
            'dir': 'upper' if d > 0 else 'lower',
        }
        if with_ref:
            e = classify_ref_event(e, rows, case, mask, ctx_mode)
        out.append(e)
    return out


# ---------- buildContour replica (src/sandbox702/pitchline/buildContour.ts) ----------

def build_contour(rows):
    points = []
    for r in rows:
        voiced0 = r['midi'] is not None
        cents = None
        if voiced0:
            cents = (r['midiF'] if r.get('midiF') is not None else r['midi']) * 100.0
        conf = max(0.05, min(1.0, 1.0 - r['depth'])) if voiced0 else 0.0
        t_sec = round(r['timeSec'] * SR) / SR
        points.append({'tSec': t_sec, 'cents': cents, 'conf': conf,
                       'voiced': cents is not None and conf >= 0.5})
    if not points:
        return {'points': points, 'segments': [], 'notes': []}
    vidx = [i for i, p in enumerate(points) if p['voiced']]
    if not vidx:
        return {'points': points, 'segments': [], 'notes': []}
    max_gap = (HOP_MS * 1.5) / 1000.0
    jump_cents = 300.0
    confirm_frames = 2
    min_note_ms = HOP_MS * 6.0
    hop_sec = HOP / SR

    def confirms(pos):
        needed = confirm_frames - 1
        if needed <= 0:
            return True
        first_idx = vidx[pos]
        first_c = points[first_idx]['cents']
        prev_idx = first_idx
        confirmed = 0
        for pos2 in range(pos + 1, len(vidx)):
            idx = vidx[pos2]
            p = points[idx]; pr = points[prev_idx]
            if p['cents'] is None:
                break
            if p['tSec'] - pr['tSec'] > max_gap:
                return False
            if abs(p['cents'] - first_c) >= jump_cents:
                return False
            confirmed += 1
            prev_idx = idx
            if confirmed >= needed:
                break
        return confirmed == needed

    segments = []
    run_start = vidx[0]
    last_voiced = run_start
    anchor = points[run_start]['cents']
    for pos in range(1, len(vidx)):
        idx = vidx[pos]
        p = points[idx]; prev = points[last_voiced]
        if p['cents'] is None:
            continue
        if p['tSec'] - prev['tSec'] > max_gap:
            if last_voiced + 1 > run_start:
                segments.append((run_start, last_voiced + 1))
            run_start = idx; last_voiced = idx; anchor = p['cents']
            continue
        is_jump = abs(p['cents'] - anchor) >= jump_cents
        if is_jump and confirms(pos):
            if idx > run_start:
                segments.append((run_start, idx))
            run_start = idx; last_voiced = idx; anchor = p['cents']
            continue
        last_voiced = idx
        if not is_jump:
            anchor = p['cents']
    if last_voiced + 1 > run_start:
        segments.append((run_start, last_voiced + 1))

    notes = []
    for (s, e) in segments:
        t_start = points[s]['tSec']
        t_end = points[e]['tSec'] if e < len(points) else points[e - 1]['tSec'] + hop_sec
        dur_ms = (t_end - t_start) * 1000.0
        if dur_ms + 1e-9 < min_note_ms:
            continue
        cents = [points[i]['cents'] for i in range(s, e) if points[i]['voiced'] and points[i]['cents'] is not None]
        if not cents:
            continue
        pitch = statistics.median(cents)
        notes.append({'start': s, 'end': e, 'pitchCents': pitch, 'midi': pitch / 100.0,
                      'tStart': t_start, 'tEnd': t_end})
    return {'points': points, 'segments': [{'start': s, 'end': e} for (s, e) in segments], 'notes': notes}


def contour_units_events(contour, case, kind='segments', Lmax=8, G=1, C=3, agree=2,
                         jump_lo=11.0, jump_hi=13.0, pc_tol=1, mask=None):
    mask = mask or []
    points = contour['points']
    units = contour['segments'] if kind == 'segments' else contour['notes']
    # compute unit length and median midi
    enriched = []
    for u in units:
        s, e = u['start'], u['end']
        vals = [points[i]['cents'] / 100.0 for i in range(s, e) if points[i]['voiced'] and points[i]['cents'] is not None]
        if not vals:
            continue
        enriched.append({'start': s, 'end': e, 'n': e - s, 'med': statistics.median(vals), 'vals': vals})
    out = []
    for k, u in enumerate(enriched):
        if u['n'] > Lmax:
            continue
        if k == 0 or k + 1 >= len(enriched):
            continue
        p = enriched[k - 1]; nx = enriched[k + 1]
        if u['start'] - p['end'] > G or nx['start'] - u['end'] > G:
            continue
        if p['n'] < C or nx['n'] < C:
            continue
        if abs(p['med'] - nx['med']) > agree:
            continue
        ctx = (p['med'] + nx['med']) / 2.0
        d = u['med'] - ctx
        if not (jump_lo <= abs(d) <= jump_hi):
            continue
        if pc_delta(u['med'], ctx) > pc_tol:
            continue
        # ref per-frame
        nrun = nctx = nother = nnone = nmask = 0
        for i in range(u['start'], u['end']):
            if not points[i]['voiced'] or points[i]['cents'] is None:
                continue
            t = case['s0'] + points[i]['tSec']
            if masked(t, mask):
                nmask += 1
                continue
            rn = case['ref'].at(t); rm = rn['midi'] if rn else None
            m = points[i]['cents'] / 100.0
            if rm is None:
                nnone += 1
            elif abs(rm - m) <= 1:
                nrun += 1
            elif abs(rm - ctx) <= 2:
                nctx += 1
            else:
                nother += 1
        valid = (u['end'] - u['start']) - nmask
        if valid <= 0:
            rk = 'masked'
        elif nrun / valid >= 0.5:
            rk = 'ref_run_overlap'
        elif nctx / valid >= 0.8 and nrun == 0:
            rk = 'VJ_confirmed'
        elif nnone / valid >= 0.5:
            rk = 'ref_gap'
        else:
            rk = 'other'
        out.append({
            'case': case['case'], 'time': case['time'], 'ds': case['ds'], 'unit': kind,
            't': round(case['s0'] + points[u['start']]['tSec'], 3),
            'tEnd': round(case['s0'] + points[u['end'] - 1]['tSec'], 3),
            'i': u['start'], 'j': u['end'] - 1, 'n': u['n'],
            'midi': points[u['start']]['cents'] / 100.0, 'runMed': u['med'],
            'ctx': [p['med'], nx['med']], 'ctxmean': ctx,
            'dir': 'upper' if d > 0 else 'lower',
            'ref_kind': rk, 'nrun': nrun, 'nctx': nctx, 'nother': nother, 'nnone': nnone, 'nmask': nmask,
        })
    return out


# ---------- ref octave metric (secondary; mask applied) ----------

def ref_octave_counts(rows, case, mask, scope='slice'):
    up = down = 0
    for r in rows:
        t = case['s0'] + r['timeSec']
        if masked(t, mask):
            continue
        if scope == 'slice':
            if not (case['s0'] + 0.5 - 1e-9 <= t <= case['s0'] + case['dur'] - 0.5 + 1e-9):
                continue
        else:
            if not (case['t0'] - 0.5 - 1e-9 <= t <= case['t0'] + 0.5 + 1e-9):
                continue
        if r['midi'] is None or r.get('midiF') is None:
            continue
        rn = case['ref'].at(t)
        if not rn:
            continue
        e = r['midiF'] * 100.0 - rn['midi'] * 100.0
        a = abs(e)
        if 950 <= a <= 1450:
            if e > 0:
                up += 1
            else:
                down += 1
    return {'up': up, 'down': down, 'oct_total': up + down}


# ---------- dedup / Voronoi ----------

def merge_events(events):
    """Merge events across slices if overlap > 50% of shorter event or |start diff| <= 2 hops."""
    evs = sorted(events, key=lambda e: (e['t'], e['tEnd']))
    groups = []
    for e in evs:
        placed = False
        for g in groups:
            for m in g:
                ov = min(e['tEnd'], m['tEnd']) - max(e['t'], m['t'])
                minlen = min(e['tEnd'] - e['t'], m['tEnd'] - m['t'])
                if (ov > 0 and minlen > 0 and ov / minlen >= 0.5) or abs(e['t'] - m['t']) <= 2 * HOP_SEC + 1e-9:
                    g.append(e); placed = True; break
            if placed:
                break
        if not placed:
            groups.append([e])
    merged = []
    for g in groups:
        t0 = min(x['t'] for x in g); t1 = max(x['tEnd'] for x in g)
        mid = (t0 + t1) / 2.0
        merged.append({'t': round(t0, 3), 'tEnd': round(t1, 3), 'mid': mid, 'members': g,
                       'n_members': len(g), 'midis': sorted({x['runMed'] for x in g}),
                       'cases': sorted({x['case'] for x in g}),
                       'dirs': sorted({x['dir'] for x in g})})
    merged.sort(key=lambda x: x['t'])
    return merged


def owner_voronoi(mid):
    idx = bisect.bisect_right(OWNER_BOUNDARIES, mid)
    tcs = [64.0, 80.0, 87.0, 93.0, 121.0, 130.0]
    return OWNER_BY_TC[tcs[idx]]


def evaluate(mask, Lmax=8, G=1, C=3, ctx_mode='median', with_contour=True):
    cases = load_cases()
    all_events = []
    per_case = {}
    for c in cases:
        rows = load_rows(c, 'stab')
        evs = vj_core(rows, c, Lmax=Lmax, G=G, C=C, ctx_mode=ctx_mode, mask=mask, with_ref=True)
        per_case[c['case']] = {'ds': c['ds'], 'time': c['time'], 'n_core': len(evs),
                               'n_confirmed': sum(1 for e in evs if e['ref_kind'] == 'VJ_confirmed'),
                               'events': evs}
        all_events += evs
    owner_events = [e for e in all_events if e['case'] in OWNER]
    owner_merged = merge_events(owner_events)
    for g in owner_merged:
        g['owner_window'] = owner_voronoi(g['mid'])
        # representative: member from owning window if present, else longest
        mem = [m for m in g['members'] if m['case'] == g['owner_window']]
        if not mem:
            mem = g['members']
        rep = max(mem, key=lambda m: (m['n'], -m['t']))
        g['rep'] = rep
        g['confirmed'] = any(m['ref_kind'] == 'VJ_confirmed' for m in g['members'])
        g['ref_kinds'] = sorted({m['ref_kind'] for m in g['members']})
    owner_by_win = Counter(g['owner_window'] for g in owner_merged)
    all_merged = merge_events(all_events)
    # contour
    contour_res = {}
    if with_contour:
        for c in cases:
            rows = load_rows(c, 'stab')
            con = build_contour(rows)
            seg_ev = contour_units_events(con, c, kind='segments', Lmax=Lmax, G=G, C=C, mask=mask)
            note_ev = contour_units_events(con, c, kind='notes', Lmax=Lmax, G=G, C=C, mask=mask)
            contour_res[c['case']] = {
                'ds': c['ds'], 'time': c['time'], 'n_segments': len(con['segments']), 'n_notes': len(con['notes']),
                'seg_core': len(seg_ev), 'seg_confirmed': sum(1 for e in seg_ev if e['ref_kind'] == 'VJ_confirmed'),
                'note_core': len(note_ev), 'note_confirmed': sum(1 for e in note_ev if e['ref_kind'] == 'VJ_confirmed'),
                'seg_events': seg_ev, 'note_events': note_ev,
            }
        own_seg = [e for c in OWNER for e in contour_res[c]['seg_events']]
        own_note = [e for c in OWNER for e in contour_res[c]['note_events']]
    else:
        own_seg = own_note = []
    # ref metric
    ref_metrics = {}
    for c in cases:
        rows = load_rows(c, 'stab')
        ref_metrics[c['case']] = {'slice': ref_octave_counts(rows, c, mask, 'slice'),
                                  'primary': ref_octave_counts(rows, c, mask, 'primary')}
    summary = {
        'params': {'Lmax': Lmax, 'G': G, 'C': C, 'ctx_mode': ctx_mode, 'agree': 2,
                   'jump': [11, 13], 'pc_tol': 1},
        'owner_unique': {
            'total': len(owner_merged),
            'confirmed': sum(1 for g in owner_merged if g['confirmed']),
            'by_window': {w: owner_by_win.get(w, 0) for w in OWNER},
            'by_ref_kind': dict(Counter(g['rep']['ref_kind'] for g in owner_merged)),
            'duplicates': [{'t': g['t'], 'tEnd': g['tEnd'], 'cases': g['cases'], 'midis': g['midis']}
                           for g in owner_merged if g['n_members'] > 1],
        },
        'all_cases': {
            'core_sum_per_case': sum(v['n_core'] for v in per_case.values()),
            'confirmed_sum_per_case': sum(v['n_confirmed'] for v in per_case.values()),
            'unique_core': len(all_merged),
            'unique_confirmed': sum(1 for g in all_merged if any(m['ref_kind'] == 'VJ_confirmed' for m in g['members'])),
        },
        'contour': {
            'owner_seg_core': len(own_seg), 'owner_seg_confirmed': sum(1 for e in own_seg if e['ref_kind'] == 'VJ_confirmed'),
            'owner_note_core': len(own_note), 'owner_note_confirmed': sum(1 for e in own_note if e['ref_kind'] == 'VJ_confirmed'),
            'seg_by_case': {k: v['seg_core'] for k, v in contour_res.items()},
            'note_by_case': {k: v['note_core'] for k, v in contour_res.items()},
        },
        'ref_oct_slice': {k: v['slice'] for k, v in ref_metrics.items()},
        'ref_oct_primary': {k: v['primary'] for k, v in ref_metrics.items()},
    }
    return {
        'summary': summary,
        'owner_unique': [{'t': g['t'], 'tEnd': g['tEnd'], 'owner_window': g['owner_window'],
                          'rep': g['rep'], 'confirmed': g['confirmed'], 'ref_kinds': g['ref_kinds'],
                          'members': [{'case': m['case'], 't': m['t'], 'tEnd': m['tEnd'], 'midi': m['runMed'], 'n': m['n']} for m in g['members']]}
                         for g in owner_merged],
        'per_case': per_case,
        'all_unique': [{'t': g['t'], 'tEnd': g['tEnd'], 'n_members': g['n_members'], 'cases': g['cases'], 'midis': g['midis']} for g in all_merged],
        'contour': contour_res,
        'ref_metrics': ref_metrics,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--anomalies', default=DEFAULT_ANOM)
    ap.add_argument('--json', default='')
    ap.add_argument('--sensitivity', action='store_true')
    args = ap.parse_args()
    mask = load_anomalies(args.anomalies)
    res = evaluate(mask, with_contour=True)
    out = {'mask_intervals': mask, 'primary': res['summary']}
    if args.sensitivity:
        sens = {}
        for name, kw in [
            ('Lmax11', dict(Lmax=11)),
            ('ctx_first', dict(ctx_mode='first')),
            ('Lmax11_ctx_first', dict(Lmax=11, ctx_mode='first')),
        ]:
            r = evaluate(mask, with_contour=False, **kw)
            sens[name] = r['summary']['owner_unique']
        out['sensitivity'] = sens
    if args.json:
        with open(args.json, 'w', encoding='utf-8') as f:
            json.dump({'mask_intervals': mask, 'summary': res['summary'], 'owner_unique': res['owner_unique'],
                       'per_case': {k: {'ds': v['ds'], 'time': v['time'], 'n_core': v['n_core'], 'n_confirmed': v['n_confirmed'],
                                        'events': v['events']} for k, v in res['per_case'].items()},
                       'all_unique': res['all_unique'],
                       'contour': {k: {'ds': v['ds'], 'time': v['time'], 'n_segments': v['n_segments'], 'n_notes': v['n_notes'],
                                       'seg_core': v['seg_core'], 'seg_confirmed': v['seg_confirmed'],
                                       'note_core': v['note_core'], 'note_confirmed': v['note_confirmed'],
                                       'seg_events': v['seg_events'], 'note_events': v['note_events']} for k, v in res['contour'].items()},
                       'ref_metrics': res['ref_metrics'],
                       **({'sensitivity': out['sensitivity']} if 'sensitivity' in out else {})},
                      f, ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
