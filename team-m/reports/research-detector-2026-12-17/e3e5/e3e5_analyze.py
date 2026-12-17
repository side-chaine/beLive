#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · E3/E5 analyzer per E3-E5-PREREG-2026-12-17 (58e9f5c5…).
Reads e3e5/out/e3/ADJ-xx/frames.ndjson + slices/slice-meta.json + pre-reg JSON; SMF stdlib parser;
computes reference MIDI note per frame, e_cents, E3 branch categories via code fields/probes,
E5 predicates/verdicts, run events, contour/stabilize columns; writes out/e3e5-result-20261217a.json."""
import json, os, math, bisect, hashlib, statistics
from collections import Counter, OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
OUT = os.path.join(HERE, 'out')
E3DIR = os.path.join(OUT, 'e3')
SLICES = os.path.join(OUT, 'slices')
PREREG = os.path.join(HERE, 'E3-E5-PREREG-2026-12-17.json')
RUN_ID = '20261217a'
HOP, FRAME, SR = 1024, 2048, 48000
MIN_RMS = 0.012
MAX_DEPTH = 0.8
PAIRED = ('ok', 'small', 'octave_down', 'octave_up', 'gross', 'far')
ANOM_CLASSES = ('octave_down', 'octave_up', 'gross', 'far', 'missed', 'depth_suppressed')


def sha(p):
    h = hashlib.sha256(); h.update(open(p, 'rb').read()); return h.hexdigest()


def r2(x): return None if x is None else round(x, 2)
def r4(x): return None if x is None else round(x, 4)


def vlq(d, i):
    v = 0
    while True:
        b = d[i]; i += 1; v = (v << 7) | (b & 0x7f)
        if not (b & 0x80): return v, i


def parse_smf(path):
    d = open(path, 'rb').read()
    if d[:4] != b'MThd': raise ValueError('no MThd')
    hlen = int.from_bytes(d[4:8], 'big')
    fmt, ntrks, div = int.from_bytes(d[8:10], 'big'), int.from_bytes(d[10:12], 'big'), int.from_bytes(d[12:14], 'big')
    i = 8 + hlen
    tracks = []
    for _ in range(ntrks):
        if d[i:i+4] != b'MTrk': raise ValueError('no MTrk at %d' % i)
        ln = int.from_bytes(d[i+4:i+8], 'big'); t = d[i+8:i+8+ln]; i += 8 + ln
        j = 0; tick = 0; run = None; evs = []; tempos = []
        while j < len(t):
            dt, j = vlq(t, j); tick += dt
            if j >= len(t): break
            b = t[j]
            if b == 0xFF:
                j += 1; typ = t[j]; j += 1; ln2, j = vlq(t, j); data = t[j:j+ln2]; j += ln2
                if typ == 0x51: tempos.append((tick, int.from_bytes(data, 'big')))
                if typ == 0x2F: break
                continue
            if b in (0xF0, 0xF7):
                j += 1; ln2, j = vlq(t, j); j += ln2; continue
            if b & 0x80: run = b; j += 1
            st = run; hi = st & 0xf0
            if hi in (0x80, 0x90, 0xA0, 0xB0, 0xE0): d1 = t[j]; d2 = t[j+1]; j += 2
            elif hi in (0xC0, 0xD0): d1 = t[j]; d2 = 0; j += 1
            else: j += 1; continue
            if hi in (0x80, 0x90): evs.append((tick, hi, d1, d2))
        tracks.append({'events': evs, 'tempos': tempos})
    return {'format': fmt, 'ntrks': ntrks, 'division': div, 'tracks': tracks}


def smf_notes(path):
    """Returns (info, notes) where notes = [(startSec,endSec,midi,vel)] of chosen melody track (most notes)."""
    m = parse_smf(path)
    div = m['division']
    tempos = sorted({(tk, tp) for tr in m['tracks'] for (tk, tp) in tr['tempos']})
    if not tempos or tempos[0][0] > 0:
        tempos = [(0, 500000)] + [x for x in tempos if x[0] > 0]
    # unique tick, last tempo wins
    tmap = []
    for tk, tp in tempos:
        if tmap and tmap[-1][0] == tk: tmap[-1] = (tk, tp)
        else: tmap.append((tk, tp))

    def tick2sec(tick):
        sec = 0.0; prev_tick = 0; prev_tp = tmap[0][1]
        for tk, tp in tmap:
            if tk >= tick: break
            sec += (tk - prev_tick) * prev_tp / div / 1e6
            prev_tick = tk; prev_tp = tp
        return sec + (tick - prev_tick) * prev_tp / div / 1e6

    counts = [sum(1 for e in tr['events'] if e[1] == 0x90 and e[3] > 0) for tr in m['tracks']]
    melody_idx = max(range(len(counts)), key=lambda k: counts[k]) if counts else -1
    notes = []
    if melody_idx >= 0:
        tr = m['tracks'][melody_idx]
        active = {}
        on_count = 0
        for (tick, hi, p, v) in sorted(tr['events'], key=lambda x: x[0]):
            if hi == 0x90 and v > 0:
                active.setdefault(p, []).append((tick, v)); on_count += 1
            elif hi == 0x80 or (hi == 0x90 and v == 0):
                if active.get(p):
                    st, vel = active[p].pop()
                    s, e = tick2sec(st), tick2sec(tick)
                    if e > s: notes.append((s, e, p, vel))
        for p, lst in active.items():
            for st, vel in lst:
                notes.append((tick2sec(st), tick2sec(st) + 0.05, p, vel))
    notes.sort(key=lambda x: (x[0], x[1]))
    info = {'format': m['format'], 'ntrks': m['ntrks'], 'division': div, 'note_on_counts_per_track': counts,
            'melody_track_index': melody_idx, 'tempo_changes': len(tmap), 'notes': len(notes),
            't_min': r4(notes[0][0]) if notes else None, 't_max': r4(max(n[1] for n in notes)) if notes else None}
    return info, notes


class Ref:
    def __init__(self, notes):
        self.notes = notes
        self.starts = [n[0] for n in notes]

    def at(self, t):
        # active notes: start <= t < end; notes sorted by start
        cand = []
        hi = bisect.bisect_right(self.starts, t + 1e-9)
        for k in range(hi - 1, -1, -1):
            s, e, p, v = self.notes[k]
            if s > t: continue
            # stop early if notes can't overlap? melody notes short; scan back up to 8
            if hi - 1 - k > 8: break
            if s <= t < e: cand.append((s, e, p, v))
        if not cand: return None
        cand.sort(key=lambda x: (-(x[1] - x[0]), -x[2]))
        s, e, p, v = cand[0]
        return {'midi': p, 'start': s, 'end': e, 'multi': len(cand) > 1}


def consec_run(flags):
    """flags list of bools → (max consecutive True length, any run >=2/3)"""
    best = 0; cur = 0
    for f in flags:
        cur = cur + 1 if f else 0
        if cur > best: best = cur
    return best


def classify_frame(fr, refnote, refhz, nb_quiet=False):
    """Returns dict with class/e/anomaly/branch + flags."""
    tAbs = fr['tAbs']
    midi, midiF, rms, depth, tauPick = fr['midi'], fr['midiF'], fr['rms'], fr['depth'], fr.get('tauPick')
    refMidi = refnote['midi'] if refnote else None
    refActive = refMidi is not None
    paired = (midi is not None) and (midiF is not None) and refActive
    e = (midiF * 100.0 - refMidi * 100.0) if paired else None
    out_voiced = (midi is not None and midiF is not None)
    # base class
    if paired:
        a = abs(e)
        if a <= 50: cls = 'ok'
        elif a <= 200: cls = 'small'
        elif 950 <= a <= 1450: cls = 'octave_down' if e < 0 else 'octave_up'
        elif 200 < a < 950: cls = 'gross'
        else: cls = 'far'
    elif refActive and not out_voiced:
        if rms is not None and rms < MIN_RMS: cls = 'silence'
        else: cls = 'missed'
    elif (not refActive) and out_voiced: cls = 'out_while_ref_gap'
    else: cls = 'silence'
    # anomaly definition (pre-reg): ref active & rms>=0.012 & [paired |e|>=200 | out voiced depth>0.5 | missed]
    anomaly = bool(refActive and rms is not None and rms >= MIN_RMS and (
        (paired and e is not None and abs(e) >= 200) or
        (out_voiced and depth is not None and depth > 0.5) or
        (not out_voiced)
    ))
    branch = None
    flags = {}
    if anomaly:
        ref_hz = 440.0 * (2.0 ** ((refMidi - 69) / 12.0))
        out_hz = (440.0 * (2.0 ** ((midiF - 69) / 12.0))) if midiF is not None else None
        tauMin, tauMax = int(SR // 1050), int(SR // 65)
        range_edge = (ref_hz < 65.04 or ref_hz > 1066.67) or (out_hz is not None and (out_hz < 60.0 or out_hz > 1200.0)) or (tauPick is not None and (tauPick <= tauMin or tauPick >= tauMax))
        depth_conf_fail = ((out_voiced and depth is not None and depth > 0.5) or
                           ((not out_voiced) and rms >= MIN_RMS and depth is not None and depth >= MAX_DEPTH))
        missed = (not out_voiced) and rms is not None and rms >= MIN_RMS
        onset = bool(nb_quiet)
        if refnote is not None:
            onset = onset or (abs(tAbs - refnote['start']) <= 0.05) or (abs(tAbs - refnote['end']) <= 0.05)
        flags = {'range_edge': range_edge, 'depth_conf_fail': depth_conf_fail, 'missed': missed, 'onset_boundary': onset}
        if range_edge: branch = 'range_edge'
        elif depth_conf_fail: branch = 'depth_conf_fail'
        elif missed: branch = 'missed'
        elif onset: branch = 'onset_tail'
        elif paired and 950 <= abs(e) <= 1450:
            ph = fr.get('probeHarm') or {}; pt = fr.get('probeTol0') or {}
            eH = (ph['midiF'] * 100.0 - refMidi * 100.0) if ph.get('midiF') is not None else None
            eT = (pt['midiF'] * 100.0 - refMidi * 100.0) if pt.get('midiF') is not None else None
            harmFix = (eH is not None and abs(eH) < 950.0)
            tolFix = (eT is not None and abs(eT) < 950.0)
            flags.update({'e_probe_harm': r2(eH), 'e_probe_tol0': r2(eT), 'harm_fix': harmFix, 'tol_fix': tolFix})
            if harmFix and tolFix: branch = 'ambiguous_probes_both'
            elif harmFix: branch = 'octave_down_prefer_harmonic' if e < 0 else 'octave_up_prefer_harmonic'
            elif tolFix: branch = 'octave_down_tolerance_first_min' if e < 0 else 'octave_up_tolerance_first_min'
            else: branch = 'octave_2tau_other'
        else:
            branch = 'other_or_ambiguous'
    return {'timeSec': fr['timeSec'], 'tAbs': tAbs, 'midi': midi, 'midiF': midiF, 'rms': rms, 'depth': depth, 'amb': fr.get('amb'),
            'octFlag': fr.get('octFlag'), 'tauPick': tauPick, 'refMidi': refMidi, 'refActive': refActive,
            'refStart': r4(refnote['start']) if refnote else None, 'refEnd': r4(refnote['end']) if refnote else None,
            'refMulti': bool(refnote['multi']) if refnote else False,
            'paired': paired, 'e': r2(e), 'class': cls, 'anomaly': anomaly, 'branch': branch, 'flags': flags,
            'probeHarm': {'midiF': fr['probeHarm']['midiF'] if fr.get('probeHarm') else None, 'tauPick': fr['probeHarm']['tauPick'] if fr.get('probeHarm') else None},
            'probeTol0': {'midiF': fr['probeTol0']['midiF'] if fr.get('probeTol0') else None, 'tauPick': fr['probeTol0']['tauPick'] if fr.get('probeTol0') else None},
            'stab': fr.get('stab'), 'contour': fr.get('contour')}


def eval_e5(direction, adj, frames, primary_idx, inner_idx):
    """Evaluate E5 predicate on primary/slice; returns dict."""
    def feats(idx):
        fr = [frames[i] for i in idx]
        paired = [f for f in fr if f['paired'] and f['e'] is not None]
        rms_ok_ref = [f for f in fr if f['refActive'] and f['rms'] is not None and f['rms'] >= MIN_RMS]
        return fr, paired, rms_ok_ref
    def pred_eval(idx):
        fr, paired, rms_ok_ref = feats(idx)
        out = {}
        if direction in ('up', 'down'):
            hits = [f for f in paired if 950 <= abs(f['e']) <= 1450 and ((f['e'] > 0) if direction == 'up' else (f['e'] < 0))]
            out['O_dir'] = len(hits) >= 1; out['O_dir_hits'] = len(hits)
            return out
        def M_flags():
            return [bool(f['refActive'] and f['rms'] is not None and f['rms'] >= MIN_RMS and (f['midi'] is None or (f['depth'] is not None and f['depth'] > 0.5))) for f in fr]
        def D_flags():
            return [bool(f['paired'] and f['e'] is not None and abs(f['e']) >= 100) for f in fr]
        def OK_flags():
            return [bool(f['paired'] and f['e'] is not None and abs(f['e']) <= 50) for f in fr]
        mrun = consec_run(M_flags()); drun = consec_run(D_flags()); okrun = consec_run(OK_flags())
        octany = sum(1 for f in paired if 950 <= abs(f['e']) <= 1450)
        out['runs'] = {'M': mrun, 'D': drun, 'OK': okrun, 'oct_any': octany}
        if adj == 'ADJ-33': out['P'] = drun >= 2
        elif adj in ('ADJ-38',): out['P'] = mrun >= 2
        elif adj in ('ADJ-55', 'ADJ-75', 'ADJ-92', 'ADJ-93'): out['P'] = (mrun >= 2) or (octany >= 1)
        elif adj == 'ADJ-76': out['P'] = okrun >= 2
        else: out['P'] = False
        return out
    p = pred_eval(primary_idx); s = pred_eval(inner_idx)
    pflag = p.get('O_dir') if direction in ('up', 'down') else p.get('P')
    sflag = s.get('O_dir') if direction in ('up', 'down') else s.get('P')
    return {'pred_primary': bool(pflag), 'pred_slice': bool(sflag), 'detail_primary': p, 'detail_slice': s}


def summarize_classes(frames, idx):
    C = Counter(frames[i]['class'] for i in idx)
    A = Counter(frames[i]['branch'] for i in idx if frames[i]['anomaly'])
    Es = [frames[i]['e'] for i in idx if frames[i]['paired'] and frames[i]['e'] is not None]
    return {'n': len(idx), 'refActive': sum(1 for i in idx if frames[i]['refActive']),
            'paired': sum(1 for i in idx if frames[i]['paired']),
            'classes': dict(C), 'anomalyCount': sum(1 for i in idx if frames[i]['anomaly']),
            'branchCounts': {k: v for k, v in A.items() if k is not None},
            'e_stats': {'n': len(Es), 'maxAbs': r2(max(abs(x) for x in Es)) if Es else None,
                        'medianAbs': r2(statistics.median(abs(x) for x in Es)) if Es else None} }


def derive_runs(frames, idx):
    """Runs of consecutive anomalous frames grouped by a rough class key (octave dir / missed / gross / far / depth)."""
    runs = []
    cur = None
    for i in idx:
        f = frames[i]
        if not f['anomaly']:
            if cur: runs.append(cur); cur = None
            continue
        key = f['branch'] if f['branch'] in ('octave_down_prefer_harmonic', 'octave_down_tolerance_first_min', 'octave_down_2tau_other', 'octave_up_prefer_harmonic', 'octave_up_tolerance_first_min') else None
        if f['class'] in ('octave_down', 'octave_up'):
            grp = 'octave_down' if f['class'] == 'octave_down' else 'octave_up'
        elif f['class'] == 'missed': grp = 'missed'
        elif f['class'] == 'gross': grp = 'gross'
        elif f['class'] == 'far': grp = 'far'
        else: grp = 'depth_or_other'
        if cur and cur['grp'] == grp and cur['end_i'] == i - 1:
            cur['end_i'] = i; cur['n'] += 1
        else:
            if cur: runs.append(cur)
            cur = {'start_i': i, 'end_i': i, 'n': 1, 'grp': grp, 'tStart': f['tAbs'], 'class': f['class']}
        # track values lazily
    if cur: runs.append(cur)
    out = []
    for r in runs:
        seg = [frames[i] for i in range(r['start_i'], r['end_i'] + 1)]
        es = [f['e'] for f in seg if f['e'] is not None]
        out.append({'class': r['grp'], 'start_i': r['start_i'], 'end_i': r['end_i'], 'n': r['n'],
                    'tStart': r4(frames[r['start_i']]['tAbs']), 'tEnd': r4(frames[r['end_i']]['tAbs']),
                    'maxAbsE': r2(max(abs(x) for x in es)) if es else None,
                    'DcovMs': round(((r['n'] - 1) * HOP + FRAME) / SR * 1000.0, 1)})
    return out


def alt_columns(frames, idx, refs):
    """Contour + stabilize columns on primary idx: count octave-dir / anomalies."""
    def col_stats(getv):
        oct_dn = oct_up = gross = far = missed = depth_supp = okc = 0
        for i in idx:
            f = frames[i]; ref = refs[i]
            go = getv(f)
            if go is None: continue
            if ref is None:
                continue
            if go['midiF'] is None or go.get('midi') is None:
                if f['rms'] is not None and f['rms'] >= MIN_RMS: missed += 1
                continue
            e = go['midiF'] * 100.0 - ref * 100.0; a = abs(e)
            if 950 <= a <= 1450:
                if e < 0: oct_dn += 1
                else: oct_up += 1
            elif 200 < a < 950: gross += 1
            elif a >= 950: far += 1
            elif a <= 50: okc += 1
            if go.get('depth') is not None and go['depth'] > 0.5: depth_supp += 1
        return {'octaveDown': oct_dn, 'octaveUp': oct_up, 'gross': gross, 'far': far, 'missed': missed, 'ok': okc, 'depth_gt_0.5': depth_supp}
    def get_stab(f):
        st = f.get('stab')
        if not st: return None
        return {'midi': st.get('midi') if 'midi' in st else None, 'midiF': st.get('midiF'), 'depth': st.get('depth')}
    def get_contour(f):
        c = f.get('contour')
        if not c: return None
        return {'midi': 0 if c.get('voiced') else None, 'midiF': (c.get('cents') / 100.0) if (c.get('voiced') and c.get('cents') is not None) else None, 'depth': None}
    return {'contour': col_stats(get_contour), 'stab': col_stats(get_stab)}



def find_match_runs(frames, idx, direction, adj):
    """Runs satisfying E5 predicate over given index set (consecutive frame indices)."""
    idx = sorted(idx)
    def flags_for(kind):
        out = []
        for i in idx:
            f = frames[i]
            if kind == 'octdir':
                v = bool(f['paired'] and f['e'] is not None and 950 <= abs(f['e']) <= 1450 and ((f['e'] > 0) if direction == 'up' else (f['e'] < 0)))
            elif kind == 'octany':
                v = bool(f['paired'] and f['e'] is not None and 950 <= abs(f['e']) <= 1450)
            elif kind == 'D':
                v = bool(f['paired'] and f['e'] is not None and abs(f['e']) >= 100)
            elif kind == 'M':
                v = bool(f['refActive'] and f['rms'] is not None and f['rms'] >= MIN_RMS and (f['midi'] is None or (f['depth'] is not None and f['depth'] > 0.5)))
            elif kind == 'OK':
                v = bool(f['paired'] and f['e'] is not None and abs(f['e']) <= 50)
            else: v = False
            out.append(v)
        return out
    def runs_from_flags(fl, minn=1):
        rs = []; cur = None
        for j,(i,v) in enumerate(zip(idx, fl)):
            if v:
                if cur is not None and cur['last_i'] == i - 1:
                    cur['last_i'] = i; cur['n'] += 1; cur['idxs'].append(i)
                else:
                    if cur is not None: rs.append(cur)
                    cur = {'first_i': i, 'last_i': i, 'n': 1, 'idxs': [i]}
            else:
                if cur is not None: rs.append(cur); cur = None
        if cur is not None: rs.append(cur)
        return [r for r in rs if r['n'] >= minn]
    specs = []
    if direction in ('up','down'):
        specs = [('octdir', 1, 1)]
    elif adj == 'ADJ-33': specs = [('D', 2, 2)]
    elif adj == 'ADJ-38': specs = [('M', 2, 2)]
    elif adj in ('ADJ-55','ADJ-75','ADJ-92','ADJ-93'): specs = [('M', 2, 2), ('octany', 1, 1)]
    elif adj == 'ADJ-76': specs = [('OK', 2, 2)]
    out = []
    for kind, minn, _ in specs:
        fl = flags_for(kind)
        for r in runs_from_flags(fl, minn):
            seg = [frames[i] for i in r['idxs']]
            es = [f['e'] for f in seg if f['e'] is not None]
            out.append({'kind': kind, 'start_i': r['first_i'], 'end_i': r['last_i'], 'n': r['n'],
                        'tStart': r4(seg[0]['tAbs']), 'tEnd': r4(seg[-1]['tAbs']),
                        'medianE': r2(statistics.median(es)) if es else None,
                        'maxAbsE': r2(max(abs(x) for x in es)) if es else None,
                        'inPrimary': any(i in set(idx) for i in r['idxs']) and None})
    return out


def main():
    prereg = json.load(open(PREREG, encoding='utf-8'))
    windows_meta = prereg['selection']['windows']
    tracks = prereg['tracks']
    # parse MIDI refs
    midi_info = {}; refs = {}
    for k, tr in tracks.items():
        info, notes = smf_notes(os.path.join(REFS, tr['midi']))
        midi_info[k] = info
        refs[k] = Ref(notes)
    result = {'probe': 'E3/E5', 'author': '006', 'date': '2026-12-17', 'runId': RUN_ID,
              'prereg': {'mdSha256': sha(os.path.join(HERE, 'E3-E5-PREREG-2026-12-17.md')), 'jsonSha256': sha(PREREG)},
              'scripts': {}, 'midi_reference': midi_info, 'windows': OrderedDict(), 'summary': {}}
    for s in ['e3e5_slice.py', 'e3_runner.mjs', 'e3e5_analyze.py']:
        if os.path.exists(os.path.join(HERE, s)): result['scripts'][s] = sha(os.path.join(HERE, s))
    result['scripts']['run-e3-20261217a.json'] = sha(os.path.join(OUT, 'run-e3-20261217a.json'))
    run_e3 = json.load(open(os.path.join(OUT, 'run-e3-20261217a.json'), encoding='utf-8'))
    result['tree'] = run_e3['tree']['after']
    wlist = []
    for w in windows_meta:
        aid = w['adj']; tr = w['track_code']; t0 = float(w['time_start_s'])
        sm = json.load(open(os.path.join(SLICES, aid, 'slice-meta.json'), encoding='utf-8'))
        s0, sdur = sm['slice_start_s'], sm['slice_dur_s']
        frames = [json.loads(l) for l in open(os.path.join(E3DIR, aid, 'frames.ndjson'), encoding='utf-8') if l.strip()]
        meta = json.load(open(os.path.join(E3DIR, aid, 'call-meta.json'), encoding='utf-8'))
        # reference per frame
        refnotes = []; refvals = []
        for fr in frames:
            rn = refs[tr].at(fr['tAbs'])
            refnotes.append(rn); refvals.append(rn['midi'] if rn else None)
        out_frames = []
        for i, (fr, rn) in enumerate(zip(frames, refnotes)):
            nb_quiet = any((frames[k].get('rms') is not None and frames[k]['rms'] < MIN_RMS) for k in (i - 1, i + 1) if 0 <= k < len(frames))
            out_frames.append(classify_frame(fr, rn, None, nb_quiet=nb_quiet))
        # attach contour/stab plain for alt stats (already in frames)
        for of, fr in zip(out_frames, frames):
            of['_raw'] = fr
        primary_idx = [i for i, f in enumerate(frames) if t0 - 0.5 - 1e-9 <= f['tAbs'] <= t0 + 0.5 + 1e-9]
        inner_idx = [i for i, f in enumerate(frames) if s0 + 0.5 - 1e-9 <= f['tAbs'] <= s0 + sdur - 0.5 + 1e-9]
        # E3 window branch
        event_idx = [i for i in primary_idx if out_frames[i]['anomaly']]
        branch_counts = Counter(out_frames[i]['branch'] for i in event_idx)
        if not event_idx:
            wbranch = 'fundamental_ok'; dominant = None; share = None; unambiguous = True; top = 'fundamental_ok'
        else:
            top, cnt = branch_counts.most_common(1)[0]
            share = round(cnt / len(event_idx), 4)
            if top in ('ambiguous_probes_both', 'other_or_ambiguous'):
                wbranch = 'AMBIGUOUS'; unambiguous = False; dominant = top
            elif share >= 0.5:
                wbranch = top; unambiguous = True; dominant = top
            else:
                wbranch = 'AMBIGUOUS'; unambiguous = False; dominant = top
        # E5
        e5 = eval_e5(w['direction'], aid, out_frames, primary_idx, inner_idx)
        primary_set = set(primary_idx)
        m_w = find_match_runs(out_frames, primary_idx, w['direction'], aid)
        m_in = find_match_runs(out_frames, inner_idx, w['direction'], aid)
        for rr in m_w: rr['inPrimary'] = True
        for rr in m_in: rr['inPrimary'] = rr['start_i'] in primary_set or any(i in primary_set for i in range(rr['start_i'], rr['end_i'] + 1))
        m_src = m_w if m_w else m_in
        match = None
        if m_src:
            best = min(m_src, key=lambda rr: abs(rr['tStart'] - t0))
            match = dict(best); match['deltaStart'] = round(best['tStart'] - t0, 4)
        elif any(out_frames[i]['anomaly'] for i in primary_idx):
            # other-type anomaly in window: report its span
            an = [i for i in primary_idx if out_frames[i]['anomaly']]
            match = {'kind': 'other_anomaly', 'start_i': an[0], 'end_i': an[-1], 'n': len(an),
                     'tStart': r4(out_frames[an[0]]['tAbs']), 'tEnd': r4(out_frames[an[-1]]['tAbs']),
                     'deltaStart': round(out_frames[an[0]]['tAbs'] - t0, 4), 'inPrimary': True,
                     'medianE': None, 'maxAbsE': None}
        any_anom_primary = len(event_idx) > 0
        if e5['pred_primary']:
            status = 'reproduced'
        elif any_anom_primary:
            status = 'partial'
        elif e5['pred_slice']:
            status = 'partial'
        else:
            status = 'not_reproduced'
        # run events in inner slice (all classes)
        runs_all = derive_runs(out_frames, inner_idx)
        runs_notable = [r for r in runs_all if r['n'] >= 2 or r['class'].startswith('octave')]
        # alt columns
        idx_alt = primary_idx
        frames_alt = []
        for i in idx_alt:
            ff = dict(frames[i]); ff['_ref'] = refvals[i]; frames_alt.append(ff)
        alt = alt_columns(out_frames, idx_alt, refvals)
        # primary summary
        pd = summarize_classes(out_frames, primary_idx)
        sd = summarize_classes(out_frames, inner_idx)
        rec = {
            'adj': aid, 'track_code': tr, 'seq': w['seq'], 'time_start_s': t0, 'timecode': w['timecode'],
            'direction': w['direction'], 'window_class': w['window_class'], 'cluster': w['cluster'], 'role': w['role'], 'why': w['why'],
            'notes': w['notes'], 'slice': {'start_s': s0, 'dur_s': sdur, 'wavSha256': sm['slice_sha256']['slice.wav'], 'mp3ShaOk': sm['mp3_sha_ok']},
            'call_meta_sha256': sha(os.path.join(E3DIR, aid, 'call-meta.json')),
            'parityMismatch': meta['parity']['mismatch'], 'rowsLen': meta['rowsLen'],
            'e3': {'windowBranch': wbranch, 'unambiguous': unambiguous, 'dominantRaw': dominant, 'dominantShare': share,
                   'eventFrames': len(event_idx), 'branchCounts': dict(branch_counts),
                   'eventDetail': [{'i': i, 'tAbs': r4(out_frames[i]['tAbs']), 'class': out_frames[i]['class'], 'e': out_frames[i]['e'],
                                    'midiF': r2(out_frames[i]['midiF']), 'refMidi': out_frames[i]['refMidi'],
                                    'depth': r4(out_frames[i]['depth']), 'rms': r4(out_frames[i]['rms']),
                                    'tauPick': out_frames[i]['tauPick'], 'branch': out_frames[i]['branch'],
                                    'eProbeHarm': out_frames[i]['flags'].get('e_probe_harm'), 'eProbeTol0': out_frames[i]['flags'].get('e_probe_tol0')}
                                   for i in event_idx], 'primary': pd, 'slice': sd},
            'e5': {'status': status, 'pred_primary': e5['pred_primary'], 'pred_slice': e5['pred_slice'],
                   'detail_primary': e5['detail_primary'], 'detail_slice': e5['detail_slice'], 'match': match,
                   'anyAnomalyPrimary': any_anom_primary,
                   'runs_n2plus_or_octave': runs_notable,
                   'runs_count': len(runs_all)},
            'columns': alt,
        }
        # write per-frame annotated ndjson (all fields, ±5 s slice) to e3/ADJ-xx/frames-annotated.ndjson
        ann = []
        for i, (of, fr) in enumerate(zip(out_frames, frames)):
            ann.append(json.dumps({
                'i': i, 'timeSec': fr['timeSec'], 'tAbs': fr['tAbs'], 'midi': fr['midi'], 'midiF': fr['midiF'],
                'rms': fr['rms'], 'depth': fr['depth'], 'amb': fr['amb'], 'octFlag': fr['octFlag'], 'tauPick': fr['tauPick'],
                'probeHarm': fr['probeHarm'], 'probeTol0': fr['probeTol0'],
                'refMidi': of['refMidi'], 'refActive': of['refActive'], 'e': of['e'], 'class': of['class'],
                'anomaly': of['anomaly'], 'branch': of['branch'], 'flags': of['flags'],
                'stab': fr.get('stab'), 'contour': fr.get('contour'),
            }, ensure_ascii=False))
        ann_path = os.path.join(E3DIR, aid, 'frames-annotated.ndjson')
        open(ann_path, 'w', encoding='utf-8').write('\n'.join(ann) + '\n')
        rec['frames_annotated_sha256'] = sha(ann_path)
        rec['e5']['refActiveInWindow'] = sum(1 for i in primary_idx if out_frames[i]['refActive'])
        rec['e5']['windowClasses'] = dict(Counter(out_frames[i]['class'] for i in primary_idx if out_frames[i]['refActive']))
        rec['e5']['windowClassesAll'] = dict(Counter(out_frames[i]['class'] for i in primary_idx))
        result['windows'][aid] = rec
        wlist.append(rec)
        print(aid, tr, w['direction'], 'E3', wbranch, 'share', share, 'ev', len(event_idx),
              'E5', status, 'predP', e5['pred_primary'], 'predS', e5['pred_slice'], 'anomP', any_anom_primary,
              'contour', alt['contour']['octaveDown'] + alt['contour']['octaveUp'], 'stab', alt['stab']['octaveDown'] + alt['stab']['octaveUp'],
              'runs', len(runs_notable))
    # ---- summary
    named = {'fundamental_ok', 'octave_down_prefer_harmonic', 'octave_down_tolerance_first_min', 'octave_up_prefer_harmonic',
             'octave_up_tolerance_first_min', 'octave_2tau_other', 'range_edge', 'depth_conf_fail', 'onset_tail', 'missed'}
    def branch_sum(wl):
        c = Counter(x['e3']['windowBranch'] for x in wl)
        return dict(c)
    unamb = [x for x in wlist if x['e3']['unambiguous']]
    by_track = {}
    for tr in ['FTI', 'ITE', 'BTH']:
        wl = [x for x in wlist if x['track_code'] == tr]
        by_track[tr] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['e3']['unambiguous']),
                        'branches': branch_sum(wl),
                        'e5': dict(Counter(x['e5']['status'] for x in wl))}
    by_dir = {}
    for d in ['up', 'down', 'na']:
        wl = [x for x in wlist if x['direction'] == d]
        by_dir[d] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['e3']['unambiguous']), 'branches': branch_sum(wl),
                     'e5': dict(Counter(x['e5']['status'] for x in wl))}
    loto = {}
    for tr in ['FTI', 'ITE', 'BTH']:
        wl = [x for x in wlist if x['track_code'] != tr]
        loto['leave_' + tr + '_out'] = {'n': len(wl), 'unambiguous': sum(1 for x in wl if x['e3']['unambiguous']),
                                        'pct': round(100.0 * sum(1 for x in wl if x['e3']['unambiguous']) / len(wl), 2) if wl else None,
                                        'branches': branch_sum(wl)}
    e5_all = dict(Counter(x['e5']['status'] for x in wlist))
    e5_track = {tr: dict(Counter(x['e5']['status'] for x in wlist if x['track_code'] == tr)) for tr in ['FTI', 'ITE', 'BTH']}
    result['summary'] = {
        'e3': {'n': len(wlist), 'unambiguous': len(unamb), 'pct': round(100.0 * len(unamb) / len(wlist), 2),
               'criterion': '>=60% unambiguous windows (>=9/15)', 'criterionMet': (len(unamb) / len(wlist)) >= 0.60,
               'branchesAll': branch_sum(wlist), 'byTrack': by_track, 'byDirection': by_dir, 'loto': loto,
               'unambiguousWindowList': [x['adj'] for x in unamb],
               'ambiguousWindowList': [x['adj'] for x in wlist if not x['e3']['unambiguous']]},
        'e5': {'n': len(wlist), 'statusCounts': e5_all, 'byTrack': e5_track,
               'byDirection': {d: dict(Counter(x['e5']['status'] for x in wlist if x['direction'] == d)) for d in ['up', 'down', 'na']},
               'full_prog': 'absent', 'list': [{'adj': x['adj'], 'track': x['track_code'], 'dir': x['direction'], 'status': x['e5']['status'],
                                                'pred_primary': x['e5']['pred_primary'], 'pred_slice': x['e5']['pred_slice']} for x in wlist]},
    }
    out_path = os.path.join(OUT, f'e3e5-result-{RUN_ID}.json')
    open(out_path, 'w', encoding='utf-8').write(json.dumps(result, ensure_ascii=False, separators=(',', ':')))
    print('WROTE', out_path, os.path.getsize(out_path), 'sha', sha(out_path))
    print('E3 summary', json.dumps(result['summary']['e3'], ensure_ascii=False)[:600])
    print('E5 summary', json.dumps(result['summary']['e5']['statusCounts'], ensure_ascii=False), 'byTrack', result['summary']['e5']['byTrack'])


if __name__ == '__main__':
    main()
